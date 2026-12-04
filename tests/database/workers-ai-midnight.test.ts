import { readFile } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { afterAll, beforeAll, beforeEach, expect, it } from "vitest";
import { WorkersAiAdmissionStore } from "../../db/workers-ai-admission";
import { WorkersAiProvider } from "../../app/consultant/workers-ai.server";
import { RetrievalAdmissionDeferredError, RetrievalFixtureRetryableError } from "../../db/forum-retrieval-document";
import type { ProviderReservation, UserAiAdmission, UserAiPolicy } from "../../app/consultant/provider-policy.server";

const url = process.env.DATABASE_URL;
if (!url || !["127.0.0.1", "localhost"].includes(new URL(url).hostname) || !new URL(url).pathname.endsWith("_test")) throw new Error("Disposable local *_test database required");
const schema = "workers_ai_midnight_test";
// Explicit pg_catalog position permits only this fixture's SQL clock override.
// The store, transactions, row locks and business SQL all run on real PG.
const pool = new Pool({ connectionString: url, options: "-c search_path=" + schema + ",pg_catalog" });
const db = drizzle(pool);
const key = (n: number) => n.toString(16).padStart(64, "0");
const token = (n: number) => "00000000-0000-4000-8000-" + String(n).padStart(12, "0");
const account = key(1), proof = key(2), subject = key(3);
const before = "2026-12-03T23:59:59.950Z", after = "2026-12-04T00:00:00.050Z";
let instant = before;
async function clock(value: string) { await pool.query("update fixture_clock set instant=$1", [value]); instant = value; }
const policy: UserAiPolicy = {
  account: "midnight-fixture", freePlanVerified: true, accountWideCutoffVerified: true,
  statelessDataPolicyVerified: true, tokenBoundVerified: true, dailyMicroNeurons: 1000,
  translationReserveMicroNeurons: 200, interactiveMicroNeurons: 400, backfillMicroNeurons: 400,
  dailyCalls: 4, translationReserveCalls: 1, perUserDailyCalls: 3, concurrency: 4, framingTokens: 32,
};
const store = () => new WorkersAiAdmissionStore(db, policy);
async function reservation(n: number, purpose: ProviderReservation["purpose"], options: {
  admission?: WorkersAiAdmissionStore; subjectKey?: string; microNeurons?: number;
} = {}): Promise<ProviderReservation> {
  const interactive = purpose === "query" || purpose === "generation";
  const actor = options.subjectKey ?? subject;
  if (interactive) expect(await (options.admission ?? store()).beginTurn(account, actor, key(n + 1000), key(n + 2000), proof, token(n + 2000))).toBe("started");
  return { accountKey: account, identityKeyProof: proof, occurrenceKey: key(n), ownerToken: token(n),
    subjectKey: interactive ? actor : null, consultationKey: interactive ? key(n + 1000) : null,
    turnKey: interactive ? key(n + 2000) : null, turnOwnerToken: interactive ? token(n + 2000) : null,
    documentKey: interactive ? null : key(n + 3000), purpose, microNeurons: options.microNeurons ?? (purpose === "translation" ? 200 : 400) };
}
async function settle(r: ProviderReservation) {
  await store().complete(account, r.occurrenceKey, proof, r.ownerToken);
  if (r.turnKey) await store().endTurn(account, r.turnKey, proof, r.turnOwnerToken!);
}
const dispatch = (r: ProviderReservation) => store().startDispatch(account, r.occurrenceKey, proof, r.ownerToken);
const budget = async (accountKey = account) => (await pool.query("select reserved::text, interactive::text, backfill::text, calls,ai_calls from workers_ai_budget where account_key=$1", [accountKey])).rows[0];
beforeAll(async () => {
  await pool.query("drop schema if exists " + schema + " cascade; create schema " + schema);
  await pool.query("create table fixture_clock (instant timestamptz not null)");
  for (const name of ["clock_timestamp", "statement_timestamp"]) {
    await pool.query(`create function ${schema}.${name}() returns timestamptz language sql volatile as 'select instant from ${schema}.fixture_clock'`);
  }
  await pool.query((await readFile("drizzle/0080_workers_ai_admission.sql", "utf8")).replaceAll('"public".', '"' + schema + '".'));
});
beforeEach(async () => {
  await pool.query("truncate workers_ai_attempts, workers_ai_budget, fixture_clock");
  await pool.query("insert into fixture_clock values ($1)", [before]);
  instant = before;
  expect((await pool.query("select clock_timestamp() as now")).rows[0].now.toISOString()).toBe(before);
});
afterAll(async () => { await pool.query("drop schema " + schema + " cascade"); await pool.end(); });

