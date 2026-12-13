import { registryForRequest } from "../localization/request-context";
import {DiscoveryPager,DISCOVERY_PAGE_SIZE,discoveryPage,discoveryWindow} from "../forum/discovery-page";
import { forumReadLoader } from "../forum/read-availability.server";
import { DELETED_USER_NAME } from "../../db/public-identity";
import { data, redirect, useActionData, useLoaderData, type RouterContextProvider, type HeadersArgs } from "react-router";
import { authSessionForRequest } from "../auth/request-context";
import { measureRestrictionsForPresentation } from "../measures/presentation.server";
import { authorizationForRequest } from "../authorization/request-context";
import { AuthorizationUnavailableError } from "../../db/authorization-service";
import { forumReaderForRequest } from "../forum/request-context";
import type {
  ForumHelpSolutionsFilters,
  HelpSolutionsAnswersFilter,
  HelpSolutionsQualityFilter,
  HelpSolutionsRelationFilter,
  HelpSolutionsSolutionFilter,
} from "../../db/forum-repository";
import type { HelpQuestionActionData } from "../forum/mutations.server";
import { ForumRouteError } from "../forum/ui";
import { HELP_SOLUTIONS_CATEGORY_ID } from "../../db/forum-identifiers";
import { forumAttentionPath } from "../forum/paths";
import { CategoryView, HelpSolutionsView } from "../forum/views";
import { useOwnerSnapshot } from "../super-admin/owner-snapshot";

export { helpSolutionsCategoryAction as action } from "../forum/actions.server";
/** Public category/Help discovery changes on Hide/Restore; signed-in Help is private.
 * Preserve admitted action privacy and retry headers without allowing cacheable output. */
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


const HELP_SOLUTION_FILTERS = new Set<HelpSolutionsSolutionFilter>(["open", "solved", "needs-review", "outdated"]);
const HELP_ANSWERS_FILTERS = new Set<HelpSolutionsAnswersFilter>(["none", "has"]);
const HELP_QUALITY_FILTERS = new Set<HelpSolutionsQualityFilter>(["normal", "needs-details"]);
const HELP_RELATION_FILTERS = new Set<HelpSolutionsRelationFilter>(["standalone", "duplicate"]);

function readHelpFilters(searchParams: URLSearchParams): ForumHelpSolutionsFilters {
  const solution = searchParams.get("solution") as HelpSolutionsSolutionFilter | null;
  const answers = searchParams.get("answers") as HelpSolutionsAnswersFilter | null;
  const quality = searchParams.get("quality") as HelpSolutionsQualityFilter | null;
  const relation = searchParams.get("relation") as HelpSolutionsRelationFilter | null;
  return {
    ...(solution && HELP_SOLUTION_FILTERS.has(solution) ? { solution } : {}),
    ...(answers && HELP_ANSWERS_FILTERS.has(answers) ? { answers } : {}),
    ...(quality && HELP_QUALITY_FILTERS.has(quality) ? { quality } : {}),
    ...(relation && HELP_RELATION_FILTERS.has(relation) ? { relation } : {}),
  };
}

