import { ConcurrentRevisionError, ForumStateConflictError, ForumPublicationReplayConflictError, type ForumVisibleThreadPost } from "../../db/forum-repository";
import { data, redirect, type RouterContextProvider } from "react-router";
import {
  forumMutationGuard,
  editorIdentityGuard,
  mutationFailure,
  requireForumPermission,
  requiredFormText,
  runForumMutation,
  runSourceLocaleCorrection,
  solutionScope,
  sourceLocaleCorrectionFailure,
  sourceLocaleCorrectionScope,
  type HelpQuestionDraft,
  type PostEditConflictData,
  type HelpSimilarQuestionsActionData,
  type TopicWatchActionResult,
  type TopicBookmarkActionResult,
  type TopicMuteActionResult,
  type ForumMutationError,
} from "./mutations.server";
import { forumTopicPath } from "./paths";
import { visibilityActionFailure, visibilityTopicAction } from "./visibility-actions.server";
import { topicMoveAction, topicMoveFailure } from "./topic-move.server";
import { isForumAttachmentUuid } from "../../db/forum-attachments";
import { authSessionForRequest } from "../auth/request-context";
import { forumReaderForRequest, forumRetrievalForRequest, forumRetrievalAdmissionContext, forumRetrievalSessionFreshnessContext, forumOutputBoundaryContext } from "./request-context";
import { matchingPublicRetrievalSources } from "../../db/forum-retrieval-source";
import { consultantProviderContext } from "../consultant/provider-context.server";
import { consultantSessionBinding } from "../consultant/identity.server";
import { publicRetrievalCards } from "./retrieval-presentation";
import { HELP_SIMILAR_LIMIT, SEARCH_RELATED_LIMIT, HELP_RETRIEVAL_REQUEST_FIELD, HELP_RETRIEVAL_BINDING_FIELD, isHelpRetrievalRequestId } from "./retrieval-contract";
import { measureRestrictionsForPresentation } from "../measures/presentation.server";
import { ForumStorageUnavailableError } from "../../db/hyperdrive-forum";
import { DELETED_USER_NAME } from "../../db/public-identity";
import { UserMeasureRestrictedError } from "../../db/user-measure-policy";
import { AccountInactiveError, AccountMissingError, AccountStateUnavailableError } from "../../db/account-state";
import {
  ContentGenerationPlanningUnavailableError,
  type ContentGenerationActionResult,
} from "../localization/content-generation-action.server";
import {
  contentGenerationActionForRequest,
  contentGenerationAdmissionForRequest,
  localeContext,
} from "../localization/request-context";
import type { ContentGenerationActionResponse } from "../localization/content-generation-response";
import {
  HELP_SOLUTIONS_CATEGORY_ID,
  HELP_SOLUTIONS_SERVICE_SECTION_ID,
} from "../../db/forum-identifiers";

type PublicationOperation = { draftId: string };

function validatedDraftPublicationFence(form: FormData): PublicationOperation | null | undefined {
  const operationId = form.get("editorOperationId");
  if (operationId === null) return null;
  return typeof operationId === "string" && /^[0-9a-f-]{36}$/iu.test(operationId) ? {draftId: operationId} : undefined;
}

// Omission retains legacy text-only calls; an explicit [] is a verified empty selection.
function selectedAttachmentIds(form: FormData, field = "editorAttachmentIds"): string[] | null | undefined {
  const raw = form.get(field);
  if (raw === null) return undefined;
  if (typeof raw !== "string") return null;
  try {
    const ids: unknown = JSON.parse(raw);
    if (!Array.isArray(ids) || !ids.every((id) => typeof id === "string" && isForumAttachmentUuid(id))) return null;
    if (new Set(ids.map((id: string) => id.toLowerCase())).size !== ids.length) return null;
    return ids;
  } catch { return null; }
}

