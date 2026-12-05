// @vitest-environment node
import { describe, expect, it, vi } from "vitest";
import { boundedConsultantPage, createConsultantStore, type PendingConsultantTurn } from "./session-store";
import { CONSULTANT_CATALOG_VERSION, type ConsultantPage, type ConsultantResult } from "./contract";

function fixture() {
  let n = 0;
  const store = createConsultantStore(() => "12345678-1234-4234-8234-" + String(++n).padStart(12, "0"));
  return store;
}
function result(turn: PendingConsultantTurn): ConsultantResult {
  return { catalogVersion: CONSULTANT_CATALOG_VERSION, consultationId: turn.request.consultationId,
    turnId: turn.request.turnId, kind: "navigation",
    cards: [{ feature: "watch", labelKey: "topicWatch", instructionKey: "consultantWatch", href: "/en/topics/public" }] };
}

describe("Consultant in-tab state boundary", () => {
  it.each([
    ["/ru/topics/%D1%82%D0%B5%D0%BC%D0%B0#post-reply", "тема"],
    ["/he/topics/legacy:topic", "legacy:topic"],
    ["/en/topics/known?next=/en/admin", undefined],
    ["https://external.test/en/topics/known", undefined],
    ["/en/topics/%2Fprivate", undefined],
    ["/en/topics/%zz", undefined],
  ])("retains only bounded canonical topic identity from %s", (href, selectedTopicId) => {
    const store = fixture(); store.observeIdentity("actor", "session"); store.start("actor");
    store.setDraft("actor", "Find a topic about EPIPE"); const turn = store.prepare("actor")!;
    store.append(turn, { ...result(turn), cards: [{ feature: "search", labelKey: "retrievalRelatedTopic",
      instructionKey: "helpSolutionsSimilarMatchTitle", href }] });
    store.setDraft("actor", "Open it");
    expect(store.prepare("actor")?.request.continuation?.selectedTopicId).toBe(selectedTopicId);
  });

  it("never starts a guest consultation, keeps one instance and clears it on Finish", () => {
    const store = fixture();
    store.start("unobserved");
    expect(store.get().consultation).toBeNull();
    store.observeIdentity("actor", "actor-session");
    const notifications = vi.fn();
    const unsubscribe = store.subscribe(notifications);
    store.start("actor");
    const id = store.get().consultation?.id;
    store.setDraft("actor", "keep this unsent");
    store.start("actor");
    expect(store.get().consultation).toMatchObject({ id, draft: "keep this unsent" });
    store.end();
    expect(store.get().consultation).toBeNull();
    store.start("actor");
    expect(store.get().consultation?.id).not.toBe(id);
    expect(store.get().consultation?.draft).toBe("");
    expect(notifications).toHaveBeenCalled();
    unsubscribe();
    const independent = fixture();
    expect(independent.get()).toEqual({ actor: null, binding: null, suspended: false, revoked: false, consultation: null });
  });

  it("admits one in-flight turn, keeps only validated continuation, rejects mismatched and late responses", () => {
    const store = fixture();
    store.observeIdentity("actor", "actor-session");
    store.start("actor", { kind: "topic", topicId: "public" });
    store.setDraft("actor", "How do I watch a topic?");
    const first = store.prepare("actor")!;
    expect(first.request).toMatchObject({ question: "How do I watch a topic?", page: { kind: "topic", topicId: "public" } });
    expect(store.prepare("actor")).toBeNull();
    expect(store.append(first, { ...result(first), turnId: "wrong" })).toBe(false);
    expect(store.append(first, result(first))).toBe(true);
    store.setDraft("actor", "Open it");
    const next = store.prepare("actor")!;
    expect(next.request.continuation).toEqual({ selectedFeature: "watch", selectedTopicId: "public" });
    expect(next.request.consultationId).toBe(first.request.consultationId);
    expect(JSON.stringify(next.request)).not.toContain("How do I watch a topic?");
    expect(store.get().consultation?.result).toBeNull();
    expect(store.append(first, result(first))).toBe(false);
    store.end();
    expect(next.signal.aborted).toBe(true);
    expect(store.append(next, result(next))).toBe(false);
  });

  it("clears old turns, draft, context, in-flight and result on logout or account switch", () => {
    const store = fixture();
    store.observeIdentity("first", "first-session");
    store.start("first", { kind: "search", term: "private-context" });
    store.setDraft("first", "private-question");
    const first = store.prepare("first")!;
    store.setDraft("first", "private-draft");
    store.observeIdentity("second", "second-session");
    expect(first.signal.aborted).toBe(true);
    expect(store.get()).toEqual({ actor: "second", binding: "second-session", suspended: false, revoked: false, consultation: null });
    expect(store.append(first, result(first))).toBe(false);
    store.start("second");
    expect(store.get().consultation?.turns).toEqual([]);
    expect(JSON.stringify(store.get())).not.toContain("private-");
    store.setDraft("second", "another question");
    const second = store.prepare("second")!;
    store.observeIdentity(null, null);
    expect(second.signal.aborted).toBe(true);
    expect(store.get().consultation).toBeNull();
    store.observeIdentity("first", "first-session");
    store.start("first");
    expect(store.get().consultation?.draft).toBe("");
  });

  it("revokes all local consultation data and cannot restart against the same stale identity", () => {
    const store = fixture();
    store.observeIdentity("actor", "actor-session");
    store.start("actor");
    store.setDraft("actor", "question");
    const turn = store.prepare("actor")!;
    expect(store.revoke(turn)).toBe(true);
    expect(turn.signal.aborted).toBe(true);
    store.observeIdentity("actor", "actor-session");
    store.start("actor");
    expect(store.get()).toEqual({ actor: "actor", binding: "actor-session", suspended: false, revoked: true, consultation: null });
    store.observeIdentity(null, null);
    store.observeIdentity("actor", "actor-session");
    store.start("actor");
    expect(store.get().consultation).not.toBeNull();
    expect(store.revoke(turn)).toBe(false);
  });

  it("preserves consultation and unsent draft across navigation, but never carries old cards or pending responses", () => {
    const store = fixture();
    store.observeIdentity("actor", "actor-session");
    store.start("actor", { kind: "topic", topicId: "public" });
    store.setDraft("actor", "question");
    const turn = store.prepare("actor")!;
    store.setDraft("actor", "next draft");
    store.invalidateObservation(true);
    expect(turn.signal.aborted).toBe(true);
    expect(store.append(turn, result(turn))).toBe(false);
    expect(store.get().consultation).toMatchObject({ id: turn.request.consultationId, draft: "next draft",
      page: { kind: "none" }, result: null, pending: false, error: "changed", turns: [{ question: "question" }] });
    store.start("actor", { kind: "editor", destination: "help" });
    const next = store.prepare("actor")!;
    expect(next.request.page).toEqual({ kind: "editor", destination: "help" });
    expect(store.append(next, result(next))).toBe(true);
    store.invalidateObservation(false);
    expect(store.get().consultation).toMatchObject({ result: null, page: { kind: "editor", destination: "help" } });
  });

  it("closes the send gate during freshness loss, cancels pending, and restores only the same active session", () => {
    const store = fixture();
    store.observeIdentity("actor", "session-1");
    store.start("actor", { kind: "topic", topicId: "public" });
    store.setDraft("actor", "private question");
    const first = store.prepare("actor")!;
    expect(first.binding).toBe("session-1");
    store.setDraft("actor", "unsent draft");
    store.suspend();
    expect(first.signal.aborted).toBe(true);
    expect(store.get().suspended).toBe(true);
    expect(store.prepare("actor")).toBeNull();
    store.setDraft("actor", "must not replace");
    store.start("actor", { kind: "none" });
    expect(store.append(first, result(first))).toBe(false);
    store.observeIdentity("actor", "session-1");
    store.resume();
    expect(store.get().consultation).toMatchObject({
      id: first.request.consultationId, draft: "unsent draft", page: { kind: "topic", topicId: "public" },
      turns: [{ question: "private question" }], result: null, pending: false,
    });
    const next = store.prepare("actor")!;
    expect(store.append(next, result(next))).toBe(true);
    store.suspend();
    expect(store.get().consultation?.result).toBeNull();
    // Same account, different canonical session: no private state survives.
    store.observeIdentity("actor", "session-2");
    expect(store.get()).toMatchObject({ actor: "actor", binding: "session-2", suspended: true, consultation: null });
    store.start("actor");
    expect(store.get().consultation).toBeNull();
    store.resume();
    store.start("actor");
    expect(store.get().consultation?.id).not.toBe(first.request.consultationId);
    expect(store.get().consultation?.turns).toEqual([]);
  });

  it.each([["other", "other-session"], [null, null]] as const)(
    "discards a suspended consultation before admitting the new identity", (actor, binding) => {
      const store = fixture();
      store.observeIdentity("actor", "session-1");
      store.start("actor");
      store.setDraft("actor", "private question");
      store.suspend();
      store.observeIdentity(actor, binding);
      expect(store.get()).toMatchObject({ actor, binding, suspended: true, consultation: null });
      store.resume();
      expect(store.get().consultation).toBeNull();
    });

  it("reconstructs only bounded typed context, excludes raw editor data and caps questions/turns", () => {
    const raw = { kind: "editor", destination: "section", sectionId: "public", tagIds: ["tag", "..", ...Array(12).fill("other")],
      body: "secret draft", title: "secret title", attachments: ["secret attachment"], dom: "secret DOM" } as ConsultantPage;
    expect(boundedConsultantPage(raw)).toEqual({
      kind: "editor", destination: "section", sectionId: "public",
    });
    expect(boundedConsultantPage({ kind: "topic", topicId: ".." })).toEqual({ kind: "none" });
    expect(boundedConsultantPage({ kind: "search", term: "x".repeat(201) })).toEqual({ kind: "search", term: "" });
    const store = fixture();
    store.observeIdentity("actor", "actor-session");
    store.start("actor", raw);
    store.setDraft("actor", "x".repeat(1001));
    const bounded = store.prepare("actor")!;
    expect(bounded.request.question.length).toBe(1000);
    expect(JSON.stringify(bounded.request)).not.toContain("secret");
    store.fail(bounded, "unavailable");
    for (let index = 0; index < 20; index++) {
      store.setDraft("actor", "question " + index);
      const turn = store.prepare("actor")!;
      expect(store.append(turn, result(turn))).toBe(true);
    }
    expect(store.get().consultation?.turns).toHaveLength(12);
    store.setDraft("actor", " ");
    expect(store.prepare("actor")).toBeNull();
    expect(store.get().consultation?.error).toBe("invalid");
  });
});