export const loader = forumReadLoader(async function loader({ request, params, context }: {
  request?: Request;
  params: { locale?: string; categoryId?: string };
  context: RouterContextProvider;
}) {
  const categoryId = params.categoryId ?? "";
  const reader = forumReaderForRequest(context);
  const locale = params.locale ?? "en";
  const referenceTime = new Date().toISOString();

  if (categoryId === HELP_SOLUTIONS_CATEGORY_ID) {
    const searchParams = request ? new URL(request.url).searchParams : new URLSearchParams();
    const requestedMode = searchParams.get("mode");
    if (requestedMode === "attention") throw redirect(forumAttentionPath(locale));
    const filters = readHelpFilters(searchParams);
    const mode = requestedMode === "open"
      ? "open" as const
      : requestedMode === "help"
        ? "help" as const
        : requestedMode === "for-me"
          ? "for-me" as const
          : requestedMode === "active"
            ? "active" as const
          : requestedMode === "solutions"
            ? "solutions" as const
            : requestedMode === "mine"
              ? "mine" as const
              : "all" as const;
    const session = authSessionForRequest(context);
    const needsReviewFilter = filters.solution === "needs-review";
    if (
      (mode === "mine" || mode === "help" || mode === "for-me" || needsReviewFilter)
      && !session
    ) {
      throw new Response("Unauthorized", { status: 401 });
    }

    let canAskQuestion = false;
    let canUploadAttachments = false;
    let canViewSolutionModeration = false;
    let canViewDuplicateDispute = false;
    if (session) {
      try {
        const resolver = authorizationForRequest(context).forUser(session.user.id);
        [canAskQuestion, canViewSolutionModeration, canViewDuplicateDispute] = await Promise.all([
          resolver.has("forum.topic.create"),
          resolver.has("forum.solution.manageAny"),
          resolver.has("forum.helpDuplicate.manage"),
        ]);
      } catch (error) {
        if (!(error instanceof AuthorizationUnavailableError)) throw error;
        if (needsReviewFilter) throw new Response("Unavailable", { status: 503 });
        // Public Q&A reading remains available when optional presentation authorization is unavailable.
      }
    }
    if (session) {
      const restricted=await measureRestrictionsForPresentation(context,session.user.id);
      canAskQuestion=canAskQuestion && !restricted.has("topics.create");
      canUploadAttachments=!restricted.has("attachments.upload");
    }
    if (needsReviewFilter && !canViewSolutionModeration) {
      throw new Response("Forbidden", { status: 403 });
    }

    let helpSolutions;
    if (mode === "mine") {
      helpSolutions = await reader.readHelpSolutionsMine(session!.user.id, filters);
    } else if (mode === "help") {
      helpSolutions = await reader.readHelpSolutionsWantToHelp(session!.user.id, filters);
    } else if (mode === "for-me") {
      helpSolutions = await reader.readHelpSolutionsForMe(session!.user.id, filters);
    } else {
      helpSolutions = mode === "open"
        ? await reader.readHelpSolutionsOpen(filters)
        : mode === "active"
          ? await reader.readHelpSolutionsActive(filters)
            : mode === "solutions"
              ? await reader.readHelpSolutionsSolved(filters)
              : await reader.readHelpSolutionsAll(filters);
    }
    if (!helpSolutions) throw new Response("Not Found", { status: 404 });
    return data({
      kind: "help-solutions" as const,
      locale,
      mode,
      filters,
      isAuthenticated: Boolean(session),
      viewerId: session?.user.id ?? null,
      canAskQuestion,
      canUploadAttachments,
      canViewSolutionModeration,
      canViewDuplicateDispute,
      referenceTime,
      page: {
        ...helpSolutions,
        questions: helpSolutions.questions.map(({
          id, title, authorName, authorIdentityKind, replyCount, isSolved, hasBestAnswer,
          solutionModerationStatus, solutionOutdatedReason, solutionOutdatedReasonKind,
          needsDetails, duplicateOf, duplicateDisputed, createdAt, activityAt, tags,
        }) => ({
          id, title,
          authorName: authorIdentityKind === "deleted" ? DELETED_USER_NAME : authorName,
          ...(authorIdentityKind === "deleted" ? { authorIdentityKind } : {}),
          replyCount, isSolved, hasBestAnswer,
          solutionModerationStatus: !canViewSolutionModeration && solutionModerationStatus==="needs-review"
            ? null : solutionModerationStatus,
          solutionOutdatedReason, solutionOutdatedReasonKind,
          needsDetails, duplicateOf, duplicateDisputed: canViewDuplicateDispute && duplicateDisputed,
          createdAt: createdAt.toISOString(),
          activityAt: activityAt.toISOString(),
          tags,
        })),
      },
    }, { headers: { "Cache-Control": session ? "private, no-store" : "no-store" } });
  }

  const routePage=discoveryPage(request);
  const category = await reader.readCategory(categoryId, 10, discoveryWindow(routePage));
  if (!category) throw new Response("Not Found", { status: 404 });
  const registry = category.sections.some((section) => section.latestTopics.length || section.pinnedTopics.length)
    ? (await registryForRequest(context)).registry
    : null;

  return data({
    kind: "category" as const,routePage,more:category.sections.length>DISCOVERY_PAGE_SIZE,
    locale,
    referenceTime,
    category: {
      ...category,
      sections: category.sections.slice(0,DISCOVERY_PAGE_SIZE).map((section) => ({
        ...section,
        pinnedTopics: section.pinnedTopics.map((topic) => ({
          ...topic,
          ...(topic.authorIdentityKind === "deleted" ? { authorName: DELETED_USER_NAME } : {}),
          activityAt: topic.activityAt.toISOString(),
          titleDirection: !topic.sourceLocale || topic.sourceLocale === "und"
            ? "auto" as const
            : (registry?.find(topic.sourceLocale)?.locale.direction ?? "auto"),
        })),
        latestTopics: section.latestTopics.map((topic) => ({
          ...topic,
          ...(topic.authorIdentityKind === "deleted" ? { authorName: DELETED_USER_NAME } : {}),
          activityAt: topic.activityAt.toISOString(),
          titleDirection: !topic.sourceLocale || topic.sourceLocale === "und"
            ? "auto" as const
            : (registry?.find(topic.sourceLocale)?.locale.direction ?? "auto"),
        })),
      })),
    },
  }, { headers: { "Cache-Control": "no-store" } });
});

export default function CategoryRoute() {
  const data = useLoaderData<typeof loader>();
  const actionData = useActionData<HelpQuestionActionData>();
  const canShowSnapshot = useOwnerSnapshot(data, data.kind === "help-solutions" ? data.viewerId ?? undefined : undefined);
  if (data.kind === "help-solutions") {
    if (!canShowSnapshot) return null;
    const scopedActionData = actionData && "operation" in actionData
      && actionData.operation === "helpSimilarQuestions"
      && actionData.actorId !== data.viewerId ? undefined : actionData;
    return (
      <HelpSolutionsView
        key={JSON.stringify([data.viewerId])}
        locale={data.locale}
        mode={data.mode}
        filters={data.filters}
        page={data.page}
        referenceTime={data.referenceTime}
        isAuthenticated={data.isAuthenticated}
        canAskQuestion={data.canAskQuestion}
        canUploadAttachments={data.canUploadAttachments}
        canViewSolutionModeration={data.canViewSolutionModeration}
        canViewDuplicateDispute={data.canViewDuplicateDispute}
        actionData={scopedActionData}
      />
    );
  }
  return <CategoryView locale={data.locale} routePage={data.routePage} category={data.category} referenceTime={data.referenceTime} pagination={<DiscoveryPager page={data.routePage} more={data.more}/>} />;
}

export const ErrorBoundary = ForumRouteError;

export { editorClientAction as clientAction } from "../forum/editor-action";