it.each(["query", "document", "generation", "translation"] as const)(
  "rejects unarmed prior-day %s, preserving same-window caps and no refunds", async purpose => {
    const old = await reservation(100, purpose);
    expect(await store().reserve(old)).toBe(true);
    const charged = await budget();
    expect(charged.calls).toBe(1);
    await clock(after);
    expect(await dispatch(old)).toBe(false);
    expect(await budget()).toMatchObject({ reserved: "0", calls: 0 });
    await settle(old);
    expect(await store().reserve(old)).toBe(false); // replay stays consumed
    const fresh = await reservation(101, purpose);
    expect(await store().reserve(fresh)).toBe(true);
    expect(await store().startDispatch(account, fresh.occurrenceKey, proof, token(999))).toBe(false);
    expect(await dispatch(fresh)).toBe(true);
    expect(await dispatch(fresh)).toBe(false);
    await settle(fresh);
    expect(await budget()).toEqual(charged); // no refund on completion
    const overflow = await reservation(102, purpose);
    if (purpose === "translation") {
      // Translation may use the shared balance beyond its protected reserve.
      expect(await store().reserve(overflow)).toBe(true);
    } else expect(await store().reserve(overflow)).toBe(false);
  });

it.each(["query", "document", "generation", "translation"] as const)("keeps an unknown armed %s charged and excluded across midnight", async purpose => {
  const unknown = await reservation(100, purpose);
  expect(await store().reserve(unknown)).toBe(true);
  expect(await dispatch(unknown)).toBe(true); // positive before midnight
  await clock(after);
  expect(await dispatch(unknown)).toBe(false);
  expect(await store().reserve(unknown)).toBe(false);
  expect(await budget()).toMatchObject({ reserved: String(unknown.microNeurons), calls: 1, ai_calls: purpose === "translation" ? 0 : 1 });
  await store().complete(account, unknown.occurrenceKey, proof, token(999));
  const attempt = (await pool.query("select completed_at, dispatch_started_at from workers_ai_attempts where occurrence_key=$1", [unknown.occurrenceKey])).rows[0];
  expect(attempt.completed_at).toBeNull();
  expect(attempt.dispatch_started_at).not.toBeNull();
  if (purpose === "document" || purpose === "translation") {
    const retry = { ...await reservation(101, purpose), documentKey: unknown.documentKey };
    expect(await store().reserve(retry)).toBe(false);
  } else {
    expect(await store().beginTurn(account, subject, unknown.consultationKey!, unknown.turnKey!, proof, token(999))).toBe("in-progress");
  }
});

it("charges a new-day child even when its live parent turn began before midnight", async () => {
  const r = await reservation(100, "query");
  await clock(after);
  expect(await store().reserve(r)).toBe(true);
  expect(await dispatch(r)).toBe(true);
  expect(await budget()).toMatchObject({ reserved: "400", interactive: "400", calls: 1 });
  const translation = await reservation(101, "translation");
  expect(await store().reserve(translation)).toBe(true);
  expect(await dispatch(translation)).toBe(true);
});

