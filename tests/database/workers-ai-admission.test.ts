import { readFile } from "node:fs/promises";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { WorkersAiAdmissionStore } from "../../db/workers-ai-admission";
import { WorkersAiProvider, type WorkersAiBinding } from "../../app/consultant/workers-ai.server";
import { RetrievalAdmissionDeferredError } from "../../db/forum-retrieval-document";
import { USER_AI_EMBEDDING_MODEL, USER_AI_GENERATION_MODEL, type ProviderReservation, type UserAiAdmission, type UserAiPolicy } from "../../app/consultant/provider-policy.server";

const url = process.env.DATABASE_URL;
if (!url || !["127.0.0.1", "localhost"].includes(new URL(url).hostname) || !new URL(url).pathname.endsWith("_test")) throw new Error("Disposable local *_test database required");
const schema = "workers_ai_admission_test";
const pool = new Pool({ connectionString: url, options: "-c search_path=" + schema, max: 8 });
const db = drizzle(pool);
const policy: UserAiPolicy = {
  account: "synthetic", freePlanVerified: true, accountWideCutoffVerified: true, statelessDataPolicyVerified: true, tokenBoundVerified: true,
  dailyMicroNeurons: 1000, translationReserveMicroNeurons: 400, interactiveMicroNeurons: 500, backfillMicroNeurons: 100,
  dailyCalls: 20, translationReserveCalls: 4, perUserDailyCalls: 10, concurrency: 4, framingTokens: 32,
};
const store = () => new WorkersAiAdmissionStore(db, policy);
const k = (n: number) => n.toString(16).padStart(64, "0");
const account = k(1), subject = k(2), consultation = k(3), turn = k(4), proof = k(9000);
const token = (identity: string) => "00000000-0000-4000-8000-" + identity.slice(-12);
const request = (id: number, purpose: ProviderReservation["purpose"] = "document", cost = 10): ProviderReservation => ({
  accountKey: account, identityKeyProof: proof, occurrenceKey: k(id), ownerToken: token(k(id)),
  turnOwnerToken: null, subjectKey: null, consultationKey: null, turnKey: null,
  documentKey: ["document", "translation"].includes(purpose) ? k(id + 10000) : null, purpose, microNeurons: cost,
});
const interactive = (id: number, cost = 10): ProviderReservation => ({ ...request(id, "query", cost), subjectKey: subject, consultationKey: consultation, turnKey: turn, turnOwnerToken: token(turn) });
async function counters() { return (await pool.query("select * from workers_ai_budget where account_key=$1", [account])).rows[0]; }
beforeAll(async () => {
  await pool.query("drop schema if exists " + schema + " cascade; create schema " + schema);
  await pool.query((await readFile("drizzle/0080_workers_ai_admission.sql", "utf8")).replaceAll('"public".', '"' + schema + '".'));
});
beforeEach(async () => { await pool.query("truncate workers_ai_attempts, workers_ai_budget"); });
afterEach(() => vi.restoreAllMocks());
afterAll(async () => { await pool.query("drop schema " + schema + " cascade"); await pool.end(); });

