import { createHash, createHmac, randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { Pool } from "pg";
import { drizzle } from "drizzle-orm/node-postgres";
import { afterAll, afterEach, beforeAll, beforeEach, expect, it, vi } from "vitest";
import { createAccountTranslationProvider } from "../../app/consultant/workers-ai-account.server";
import { WorkersAiAdmissionStore } from "../../db/workers-ai-admission";
import { WorkersAiProvider } from "../../app/consultant/workers-ai.server";
import type { ProviderReservation, UserAiPolicy } from "../../app/consultant/provider-policy.server";

const url = new URL(process.env.DATABASE_URL!);
if (!["127.0.0.1", "localhost"].includes(url.hostname) || !url.pathname.endsWith("_test")) throw new Error("Disposable PG required");
const schema = "user_ai_u6_account_test";
const connection = new URL(url); connection.searchParams.set("options", "-c search_path=" + schema);
const pool = new Pool({ connectionString: connection.toString() });
const database = drizzle(pool);
const policy: UserAiPolicy = {
  account: "u6-shared", freePlanVerified: true, accountWideCutoffVerified: true, statelessDataPolicyVerified: true, tokenBoundVerified: true,
  dailyMicroNeurons: 1_000_000, translationReserveMicroNeurons: 600_000, interactiveMicroNeurons: 300_000, backfillMicroNeurons: 100_000,
  dailyCalls: 20, translationReserveCalls: 5, perUserDailyCalls: 10, concurrency: 4, framingTokens: 32,
};
const identityKey = "synthetic-u6-stable-identity-key-only";
function identity(domain: string, ...parts: unknown[]) {
  const text = JSON.stringify(["vico-workers-ai-v1", policy.account, domain, ...parts]);
  return domain === "account" ? createHash("sha256").update(text).digest("hex") : createHmac("sha256", identityKey).update(text).digest("hex");
}
const account = identity("account"), proof = identity("namespace");
const store = () => new WorkersAiAdmissionStore(database, policy);
const request = { domain: "ui" as const, operation: "plain" as const, messageKind: "plain" as const,
  sourceLocale: "en", targetLocale: "he", source: "Hello" };
function fixture(overrides: Record<string, unknown> = {}) {
  const lifetime: Promise<void>[] = [];
  const event = { waitUntil: (work: Promise<void>) => { lifetime.push(work); } };
  const run = vi.fn(async () => ({ translated_text: "שלום" }));
  const env = { VICO_USER_AI: { run }, VICO_USER_AI_POLICY: JSON.stringify(policy),
    VICO_USER_AI_ADMISSION_KEY: "synthetic-u6-rotatable-approval-only", VICO_USER_AI_IDENTITY_KEY: identityKey,
    VICO_CONSULTANT_ENABLED: "false", ...overrides };
  const create = (attempt = "canonical-attempt-one", verified = true, revalidate = async () => true, task = "canonical-task-one") =>
    createAccountTranslationProvider(env, connection.toString(), {
      task, attempt, envelope: { verified, maxSourceBytes: 32, microNeurons: 600_000 }, revalidate,
      lifetime: event,
    });
  return { run, create, lifetime, event, env };
}
beforeAll(async () => {
  await pool.query("drop schema if exists " + schema + " cascade; create schema " + schema);
  await pool.query((await readFile("drizzle/0080_workers_ai_admission.sql", "utf8")).replaceAll('"public".', '"' + schema + '".'));
});
beforeEach(async () => { await pool.query("truncate workers_ai_attempts,workers_ai_budget"); });
afterEach(() => vi.restoreAllMocks());
afterAll(async () => { await pool.query("drop schema " + schema + " cascade"); await pool.end(); });

it("uses the shared account reserve after all AI capacity is consumed, even with Consultant off", async () => {
  const parent = identity("parent"), subject = identity("subject"), consultation = identity("consultation"), ownerToken = randomUUID();
  expect(await store().beginTurn(account, subject, consultation, parent, proof, ownerToken)).toBe("started");
  const base: ProviderReservation = { accountKey: account, identityKeyProof: proof, occurrenceKey: identity("doc"),
    ownerToken: randomUUID(), turnOwnerToken: null, subjectKey: null, consultationKey: null, turnKey: null,
    documentKey: identity("scope"), purpose: "document", microNeurons: 100_000 };
  expect(await store().reserve(base)).toBe(true);
  await store().complete(account, base.occurrenceKey, proof, base.ownerToken);
  const interactive = { ...base, occurrenceKey: identity("query"), ownerToken: randomUUID(), turnOwnerToken: ownerToken,
    documentKey: null, subjectKey: subject, consultationKey: consultation, turnKey: parent,
    purpose: "query" as const, microNeurons: 300_000 };
  expect(await store().reserve(interactive)).toBe(true);
  await store().complete(account, interactive.occurrenceKey, proof, interactive.ownerToken);
  await store().endTurn(account, parent, proof, ownerToken);
  const f = fixture();
  expect((await f.create()!.translate(request)).value).toBe("שלום");
  expect(f.run).toHaveBeenCalledOnce();
  const rows = (await pool.query("select account_key,identity_key_proof,reserved,interactive,backfill,calls from workers_ai_budget")).rows;
  expect(rows).toEqual([expect.objectContaining({ account_key: account, identity_key_proof: proof,
    reserved: "1000000", interactive: "300000", backfill: "100000", calls: 3 })]);
  await expect(f.create()!.translate(request)).rejects.toBeDefined();
  await expect(f.create("later-attempt")!.translate(request)).rejects.toBeDefined();
  const binding = { run: vi.fn() };
  const ai = new WorkersAiProvider(binding, policy, identityKey, store(), null, async () => true);
  await expect(ai.embed([{ kind: "title", locale: "en", text: "OAuth" }],
    { occurrence: "later-doc", attempt: "one", revalidate: async () => true })).rejects.toBeDefined();
  expect(binding.run).not.toHaveBeenCalled(); expect(f.run).toHaveBeenCalledOnce();
});

it("fails closed on missing account approval, unverified cost, stale source and denied content data policy", async () => {
  expect(fixture({ VICO_USER_AI_ADMISSION_KEY: undefined }).create()).toBeNull();
  expect(fixture({ VICO_USER_AI_IDENTITY_KEY: undefined }).create()).toBeNull();
  for (const [verified, current] of [[false, true], [true, false]]) {
    const f = fixture();
    await expect(f.create("denied", verified, async () => current)!.translate(request)).rejects.toBeDefined();
    expect(f.run).not.toHaveBeenCalled();
  }
  const f = fixture();
  await expect(f.create()!.translate({ ...request, source: "é".repeat(17) })).rejects.toBeDefined();
  await expect(f.create()!.translate({ ...request, domain: "content", contentClassification: "non-public-content" })).rejects.toBeDefined();
  expect(f.run).not.toHaveBeenCalled();
  expect((await pool.query("select count(*)::int as n from workers_ai_budget")).rows).toEqual([{ n: 0 }]);
});

it("deduplicates translation occurrences across approval rotation in the same identity namespace", async () => {
  const amplePolicy = JSON.stringify({ ...policy, dailyMicroNeurons: 2_000_000, translationReserveMicroNeurons: 1_600_000 });
  const first = fixture({ VICO_USER_AI_POLICY: amplePolicy });
  const rotated = fixture({ VICO_USER_AI_POLICY: amplePolicy,
    VICO_USER_AI_ADMISSION_KEY: "synthetic-u6-new-rotatable-approval-only" });
  await first.create()!.translate(request);
  await expect(rotated.create()!.translate(request)).rejects.toBeDefined();
  expect(first.run).toHaveBeenCalledOnce(); expect(rotated.run).not.toHaveBeenCalled();
  await rotated.create("canonical-attempt-two", true, async () => true, "canonical-task-two")!.translate(request);
  expect(rotated.run).toHaveBeenCalledOnce();
  expect((await pool.query("select reserved,calls from workers_ai_budget")).rows).toEqual([{ reserved: "1200000", calls: 2 }]);
});

it("rejects absent event lifetime and invalid canonical task/attempt before admission", async () => {
  const f = fixture();
  const input = { task: "task", attempt: "attempt", envelope: { verified: true, maxSourceBytes: 32, microNeurons: 600_000 }, revalidate: async () => true };
  for (const lifetime of [undefined, {}]) {
    expect(createAccountTranslationProvider(f.env, connection.toString(),
      { ...input, lifetime } as unknown as Parameters<typeof createAccountTranslationProvider>[2])).toBeNull();
  }
  for (const [task, attempt] of [["", "attempt"], ["task", ""], ["task", " "]]) {
    await expect(f.create(attempt, true, async () => true, task)!.translate(request)).rejects.toBeDefined();
  }
  expect(f.run).not.toHaveBeenCalled();
  expect((await pool.query("select count(*)::int n from workers_ai_budget")).rows).toEqual([{ n: 0 }]);
});

it.each(["registration", "completion"])("keeps charge and closes owned work after a %s fault", async fault => {
  const f = fixture();
  if (fault === "registration") f.event.waitUntil = () => { throw new Error("Synthetic event registration failure"); };
  else {
    const complete = WorkersAiAdmissionStore.prototype.complete;
    vi.spyOn(WorkersAiAdmissionStore.prototype, "complete").mockImplementationOnce(async function(this: WorkersAiAdmissionStore, ...args) {
      await complete.apply(this, args);
      throw new Error("Synthetic lost completion ACK");
    });
  }
  const work = f.create()!.translate(request);
  if (fault === "registration") { await expect(work).rejects.toBeDefined(); expect(f.run).not.toHaveBeenCalled(); }
  else { expect((await work).value).toBe("שלום"); expect(f.run).toHaveBeenCalledOnce(); }
  await Promise.all(f.lifetime);
  expect((await pool.query("select reserved,calls from workers_ai_budget")).rows).toEqual([{ reserved: "600000", calls: 1 }]);
  expect((await pool.query("select count(*)::int n from workers_ai_attempts where completed_at is null")).rows).toEqual([{ n: 0 }]);
});

it("fences a retry until physical settlement, then admits one exact retry across approval rotation", async () => {
  const amplePolicy = JSON.stringify({ ...policy, dailyMicroNeurons: 3_000_000, translationReserveMicroNeurons: 2_600_000 });
  const first = fixture({ VICO_USER_AI_POLICY: amplePolicy });
  const retry = fixture({ VICO_USER_AI_POLICY: amplePolicy,
    VICO_USER_AI_ADMISSION_KEY: "synthetic-u6-retry-rotated-approval-only" });
  let rejectPhysical!: (reason: unknown) => void;
  first.run.mockImplementationOnce(() => new Promise((_resolve, reject) => { rejectPhysical = reject; }));
  try {
    await expect(first.create("attempt-a")!.translate(request)).rejects.toBeDefined();
    expect(first.run).toHaveBeenCalledOnce();
    // Expiry/cleanup is not proof that an armed physical call has stopped.
    await pool.query("update workers_ai_attempts set created_at=clock_timestamp()-interval '2 days',expires_at=clock_timestamp()-interval '1 day'");
    await store().cleanup();
    await expect(retry.create("attempt-b")!.translate(request)).rejects.toBeDefined();
    expect(retry.run).not.toHaveBeenCalled();
    expect((await pool.query("select reserved,calls from workers_ai_budget")).rows).toEqual([{ reserved: "600000", calls: 1 }]);
    // The task fence is not a global translation outage or an attempt-ID fence.
    await retry.create("attempt-a", true, async () => true, "independent-task")!.translate(request);
    expect(retry.run).toHaveBeenCalledOnce();
    rejectPhysical(Object.assign(new Error("Synthetic retryable failure"), { status: 503 }));
    await Promise.all(first.lifetime);
    expect((await retry.create("attempt-b")!.translate(request)).value).toBe("שלום");
    // Remaining budget is sufficient for another full attempt; this is dedupe.
    await expect(retry.create("attempt-b")!.translate(request)).rejects.toBeDefined();
    expect(retry.run).toHaveBeenCalledTimes(2); // Independent task + exactly one B.
    await Promise.all(retry.lifetime);
    expect((await pool.query("select reserved,calls from workers_ai_budget")).rows).toEqual([{ reserved: "1800000", calls: 3 }]);
    expect((await pool.query("select count(*)::int n from workers_ai_attempts where completed_at is null")).rows).toEqual([{ n: 0 }]);
  } finally {
    rejectPhysical?.(new Error("Synthetic cleanup settlement"));
    await Promise.allSettled(first.lifetime);
  }
});