export async function helpSolutionsCategoryAction({ request, params, context }: {
  request: Request;
  params: { locale?: string; categoryId?: string };
  context: RouterContextProvider;
}) {
  const categoryId = typeof params.categoryId === "string" && params.categoryId.trim()
    ? params.categoryId
    : undefined;
  const locale = typeof params.locale === "string" && params.locale.trim() ? params.locale : undefined;
  if (!categoryId || !locale) return mutationFailure("invalid", 400);
  if (categoryId !== HELP_SOLUTIONS_CATEGORY_ID) return mutationFailure("notFound", 404);
  const denied = forumMutationGuard(request, context);
  if (denied) return denied;
  const forbidden = await requireForumPermission(context, "forum.topic.create");
  if (forbidden) return forbidden;
  let formData: FormData;
  try { formData = await request.formData(); } catch { return mutationFailure("invalid", 400); }
  const changedIdentity = editorIdentityGuard(formData, context);
  if (changedIdentity) return changedIdentity;
  const intent = requiredFormText(formData, "intent");
  const draft = helpQuestionDraft(formData);

  if (intent === "checkSimilarHelpQuestions") {
    const normalizedTitle = draft.title.normalize("NFKC").trim().replace(/\s+/gu, " ");
    if (!normalizedTitle || normalizedTitle.length > 200) {
      return helpSimilarQuestionsResult("invalid", draft, [], 400);
    }
    try {
      const retrieval = forumRetrievalForRequest(context);
      const searchRequest = {
        scope: "help" as const,
        query: {
          title: normalizedTitle,
          body: draft.body,
          tags: draft.tags.split(",").map((tag) => tag.trim()).filter(Boolean),
        },
        limit: HELP_SIMILAR_LIMIT,
      };
      const session = authSessionForRequest(context);
      const assertActive = context.get(forumRetrievalAdmissionContext);
      const freshSession = context.get(forumRetrievalSessionFreshnessContext);
      const requestId = formData.get(HELP_RETRIEVAL_REQUEST_FIELD);
      const expectedBinding = formData.get(HELP_RETRIEVAL_BINDING_FIELD);
      const binding = retrieval.semanticEnabled && session && assertActive && isHelpRetrievalRequestId(requestId)
        ? await consultantSessionBinding(session) : null;
      // Old/no-JS forms retain the native Help contract. A correlated hybrid
      // request must match the actual admitted session, not merely the actor.
      if (!retrieval.semanticEnabled || !session || !assertActive || !binding || !isHelpRetrievalRequestId(requestId)) {
        const { items: results } = await retrieval.lexicalSearch(searchRequest);
        return helpSimilarQuestionsResult(results.length > 0 ? "results" : "empty", draft, results, 200);
      }
      if (!freshSession) return mutationFailure("unavailable", 503);
      if (expectedBinding !== binding) return mutationFailure("conflict", 409);
      const expiresAt = session.session.expiresAt;
      if (!(expiresAt instanceof Date) || !Number.isFinite(expiresAt.getTime()) || expiresAt.getTime() <= Date.now() || request.signal.aborted) return mutationFailure("unauthenticated", 401);
      await assertActive(session.user.id);
      if ((await measureRestrictionsForPresentation(context, session.user.id)).has("topics.create"))
        return mutationFailure("forbidden", 403);
      context.get(consultantProviderContext)?.requireTopicCreation();
      const hybrid = await retrieval.hybridSearch(searchRequest, HELP_SIMILAR_LIMIT + SEARCH_RELATED_LIMIT, request.signal);
      if (hybrid.lexical.scope !== "help") throw new Error("unexpected retrieval scope");
      // Native body/tag lexical checking remains under its original guard;
      // only the explicit bounded title crosses the fixture query boundary.
      await assertActive(session.user.id);
      if (request.signal.aborted || expiresAt.getTime() <= Date.now()) return mutationFailure("unauthenticated", 401);
      const forbiddenNow = await requireForumPermission(context, "forum.topic.create", true);
      if (forbiddenNow) return forbiddenNow;
      if ((await measureRestrictionsForPresentation(context, session.user.id)).has("topics.create"))
        return mutationFailure("forbidden", 403);
      if (!await freshSession(session) || request.signal.aborted || expiresAt.getTime() <= Date.now()) return mutationFailure("unauthenticated", 401);
      const boundary = context.get(forumOutputBoundaryContext);
      if (!boundary) return mutationFailure("unavailable", 503);
      const output = await boundary(session, async snapshot => {
        if (!snapshot.authorization.effectivePermissions.includes("forum.topic.create") || snapshot.restrictions.has("topics.create"))
          return mutationFailure("forbidden", 403);
        // Refresh provider-delayed native results as well as semantic evidence
        // in the same final session/authority/source snapshot. No inference.
        const results = await snapshot.reader.searchHelpSolutionsSimilar(searchRequest.query, HELP_SIMILAR_LIMIT);
        const lexicalIds = new Set(results.map(item => item.id));
        const candidates = publicRetrievalCards(locale, hybrid.ranked.filter(item => !lexicalIds.has(item.source.id)),
          Math.max(0, HELP_SIMILAR_LIMIT - results.length));
        const selected = new Set(candidates.map(card => card.id));
        const expected = hybrid.ranked.filter(item => selected.has(item.source.id)).map(item => item.source);
        const valid = matchingPublicRetrievalSources(expected, await snapshot.publicSources([...selected], "help"));
        const related = candidates.filter(card => valid.has(card.id));
        return helpSimilarQuestionsResult(results.length || related.length ? "results" : "empty", draft, results, 200,
          related.length ? { requestId, cards: related, actorId: session.user.id, binding, locale } : undefined);
      });
      if (request.signal.aborted || expiresAt.getTime() <= Date.now()) return mutationFailure("unauthenticated", 401);
      return output;
    } catch (error) {
      if (error instanceof AccountInactiveError || error instanceof AccountMissingError) return mutationFailure("unauthenticated", 401);
      if (error instanceof ForumStorageUnavailableError || error instanceof AccountStateUnavailableError) {
        return helpSimilarQuestionsResult("unavailable", draft, [], 503);
      }
      if (error instanceof RangeError) {
        return helpSimilarQuestionsResult("invalid", draft, [], 400);
      }
      throw error;
    }
  }

  if (intent !== "createHelpQuestion") return mutationFailure("invalid", 400);
  const title = requiredFormText(formData, "title");
  const body = publicationBody(formData);
  if (!title) return mutationFailure("invalid", 400);
  const draftFence = validatedDraftPublicationFence(formData);
  const attachmentIds = selectedAttachmentIds(formData);
  if (draftFence === undefined || attachmentIds === null) return mutationFailure("invalid", 400);
  if (!body.trim() && (!attachmentIds?.length || !draftFence)) return mutationFailure("invalid", 400);
  const tags = draft.tags.split(",").map((tag) => tag.trim()).filter(Boolean);
  return runForumMutation(request, context, async (writer, authorId) => {
    const created = await writer.createTopic({
      sectionId: HELP_SOLUTIONS_SERVICE_SECTION_ID,
      authorId,
      title,
      body,
      tags,
      ...(draftFence ?? {}),
      ...(attachmentIds === undefined ? {} : { attachmentIds }),
    });
    return redirect(forumTopicPath(locale, created.topicId));
  });
}