describe("shared account Workers AI reservation", () => {
  it("serializes concurrent reservations and never overspends backfill", async () => {
    const results = await Promise.all(Array.from({ length: 12 }, (_, i) => store().reserve(request(100 + i, "document", 50))));
    expect(results.filter(Boolean)).toHaveLength(2);
    expect(await counters()).toMatchObject({ reserved: "100", backfill: "100", calls: 2 });
  });

  it("deduplicates the same occurrence across workers/restarts without charging twice", async () => {
    const results = await Promise.all(Array.from({ length: 8 }, () => store().reserve(request(100))));
    expect(results.filter(Boolean)).toHaveLength(1);
    await store().complete(account, k(100), proof, token(k(100)));
    expect(await store().reserve(request(100))).toBe(false);
    expect(await counters()).toMatchObject({ calls: 1, reserved: "10" });
  });

  it("serializes document retry scope across distinct attempts and deduplicates each settled attempt", async () => {
    const first = request(100);
    const next = { ...request(101), documentKey: first.documentKey };
    const separate = request(102);
    expect(await store().reserve(first)).toBe(true);
    expect(await store().startDispatch(account, first.occurrenceKey, proof, first.ownerToken)).toBe(true);
    expect(await store().reserve(next)).toBe(false);
    expect(await store().reserve(separate)).toBe(true);
    expect(await counters()).toMatchObject({ calls: 2, reserved: "20" });
    await pool.query("update workers_ai_attempts set created_at=clock_timestamp()-interval '61 seconds' where occurrence_key=$1", [first.occurrenceKey]);
    expect(await store().cleanup()).toBe(0);
    expect(await store().reserve(next)).toBe(false);
    await store().complete(account, first.occurrenceKey, proof, first.ownerToken);
    expect(await store().reserve(first)).toBe(false);
    expect(await store().reserve(next)).toBe(true);
    await store().complete(account, next.occurrenceKey, proof, next.ownerToken);
    expect(await store().reserve(next)).toBe(false);
    expect(await counters()).toMatchObject({ calls: 3, reserved: "30" });
  });

  it("preserves the full translation reserve after interactive and backfill exhaustion", async () => {
    expect(await store().beginTurn(account, subject, consultation, turn, proof, token(turn))).toBe("started");
    expect(await store().reserve(interactive(100, 500))).toBe(true);
    await store().complete(account, k(100), proof, token(k(100)));
    expect(await store().reserve(request(101, "document", 100))).toBe(true);
    await store().complete(account, k(101), proof, token(k(101)));
    expect(await store().reserve(interactive(102, 1))).toBe(false);
    expect(await store().reserve(request(103, "translation", 400))).toBe(true);
    expect(await counters()).toMatchObject({ reserved: "1000", interactive: "500", backfill: "100", calls: 3 });
  });

  it("keeps one concurrency slot available for translations and holds unknown slots", async () => {
    const p = { ...policy, backfillMicroNeurons: 100 };
    const admission = new WorkersAiAdmissionStore(db, p);
    for (let i = 100; i < 103; i++) {
      expect(await admission.reserve(request(i, "document", 1))).toBe(true);
      expect(await admission.startDispatch(account, k(i), proof, token(k(i)))).toBe(true);
    }
    expect(await admission.reserve(request(103, "document", 1))).toBe(false);
    expect(await admission.reserve(request(104, "translation", 1))).toBe(true);
    expect(await admission.startDispatch(account, k(104), proof, token(k(104)))).toBe(true);
    await pool.query("update workers_ai_attempts set created_at=clock_timestamp()-interval '2 days',expires_at=clock_timestamp()-interval '1 day'");
    expect(await admission.cleanup()).toBe(0);
    expect(await admission.reserve(request(105, "translation", 1))).toBe(false);
    await admission.complete(account, k(100), proof, token(k(100)));
    // A late settlement refreshes the replay marker instead of immediately
    // making the just-settled occurrence eligible to be issued again.
    expect(await admission.cleanup()).toBe(0);
    await pool.query("update workers_ai_attempts set expires_at=clock_timestamp()-interval '1 second' where occurrence_key=$1", [k(100)]);
    expect(await admission.cleanup()).toBe(1);
    expect(await admission.reserve(request(105, "translation", 1))).toBe(true);
  });

  it("reserves translation calls even after AI reaches its daily call cap", async () => {
    const admission = new WorkersAiAdmissionStore(db, { ...policy, dailyCalls: 5, translationReserveCalls: 2, perUserDailyCalls: 3 });
    for (let i = 100; i < 103; i++) {
      expect(await admission.reserve(request(i, "document", 1))).toBe(true); await admission.complete(account, k(i), proof, token(k(i)));
    }
    expect(await admission.reserve(request(104, "document", 1))).toBe(false);
    expect(await admission.reserve(request(105, "translation", 1))).toBe(true);
  });

  it("allows only one in-flight turn per consultation and rejects replay after completion", async () => {
    expect(await store().beginTurn(account, subject, consultation, turn, proof, token(turn))).toBe("started");
    expect(await store().beginTurn(account, subject, consultation, k(5), proof, token(k(5)))).toBe("in-progress");
    await store().endTurn(account, turn, proof, token(turn));
    expect(await store().beginTurn(account, subject, consultation, turn, proof, token(turn))).toBe("completed");
    expect(await store().beginTurn(account, subject, consultation, k(5), proof, token(k(5)))).toBe("started");
    expect(await store().reserve(interactive(100))).toBe(false);
  });

  it("enforces per-user calls independently of new consultations", async () => {
    const admission = new WorkersAiAdmissionStore(db, { ...policy, perUserDailyCalls: 1 });
    expect(await admission.beginTurn(account, subject, consultation, turn, proof, token(turn))).toBe("started");
    expect(await admission.reserve(interactive(100))).toBe(true); await admission.complete(account, k(100), proof, token(k(100)));
    await admission.endTurn(account, turn, proof, token(turn));
    expect(await admission.beginTurn(account, subject, k(6), k(7), proof, token(k(7)))).toBe("denied");
    expect(await admission.reserve({ ...interactive(101), consultationKey: k(6), turnKey: k(7), turnOwnerToken: token(k(7)) })).toBe(false);
    // Another subject can still be admitted; quota is not a consultation ID.
    const another = k(88);
    expect(await admission.beginTurn(account, another, k(6), k(7), proof, token(k(7)))).toBe("started");
    expect(await admission.reserve({ ...interactive(101), subjectKey: another, consultationKey: k(6), turnKey: k(7), turnOwnerToken: token(k(7)) })).toBe(true);
  });

  it("also enforces physical-call quota within a single admitted turn", async () => {
    const admission = new WorkersAiAdmissionStore(db, { ...policy, perUserDailyCalls: 1 });
    expect(await admission.beginTurn(account, subject, consultation, turn, proof, token(turn))).toBe("started");
    expect(await admission.reserve(interactive(100))).toBe(true);
    await admission.complete(account, k(100), proof, token(k(100)));
    expect(await admission.reserve({ ...interactive(101), purpose: "generation" })).toBe(false);
    await admission.endTurn(account, turn, proof, token(turn));
    expect(await counters()).toMatchObject({ turns: 1, calls: 1 });
  });

  it("bounds no-call turn attempts across consultation IDs and verifies the parent subject", async () => {
    const admission = new WorkersAiAdmissionStore(db, { ...policy, perUserDailyCalls: 1 });
    expect(await admission.beginTurn(account, subject, consultation, turn, proof, token(turn))).toBe("started");
    expect(await admission.reserve({ ...interactive(100), subjectKey: k(88) })).toBe(false);
    expect(await admission.reserve({ ...interactive(101), purpose: "document" })).toBe(false);
    await admission.endTurn(account, turn, proof, token(turn));
    expect(await admission.beginTurn(account, subject, k(6), k(7), proof, token(k(7)))).toBe("denied");
    expect(await counters()).toMatchObject({ turns: 1, calls: 0 });
    expect(await admission.beginTurn(account, k(88), k(6), k(7), proof, token(k(7)))).toBe("started");
    expect(await counters()).toMatchObject({ turns: 2, calls: 0 });
  });

  it("resets only at a database-owned UTC day and not when deployment limits change", async () => {
    expect(await store().reserve(request(100, "document", 100))).toBe(true);
    await store().complete(account, k(100), proof, token(k(100)));
    const stricter = new WorkersAiAdmissionStore(db, { ...policy, backfillMicroNeurons: 50 });
    expect(await stricter.reserve(request(101))).toBe(false);
    await pool.query("update workers_ai_budget set window_start=window_start-interval '1 day'");
    expect(await stricter.reserve(request(101))).toBe(true);
    const r = await counters();
    expect(r.reserved).toBe("10"); expect(r.window_start.toISOString()).toMatch(/T00:00:00.000Z$/u);
  });
});


