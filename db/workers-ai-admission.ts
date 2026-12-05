import { sql } from "drizzle-orm";
import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { bestEffortDiscardClient, createWebClient } from "./postgres-deadlines";
import { validUserAiPolicy, type UserAiPolicy, type ProviderReservation, type UserAiAdmission, type UserAiTurnState } from "../app/consultant/provider-policy.server";

type Tx = Parameters<Parameters<NodePgDatabase["transaction"]>[0]>[0];
const key = (s: unknown): s is string => typeof s === "string" && /^[a-f0-9]{64}$/u.test(s);
const owner = (s: unknown): s is string => typeof s === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/u.test(s);
const ADMISSION_LEASE_MS = 60_000;
const LEDGER_MAX_MICRONEURONS = 10_000_000_000;
const replayExpiry = (now: Date) => new Date(now.getTime() + 86_400_000);
const leaseCutoff = (now: Date) => new Date(now.getTime() - ADMISSION_LEASE_MS);

/** One stable row lock per Cloudflare account, shared by translation and AI.
 * Locks are released before inference. Limits/config changes never reset usage.
 * Ambiguous/failed provider calls remain fully charged. */
export class WorkersAiAdmissionStore implements UserAiAdmission {
  constructor(private readonly db: NodePgDatabase, private readonly policy: UserAiPolicy) {
    if (!validUserAiPolicy(policy)) throw new TypeError("Workers AI policy is not approved");
  }

  private async account<T>(account: string, identityKeyProof: string, operation: (tx: Tx, now: Date, day: Date) => Promise<T>): Promise<T> {
    if (!key(account) || !key(identityKeyProof)) throw new TypeError("Invalid admission key");
    return this.db.transaction(async tx => {
      await tx.execute(sql`SET LOCAL lock_timeout = '500ms'`);
      await tx.execute(sql`SET LOCAL statement_timeout = '1500ms'`);
      await tx.execute(sql`INSERT INTO workers_ai_budget (account_key, identity_key_proof, window_start)
        VALUES (${account}, ${identityKeyProof}, date_trunc('day', clock_timestamp() AT TIME ZONE 'UTC') AT TIME ZONE 'UTC') ON CONFLICT DO NOTHING`);
      const pinned = (await tx.execute<{ identity_key_proof: string; window_ms: string }>(sql`SELECT identity_key_proof,
        floor(extract(epoch FROM window_start)*1000)::text AS window_ms
        FROM workers_ai_budget WHERE account_key=${account} FOR UPDATE`)).rows[0];
      // A replacement pseudonymization key must never create a second quota,
      // replay or dedupe namespace. Only an explicit reconciled transition can
      // change this durable pin; ordinary credential rotation never touches it.
      if (pinned?.identity_key_proof !== identityKeyProof) throw new TypeError("Admission identity namespace mismatch");
      const clock = (await tx.execute<{ now_ms: string; day_ms: string }>(sql`WITH clock AS MATERIALIZED (SELECT clock_timestamp() AS now)
        SELECT floor(extract(epoch FROM now)*1000)::text AS now_ms,
          floor(extract(epoch FROM (date_trunc('day', now AT TIME ZONE 'UTC') AT TIME ZONE 'UTC'))*1000)::text AS day_ms FROM clock`)).rows[0];
      const now = new Date(Number(clock.now_ms)), day = new Date(Number(clock.day_ms));
      const previousWindow = Number(pinned.window_ms);
      if (!Number.isFinite(now.getTime()) || !Number.isFinite(day.getTime()) || !Number.isFinite(previousWindow) || day.getTime() > now.getTime()) throw new Error("Invalid admission clock");
      if (previousWindow < day.getTime()) {
        // The final source proof awaits AFTER the durable arm. An old armed
        // call can still start or remain unresolved today. Serialize its carry
        // with both new admissions and late completions; settlement never
        // refunds the carried charge. Unarmed old calls cannot dispatch.
        await tx.execute(sql`WITH pending AS (
          SELECT coalesce(sum(micro_neurons),0) AS reserved,
            coalesce(sum(micro_neurons) FILTER (WHERE purpose IN ('query','generation')),0) AS interactive,
            coalesce(sum(micro_neurons) FILTER (WHERE purpose='document'),0) AS backfill,
            count(*)::int AS calls, (count(*) FILTER (WHERE purpose<>'translation'))::int AS ai_calls
          FROM workers_ai_attempts WHERE account_key=${account} AND purpose<>'turn'
            AND created_at<${day} AND dispatch_started_at IS NOT NULL AND completed_at IS NULL
        ) UPDATE workers_ai_budget SET window_start=${day},
          reserved=least(pending.reserved,${LEDGER_MAX_MICRONEURONS}),
          interactive=least(pending.interactive,${LEDGER_MAX_MICRONEURONS}),
          backfill=least(pending.backfill,${LEDGER_MAX_MICRONEURONS}-least(pending.interactive,${LEDGER_MAX_MICRONEURONS})),
          calls=pending.calls, ai_calls=pending.ai_calls, turns=0
        FROM pending WHERE account_key=${account} AND window_start<${day}`);
        // Historical unknowns admitted by the old reset can exceed the schema
        // ceiling in aggregate. Saturation denies every positive reservation
        // under any valid policy, while still permitting owned settlement.
      }
      return operation(tx, now, day);
    });
  }