function helpQuestionDraft(formData: FormData): HelpQuestionDraft {
  const text = (name: string) => {
    const value = formData.get(name);
    return typeof value === "string" ? value : "";
  };
  return {
    title: text("title"),
    body: text("body"),
    tags: text("tags"),
  };
}

function helpSimilarQuestionsResult(
  outcome: HelpSimilarQuestionsActionData["outcome"],
  draft: HelpQuestionDraft,
  results: HelpSimilarQuestionsActionData["results"],
  status: number,
  related?: HelpSimilarQuestionsActionData["related"],
) {
  return data<HelpSimilarQuestionsActionData>(
    { operation: "helpSimilarQuestions", outcome, draft, results, ...(related?.cards.length ? { related } : {}) },
    { status, ...(related?.cards.length ? { headers: { "Cache-Control": "private, no-store" } } : {}) },
  );
}

export async function sectionAction({ request, params, context }: {
  request: Request;
  params: { locale?: string; sectionId?: string };
  context: RouterContextProvider;
}) {
  const sectionId = typeof params.sectionId === "string" && params.sectionId.trim() ? params.sectionId : undefined;
  const locale = typeof params.locale === "string" && params.locale.trim() ? params.locale : undefined;
  if (!sectionId || !locale) return mutationFailure("invalid", 400);
  if (sectionId === HELP_SOLUTIONS_SERVICE_SECTION_ID) return mutationFailure("notFound", 404);
  const denied = forumMutationGuard(request, context);
  if (denied) return denied;
  const forbidden = await requireForumPermission(context, "forum.topic.create");
  if (forbidden) return forbidden;
  let formData: FormData;
  try { formData = await request.formData(); } catch { return mutationFailure("invalid", 400); }
  const changedIdentity = editorIdentityGuard(formData, context);
  if (changedIdentity) return changedIdentity;
  const title = requiredFormText(formData, "title");
  const body = publicationBody(formData);
  if (!title) return mutationFailure("invalid", 400);
  const rawTags = formData.get("tags");
  const tags = typeof rawTags === "string"
    ? rawTags.split(",").map((tag) => tag.trim()).filter(Boolean)
    : [];
  const draftFence = validatedDraftPublicationFence(formData);
  const attachmentIds = selectedAttachmentIds(formData);
  if (draftFence === undefined || attachmentIds === null) return mutationFailure("invalid", 400);
  if (!body.trim() && (!attachmentIds?.length || !draftFence)) return mutationFailure("invalid", 400);
  return runForumMutation(request, context, async (writer, authorId) => {
    const created = await writer.createTopic({ sectionId, authorId, title, body, tags, ...(draftFence ?? {}), ...(attachmentIds === undefined ? {} : { attachmentIds }) });
    return redirect(forumTopicPath(locale, created.topicId));
  });
}

