// @vitest-environment node
import { readFileSync } from "node:fs";
import { matchPath, RouterContextProvider } from "react-router";
import { describe, expect, it, vi } from "vitest";
import { action, loader, headers } from "../routes/consultant";
import { authSessionContext, type AuthSession } from "../auth/request-context";
import { authorizationContext, authorizationOwnerContext } from "../authorization/request-context";
import { INITIAL_ROLE_GRANTS, PERMISSION_CATALOG, type PermissionKey } from "../authorization/catalog";
import { ownerAwareEffectivePermissions } from "../authorization/owner";
import { canonicalEnglishCatalog } from "../localization/catalog";
import { reviewedCommonFingerprints } from "../localization/manual-fingerprints";
import { hebrewCommonValues, russianCommonValues } from "../localization/manual-values";
import { sourceFingerprint } from "../localization/fingerprint";
import { localeContext, registryLoaderContext } from "../localization/request-context";
import { InMemoryLocaleRegistry, localeRegistry, type LocaleRegistry } from "../localization/registry";
import { resolveExplicitLocale } from "../localization/resolver";
import { forumReaderContext, forumRetrievalContext, forumRetrievalSessionFreshnessContext, forumRetrievalFreshAuthorizationContext, forumOutputBoundaryContext } from "../forum/request-context";
import { ForumRetrievalService } from "../../db/forum-retrieval";
import type { PublicRetrievalSource } from "../../db/forum-retrieval-source";
import { userMeasureContext, type UserMeasureCapability } from "../measures/request-context";
import type { UserMeasureRestrictionId } from "../admin/user-measure-restrictions";
import type { ForumReader, ForumTopicPage } from "../../db/forum-repository";
import type { AuthorizationManagementCapability } from "../../db/authorization-service";
import { AuthorizationUnavailableError } from "../../db/authorization-service";
import type { UserAuthorization } from "../../db/authorization-repository";
import { AccountInactiveError, AccountMissingError, AccountStateUnavailableError } from "../../db/account-state";
import { ForumStorageUnavailableError } from "../../db/hyperdrive-forum";
import { HELP_SOLUTIONS_CATEGORY_ID, HELP_SOLUTIONS_SERVICE_SECTION_ID } from "../../db/forum-identifiers";
import { CONSULTANT_CATALOG_VERSION, CONSULTANT_EXPECTED_ACTOR_HEADER, CONSULTANT_EXPECTED_SESSION_HEADER, CONSULTANT_MAX_BODY_BYTES, consultantPath, type ConsultantPage, type ConsultantRequest, type ConsultantResult } from "./contract";
import { CONSULTANT_FEATURES } from "./features.server";
import { consultantSessionBinding } from "./identity.server";
import { consultantDependenciesContext, createConsultantDependencies, readConsultantPublicTagKeys } from "./dependencies.server";
import { consultantProviderContext } from "./provider-context.server";
import { WorkersAiProvider, type GroundedInput } from "./workers-ai.server";
import { USER_AI_GENERATION_MODEL, type UserAiAdmission, type UserAiPolicy } from "./provider-policy.server";
import { projectDisclosure } from "./disclosure.server";
import { permittedNavigationCatalog } from "./navigation.server";
import { isConsultantPath, protectFrameworkFailure, protectAuthenticatedFrameworkData } from "../../workers/private-failure-response";
import { createConsultantStore } from "./session-store";

const origin = "https://forum.test";
const actor = "actor";
const base: ConsultantRequest = {
  consultationId: "12345678-1234-4234-8234-123456789abc",
  turnId: "12345678-1234-4234-9234-123456789abc",
  question: "Where are my bookmarks?",
  page: { kind: "none" },
};
function snapshot(permissions: readonly PermissionKey[], role = "custom", owner = false): UserAuthorization {
  return { role: { id: role, slug: role, displayName: role, isSystem: false },
    explicitAssignment: true, grants: [], overrides: {}, effectivePermissions: [...permissions],
    ...(owner ? { authoritySource: "owner" as const } : {}) };
}
function session(userId = actor): AuthSession {
  const date = new Date();
  return {
    user: { id: userId, name: "Private name", email: "private@example.test", emailVerified: true, createdAt: date, updatedAt: date },
    session: { id: "private-session", token: "private-token", userId, createdAt: date, updatedAt: date,
      expiresAt: new Date(date.getTime() + 60_000) },
  };
}
function setup(options: {
  locale?: string; user?: AuthSession | null; permissions?: readonly PermissionKey[];
  role?: string; ownerId?: string; owner?: boolean; enabled?: boolean;
  restrictions?: UserMeasureRestrictionId[];
  registry?: LocaleRegistry;
} = {}) {
  const context = new RouterContextProvider();
  const current = options.user === undefined ? session() : options.user;
  const locale = options.locale ?? "en";
  const registry = options.registry ?? localeRegistry;
  const resolved = resolveExplicitLocale(new Request(origin + consultantPath(locale), { method: "POST" }), locale, registry);
  if (resolved.type !== "resolved") throw Error("invalid fixture locale");
  context.set(localeContext, resolved.context);
  context.set(registryLoaderContext, async () => ({ registry, semanticIdentity: "fixture", health: { status: "healthy" } }));
  context.set(authSessionContext, current);
  context.set(authorizationOwnerContext, options.ownerId);
  const resolve = vi.fn(async () => snapshot(options.permissions ?? INITIAL_ROLE_GRANTS.user, options.role, options.owner));
  const has = vi.fn(async () => { throw Error("a second permission lookup is not permitted"); });
  const forUser = vi.fn(() => ({ resolve, has }));
  context.set(authorizationContext, { forUser } as unknown as AuthorizationManagementCapability);
  const freshSession = vi.fn<(session: AuthSession) => Promise<boolean>>(async () => true);
  const freshAuthorization = vi.fn(async () => snapshot(options.permissions ?? INITIAL_ROLE_GRANTS.user, options.role, options.owner));
  context.set(forumRetrievalSessionFreshnessContext, freshSession);
  context.set(forumRetrievalFreshAuthorizationContext, freshAuthorization);
  const readTopicPage = vi.fn<ForumReader["readTopicPage"]>(async () => undefined);
  const readSection = vi.fn<ForumReader["readSection"]>(async () => undefined);
  const readCategory = vi.fn<ForumReader["readCategory"]>(async () => undefined);
  const readTopicWatch = vi.fn<ForumReader["readTopicWatch"]>(async () => false);
  const readTopicBookmark = vi.fn<ForumReader["readTopicBookmark"]>(async () => false);
  const readTags = vi.fn<ForumReader["readTags"]>(async () => []);
  const readHomepage = vi.fn<ForumReader["readHomepage"]>(async () => []);
  context.set(forumReaderContext, { readTopicPage, readSection, readCategory, readHomepage, readTopicWatch, readTopicBookmark, readTags } as unknown as ForumReader);
  context.set(forumOutputBoundaryContext, async (_session, read) => {
    const admitted = resolve.mock.results.at(-1);
    const defaultSnapshot = () => snapshot(options.permissions ?? INITIAL_ROLE_GRANTS.user, options.role, options.owner);
    return read({
      authorization: admitted?.type === "return" ? await admitted.value.catch(defaultSnapshot) : defaultSnapshot(),
      restrictions: new Set(options.restrictions ?? []),
      reader: { readTopicPage, readSection, readCategory, readHomepage, readTopicWatch, readTopicBookmark, readTags, searchHelpSolutionsSimilar: async () => [] },
      publicSources: async ids => context.get(forumRetrievalContext)?.publicSources(ids) ?? [],
    });
  });
  const activeRestrictions = vi.fn(async () => options.restrictions ?? []);
  context.set(userMeasureContext, { activeRestrictions } as unknown as UserMeasureCapability);
  const assertActive = vi.fn<(id: string) => Promise<void>>(async () => undefined);
  const deps = createConsultantDependencies(context, assertActive, options.enabled ?? true);
  context.set(consultantDependenciesContext, deps);
  return { context, deps, locale, resolve, has, forUser, assertActive, freshSession, freshAuthorization, readTopicPage, readSection, readCategory, readHomepage, readTopicWatch, readTopicBookmark, readTags, activeRestrictions };
}
function request(body: unknown = base, options: { method?: string; origin?: string | null; type?: string; locale?: string; raw?: boolean } = {}) {
  const method = options.method ?? "POST";
  const h = new Headers({ "Content-Type": options.type ?? "application/json" });
  if (options.origin !== null) h.set("Origin", options.origin ?? origin);
  return new Request(origin + consultantPath(options.locale ?? "en"), {
    method, headers: h, ...(method === "GET" || method === "HEAD" ? {} : { body: options.raw ? String(body) : JSON.stringify(body) }),
  });
}
async function ask(env: ReturnType<typeof setup>, question = base.question, page: ConsultantPage = base.page,
  continuation?: ConsultantRequest["continuation"]) {
  const response = await action({ request: request({ ...base, question, page, ...(continuation ? { continuation } : {}) }, { locale: env.locale }), context: env.context });
  expect(response.status).toBe(200);
  expect(response.headers.get("Cache-Control")).toBe("private, no-store");
  return await response.json() as ConsultantResult;
}
function topic(authorId = actor): ForumTopicPage {
  return { id: "public-topic", authorId, duplicateOf: null, bestAnswerPostId: null,
    posts: [{ id: "question" }, { id: "public-reply" }, { kind: "hidden", id: "hidden-reply" }],
    title: { originalContent: "not returned" } } as unknown as ForumTopicPage;
}