  /** An expired *unarmed* reservation cannot ever dispatch: startDispatch
   * requires the live lease and the exact random owner. An armed unresolved
   * reservation is never inferred settled from time or Worker termination. */
  private async recoverUndispatched(tx: Tx, accountKey: string, now: Date): Promise<void> {
    await tx.execute(sql`UPDATE workers_ai_attempts child SET completed_at=${now},
      expires_at=greatest(child.expires_at,${replayExpiry(now)})
      WHERE child.account_key=${accountKey} AND child.purpose<>'turn' AND child.completed_at IS NULL
        AND child.dispatch_started_at IS NULL AND (child.created_at<=${leaseCutoff(now)}
          OR EXISTS (SELECT 1 FROM workers_ai_attempts parent
            WHERE parent.account_key=child.account_key AND parent.occurrence_key=child.turn_key
              AND parent.purpose='turn' AND (parent.finish_requested_at IS NOT NULL
                OR parent.completed_at IS NOT NULL OR parent.created_at<=${leaseCutoff(now)})))`);
    // Close expired request sides; the reserve/startDispatch fences forbid
    // further children once this request lease expires. Unknown armed children
    // still keep the parent unfinished. Limit each recovery batch.
    await tx.execute(sql`WITH stale AS (SELECT occurrence_key FROM workers_ai_attempts
      WHERE account_key=${accountKey} AND purpose='turn' AND completed_at IS NULL
        AND created_at<=${leaseCutoff(now)} AND finish_requested_at IS NULL
      ORDER BY created_at LIMIT 100)
      UPDATE workers_ai_attempts a SET finish_requested_at=${now} FROM stale
      WHERE a.account_key=${accountKey} AND a.occurrence_key=stale.occurrence_key`);
    await tx.execute(sql`WITH ready AS (SELECT parent.occurrence_key FROM workers_ai_attempts parent
      WHERE parent.account_key=${accountKey} AND parent.purpose='turn' AND parent.completed_at IS NULL
        AND parent.finish_requested_at IS NOT NULL
        AND NOT EXISTS (SELECT 1 FROM workers_ai_attempts child WHERE child.account_key=parent.account_key
          AND child.turn_key=parent.occurrence_key AND child.purpose<>'turn' AND child.completed_at IS NULL)
      ORDER BY parent.created_at LIMIT 100)
      UPDATE workers_ai_attempts a SET completed_at=${now}, expires_at=greatest(a.expires_at,${replayExpiry(now)})
      FROM ready WHERE a.account_key=${accountKey} AND a.occurrence_key=ready.occurrence_key`);
  }

