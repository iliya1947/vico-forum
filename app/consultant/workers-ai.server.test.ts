// @vitest-environment node
import { afterEach, describe, expect, it, vi } from "vitest";
import { WorkersAiProvider, type WorkersAiBinding } from "./workers-ai.server";
import { validUserAiPolicy, USER_AI_EMBEDDING_MODEL, USER_AI_GENERATION_MODEL, type UserAiAdmission, type UserAiPolicy } from "./provider-policy.server";
import { CloudflareM2m100TranslationProvider } from "../localization/cloudflare-m2m100-provider";
import { RetrievalAdmissionDeferredError, RetrievalFixtureRetryableError } from "../../db/forum-retrieval-document";

export const policy: UserAiPolicy = {
  account: "synthetic-account", freePlanVerified: true, accountWideCutoffVerified: true,
  statelessDataPolicyVerified: true, tokenBoundVerified: true,
  dailyMicroNeurons: 1_000_000_000, translationReserveMicroNeurons: 400_000_000,
  interactiveMicroNeurons: 500_000_000, backfillMicroNeurons: 100_000_000,
  dailyCalls: 100, translationReserveCalls: 10, perUserDailyCalls: 10, concurrency: 4, framingTokens: 32,
};
const vector = Array.from({ length: 256 }, (_, i) => i === 0 ? 1 : 0);
function setup(implementation: WorkersAiBinding["run"] = async () => ({ data: [{ embedding: vector }] })) {
  const run = vi.fn<WorkersAiBinding["run"]>(implementation);
  const admission: UserAiAdmission = {
    observeTurn: vi.fn(async () => "available" as const),
    beginTurn: vi.fn(async () => "started" as const), endTurn: vi.fn(async () => undefined),
    reserve: vi.fn(async () => true), startDispatch: vi.fn(async () => true), complete: vi.fn(async () => undefined),
  };
  const authorize = vi.fn(async () => true);
  const provider = new WorkersAiProvider({ run }, policy, "synthetic-secret-that-is-at-least-32-bytes", admission, "actor", authorize);
  return { provider, admission, authorize, run };
}
const grounded = { locale: "he", question: "על מה הנושא?", evidence: [{ id: "e0", text: "OAuth redirect_uri must match." }] };
afterEach(() => vi.useRealTimers());