export async function topicAction({ request, params, context }: {
  request: Request;
  params: { locale?: string; topicId?: string };
  context: RouterContextProvider;
}) {
  const topicId = typeof params.topicId === "string" && params.topicId.trim() ? params.topicId : undefined;
  const locale = typeof params.locale === "string" && params.locale.trim() ? params.locale : undefined;
  if (!topicId || !locale) return mutationFailure("invalid", 400);
  const actionUrl = new URL(request.url);
  const isVisibilitySubmission = request.method === "POST"
    && actionUrl.searchParams.get("visibilityAction") === "1";
  const isMoveSubmission = actionUrl.searchParams.get("moveAction") === "1";
  // Only the marked Move transport gets method preflight here; existing
  // Bookmark/Visibility actions retain their own typed non-POST responses.
  if (request.method !== "POST" && isMoveSubmission)
    return topicMoveFailure("invalid", 400);
  const denied = forumMutationGuard(request, context);
  if (denied) {
    // The UI marks visibility POSTs in the action URL so preflight can return
    // the typed 401/403 without reading the rejected request's body.
    // This hint grants no access and is not trusted for any accepted mutation.
    return isMoveSubmission
      ? topicMoveFailure(denied.data.error, denied.init?.status ?? 403)
      : isVisibilitySubmission
        ? visibilityActionFailure(denied.data.error, denied.init?.status ?? 403) : denied;
  }
  let formData: FormData;
  try { formData = await request.formData(); } catch {
    return isMoveSubmission ? topicMoveFailure("invalid", 400)
      : isVisibilitySubmission ? visibilityActionFailure() : mutationFailure("invalid", 400);
  }
  // Move-only fields or a masked move intent never reach visibility, reply, or
  // other public mutations, even if a second unrelated intent appears first.
  const move = await topicMoveAction(request, context, topicId, formData, isMoveSubmission);
  if (move) return move;
  const intent = requiredFormText(formData, "intent") ?? "reply";
  // Handle both visibility intents before any ordinary public-availability reader.
  // A malformed mixed-intent payload cannot fall through to an unrelated mutation.
  const visibility = await visibilityTopicAction(request, context, topicId, formData);
  if (visibility) return visibility;
  const muteIntent = formData.getAll("intent").includes("setTopicMute") || formData.has("muted");
  if (muteIntent) {
    const fields = ["intent", "editorActorId", "muted"];
    const failure = (error: ForumMutationError["error"], status: number) =>
      data<TopicMuteActionResult>({ operation: "topicMute", error },
        { status, headers: { "Cache-Control": "private, no-store" } });
    if (request.method !== "POST" || intent !== "setTopicMute"
      || fields.some(field => formData.getAll(field).length !== 1)
      || [...formData.keys()].some(key => !fields.includes(key)))
      return failure("invalid", 400);
    const expectedActor = formData.get("editorActorId");
    const requested = formData.get("muted");
    if (typeof expectedActor !== "string" || !expectedActor.trim()
      || (requested !== "true" && requested !== "false")) return failure("invalid", 400);
    const changedIdentity = editorIdentityGuard(formData, context);
    if (changedIdentity) return failure("conflict", 409);
    const result = await runForumMutation(request, context, async (writer, actorId) => {
      const muted = await writer.setTopicMute({ topicId, actorId, muted: requested === "true" });
      return data<TopicMuteActionResult>({ operation: "topicMute", ok: true, topicId, actorId, muted },
        { headers: { "Cache-Control": "private, no-store" } });
    });
    if ("error" in result.data) return data<TopicMuteActionResult>(
      { operation: "topicMute", error: result.data.error }, result.init ?? undefined);
    return result;
  }
  // Recognize a Bookmark intent anywhere in FormData; an earlier unrelated intent
  // must never turn a mixed payload into another valid domain write.
  const bookmarkIntent = formData.getAll("intent").includes("setTopicBookmark") || formData.has("bookmarked");
  if (bookmarkIntent) {
    const fields = ["intent", "editorActorId", "bookmarked"];
    const invalid = () => data<TopicBookmarkActionResult>({ operation: "topicBookmark", error: "invalid" },
      { status: 400, headers: { "Cache-Control": "private, no-store" } });
    if (request.method !== "POST" || intent !== "setTopicBookmark"
      || fields.some(field => formData.getAll(field).length !== 1)
      || [...formData.keys()].some(key => !fields.includes(key))) return invalid();
    const expectedActor = formData.get("editorActorId");
    const desired = formData.get("bookmarked");
    if (typeof expectedActor !== "string" || !expectedActor.trim()
      || (desired !== "true" && desired !== "false")) return invalid();
    const changedIdentity = editorIdentityGuard(formData, context);
    if (changedIdentity)
      return data<TopicBookmarkActionResult>({ operation: "topicBookmark", error: "conflict" },
        changedIdentity.init ?? undefined);
    const result = await runForumMutation(request, context, async (writer, actorId) => {
      const confirmed = await writer.setTopicBookmark({
        topicId, actorId, bookmarked: desired === "true",
      });
      return data<TopicBookmarkActionResult>({
        operation: "topicBookmark", ok: true, topicId, actorId, bookmarked: confirmed,
      }, { headers: { "Cache-Control": "private, no-store" } });
    });
    if ("error" in result.data)
      return data<TopicBookmarkActionResult>({ operation: "topicBookmark", error: result.data.error },
        result.init ?? undefined);
    return result;
  }
  const watchIntent = formData.getAll("intent").includes("setTopicWatch") || formData.has("watching");
  if (watchIntent) {
    const fields = ["intent", "editorActorId", "watching"];
    if (intent !== "setTopicWatch" || fields.some(field => formData.getAll(field).length !== 1)
      || [...formData.keys()].some(key => !fields.includes(key)))
      return data<TopicWatchActionResult>({ operation: "topicWatch", error: "invalid" },
        { status: 400, headers: { "Cache-Control": "private, no-store" } });
    const actorExpectation = formData.get("editorActorId");
    const requested = formData.get("watching");
    if (typeof actorExpectation !== "string" || !actorExpectation.trim()
      || (requested !== "true" && requested !== "false"))
      return data<TopicWatchActionResult>({ operation: "topicWatch", error: "invalid" },
        { status: 400, headers: { "Cache-Control": "private, no-store" } });
    const changedIdentity = editorIdentityGuard(formData, context);
    if (changedIdentity)
      return data<TopicWatchActionResult>({ operation: "topicWatch", error: "conflict" }, changedIdentity.init ?? undefined);
    const watching = requested === "true";
    const result = await runForumMutation(request, context, async (writer, actorId) => {
      const confirmed = await writer.setTopicWatch({ topicId, actorId, watching });
      return data<TopicWatchActionResult>(
        { operation: "topicWatch", ok: true, topicId, actorId, watching: confirmed },
        { headers: { "Cache-Control": "private, no-store" } },
      );
    });
    if ("error" in result.data)
      return data<TopicWatchActionResult>({ operation: "topicWatch", error: result.data.error }, result.init ?? undefined);
    return result;
  }
  if (formData.getAll("intent").includes("editTopicTitle")) {
    if (["intent", "title", "expectedRevisionId", "editorActorId"].some(
      (field) => formData.getAll(field).length !== 1,
    ) || ["operationScope", "sourceLocale", "inlineQuickAction"].some((field) => formData.has(field)))
      return mutationFailure("invalid", 400);
    const title = requiredFormText(formData, "title");
    const expectedRevisionId = requiredFormText(formData, "expectedRevisionId");
    const actorExpectation = requiredFormText(formData, "editorActorId");
    if (intent !== "editTopicTitle" || !title || title.includes("\u0000") || !expectedRevisionId || !actorExpectation)
      return mutationFailure("invalid", 400);
    const changedIdentity = editorIdentityGuard(formData, context);
    if (changedIdentity) return changedIdentity;
    const forbidden = await requireForumPermission(context, "forum.topic.title.editOwn");
    if (forbidden) return forbidden;
    return runForumMutation(request, context, async (writer, actorId) => {
      try {
        const revision = await writer.editOwnTopicTitle({ topicId, actorId, expectedRevisionId, title });
        return data({ operation: "topicTitleEdit" as const, ok: true as const, revisionId: revision.id },
          { headers: { "Cache-Control": "private, no-store" } });
      } catch (error) {
        if (!(error instanceof ForumStateConflictError) && !(error instanceof ConcurrentRevisionError)) throw error;
        const current = await forumReaderForRequest(context).readTopicPage(topicId);
        if (!current) return mutationFailure("notFound", 404);
        if (current.authorId !== actorId) return mutationFailure("forbidden", 403);
        return data({ operation: "topicTitleEdit" as const, error: "conflict" as const,
          currentTitle: { id: current.title.id, originalContent: current.title.originalContent } },
        { status: 409, headers: { "Cache-Control": "private, no-store" } });
      }
    });
  }
  const isClosureAction = intent === "closeTopic" || intent === "reopenTopic";
  // An ambiguous form cannot hide a closure command behind another first intent.
  if (formData.getAll("intent").some((value) => value === "closeTopic" || value === "reopenTopic")
    && (formData.getAll("intent").length !== 1 || !isClosureAction)) {
    return mutationFailure("invalid", 400);
  }
  let closureVersion: number | undefined;
  if (isClosureAction) {
    // Closure requires a canonical, unique CAS version and an explicit actor expectation.
    if (["intent", "expectedClosureVersion", "editorActorId", "inlineQuickAction"].some(
      (field) => formData.getAll(field).length > 1,
    ) || formData.has("operationScope")) return mutationFailure("invalid", 400);
    const rawVersion = formData.get("expectedClosureVersion");
    const actorExpectation = formData.get("editorActorId");
    if (typeof rawVersion !== "string" || !/^(?:0|[1-9][0-9]*)$/u.test(rawVersion)
      || Number(rawVersion) > 2_147_483_647
      || typeof actorExpectation !== "string" || actorExpectation.trim().length === 0) {
      return mutationFailure("invalid", 400);
    }
    closureVersion = Number(rawVersion);
  }
  const changedIdentity = editorIdentityGuard(formData, context);
  if (changedIdentity) return changedIdentity;
  const inlineMarker=formData.get("inlineQuickAction");
  if(formData.getAll("inlineQuickAction").length>1 || (inlineMarker!==null&&inlineMarker!=="1"))
    return mutationFailure("invalid",400);
  if (intent === "correctPostSourceLocale" || intent === "readPostHistory") {
    const ambiguous = ["intent", "postId", "expectedRevisionId", "sourceLocale", "operationScope", "editorActorId"]
      .some((field) => formData.getAll(field).length > 1);
    if (ambiguous) return intent === "correctPostSourceLocale"
      ? sourceLocaleCorrectionFailure("invalid", 400) : mutationFailure("invalid", 400);
  }
  const inline=inlineMarker==="1";
  const completed=(path:string)=>inline?data({ok:true},{headers:{"Cache-Control":"private, no-store"}}):redirect(path);
  if (isClosureAction) {
    const forbidden = await requireForumPermission(context, "forum.topic.close");
    if (forbidden) return forbidden;
    return runForumMutation(request, context, async (writer, actorId) => {
      await writer.setTopicClosed({
        topicId, actorId, isClosed: intent === "closeTopic",
        expectedClosureVersion: closureVersion!,
      });
      return inline
        ? data({ ok: true }, { headers: { "Cache-Control": "private, no-store" } })
        : redirect(forumTopicPath(locale, topicId), { headers: { "Cache-Control": "private, no-store" } });
    });
  }
  if (intent === "pinTopic" || intent === "unpinTopic") {
    const forbidden = await requireForumPermission(context, "forum.topic.pin");
    if (forbidden) return forbidden;
    return runForumMutation(request, context, async (writer, actorId) => {
      if (intent === "pinTopic") await writer.pinTopic({ topicId, actorId });
      else await writer.unpinTopic({ topicId, actorId });
      return completed(forumTopicPath(locale, topicId));
    });
  }
  if (intent === "markTopicRead") {
    const postId = requiredFormText(formData, "postId");
    if (!postId) return mutationFailure("invalid", 400);
    return runForumMutation(request, context, async (writer, userId) => {
      await writer.advanceTopicReadState({ userId, topicId, postId });
      return data({ ok: true }, { status: 200 });
    });
  }
  if (
    intent === "generateTopicTitleTranslation"
    || intent === "generatePostBodyTranslation"
    || intent === "generateExplicitPostBodyTranslation"
  ) {
    const forbidden = await requireForumPermission(context, "forum.translation.generate");
    if (forbidden) return forbidden;

    const runtime = contentGenerationActionForRequest(context);
    if (!runtime.enabled) return generationFailure("unavailable", 503);

    const session = authSessionForRequest(context);
    if (!session) return mutationFailure("unauthenticated", 401);

    let topic;
    try {
      topic = await forumReaderForRequest(context).readTopicPage(topicId);
    } catch (error) {
      if (error instanceof ForumStorageUnavailableError) {
        return generationFailure("unavailable", 503);
      }
      throw error;
    }
    if (!topic) return generationFailure("not-found", 404);

    const targetLocale = context.get(localeContext).translationLocale;
    try {
      if (intent === "generateTopicTitleTranslation") {
        await contentGenerationAdmissionForRequest(context).assertAllowed(session.user.id);
        return generationResult(await runtime.capability.generateTopicTitle({
          actorId: session.user.id,
          revision: {
            contentType: "topic-title",
            contentId: topic.id,
            revisionId: topic.title.id,
            originalContent: topic.title.originalContent,
            sourceLocale: topic.title.sourceLocale,
          },
          targetLocale,
        }));
      }

      const postId = requiredFormText(formData, "postId");
      if (!postId) return generationFailure("invalid", 400);
      const post = topic.posts.find((candidate) => candidate.id === postId);
      if (!post || post.kind === "hidden") return generationFailure("not-found", 404);
      await contentGenerationAdmissionForRequest(context).assertAllowed(session.user.id);
      const input = {
        actorId: session.user.id,
        revision: {
          contentType: "post-body" as const,
          contentId: post.id,
          revisionId: post.body.id,
          originalContent: post.body.originalContent,
          sourceLocale: post.body.sourceLocale,
        },
        targetLocale,
      };
      return generationResult(
        intent === "generateExplicitPostBodyTranslation"
          ? await runtime.capability.generateExplicitPostBody(input)
          : await runtime.capability.generateAutomaticPostBody(input),
      );
    } catch (error) {
      if (error instanceof AccountInactiveError || error instanceof AccountMissingError) {
        return mutationFailure("unauthenticated", 401);
      }
      if (error instanceof UserMeasureRestrictedError) {
        return generationFailure("forbidden", 403);
      }
      if (error instanceof ContentGenerationPlanningUnavailableError) {
        return generationFailure("unavailable", 503);
      }
      throw error;
    }
  }
  if (intent === "submitHelpSignal") {
    const kind = requiredFormText(formData, "kind");
    if (
      kind !== "needs-details"
      && kind !== "needs-review"
      && kind !== "solution-outdated"
      && kind !== "duplicate"
    ) {
      return mutationFailure("invalid", 400);
    }
    const forbidden = await requireForumPermission(context, "forum.helpSignal.create");
    if (forbidden) return forbidden;
    const explanation = requiredFormText(formData, "explanation");
    const proposedOriginalTopicId = requiredFormText(formData, "proposedOriginalTopicId");
    return runForumMutation(request, context, async (writer, actorId) => {
      await writer.createHelpSignal({
        kind,
        topicId,
        actorId,
        explanation,
        proposedOriginalTopicId,
      });
      return completed(forumTopicPath(locale, topicId));
    });
  }
  if (intent === "withdrawHelpSignal") {
    const signalId = requiredFormText(formData, "signalId");
    if (!signalId) return mutationFailure("invalid", 400);
    return runForumMutation(request, context, async (writer, actorId) => {
      await writer.withdrawHelpSignal({ signalId, topicId, actorId });
      return completed(forumTopicPath(locale, topicId));
    });
  }
  if (intent === "acceptHelpSignal" || intent === "rejectHelpSignal") {
    const signalId = requiredFormText(formData, "signalId");
    if (!signalId) return mutationFailure("invalid", 400);
    let signal;
    try {
      signal = await forumReaderForRequest(context).readHelpSignal(signalId);
    } catch (error) {
      if (error instanceof ForumStorageUnavailableError) return mutationFailure("unavailable", 503);
      throw error;
    }
    if (!signal || signal.topicId !== topicId) return mutationFailure("notFound", 404);
    const permission = signal.kind === "needs-details"
      ? "forum.helpNeedsDetails.manage"
      : signal.kind === "duplicate"
        ? "forum.helpDuplicate.manage"
        : "forum.solution.manageAny";
    const forbidden = await requireForumPermission(context, permission);
    if (forbidden) return forbidden;
    return runForumMutation(request, context, async (writer, actorId) => {
      await writer.resolveHelpSignal({
        signalId,
        actorId,
        resolution: intent === "acceptHelpSignal" ? "accepted" : "rejected",
      });
      return completed(forumTopicPath(locale, topicId));
    });
  }

  if (intent === "confirmHelpDuplicate") {
    const originalTopicId = requiredFormText(formData, "originalTopicId");
    if (!originalTopicId) return mutationFailure("invalid", 400);
    const forbidden = await requireForumPermission(context, "forum.helpDuplicate.manage");
    if (forbidden) return forbidden;
    return runForumMutation(request, context, async (writer, actorId) => {
      await writer.confirmHelpDuplicate({ topicId, originalTopicId, actorId });
      return completed(forumTopicPath(locale, topicId));
    });
  }
  if (intent === "removeHelpDuplicate") {
    const forbidden = await requireForumPermission(context, "forum.helpDuplicate.manage");
    if (forbidden) return forbidden;
    const expectedRelationshipId = requiredFormText(formData, "expectedRelationshipId");
    if (!expectedRelationshipId) return mutationFailure("invalid", 400);
    return runForumMutation(request, context, async (writer, actorId) => {
      await writer.removeHelpDuplicate({ topicId, actorId, expectedRelationshipId });
      return completed(forumTopicPath(locale, topicId));
    });
  }
  if (intent === "appealHelpDuplicate") {
    const explanation = requiredFormText(formData, "explanation");
    const expectedRelationshipId = requiredFormText(formData, "expectedRelationshipId");
    if (!explanation || !expectedRelationshipId) return mutationFailure("invalid", 400);
    return runForumMutation(request, context, async (writer, actorId) => {
      await writer.appealHelpDuplicate({ topicId, actorId, explanation, expectedRelationshipId });
      return completed(forumTopicPath(locale, topicId));
    });
  }
  if (intent === "acceptHelpDuplicateAppeal" || intent === "rejectHelpDuplicateAppeal") {
    const forbidden = await requireForumPermission(context, "forum.helpDuplicate.manage");
    if (forbidden) return forbidden;
    const expectedAppealId = requiredFormText(formData, "expectedAppealId");
    if (!expectedAppealId) return mutationFailure("invalid", 400);
    return runForumMutation(request, context, async (writer, actorId) => {
      await writer.resolveHelpDuplicateAppeal({
        topicId,
        actorId,
        resolution: intent === "acceptHelpDuplicateAppeal" ? "accepted" : "rejected",
        expectedAppealId,
      });
      return completed(forumTopicPath(locale, topicId));
    });
  }
  if (intent === "markSolved") {
    const authorization = await solutionScope(context, formData);
    if ("error" in authorization) return authorization.error;
    return runForumMutation(request, context, async (writer, actorId) => {
      await writer.markTopicSolved({ topicId, actorId, scope: authorization.scope });
      return completed(forumTopicPath(locale, topicId));
    });
  }
  if (
    intent === "markSolutionNeedsReview"
    || intent === "markSolutionOutdated"
    || intent === "clearSolutionModeration"
  ) {
    const forbidden = await requireForumPermission(context, "forum.solution.manageAny");
    if (forbidden) return forbidden;
    const expectedBestAnswerPostId = requiredFormText(formData, "expectedBestAnswerPostId");
    if (!expectedBestAnswerPostId) return mutationFailure("invalid", 400);
    const outdatedReason = intent === "markSolutionOutdated"
      ? requiredFormText(formData, "outdatedReason")
      : undefined;
    if (intent === "markSolutionOutdated" && !outdatedReason) {
      return mutationFailure("invalid", 400);
    }
    return runForumMutation(request, context, async (writer, actorId) => {
      await writer.setHelpSolutionModeration({
        topicId,
        status: intent === "markSolutionNeedsReview"
          ? "needs-review"
          : intent === "markSolutionOutdated"
            ? "outdated"
            : null,
        outdatedReason: outdatedReason ?? null,
        actorId,
        expectedBestAnswerPostId,
      });
      return completed(forumTopicPath(locale, topicId));
    });
  }
  if (intent === "selectBestAnswer") {
    const postId = requiredFormText(formData, "postId");
    if (!postId) return mutationFailure("invalid", 400);
    const authorization = await solutionScope(context, formData);
    if ("error" in authorization) return authorization.error;
    return runForumMutation(request, context, async (writer, actorId) => {
      const selection = await writer.selectBestAnswer({ topicId, postId, actorId, scope: authorization.scope });
      const shouldPromptSolvedConfirmation = authorization.canConfirmOwn && !selection.isSolved && selection.topicAuthorId === actorId;
      if (!shouldPromptSolvedConfirmation) {
        return completed(`${forumTopicPath(locale, topicId)}#post-${encodeURIComponent(postId)}`);
      }
      const solutionPrompt = new URLSearchParams({ solutionPrompt: postId });
      return completed(`${forumTopicPath(locale, topicId)}?${solutionPrompt.toString()}#solution-confirmation`);
    });
  }
  if (intent === "correctTitleSourceLocale") {
    const expectedRevisionId = requiredFormText(formData, "expectedRevisionId");
    const sourceLocale = requiredFormText(formData, "sourceLocale");
    if (!expectedRevisionId || !sourceLocale) return sourceLocaleCorrectionFailure("invalid", 400);
    const authorization = await sourceLocaleCorrectionScope(context, formData);
    if ("error" in authorization) return authorization.error;
    return runSourceLocaleCorrection(request, context, async (writer, actorId) => {
      await writer.correctTopicTitleSourceLocale({
        topicId,
        expectedRevisionId,
        sourceLocale,
        actorId,
        scope: authorization.scope,
      });
      return completed(forumTopicPath(locale, topicId));
    });
  }
  if (intent === "correctPostSourceLocale") {
    const postId = requiredFormText(formData, "postId");
    const expectedRevisionId = requiredFormText(formData, "expectedRevisionId");
    const sourceLocale = requiredFormText(formData, "sourceLocale");
    if (!postId || !expectedRevisionId || !sourceLocale) return sourceLocaleCorrectionFailure("invalid", 400);
    const authorization = await sourceLocaleCorrectionScope(context, formData);
    if ("error" in authorization) return authorization.error;
    return runSourceLocaleCorrection(request, context, async (writer, actorId) => {
      await writer.correctPostBodySourceLocale({
        topicId,
        postId,
        expectedRevisionId,
        sourceLocale,
        actorId,
        scope: authorization.scope,
      });
      return completed(forumTopicPath(locale, topicId) + "#post-" + encodeURIComponent(postId));
    });
  }
  if (intent === "readPostHistory") {
    const forbidden = await requireForumPermission(context, "forum.post.history.read");
    if (forbidden) return forbidden;
    const postId = requiredFormText(formData, "postId");
    if (!postId) return mutationFailure("invalid", 400);
    try {
      const revisions = await forumReaderForRequest(context).readPostHistory(postId, topicId);
      if (!revisions.length) return mutationFailure("notFound", 404);
      return data({
        operation: "postHistory" as const,
        postId,
        revisions: revisions.map((revision) => ({
          id: revision.id, authorId: revision.authorId,
          authorName: revision.authorIdentityKind === "deleted" ? DELETED_USER_NAME : revision.authorName,
          ...(revision.authorIdentityKind === "deleted" ? { authorIdentityKind: "deleted" as const } : {}),
          originalContent: revision.originalContent, sourceLocale: revision.sourceLocale,
          createdAt: revision.createdAt.toISOString(),
        })),
      }, { status: 200, headers: { "Cache-Control": "private, no-store" } });
    } catch (error) {
      if (error instanceof ForumStorageUnavailableError) return mutationFailure("unavailable", 503);
      throw error;
    }
  }
  if (intent === "editPost") {
    const forbidden = await requireForumPermission(context, "forum.post.editOwn");
    if (forbidden) return forbidden;
    const postId = requiredFormText(formData, "postId");
    const expectedRevisionId = requiredFormText(formData, "expectedRevisionId");
    const body = formData.get("body");
    const draftFence = validatedDraftPublicationFence(formData);
    const attachmentIds = selectedAttachmentIds(formData);
    const retainedAttachmentIds = selectedAttachmentIds(formData, "editorRetainedAttachmentIds");
    if (!postId || !expectedRevisionId || typeof body !== "string"
      || !draftFence || !attachmentIds || retainedAttachmentIds === null) return mutationFailure("invalid", 400);
    return runForumMutation(request, context, async (writer, actorId) => {
      try {
        await writer.editPublishedPost({
          topicId, postId, actorId, expectedRevisionId, body,
          draftId: draftFence.draftId, attachmentIds,
          ...(retainedAttachmentIds === undefined ? {} : { retainedAttachmentIds }),
        });
      } catch (error) {
        if (!(error instanceof ConcurrentRevisionError) && !(error instanceof ForumStateConflictError)) throw error;
        // Refresh only the conflicted public baseline. A failing refresh remains action
        // data/a client action failure, so the mounted editor is never replaced by a loader boundary.
        const current = await forumReaderForRequest(context).readTopicPage(topicId);
        const post = current?.posts.find((post): post is ForumVisibleThreadPost => post.kind !== "hidden" && post.id === postId && post.authorId === actorId);
        if (!post) return mutationFailure("notFound", 404);
        return data<PostEditConflictData>({ operation: "postEdit", error: "conflict", post,
          ...(error instanceof ForumPublicationReplayConflictError ? { completedOperationId: draftFence.draftId } : {}),
        }, { status: 409 });
      }
      return redirect(forumTopicPath(locale, topicId) + "#post-" + encodeURIComponent(postId));
    });
  }
  if (intent !== "reply") return mutationFailure("invalid", 400);
  const forbidden = await requireForumPermission(context, "forum.reply.create");
  if (forbidden) return forbidden;
  const body = publicationBody(formData);

  const rawParentPostId = formData.get("parentPostId");
  const parentPostId = typeof rawParentPostId === "string" && rawParentPostId.trim()
    ? rawParentPostId.trim()
    : null;
  const draftFence = validatedDraftPublicationFence(formData);
  const attachmentIds = selectedAttachmentIds(formData);
  if (draftFence === undefined || attachmentIds === null) return mutationFailure("invalid", 400);
  if (!body.trim() && (!attachmentIds?.length || !draftFence)) return mutationFailure("invalid", 400);
  return runForumMutation(request, context, async (writer, authorId) => {
    const created = await writer.createReply({ topicId, authorId, body, parentPostId, ...(draftFence ?? {}), ...(attachmentIds === undefined ? {} : { attachmentIds }) });
    return redirect(forumTopicPath(locale, topicId) + "#post-" + encodeURIComponent(created.postId));
  });
}