  private async turnState(tx: Tx, accountKey: string, consultationKey: string, turnKey: string, identityKeyProof: string): Promise<UserAiTurnState> {
    // Read-only observation must also recognize a safely expired request side.
    // It does not mutate counters; the next real admission reconciles the rows
    // under the account lock. No active armed child is treated as expired.
    const row = (await tx.execute<{ state: UserAiTurnState }>(sql`
      WITH candidates AS (
        SELECT a.occurrence_key, a.completed_at IS NULL AND (
          (a.finish_requested_at IS NULL AND a.created_at > statement_timestamp() - ${ADMISSION_LEASE_MS} * interval '1 millisecond')
          OR EXISTS (SELECT 1 FROM workers_ai_attempts child
            WHERE child.account_key=a.account_key AND child.turn_key=a.occurrence_key AND child.purpose<>'turn'
              AND child.completed_at IS NULL AND child.dispatch_started_at IS NOT NULL)
        ) AS busy
        FROM workers_ai_attempts a WHERE a.account_key=${accountKey} AND a.consultation_key=${consultationKey}
          AND a.purpose='turn'
      )
      SELECT CASE WHEN budget.identity_key_proof <> ${identityKeyProof} THEN 'denied'
        WHEN EXISTS (SELECT 1 FROM candidates WHERE occurrence_key=${turnKey} AND busy) THEN 'in-progress'
        WHEN EXISTS (SELECT 1 FROM candidates WHERE occurrence_key=${turnKey}) THEN 'completed'
        WHEN EXISTS (SELECT 1 FROM candidates WHERE busy) THEN 'in-progress'
        ELSE 'available' END AS state
      FROM workers_ai_budget budget WHERE budget.account_key=${accountKey}`)).rows[0];
    return row?.state ?? "available";
  }

  /** Local-only navigation need not reserve budget. But it must not evade an
   * already admitted turn by changing the question or the intended action.
   * This observation is NOT admission; beginTurn repeats it under the lock. */
  async observeTurn(accountKey: string, consultationKey: string, turnKey: string, identityKeyProof: string): Promise<UserAiTurnState> {
    if (![accountKey, consultationKey, turnKey, identityKeyProof].every(key)) return "denied";
    return this.db.transaction(async tx => {
      await tx.execute(sql`SET LOCAL statement_timeout = '1500ms'`);
      return this.turnState(tx, accountKey, consultationKey, turnKey, identityKeyProof);
    }, { accessMode: "read only" });
  }

  async beginTurn(accountKey: string, subjectKey: string, consultationKey: string, turnKey: string, identityKeyProof: string, ownerToken: string): ReturnType<UserAiAdmission["beginTurn"]> {
    if (!key(subjectKey) || !key(consultationKey) || !key(turnKey) || !owner(ownerToken)) return "denied";
    return this.account(accountKey, identityKeyProof, async (tx, now, day) => {
      await this.recoverUndispatched(tx, accountKey, now);
      const state = await this.turnState(tx, accountKey, consultationKey, turnKey, identityKeyProof);
      if (state !== "available") return state;
      const budget = (await tx.execute<{ turns: number }>(sql`SELECT turns FROM workers_ai_budget WHERE account_key=${accountKey}`)).rows[0];
      if (budget.turns >= this.policy.dailyCalls) return "denied";
      const userTurns = (await tx.execute<{ count: number }>(sql`SELECT count(*)::int AS count FROM workers_ai_attempts
        WHERE account_key=${accountKey} AND subject_key=${subjectKey} AND purpose='turn' AND created_at>=${day}`)).rows[0].count;
      if (userTurns >= this.policy.perUserDailyCalls) return "denied";
      await tx.execute(sql`INSERT INTO workers_ai_attempts (account_key, occurrence_key, owner_token, subject_key, consultation_key, purpose, micro_neurons, created_at, expires_at)
        VALUES (${accountKey}, ${turnKey}, ${ownerToken}::uuid, ${subjectKey}, ${consultationKey}, 'turn', 0, ${now}, ${replayExpiry(now)})`);
      await tx.execute(sql`UPDATE workers_ai_budget SET turns=turns+1 WHERE account_key=${accountKey}`);
      return "started";
    });
  }

