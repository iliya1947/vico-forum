// @vitest-environment node
import { RouterContextProvider } from "react-router";
import { describe, expect, it, vi } from "vitest";
import { action as searchRelated, loader as searchRelatedLoader } from "../routes/search-related";
import { authSessionContext, type AuthSession } from "../auth/request-context";
import { userMeasureContext } from "../measures/request-context";
import type { UserMeasureRestrictionId } from "../admin/user-measure-restrictions";
import { authorizationContext } from "../authorization/request-context";
import { localeContext } from "../localization/request-context";
import { consultantSessionBinding } from "../consultant/identity.server";
import { CONSULTANT_EXPECTED_ACTOR_HEADER, CONSULTANT_EXPECTED_SESSION_HEADER } from "../consultant/contract";
import { forumRetrievalAdmissionContext, forumRetrievalContext, forumRetrievalSessionFreshnessContext, forumRetrievalFreshAuthorizationContext, forumOutputBoundaryContext } from "./request-context";
import { helpSolutionsCategoryAction } from "./actions.server";
import { decodeSearchRelated } from "./retrieval-view";
import { ForumRetrievalService, type FixtureSemanticLookup } from "../../db/forum-retrieval";
import type { UserAuthorization } from "../../db/authorization-repository";
import { buildRetrievalIndexDocument } from "../../db/forum-retrieval-document";
import type { PublicRetrievalSource } from "../../db/forum-retrieval-source";
import type { ForumReader } from "../../db/forum-repository";
import { AccountInactiveError } from "../../db/account-state";
import { protectFrameworkFailure } from "../../workers/private-failure-response";

const origin = "https://forum.example";
const date = new Date();
const session: AuthSession = {
  user: { id: "actor", name: "Private name", email: "private@example.test", emailVerified: true, createdAt: date, updatedAt: date },
  session: { id: "private-session", token: "private-token", userId: "actor", expiresAt: new Date(Date.now() + 600_000), createdAt: date, updatedAt: date },
};
function source(id: string, title: string, sectionId: string | null): PublicRetrievalSource {
  return { id, title, titleRevisionId: "private-revision-" + id, sourceLocale: "en", tags: [], posts: [],
    categoryId: "category", categoryName: "Category", sectionName: sectionId ? "Section" : null, sectionId, isSolved: false, isClosed: false, bestAnswerPostId: null };
}
async function setup(options: { fixture?: boolean; guest?: boolean; permission?: boolean } = {}) {
  const context = new RouterContextProvider();
  const signed = options.guest ? null : session;
  context.set(authSessionContext, signed);
  context.set(localeContext, { translationLocale: "en", fallbackLocales: [], direction: "ltr",
    formatting: { locale: "en", timeZone: "UTC" }, nativeName: "English", presentationMetadata: {} });
  const assertActive = vi.fn<(actor: string) => Promise<void>>(async () => undefined);
  context.set(forumRetrievalAdmissionContext, assertActive);
  // The initial view deliberately remains cached even after a late revoke.
  const has = vi.fn(async () => options.permission !== false);
  context.set(authorizationContext, { forUser: () => ({ has }) } as never);
  const freshSession = vi.fn<(session: AuthSession) => Promise<boolean>>(async () => true);
  const freshAuthorization = vi.fn<(actorId: string) => Promise<UserAuthorization>>(async () => ({
    role: { id: "role", slug: "role", displayName: "Role", isSystem: false },
    explicitAssignment: false, grants: [], overrides: {},
    effectivePermissions: options.permission !== false ? ["forum.topic.create"] : [],
  }));
  context.set(forumRetrievalSessionFreshnessContext, freshSession);
  context.set(forumRetrievalFreshAuthorizationContext, freshAuthorization);
  const restrictions = vi.fn<() => Promise<UserMeasureRestrictionId[]>>(async () => []);
  context.set(userMeasureContext, { activeRestrictions: restrictions } as never);
  const native = source("native", "EPIPE", "section");
  const related = source("related", "Broken stream", "section");
  const help = source("help", "Broken pipe in Help", null);
  const sources = [native, related, help];
  const identities = await Promise.all(sources.map(async item => {
    const doc = await buildRetrievalIndexDocument(item);
    if (!doc) throw Error("invalid test evidence");
    return { topicId: item.id, generation: "1", modelId: "fixture:routes", projectionVersion: doc.projectionVersion,
      sourceSignature: doc.sourceSignature, inputDigest: doc.inputDigest };
  }));
  const search = vi.fn<ForumReader["search"]>(async () => [{ id: native.id, title: native.title,
    authorName: "Public author", sourceLocale: "en", postCount: 1, activityAt: date,
    category: { id: "category", name: "Category" }, section: { id: "section", name: "Section" }, tags: [] }]);
  const helpSearch = vi.fn<ForumReader["searchHelpSolutionsSimilar"]>(async () => []);
  const lookup = vi.fn<FixtureSemanticLookup["lookup"]>(async () =>
    identities.map(item => ({ ...item, similarity: 0.95 })));
  const service = new ForumRetrievalService({ search, searchHelpSolutionsSimilar: helpSearch }, {
    ...(options.fixture === false ? {} : { fixture: { modelId: "fixture:routes", lookup } }),
    readSnapshot: async (ids, scope) => ({
      sources: sources.filter(item => ids.includes(item.id) && (scope === "forum" || item.sectionId === null)),
      current: identities.filter(item => ids.includes(item.topicId)),
    }),
  });
  context.set(forumRetrievalContext, service);
  context.set(forumOutputBoundaryContext, async (_session, read) => read({
    authorization: { role: { id: "role", slug: "role", displayName: "Role", isSystem: false },
      explicitAssignment: false, grants: [], overrides: {}, effectivePermissions: options.permission !== false ? ["forum.topic.create"] : [] },
    restrictions: new Set(),
    reader: { readTags: async () => [], readTopicWatch: async () => false, readTopicBookmark: async () => false, readTopicPage: async () => undefined, readSection: async () => undefined,
      readCategory: async () => undefined, readHomepage: async () => [], searchHelpSolutionsSimilar: helpSearch },
    publicSources: (ids: readonly string[]) => service.publicSources(ids),
  }));
  return { context, lookup, search, helpSearch, assertActive, has, freshSession, freshAuthorization, restrictions, binding: await consultantSessionBinding(signed) };
}
function relatedRequest(binding: string | null, body: unknown = { query: "EPIPE" }, overrides: Record<string, string> = {}) {
  return new Request(origin + "/en/search/related", { method: "POST",
    headers: { Origin: origin, "Content-Type": "application/json",
      [CONSULTANT_EXPECTED_ACTOR_HEADER]: "actor", [CONSULTANT_EXPECTED_SESSION_HEADER]: binding ?? "", ...overrides },
    body: JSON.stringify(body) });
}
const helpRequestId = "12345678-1234-4234-9234-123456789abc";
function checkHelp(binding?: string | null) {
  const body = new FormData();
  body.set("intent", "checkSimilarHelpQuestions"); body.set("title", " EPIPE ");
  body.set("body", "private draft canary"); body.set("tags", "node");
  if (binding !== undefined) { body.set("retrievalRequestId", helpRequestId); body.set("retrievalSessionBinding", binding ?? ""); }
  return new Request(origin + "/en/categories/help-solutions", { method: "POST", headers: { Origin: origin }, body });
}

