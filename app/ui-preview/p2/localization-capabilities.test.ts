import { describe, expect, it } from "vitest";
import { loader as localeBoundary, middleware as localeMiddleware } from "../../routes/locale-boundary";
import { loader as topicLoader, action as topicAction } from "../../routes/topic";
import { loader as adminTopicLoader } from "../../routes/admin-topic";
import { action as authAction } from "../../routes/auth-api";
import { contentGenerationAdmissionContext, contentGenerationActionContext,
  registryLoaderContext, uiTranslationStoreContext } from "../../localization/request-context";
import { MAX_AUTOMATIC_POST_TRANSLATION_SEMANTIC_CHARACTERS } from "../../localization/content-generation-policy";
import { AccountMissingError } from "../../../db/account-state-errors";
import { createP2RawBaseline, type PreviewActor, type PreviewRawBaseline } from "./raw-baseline";
import { createP2AuthSessionFlow } from "./session-context";
import type { P2LocalizationScenario } from "./localization-state";

const origin = "https://vico.test";
const topicId = "preview-review-topic", postId = "preview-review-post";
const seed = () => createP2RawBaseline(new Date("2026-11-24T10:00:00Z"));
const generateTitle = { intent: "generateTopicTitleTranslation" };
const generatePost = { intent: "generatePostBodyTranslation", postId };
const explicitPost = { intent: "generateExplicitPostBodyTranslation", postId };
function setup(actor: PreviewActor = "member", base = seed(), scenario: P2LocalizationScenario = "baseline") {
  const flow = createP2AuthSessionFlow(base, actor, "existing", undefined, scenario);
  async function args(locale: string, fields?: Record<string, string>, from = origin) {
    const request = new Request(origin + "/" + locale + "/topics/" + topicId, fields ? {
      method: "POST", headers: { Origin: from }, body: new URLSearchParams(fields),
    } : undefined);
    const { context } = await flow.createRequestContext(request);
    return { request, params: { locale, topicId }, context };
  }
  async function guarded(locale: string, fields?: Record<string, string>, from = origin) {
    const input = await args(locale, fields, from);
    await localeMiddleware[0]!(input, async () => new Response(null, { status: 204 }));
    return input;
  }
  return {
    base, flow, args, guarded,
    async locale(locale: string) { return localeBoundary(await args(locale)); },
    async topic(locale: string) { return (await topicLoader(await guarded(locale))).data; },
    async admin(locale: string) { return (await adminTopicLoader(await guarded(locale))).data; },
    async action(locale: string, fields: Record<string, string>, from = origin) {
      return topicAction(await guarded(locale, fields, from));
    },
  };
}