describe("U5 durable request-finished and physical-settlement state", () => {
  it("observes existing turns without writing or charging an account", async () => {
    const admission = store();
    expect(await admission.observeTurn(account, consultation, turn, proof)).toBe("available");
    expect(await counters()).toBeUndefined();
    expect(await admission.beginTurn(account, subject, consultation, turn, proof, token(turn))).toBe("started");
    expect(await admission.observeTurn(account, consultation, k(5), proof)).toBe("in-progress");
    expect(await admission.observeTurn(account, consultation, turn, proof)).toBe("in-progress");
    expect(await admission.observeTurn(account, consultation, turn, k(9001))).toBe("denied");
    expect(await counters()).toMatchObject({ calls: 0, turns: 1 });
    await admission.endTurn(account, turn, proof, token(turn));
    expect(await admission.observeTurn(account, consultation, turn, proof)).toBe("completed");
    expect(await admission.observeTurn(account, consultation, k(5), proof)).toBe("available");
    expect(await counters()).toMatchObject({ calls: 0, turns: 1 });
  });

  it("does not finish on the first settled child while the request remains open", async () => {
    const admission = store();
    expect(await admission.beginTurn(account, subject, consultation, turn, proof, token(turn))).toBe("started");
    expect(await admission.reserve(interactive(100))).toBe(true);
    expect(await admission.startDispatch(account, k(100), proof, token(k(100)))).toBe(true);
    const generation = { ...interactive(101), purpose: "generation" as const };
    expect(await admission.reserve(generation)).toBe(false); // physical child still pending
    await admission.complete(account, k(100), proof, token(k(100)));
    expect(await admission.beginTurn(account, subject, consultation, turn, proof, token(turn))).toBe("in-progress");
    expect(await admission.beginTurn(account, subject, consultation, k(5), proof, token(k(5)))).toBe("in-progress");
    expect(await admission.reserve(generation)).toBe(true);
    expect(await admission.startDispatch(account, k(101), proof, token(k(101)))).toBe(true);
    await admission.endTurn(account, turn, proof, token(turn));
    expect(await admission.beginTurn(account, subject, consultation, turn, proof, token(turn))).toBe("in-progress");
    expect(await admission.reserve(interactive(102))).toBe(false);
    await admission.complete(account, k(101), proof, token(k(101)));
    expect(await admission.beginTurn(account, subject, consultation, turn, proof, token(turn))).toBe("completed");
    expect(await admission.beginTurn(account, subject, consultation, k(5), proof, token(k(5)))).toBe("started");
    expect(await counters()).toMatchObject({ calls: 2, reserved: "20" });
  });

  it("serializes either ordering of request finish and physical settlement", async () => {
    const admission = store();
    expect(await admission.beginTurn(account, subject, consultation, turn, proof, token(turn))).toBe("started");
    expect(await admission.reserve(interactive(100))).toBe(true);
    expect(await admission.startDispatch(account, k(100), proof, token(k(100)))).toBe(true);
    await Promise.all([store().endTurn(account, turn, proof, token(turn)), store().complete(account, k(100), proof, token(k(100)))]);
    expect(await admission.beginTurn(account, subject, consultation, turn, proof, token(turn))).toBe("completed");
    await admission.complete(account, turn, proof, token(turn)); // not a child capability
    expect(await admission.beginTurn(account, subject, consultation, k(5), proof, token(k(5)))).toBe("started");
    await admission.complete(account, k(5), proof, token(k(5)));
    expect(await admission.beginTurn(account, subject, consultation, k(5), proof, token(k(5)))).toBe("in-progress");
  });

  it("retains an unresolved turn and its physical child beyond expiry and cleanup", async () => {
    const admission = store();
    expect(await admission.beginTurn(account, subject, consultation, turn, proof, token(turn))).toBe("started");
    expect(await admission.reserve(interactive(100))).toBe(true);
    expect(await admission.startDispatch(account, k(100), proof, token(k(100)))).toBe(true);
    await admission.endTurn(account, turn, proof, token(turn));
    await pool.query("update workers_ai_attempts set created_at=clock_timestamp()-interval '2 days', expires_at=clock_timestamp()-interval '1 day'");
    expect(await admission.cleanup()).toBe(0);
    expect(await store().beginTurn(account, subject, consultation, turn, proof, token(turn))).toBe("in-progress");
    expect(await store().beginTurn(account, subject, consultation, k(5), proof, token(k(5)))).toBe("in-progress");
    expect(await admission.reserve(interactive(101))).toBe(false);
    await store().complete(account, k(100), proof, token(k(100)));
    expect(await admission.cleanup()).toBe(0); // recently settled marker
    expect(await admission.beginTurn(account, subject, consultation, turn, proof, token(turn))).toBe("completed");
    expect(await admission.beginTurn(account, subject, consultation, k(5), proof, token(k(5)))).toBe("started");
  });

  it("only reconciles the owned invocation; expired unarmed leases cannot dispatch", async () => {
    const admission = store();
    expect(await admission.beginTurn(account, subject, consultation, turn, proof, token(turn))).toBe("started");
    expect(await admission.reserve(interactive(100))).toBe(true);
    expect(await admission.reserve({ ...interactive(101), turnOwnerToken: token(k(999)) })).toBe(false);
    expect(await admission.startDispatch(account, k(100), proof, token(k(999)))).toBe(false);
    await admission.complete(account, k(100), proof, token(k(999)));
    await admission.endTurn(account, turn, proof, token(k(999)));
    expect(await admission.observeTurn(account, consultation, turn, proof)).toBe("in-progress");
    expect((await pool.query("select count(*)::int as n from workers_ai_attempts where completed_at is null")).rows[0].n).toBe(2);
    await pool.query("update workers_ai_attempts set created_at=clock_timestamp()-interval '61 seconds'");
    expect(await admission.startDispatch(account, k(100), proof, token(k(100)))).toBe(false);
    expect(await admission.observeTurn(account, consultation, turn, proof)).toBe("completed");
    expect(await admission.beginTurn(account, subject, consultation, k(5), proof, token(k(5)))).toBe("started");
    expect((await pool.query("select count(*)::int as n from workers_ai_attempts where completed_at is null and purpose<>'turn'")).rows[0].n).toBe(0);
    expect(await admission.reserve({ ...interactive(101), turnKey: k(5), turnOwnerToken: token(k(5)) })).toBe(true);
    expect(await admission.startDispatch(account, k(101), proof, token(k(101)))).toBe(true);
    expect(await admission.startDispatch(account, k(101), proof, token(k(101)))).toBe(false);
    await admission.complete(account, k(101), proof, token(k(101)));
    await admission.endTurn(account, k(5), proof, token(k(5)));
    expect(await counters()).toMatchObject({ turns: 2, calls: 2, reserved: "20" });
  });

  it("finishes an owned unarmed child on request close without refunding or permitting late dispatch", async () => {
    const admission = store();
    expect(await admission.beginTurn(account, subject, consultation, turn, proof, token(turn))).toBe("started");
    expect(await admission.reserve(interactive(100))).toBe(true);
    await admission.endTurn(account, turn, proof, token(turn));
    expect(await admission.startDispatch(account, k(100), proof, token(k(100)))).toBe(false);
    expect(await admission.observeTurn(account, consultation, turn, proof)).toBe("completed");
    expect(await counters()).toMatchObject({ calls: 1, turns: 1, reserved: "10" });
    expect((await pool.query("select count(*)::int as n from workers_ai_attempts where completed_at is null")).rows[0].n).toBe(0);
  });

  it("database-rejects a raw or malformed namespace proof", async () => {
    await expect(pool.query("insert into workers_ai_budget(account_key,identity_key_proof,window_start) values($1,$2,now())",
      [account, "raw-secret-not-a-proof"])).rejects.toMatchObject({ code: "23514", constraint: "workers_ai_budget_identity_key_proof_check" });
  });

  it("fails closed on accidental identity-key replacement, including completion", async () => {
    const admission = store();
    expect(await admission.beginTurn(account, subject, consultation, turn, proof, token(turn))).toBe("started");
    expect(await admission.reserve(interactive(100))).toBe(true);
    const replacement = k(9001);
    await expect(store().beginTurn(account, subject, k(6), k(7), replacement, token(k(7)))).rejects.toThrow("namespace mismatch");
    await expect(store().reserve({ ...request(101), identityKeyProof: replacement })).rejects.toThrow("namespace mismatch");
    await expect(store().complete(account, k(100), replacement, token(k(100)))).rejects.toThrow("namespace mismatch");
    await expect(store().endTurn(account, turn, replacement, token(turn))).rejects.toThrow("namespace mismatch");
    expect(await counters()).toMatchObject({ identity_key_proof: proof, calls: 1, turns: 1 });
    expect(await admission.beginTurn(account, subject, consultation, k(5), proof, token(k(5)))).toBe("in-progress");
    await admission.endTurn(account, turn, proof, token(turn));
    await admission.complete(account, k(100), proof, token(k(100)));
    expect(await admission.beginTurn(account, subject, consultation, turn, proof, token(turn))).toBe("completed");
  });
});