  /** Request completion and physical child settlement are independent events.
   * All admission/settlement transitions serialize on the same account row. */
  private async finishTurn(tx: Tx, accountKey: string, turnKey: string, now: Date): Promise<void> {
    await tx.execute(sql`UPDATE workers_ai_attempts parent
      SET completed_at=${now}, expires_at=greatest(parent.expires_at,${new Date(now.getTime() + 86_400_000)})
      WHERE parent.account_key=${accountKey} AND parent.occurrence_key=${turnKey}
        AND parent.purpose='turn' AND parent.completed_at IS NULL AND parent.finish_requested_at IS NOT NULL
        AND NOT EXISTS (SELECT 1 FROM workers_ai_attempts child
          WHERE child.account_key=parent.account_key AND child.consultation_key=parent.consultation_key
            AND child.turn_key=parent.occurrence_key AND child.purpose<>'turn' AND child.completed_at IS NULL)`);
  }

  async endTurn(accountKey: string, turnKey: string, identityKeyProof: string, ownerToken: string): Promise<void> {
    if (!key(turnKey) || !owner(ownerToken)) throw new TypeError("Invalid turn reconciliation proof");
    await this.account(accountKey, identityKeyProof, async (tx, now) => {
      const owned = await tx.execute(sql`UPDATE workers_ai_attempts SET finish_requested_at=coalesce(finish_requested_at,${now})
        WHERE account_key=${accountKey} AND occurrence_key=${turnKey} AND owner_token=${ownerToken}::uuid
          AND purpose='turn' AND completed_at IS NULL RETURNING 1`);
      if (owned.rows.length) {
        // Once the owned request side closes, its unarmed children have no
        // possible path to dispatch. Armed children still require settlement.
        await tx.execute(sql`UPDATE workers_ai_attempts SET completed_at=${now},
          expires_at=greatest(expires_at,${replayExpiry(now)})
          WHERE account_key=${accountKey} AND turn_key=${turnKey} AND purpose<>'turn'
            AND completed_at IS NULL AND dispatch_started_at IS NULL`);
        await this.finishTurn(tx, accountKey, turnKey, now);
      }
    });
  }

