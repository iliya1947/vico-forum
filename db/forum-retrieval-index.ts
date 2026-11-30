import { sql } from "drizzle-orm";
import type { NodePgDatabase } from "drizzle-orm/node-postgres";
import {
  readPublicRetrievalSources, validateRetrievalIds, isRetrievalId, RETRIEVAL_PROJECTION_VERSION,
  type PublicRetrievalSource, type RetrievalScope,
} from "./forum-retrieval-source";
import {
  buildRetrievalIndexDocument, fixtureModelId, normalizeRetrievalVector, RetrievalFixtureRetryableError,
  type RetrievalFixtureProvider, type RetrievalIndexDocument,
} from "./forum-retrieval-document";

export const RETRIEVAL_MAX_ATTEMPTS = 3;
export const RETRIEVAL_LEASE_SECONDS = 30;
export const RETRIEVAL_MAINTENANCE_LIMIT = 16;
const PROVIDER_TIMEOUT_MS = 5000;

type Tx = Parameters<Parameters<NodePgDatabase["transaction"]>[0]>[0];

export interface RetrievalClaim {
  readonly topicId: string;
  readonly generation: string;
  readonly token: string;
  readonly modelId: string;
}

type ClaimRow = { topic_id: string; generation: string; lease_token: string };
type StoredRow = {
  topic_id: string; generation: string; indexed_generation: string | null; model_id: string | null;
  projection_version: number | null; source_signature: string | null;
  input_digest: string | null; embedding: string | null;
};
type Prepared = {
  readonly document: RetrievalIndexDocument;
  readonly reuse: readonly number[] | null;
};
export interface CurrentRetrievalEvidence {
  readonly generation: string;
  readonly source: PublicRetrievalSource;
  readonly sourceSignature: string;
  readonly inputDigest: string;
  readonly embedding: readonly number[];
}

type DrainOutcome = "idle" | "lost" | "invalid" | "retry" | "terminal" | "ready" | "reused";

function batchLimit(limit: number): number {
  if (!Number.isInteger(limit) || limit < 1 || limit > RETRIEVAL_MAINTENANCE_LIMIT) {
    throw new RangeError("invalid retrieval maintenance limit");
  }
  return limit;
}

function cursorId(cursor: string | null): string | null {
  // A cursor comes from the database, not a public route. Existing canonical
  // identifiers need not be UUIDs. Never truncate or skip an actual cursor.
  if (cursor !== null && (typeof cursor !== "string" || cursor.includes("\0"))) {
    throw new RangeError("invalid retrieval cursor");
  }
  return cursor;
}

async function deadlines(tx: Tx): Promise<void> {
  await tx.execute(sql`SET LOCAL statement_timeout = '1500ms'`);
  await tx.execute(sql`SET LOCAL lock_timeout = '500ms'`);
}

function parseVector(value: string | null): number[] | null {
  if (!value) return null;
  try {
    const parsed: unknown = JSON.parse(value);
    if (!Array.isArray(parsed)) return null;
    return normalizeRetrievalVector(parsed);
  } catch {
    return null;
  }
}

// Only the exact live lease may read or publish work. Expiry is compared to
// the actual database clock, not a worker's wall clock or a supplied timestamp.
function leasePredicate(claim: RetrievalClaim) {
  return sql`i.topic_id = ${claim.topicId} AND i.source_generation = ${claim.generation}::bigint
    AND i.status = 'dirty' AND i.lease_token = ${claim.token}::uuid
    AND i.work_model_id = ${claim.modelId} AND i.work_projection_version = ${RETRIEVAL_PROJECTION_VERSION}
    AND i.lease_expires_at > clock_timestamp()`;
}

function storedColumns() {
  return sql`i.topic_id, i.source_generation::text AS generation, i.indexed_generation::text AS indexed_generation, i.model_id,
    i.projection_version, i.source_signature, i.input_digest, i.embedding::text AS embedding`;
}

const clearEmbedding = sql`indexed_generation = NULL, model_id = NULL,
  projection_version = NULL, source_signature = NULL, input_digest = NULL, embedding = NULL`;
const clearLease = sql`lease_token = NULL, lease_expires_at = NULL`;