it("continues one clarification using only its bounded intent, without repeating the previous free text", () => {
  const store = fixture(); store.observeIdentity("actor", "binding"); store.start("actor");
  store.setDraft("actor", "Where should I ask?"); const first = store.prepare("actor")!;
  store.append(first, { ...result(first), notice: "clarify", clarification: "placement" });
  store.setDraft("actor", "Cloudflare Workers"); const second = store.prepare("actor")!;
  expect(second.request.continuation?.clarifyIntent).toBe("placement");
  expect(second.request.question).toBe("Cloudflare Workers");
  expect(JSON.stringify(second.request)).not.toContain("Where should I ask?");
});

it("preserves a known empty Editor selection and closes incomplete selection hints", () => {
  expect(boundedConsultantPage({ kind: "editor", destination: "help", tagIds: [] })).toEqual({ kind: "editor", destination: "help", tagIds: [] });
  for (const tagIds of [undefined, ["invalid\n"], Array.from({ length: 9 }, (_, i) => "tag" + i)]) {
    expect(boundedConsultantPage({ kind: "editor", destination: "help", tagIds })).toEqual({ kind: "editor", destination: "help" });
  }
  const store = fixture(); store.observeIdentity("actor", "binding");
  store.start("actor", { kind: "editor", destination: "help", tagIds: [] });
  store.setDraft("actor", "Suggest tags for EPIPE");
  expect(store.prepare("actor")?.request.page).toEqual({ kind: "editor", destination: "help", tagIds: [] });
});