describe("Consultant U2 browser identity correlation", () => {
  it("binds continuity to the canonical session ID rather than actor or bearer token", async () => {
    const original = session();
    const binding = await consultantSessionBinding(original);
    expect(binding).toMatch(/^[a-f0-9]{64}$/);
    expect(binding).not.toContain(original.session.id);
    expect(binding).not.toContain(original.session.token);
    expect(await consultantSessionBinding({ ...original, session: {
      ...original.session, expiresAt: new Date(Date.now() + 120_000), token: "rotated-token",
    } })).toBe(binding);
    const replacement = { ...original, session: { ...original.session, id: "new-session" } };
    expect(await consultantSessionBinding(replacement)).not.toBe(binding);
    expect(await consultantSessionBinding(null)).toBeNull();
    const env = setup({ user: replacement });
    const stale = request();
    stale.headers.set(CONSULTANT_EXPECTED_ACTOR_HEADER, actor);
    stale.headers.set(CONSULTANT_EXPECTED_SESSION_HEADER, binding!);
    const denied = await action({ request: stale, context: env.context });
    expect(denied.status).toBe(409);
    expect(await denied.json()).toEqual({ error: "account-changed" });
    expect(stale.bodyUsed).toBe(false);
    expect(env.assertActive).not.toHaveBeenCalled();
    expect(env.resolve).not.toHaveBeenCalled();
    const fresh = request();
    fresh.headers.set(CONSULTANT_EXPECTED_ACTOR_HEADER, actor);
    fresh.headers.set(CONSULTANT_EXPECTED_SESSION_HEADER, (await consultantSessionBinding(replacement))!);
    expect((await action({ request: fresh, context: env.context })).status).toBe(200);
  });

  it("keeps authenticated locale observations out of HTTP caches without changing unrelated resources", () => {
    for (const [path, method, contentType] of [
      ["/en/search", "GET", "text/html; charset=utf-8"],
      ["/en/search.data", "GET", "text/x-script"],
      ["/en/search.data", "POST", "text/x-script"],
      ["/en/search.DATA/", "GET", "text/x-script"],
    ]) {
      const response = new Response("fixture", { headers: { "Content-Type": contentType, "Cache-Control": "public, max-age=60" } });
      const protectedResponse = protectAuthenticatedFrameworkData(new Request(origin + path, { method }), response);
      expect(protectedResponse.headers.get("Cache-Control")).toBe("private, no-store");
    }
    const resource = new Response("fixture", { headers: { "Content-Type": "image/png" } });
    expect(protectAuthenticatedFrameworkData(new Request(origin + "/assets/icon.png"), resource)).toBe(resource);
  });

  it("rejects a stale or malformed expected actor before reading/admitting a question", async () => {
    for (const expected of ["other", "", "actor, other"]) {
      const env = setup();
      const req = request();
      req.headers.set(CONSULTANT_EXPECTED_ACTOR_HEADER, expected);
      const response = await action({ request: req, context: env.context });
      expect(response.status).toBe(409);
      expect(response.headers.get("Cache-Control")).toBe("private, no-store");
      expect(req.bodyUsed).toBe(false);
      expect(await response.json()).toEqual({ error: "account-changed" });
      expect(env.assertActive).not.toHaveBeenCalled();
      expect(env.resolve).not.toHaveBeenCalled();
      expect(env.readTopicPage).not.toHaveBeenCalled();
    }
  });
  it("admits matching non-ASCII opaque IDs, but only resolves the canonical session actor", async () => {
    const currentActor = "участник";
    const env = setup({ user: session(currentActor) });
    const req = request();
    req.headers.set(CONSULTANT_EXPECTED_ACTOR_HEADER, encodeURIComponent(currentActor));
    const response = await action({ request: req, context: env.context });
    expect(response.status).toBe(200);
    expect(env.forUser).toHaveBeenCalledExactlyOnceWith(currentActor);
    expect(env.assertActive).toHaveBeenCalledExactlyOnceWith(currentActor);
    const guest = setup({ user: null });
    const forged = request();
    forged.headers.set(CONSULTANT_EXPECTED_ACTOR_HEADER, encodeURIComponent(currentActor));
    expect((await action({ request: forged, context: guest.context })).status).toBe(401);
    expect(guest.resolve).not.toHaveBeenCalled();
  });
});

describe("Consultant U1 private request admission", () => {
  it("rejects guest, inactive, missing, expired, cross-origin, disabled and non-POST without resolving permissions", async () => {
    const expired = session();
    const cases = [
      { env: setup({ user: null }), req: request(), status: 401 },
      { env: setup({ user: { ...expired, session: { ...expired.session, userId: "other" } } }), req: request(), status: 401 },
      { env: setup({ user: { ...expired, session: { ...expired.session, expiresAt: new Date(0) } } }), req: request(), status: 401 },
      { env: setup(), req: request(base, { origin: "https://else.test" }), status: 403 },
      { env: setup(), req: request(base, { origin: null }), status: 403 },
      { env: setup({ enabled: false }), req: request(), status: 503 },
      { env: setup(), req: request(base, { method: "PUT" }), status: 405 },
    ];
    for (const { env, req, status } of cases) {
      const result = await action({ request: req, context: env.context });
      expect(result.status).toBe(status);
      expect(result.headers.get("Cache-Control")).toBe("private, no-store");
      expect(env.assertActive).not.toHaveBeenCalled();
      expect(env.resolve).not.toHaveBeenCalled();
      expect(env.readTopicPage).not.toHaveBeenCalled();
    }
    for (const error of [new AccountInactiveError(), new AccountMissingError(), new AccountStateUnavailableError()]) {
      const env = setup();
      env.assertActive.mockRejectedValueOnce(error);
      const result = await action({ request: request(), context: env.context });
      expect(result.status).toBe(error instanceof AccountStateUnavailableError ? 503 : 401);
      expect(env.resolve).not.toHaveBeenCalled();
    }
    expect(loader().status).toBe(405);
    expect(headers()["Cache-Control"]).toBe("private, no-store");
  });
  it("rejects unknown fields, forged authority/URL, malformed contexts and oversized bodies before admission", async () => {
    const env = setup();
    const invalid = [
      { ...base, actorId: "victim" }, { ...base, disclosure: "Administrator" },
      { ...base, url: "https://evil.test" },
      { ...base, page: { kind: "topic", topicId: "id", url: "https://evil.test" } },
      { ...base, page: { kind: "editor", destination: "section" } },
      { ...base, page: { kind: "editor", destination: "help", sectionId: "id" } },
      { ...base, page: { kind: "editor", destination: "help", tagIds: Array(9).fill("x") } },
      { ...base, page: { kind: "topic", topicId: ".." } },
      { ...base, continuation: { selectedFeature: "invented" } },
      { ...base, consultationId: "not-random-id" }, { ...base, question: " " },
      { ...base, question: "x".repeat(1001) },
    ];
    for (const input of invalid) expect((await action({ request: request(input), context: env.context })).status).toBe(400);
    expect((await action({ request: request("{", { raw: true }), context: env.context })).status).toBe(400);
    expect((await action({ request: request(base, { type: "text/plain" }), context: env.context })).status).toBe(415);
    expect((await action({ request: request("x".repeat(CONSULTANT_MAX_BODY_BYTES + 1), { raw: true }), context: env.context })).status).toBe(413);
    expect(env.assertActive).not.toHaveBeenCalled();
    expect(env.resolve).not.toHaveBeenCalled();
  });
  it("uses one current effective resolver snapshot and the actual session actor; never a provider", async () => {
    const env = setup();
    const result = await ask(env);
    expect(result).toEqual({ catalogVersion: CONSULTANT_CATALOG_VERSION, consultationId: base.consultationId,
      turnId: base.turnId, kind: "navigation", cards: [
        { feature: "bookmarks", labelKey: "bookmarksNav", instructionKey: "bookmarksIntro", href: "/en/bookmarks" },
      ] });
    expect(env.assertActive).toHaveBeenCalledExactlyOnceWith(actor);
    expect(env.forUser).toHaveBeenCalledExactlyOnceWith(actor);
    expect(env.resolve).toHaveBeenCalledTimes(1);
    expect(env.has).not.toHaveBeenCalled();
    expect(env.readHomepage).not.toHaveBeenCalled();
    expect(env.readTopicPage).not.toHaveBeenCalled();
    expect(JSON.stringify(result)).not.toContain("private-");
    expect(JSON.stringify(result)).not.toContain("private@example.test");
  });
  it("keeps all errors and route aliases private, even when Router drops resource headers", async () => {
    for (const path of ["/en/consultant", "/ru/CONSULTANT/", "/he/%63onsultant.data", "/en/consultant.data/"]) {
      expect(isConsultantPath(path)).toBe(true);
      const result = protectFrameworkFailure(new Request(origin + path), new Response("failure", { status: 500 }));
      expect(result.headers.get("Cache-Control")).toBe("private, no-store");
      expect(result.headers.get("Referrer-Policy")).toBe("no-referrer");
      expect(await result.json()).toEqual({ error: "unexpected" });
    }
    expect(isConsultantPath("/en/search")).toBe(false);
  });
});