type ProviderMode = "same-day" | "post-CAS" | "pending" | "before-CAS" | "fence-denied";
it.each((["query", "document"] as const).flatMap(purpose =>
  (["same-day", "post-CAS", "pending", "before-CAS", "fence-denied"] as ProviderMode[]).map(mode => ({ purpose, mode }))))(
  "covers physical $purpose egress in its UTC day ($mode)", async ({ purpose, mode }) => {
    const text = purpose === "query" ? "task: search result | query: OAuth" : "title: Public clock source | text: ";
    const cost = (new TextEncoder().encode(text).length + 32) * 154;
    const p: UserAiPolicy = { ...policy, account: "physical-midnight", dailyMicroNeurons: cost + 2000,
      translationReserveMicroNeurons: 1000, interactiveMicroNeurons: purpose === "query" ? cost : 1000,
      backfillMicroNeurons: purpose === "document" ? cost : 1000,
      dailyCalls: 3, translationReserveCalls: 1, perUserDailyCalls: 2, concurrency: 3 };
    const client = await pool.connect();
    const real = new WorkersAiAdmissionStore(drizzle(client), p);
    const requests: ProviderReservation[] = [];
    const grants: { allowed: boolean; instant: string }[] = [];
    const physical: { instant: string; cost: number }[] = [];
    const providers: WorkersAiProvider[] = [];
    const lifetime: Promise<void>[] = [];
    let markEntered!: () => void, allowReturn!: () => void;
    const entered = new Promise<void>(resolve => { markEntered = resolve; });
    const released = new Promise<void>(resolve => { allowReturn = resolve; });
    let first = true;
    const admission: UserAiAdmission = {
      observeTurn: (...args) => real.observeTurn(...args), beginTurn: (...args) => real.beginTurn(...args),
      endTurn: (...args) => real.endTurn(...args), complete: (...args) => real.complete(...args),
      reserve: async r => { requests.push(r); expect(r.microNeurons).toBe(cost); return real.reserve(r); },
      startDispatch: async (...args) => {
        if (first && mode === "before-CAS") await clock(after);
        const allowed = await real.startDispatch(...args); grants.push({ allowed, instant }); return allowed;
      },
    };
    const proofCurrent = async () => {
      expect(grants.at(-1)?.allowed).toBe(true);
      if (first && ["post-CAS", "pending", "fence-denied"].includes(mode)) await clock(after);
      return !(first && mode === "fence-denied");
    };
    async function invoke() {
      const provider = new WorkersAiProvider({ run: async () => {
        // The admission client stays checked out: this independently acquired
        // connection must obtain the account lock during actual provider I/O.
        await pool.query("select 1 from workers_ai_budget where account_key=$1 for update nowait", [requests[0].accountKey]);
        physical.push({ instant, cost });
        if (first && mode === "pending") { markEntered(); await released; }
        return { data: [{ embedding: Array.from({ length: 256 }, (_, i) => i === 0 ? 1 : 0) }] };
      } }, p, "synthetic-physical-midnight-key-at-least-32-bytes", admission,
      purpose === "query" ? "fixture-actor" : null, async () => true, undefined,
      task => { lifetime.push(task); }, async prove => await proofCurrent() && await prove());
      providers.push(provider);
      if (purpose === "query") provider.bindTurn(randomUUID(), randomUUID());
      let output: readonly number[] = [];
      try {
        output = purpose === "query" ? await provider.embedQuery("OAuth", new AbortController().signal)
          : await provider.embed([{ kind: "title", locale: "en", text: "Public clock source" }],
            { occurrence: randomUUID(), attempt: randomUUID(), revalidate: proofCurrent });
      } catch (error) {
        expect(error instanceof RetrievalAdmissionDeferredError || error instanceof RetrievalFixtureRetryableError).toBe(true);
      }
      expect(await provider.endTurn()).toBe(true);
      return output.length === 256;
    }
    try {
      const firstWork = invoke();
      let firstResult: boolean, secondResult: boolean;
      if (mode === "pending") {
        await entered;
        expect(await providers[0].endTurn()).toBe(true);
        first = false;
        secondResult = await invoke();
        const pending = (await pool.query("select completed_at from workers_ai_attempts where account_key=$1 and occurrence_key=$2",
          [requests[0].accountKey, requests[0].occurrenceKey])).rows[0];
        expect(pending.completed_at).toBeNull();
        if (requests[0].turnKey) {
          const parent = (await pool.query("select completed_at,finish_requested_at from workers_ai_attempts where account_key=$1 and occurrence_key=$2",
            [requests[0].accountKey, requests[0].turnKey])).rows[0];
          expect(parent.completed_at).toBeNull(); expect(parent.finish_requested_at).not.toBeNull();
        }
        allowReturn(); firstResult = await firstWork;
      } else {
        firstResult = await firstWork; first = false; secondResult = await invoke();
      }
      await Promise.all(lifetime);
      expect(firstResult).toBe(!["before-CAS", "fence-denied"].includes(mode));
      expect(secondResult).toBe(mode === "before-CAS");
      expect(grants[0]).toEqual({ allowed: mode !== "before-CAS", instant: mode === "before-CAS" ? after : before });
      expect(physical).toHaveLength(mode === "fence-denied" ? 0 : 1);
      expect(physical.filter(call => call.instant === after).reduce((sum, call) => sum + call.cost, 0)).toBeLessThanOrEqual(p.dailyMicroNeurons);
      expect(await budget(requests[0].accountKey)).toMatchObject({ reserved: String(cost), calls: 1, ai_calls: 1 });
      // Known physical settlement (or proven never-sent denial) consumes the
      // reservation; neither replay nor completion refunds this UTC day.
      expect(await real.reserve(requests[0])).toBe(false);
      const attempt = (await pool.query("select completed_at,dispatch_started_at from workers_ai_attempts where account_key=$1 and occurrence_key=$2",
        [requests[0].accountKey, requests[0].occurrenceKey])).rows[0];
      expect(attempt.completed_at).not.toBeNull();
      expect(attempt.dispatch_started_at === null).toBe(mode === "before-CAS");
    } finally {
      allowReturn();
      await Promise.all(lifetime);
      client.release();
    }
  });

