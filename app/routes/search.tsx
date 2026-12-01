import { forumReadLoader } from "../forum/read-availability.server";
import { DELETED_USER_NAME } from "../../db/public-identity";
import { data, useLoaderData, type RouterContextProvider, type HeadersArgs } from "react-router";

import { forumReaderForRequest } from "../forum/request-context";
import { ForumRetrievalService } from "../../db/forum-retrieval";
import { registryForRequest } from "../localization/request-context";
import { ForumRouteError } from "../forum/ui";
import { SearchView } from "../forum/views";

export function meta() {
  return [{ title: "Search · Vico Forum" }];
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
  const normalizedQuery = rawQuery.normalize("NFKC").trim().replace(/\s+/gu, " ");
  const queryTooLong = normalizedQuery.length > 200;
  const query = queryTooLong ? normalizedQuery.slice(0, 200) : normalizedQuery;

  const results = query && !queryTooLong
    ? (await new ForumRetrievalService(forumReaderForRequest(context)).lexicalSearch({ scope: "forum", query })).items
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