/**
 * Server-only derived index. All public source mutations are fenced by the
 * migration's same-transaction invalidation triggers. The backfill locks a bounded
 * canonical page before any index insert (FK lock order). Other index
 * transactions lock only index rows; never lock canonical rows afterwards.
 * Canonical evidence is read by MVCC snapshot, and completion CAS is repeated
 * after that read. The fixture provider is never called inside a transaction.
 *
 * No scheduled or request-path wiring in U3. The provider is a local fixture
 * only; U5 must introduce actual admission/egress policy before real inference.
 */
export class ForumRetrievalIndex {
  readonly modelId: string;

  constructor(
    private readonly database: NodePgDatabase,
    private readonly provider: RetrievalFixtureProvider,
  ) {
    this.modelId = fixtureModelId(provider);
  }

  /** Keyset over at most limit canonical topics, including hidden rows in the
   * cursor walk. Missing public work only; never overwrite a writer's epoch. */
  async backfill(cursor: string | null = null, limit = RETRIEVAL_MAINTENANCE_LIMIT) {
    batchLimit(limit);
    cursorId(cursor);
    return this.database.transaction(async tx => {
      await deadlines(tx);
      const after = cursor === null ? sql`` : sql`WHERE t.id > ${cursor}`;
      // The foreign-key check on an inserted row needs a topic key-share
      // lock. Acquire all such locks before taking any index-row lock, so
      // a canonical writer holding a topic lock cannot form a lock cycle.
      const page = (await tx.execute<{ id: string; is_hidden: boolean }>(sql`
        SELECT t.id, t.is_hidden FROM forum_topics t ${after}
        ORDER BY t.id LIMIT ${limit} FOR KEY SHARE OF t
      `)).rows;
      const ids = page.filter(row => !row.is_hidden && isRetrievalId(row.id)).map(row => row.id);
      const inserted = ids.length ? (await tx.execute<{ topic_id: string }>(sql`
        INSERT INTO forum_retrieval_index (topic_id)
        SELECT id FROM forum_topics
        WHERE id IN (${sql.join(ids.map(id => sql`${id}`), sql`, `)}) AND NOT is_hidden
        ORDER BY id ON CONFLICT (topic_id) DO NOTHING RETURNING topic_id
      `)).rows.length : 0;
      return { scanned: page.length, inserted, next: page.length === limit ? page.at(-1)!.id : null };
    });
  }

  /** Claim one eligible public generation; expired leases are reclaimable with
   * a fresh token. Backfill and the drain are separate bounded operations. */
  async claim(): Promise<RetrievalClaim | null> {
    return this.database.transaction(async tx => {
      await deadlines(tx);
      const result = await tx.execute<ClaimRow>(sql`
        WITH picked AS (
          SELECT i.topic_id
          FROM forum_retrieval_index i
          JOIN forum_topics t ON t.id = i.topic_id AND NOT t.is_hidden
          WHERE i.status = 'dirty' AND i.next_eligible_at <= statement_timestamp()
            AND i.attempts < ${RETRIEVAL_MAX_ATTEMPTS}
            AND (i.lease_expires_at IS NULL OR i.lease_expires_at <= statement_timestamp())
            AND (i.work_model_id IS NULL OR
              (i.work_model_id = ${this.modelId} AND i.work_projection_version = ${RETRIEVAL_PROJECTION_VERSION}))
          ORDER BY i.next_eligible_at, i.topic_id
          LIMIT 1 FOR UPDATE OF i SKIP LOCKED
        )
        UPDATE forum_retrieval_index i SET
          attempts = i.attempts + 1, lease_token = gen_random_uuid(),
          lease_expires_at = statement_timestamp() + ${RETRIEVAL_LEASE_SECONDS} * interval '1 second',
          next_eligible_at = statement_timestamp() + ${RETRIEVAL_LEASE_SECONDS} * interval '1 second',
          work_model_id = ${this.modelId}, work_projection_version = ${RETRIEVAL_PROJECTION_VERSION},
          updated_at = statement_timestamp()
        FROM picked WHERE i.topic_id = picked.topic_id
        RETURNING i.topic_id, i.source_generation::text AS generation, i.lease_token
      `);
      const row = result.rows[0];
      return row ? { topicId: row.topic_id, generation: row.generation, token: row.lease_token, modelId: this.modelId } : null;
    });
  }