describe("U4 signed-in progressive retrieval resource", () => {
  it("keeps native search intact, returns only current supplemental cards, and emits no index/session data", async () => {
    const env = await setup();
    const response = await searchRelated({ context: env.context, params: { locale: "en" }, request: relatedRequest(env.binding) });
    expect(response.status).toBe(200);
    expect(response.headers.get("Cache-Control")).toBe("private, no-store");
    const result: unknown = await response.json();
    const cards = decodeSearchRelated(result, "en", "EPIPE");
    expect(cards?.map(card => card.id).sort()).toEqual(["help", "related"]);
    expect(cards?.every(card => card.reasonKey === "retrievalMatchSemantic")).toBe(true);
    expect(JSON.stringify(result)).not.toMatch(/private-|sourceSignature|inputDigest|similarity/);
    expect(env.search).toHaveBeenCalledTimes(2);
    expect(env.search).toHaveBeenCalledWith("EPIPE", 50);
    expect(env.assertActive).toHaveBeenCalledTimes(2);
    expect(env.lookup).toHaveBeenCalledTimes(1);
    expect(env.freshSession).toHaveBeenCalledExactlyOnceWith(session);
    expect(decodeSearchRelated(result, "en", "different query")).toBeNull();
    expect(decodeSearchRelated({ query: "EPIPE", cards: [{ ...cards![0], href: "https://evil.example" }] }, "en", "EPIPE")).toBeNull();
  });

  it("rejects GET, guests, cross-origin, stale session, malformed queries and disabled fixture before lookup", async () => {
    expect(searchRelatedLoader().status).toBe(405);
    const guest = await setup({ guest: true });
    const disabled = await setup({ fixture: false });
    const env = await setup();
    const cases = [
      { env: guest, request: relatedRequest(guest.binding), status: 401 },
      { env, request: relatedRequest(env.binding, { query: "EPIPE" }, { Origin: "https://evil.example" }), status: 403 },
      { env, request: relatedRequest("old-binding"), status: 409 },
      { env, request: relatedRequest(env.binding, { query: "EPIPE", actor: "other" }), status: 400 },
      { env, request: relatedRequest(env.binding, { query: "x".repeat(201) }), status: 400 },
      { env, request: relatedRequest(env.binding, { query: "password=canary" }), status: 400 },
      { disabled: true, env: disabled, request: relatedRequest(disabled.binding), status: 503 },
    ];
    for (const test of cases) {
      const response = await searchRelated({ context: test.env.context, params: { locale: "en" }, request: test.request });
      expect(response.status).toBe(test.status);
      expect(test.env.lookup).not.toHaveBeenCalled();
      expect(test.env.search).not.toHaveBeenCalled();
    }
  });

  it("does not emit cards after account deactivation during retrieval and protects framework failures", async () => {
    const env = await setup();
    env.assertActive.mockResolvedValueOnce(undefined).mockRejectedValueOnce(new AccountInactiveError());
    const response = await searchRelated({ context: env.context, params: { locale: "en" }, request: relatedRequest(env.binding) });
    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({ error: "unauthenticated" });
    const failed = protectFrameworkFailure(relatedRequest(env.binding), new Response("private exception canary", { status: 500 }));
    expect(await failed.json()).toEqual({ error: "unexpected" });
    expect(failed.headers.get("Cache-Control")).toBe("private, no-store");
  });
});

