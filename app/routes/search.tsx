import { FORUM_SEARCH_LIMIT, forumSearchQueryTooLong, normalizeForumSearchQuery } from "../forum/search-query";
import { forumReadLoader } from "../forum/read-availability.server";
import { DELETED_USER_NAME } from "../../db/public-identity";
import { data, useLoaderData, type RouterContextProvider, type HeadersArgs } from "react-router";

import { forumReaderForRequest } from "../forum/request-context";
import { registryForRequest } from "../localization/request-context";
import { ForumRouteError } from "../forum/ui";
import { SearchView } from "../forum/views";
import { localizedRouteTitle, type RouteTitleMetaArgs } from "../localization/route-title";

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
  // Ordinary whitespace has already been folded; other control characters
  // are not valid forum search text and must never reach the storage layer.
  if (/\p{Cc}/u.test(normalizedQuery)) {
    throw new Response("Invalid search query", {status:400,headers:{"Cache-Control":"no-store"}});
  }
  const queryTooLong = forumSearchQueryTooLong(normalizedQuery);
  // Keep the rejected value over the limit even when the first extra point
  // is a folded space, so the form still shows the error and permits correction.
  const query = queryTooLong
    ? Array.from(normalizedQuery).slice(0, FORUM_SEARCH_LIMIT + 2).join("").trimEnd()
    : rawQuery.trim().replace(/\s+/gu, " ");

  const results = normalizedQuery && !queryTooLong
    ? await forumReaderForRequest(context).search(query)
    : [];
  const registry = results.length > 0 ? (await registryForRequest(context)).registry : null;

  return data({
    locale: params.locale ?? "en",
    query,
    queryTooLong,
    queryTruncated: queryTooLong && query !== normalizedQuery,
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