  async reserve(r: ProviderReservation): Promise<boolean> {
    if (!key(r.identityKeyProof) || !key(r.occurrenceKey) || !owner(r.ownerToken) || (r.subjectKey !== null && !key(r.subjectKey)) ||
        (r.consultationKey !== null && !key(r.consultationKey)) || (r.turnKey !== null && !key(r.turnKey)) ||
        !["query", "document", "generation", "translation"].includes(r.purpose) ||
        (["document", "translation"].includes(r.purpose) ? !key(r.documentKey) : r.documentKey !== null) ||
        !Number.isSafeInteger(r.microNeurons) || r.microNeurons <= 0 || r.microNeurons > this.policy.dailyMicroNeurons ||
        (["query", "generation"].includes(r.purpose)
          ? !r.subjectKey || !r.consultationKey || !r.turnKey || !owner(r.turnOwnerToken)
          : r.subjectKey !== null || r.consultationKey !== null || r.turnKey !== null || r.turnOwnerToken !== null)) return false;
    return this.account(r.accountKey, r.identityKeyProof, async (tx, now, day) => {
      await this.recoverUndispatched(tx, r.accountKey, now);
      if (r.turnKey) {
        const turn = await tx.execute(sql`SELECT 1 FROM workers_ai_attempts WHERE account_key=${r.accountKey}
          AND occurrence_key=${r.turnKey} AND consultation_key=${r.consultationKey} AND subject_key=${r.subjectKey} AND purpose='turn'
          AND owner_token=${r.turnOwnerToken}::uuid AND completed_at IS NULL AND finish_requested_at IS NULL
          AND created_at>${leaseCutoff(now)} AND expires_at>${now}`);
        if (!turn.rows.length) return false;
        // A timed-out physical child must not overlap another provider call
        // even within the same request/turn. Settled children permit the next
        // distinct purpose while the request is still open.
        const child = await tx.execute(sql`SELECT 1 FROM workers_ai_attempts
          WHERE account_key=${r.accountKey} AND consultation_key=${r.consultationKey}
            AND turn_key=${r.turnKey} AND purpose<>'turn' AND completed_at IS NULL LIMIT 1`);
        if (child.rows.length) return false;
      }
      if (r.documentKey) {
        // The account lock serializes this check with reservation and
        // settlement. A new claim cannot overlap an unknown prior attempt.
        const pending = await tx.execute(sql`SELECT 1 FROM workers_ai_attempts
          WHERE account_key=${r.accountKey} AND purpose=${r.purpose}
            AND document_key=${r.documentKey} AND completed_at IS NULL LIMIT 1`);
        if (pending.rows.length) return false;
      }
      const state = (await tx.execute<{ reserved: string; interactive: string; backfill: string; calls: number; ai_calls: number }>(sql`
        SELECT reserved::text, interactive::text, backfill::text, calls, ai_calls FROM workers_ai_budget WHERE account_key=${r.accountKey}`)).rows[0];
      const interactive = r.purpose === "query" || r.purpose === "generation";
      const aiUsed = Number(state.interactive) + Number(state.backfill);
      if (state.calls >= this.policy.dailyCalls || Number(state.reserved) + r.microNeurons > this.policy.dailyMicroNeurons ||
          (r.purpose !== "translation" && state.ai_calls >= this.policy.dailyCalls - this.policy.translationReserveCalls) ||
          (r.purpose !== "translation" && aiUsed + r.microNeurons > this.policy.dailyMicroNeurons - this.policy.translationReserveMicroNeurons) ||
          (interactive && Number(state.interactive) + r.microNeurons > this.policy.interactiveMicroNeurons) ||
          (r.purpose === "document" && Number(state.backfill) + r.microNeurons > this.policy.backfillMicroNeurons)) return false;
      const active = (await tx.execute<{ count: number }>(sql`SELECT count(*)::int AS count FROM workers_ai_attempts
        WHERE account_key=${r.accountKey} AND purpose<>'turn' AND completed_at IS NULL`)).rows[0].count;
      // Unknown outcomes retain their slot until reconciled; an expired lease
      // is not evidence that the external operation stopped.
      if (active >= this.policy.concurrency) return false;
      if (r.purpose !== "translation" && active >= this.policy.concurrency - 1) return false;
      if (r.subjectKey) {
        const used = (await tx.execute<{ count: number }>(sql`SELECT count(*)::int AS count FROM workers_ai_attempts
          WHERE account_key=${r.accountKey} AND subject_key=${r.subjectKey} AND purpose<>'turn'
            AND (created_at>=${day} OR (dispatch_started_at IS NOT NULL
              AND (completed_at IS NULL OR completed_at>=${day})))`)).rows[0].count;
        if (used >= this.policy.perUserDailyCalls) return false;
      }
      const inserted = await tx.execute(sql`INSERT INTO workers_ai_attempts
        (account_key, occurrence_key, owner_token, subject_key, consultation_key, turn_key, document_key, purpose, micro_neurons, created_at, expires_at)
        VALUES (${r.accountKey}, ${r.occurrenceKey}, ${r.ownerToken}::uuid, ${r.subjectKey}, ${r.consultationKey}, ${r.turnKey}, ${r.documentKey}, ${r.purpose}, ${r.microNeurons}, ${now}, ${replayExpiry(now)})
        ON CONFLICT DO NOTHING RETURNING 1`);
      if (!inserted.rows.length) return false;
      await tx.execute(sql`UPDATE workers_ai_budget SET reserved=reserved+${r.microNeurons}, calls=calls+1, ai_calls=ai_calls+${r.purpose === "translation" ? 0 : 1},
        interactive=interactive+${interactive ? r.microNeurons : 0}, backfill=backfill+${r.purpose === "document" ? r.microNeurons : 0}
        WHERE account_key=${r.accountKey}`);
      return true;
    });
  }