describe("P2 B13 localization through original route handlers", () => {
  it("uses a generic registry, canonical locale guard and real compiled UI resources", async () => {
    const base = seed(), ru = base.domains.uiTranslations[0]!;
    // No local French pack is required. A persisted fixture for a newly
    // registered locale exercises the real source and bundle compiler.
    const extended: PreviewRawBaseline = { ...base, domains: { ...base.domains,
      locales: [...base.domains.locales, { tag: "fr", nativeName: "Français", translationStatus: "partial",
        publicationStatus: "active", direction: "ltr", fallbackChain: ["en"] }],
      uiTranslations: [...base.domains.uiTranslations, { ...ru, locale: "fr", translatedContent: "Source indisponible" }],
    } };
    const f = setup("guest", extended);
    const { context } = await f.args("fr");
    const registry = await context.get(registryLoaderContext)();
    expect(registry.health.status).toBe("healthy");
    expect(registry.registry.find("fr")?.locale.direction).toBe("ltr");
    const store = context.get(uiTranslationStoreContext);
    expect(await store.readApproved("fr", ["common"])).toEqual([expect.objectContaining({
      locale: "fr", key: ru.key, sourceFingerprint: ru.sourceFingerprint, translatedPayload: "Source indisponible",
    })]);
    const compiled = await store.read("fr", "common");
    expect(compiled?.resources[ru.key]).toBe("Source indisponible");
    const fr = await f.locale("fr");
    expect(fr.locale.translationLocale).toBe("fr");
    expect(fr.resourcesByLocale.fr?.common?.[ru.key]).toBe("Source indisponible");
    expect(fr.bundleVersions.fr?.common).toBe(compiled?.bundleVersion);
    expect(fr.fallbackLocales).toEqual(["en"]);
    const he = await f.locale("he");
    expect(he.locale.direction).toBe("rtl");
    expect(he.activeLocales.map(row => row.tag)).toContain("fr");
    await expect(f.locale("iw")).rejects.toMatchObject({ status: 308 });
    await expect(f.locale("xx")).rejects.toMatchObject({ status: 307 });
    await expect(f.action("iw", generateTitle)).rejects.toMatchObject({ status: 404 });
    const degraded = setup("guest", extended, "ui-storage-unavailable");
    const fallback = await degraded.locale("fr");
    expect(fallback.resourcesByLocale.fr?.common?.[ru.key]).toBeUndefined();
    expect(fallback.resourcesByLocale.en?.common?.[ru.key]).toBe("Source unavailable");
    const noRegistry = setup("guest", extended, "registry-unavailable");
    await expect(noRegistry.locale("fr")).rejects.toMatchObject({ status: 307 });
    await expect(noRegistry.action("fr", generateTitle)).rejects.toMatchObject({ status: 404 });
    expect((await noRegistry.locale("en")).activeLocales.map(row => row.tag)).toEqual(["en"]);
  });

  it("preserves current revision, provenance and original fallback across public/admin topic reads", async () => {
    const f = setup("member");
    const before = JSON.stringify(f.base);
    const ru = await f.topic("ru");
    expect(ru.titlePresentation).toMatchObject({ selected: "translation", content: "Обратная связь по проекту",
      originalContent: "Feedback on a small project", contentLocale: "ru", revisionId: "review-title-revision",
      provenance: { origin: "persistent_manual" } });
    expect(ru.postPresentations.find(row => row.contentId === postId)).toMatchObject({
      selected: "original", fallbackReason: "missing", originalContent: "Looking for feedback.", originalLocale: "en",
    });
    const admin = await setup("admin", f.base).admin("ru");
    expect(admin.titlePresentation).toEqual(ru.titlePresentation);
    expect(admin.postPresentations).toEqual(ru.postPresentations);
    expect((await f.topic("en")).titlePresentation).toMatchObject({ selected: "original", fallbackReason: "same-locale" });
    expect((await setup("guest", f.base, "content-storage-unavailable").topic("ru")).titlePresentation)
      .toMatchObject({ selected: "original", fallbackReason: "storage-unavailable" });
    expect(await f.action("ru", { intent: "editTopicTitle", title: "Updated feedback", expectedRevisionId: "review-title-revision",
      editorActorId: f.base.actorIds.member })).toMatchObject({ data: { operation: "topicTitleEdit", ok: true } });
    const updated = await f.topic("ru");
    expect(updated.titlePresentation).toMatchObject({ selected: "original", content: "Updated feedback", fallbackReason: "missing" });
    expect(updated.titlePresentation.revisionId).not.toBe("review-title-revision");
    expect(await f.action("ru", generateTitle)).toMatchObject({ data: { outcome: "no-op", reason: "source-unresolved" } });
    expect(JSON.stringify(f.base)).toBe(before);
    expect((await setup("member", f.base).topic("ru")).titlePresentation).toEqual(ru.titlePresentation);
  });

  it("queues representative title/post outcomes and projects them only in the current controller and locale", async () => {
    const f = setup(), before = JSON.stringify(f.base);
    const he = await f.topic("he");
    expect(he.generationUnits.find(row => row.contentId === postId)).toMatchObject({ state: "pending" });
    expect(he.generationUnits.find(row => row.contentId === topicId)).toMatchObject({ state: "idle" });
    expect(await f.action("ru", generateTitle)).toMatchObject({ data: { outcome: "no-op", reason: "translation-current" }, init: { status: 200 } });
    expect(await f.action("en", generateTitle)).toMatchObject({ data: { outcome: "no-op", reason: "same-locale" }, init: { status: 200 } });
    expect(await f.action("he", generateTitle)).toMatchObject({ data: { operation: "contentGeneration", outcome: "queued" }, init: { status: 202 } });
    expect(await f.action("ru", generatePost)).toMatchObject({ data: { outcome: "queued" }, init: { status: 202 } });
    expect((await f.topic("he")).generationUnits.find(row => row.contentId === topicId)).toMatchObject({ state: "pending", automatic: false });
    expect((await f.topic("ru")).generationUnits.find(row => row.contentId === postId)).toMatchObject({ state: "pending", automatic: false });
    expect((await f.topic("en")).generationUnits.find(row => row.contentId === postId)).toMatchObject({ state: "idle", automatic: false });
    expect((await setup("member", f.base).topic("he")).generationUnits.find(row => row.contentId === topicId)).toMatchObject({ state: "idle" });
    expect(JSON.stringify(f.base)).toBe(before);
  });

  it("retains explicit-required and explicit generation outcomes for long source posts", async () => {
    const base = seed(), body = "word ".repeat(Math.ceil(MAX_AUTOMATIC_POST_TRANSLATION_SEMANTIC_CHARACTERS / 5) + 2);
    const long: PreviewRawBaseline = { ...base,
      posts: base.posts.map(row => row.id === postId ? { ...row, body } : row),
      domains: { ...base.domains, revisions: base.domains.revisions.map(row =>
        row.id === "preview-review-body-revision" ? { ...row, originalContent: body } : row) },
    };
    const f = setup("member", long);
    expect((await f.topic("ru")).generationUnits.find(row => row.contentId === postId)).toMatchObject({ state: "idle", explicitRequired: true, automatic: false });
    expect(await f.action("ru", generatePost)).toMatchObject({ data: { outcome: "explicit-required" }, init: { status: 200 } });
    expect(await f.action("ru", explicitPost)).toMatchObject({ data: { outcome: "queued" }, init: { status: 202 } });
    expect((await f.topic("ru")).generationUnits.find(row => row.contentId === postId)).toMatchObject({ state: "pending" });
  });

  it("keeps permission, session, restriction and infrastructure error boundaries in the real action", async () => {
    const base = seed();
    for (const actor of ["guest", "inactive"] as const) {
      const f = setup(actor, base);
      expect(await f.action("ru", generatePost)).toMatchObject({ data: { error: "unauthenticated" }, init: { status: 401 } });
      expect((await f.topic("ru")).generationUnits).toEqual([]);
    }
    const denied = setup("member", { ...base, overrides: [...base.overrides,
      { userId: base.actorIds.member, permission: "forum.translation.generate", effect: "deny" }] });
    expect(await denied.action("ru", generatePost)).toMatchObject({ data: { error: "forbidden" }, init: { status: 403 } });
    expect((await denied.topic("ru")).generationUnits).toEqual([]);
    const restricted = setup("member", { ...base, domains: { ...base.domains,
      measures: [...base.domains.measures, { ...base.domains.measures[0]!,
        id: "5c349e2e-796c-4481-8519-7a9052618e3e", targetUserId: base.actorIds.member, restrictions: ["translations.generate"] }],
    } });
    expect(await restricted.action("ru", generatePost)).toMatchObject({ data: { outcome: "forbidden" }, init: { status: 403 } });
    expect((await restricted.topic("ru")).generationUnits).toEqual([]);
    const f = setup("member", base);
    expect(await f.action("ru", generatePost, "https://foreign.test")).toMatchObject({ data: { error: "origin" }, init: { status: 403 } });
    expect(await f.action("ru", { ...generatePost, postId: "wrong-post" })).toMatchObject({ data: { outcome: "not-found" }, init: { status: 404 } });
    for (const scenario of ["generation-disabled", "generation-unavailable", "admission-unavailable"] as const) {
      expect(await setup("member", base, scenario).action("ru", generatePost)).toMatchObject({ data: { outcome: "unavailable" }, init: { status: 503 } });
    }
    const missing = await f.guarded("ru", generatePost);
    missing.context.set(contentGenerationAdmissionContext, null);
    expect(await topicAction(missing)).toMatchObject({ data: { outcome: "unavailable" }, init: { status: 503 } });
    expect(await setup("member", base, "generation-budget-denied").action("ru", generatePost))
      .toMatchObject({ data: { outcome: "no-op", reason: "request-budget-denied", retryAfterSeconds: 60 }, init: { status: 429, headers: { "Retry-After": "60" } } });
    expect((await setup("member", base, "generation-status-unavailable").topic("ru")).generationUnits)
      .toEqual(expect.arrayContaining([expect.objectContaining({ contentId: postId, state: "unavailable" })]));
    const old = await f.guarded("ru");
    const admission = old.context.get(contentGenerationAdmissionContext)!;
    const runtime = old.context.get(contentGenerationActionContext);
    if (!runtime.enabled) throw new Error("preview generation is disabled");
    const request = new Request(origin + "/api/auth/sign-out", { method: "POST", headers: { Origin: origin } });
    expect((await authAction({ request, context: (await f.flow.createRequestContext(request)).context })).status).toBe(200);
    await expect(admission.assertAllowed(base.actorIds.member)).rejects.toBeInstanceOf(AccountMissingError);
    await expect(runtime.capability.generateTopicTitle({
      actorId: base.actorIds.member, targetLocale: "he",
      revision: { contentType: "topic-title", contentId: topicId, revisionId: "review-title-revision",
        originalContent: "Feedback on a small project", sourceLocale: "en" },
    })).rejects.toBeInstanceOf(AccountMissingError);
    expect((await f.topic("ru")).generationUnits).toEqual([]);
  });
});
