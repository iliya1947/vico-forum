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
  it("never starts a guest consultation, keeps one instance and clears it on Finish", () => {
    const store = fixture();
    store.start("unobserved");
    expect(store.get().consultation).toBeNull();
    store.observeActor("actor");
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
    expect(independent.get()).toEqual({ actor: null, revoked: false, consultation: null });
  });

  it("admits one in-flight turn, keeps only validated continuation, rejects mismatched and late responses", () => {
    const store = fixture();
    store.observeActor("actor");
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
    store.observeActor("first");
    store.start("first", { kind: "search", term: "private-context" });
    store.setDraft("first", "private-question");
    const first = store.prepare("first")!;
    store.setDraft("first", "private-draft");
    store.observeActor("second");
    expect(first.signal.aborted).toBe(true);
    expect(store.get()).toEqual({ actor: "second", revoked: false, consultation: null });
    expect(store.append(first, result(first))).toBe(false);
    store.start("second");
    expect(store.get().consultation?.turns).toEqual([]);
    expect(JSON.stringify(store.get())).not.toContain("private-");
    store.setDraft("second", "another question");
    const second = store.prepare("second")!;
    store.observeActor(null);
    expect(second.signal.aborted).toBe(true);
    expect(store.get().consultation).toBeNull();
    store.observeActor("first");
    store.start("first");
    expect(store.get().consultation?.draft).toBe("");
  });

  it("revokes all local consultation data and cannot restart against the same stale identity", () => {
    const store = fixture();
    store.observeActor("actor");
    store.start("actor");
    store.setDraft("actor", "question");
    const turn = store.prepare("actor")!;
    expect(store.revoke(turn)).toBe(true);
    expect(turn.signal.aborted).toBe(true);
    store.observeActor("actor");
    store.start("actor");
    expect(store.get()).toEqual({ actor: "actor", revoked: true, consultation: null });
    store.observeActor(null);
    store.observeActor("actor");
    store.start("actor");
    expect(store.get().consultation).not.toBeNull();
    expect(store.revoke(turn)).toBe(false);
  });

  it("preserves consultation and unsent draft across navigation, but never carries old cards or pending responses", () => {
    const store = fixture();
    store.observeActor("actor");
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

  it("reconstructs only bounded typed context, excludes raw editor data and caps questions/turns", () => {
    const raw = { kind: "editor", destination: "section", sectionId: "public", tagIds: ["tag", "..", ...Array(12).fill("other")],
      body: "secret draft", title: "secret title", attachments: ["secret attachment"], dom: "secret DOM" } as ConsultantPage;
    expect(boundedConsultantPage(raw)).toEqual({
      kind: "editor", destination: "section", sectionId: "public", tagIds: ["tag", ...Array(6).fill("other")],
    });
    expect(boundedConsultantPage({ kind: "topic", topicId: ".." })).toEqual({ kind: "none" });
    expect(boundedConsultantPage({ kind: "search", term: "x".repeat(201) })).toEqual({ kind: "search", term: "" });
    const store = fixture();
    store.observeActor("actor");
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
