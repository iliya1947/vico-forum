import { data, useLoaderData, type RouterContextProvider } from "react-router";
import { authSessionForRequest } from "../auth/request-context";
import { authorizationForRequest } from "../authorization/request-context";
import { AuthorizationUnavailableError } from "../../db/authorization-service";
import { ForumStorageUnavailableError } from "../../db/hyperdrive-forum";
import type { ForumTopicWindowRequest } from "../../db/forum-repository";
import { HELP_SOLUTIONS_SERVICE_SECTION_ID } from "../../db/forum-identifiers";
import { forumReaderForRequest } from "../forum/request-context";
import { ForumRouteError } from "../forum/ui";
import { type ContentTranslationPresentation } from "../localization/content-translation-presentation";
import { contentTranslationPresentationForRequest, localeContext, registryForRequest } from "../localization/request-context";
import { adminObjectId, adminPrivateHeaders, requireAdminForumAccess } from "../admin/forum.server";
import { projectAdminTopic } from "../admin/topic-model";
import { AdminTopicView } from "../admin/topic";
import { useOwnerSnapshot } from "../super-admin/owner-snapshot";

export { headers, meta } from "./admin";

export async function loader({ params, context, request }: {
  request?: Request;
  params: { locale?: string; topicId?: string };
  context: RouterContextProvider;
}) {
  // Every direct private route independently checks Forum admission before validating its target.
  const access = await requireAdminForumAccess(context);
  const topicId = adminObjectId(params.topicId);
  const session = authSessionForRequest(context)!;
  let canManagePin: boolean;
  let canManageClosure: boolean;
  let canMoveTopic: boolean;
  let canManageAnySolution: boolean;
  let canManageHelpDuplicate: boolean;
  let canCorrectAnySourceLocale: boolean;
  let canReadPostHistory: boolean;
  try {
    const resolver = authorizationForRequest(context).forUser(session.user.id);
    [canManagePin, canManageClosure, canMoveTopic, canManageAnySolution, canManageHelpDuplicate, canCorrectAnySourceLocale, canReadPostHistory] = await Promise.all([
      resolver.has("forum.topic.pin"),
      resolver.has("forum.topic.close"),
      resolver.has("forum.topic.move"),
      resolver.has("forum.solution.manageAny"),
      resolver.has("forum.helpDuplicate.manage"),
      resolver.has("forum.sourceLocale.correctAny"),
      resolver.has("forum.post.history.read"),
    ]);
  } catch (error) {
    if (error instanceof AuthorizationUnavailableError) {
      throw new Response("Unavailable", { status: 503, headers: adminPrivateHeaders });
    }
    throw error;
  }

  const query = request ? new URL(request.url).searchParams : new URLSearchParams();
  const keys = (["before", "after", "post"] as const).filter(key => query.has(key));
  const key = keys[0];
  const anchor = key ? query.get(key) : null;
  if (keys.length > 1 || (key && (query.getAll(key).length !== 1 || !anchor || anchor.length > 1024 || anchor.includes("\u0000")))) {
    throw new Response("Not found", { status: 404, headers: adminPrivateHeaders });
  }
  const window: ForumTopicWindowRequest = key && anchor
    ? { direction: key === "post" ? "at" : key, anchor }
    : { direction: "first" };
  const reader = forumReaderForRequest(context);
  let loaded;
  try {
    loaded = await reader.readTopicPage(topicId, { window });
  } catch (error) {
    if (error instanceof ForumStorageUnavailableError) {
      throw new Response("Unavailable", { status: 503, headers: adminPrivateHeaders });
    }
    throw error;
  }
  if (!loaded) throw new Response("Not found", { status: 404, headers: adminPrivateHeaders });

  const canModerateHelpSolution = canManageAnySolution && loaded.section.id === HELP_SOLUTIONS_SERVICE_SECTION_ID;
  const canManageHelp = canManageHelpDuplicate && loaded.section.id === HELP_SOLUTIONS_SERVICE_SECTION_ID;
  let pendingDuplicateAppeal: { id: string } | null = null;
  if (canManageHelp && loaded.duplicateOf) {
    try {
      const appeal = await reader.readPendingHelpDuplicateAppeal(loaded.id);
      if (appeal) pendingDuplicateAppeal = { id: appeal.id };
    } catch (error) {
      if (error instanceof ForumStorageUnavailableError) {
        throw new Response("Unavailable", { status: 503, headers: adminPrivateHeaders });
      }
      throw error;
    }
  }

  const visiblePosts = loaded.posts.filter((post) => post.kind !== "hidden");
  const resolved = context.get(localeContext);
  const registry = await registryForRequest(context);
  const revisions = [
    { contentType: "topic-title" as const, contentId: loaded.id, revisionId: loaded.title.id,
      originalContent: loaded.title.originalContent, sourceLocale: loaded.title.sourceLocale },
    ...visiblePosts.filter((post) => post.body.originalContent.trim().length > 0).map((post) => ({
      contentType: "post-body" as const, contentId: post.id, revisionId: post.body.id,
      originalContent: post.body.originalContent, sourceLocale: post.body.sourceLocale,
    })),
  ];
  const translated = await contentTranslationPresentationForRequest(context).readCurrent(
    revisions, resolved.translationLocale, resolved.direction,
    (locale) => registry.registry.find(locale)?.locale.direction,
  );
  const titlePresentation = translated[0]!;
  const translatedPosts = new Map(translated.slice(1).map((presentation) => [presentation.contentId, presentation]));
  const postPresentations = visiblePosts.map((post): ContentTranslationPresentation => {
    const presentation = translatedPosts.get(post.id);
    if (presentation) return presentation;
    const originalLocale = post.body.sourceLocale === "und" ? undefined : post.body.sourceLocale;
    const originalDirection = originalLocale
      ? registry.registry.find(originalLocale)?.locale.direction ?? "auto" : "auto";
    return {
      contentType: "post-body", contentId: post.id, revisionId: post.body.id,
      selected: "original", content: post.body.originalContent,
      contentLocale: originalLocale, contentDirection: originalDirection,
      originalContent: post.body.originalContent, originalLocale, originalDirection,
    };
  });

  return data({
    locale: resolved.translationLocale,
    access,
    topic: projectAdminTopic(loaded, { canManageHelpDuplicate: canManageHelp, canModerateHelpSolution }),
    titlePresentation,
    postPresentations,
    canManagePin,
    canManageClosure,
    canMoveTopic: canMoveTopic && loaded.section.id !== HELP_SOLUTIONS_SERVICE_SECTION_ID,
    canManageAnySolution,
    canManageHelpDuplicate: canManageHelp,
    canCorrectAnySourceLocale,
    canReadPostHistory,
    actorId: session.user.id,
    canModerateHelpSolution,
    pendingDuplicateAppeal,
  }, { headers: adminPrivateHeaders });
}

export default function AdminTopicRoute() {
  const snapshot = useLoaderData<typeof loader>();
  if (!useOwnerSnapshot(snapshot, snapshot.actorId)) return null;
  return <AdminTopicView key={JSON.stringify([snapshot.actorId, snapshot.topic.id])} {...snapshot} />;
}
export const ErrorBoundary = ForumRouteError;