  /** This is the only grant of physical dispatch authority. Never retry an
   * ambiguous dispatch grant; the provider reconciles it as never sent. */
  async startDispatch(accountKey: string, occurrenceKey: string, identityKeyProof: string, ownerToken: string): Promise<boolean> {
    if (!key(occurrenceKey) || !owner(ownerToken)) return false;
    return this.account(accountKey, identityKeyProof, async (tx, now, day) => {
      // A live unarmed lease can cross midnight, but its charge belongs to
      // yesterday. Reject it under the same account lock as the daily reset.
      // Armed unknown calls remain unresolved and excluded by the old fences.
      const result = await tx.execute(sql`UPDATE workers_ai_attempts child SET dispatch_started_at=${now}
        WHERE child.account_key=${accountKey} AND child.occurrence_key=${occurrenceKey} AND child.owner_token=${ownerToken}::uuid
          AND child.purpose<>'turn' AND child.completed_at IS NULL AND child.dispatch_started_at IS NULL
          AND child.created_at>${leaseCutoff(now)} AND child.created_at>=${day}
          AND (child.turn_key IS NULL OR EXISTS (SELECT 1 FROM workers_ai_attempts parent
            WHERE parent.account_key=child.account_key AND parent.occurrence_key=child.turn_key AND parent.purpose='turn'
              AND parent.completed_at IS NULL AND parent.finish_requested_at IS NULL AND parent.created_at>${leaseCutoff(now)}))
        RETURNING 1`);
      return result.rows.length === 1;
    });
  }

  async complete(accountKey: string, occurrenceKey: string, identityKeyProof: string, ownerToken: string): Promise<void> {
    if (!key(occurrenceKey) || !owner(ownerToken)) throw new TypeError("Invalid occurrence reconciliation proof");
    await this.account(accountKey, identityKeyProof, async (tx, now) => {
      const child = (await tx.execute<{ turn_key: string | null }>(sql`UPDATE workers_ai_attempts
        SET completed_at=${now}, expires_at=greatest(expires_at,${new Date(now.getTime() + 86_400_000)})
        WHERE account_key=${accountKey} AND occurrence_key=${occurrenceKey} AND owner_token=${ownerToken}::uuid
          AND purpose<>'turn' AND completed_at IS NULL RETURNING turn_key`)).rows[0];
      if (child?.turn_key) await this.finishTurn(tx, accountKey, child.turn_key, now);
    });
  }

  async cleanup(limit = 100): Promise<number> {
    if (!Number.isSafeInteger(limit) || limit < 1 || limit > 1000) throw new RangeError("Invalid cleanup limit");
    // Never remove an unresolved call OR its unfinished turn, even on expiry.
    // Crash/unknown outcomes need explicit safe reconciliation, not time-based release.
    return (await this.db.execute(sql`WITH old AS (SELECT account_key, occurrence_key FROM workers_ai_attempts
      WHERE expires_at<clock_timestamp() AND completed_at IS NOT NULL ORDER BY expires_at LIMIT ${limit} FOR UPDATE SKIP LOCKED)
      DELETE FROM workers_ai_attempts a USING old WHERE a.account_key=old.account_key AND a.occurrence_key=old.occurrence_key RETURNING 1`)).rows.length;
  }
}

export function createHyperdriveUserAiAdmission(connection: string, policy: UserAiPolicy): UserAiAdmission {
  async function run<T>(operation: (store: WorkersAiAdmissionStore) => Promise<T>): Promise<T> {
    const client = createWebClient(connection);
    try { await client.connect(); return await operation(new WorkersAiAdmissionStore(drizzle(client), policy)); }
    finally { bestEffortDiscardClient(client); }
  }
  return {
    observeTurn: (a, c, t, proof) => run(store => store.observeTurn(a, c, t, proof)),
    beginTurn: (a, s, c, t, proof, token) => run(store => store.beginTurn(a, s, c, t, proof, token)),
    endTurn: (a, t, proof, token) => run(store => store.endTurn(a, t, proof, token)),
    reserve: r => run(store => store.reserve(r)),
    startDispatch: (a, o, proof, token) => run(store => store.startDispatch(a, o, proof, token)),
    complete: (a, o, proof, token) => run(store => store.complete(a, o, proof, token)),
  };
}