  /** undefined = claim lost; null = no eligible source for this generation. */
  async prepare(claim: RetrievalClaim): Promise<Prepared | null | undefined> {
    if (claim.modelId !== this.modelId) return undefined;
    return this.database.transaction(async tx => {
      await deadlines(tx);
      const row = (await tx.execute<StoredRow>(sql`
        SELECT ${storedColumns()} FROM forum_retrieval_index i WHERE ${leasePredicate(claim)}
      `)).rows[0];
      if (!row) return undefined;
      if (!isRetrievalId(claim.topicId)) return null;
      const [source] = await readPublicRetrievalSources(tx, [claim.topicId]);
      const document = source ? await buildRetrievalIndexDocument(source) : null;
      if (!document) return null;
      const reuse = row.model_id === this.modelId &&
        row.projection_version === RETRIEVAL_PROJECTION_VERSION &&
        row.input_digest === document.inputDigest ? parseVector(row.embedding) : null;
      return { document, reuse };
    }, { isolationLevel: "repeatable read", accessMode: "read only" });
  }

  /** Verify lease, generation and a fresh canonical document, then CAS the
   * result. A hidden/changed source cannot become current via late completion. */
  async complete(claim: RetrievalClaim, document: RetrievalIndexDocument, vector: readonly number[]): Promise<boolean> {
    if (claim.modelId !== this.modelId || !isRetrievalId(claim.topicId)) return false;
    const normalized = normalizeRetrievalVector(vector);
    if (!normalized || document.projectionVersion !== RETRIEVAL_PROJECTION_VERSION) return false;
    return this.database.transaction(async tx => {
      await deadlines(tx);
      const locked = await tx.execute<{ topic_id: string }>(sql`
        SELECT i.topic_id FROM forum_retrieval_index i
        WHERE ${leasePredicate(claim)} FOR UPDATE OF i
      `);
      if (!locked.rows.length) return false;
      const [source] = await readPublicRetrievalSources(tx, [claim.topicId]);
      const current = source ? await buildRetrievalIndexDocument(source) : null;
      if (!current || current.sourceSignature !== document.sourceSignature || current.inputDigest !== document.inputDigest) {
        // Defensive repair for drift even if the writer fence was absent.
        await tx.execute(sql`
          UPDATE forum_retrieval_index i SET
            source_generation = i.source_generation + 1, status = ${current ? "dirty" : "terminal"},
            attempts = 0, next_eligible_at = clock_timestamp(), updated_at = clock_timestamp(),
            work_model_id = NULL, work_projection_version = NULL,
            ${clearLease}, ${clearEmbedding}
          WHERE ${leasePredicate(claim)}
        `);
        return false;
      }
      const result = await tx.execute<{ topic_id: string }>(sql`
        UPDATE forum_retrieval_index i SET
          status = 'ready', indexed_generation = i.source_generation,
          model_id = ${this.modelId}, projection_version = ${RETRIEVAL_PROJECTION_VERSION},
          source_signature = ${current.sourceSignature}, input_digest = ${current.inputDigest},
          embedding = ${JSON.stringify(normalized)}::public.vector(256),
          ${clearLease}, next_eligible_at = clock_timestamp(), updated_at = clock_timestamp()
        WHERE ${leasePredicate(claim)}
        RETURNING i.topic_id
      `);
      return result.rows.length === 1;
    });
  }

  async fail(claim: RetrievalClaim, retryable: boolean): Promise<"lost" | "retry" | "terminal"> {
    if (claim.modelId !== this.modelId) return "lost";
    return this.database.transaction(async tx => {
      await deadlines(tx);
      const result = await tx.execute<{ status: "dirty" | "terminal" }>(sql`
        UPDATE forum_retrieval_index i SET
          status = CASE WHEN ${retryable} AND i.attempts < ${RETRIEVAL_MAX_ATTEMPTS}
            THEN 'dirty' ELSE 'terminal' END,
          next_eligible_at = clock_timestamp() + (i.attempts * 30) * interval '1 second',
          updated_at = clock_timestamp(), ${clearLease}, ${clearEmbedding}
        WHERE ${leasePredicate(claim)}
        RETURNING i.status
      `);
      return result.rows[0]?.status === "dirty" ? "retry" : result.rows[0] ? "terminal" : "lost";
    });
  }

