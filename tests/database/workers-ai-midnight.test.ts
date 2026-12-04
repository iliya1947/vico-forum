import { readFile } from "node:fs/promises";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { afterAll, beforeAll, beforeEach, expect, it } from "vitest";
import { WorkersAiAdmissionStore } from "../../db/workers-ai-admission";
import type { ProviderReservation, UserAiPolicy } from "../../app/consultant/provider-policy.server";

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
const before = "2026-12-03T23:59:59Z", after = "2026-12-04T00:00:01Z";
const clock = (instant: string) => pool.query("update fixture_clock set instant=$1", [instant]);
const policy: UserAiPolicy = {
  account: "midnight-fixture", freePlanVerified: true, accountWideCutoffVerified: true,
  statelessDataPolicyVerified: true, tokenBoundVerified: true, dailyMicroNeurons: 1000,
  translationReserveMicroNeurons: 200, interactiveMicroNeurons: 400, backfillMicroNeurons: 400,
  dailyCalls: 4, translationReserveCalls: 1, perUserDailyCalls: 3, concurrency: 4, framingTokens: 32,
};
const store = () => new WorkersAiAdmissionStore(db, policy);
async function reservation(n: number, purpose: ProviderReservation["purpose"]): Promise<ProviderReservation> {
  const interactive = purpose === "query" || purpose === "generation";
  if (interactive) expect(await store().beginTurn(account, subject, key(n + 1000), key(n + 2000), proof, token(n + 2000))).toBe("started");
  return { accountKey: account, identityKeyProof: proof, occurrenceKey: key(n), ownerToken: token(n),
    subjectKey: interactive ? subject : null, consultationKey: interactive ? key(n + 1000) : null,
    turnKey: interactive ? key(n + 2000) : null, turnOwnerToken: interactive ? token(n + 2000) : null,
    documentKey: interactive ? null : key(n + 3000), purpose, microNeurons: purpose === "translation" ? 200 : 400 };
}
async function settle(r: ProviderReservation) {
  await store().complete(account, r.occurrenceKey, proof, r.ownerToken);
  if (r.turnKey) await store().endTurn(account, r.turnKey, proof, r.turnOwnerToken!);
}
const dispatch = (r: ProviderReservation) => store().startDispatch(account, r.occurrenceKey, proof, r.ownerToken);
const budget = async () => (await pool.query("select reserved::text, interactive::text, backfill::text, calls from workers_ai_budget where account_key=$1", [account])).rows[0];
beforeAll(async () => {
  await pool.query("drop schema if exists " + schema + " cascade; create schema " + schema);
  await pool.query("create table fixture_clock (instant timestamptz not null)");
  await pool.query(`create function ${schema}.clock_timestamp() returns timestamptz language sql volatile as 'select instant from ${schema}.fixture_clock'`);
  await pool.query((await readFile("drizzle/0080_workers_ai_admission.sql", "utf8")).replaceAll('"public".', '"' + schema + '".'));
});
beforeEach(async () => {
  await pool.query("truncate workers_ai_attempts, workers_ai_budget, fixture_clock");
  await pool.query("insert into fixture_clock values ($1)", [before]);
  expect((await pool.query("select clock_timestamp() as now")).rows[0].now.toISOString()).toBe("2026-12-03T23:59:59.000Z");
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

it.each(["query", "document"] as const)("keeps an unknown armed %s excluded across midnight", async purpose => {
  const unknown = await reservation(100, purpose);
  expect(await store().reserve(unknown)).toBe(true);
  expect(await dispatch(unknown)).toBe(true); // positive before midnight
  await clock(after);
  expect(await dispatch(unknown)).toBe(false);
  expect(await store().reserve(unknown)).toBe(false);
  const attempt = (await pool.query("select completed_at, dispatch_started_at from workers_ai_attempts where occurrence_key=$1", [unknown.occurrenceKey])).rows[0];
  expect(attempt.completed_at).toBeNull();
  expect(attempt.dispatch_started_at).not.toBeNull();
  if (purpose === "document") {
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