describe("Consultant effective disclosure, not role-name authority", () => {
  it("selects built-in and custom roles by effective anchors, including independently denied entries", async () => {
    expect(projectDisclosure(snapshot(INITIAL_ROLE_GRANTS.user, "admin"), false).layer).toBe("User");
    expect(projectDisclosure(snapshot(INITIAL_ROLE_GRANTS.moderator), false).layer).toBe("Moderator");
    expect(projectDisclosure(snapshot(INITIAL_ROLE_GRANTS.admin), false).layer).toBe("Administrator");
    const effective = snapshot(["admin.users.read"], "user");
    effective.grants = ["forum.complaint.review"];
    effective.overrides = { "forum.complaint.review": "deny", "admin.users.read": "allow" };
    const env = setup();
    env.resolve.mockResolvedValue(effective);
    expect((await ask(env, "admin users")).cards[0]?.href).toBe("/en/admin/users");
    expect((await ask(env, "complaint queue")).cards.every(card => !card.href.includes("attention"))).toBe(true);
    const moderator = setup({ permissions: ["forum.content.visibility.manage"], role: "administrator" });
    expect((await ask(moderator, "hidden content")).cards[0]?.href).toBe("/en/admin/forum/content");
    expect((await ask(moderator, "admin panel")).kind).toBe("fallback");
  });
  it("requires exact trusted Owner binding for Owner-only knowledge", async () => {
    const perms = ownerAwareEffectivePermissions(actor, actor, []);
    const owner = setup({ permissions: perms, owner: true, ownerId: actor });
    expect((await ask(owner, "super-admin")).cards[0]?.href).toBe("/en/super-admin");
    expect((await ask(owner, "registration settings")).cards[0]?.href).toBe("/en/settings/forum");
    const ordinary = setup({ permissions: PERMISSION_CATALOG, owner: true, ownerId: "other" });
    expect((await ask(ordinary, "super-admin")).cards.every(card => !card.href.includes("super-admin"))).toBe(true);
    expect((await ask(ordinary, "registration settings")).cards.every(card => !card.href.includes("settings/forum"))).toBe(true);
  });
  it("fails closed to public navigation on unavailable or missing permission state", async () => {
    const env = setup({ permissions: PERMISSION_CATALOG, ownerId: actor, owner: true });
    env.resolve.mockRejectedValueOnce(new AuthorizationUnavailableError());
    const result = await ask(env, "super-admin");
    expect(result.kind).toBe("fallback");
    expect(result.cards.map(card => card.href)).toEqual(["/en/search", "/en/categories/help-solutions"]);
    expect(projectDisclosure(null, true)).toMatchObject({ layer: "User", complete: false, exactOwner: false });
    const bug = new Error("unexpected");
    env.resolve.mockRejectedValueOnce(bug);
    await expect(action({ request: request(), context: env.context })).rejects.toBe(bug);
  });
});