  /** At most one provider call. No automatic retry within a single drain. */
  async drainOne(): Promise<DrainOutcome> {
    const claim = await this.claim();
    if (!claim) return "idle";
    const prepared = await this.prepare(claim);
    if (prepared === undefined) return "lost";
    if (!prepared) {
      const result = await this.fail(claim, false);
      return result === "lost" ? result : "invalid";
    }
    if (prepared.reuse) {
      return await this.complete(claim, prepared.document, prepared.reuse) ? "reused" : "lost";
    }
    let timer: ReturnType<typeof setTimeout> | undefined;
    let vector: readonly number[];
    try {
      vector = await Promise.race([
        this.provider.embed(prepared.document.parts),
        new Promise<never>((_, reject) => {
          timer = setTimeout(() => reject(new RetrievalFixtureRetryableError("fixture provider deadline")), PROVIDER_TIMEOUT_MS);
        }),
      ]);
    } catch (error) {
      return this.fail(claim, error instanceof RetrievalFixtureRetryableError);
    } finally {
      if (timer !== undefined) clearTimeout(timer);
    }
    if (!normalizeRetrievalVector(vector)) return this.fail(claim, false);
    return await this.complete(claim, prepared.document, vector) ? "ready" : "lost";
  }

  /** Read only selected IDs; canonical source and generation are verified in
   * the same snapshot. No ranking/query embedding/route exposure in U3. */
  async readCurrent(ids: readonly string[], scope: RetrievalScope = "forum"): Promise<CurrentRetrievalEvidence[]> {
    const uniqueIds = validateRetrievalIds(ids);
    if (scope !== "forum" && scope !== "help") throw new RangeError("invalid retrieval scope");
    if (!uniqueIds.length) return [];
    return this.database.transaction(async tx => {
      await deadlines(tx);
      const idList = sql.join(uniqueIds.map(id => sql`${id}`), sql`, `);
      const result = await tx.execute<StoredRow>(sql`
        SELECT ${storedColumns()} FROM forum_retrieval_index i
        JOIN forum_topics t ON t.id = i.topic_id AND NOT t.is_hidden
        WHERE i.topic_id IN (${idList}) AND i.status = 'ready'
          AND i.indexed_generation = i.source_generation AND i.model_id = ${this.modelId}
          AND i.projection_version = ${RETRIEVAL_PROJECTION_VERSION}
      `);
      const byId = new Map(result.rows.map(row => [row.topic_id, row]));
      const sources = await readPublicRetrievalSources(tx, uniqueIds.filter(id => byId.has(id)), scope);
      const evidence: CurrentRetrievalEvidence[] = [];
      for (const source of sources) {
        const row = byId.get(source.id)!;
        const document = await buildRetrievalIndexDocument(source);
        const embedding = parseVector(row.embedding);
        if (document && embedding && row.source_signature === document.sourceSignature &&
          row.input_digest === document.inputDigest) {
          evidence.push({ source, generation: row.generation, sourceSignature: document.sourceSignature,
            inputDigest: document.inputDigest, embedding });
        }
      }
      return evidence;
    }, { isolationLevel: "repeatable read", accessMode: "read only" });
  }