const providerPolicy: UserAiPolicy = {
  ...policy, account: "synthetic-provider-lifecycle", dailyMicroNeurons: 1_000_000_000,
  translationReserveMicroNeurons: 400_000_000, interactiveMicroNeurons: 500_000_000,
  backfillMicroNeurons: 100_000_000, dailyCalls: 100, translationReserveCalls: 10,
};
const stableKey = "synthetic-stable-u5-identity-key-at-least-32-bytes";
const vector = Array.from({ length: 256 }, (_, i) => i === 0 ? 1 : 0);
const generationOutput = { choices: [{ message: { content: JSON.stringify({ text: "OAuth redirect URI matching.", evidenceIds: ["e0"] }) }, finish_reason: "stop" }] };
const explanation = { locale: "en", question: "What is this topic about?", evidence: [{ id: "e0", text: "OAuth redirect URI matching." }] };
function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>(done => { resolve = done; });
  return { promise, resolve };
}

describe("U5 provider lifecycle through real PostgreSQL admission", () => {
  it.each(["generation", "query"] as const)("keeps a timed-out %s turn busy across provider instances until physical settlement", async purpose => {
    const pending = deferred<unknown>();
    const keepAlive: Promise<void>[] = [];
    const clock = vi.spyOn(Date, "now").mockReturnValue(1_796_000_000_000);
    let oldCalls = 0, newCalls = 0;
    const first = new WorkersAiProvider({ run: async () => { oldCalls++; return pending.promise; } }, providerPolicy,
      stableKey, new WorkersAiAdmissionStore(db, providerPolicy), "ordinary-actor", async () => true, undefined,
      task => keepAlive.push(task));
    const nextBinding: WorkersAiBinding = { run: async () => {
      newCalls++;
      return purpose === "generation" ? generationOutput : { data: [{ embedding: vector }] };
    } };
    function next(turnId: string, identity = stableKey) {
      const instance = new WorkersAiProvider(nextBinding, providerPolicy, identity,
        new WorkersAiAdmissionStore(db, providerPolicy), "ordinary-actor", async () => true);
      if (purpose === "generation") instance.bindTurn("consultation", turnId);
      return instance;
    }
    if (purpose === "generation") first.bindTurn("consultation", "first");
    async function invoke(instance: WorkersAiProvider, query = "OAuth") {
      try {
        return purpose === "generation" ? await instance.generate(explanation, async () => true)
          : await instance.embedQuery(query, new AbortController().signal);
      } finally { await instance.endTurn(); }
    }
    const fallback = purpose === "generation" ? null : [];
    try {
      expect(await invoke(first)).toEqual(fallback);
      expect(oldCalls).toBe(1);
      const stored = await pool.query("select purpose,completed_at,finish_requested_at from workers_ai_attempts order by purpose");
      expect(stored.rows).toHaveLength(2);
      expect(stored.rows.find(row => row.purpose === "turn")).toMatchObject({ completed_at: null, finish_requested_at: expect.any(Date) });
      expect(stored.rows.find(row => row.purpose === purpose)).toMatchObject({ completed_at: null });
      const second = next("second");
      expect(await invoke(second, "OAuth")).toEqual(fallback);
      expect(second.replayStatus).toBe("in-progress");
      expect(newCalls).toBe(0);
      if (purpose === "query") {
        clock.mockReturnValue(1_796_000_060_000);
        const sameAfterMinute = next("same-after-minute");
        expect(await invoke(sameAfterMinute, " OAuth ")).toEqual([]);
        expect(sameAfterMinute.replayStatus).toBe("in-progress");
        expect(newCalls).toBe(0);
        const independent = next("independent");
        expect(await invoke(independent, "independent query")).toEqual(vector);
        expect(independent.replayStatus).toBeNull();
        expect(newCalls).toBe(1);
      }
      const replacement = next("replacement", "different-stable-identity-key-at-least-32-bytes");
      expect(await invoke(replacement, "new query")).toEqual(fallback);
      expect(newCalls).toBe(purpose === "query" ? 1 : 0);
    } finally {
      pending.resolve(purpose === "generation" ? generationOutput : { data: [{ embedding: vector }] });
      try { await Promise.all(keepAlive); }
      finally { clock.mockRestore(); }
    }
    const markers = (await pool.query("select completed_at from workers_ai_attempts where purpose='turn'")).rows;
    expect(markers).toHaveLength(purpose === "query" ? 2 : 1);
    expect(markers.every(row => row.completed_at instanceof Date)).toBe(true);
    if (purpose === "generation") {
      const replay = next("first");
      expect(await invoke(replay)).toBeNull();
      expect(replay.replayStatus).toBe("completed");
      expect(newCalls).toBe(0);
    }
    const resumed = next("second");
    expect(await invoke(resumed, "new query")).toEqual(purpose === "generation"
      ? { text: "OAuth redirect URI matching.", evidenceIds: ["e0"] } : vector);
    expect(newCalls).toBe(purpose === "query" ? 2 : 1);
    expect((await pool.query("select calls from workers_ai_budget")).rows).toEqual([{ calls: purpose === "query" ? 3 : 2 }]);
  }, 15_000);

  it("deduplicates a settled normalized direct query within its minute and admits a new occurrence next minute", async () => {
    const clock = vi.spyOn(Date, "now").mockReturnValue(1_796_000_000_000);
    const binding = { run: vi.fn<WorkersAiBinding["run"]>(async () => ({ data: [{ embedding: vector }] })) };
    const instance = () => new WorkersAiProvider(binding, providerPolicy, stableKey,
      new WorkersAiAdmissionStore(db, providerPolicy), "ordinary-actor", async () => true);
    const lookup = (provider: WorkersAiProvider, query: string) => provider.embedQuery(query, new AbortController().signal);
    try {
      expect(await lookup(instance(), "OAuth")).toEqual(vector);
      const repeat = instance();
      expect(await lookup(repeat, " OAuth ")).toEqual([]);
      expect(repeat.replayStatus).toBe("completed");
      expect(binding.run).toHaveBeenCalledOnce();
      const independent = instance();
      expect(await lookup(independent, "Different query")).toEqual(vector);
      expect(independent.replayStatus).toBeNull();
      expect(binding.run).toHaveBeenCalledTimes(2);
      clock.mockReturnValue(1_796_000_060_000);
      const newOccurrence = instance();
      expect(await lookup(newOccurrence, "OAuth")).toEqual(vector);
      expect(newOccurrence.replayStatus).toBeNull();
      expect(binding.run).toHaveBeenCalledTimes(3);
      expect((await pool.query("select calls,turns from workers_ai_budget")).rows).toEqual([{ calls: 3, turns: 3 }]);
      expect((await pool.query("select count(*)::int as n from workers_ai_attempts where completed_at is null")).rows[0].n).toBe(0);
    } finally { clock.mockRestore(); }
  });

  it("preserves per-user quota and all purpose dedupe keys across provider binding replacement", async () => {
    const p = { ...providerPolicy, perUserDailyCalls: 1 };
    let callsA = 0, callsB = 0;
    function binding(count: () => void): WorkersAiBinding {
      return { run: async (model) => {
        count();
        if (model === USER_AI_EMBEDDING_MODEL) return { data: [{ embedding: vector }] };
        if (model === USER_AI_GENERATION_MODEL) return generationOutput;
        return { translated_text: "Synthetic translation" };
      } };
    }
    const a = binding(() => { callsA++; }), b = binding(() => { callsB++; });
    const lifetime: Promise<void>[] = [];
    function instance(providerBinding: WorkersAiBinding, actor: string | null) {
      return new WorkersAiProvider(providerBinding, p, stableKey, new WorkersAiAdmissionStore(db, p), actor, async () => true, undefined, work => { lifetime.push(work); });
    }
    const first = instance(a, "ordinary-actor");
    first.bindTurn("consultation-a", "turn-a");
    expect(await first.generate(explanation, async () => true)).not.toBeNull();
    await first.endTurn();
    const replay = instance(b, "ordinary-actor");
    replay.bindTurn("consultation-a", "turn-a");
    expect(await replay.generate(explanation, async () => true)).toBeNull();
    expect(replay.replayStatus).toBe("completed");
    await replay.endTurn();
    const quota = instance(b, "ordinary-actor");
    quota.bindTurn("different-consultation", "different-turn");
    expect(await quota.generate(explanation, async () => true)).toBeNull();
    await quota.endTurn();
    expect(callsA).toBe(1); expect(callsB).toBe(0);

    const source = [{ kind: "title" as const, locale: "en", text: "Public OAuth source" }];
    const occurrence = { occurrence: "public-topic-generation", attempt: "attempt-1", revalidate: async () => true };
    expect(await instance(a, null).embed(source, occurrence)).toEqual(vector);
    await expect(instance(b, null).embed(source, occurrence)).rejects.toBeInstanceOf(RetrievalAdmissionDeferredError);
    const envelope = { verified: true, maxSourceBytes: 100, microNeurons: 1000 };
    const translation = { text: "Hello", source_lang: "en", target_lang: "he" };
    const model = "@cf/meta/m2m100-1.2b";
    const translationA = instance(a, null).translationRunner({ task: "translation-task", attempt: "translation-occurrence" }, envelope, async () => true);
    const translationB = instance(b, null).translationRunner({ task: "translation-task", attempt: "translation-occurrence" }, envelope, async () => true);
    expect(await translationA.run(model, translation)).toEqual({ translated_text: "Synthetic translation" });
    await expect(translationB.run(model, translation)).rejects.toThrow();
    expect(callsA).toBe(3); expect(callsB).toBe(0);
    expect((await pool.query("select calls from workers_ai_budget")).rows).toEqual([{ calls: 3 }]);
    const persisted = JSON.stringify((await pool.query("select * from workers_ai_attempts")).rows);
    for (const raw of ["ordinary-actor", "consultation-a", "turn-a", "public-topic-generation", "translation-occurrence", stableKey]) {
      expect(persisted).not.toContain(raw);
    }
  });
});

