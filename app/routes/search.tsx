import { localizedRouteTitle, type RouteTitleMetaArgs } from "../localization/route-title";
import { forumReadLoader } from "../forum/read-availability.server";
import { DELETED_USER_NAME } from "../../db/public-identity";
import { data, useLoaderData, type RouterContextProvider, type HeadersArgs } from "react-router";

import { forumReaderForRequest } from "../forum/request-context";
import { registryForRequest } from "../localization/request-context";
import { ForumRouteError } from "../forum/ui";
import { SearchView } from "../forum/views";
import { FORUM_SEARCH_LIMIT, forumSearchQueryTooLong, normalizeForumSearchQuery } from "../forum/search-query";

export function meta({ matches }: RouteTitleMetaArgs = { matches: [] }) {
  return localizedRouteTitle(matches, "searchHeading");
}

/** Search results change as soon as a topic/post is hidden or restored. */
export function headers({ parentHeaders }: HeadersArgs): Headers {
  const result = new Headers(parentHeaders);
  result.set("Cache-Control", "no-store");
  return result;
}

export const loader = forumReadLoader(async function loader({ request, params, context }: {
  request: Request;
  params: { locale?: string };
  context: RouterContextProvider;
}) {
  const rawQuery = new URL(request.url).searchParams.get("q") ?? "";
  const normalizedQuery = normalizeForumSearchQuery(rawQuery);
  const queryTooLong = forumSearchQueryTooLong(normalizedQuery);
  // Retain an over-limit value the user can correct without splitting a character.
  const query = queryTooLong ? Array.from(normalizedQuery).slice(0, FORUM_SEARCH_LIMIT + 1).join("") : normalizedQuery;

  const results = query && !queryTooLong
    ? await forumReaderForRequest(context).search(query)
    : [];
  const registry = results.length > 0 ? (await registryForRequest(context)).registry : null;

  return data({
    locale: params.locale ?? "en",
    query,
    queryTooLong,
    results: results.map(({
      id, title, sourceLocale, authorName, authorIdentityKind,
      postCount, activityAt, section, category, tags,
    }) => ({
      id, title, sourceLocale,
      authorName: authorIdentityKind === "deleted" ? DELETED_USER_NAME : authorName,
      ...(authorIdentityKind === "deleted" ? { authorIdentityKind } : {}),
      postCount, activityAt, section, category, tags,
      titleDirection: sourceLocale === "und"
        ? ("auto" as const)
        : (registry?.find(sourceLocale)?.locale.direction ?? ("auto" as const)),
    })),
  }, { headers: { "Cache-Control": "no-store" } });
});

export default function SearchRoute() {
  const data = useLoaderData<typeof loader>();
  return <SearchView {...data} />;
}

export const ErrorBoundary = ForumRouteError;