it.each(["query", "generation"] as const)("retains the carried per-user %s charge after settlement", async purpose => {
  const admission = new WorkersAiAdmissionStore(db, { ...policy, perUserDailyCalls: 1 });
  const old = await reservation(100, purpose, { admission, microNeurons: 100 });
  expect(await admission.reserve(old)).toBe(true);
  expect(await dispatch(old)).toBe(true);
  await clock(after);
  await admission.endTurn(account, old.turnKey!, proof, old.turnOwnerToken!);
  await admission.complete(account, old.occurrenceKey, proof, old.ownerToken);
  const sameUser = await reservation(101, "query", { admission, microNeurons: 100 });
  expect(await admission.reserve(sameUser)).toBe(false);
  const otherUser = await reservation(102, "query", { admission, subjectKey: key(99), microNeurons: 100 });
  expect(await admission.reserve(otherUser)).toBe(true);
  expect(await budget()).toMatchObject({ reserved: "200", interactive: "200", calls: 2 });
});

it("preserves translation cost headroom and the account ceiling after carry", async () => {
  const old = await reservation(100, "query");
  expect(await store().reserve(old)).toBe(true); expect(await dispatch(old)).toBe(true);
  await clock(after); await settle(old);
  const document = await reservation(101, "document");
  expect(await store().reserve(document)).toBe(true); expect(await dispatch(document)).toBe(true);
  await settle(document);
  expect(await budget()).toMatchObject({ reserved: "800", interactive: "400", backfill: "400", calls: 2, ai_calls: 2 });
  const ai = await reservation(102, "document", { microNeurons: 1 });
  expect(await store().reserve(ai)).toBe(false);
  const translation = await reservation(103, "translation");
  expect(await store().reserve(translation)).toBe(true); expect(await dispatch(translation)).toBe(true);
  await settle(translation);
  expect(await budget()).toMatchObject({ reserved: "1000", calls: 3, ai_calls: 2 });
  expect(await store().reserve(await reservation(104, "translation", { microNeurons: 1 }))).toBe(false);
});

it("preserves translation call headroom when old armed AI calls cross midnight", async () => {
  const admission = new WorkersAiAdmissionStore(db, { ...policy, dailyMicroNeurons: 10000,
    translationReserveMicroNeurons: 2000, interactiveMicroNeurons: 4000, backfillMicroNeurons: 4000,
    dailyCalls: 3, translationReserveCalls: 1, perUserDailyCalls: 2 });
  const old = await reservation(100, "document", { microNeurons: 10 });
  expect(await admission.reserve(old)).toBe(true); expect(await admission.startDispatch(account, old.occurrenceKey, proof, old.ownerToken)).toBe(true);
  await clock(after); await admission.complete(account, old.occurrenceKey, proof, old.ownerToken);
  const next = await reservation(101, "document", { microNeurons: 10 });
  expect(await admission.reserve(next)).toBe(true);
  await admission.complete(account, next.occurrenceKey, proof, next.ownerToken);
  expect(await admission.reserve(await reservation(102, "document", { microNeurons: 10 }))).toBe(false);
  const translation = await reservation(103, "translation", { microNeurons: 10 });
  expect(await admission.reserve(translation)).toBe(true);
  expect(await admission.reserve(await reservation(104, "translation", { microNeurons: 10 }))).toBe(false);
  expect(await budget()).toMatchObject({ reserved: "30", backfill: "20", calls: 3, ai_calls: 2 });
});

