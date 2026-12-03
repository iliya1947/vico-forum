import { readConsultantPublicTagKeys } from "../consultant/dependencies.server";
import { forumReadLoader } from "../forum/read-availability.server";
import { DELETED_USER_NAME } from "../../db/public-identity";
import { data, useActionData, useLoaderData, type RouterContextProvider, type HeadersArgs } from "react-router";
import { authSessionForRequest } from "../auth/request-context";
import { measureRestrictionsForPresentation } from "../measures/presentation.server";
import { authorizationForRequest } from "../authorization/request-context";
import { AuthorizationUnavailableError } from "../../db/authorization-service";
import { ForumStorageUnavailableError } from "../../db/hyperdrive-forum";
import type { ForumTopicReadKind } from "../../db/forum-repository";
import { forumReaderForRequest } from "../forum/request-context";
import type { ForumMutationError } from "../forum/mutations.server";
import { ForumRouteError } from "../forum/ui";
import { SectionView } from "../forum/views";

export { sectionAction as action } from "../forum/actions.server";
/** Hide/Restore changes public topic cards; signed-in reads include private state.
 * Keep action privacy/retry headers while preventing stale public/error responses. */
export function headers({ parentHeaders, loaderHeaders, actionHeaders, errorHeaders }: HeadersArgs): Headers {
  const result = new Headers(parentHeaders);
  const policy = errorHeaders?.get("Cache-Control")
    ?? actionHeaders.get("Cache-Control") ?? loaderHeaders.get("Cache-Control");
  result.set("Cache-Control", policy?.split(",").some((part) => part.trim().toLowerCase() === "no-store")
    ? policy : "no-store");
  const retry = errorHeaders?.get("Retry-After")
    ?? actionHeaders.get("Retry-After") ?? loaderHeaders.get("Retry-After");
  if (retry !== null) result.set("Retry-After", retry);
  return result;
}


export const loader = forumReadLoader(async function loader({ params, context }: {
  params: { locale?: string; sectionId?: string };
  context: RouterContextProvider;
}) {
  const loadedSection = await forumReaderForRequest(context).readSection(params.sectionId ?? "");
  if (!loadedSection) throw new Response("Not Found", { status: 404 });
  const section = loadedSection.topics.some((topic) => topic.authorIdentityKind === "deleted")
    ? {
        ...loadedSection,
        topics: loadedSection.topics.map((topic) => topic.authorIdentityKind === "deleted"
          ? { ...topic, authorName: DELETED_USER_NAME } : topic),
      }
    : loadedSection;
  const session = authSessionForRequest(context);
  let canCreateTopic = false;
  let canUploadAttachments = false;
  let topicReadStates: Record<string, ForumTopicReadKind> | null = null;
  if (session) {
    try {
      const unreadTopics = await forumReaderForRequest(context).readUnreadForUser(session.user.id);
      const unreadByTopic = new Map(unreadTopics.map((topic) => [topic.id, topic.state] as const));
      topicReadStates = Object.fromEntries(
        section.topics.map((topic) => [topic.id, unreadByTopic.get(topic.id) ?? "read"]),
      );
    } catch (error) {
      if (!(error instanceof ForumStorageUnavailableError)) throw error;
      // Section reading remains available when optional per-user read state is unavailable.
    }

    const restricted=await measureRestrictionsForPresentation(context,session.user.id);
    canUploadAttachments=!restricted.has("attachments.upload");
    try {
      canCreateTopic = !restricted.has("topics.create") &&
        await authorizationForRequest(context).forUser(session.user.id).has("forum.topic.create");
    } catch (error) {
      if (!(error instanceof AuthorizationUnavailableError)) throw error;
      // Public section reads remain available when optional presentation authorization is unavailable.
    }
  }
  const consultantTagKeys = canCreateTopic ? await readConsultantPublicTagKeys(forumReaderForRequest(context)) : undefined;
  return data({ locale: params.locale ?? "en", section, canCreateTopic, canUploadAttachments, topicReadStates, consultantTagKeys },
    { headers: { "Cache-Control": session ? "private, no-store" : "no-store" } });
});

export default function SectionRoute() {
  const data = useLoaderData<typeof loader>();
  const actionData = useActionData<ForumMutationError>();
  return <SectionView {...data} actionData={actionData} />;
}

export const ErrorBoundary = ForumRouteError;

export { editorClientAction as clientAction } from "../forum/editor-action";