describe("Consultant deterministic canonical navigation", () => {
  it.each([
    ["en", "Where are my bookmarks?", "/en/bookmarks"],
    ["ru", "Где изменить язык?", "/ru/settings/user"],
    ["he", "איפה משנים שפה?", "/he/settings/user"],
    ["en", "Where do I watch a topic?", "/en/search"],
    ["ru", "Где посмотреть уведомления?", "/ru/notifications"],
    ["en", "How do I mute notifications?", "/en/filters"],
    ["en", "Find a topic about passwords", "/en/search"],
    ["ru", "Найди тему про Better Auth и Google OAuth", "/ru/search"],
    ["en", "Where is Help?", "/en/categories/help-solutions"],
    ["ru", "Куда писать, если перевод сообщения неправильный?", "/ru/categories/help-solutions"],
    ["he", "איפה הסימניות שלי?", "/he/bookmarks"],
    ["he", "איך להשתיק נושא?", "/he/filters"],
    ["he", "השתק נושא", "/he/filters"],
  ])("routes %s navigation without model calls", async (locale, question, href) => {
    expect((await ask(setup({ locale }), question)).cards[0]?.href).toBe(href);
  });
  it("routes Hebrew mute forms through the same current-topic guard", async () => {
    for (const question of ["השתק נושא", "איך להשתיק נושא?"]) {
      const env = setup({ locale: "he" });
      env.readTopicPage.mockResolvedValue(topic());
      expect((await ask(env, question, { kind: "topic", topicId: "public-topic" })).cards[0]?.href)
        .toBe("/he/topics/public-topic");
    }
  });
  it("builds current public topic/report links; a hidden or missing target yields the same fallback", async () => {
    const env = setup();
    env.readTopicPage.mockResolvedValue(topic());
    expect((await ask(env, "report message", { kind: "topic", topicId: "public-topic", postId: "public-reply" })).cards[0]?.href)
      .toBe("/en/topics/public-topic#post-public-reply");
    expect((await ask(env, "watch topic", { kind: "topic", topicId: "public-topic" })).cards[0]?.href).toBe("/en/topics/public-topic");
    expect((await ask(env, "mute topic", { kind: "topic", topicId: "public-topic" })).cards[0]?.href).toBe("/en/topics/public-topic");
    const hidden = await ask(env, "report message", { kind: "topic", topicId: "public-topic", postId: "hidden-reply" });
    const missing = await ask(env, "report message", { kind: "topic", topicId: "public-topic", postId: "missing-reply" });
    expect(hidden).toEqual(missing);
    expect(hidden.kind).toBe("fallback");
    expect(JSON.stringify(hidden)).not.toContain("hidden-reply");
    expect(JSON.stringify(hidden)).not.toContain("not returned");
    const restricted = setup({ restrictions: ["complaints.submit"] });
    expect((await ask(restricted, "report message", { kind: "topic", topicId: "public-topic" })).kind).toBe("fallback");
    expect(restricted.readTopicPage).not.toHaveBeenCalled();
    env.readTopicPage.mockRejectedValueOnce(new ForumStorageUnavailableError());
    expect((await ask(env, "watch topic", { kind: "topic", topicId: "public-topic" })).kind).toBe("fallback");
  });
  it("separates reading best answers from managing them, with own-resource admission", async () => {
    const env = setup();
    env.readTopicPage.mockResolvedValue(topic("other-author"));
    expect((await ask(env, "where is best answer", { kind: "topic", topicId: "public-topic" })).cards[0]?.href).toBe("/en/topics/public-topic");
    expect((await ask(env, "select best answer", { kind: "topic", topicId: "public-topic" })).kind).toBe("fallback");
    env.readTopicPage.mockResolvedValue(topic());
    expect((await ask(env, "select best answer", { kind: "topic", topicId: "public-topic" })).cards[0]?.feature).toBe("select-best-answer");
  });
  it("reuses the public ordinary structure for placement and never links the Help service section", async () => {
    const env = setup();
    env.readHomepage.mockResolvedValue([
      { id: "development", name: "Development", sectionCount: 2, topicCount: 0, messageCount: 0,
        sections: [{ id: "cloudflare", name: "Cloudflare Workers", topicCount: 0, messageCount: 0 },
          { id: "java", name: "Java", topicCount: 0, messageCount: 0 }] },
      { id: HELP_SOLUTIONS_CATEGORY_ID, name: "Help", sectionCount: 1, topicCount: 0, messageCount: 0,
        sections: [{ id: HELP_SOLUTIONS_SERVICE_SECTION_ID, name: "Private service section", topicCount: 0, messageCount: 0 }] },
    ]);
    expect((await ask(env, "Which section for Cloudflare Workers?")).cards[0]).toMatchObject({
      href: "/en/sections/cloudflare", resourceLabel: "Cloudflare Workers", instructionKey: "consultantPlacement" });
    expect((await ask(env, "Где спросить про ошибку Cloudflare Worker?")).cards[0]?.href).toBe("/en/sections/cloudflare");
    expect((await ask(env, "Which section for JavaScript?")).cards[0]?.href).toBe("/en/categories/help-solutions");
    expect((await ask(env, "Which section?", { kind: "section", sectionId: HELP_SOLUTIONS_SERVICE_SECTION_ID })).cards[0]?.href).toBe("/en");
    expect(env.readSection).not.toHaveBeenCalled();
    const restricted = setup({ restrictions: ["topics.create"] });
    expect((await ask(restricted, "where to ask a question")).notice).toBe("clarify");
  });
  it("asks one clarification for ambiguous current names and keeps public fallback on unavailable structure", async () => {
    const env = setup();
    env.readHomepage.mockResolvedValue([{ id: "development", name: "Development", sectionCount: 2, topicCount: 0, messageCount: 0,
      sections: [{ id: "a", name: "Cloudflare Workers", topicCount: 0, messageCount: 0 },
        { id: "b", name: "Cloudflare Tools", topicCount: 0, messageCount: 0 }] }]);
    expect((await ask(env, "Which section for Cloudflare?")).notice).toBe("clarify");
    env.readHomepage.mockRejectedValue(new ForumStorageUnavailableError());
    const result = await ask(env, "Which section for Cloudflare?");
    expect(result.kind).toBe("fallback");
    expect(result.cards.map(card => card.feature)).toEqual(["search", "help"]);
  });
  it("rechecks continuation hints against current capabilities and canonical public readers", async () => {
    const env = setup();
    expect((await ask(env, "open it", { kind: "none" }, { selectedFeature: "super-admin" })).kind).toBe("fallback");
    env.readTopicPage.mockResolvedValue(topic());
    expect((await ask(env, "open it", { kind: "none" }, { selectedFeature: "watch", selectedTopicId: "public-topic" })).cards[0]?.href)
      .toBe("/en/topics/public-topic");
  });
  it.each(["watch", "save-topic"] as const)("uses native %s state, closes unavailable state and discards a late change", async feature => {
    const question = feature === "watch" ? "watch this topic" : "save this topic";
    for (const state of [false, true, "unavailable"] as const) {
      const env = setup(); env.readTopicPage.mockResolvedValue(topic());
      const read = feature === "watch" ? env.readTopicWatch : env.readTopicBookmark;
      if (state === "unavailable") read.mockRejectedValue(new ForumStorageUnavailableError());
      else read.mockResolvedValue(state);
      const result = await ask(env, question, { kind: "topic", topicId: "public-topic" });
      if (state === "unavailable") expect(result.kind).toBe("fallback");
      else {
        expect(result.cards[0]).toMatchObject({ href: "/en/topics/public-topic", labelKey: state
          ? feature === "watch" ? "topicWatchOn" : "topicBookmarkOn"
          : feature === "watch" ? "topicWatch" : "topicBookmarkAdd" });
        expect(read).toHaveBeenCalledWith(actor, "public-topic");
      }
    }
    const late = setup(); late.readTopicPage.mockResolvedValue(topic());
    const read = feature === "watch" ? late.readTopicWatch : late.readTopicBookmark;
    read.mockResolvedValueOnce(false).mockResolvedValue(true);
    const result = await ask(late, question, { kind: "topic", topicId: "public-topic" });
    expect(read).toHaveBeenCalledTimes(2);
    expect(result.kind).toBe("fallback");
    expect(result.cards.some(card => card.feature === feature)).toBe(false);
  });
  it("matches every catalog link against a real registered route and every label against current translations", async () => {
    const source = readFileSync(new URL("../routes.ts", import.meta.url), "utf8");
    const patterns = ["/:locale", ...[...source.matchAll(/^ {4}route\("([^"*]+)", "routes\//gm)].map(match => "/:locale/" + match[1])];
    const disclosure = projectDisclosure(snapshot(PERMISSION_CATALOG, "owner", true), true);
    for (const locale of ["en", "ru", "he"]) {
      const env = setup({ locale });
      const catalog = permittedNavigationCatalog(actor, disclosure, env.deps);
      expect(new Set(catalog.map(entry => entry.feature))).toEqual(new Set(CONSULTANT_FEATURES));
      for (const entry of catalog) {
        const url = new URL(entry.href, origin);
        expect(url.origin).toBe(origin);
        expect(patterns.some(path => matchPath({ path, end: true }, url.pathname))).toBe(true);
        for (const key of [entry.labelKey, entry.instructionKey]) {
          const descriptor = canonicalEnglishCatalog.common[key];
          expect(descriptor).toBeDefined();
          expect(russianCommonValues[key]).toBeDefined();
          expect(hebrewCommonValues[key]).toBeDefined();
          if (key.startsWith("consultant")) expect(await sourceFingerprint(descriptor)).toBe(reviewedCommonFingerprints[key]);
        }
      }
    }
    expect(patterns.some(path => matchPath({ path, end: true }, consultantPath("en")))).toBe(true);
    for (const locale of ["iw", "ka", "invalid"]) {
      expect(resolveExplicitLocale(request(base, { locale }), locale, localeRegistry).type).toBe("not-found");
    }
  });
});

describe("U4 discovery through the existing admitted Consultant action", () => {
  function withRetrieval(env: ReturnType<typeof setup>, sources: readonly PublicRetrievalSource[]) {
    env.readTags.mockResolvedValue([...new Set(sources.flatMap(source => source.tags))].map(key => ({ key, name: key, topicCount: 1 })));
    const search = vi.fn<ForumReader["search"]>(async () => sources.map(source => ({
      id: source.id, title: source.title, sourceLocale: source.sourceLocale, authorName: "Ordinary public author",
      postCount: 1, activityAt: new Date(0), section: { id: "section", name: "Section" },
      category: { id: "category", name: "Category" }, tags: [],
    })));
    const helpSearch = vi.fn<ForumReader["searchHelpSolutionsSimilar"]>(async () => sources.filter(source => source.sectionId === null).map(source => ({
      id: source.id, title: source.title, replyCount: 0, isSolved: source.isSolved, tags: [], matchSource: "title" as const,
    })));
    const readSnapshot = vi.fn(async (ids: readonly string[], scope: "forum" | "help") => ({
      sources: sources.filter(source => ids.includes(source.id) && (scope === "forum" || source.sectionId === null)), current: [],
    }));
    env.context.set(forumRetrievalContext, new ForumRetrievalService({ search, searchHelpSolutionsSimilar: helpSearch }, { readSnapshot }));
    return { search, helpSearch, readSnapshot };
  }
  function source(id: string, title = "EPIPE"): PublicRetrievalSource {
    return { id, title, titleRevisionId: "private-index-revision-" + id, sourceLocale: "en",
      categoryId: "category", categoryName: "Category", sectionName: "Section", sectionId: "section", isClosed: false, isSolved: false, bestAnswerPostId: null,
      tags: ["node"], posts: [] };
  }

  it.each(["forum", "help"] as const)("reports only a verified bounded miss in %s", async scope => {
    const page: ConsultantPage = scope === "help" ? { kind: "category", categoryId: HELP_SOLUTIONS_CATEGORY_ID } : { kind: "none" };
    const item = { ...source("public"), sectionId: scope === "help" ? null : "section" };
    for (const mode of ["empty", "valid", "hidden", "lexical-failure", "snapshot-failure", "missing-projection", "semantic-failure", "structure-failure"] as const) {
      const env = setup();
      const fixture = withRetrieval(env, mode === "empty" ? [] : [item]);
      if (mode === "lexical-failure") {
        fixture.search.mockRejectedValue(new ForumStorageUnavailableError());
        fixture.helpSearch.mockRejectedValue(new ForumStorageUnavailableError());
      }
      if (mode === "snapshot-failure") fixture.readSnapshot.mockRejectedValue(new ForumStorageUnavailableError());
      if (mode === "hidden") fixture.readSnapshot.mockResolvedValue({ sources: [], current: [] });
      if (mode === "missing-projection" || mode === "semantic-failure" || mode === "structure-failure") {
        env.context.set(forumRetrievalContext, new ForumRetrievalService({ search: fixture.search, searchHelpSolutionsSimilar: fixture.helpSearch },
          mode === "missing-projection" ? undefined : {
            readSnapshot: fixture.readSnapshot,
            ...(mode === "semantic-failure" ? { fixture: { modelId: "fixture:u4", lookup: async () => { throw Error("optional lookup"); } } } : {}),
            ...(mode === "structure-failure" ? { readStructureMatches: async () => { throw Error("optional structure"); } } : {}),
          }));
      }
      const result = await ask(env, "Find a topic about EPIPE", page);
      if (["lexical-failure", "snapshot-failure", "missing-projection"].includes(mode)) {
        expect(result).toMatchObject({ kind: "fallback", notice: "search-unverified", moreHref: "/en/search?q=EPIPE" });
        expect(result.cards.map(card => card.feature)).toEqual(["search", "help"]);
        expect(result.cards.some(card => card.instructionKey === "consultantPlacement")).toBe(false);
        expect(env.readHomepage).not.toHaveBeenCalled();
      } else if (mode === "empty" || mode === "hidden") {
        expect(result.notice).toBe("no-match");
      } else {
        expect(result.cards[0].href).toBe("/en/topics/public");
        expect(result.notice).toBeUndefined();
      }
    }
    const missing = setup();
    expect(await ask(missing, "Find a topic about EPIPE", page)).toMatchObject({ kind: "fallback", notice: "search-unverified" });
  });

  it.each([
    ["en", "Where can I post about an incorrect translation?"],
    ["ru", "Куда писать, если перевод сообщения неправильный?"],
    ["he", "איפה לפרסם על תרגום שגוי?"],
  ] as const)("preserves specialized translation Help in %s", async (locale, question) => {
    for (const page of [{ kind: "none" }, { kind: "section", sectionId: "unrelated" }] as const) {
      const env = setup({ locale });
      withRetrieval(env, []);
      const result = await ask(env, question, page, { clarifyIntent: "placement" });
      expect(result.cards[0]).toMatchObject({ feature: "translation-help", instructionKey: "consultantTranslationHelp", href: "/" + locale + "/categories/" + HELP_SOLUTIONS_CATEGORY_ID });
      expect(result.notice).toBeUndefined();
      expect(env.readHomepage).not.toHaveBeenCalled();
      expect(env.readSection).not.toHaveBeenCalled();
    }
  });

  it.each([
    ["en", "Where can I post a complaint about a message?"],
    ["ru", "Куда писать жалобу на сообщение?"],
    ["he", "איפה לפרסם תלונה על הודעה?"],
  ] as const)("preserves the permitted report mechanism in %s and its guards", async (locale, question) => {
    const env = setup({ locale, permissions: ["forum.complaint.create"] });
    withRetrieval(env, []);
    const result = await ask(env, question);
    expect(result.cards[0]).toMatchObject({ feature: "report", instructionKey: "consultantReport" });
    expect(result.notice).toBeUndefined();
    expect(env.readHomepage).not.toHaveBeenCalled();
    const restricted = setup({ locale, permissions: ["forum.complaint.create"], restrictions: ["complaints.submit"] });
    expect((await ask(restricted, question)).cards.some(card => card.feature === "report")).toBe(false);
    const denied = setup({ locale, permissions: [] });
    expect((await ask(denied, question)).cards.some(card => card.feature === "report")).toBe(false);
  });

  it("does not steal explicit Editor title or tag advice because the subject mentions translation", async () => {
    const env = setup();
    withRetrieval(env, [{ ...source("translation", "Incorrect translation"), sectionId: null }]);
    const page = { kind: "editor", destination: "help", tagIds: [] } as const;
    expect((await ask(env, "Suggest a title for incorrect translation", page)).cards[0].labelKey).toBe("retrievalSuggestedTitle");
    expect((await ask(env, "Suggest tags for incorrect translation", page)).cards[0].labelKey).toBe("retrievalSuggestedTag");
  });

  it("retains explicit topic discovery and discussion placement despite specialized keywords", async () => {
    const env = setup();
    const fixture = withRetrieval(env, [source("translation", "Incorrect translation")]);
    const found = await ask(env, "Find a topic about incorrect translation");
    expect(found.cards[0].href).toBe("/en/topics/translation");
    expect(fixture.search).toHaveBeenCalled();
    const placed = await ask(env, "Which section for a discussion about incorrect translation?");
    expect(placed.cards.some(card => card.feature === "translation-help")).toBe(false);
    expect(env.readHomepage).toHaveBeenCalled();
  });

  function summaryProvider(env: ReturnType<typeof setup>, afterGenerate: () => void = () => {}) {
    const policy: UserAiPolicy = {
      account: "summary-fixture", freePlanVerified: true, accountWideCutoffVerified: true,
      statelessDataPolicyVerified: true, tokenBoundVerified: true, dailyMicroNeurons: 1000000000,
      translationReserveMicroNeurons: 400000000, interactiveMicroNeurons: 500000000,
      backfillMicroNeurons: 100000000, dailyCalls: 100, translationReserveCalls: 10,
      perUserDailyCalls: 40, concurrency: 4, framingTokens: 32,
    };
    const admission: UserAiAdmission = {
      observeTurn: async () => "available", beginTurn: async () => "started",
      reserve: async () => true, startDispatch: async () => true,
      endTurn: async () => undefined, complete: async () => undefined,
    };
    const provider = new WorkersAiProvider({ run: async (model, payload) => {
      expect(model).toBe(USER_AI_GENERATION_MODEL);
      const messages = payload.messages as { role: string; content: string }[];
      const input = JSON.parse(messages[1].content) as GroundedInput;
      afterGenerate();
      return { response: JSON.stringify({ text: "A bounded grounded answer.", evidenceIds: input.evidence.map(e => e.id) }) };
    } }, policy, "synthetic-summary-fixture-key-at-least-32-bytes", admission, actor, async () => true);
    const generate = vi.spyOn(provider, "generate");
    env.context.set(consultantProviderContext, provider);
    return generate;
  }
  const questionPost: PublicRetrievalSource["posts"][number] = {
    id: "question", revisionId: "q-revision", sourceLocale: "en", kind: "question", excerpt: "Which clock source should I use?",
  };
  const replyPost: PublicRetrievalSource["posts"][number] = {
    id: "reply", revisionId: "r-revision", sourceLocale: "en", kind: "reply", excerpt: "Set the clock source to UTC.",
  };

  it.each(["question+reply", "reply-only", "selected-reply", "late-hidden", "best-answer"])(
    "summarizes bounded current visible post evidence (%s)", async mode => {
      const env = setup();
      const best = { ...replyPost, id: "best", kind: "best-answer" as const, excerpt: "Use the accepted clock setting." };
      const sources = [{ ...source("clock"), posts: mode === "reply-only" ? [replyPost]
        : mode === "best-answer" ? [replyPost, best, questionPost] : [questionPost, replyPost],
        ...(mode === "best-answer" ? { isSolved: true, bestAnswerPostId: best.id } : {}) }];
      withRetrieval(env, sources);
      const generate = summaryProvider(env, () => { if (mode === "late-hidden") sources.length = 0; });
      const result = await ask(env, "What are the key points?", { kind: "topic", topicId: "clock",
        ...(mode === "selected-reply" ? { postId: "reply" } : {}) });
      expect(generate).toHaveBeenCalledTimes(1);
      const evidence = generate.mock.calls[0][0].evidence;
      expect(evidence.length).toBeLessThanOrEqual(3);
      expect(evidence.map(e => e.text)).toContain(mode === "best-answer" ? best.excerpt : replyPost.excerpt);
      if (mode === "best-answer") expect(evidence.map(e => e.text)).not.toContain(replyPost.excerpt);
      if (mode === "selected-reply") expect(evidence.map(e => e.text)).not.toContain(questionPost.excerpt);
      if (mode === "late-hidden") expect(result.answer).toBeUndefined();
      else expect(result.answer?.sources).toContainEqual({ href: "/en/topics/clock#post-" + (mode === "best-answer" ? "best" : "reply"), label: "EPIPE" });
    });

  it.each([
    ["en", "Summarize this topic", "Summarize this topic in Russian", "ru"],
    ["ru", "Кратко объясни эту тему", "Кратко объясни эту тему на английском", "en"],
    ["he", "סכם את הנושא", "סכם את הנושא באנגלית", "en"],
  ])("separates response language from %s UI and citation language", async (locale, plain, explicit, responseLocale) => {
    for (const [text, expected] of [[plain, locale], [explicit, responseLocale]]) {
      const env = setup({ locale }); withRetrieval(env, [{ ...source("clock"), posts: [questionPost, replyPost] }]);
      const generate = summaryProvider(env);
      const result = await ask(env, text, { kind: "topic", topicId: "clock" });
      expect(generate).toHaveBeenCalledTimes(1);
      expect(generate.mock.calls[0][0].locale).toBe(expected);
      expect(result.answer?.sources[0].href).toBe(`/${locale}/topics/clock`);
    }
  });

  it.each(["Summarize this topic in Klingon", "Summarize this topic in English or Russian", "Summarize this topic in ka"])(
    "does not generate for an unsupported or ambiguous qualifier: %s", async text => {
      const env = setup(); withRetrieval(env, [{ ...source("clock"), posts: [replyPost] }]);
      const generate = summaryProvider(env);
      expect((await ask(env, text, { kind: "topic", topicId: "clock" })).answer).toBeUndefined();
      expect(generate).not.toHaveBeenCalled();
    });

  it.each(["German", "de", "Deutsch"])("uses an active registry language beyond EN/RU/HE (%s)", async language => {
    const registry = new InMemoryLocaleRegistry([{ tag: "de", nativeName: "Deutsch", direction: "ltr",
      translationStatus: "draft", publicationStatus: "active", fallbackChain: ["en"] }]);
    const env = setup({ registry }); withRetrieval(env, [{ ...source("clock"), posts: [replyPost] }]);
    const generate = summaryProvider(env);
    expect((await ask(env, "Summarize this topic in " + language, { kind: "topic", topicId: "clock" })).answer).toBeDefined();
    expect(generate.mock.calls[0][0].locale).toBe("de");
  });

  it.each(["degraded", "unavailable", "ambiguous"])("fails closed for %s response-language authority", async mode => {
    const env = setup(); withRetrieval(env, [{ ...source("clock"), posts: [replyPost] }]);
    const generate = summaryProvider(env);
    env.context.set(registryLoaderContext, async () => {
      if (mode === "unavailable") throw Error("fixture registry unavailable");
      const registry = new InMemoryLocaleRegistry(["de", "fr"].map(tag => ({ tag, nativeName: "Shared language name",
        direction: "ltr", translationStatus: "draft", publicationStatus: "active", fallbackChain: ["en"] })));
      return { registry, semanticIdentity: "fixture", health: mode === "degraded"
        ? { status: "degraded", reason: "unavailable" } : { status: "healthy" } };
    });
    expect((await ask(env, "Summarize this topic in " + (mode === "ambiguous" ? "Shared language name" : "English"),
      { kind: "topic", topicId: "clock" })).answer).toBeUndefined();
    expect(generate).not.toHaveBeenCalled();
  });

  it.each(["current", "hidden", "unavailable", "late-hidden", "multiple", "other-page", "native-watch"])(
    "carries only a unique topic hint through the actual in-tab follow-up (%s)", async mode => {
      const env = setup(); withRetrieval(env, [source("found"), ...(mode === "multiple" ? [source("other")] : [])]);
      const foundTopic = { ...topic(), id: "found" };
      env.readTopicPage.mockResolvedValue(foundTopic);
      const send = async (input: ConsultantRequest) => {
        const response = await action({ request: request(input), context: env.context });
        expect(response.status).toBe(200);
        return await response.json() as ConsultantResult;
      };
      const store = createConsultantStore(); store.observeIdentity(actor, "session");
      store.start(actor, mode === "native-watch" ? { kind: "topic", topicId: "found" }
        : mode === "other-page" ? { kind: "topic", topicId: "unrelated" } : { kind: "none" });
      store.setDraft(actor, mode === "native-watch" ? "Watch this topic" : "Find a topic about EPIPE");
      const first = store.prepare(actor)!;
      const initial = await send(first.request);
      expect(initial.cards.length).toBe(mode === "multiple" ? 2 : 1);
      expect(store.append(first, initial)).toBe(true);
      if (mode === "hidden") env.readTopicPage.mockResolvedValue(undefined);
      if (mode === "unavailable") env.readTopicPage.mockRejectedValue(new ForumStorageUnavailableError());
      if (mode === "late-hidden") env.readTopicPage.mockReset().mockResolvedValueOnce(foundTopic).mockResolvedValue(undefined);
      store.setDraft(actor, "Open it");
      const next = store.prepare(actor)!;
      expect(next.request.continuation?.selectedTopicId).toBe(mode === "multiple" ? undefined : "found");
      const result = await send(next.request);
      if (["current", "other-page", "native-watch"].includes(mode)) expect(result.cards[0].href).toBe("/en/topics/found");
      else expect(result.cards.some(card => card.href === "/en/topics/found")).toBe(false);
    });

  it.each([
    ["en", "Is there already a topic about EPIPE?"],
    ["ru", "Есть уже тема про EPIPE?"],
    ["he", "יש כבר נושא על EPIPE?"],
  ] as const)("recognizes natural %s discovery with current evidence", async (locale, question) => {
    const env = setup({ locale }); withRetrieval(env, [source("matched")]);
    const result = await ask(env, question);
    expect(result.cards[0]).toMatchObject({ href: "/" + locale + "/topics/matched", hasBestAnswer: false });
    expect(result.moreHref).toBe("/" + locale + "/search?q=EPIPE");
  });
  it.each([
    ["en", "Is there already a topic about this error?"],
    ["ru", "Есть уже тема про такую ошибку?"],
    ["he", "יש כבר נושא על שגיאה כזאת?"],
    ["ru", "Какой раздел подходит для моего вопроса?"],
  ] as const)("asks one bounded subject question for %s underspecification", async (locale, question) => {
    const env = setup({ locale }); const retrieval = withRetrieval(env, []);
    const result = await ask(env, question);
    expect(result.notice).toBe("clarify");
    expect(result.clarification).toBeDefined();
    expect(retrieval.search).not.toHaveBeenCalled();
    const next = await ask(env, "this error", { kind: "none" }, { clarifyIntent: result.clarification });
    expect(next.notice).not.toBe("clarify");
    expect(next.clarification).toBeUndefined();
  });
  it.each([true, false])("uses current ordinary structure for a no-hit with create=%s", async create => {
    const env = setup({ permissions: create ? ["forum.topic.create"] : [] }); withRetrieval(env, []);
    env.readHomepage.mockResolvedValue([{ id: "development", name: "Development", sectionCount: 1, topicCount: 0, messageCount: 0,
      sections: [{ id: "cloudflare", name: "Cloudflare Workers", topicCount: 0, messageCount: 0 }] }]);
    const result = await ask(env, "Find a topic about Cloudflare Workers");
    expect(result.notice).toBe(create ? "no-match" : "no-match-read");
    expect(result.cards[0]).toMatchObject({ href: "/en/sections/cloudflare", instructionKey: create ? "consultantPlacement" : "consultantOpenPage" });
  });
  it("resolves a clarification reply through the same discovery path", async () => {
    const env = setup(); withRetrieval(env, [source("answered")]);
    expect((await ask(env, "EPIPE", { kind: "none" }, { clarifyIntent: "discovery" })).cards[0].href).toBe("/en/topics/answered");
    expect((await ask(env, "Find a topic about EPIPE", { kind: "none" }, { clarifyIntent: "discovery" })).cards[0].href).toBe("/en/topics/answered");
    expect((await ask(env, "Where are my bookmarks?", { kind: "none" }, { clarifyIntent: "placement" })).cards[0].href).toBe("/en/bookmarks");
  });
  function placementCategory(count: number) {
    return { id: "only-category", name: "Database Workloads", sectionCount: count, topicCount: 0, messageCount: 0,
      sections: Array.from({ length: count }, (_, i) => ({ id: "child-" + i, name: "Child " + i, topicCount: 0, messageCount: 0 })) };
  }
  function contextualCategory(env: ReturnType<typeof setup>, count: number) {
    env.readCategory.mockResolvedValue(placementCategory(count) as unknown as Awaited<ReturnType<ForumReader["readCategory"]>>);
    env.readHomepage.mockResolvedValue([placementCategory(count)]);
  }
  it.each([0, 1, 2].flatMap(count => [true, false].map(create => ({ count, create }))))(
    "uses only usable category placement (sections=$count, create=$create)", async ({ count, create }) => {
      const env = setup({ permissions: create ? ["forum.topic.create"] : [] }); withRetrieval(env, []);
      contextualCategory(env, count);
      const result = await ask(env, "Find a topic about Database Workloads");
      expect(result.cards[0]).toMatchObject(count ? {
        labelKey: "categoryLabel", href: "/en/categories/only-category", instructionKey: "consultantCategoryBrowse",
      } : { labelKey: "helpSolutionsHeading", href: "/en/categories/help-solutions",
        instructionKey: create ? "consultantPlacement" : "helpSolutionsIntro" });
      expect(result.notice).toBe(!count && create ? "no-match" : "no-match-read");
    });
  it.each([true, false])("does not reuse an empty category for contextual placement (create=%s)", async create => {
    const env = setup({ permissions: create ? ["forum.topic.create"] : [] }); withRetrieval(env, []);
    contextualCategory(env, 0);
    const result = await ask(env, "Where should I post my question?", { kind: "category", categoryId: "only-category" });
    expect(result.cards[0].href).toBe("/en/categories/help-solutions");
    expect(result.notice).toBe("clarify");
    expect(result.clarification).toBe("placement");
    expect(result.cards[0].instructionKey).toBe("helpSolutionsIntro");
    const next = await ask(env, "this question", { kind: "category", categoryId: "only-category" }, { clarifyIntent: "placement" });
    expect(next.cards[0].href).toBe("/en/categories/help-solutions");
    expect(next.notice).not.toBe("clarify");
    if (!create) expect(next.cards[0].instructionKey).not.toBe("consultantPlacement");
  });
  it("does not let an empty category mask a usable section", async () => {
    const env = setup(); withRetrieval(env, []);
    env.readHomepage.mockResolvedValue([placementCategory(0), { id: "other", name: "Development", sectionCount: 1, topicCount: 0, messageCount: 0,
      sections: [{ id: "database", name: "Database", topicCount: 0, messageCount: 0 }] }]);
    const result = await ask(env, "Find a topic about Database Workloads");
    expect(result.cards[0].href).toBe("/en/sections/database");
  });
  it("bounds clarification when an unusable exact category leaves ambiguous usable destinations", async () => {
    const env = setup(); withRetrieval(env, []);
    env.readHomepage.mockResolvedValue([placementCategory(0),
      { ...placementCategory(1), id: "queries", name: "Database Queries", sections: [{ id: "query-child", name: "Child", topicCount: 0, messageCount: 0 }] },
      { ...placementCategory(1), id: "transactions", name: "Database Transactions", sections: [{ id: "tx-child", name: "Child", topicCount: 0, messageCount: 0 }] }]);
    const result = await ask(env, "Find a topic about Database Workloads");
    expect(result.notice).toBe("clarify");
    expect(result.clarification).toBe("discovery");
    expect(result.cards[0].href).toBe("/en/categories/help-solutions");
    const next = await ask(env, "Database Workloads", { kind: "none" }, { clarifyIntent: result.clarification });
    expect(next.notice).not.toBe("clarify");
    expect(next.cards[0].href).toBe("/en/categories/help-solutions");
  });
  it.each(["no-hit", "contextual"].flatMap(mode => [true, false].flatMap(create => [0, 1].map(remaining => ({ mode, create, remaining })))))(
    "rechecks category usability before output (mode=$mode, create=$create, remaining=$remaining)", async ({ mode, create, remaining }) => {
      const env = setup({ permissions: create ? ["forum.topic.create"] : [] }); withRetrieval(env, []);
      const initial = placementCategory(remaining ? 2 : 1), current = placementCategory(remaining);
      env.readHomepage.mockResolvedValueOnce([initial]).mockResolvedValue([current]);
      env.readCategory.mockResolvedValueOnce(initial as unknown as Awaited<ReturnType<ForumReader["readCategory"]>>)
        .mockResolvedValue(current as unknown as Awaited<ReturnType<ForumReader["readCategory"]>>);
      const result = await ask(env, mode === "no-hit" ? "Find a topic about Database Workloads" : "Where should I post my question?",
        mode === "no-hit" ? { kind: "none" } : { kind: "category", categoryId: "only-category" });
      expect(env.readHomepage).toHaveBeenCalledTimes(2);
      expect(result.cards.some(card => card.href === "/en/categories/only-category")).toBe(remaining > 0);
      if (!remaining) {
        if (mode === "no-hit") {
          expect(result.kind).toBe("navigation");
          expect(result.cards[0]).toMatchObject({ href: "/en/categories/help-solutions",
            instructionKey: create ? "consultantPlacement" : "helpSolutionsIntro" });
          expect(result.notice).toBe(create ? "no-match" : "no-match-read");
        } else {
          expect(result.kind).toBe("fallback");
          expect(result.cards).toHaveLength(1);
          expect(result.cards[0]).toMatchObject({ href: "/en", instructionKey: "consultantSections" });
          expect(result.notice).toBeUndefined();
        }
      }
    });
  it.each([
    ...["en", "ru", "he"].map(locale => ({ locale, mode: "allow" })),
    ...["deny", "restricted", "late-restriction", "revoked", "unavailable"].map(mode => ({ locale: "en", mode })),
  ])("rebuilds no-hit placement only from the final native view ($locale, $mode)", async ({ locale, mode }) => {
    const env = setup({ locale, permissions: mode === "deny" ? [] : ["forum.topic.create"],
      restrictions: mode === "restricted" ? ["topics.create"] : [] });
    withRetrieval(env, []);
    const retrieval = vi.spyOn(env.context.get(forumRetrievalContext)!, "hybridSearch");
    let final = false;
    env.readHomepage.mockImplementation(async () => {
      if (final) throw Error("placement escaped the final native snapshot");
      return [placementCategory(1)];
    });
    const currentHomepage = vi.fn(async () => {
      if (mode === "unavailable") throw new ForumStorageUnavailableError();
      return [placementCategory(0)];
    });
    const boundary = env.context.get(forumOutputBoundaryContext)!;
    env.context.set(forumOutputBoundaryContext, (admitted, read) => boundary(admitted, current => {
      final = true;
      return read({ ...current,
        authorization: mode === "revoked" ? snapshot([]) : current.authorization,
        restrictions: new Set(mode === "restricted" || mode === "late-restriction" ? ["topics.create" as const] : []),
        reader: { ...current.reader, readHomepage: currentHomepage },
      });
    }));
    const result = await ask(env, "Find a topic about Database Workloads");
    expect(env.readHomepage).toHaveBeenCalledTimes(1);
    expect(retrieval).toHaveBeenCalledTimes(1);
    expect(env.resolve).toHaveBeenCalledTimes(1);
    expect(env.freshAuthorization).toHaveBeenCalledTimes(1);
    expect(result.cards.some(card => card.href.includes("only-category"))).toBe(false);
    if (mode === "revoked" || mode === "unavailable") {
      expect(result.kind).toBe("fallback");
      expect(result.cards[0]).toMatchObject({ href: `/${locale}/search`, instructionKey: "searchIntro" });
      expect(result.notice).toBeUndefined();
      expect(currentHomepage).toHaveBeenCalledTimes(mode === "revoked" ? 0 : 1);
    } else {
      expect(currentHomepage).toHaveBeenCalledTimes(1);
      expect(result.kind).toBe("navigation");
      expect(result.cards[0]).toMatchObject({ href: `/${locale}/categories/help-solutions`,
        instructionKey: mode === "allow" ? "consultantPlacement" : "helpSolutionsIntro" });
      expect(result.notice).toBe(mode === "allow" ? "no-match" : "no-match-read");
    }
  });
  it.each(["How do I ask a question?", "New topic"].flatMap(question => [true, false].flatMap(create => ["contextual", "named"].map(mode => ({ question, create, mode })))))(
    "keeps native create navigation out of empty categories (question=$question, create=$create, mode=$mode)", async ({ question, create, mode }) => {
      const env = setup({ permissions: create ? ["forum.topic.create"] : [] }); withRetrieval(env, []);
      contextualCategory(env, 0);
      const result = await ask(env, question + (mode === "named" ? " Database Workloads" : ""),
        mode === "contextual" ? { kind: "category", categoryId: "only-category" } : { kind: "none" });
      expect(result.cards.some(card => card.href === "/en/categories/only-category")).toBe(false);
      expect(result.cards.some(card => card.href === "/en/categories/help-solutions")).toBe(true);
      if (!create) expect(result.cards.some(card => card.instructionKey === "consultantPlacement")).toBe(false);
    });
  it.each(["How do I ask a question?", "New topic"].flatMap(question => ["contextual", "named"].flatMap(mode => [0, 1].map(remaining => ({ question, mode, remaining })))))(
    "rechecks native create category usability (question=$question, mode=$mode, remaining=$remaining)", async ({ question, mode, remaining }) => {
      const env = setup(); withRetrieval(env, []);
      const initial = placementCategory(remaining ? 2 : 1), current = placementCategory(remaining);
      env.readHomepage.mockResolvedValueOnce([initial]).mockResolvedValue([current]);
      env.readCategory.mockResolvedValueOnce(initial as unknown as Awaited<ReturnType<ForumReader["readCategory"]>>)
        .mockResolvedValue(current as unknown as Awaited<ReturnType<ForumReader["readCategory"]>>);
      const result = await ask(env, question + (mode === "named" ? " Database Workloads" : ""),
        mode === "contextual" ? { kind: "category", categoryId: "only-category" } : { kind: "none" });
      expect(mode === "contextual" ? env.readCategory : env.readHomepage).toHaveBeenCalledTimes(2);
      expect(result.cards.some(card => card.href === "/en/categories/only-category")).toBe(remaining > 0);
    });
  it.each([true, false].flatMap(create => ["contextual", "named"].map(mode => ({ create, mode }))))(
    "preserves explicit empty-category browsing (create=$create, mode=$mode)", async ({ create, mode }) => {
      const env = setup({ permissions: create ? ["forum.topic.create"] : [] }); withRetrieval(env, []);
      contextualCategory(env, 0);
      const result = await ask(env, mode === "contextual" ? "Open this category" : "Open category Database Workloads",
        mode === "contextual" ? { kind: "category", categoryId: "only-category" } : { kind: "none" });
      expect(result.cards[0]).toMatchObject({ href: "/en/categories/only-category", instructionKey: "consultantCategoryBrowse" });
    });
  it.each(["no-hit", "contextual"])("retains AP-10 denial at an empty placement category (%s)", async mode => {
    const env = setup({ restrictions: ["topics.create"] }); withRetrieval(env, []);
    contextualCategory(env, 0);
    const result = await ask(env, mode === "no-hit" ? "Find a topic about Database Workloads" : "Where should I post my question?",
      mode === "no-hit" ? { kind: "none" } : { kind: "category", categoryId: "only-category" });
    expect(result.cards[0].href).toBe("/en/categories/help-solutions");
    expect(result.cards.some(card => card.instructionKey === "consultantPlacement")).toBe(false);
    expect(result.notice).not.toBe("no-match");
  });
  it("rechecks category-only placement in the final native view", async () => {
    const env = setup(); withRetrieval(env, []);
    const category = placementCategory(1);
    env.readHomepage.mockResolvedValueOnce([category]).mockResolvedValue([{ ...category, name: "Renamed elsewhere" }]);
    const result = await ask(env, "Find a topic about Database Workloads");
    expect(result.cards.some(card => card.href === "/en/categories/only-category")).toBe(false);
  });

  it.each(["private-draft", "hidden-only"])("rejects forged nonpublic selected tag %s before retrieval", async tag => {
    const env = setup(); const adapter = withRetrieval(env, [source("public")]);
    const result = await ask(env, "Suggest tags for EPIPE", { kind: "editor", destination: "help", tagIds: [tag] });
    expect(result.cards.some(card => card.labelKey === "retrievalSuggestedTag")).toBe(false);
    expect(adapter.helpSearch).not.toHaveBeenCalled();
    expect(adapter.search).not.toHaveBeenCalled();
  });

  it("closes tag advice when the public taxonomy is unavailable", async () => {
    const env = setup(); const adapter = withRetrieval(env, [source("public")]);
    env.readTags.mockRejectedValueOnce(new ForumStorageUnavailableError());
    const result = await ask(env, "Suggest tags for EPIPE", { kind: "editor", destination: "help", tagIds: ["node"] });
    expect(result.cards.some(card => card.labelKey === "retrievalSuggestedTag")).toBe(false);
    expect(adapter.helpSearch).not.toHaveBeenCalled();
  });

  it("revalidates selected public IDs in the final shared native view", async () => {
    const env = setup(); withRetrieval(env, [{ ...source("public"), sectionId: null }]);
    env.readTags.mockResolvedValueOnce([{ key: "previously-public", name: "Public", topicCount: 1 }])
      .mockResolvedValue([{ key: "node", name: "Node", topicCount: 1 }]);
    const result = await ask(env, "Suggest tags for EPIPE", { kind: "editor", destination: "help", tagIds: ["previously-public"] });
    expect(env.readTags).toHaveBeenCalledTimes(2);
    expect(result.cards.some(card => card.labelKey === "retrievalSuggestedTag")).toBe(false);
  });

  it("returns at most three current cards, a full search link and no internal identity or unrelated source", async () => {
    const env = setup();
    const adapter = withRetrieval(env, ["one", "two", "three", "four"].map(id => source(id)));
    const result = await ask(env, "Find a topic about EPIPE");
    expect(result.cards).toHaveLength(3);
    expect(result.cards[0]).toEqual({ feature: "search", labelKey: "retrievalRelatedTopic", instructionKey: "helpSolutionsSimilarMatchTitle",
      href: "/en/topics/one", resourceLabel: "EPIPE", evidence: "EPIPE", isSolved: false, hasBestAnswer: false });
    expect(result.moreHref).toBe("/en/search?q=EPIPE");
    expect(JSON.stringify(result)).not.toContain("private-index-revision");
    expect(JSON.stringify(result)).not.toContain("Ordinary public author");
    expect(adapter.search).toHaveBeenCalledWith("EPIPE", 50);
    expect(env.assertActive).toHaveBeenCalledTimes(2);
    expect(env.freshSession).toHaveBeenCalledTimes(1);
    expect((await ask(env, "Where are my bookmarks?")).cards[0]?.href).toBe("/en/bookmarks");
    expect(adapter.search).toHaveBeenCalledTimes(1);
    expect((await ask(env, "Find more", { kind: "search", term: "EPIPE" })).moreHref).toBe("/en/search?q=EPIPE");
    expect(adapter.search).toHaveBeenLastCalledWith("EPIPE", 50);
  });

  it.each([
    ["discovery", false], ["discovery", true], ["editor", false], ["editor", true],
  ] as const)("revalidates %s evidence after the U5 request-side admission close (mutated=%s)", async (surface, mutated) => {
    const env = setup();
    const sources = [{ ...source("selected-public-topic"), sectionId: null }];
    const adapter = withRetrieval(env, sources);
    const policy: UserAiPolicy = {
      account: "late-evidence-fixture", freePlanVerified: true, accountWideCutoffVerified: true,
      statelessDataPolicyVerified: true, tokenBoundVerified: true, dailyMicroNeurons: 1000000000,
      translationReserveMicroNeurons: 400000000, interactiveMicroNeurons: 500000000,
      backfillMicroNeurons: 100000000, dailyCalls: 100, translationReserveCalls: 10,
      perUserDailyCalls: 40, concurrency: 4, framingTokens: 32,
    };
    const admission: UserAiAdmission = {
      observeTurn: async () => "available", beginTurn: async () => "started",
      reserve: async () => true, startDispatch: async () => true, endTurn: async () => undefined, complete: async () => undefined,
    };
    const provider = new WorkersAiProvider({ run: async () => ({}) }, policy,
      "synthetic-late-evidence-key-at-least-32-bytes", admission, actor, async () => true);
    env.context.set(consultantProviderContext, provider);
    const close = provider.endTurn.bind(provider);
    const end = vi.spyOn(provider, "endTurn").mockImplementationOnce(async () => {
      // The initial ranking used current evidence. Simulate hiding it
      // specifically between the result construction and the late gate.
      expect(adapter.readSnapshot).toHaveBeenCalled();
      if (mutated) sources.length = 0;
      return close();
    });
    const result = surface === "discovery"
      ? await ask(env, "Find a topic about EPIPE")
      : await ask(env, "Suggest tags for EPIPE", { kind: "editor", destination: "help", tagIds: [] });
    expect(end).toHaveBeenCalled();
    if (mutated) {
      expect(result.kind).toBe("fallback");
      expect(result.cards.every(card => !card.evidence && !card.labelKey.startsWith("retrievalSuggested"))).toBe(true);
      expect(JSON.stringify(result)).not.toContain("selected-public-topic");
      expect(result.moreHref).toBeUndefined();
    } else {
      expect(result.kind).toBe("navigation");
      expect(result.cards[0]).toMatchObject(surface === "discovery"
        ? { labelKey: "retrievalRelatedTopic", href: "/en/topics/selected-public-topic", evidence: "EPIPE" }
        : { labelKey: "retrievalSuggestedTag", href: "/en/tags/node" });
    }
    expect(adapter.readSnapshot).toHaveBeenCalledTimes(2);
  });

  it("does not pad missing current matches or bypass account admission", async () => {
    const env = setup();
    const adapter = withRetrieval(env, [source("unrelated", "Other")]);
    const result = await ask(env, "Find a topic about EPIPE");
    expect(result.notice).toBe("no-match");
    expect(result.cards.every(card => card.evidence === undefined)).toBe(true);
    expect(result.moreHref).toBe("/en/search?q=EPIPE");
    env.assertActive.mockRejectedValueOnce(new AccountInactiveError());
    const response = await action({ request: request({ ...base, question: "Find a topic about EPIPE" }), context: env.context });
    expect(response.status).toBe(401);
    expect(adapter.search).toHaveBeenCalledTimes(1);
  });

  it("keeps only the public catalog if the late discovery disclosure becomes unavailable", async () => {
    const env = setup();
    const adapter = withRetrieval(env, [source("public-topic")]);
    env.freshAuthorization.mockRejectedValueOnce(new AuthorizationUnavailableError());
    const result = await ask(env, "Find a topic about EPIPE");
    expect(adapter.search).toHaveBeenCalledWith("EPIPE", 50);
    expect(env.freshAuthorization).toHaveBeenCalledExactlyOnceWith(actor);
    expect(env.freshSession).toHaveBeenCalledTimes(1);
    expect(result).toMatchObject({ kind: "fallback", cards: [
      { feature: "search", href: "/en/search" }, { feature: "help", href: "/en/categories/help-solutions" },
    ] });
    expect(result.moreHref).toBeUndefined();
    expect(JSON.stringify(result)).not.toContain("public-topic");
  });

  it("keeps tag advice local when the selected-tag context is incomplete", async () => {
    const env = setup(); const adapter = withRetrieval(env, [{ ...source("tagged"), tags: ["node"] }]);
    const result = await ask(env, "Suggest tags for EPIPE", { kind: "editor", destination: "help", tagIds: undefined });
    expect(result.kind).toBe("fallback");
    expect(result.cards.some(card => card.labelKey === "retrievalSuggestedTag")).toBe(false);
    expect(adapter.search).not.toHaveBeenCalled(); expect(adapter.helpSearch).not.toHaveBeenCalled();
  });
  it("uses the Help scope and provides the ordinary full Search link for the same query", async () => {
    const env = setup();
    const adapter = withRetrieval(env, [source("ordinary")]);
    const result = await ask(env, "Find a topic about EPIPE", { kind: "category", categoryId: HELP_SOLUTIONS_CATEGORY_ID });
    expect(result.moreHref).toBe("/en/search?q=EPIPE");
    expect(adapter.helpSearch).toHaveBeenCalledWith({ title: "EPIPE", body: "", tags: [] }, 5);
    expect(adapter.search).not.toHaveBeenCalled();
  });

  it.each([
    ["legacy:section", "/en/sections/legacy:section"],
    ["раздел", "/en/sections/%D1%80%D0%B0%D0%B7%D0%B4%D0%B5%D0%BB"],
  ])("builds Editor title and placement links for canonical section ID %s", async (id, href) => {
    const env = setup();
    withRetrieval(env, [{ ...source("topic"), sectionId: id }]);
    env.readSection.mockResolvedValue({ id, name: "Node.js", category: { id: "category", name: "Category" } } as Awaited<ReturnType<ForumReader["readSection"]>>);
    const title = await ask(env, "Suggest a title for EPIPE", { kind: "editor", destination: "section", sectionId: id });
    expect(title.cards[0]).toMatchObject({ labelKey: "retrievalSuggestedTitle", href });
    const placement = await ask(env, "Which section for EPIPE", { kind: "editor", destination: "section", sectionId: id });
    expect(placement.cards[0]).toMatchObject({ labelKey: "retrievalSuggestedSection", href });
  });

  it("suggests only the explicitly submitted title and public unselected tags in admitted editor context", async () => {
    const env = setup();
    const adapter = withRetrieval(env, [{ ...source("help"), sectionId: null }]);
    const title = await ask(env, "Suggest a title for EPIPE in Node.js", { kind: "editor", destination: "help", tagIds: [] });
    expect(title.cards[0]).toMatchObject({ labelKey: "retrievalSuggestedTitle", resourceLabel: "EPIPE in Node.js",
      href: "/en/categories/help-solutions" });
    expect(adapter.search).not.toHaveBeenCalled();
    expect(adapter.helpSearch).not.toHaveBeenCalled();
    const tags = await ask(env, "Suggest tags for EPIPE", { kind: "editor", destination: "help", tagIds: [] });
    expect(tags.cards).toEqual([{ feature: "tags", labelKey: "retrievalSuggestedTag", instructionKey: "consultantTags",
      href: "/en/tags/node", resourceLabel: "node" }]);
    const selected = await ask(env, "Suggest tags for EPIPE", { kind: "editor", destination: "help", tagIds: ["node"] });
    expect(selected.cards.every(card => card.labelKey !== "retrievalSuggestedTag")).toBe(true);
    const placement = await ask(env, "Which section for EPIPE", { kind: "editor", destination: "help", tagIds: [] });
    expect(placement.cards[0]).toMatchObject({ feature: "help", href: "/en/categories/help-solutions" });
    const denied = setup({ restrictions: ["topics.create"] });
    const deniedAdapter = withRetrieval(denied, []);
    expect((await ask(denied, "Suggest a title for EPIPE", { kind: "editor", destination: "help", tagIds: [] })).kind).toBe("fallback");
    expect(deniedAdapter.search).not.toHaveBeenCalled();
    expect(deniedAdapter.helpSearch).not.toHaveBeenCalled();
    const revoked = setup();
    withRetrieval(revoked, [{ ...source("help"), sectionId: null }]);
    revoked.freshAuthorization.mockResolvedValue(snapshot([]));
    const current = await ask(revoked, "Suggest tags for EPIPE", { kind: "editor", destination: "help", tagIds: [] });
    expect(current.kind).toBe("fallback");
    expect(current.cards.every(card => !card.labelKey.startsWith("retrievalSuggested"))).toBe(true);
    expect(revoked.resolve).toHaveBeenCalledTimes(1);
    expect(revoked.freshAuthorization).toHaveBeenCalledExactlyOnceWith(actor);
  });
});


describe("bounded native public tag projection", () => {
  it.each([0, 256, 257])("keeps a complete %i-key directory or unknown on overflow", async count => {
    const readTags = vi.fn<ForumReader["readTags"]>(async () => Array.from({ length: count }, (_, i) => ({ key: "tag-" + i, name: "Tag", topicCount: 1 })));
    const result = await readConsultantPublicTagKeys({ readTags });
    expect(readTags).toHaveBeenCalledWith(257);
    if (count <= 256) expect(result).toHaveLength(count);
    else expect(result).toBeUndefined();
  });
  it("keeps optional storage outages unknown without hiding programmer errors", async () => {
    expect(await readConsultantPublicTagKeys({ readTags: async () => { throw new ForumStorageUnavailableError(); } })).toBeUndefined();
    const failure = new Error("programmer error");
    await expect(readConsultantPublicTagKeys({ readTags: async () => { throw failure; } })).rejects.toBe(failure);
  });
});