it.each(["in-progress", "completed"] as const)("settles %s without a cached answer or implicit continuation", status => {
  const store = fixture();
  store.observeIdentity("actor", "binding"); store.start("actor");
  store.setDraft("actor", "First question"); const first = store.prepare("actor")!;
  expect(store.append(first, result(first))).toBe(true);
  store.setDraft("actor", "Second question"); const second = store.prepare("actor")!;
  expect(store.settleReplay(second, status)).toBe(true);
  expect(store.settleReplay(second, status)).toBe(false);
  expect(store.get().consultation).toMatchObject({ pending: false, result: null, replayStatus: status, error: null });
  expect(store.prepare("actor")).toBeNull();
  store.setDraft("actor", "Explicit new question"); const third = store.prepare("actor")!;
  expect(third.request.consultationId).toBe(second.request.consultationId);
  expect(third.request.turnId).not.toBe(second.request.turnId);
  expect(third.request.continuation).toBeUndefined();
  expect(store.get().consultation?.replayStatus).toBeNull();
  expect(store.settleReplay(second, status)).toBe(false);
  expect(store.append(third, result(third))).toBe(true);
});

it.each(["in-progress", "completed"] as const)("discards late %s markers on identity and generation changes", status => {
  for (const invalidate of [
    (store: ReturnType<typeof fixture>) => store.observeIdentity("other", "other-session"),
    (store: ReturnType<typeof fixture>) => store.observeIdentity("actor", "new-session"),
    (store: ReturnType<typeof fixture>) => store.invalidateObservation(true),
    (store: ReturnType<typeof fixture>) => store.suspend(),
    (store: ReturnType<typeof fixture>) => store.end(),
  ]) {
    const store = fixture(); store.observeIdentity("actor", "binding"); store.start("actor");
    store.setDraft("actor", "Question"); const turn = store.prepare("actor")!;
    invalidate(store);
    expect(turn.signal.aborted).toBe(true);
    expect(store.settleReplay(turn, status)).toBe(false);
    expect(store.get().consultation?.replayStatus ?? null).toBeNull();
  }
  const store = fixture(); store.observeIdentity("actor", "binding"); store.start("actor");
  store.setDraft("actor", "Question"); const turn = store.prepare("actor")!;
  expect(store.settleReplay(turn, status)).toBe(true);
  store.invalidateObservation(false);
  expect(store.get().consultation).toMatchObject({ replayStatus: null, error: "changed" });
});