type FaultPhase = "beginTurn" | "reserve" | "startDispatch" | "complete" | "endTurn";
type FaultMode = "before-write" | "commit-then-error";
function faultyAdmission(store: WorkersAiAdmissionStore, phase: FaultPhase, mode: FaultMode) {
  let injected = 0;
  async function failOnce<T>(name: FaultPhase, operation: () => Promise<T>): Promise<T> {
    if (phase !== name || injected) return operation();
    injected++;
    if (mode === "commit-then-error") await operation();
    throw new Error("Synthetic admission persistence fault");
  }
  const admission: UserAiAdmission = {
    observeTurn: (...args) => store.observeTurn(...args),
    beginTurn: (...args) => failOnce("beginTurn", () => store.beginTurn(...args)),
    reserve: r => failOnce("reserve", () => store.reserve(r)),
    startDispatch: (...args) => failOnce("startDispatch", () => store.startDispatch(...args)),
    complete: (...args) => failOnce("complete", () => store.complete(...args)),
    endTurn: (...args) => failOnce("endTurn", () => store.endTurn(...args)),
  };
  return { admission, injected: () => injected };
}
const faultCases = (["query", "generation", "document", "translation"] as const).flatMap(purpose =>
  (["beginTurn", "reserve", "startDispatch", "complete", "endTurn"] as const)
    .filter(phase => purpose === "query" || purpose === "generation" || (phase !== "beginTurn" && phase !== "endTurn"))
    .flatMap(phase => (["before-write", "commit-then-error"] as const).map(mode => ({ purpose, phase, mode }))));