describe("Workers AI hard boundary", () => {
  it("does not dispatch when settlement health is lost while the final source proof waits", async () => {
    vi.useFakeTimers();
    const t = setup();
    let firstOccurrence: string | undefined, firstSettled = false, proofEntered = false;
    let dispatched!: () => void;
    const started = new Promise<void>(resolve => { dispatched = resolve; });
    let proving!: () => void;
    const proofStarted = new Promise<void>(resolve => { proving = resolve; });
    t.run.mockImplementation(async () => { dispatched(); return { data: [{ embedding: vector }] }; });
    vi.mocked(t.admission.reserve).mockImplementation(async reservation => {
      firstOccurrence ??= reservation.occurrenceKey;
      return true;
    });
    vi.mocked(t.admission.complete).mockImplementation(async (_account, occurrence) => {
      if (occurrence === firstOccurrence) throw new Error("Synthetic settlement outage");
    });
    const first = t.provider.embed([{ kind: "title", locale: "en", text: "First public document" }],
      { occurrence: "first", attempt: "one", revalidate: async () => true })
      .catch(() => []).finally(() => { firstSettled = true; });
    await started;
    const second = t.provider.embed([{ kind: "title", locale: "en", text: "Second public document" }],
      { occurrence: "second", attempt: "one", revalidate: async () => {
        proofEntered = true;
        expect(firstSettled).toBe(false); // No vacuous pre-admission denial.
        proving();
        await first;
        return true;
      } });
    const rejected = expect(second).rejects.toBeInstanceOf(RetrievalFixtureRetryableError);
    await proofStarted;
    await vi.advanceTimersByTimeAsync(1100); // Complete metadata retries, before either 1500ms UX deadline.
    await rejected;
    expect(proofEntered).toBe(true);
    expect(t.admission.reserve).toHaveBeenCalledTimes(2);
    expect(t.run).toHaveBeenCalledTimes(1);
  });

  it("requires verified Free/account/token/data gates and explicit reserves", () => {
    expect(validUserAiPolicy(policy)).toBe(true);
    for (const field of ["freePlanVerified", "accountWideCutoffVerified", "statelessDataPolicyVerified", "tokenBoundVerified"] as const) {
      expect(validUserAiPolicy({ ...policy, [field]: false })).toBe(false);
      expect(validUserAiPolicy({ ...policy, [field]: "true" } as unknown as UserAiPolicy)).toBe(false);
    }
    expect(validUserAiPolicy({ ...policy, translationReserveMicroNeurons: policy.dailyMicroNeurons })).toBe(false);
    expect(validUserAiPolicy({ ...policy, translationReserveCalls: 0 })).toBe(false);
    expect(validUserAiPolicy({ ...policy, concurrency: 1 })).toBe(false);
  });

  it("uses the documented query prefix, fixed dimension and normalized vector", async () => {
    const t = setup();
    expect(await t.provider.embedQuery("OAuth", new AbortController().signal)).toEqual(vector);
    expect(t.run).toHaveBeenCalledExactlyOnceWith(USER_AI_EMBEDDING_MODEL, {
      input: ["task: search result | query: OAuth"], dimensions: 256, encoding_format: "float",
    });
    const r = vi.mocked(t.admission.reserve).mock.calls[0][0];
    expect(r.purpose).toBe("query"); expect(r.microNeurons).toBeGreaterThan(0);
    expect(JSON.stringify(r)).not.toContain("OAuth"); expect(JSON.stringify(r)).not.toContain('"actor"');
  });

  it("does not complete another reservation when duplicate/quota admission is denied", async () => {
    const t = setup(); vi.mocked(t.admission.reserve).mockResolvedValue(false);
    expect(await t.provider.embedQuery("OAuth", new AbortController().signal)).toEqual([]);
    expect(t.run).not.toHaveBeenCalled(); expect(t.admission.complete).not.toHaveBeenCalled();
  });

  it.each(["in-progress", "completed"] as const)("returns only a safe %s replay marker without inference", async status => {
    const t = setup(); vi.mocked(t.admission.beginTurn).mockResolvedValue(status);
    t.provider.bindTurn("consultation", "turn");
    expect(await t.provider.generate(grounded, async () => true)).toBeNull();
    expect(t.provider.replayStatus).toBe(status); expect(t.run).not.toHaveBeenCalled();
    expect(t.admission.reserve).not.toHaveBeenCalled(); expect(t.admission.endTurn).not.toHaveBeenCalled();
  });

  it.each(["in-progress", "completed"] as const)("observes an existing %s bound turn without reserving or dispatching", async status => {
    const t = setup();
    t.provider.bindTurn("consultation", "turn");
    vi.mocked(t.admission.observeTurn).mockResolvedValue(status);
    await t.provider.observeBoundTurn();
    expect(t.provider.replayStatus).toBe(status);
    expect(await t.provider.generate(grounded, async () => true)).toBeNull();
    await t.provider.endTurn();
    expect(t.admission.beginTurn).not.toHaveBeenCalled();
    expect(t.admission.reserve).not.toHaveBeenCalled();
    expect(t.admission.endTurn).not.toHaveBeenCalled();
    expect(t.run).not.toHaveBeenCalled();
  });

  it("uses stable interactive keys across binding replacement and UUID spelling", async () => {
    const t = setup();
    const consultationId = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
    const turnId = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
    t.provider.bindTurn(consultationId, turnId);
    await t.provider.observeBoundTurn();
    await t.provider.embedQuery("OAuth", new AbortController().signal);
    await t.provider.endTurn();
    const other = new WorkersAiProvider({ run: async () => ({ data: [{ embedding: vector }] }) },
      policy, "synthetic-secret-that-is-at-least-32-bytes", t.admission, "actor", t.authorize);
    other.bindTurn(consultationId.toUpperCase(), turnId.toUpperCase());
    await other.observeBoundTurn();
    await other.embedQuery("OAuth", new AbortController().signal);
    await other.endTurn();
    const observed = vi.mocked(t.admission.observeTurn).mock.calls;
    expect(observed).toHaveLength(2);
    expect(observed[0]).toEqual(observed[1]);
    const calls = vi.mocked(t.admission.reserve).mock.calls;
    for (const key of ["accountKey", "identityKeyProof", "subjectKey", "consultationKey", "turnKey", "occurrenceKey", "purpose", "microNeurons"] as const) {
      expect(calls[0][0][key]).toEqual(calls[1][0][key]);
    }
    expect(calls[0][0].ownerToken).not.toBe(calls[1][0].ownerToken);
    expect(calls[0][0].turnOwnerToken).not.toBe(calls[1][0].turnOwnerToken);
    const replacement = new WorkersAiProvider({ run: t.run }, policy, "different-stable-identity-key-at-least-32-bytes", t.admission, "actor", t.authorize);
    replacement.bindTurn(consultationId, turnId);
    await replacement.embedQuery("OAuth", new AbortController().signal);
    await replacement.endTurn();
    expect(calls[0][0].accountKey).toBe(calls[2][0].accountKey);
    for (const key of ["identityKeyProof", "subjectKey", "consultationKey", "turnKey", "occurrenceKey"] as const) {
      expect(calls[0][0][key]).not.toBe(calls[2][0][key]);
    }
  });

  it.each(["beginTurn", "reserve", "startDispatch"] as const)("reconciles an ambiguous %s acknowledgment without dispatching", async phase => {
    const t = setup();
    vi.mocked(t.admission[phase]).mockRejectedValueOnce(new Error("Synthetic acknowledgment loss"));
    expect(await t.provider.embedQuery("OAuth", new AbortController().signal)).toEqual([]);
    expect(t.run).not.toHaveBeenCalled();
    const begin = vi.mocked(t.admission.beginTurn).mock.calls[0];
    expect(t.admission.endTurn).toHaveBeenCalledExactlyOnceWith(begin[0], begin[3], begin[4], begin[5]);
    if (phase === "beginTurn") {
      expect(t.admission.reserve).not.toHaveBeenCalled();
      expect(t.admission.complete).not.toHaveBeenCalled();
    } else {
      const reservation = vi.mocked(t.admission.reserve).mock.calls[0][0];
      expect(t.admission.complete).toHaveBeenCalledExactlyOnceWith(reservation.accountKey,
        reservation.occurrenceKey, reservation.identityKeyProof, reservation.ownerToken);
    }
  });

  it("retries only the owned settlement and request finish, not inference or admission", async () => {
    const t = setup();
    vi.mocked(t.admission.complete).mockRejectedValueOnce(new Error("Synthetic completion loss"));
    vi.mocked(t.admission.endTurn).mockRejectedValueOnce(new Error("Synthetic finish loss"));
    expect(await t.provider.embedQuery("OAuth", new AbortController().signal)).toEqual(vector);
    expect(t.run).toHaveBeenCalledOnce();
    expect(t.admission.beginTurn).toHaveBeenCalledOnce();
    expect(t.admission.reserve).toHaveBeenCalledOnce();
    expect(t.admission.startDispatch).toHaveBeenCalledOnce();
    expect(t.admission.complete).toHaveBeenCalledTimes(2);
    expect(t.admission.endTurn).toHaveBeenCalledTimes(2);
    expect(vi.mocked(t.admission.complete).mock.calls[1]).toEqual(vi.mocked(t.admission.complete).mock.calls[0]);
    expect(vi.mocked(t.admission.endTurn).mock.calls[1]).toEqual(vi.mocked(t.admission.endTurn).mock.calls[0]);
  });

  it("suppresses inference output if settlement cannot be durably acknowledged", async () => {
    const t = setup();
    const warning = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    try {
      vi.mocked(t.admission.complete).mockRejectedValue(new Error("private-diagnostic-canary"));
      expect(await t.provider.embedQuery("OAuth", new AbortController().signal)).toEqual([]);
      expect(await t.provider.endTurn()).toBe(false);
      expect(t.run).toHaveBeenCalledOnce();
      expect(t.admission.complete).toHaveBeenCalledTimes(4);
      expect(warning).toHaveBeenCalledExactlyOnceWith("workers-ai settlement reconciliation exhausted", { kind: "query" });
    } finally { warning.mockRestore(); }
  });

  it("rejects secrets, bidi, over-budget UTF-8, and invalid vectors before egress or use", async () => {
    for (const query of ["api_key=CANARY", "hello\u202Eworld", "א".repeat(150)]) {
      const t = setup(); expect(await t.provider.embedQuery(query, new AbortController().signal)).toEqual([]);
      expect(t.admission.reserve).not.toHaveBeenCalled(); expect(t.run).not.toHaveBeenCalled();
    }
    const t = setup(vi.fn(async () => ({ data: [{ embedding: Array(256).fill(0) }] })));
    expect(await t.provider.embedQuery("OAuth", new AbortController().signal)).toEqual([]);
  });

  it("checks current authorization again after admission", async () => {
    const t = setup();
    vi.mocked(t.admission.reserve).mockImplementation(async () => { t.authorize.mockResolvedValue(false); return true; });
    expect(await t.provider.embedQuery("OAuth", new AbortController().signal)).toEqual([]);
    expect(t.run).not.toHaveBeenCalled(); expect(t.admission.complete).toHaveBeenCalledOnce();
  });

  it("does not dispatch stale documents after waiting for the account lock", async () => {
    const t = setup(); const current = vi.fn(async () => false);
    await expect(t.provider.embed([{ kind: "title", locale: "en", text: "OAuth" }], { occurrence: "topic-generation", attempt: "attempt-1", revalidate: current })).rejects.toBeInstanceOf(RetrievalFixtureRetryableError);
    expect(current).toHaveBeenCalledOnce(); expect(t.run).not.toHaveBeenCalled();
    expect(t.admission.reserve).toHaveBeenCalledOnce();
  });

  it("distinguishes unadmitted document work from an invalid embedding", async () => {
    const t = setup();
    const parts = [{ kind: "title" as const, locale: "en", text: "OAuth" }];
    const context = { occurrence: "topic-generation", attempt: "attempt-1", revalidate: async () => true };
    vi.mocked(t.admission.reserve).mockResolvedValueOnce(false);
    await expect(t.provider.embed(parts, context)).rejects.toBeInstanceOf(RetrievalAdmissionDeferredError);
    expect(t.run).not.toHaveBeenCalled();
    expect(t.admission.complete).not.toHaveBeenCalled();
    t.run.mockResolvedValueOnce({ data: [{ embedding: [] }] });
    expect(await t.provider.embed(parts, context)).toEqual([]);
    expect(t.admission.complete).toHaveBeenCalledOnce();
  });

  it("bounds document inputs and never admits a document without a current-source gate", async () => {
    const t = setup(); const parts = [{ kind: "title" as const, locale: "en", text: "OAuth" }];
    expect(await t.provider.embed(parts)).toEqual([]); expect(t.run).not.toHaveBeenCalled();
    expect(await t.provider.embed(parts, { occurrence: "topic-1:2", attempt: "attempt-1", revalidate: async () => true })).toEqual(vector);
    expect(t.run.mock.calls[0][1]).toEqual({ input: ["title: OAuth | text: "], dimensions: 256, encoding_format: "float" });
  });

  it.each(["both", "question", "best-answer", "neither"] as const)(
    "keeps primary document evidence ahead of a long tag inventory (%s)", async primary => {
      const t = setup();
      const title = { kind: "title" as const, locale: "en", text: "TITLE " + "🧪".repeat(100) };
      const tags = Array.from({ length: 10 }, (_, i) => ({ kind: "tag" as const, locale: null, text: "tag-" + i + "-" + "界".repeat(40) }));
      const question = { kind: "question" as const, locale: "he", text: "QUESTION EPIPE " + "א".repeat(300) };
      const answer = { kind: "best-answer" as const, locale: "ru", text: "ANSWER redirect_uri " + "я".repeat(300) };
      const replies = Array.from({ length: 4 }, (_, i) => ({ kind: "reply" as const, locale: "en", text: "REPLY-" + i + " " + "界".repeat(150) }));
      const parts = [title, ...tags, ...(primary === "both" || primary === "question" ? [question] : []),
        ...(primary === "both" || primary === "best-answer" ? [answer] : []), ...replies];
      expect(await t.provider.embed(parts, { occurrence: "long-document", attempt: "attempt-1", revalidate: async () => true })).toEqual(vector);
      expect(t.run).toHaveBeenCalledOnce();
      const input = t.run.mock.calls[0][1].input as string[];
      expect(input).toHaveLength(1);
      const text = input[0];
      const bytes = new TextEncoder();
      expect(text).toMatch(/^title: TITLE /u);
      const [heading, body] = text.split(" | text: ");
      expect(bytes.encode(heading.slice("title: ".length)).length).toBeLessThanOrEqual(160);
      expect(bytes.encode(body).length).toBeLessThanOrEqual(650);
      expect(text).not.toContain("\uFFFD");
      expect(body).toContain("tag-0-");
      expect(body).toContain("REPLY-0");
      if (primary === "both" || primary === "question") expect(body.indexOf("QUESTION EPIPE")).toBe(0);
      else expect(body).not.toContain("QUESTION EPIPE");
      if (primary === "both" || primary === "best-answer") {
        expect(body.indexOf("ANSWER redirect_uri")).toBeGreaterThanOrEqual(0);
        expect(body.indexOf("ANSWER redirect_uri")).toBeLessThan(body.indexOf("tag-0-"));
      } else expect(body).not.toContain("ANSWER redirect_uri");
      expect(body.indexOf("tag-0-")).toBeLessThan(body.indexOf("REPLY-0"));
      expect(vi.mocked(t.admission.reserve).mock.calls[0][0].microNeurons)
        .toBe((bytes.encode(text).length + policy.framingTokens) * 154);
    });

  it("separates each document claim identity from its stable retry scope", async () => {
    const t = setup();
    const parts = [{ kind: "title" as const, locale: "en", text: "OAuth" }];
    const context = { occurrence: "public-generation", attempt: "claim-one", revalidate: async () => true };
    await t.provider.embed(parts, context);
    await t.provider.embed(parts, { ...context, attempt: "claim-two" });
    await t.provider.embed(parts, context);
    const [first, second, replay] = vi.mocked(t.admission.reserve).mock.calls.map(args => args[0]);
    expect(first.documentKey).toMatch(/^[a-f0-9]{64}$/u);
    expect(first.documentKey).toBe(second.documentKey);
    expect(first.occurrenceKey).not.toBe(second.occurrenceKey);
    expect(replay.occurrenceKey).toBe(first.occurrenceKey);
    expect(JSON.stringify(first)).not.toContain("public-generation");
    expect(JSON.stringify(first)).not.toContain("claim-one");
  });

  it("fences late authorization when the enclosing consultation has already finished", async () => {
    const t = setup();
    t.provider.bindTurn("consultation", "turn");
    let release!: (value: boolean) => void;
    t.authorize.mockImplementationOnce(() => new Promise(resolve => { release = resolve; }));
    const work = t.provider.generate(grounded, async () => true);
    await vi.waitFor(() => expect(t.authorize).toHaveBeenCalledOnce());
    await t.provider.endTurn();
    release(true);
    expect(await work).toBeNull();
    expect(t.admission.beginTurn).not.toHaveBeenCalled();
    expect(t.run).not.toHaveBeenCalled();
  });

  it("finishes a direct retrieval even when its enclosing lookup has already timed out", async () => {
    vi.useFakeTimers();
    const t = setup();
    let release!: (value: unknown) => void;
    t.run.mockImplementationOnce(() => new Promise(resolve => { release = resolve; }));
    const lifetime: Promise<void>[] = [];
    const provider = new WorkersAiProvider({ run: t.run }, policy, "synthetic-secret-that-is-at-least-32-bytes",
      t.admission, "actor", t.authorize, undefined, work => { lifetime.push(work); });
    const signal = new AbortController();
    const work = provider.embedQuery("OAuth", signal.signal);
    expect(lifetime).toHaveLength(1);
    await vi.waitFor(() => expect(t.run).toHaveBeenCalledOnce());
    expect(lifetime).toHaveLength(2);
    signal.abort();
    await vi.advanceTimersByTimeAsync(1600);
    expect(await work).toEqual([]);
    expect(t.admission.endTurn).toHaveBeenCalledOnce();
    expect(t.admission.complete).not.toHaveBeenCalled();
    release({ data: [{ embedding: vector }] });
    await Promise.all(lifetime);
    expect(t.admission.complete).toHaveBeenCalledOnce();
  });

  it("reconciles document admission when the outer indexing deadline wins before dispatch", async () => {
    const t = setup();
    let release!: (allowed: boolean) => void;
    vi.mocked(t.admission.startDispatch).mockImplementationOnce(() => new Promise(resolve => { release = resolve; }));
    const signal = new AbortController();
    const work = t.provider.embed([{ kind: "title", locale: "en", text: "OAuth" }],
      { occurrence: "doc-abort", attempt: "attempt-1", revalidate: async () => true, signal: signal.signal });
    const outcome = work.catch(error => error);
    await vi.waitFor(() => expect(t.admission.startDispatch).toHaveBeenCalledOnce());
    signal.abort();
    release(true);
    expect(await outcome).toBeInstanceOf(RetrievalFixtureRetryableError);
    expect(t.run).not.toHaveBeenCalled();
    expect(t.admission.complete).toHaveBeenCalledOnce();
  });

  it("keeps a bound lookup's aborted admission continuation alive without dispatching", async () => {
    const t = setup();
    let release!: (allowed: boolean) => void;
    vi.mocked(t.admission.reserve).mockImplementationOnce(() => new Promise(resolve => { release = resolve; }));
    const lifetime: Promise<void>[] = [];
    const provider = new WorkersAiProvider({ run: t.run }, policy, "synthetic-secret-that-is-at-least-32-bytes",
      t.admission, "actor", t.authorize, undefined, work => { lifetime.push(work); });
    provider.bindTurn("consultation", "turn");
    const signal = new AbortController();
    const work = provider.embedQuery("OAuth", signal.signal);
    expect(lifetime).toHaveLength(1);
    await vi.waitFor(() => expect(t.admission.reserve).toHaveBeenCalledOnce());
    signal.abort();
    await provider.endTurn();
    release(true);
    expect(await work).toEqual([]);
    await Promise.all(lifetime);
    expect(t.admission.endTurn).toHaveBeenCalledOnce();
    expect(t.admission.complete).toHaveBeenCalledOnce();
    expect(t.run).not.toHaveBeenCalled();
  });

  it("retains an unknown call's reservation/concurrency after timeout and never retries", async () => {
    vi.useFakeTimers(); let resolve!: (value: unknown) => void;
    const t = setup(vi.fn(() => new Promise(r => { resolve = r; })));
    const result = t.provider.embedQuery("OAuth", new AbortController().signal);
    await vi.waitFor(() => expect(t.run).toHaveBeenCalledOnce());
    await vi.advanceTimersByTimeAsync(1600);
    expect(await result).toEqual([]); expect(t.admission.complete).not.toHaveBeenCalled();
    resolve({ data: [{ embedding: vector }] });
    await vi.waitFor(() => expect(t.admission.complete).toHaveBeenCalledOnce());
    expect(t.run).toHaveBeenCalledOnce();
  });

  it.each([
    { text: "OAuth requires matching redirect_uri.", evidenceIds: ["false-source"] },
    { text: "Read https://evil.test", evidenceIds: ["e0"] },
    { text: "<script>alert(1)</script>", evidenceIds: ["e0"] },
    { text: "Bearer ABCDEFGHIJKLMNOP", evidenceIds: ["e0"] },
    { text: "Valid words", evidenceIds: [] },
    { text: "Valid words", evidenceIds: ["e0"], url: "https://evil.test" },
  ])("rejects false/unsafe generation output %j", async value => {
    const t = setup(vi.fn(async () => ({ choices: [{ message: { content: JSON.stringify(value) }, finish_reason: "stop" }] })));
    t.provider.bindTurn("consultation", "turn");
    expect(await t.provider.generate(grounded, async () => true)).toBeNull();
    expect(t.run.mock.calls[0][0]).toBe(USER_AI_GENERATION_MODEL);
  });

  it("returns bounded grounded text with only opaque evidence IDs and no tools", async () => {
    const text = "OAuth requires matching redirect_uri.";
    const t = setup(vi.fn(async () => ({ choices: [{ message: { content: JSON.stringify({ text, evidenceIds: ["e0"] }) }, finish_reason: "stop" }] })));
    t.provider.bindTurn("consultation", "turn");
    expect(await t.provider.generate(grounded, async () => true)).toEqual({ text, evidenceIds: ["e0"] });
    const payload = t.run.mock.calls[0][1];
    expect(payload).toMatchObject({ stream: false, store: false, max_completion_tokens: 240 });
    expect(payload).not.toHaveProperty("tools"); expect(JSON.stringify(payload)).not.toContain("actor");
  });

  it("reuses the existing translation adapter through the same account admission", async () => {
    const lifetime: Promise<void>[] = [];
    const t = setup(vi.fn(async () => {
      expect(lifetime).toHaveLength(2); // Outer work + actual physical settlement.
      return { translated_text: "שלום" };
    }));
    const provider = new WorkersAiProvider({ run: t.run }, policy, "synthetic-secret-that-is-at-least-32-bytes",
      t.admission, null, t.authorize, undefined, work => { lifetime.push(work); });
    const runner = provider.translationRunner({ task: "translation-task", attempt: "attempt-one" }, { verified: true, maxSourceBytes: 100, microNeurons: 50_000 }, async () => true);
    const translator = new CloudflareM2m100TranslationProvider(runner);
    const result = await translator.translate({ domain: "ui", source: "Hello", sourceLocale: "en", targetLocale: "he", messageKind: "plain", operation: "plain" });
    expect(result.value).toBe("שלום");
    expect(vi.mocked(t.admission.reserve).mock.calls[0][0]).toMatchObject({ purpose: "translation", microNeurons: 50_000, subjectKey: null });
    expect(t.admission.beginTurn).not.toHaveBeenCalled();
    await Promise.all(lifetime);
  });

  it("separates stable translation-task scope from exact attempt and document scope", async () => {
    const t = setup(vi.fn(async () => ({ translated_text: "שלום" })));
    const lifetime: Promise<void>[] = [];
    const provider = new WorkersAiProvider({ run: t.run }, policy, "synthetic-secret-that-is-at-least-32-bytes",
      t.admission, null, t.authorize, undefined, work => { lifetime.push(work); });
    const input = { text: "Hello", source_lang: "en", target_lang: "he" };
    const envelope = { verified: true, maxSourceBytes: 100, microNeurons: 50_000 };
    for (const attempt of ["attempt-a", "attempt-b", "attempt-a"]) {
      await provider.translationRunner({ task: "canonical-task", attempt }, envelope, async () => true)
        .run("@cf/meta/m2m100-1.2b", input);
    }
    const [first, next, duplicate] = vi.mocked(t.admission.reserve).mock.calls.map(args => args[0]);
    expect(first.documentKey).toMatch(/^[a-f0-9]{64}$/u);
    expect(next.documentKey).toBe(first.documentKey);
    expect(next.occurrenceKey).not.toBe(first.occurrenceKey);
    expect(duplicate.occurrenceKey).toBe(first.occurrenceKey);
    expect(JSON.stringify(first)).not.toMatch(/canonical-task|attempt-a/);
    await provider.translationRunner({ task: "other-task", attempt: "attempt-a" }, envelope, async () => true)
      .run("@cf/meta/m2m100-1.2b", input);
    expect(vi.mocked(t.admission.reserve).mock.calls[3][0].documentKey).not.toBe(first.documentKey);
    expect(vi.mocked(t.admission.reserve).mock.calls[3][0].occurrenceKey).not.toBe(first.occurrenceKey);
    t.run.mockResolvedValueOnce({ data: [{ embedding: vector }] });
    await provider.embed([{ kind: "title", locale: "en", text: "OAuth" }],
      { occurrence: "canonical-task", attempt: "attempt-a", revalidate: async () => true });
    expect(vi.mocked(t.admission.reserve).mock.calls[4][0].documentKey).not.toBe(first.documentKey);
    await Promise.all(lifetime);
  });

  it("fails closed without settlement lifetime and before egress if registration throws", async () => {
    const t = setup(vi.fn(async () => ({ translated_text: "שלום" })));
    const context = { task: "canonical-task", attempt: "attempt-a" };
    const envelope = { verified: true, maxSourceBytes: 100, microNeurons: 50_000 };
    const input = { text: "Hello", source_lang: "en", target_lang: "he" };
    await expect(t.provider.translationRunner(context, envelope, async () => true)
      .run("@cf/meta/m2m100-1.2b", input)).rejects.toThrow();
    expect(t.admission.reserve).not.toHaveBeenCalled();
    const provider = new WorkersAiProvider({ run: t.run }, policy, "synthetic-secret-that-is-at-least-32-bytes",
      t.admission, null, t.authorize, undefined, () => { throw new Error("Synthetic lifetime failure"); });
    await expect(provider.translationRunner(context, envelope, async () => true)
      .run("@cf/meta/m2m100-1.2b", input)).rejects.toThrow();
    expect(t.admission.reserve).toHaveBeenCalledOnce();
    expect(t.admission.complete).toHaveBeenCalledOnce();
    expect(t.run).not.toHaveBeenCalled();
  });
});
