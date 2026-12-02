import { readFile } from "node:fs/promises";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { WorkersAiAdmissionStore } from "../../db/workers-ai-admission";
import type { ProviderReservation, UserAiPolicy } from "../../app/consultant/provider-policy.server";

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
const account = k(1), subject = k(2), consultation = k(3), turn = k(4);
const request = (id: number, purpose: ProviderReservation["purpose"] = "document", cost = 10): ProviderReservation => ({
  accountKey: account, occurrenceKey: k(id), subjectKey: null, consultationKey: null, turnKey: null, purpose, microNeurons: cost,
});
const interactive = (id: number, cost = 10): ProviderReservation => ({ ...request(id, "query", cost), subjectKey: subject, consultationKey: consultation, turnKey: turn });
async function counters() { return (await pool.query("select * from workers_ai_budget where account_key=$1", [account])).rows[0]; }
beforeAll(async () => {
  await pool.query("create schema " + schema);
  await pool.query((await readFile("drizzle/0080_workers_ai_admission.sql", "utf8")).replaceAll('"public".', '"' + schema + '".'));
});
beforeEach(async () => { await pool.query("truncate workers_ai_attempts, workers_ai_budget"); });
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
    await store().complete(account, k(100));
    expect(await store().reserve(request(100))).toBe(false);
    expect(await counters()).toMatchObject({ calls: 1, reserved: "10" });
  });

  it("preserves the full translation reserve after interactive and backfill exhaustion", async () => {
    expect(await store().beginTurn(account, consultation, turn)).toBe("started");
    expect(await store().reserve(interactive(100, 500))).toBe(true);
    await store().complete(account, k(100));
    expect(await store().reserve(request(101, "document", 100))).toBe(true);
    await store().complete(account, k(101));
    expect(await store().reserve(interactive(102, 1))).toBe(false);
    expect(await store().reserve(request(103, "translation", 400))).toBe(true);
    expect(await counters()).toMatchObject({ reserved: "1000", interactive: "500", backfill: "100", calls: 3 });
  });

  it("keeps one concurrency slot available for translations and holds unknown slots", async () => {
    const p = { ...policy, backfillMicroNeurons: 100 };
    const admission = new WorkersAiAdmissionStore(db, p);
    for (let i = 100; i < 103; i++) expect(await admission.reserve(request(i, "document", 1))).toBe(true);
    expect(await admission.reserve(request(103, "document", 1))).toBe(false);
    expect(await admission.reserve(request(104, "translation", 1))).toBe(true);
    await pool.query("update workers_ai_attempts set created_at=clock_timestamp()-interval '2 days',expires_at=clock_timestamp()-interval '1 day'");
    expect(await admission.cleanup()).toBe(0);
    expect(await admission.reserve(request(105, "translation", 1))).toBe(false);
    await admission.complete(account, k(100));
    expect(await admission.cleanup()).toBe(1);
    expect(await admission.reserve(request(105, "translation", 1))).toBe(true);
  });

  it("reserves translation calls even after AI reaches its daily call cap", async () => {
    const admission = new WorkersAiAdmissionStore(db, { ...policy, dailyCalls: 5, translationReserveCalls: 2, perUserDailyCalls: 3 });
    for (let i = 100; i < 103; i++) {
      expect(await admission.reserve(request(i, "document", 1))).toBe(true); await admission.complete(account, k(i));
    }
    expect(await admission.reserve(request(104, "document", 1))).toBe(false);
    expect(await admission.reserve(request(105, "translation", 1))).toBe(true);
  });

  it("allows only one in-flight turn per consultation and rejects replay after completion", async () => {
    expect(await store().beginTurn(account, consultation, turn)).toBe("started");
    expect(await store().beginTurn(account, consultation, k(5))).toBe("in-progress");
    await store().endTurn(account, turn);
    expect(await store().beginTurn(account, consultation, turn)).toBe("completed");
    expect(await store().beginTurn(account, consultation, k(5))).toBe("started");
    expect(await store().reserve(interactive(100))).toBe(false);
  });

  it("enforces per-user calls independently of new consultations", async () => {
    const admission = new WorkersAiAdmissionStore(db, { ...policy, perUserDailyCalls: 1 });
    expect(await admission.beginTurn(account, consultation, turn)).toBe("started");
    expect(await admission.reserve(interactive(100))).toBe(true); await admission.complete(account, k(100));
    await admission.endTurn(account, turn);
    expect(await admission.beginTurn(account, k(6), k(7))).toBe("started");
    expect(await admission.reserve({ ...interactive(101), consultationKey: k(6), turnKey: k(7) })).toBe(false);
  });

  it("resets only at a database-owned UTC day and not when deployment limits change", async () => {
    expect(await store().reserve(request(100, "document", 100))).toBe(true);
    await store().complete(account, k(100));
    const stricter = new WorkersAiAdmissionStore(db, { ...policy, backfillMicroNeurons: 50 });
    expect(await stricter.reserve(request(101))).toBe(false);
    await pool.query("update workers_ai_budget set window_start=window_start-interval '1 day'");
    expect(await stricter.reserve(request(101))).toBe(true);
    const r = await counters();
    expect(r.reserved).toBe("10"); expect(r.window_start.toISOString()).toMatch(/T00:00:00.000Z$/u);
  });
});