describe("U5-F06 real PostgreSQL reconciliation, no inference retry or refund", () => {
  it.each(faultCases)("$purpose / $phase / $mode", async ({ purpose, phase, mode }) => {
    // Only the direct-query occurrence clock is mocked; the store's real
    // PostgreSQL-owned quota/lease clock and all transactions remain intact.
    vi.spyOn(Date, "now").mockReturnValue(1_796_000_000_000);
    const actual = new WorkersAiAdmissionStore(db, providerPolicy);
    const fault = faultyAdmission(actual, phase, mode);
    let calls = 0;
    const binding: WorkersAiBinding = { run: async model => {
      calls++;
      return model === USER_AI_EMBEDDING_MODEL ? { data: [{ embedding: vector }] }
        : model === USER_AI_GENERATION_MODEL ? generationOutput : { translated_text: "Synthetic translation" };
    } };
    const interactivePurpose = purpose === "query" || purpose === "generation";
    const lifetime: Promise<void>[] = [];
    const instance = (admission: UserAiAdmission, id = "first") => {
      const provider = new WorkersAiProvider(binding, providerPolicy, stableKey, admission,
        interactivePurpose ? "actor" : null, async () => true, undefined, work => { lifetime.push(work); });
      if (purpose === "generation") provider.bindTurn("fault-consultation", "fault-turn-" + id);
      return provider;
    };
    const source = [{ kind: "title" as const, locale: "en", text: "OAuth" }];
    const translation = { text: "Hello", source_lang: "en", target_lang: "he" };
    const envelope = { verified: true, maxSourceBytes: 100, microNeurons: 1000 };
    async function invoke(provider: WorkersAiProvider, successful: boolean, id = "first") {
      if (purpose === "query") {
        expect(await provider.embedQuery("OAuth " + id, new AbortController().signal)).toEqual(successful ? vector : []);
      } else if (purpose === "generation") {
        expect(await provider.generate(explanation, async () => true)).toEqual(successful
          ? { text: "OAuth redirect URI matching.", evidenceIds: ["e0"] } : null);
      } else if (purpose === "document") {
        const work = provider.embed(source, { occurrence: "fault-document-" + id, attempt: "attempt-1", revalidate: async () => true });
        if (successful) expect(await work).toEqual(vector);
        else await expect(work).rejects.toThrow();
      } else {
        const work = provider.translationRunner({ task: "fault-translation-task-" + id, attempt: "attempt-one" }, envelope, async () => true).run("@cf/meta/m2m100-1.2b", translation);
        if (successful) expect(await work).toEqual({ translated_text: "Synthetic translation" });
        else await expect(work).rejects.toThrow();
      }
      expect(await provider.endTurn()).toBe(true);
    }
    const successful = phase === "complete" || phase === "endTurn";
    await invoke(instance(fault.admission), successful);
    expect(fault.injected()).toBe(1);
    expect(calls).toBe(successful ? 1 : 0);
    const charged = successful || phase === "startDispatch" || phase === "reserve" && mode === "commit-then-error" ? 1 : 0;
    const turns = interactivePurpose && (phase !== "beginTurn" || mode === "commit-then-error") ? 1 : 0;
    expect((await pool.query("select calls,turns from workers_ai_budget")).rows).toEqual([{ calls: charged, turns }]);
    const rows = (await pool.query("select purpose,completed_at,dispatch_started_at,owner_token,micro_neurons from workers_ai_attempts")).rows;
    expect(rows).toHaveLength(charged + turns);
    expect(rows.every(row => row.completed_at instanceof Date)).toBe(true);
    expect(rows.filter(row => row.purpose !== "turn" && row.dispatch_started_at !== null)).toHaveLength(
      successful || phase === "startDispatch" && mode === "commit-then-error" ? 1 : 0);
    const reserved = String(rows.reduce((sum, row) => sum + Number(row.micro_neurons), 0));
    expect((await pool.query("select reserved from workers_ai_budget")).rows[0].reserved).toBe(reserved);
    // A committed marker remains authoritative across a fresh invocation.
    // An admission that never committed did not create a marker or a charge.
    if (turns || charged) {
      const replay = instance(actual);
      await invoke(replay, false);
      if (interactivePurpose) expect(replay.replayStatus).toBe("completed");
      expect(calls).toBe(successful ? 1 : 0);
      expect((await pool.query("select calls,turns,reserved from workers_ai_budget")).rows).toEqual([{ calls: charged, turns, reserved }]);
    }
    // A distinct request can use the same account immediately, without a
    // leaked in-flight slot, new identity namespace or a refunded charge.
    await invoke(instance(actual, "next"), true, "next");
    expect(calls).toBe((successful ? 1 : 0) + 1);
    expect((await pool.query("select calls,turns from workers_ai_budget")).rows)
      .toEqual([{ calls: charged + 1, turns: turns + (interactivePurpose ? 1 : 0) }]);
    expect((await pool.query("select count(*)::int as n from workers_ai_attempts where completed_at is null")).rows[0].n).toBe(0);
  }, 15_000);

  it("a lost rejection acknowledgment must not finalize another invocation's active reservation", async () => {
    const actual = new WorkersAiAdmissionStore(db, providerPolicy);
    const pending = deferred<unknown>();
    const lifetime: Promise<void>[] = [];
    let physicalCalls = 0;
    const a = new WorkersAiProvider({ run: async () => { physicalCalls++; return pending.promise; } },
      providerPolicy, stableKey, actual, null, async () => true, undefined, work => lifetime.push(work));
    const parts = [{ kind: "title" as const, locale: "en", text: "OAuth" }];
    const context = { occurrence: "shared-document", attempt: "attempt-1", revalidate: async () => true };
    const first = a.embed(parts, context).catch(() => []);
    try {
      await vi.waitFor(() => expect(physicalCalls).toBe(1));
      const fault = faultyAdmission(actual, "reserve", "commit-then-error");
      const b = new WorkersAiProvider({ run: async () => { physicalCalls++; return { data: [{ embedding: vector }] }; } },
        providerPolicy, stableKey, fault.admission, null, async () => true);
      await expect(b.embed(parts, context)).rejects.toBeInstanceOf(RetrievalAdmissionDeferredError);
      expect(physicalCalls).toBe(1);
      expect((await pool.query("select completed_at,dispatch_started_at from workers_ai_attempts")).rows)
        .toEqual([{ completed_at: null, dispatch_started_at: expect.any(Date) }]);
      expect((await pool.query("select calls from workers_ai_budget")).rows).toEqual([{ calls: 1 }]);
    } finally {
      pending.resolve({ data: [{ embedding: vector }] });
      await first;
      await Promise.all(lifetime);
    }
    expect((await pool.query("select completed_at from workers_ai_attempts")).rows[0].completed_at).toBeInstanceOf(Date);
  });
});