it("carries all four physical purposes once and retains unresolved concurrency", async () => {
  const attempts: ProviderReservation[] = [];
  for (const [n, purpose, cost] of [[100, "query", 200], [101, "generation", 200], [102, "document", 400], [103, "translation", 200]] as const) {
    const r = await reservation(n, purpose, { microNeurons: cost });
    expect(await store().reserve(r)).toBe(true); expect(await dispatch(r)).toBe(true); attempts.push(r);
  }
  await clock(after);
  expect(await store().reserve(await reservation(104, "translation", { microNeurons: 1 }))).toBe(false);
  expect(await budget()).toEqual({ reserved: "1000", interactive: "400", backfill: "400", calls: 4, ai_calls: 3 });
  for (const r of attempts) await settle(r);
  expect(await budget()).toMatchObject({ reserved: "1000", calls: 4, ai_calls: 3 });
  expect(await store().reserve(await reservation(105, "translation", { microNeurons: 1 }))).toBe(false);
});

it("carries an armed unknown over multiple days without finishing its request or replay", async () => {
  const old = await reservation(100, "query", { microNeurons: 100 });
  expect(await store().reserve(old)).toBe(true); expect(await dispatch(old)).toBe(true);
  await store().endTurn(account, old.turnKey!, proof, old.turnOwnerToken!);
  for (const day of [after, "2026-12-05T00:00:00.050Z"]) {
    await clock(day);
    expect(await store().beginTurn(account, subject, old.consultationKey!, key(999), proof, token(999))).toBe("in-progress");
    expect(await budget()).toMatchObject({ reserved: "100", interactive: "100", calls: 1, ai_calls: 1 });
    expect(await store().cleanup()).toBe(0);
    await store().complete(account, old.occurrenceKey, proof, token(999));
    const rows = (await pool.query("select completed_at from workers_ai_attempts where account_key=$1", [account])).rows;
    expect(rows).toHaveLength(2); expect(rows.every(row => row.completed_at === null)).toBe(true);
  }
  await store().complete(account, old.occurrenceKey, proof, old.ownerToken);
  expect((await pool.query("select completed_at from workers_ai_attempts where account_key=$1", [account])).rows.every(row => row.completed_at !== null)).toBe(true);
  expect(await budget()).toMatchObject({ reserved: "100", calls: 1 });
  expect(await store().reserve(old)).toBe(false);
});

it("does not carry a physical attempt known settled before midnight", async () => {
  const old = await reservation(100, "document");
  expect(await store().reserve(old)).toBe(true); expect(await dispatch(old)).toBe(true); await settle(old);
  await clock(after);
  expect(await store().reserve(await reservation(101, "document"))).toBe(true);
  expect(await budget()).toMatchObject({ reserved: "400", backfill: "400", calls: 1, ai_calls: 1 });
  expect(await store().reserve(old)).toBe(false);
});

it("blocks excess historical armed exposure without blocking known settlement", async () => {
  // Reachable under the predecessor's zero-reset: one large unknown document
  // per day for three days, within its three AI concurrency slots. Every row
  // and the previous day's budget satisfy the unchanged native schema.
  await pool.query("insert into workers_ai_budget(account_key,identity_key_proof,window_start,reserved,backfill,calls,ai_calls) values($1,$2,$3,4500000000,4500000000,1,1)", [account, proof, "2026-12-03T00:00:00Z"]);
  const old: ProviderReservation[] = [];
  for (const [n, date] of [[100, "2026-12-01"], [101, "2026-12-02"], [102, "2026-12-03"]] as const) {
    const r = await reservation(n, "document", { microNeurons: 4_500_000_000 }); old.push(r);
    await pool.query(`insert into workers_ai_attempts(account_key,occurrence_key,owner_token,document_key,purpose,micro_neurons,created_at,expires_at,dispatch_started_at)
      values($1,$2,$3,$4,'document',4500000000,$5::timestamptz,$5::timestamptz+interval '1 day',$5::timestamptz)`,
    [account, r.occurrenceKey, r.ownerToken, r.documentKey, date + "T23:59:59Z"]);
  }
  await clock(after);
  for (const r of old) await store().complete(account, r.occurrenceKey, proof, r.ownerToken);
  expect(await budget()).toMatchObject({ reserved: "10000000000", backfill: "10000000000", calls: 3, ai_calls: 3 });
  expect(await store().reserve(await reservation(103, "translation", { microNeurons: 1 }))).toBe(false);
  await clock("2026-12-05T00:00:00.050Z");
  expect(await store().reserve(await reservation(104, "document", { microNeurons: 10 }))).toBe(true);
  expect(await budget()).toMatchObject({ reserved: "10", backfill: "10", calls: 1, ai_calls: 1 });
});