describe("U4 guarded Help similarity", () => {
  it("preserves the draft only for native lexical checking and returns no ordinary forum candidate", async () => {
    const env = await setup();
    const result = await helpSolutionsCategoryAction({ request: checkHelp(env.binding), params: { locale: "en", categoryId: "help-solutions" }, context: env.context });
    expect(result).toMatchObject({ data: { outcome: "results", results: [],
      related: { requestId: helpRequestId, actorId: "actor", binding: env.binding, locale: "en", cards: [{ id: "help", href: "/en/topics/help" }] } }, init: { status: 200 } });
    expect(env.lookup).toHaveBeenCalledWith("help", "EPIPE", expect.any(AbortSignal));
    expect(env.helpSearch).toHaveBeenCalledWith({ title: "EPIPE", body: "private draft canary", tags: ["node"] }, 5);
    expect(env.search).not.toHaveBeenCalled();
    expect(env.assertActive).toHaveBeenCalledTimes(2);
  });

  it("keeps the original lexical contract when disabled and denies revoked permissions without semantic output", async () => {
    const disabled = await setup({ fixture: false });
    expect(await helpSolutionsCategoryAction({ request: checkHelp(), params: { locale: "en", categoryId: "help-solutions" }, context: disabled.context }))
      .toMatchObject({ data: { outcome: "empty", results: [] }, init: { status: 200 } });
    expect(disabled.lookup).not.toHaveBeenCalled();
    expect(disabled.assertActive).not.toHaveBeenCalled();
    const env = await setup();
    env.freshAuthorization.mockResolvedValueOnce({
      role: { id: "role", slug: "role", displayName: "Role", isSystem: false },
      explicitAssignment: false, grants: [], overrides: {}, effectivePermissions: [],
    });
    expect(await helpSolutionsCategoryAction({ request: checkHelp(env.binding), params: { locale: "en", categoryId: "help-solutions" }, context: env.context }))
      .toMatchObject({ data: { error: "forbidden" }, init: { status: 403 } });
    expect(env.has).toHaveBeenCalledTimes(1);
    expect(env.freshAuthorization).toHaveBeenCalledExactlyOnceWith("actor");
  });

  it("requires a current explicit similarity submission and checks authoring restrictions before and after lookup", async () => {
    const env = await setup();
    const action = (binding?: string | null) => helpSolutionsCategoryAction({
      request: checkHelp(binding), params: { locale: "en", categoryId: "help-solutions" }, context: env.context,
    });
    expect(await action()).toMatchObject({ data: { outcome: "empty", results: [] }, init: { status: 200 } });
    expect(await action("obsolete-session")).toMatchObject({ data: { error: "conflict" }, init: { status: 409 } });
    env.restrictions.mockResolvedValueOnce(["topics.create"]);
    expect(await action(env.binding)).toMatchObject({ data: { error: "forbidden" }, init: { status: 403 } });
    expect(env.lookup).not.toHaveBeenCalled();
    env.restrictions.mockResolvedValueOnce([]).mockResolvedValueOnce(["topics.create"]);
    expect(await action(env.binding)).toMatchObject({ data: { error: "forbidden" }, init: { status: 403 } });
    expect(env.lookup).toHaveBeenCalledTimes(1);
  });
});