function generationResult(result: ContentGenerationActionResult) {
  switch (result.outcome) {
    case "queued":
      return data<ContentGenerationActionResponse>(
        { operation: "contentGeneration", outcome: "queued" },
        { status: 202 },
      );
    case "no-op":
      return data<ContentGenerationActionResponse>(
        { operation: "contentGeneration", outcome: "no-op", reason: result.reason },
        { status: 200 },
      );
    case "explicit-required":
      return data<ContentGenerationActionResponse>(
        { operation: "contentGeneration", outcome: "explicit-required" },
        { status: 200 },
      );
    case "budget-denied":
      return data<ContentGenerationActionResponse>(
        { operation: "contentGeneration", outcome: "no-op", reason: "request-budget-denied", retryAfterSeconds: result.retryAfterSeconds },
        {
          status: 429,
          headers: { "Retry-After": String(result.retryAfterSeconds) },
        },
      );
  }
}

function generationFailure(
  outcome: "invalid" | "not-found" | "unavailable" | "forbidden",
  status: number,
) {
  return data<ContentGenerationActionResponse>(
    { operation: "contentGeneration", outcome },
    { status, headers: { "Cache-Control": "private, no-store" } },
  );
}

/** Emptiness is validation; Markdown whitespace is part of the authored source. */
function publicationBody(formData: FormData): string {
  const value = formData.get("body");
  return typeof value === "string" ? value : "";
}