  /** Bounded CAS cleanup of exhausted leases. A healthy active claim cannot
   * be terminalized; obsolete cached vectors are removed separately. */
  async cleanup(limit = RETRIEVAL_MAINTENANCE_LIMIT): Promise<{ terminal: number; cleared: number }> {
    batchLimit(limit);
    return this.database.transaction(async tx => {
      await deadlines(tx);
      const terminal = await tx.execute<{ topic_id: string }>(sql`
        WITH picked AS (
          SELECT i.topic_id FROM forum_retrieval_index i
          WHERE i.status = 'dirty' AND i.attempts >= ${RETRIEVAL_MAX_ATTEMPTS}
            AND i.next_eligible_at <= statement_timestamp()
            AND (i.lease_expires_at IS NULL OR i.lease_expires_at <= statement_timestamp())
          ORDER BY i.next_eligible_at, i.topic_id LIMIT ${limit} FOR UPDATE OF i SKIP LOCKED
        )
        UPDATE forum_retrieval_index i SET status = 'terminal', ${clearLease}, ${clearEmbedding},
          updated_at = clock_timestamp()
        FROM picked WHERE i.topic_id = picked.topic_id RETURNING i.topic_id
      `);
      const remaining = limit - terminal.rows.length;
      if (!remaining) return { terminal: terminal.rows.length, cleared: 0 };
      const stale = await tx.execute<{ topic_id: string }>(sql`
        WITH picked AS (
          SELECT i.topic_id FROM forum_retrieval_index i
          WHERE i.status = 'dirty' AND i.embedding IS NOT NULL
            AND i.indexed_generation <> i.source_generation
            AND i.updated_at < statement_timestamp() - interval '1 day'
            AND (i.lease_expires_at IS NULL OR i.lease_expires_at <= statement_timestamp())
          ORDER BY i.updated_at, i.topic_id LIMIT ${remaining} FOR UPDATE OF i SKIP LOCKED
        )
        UPDATE forum_retrieval_index i SET ${clearEmbedding}, updated_at = clock_timestamp()
        FROM picked WHERE i.topic_id = picked.topic_id RETURNING i.topic_id
      `);
      return { terminal: terminal.rows.length, cleared: stale.rows.length };
    });
  }

  /** Explicit bounded reconciliation for changed model/projection and any
   * canonical revision drift. Does not repeatedly revive terminal policy
   * outcomes for the same generation/model. Missing rows are backfilled
   * separately. Repeatable-read UPDATE cannot overwrite a concurrent epoch. */
  async reconcile(cursor: string | null = null, limit = RETRIEVAL_MAINTENANCE_LIMIT) {
    batchLimit(limit);
    cursorId(cursor);
    return this.database.transaction(async tx => {
      await deadlines(tx);
      const after = cursor === null ? sql`` : sql`WHERE i.topic_id > ${cursor}`;
      const rows = (await tx.execute<StoredRow & {
        status: string; hidden: boolean; work_model_id: string | null; work_projection_version: number | null;
      }>(sql`
        SELECT ${storedColumns()}, i.status, t.is_hidden AS hidden,
          i.work_model_id, i.work_projection_version
        FROM forum_retrieval_index i JOIN forum_topics t ON t.id = i.topic_id
        ${after} ORDER BY i.topic_id LIMIT ${limit}
      `)).rows;
      const sources = await readPublicRetrievalSources(tx, rows.filter(row => !row.hidden && isRetrievalId(row.topic_id)).map(row => row.topic_id));
      const byId = new Map(sources.map(source => [source.id, source]));
      let reset = 0;
      for (const row of rows) {
        const source = byId.get(row.topic_id);
        const current = source ? await buildRetrievalIndexDocument(source) : null;
        const modelChanged = row.work_model_id !== null && (row.work_model_id !== this.modelId ||
          row.work_projection_version !== RETRIEVAL_PROJECTION_VERSION);
        const stale = row.status === "ready" && (!current || row.indexed_generation !== row.generation ||
          row.source_signature !== current.sourceSignature || row.input_digest !== current.inputDigest ||
          row.model_id !== this.modelId || row.projection_version !== RETRIEVAL_PROJECTION_VERSION ||
          !parseVector(row.embedding));
        const hidden = row.hidden && (row.status !== "terminal" || row.embedding !== null);
        const visibleWithoutWork = !row.hidden && !!current && row.status === "terminal" && row.work_model_id === null;
        if (!modelChanged && !stale && !hidden && !visibleWithoutWork) continue;
        const result = await tx.execute<{ topic_id: string }>(sql`
          UPDATE forum_retrieval_index i SET
            source_generation = i.source_generation + 1, status = ${row.hidden ? "terminal" : "dirty"},
            attempts = 0, work_model_id = NULL, work_projection_version = NULL,
            next_eligible_at = clock_timestamp(), updated_at = clock_timestamp(),
            ${clearLease}, ${clearEmbedding}
          WHERE i.topic_id = ${row.topic_id} AND i.source_generation = ${row.generation}::bigint
          RETURNING i.topic_id
        `);
        reset += result.rows.length;
      }
      return { scanned: rows.length, reset, next: rows.length === limit ? rows.at(-1)!.topic_id : null };
    }, { isolationLevel: "repeatable read" });
  }
}
