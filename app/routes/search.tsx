import { forumReadLoader } from "../forum/read-availability.server";
import { DELETED_USER_NAME } from "../../db/public-identity";
import { data, useLoaderData, type RouterContextProvider, type HeadersArgs } from "react-router";

import { forumRetrievalForRequest, forumRetrievalPresentationEnabledContext } from "../forum/request-context";
import { authSessionForRequest } from "../auth/request-context";
import { consultantSessionBinding } from "../consultant/identity.server";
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

  const retrieval = query && !queryTooLong ? forumRetrievalForRequest(context) : null;
  const session = retrieval && (retrieval.semanticEnabled || context.get(forumRetrievalPresentationEnabledContext))
    ? authSessionForRequest(context) : null;
  const binding = await consultantSessionBinding(session);
  const hybridAdmission = session && binding && query && !queryTooLong ? { actorId: session.user.id, binding } : undefined;
  const results = retrieval
    ? (await retrieval.lexicalSearch({ scope: "forum", query })).items
    : [];
  const registry = results.length > 0 ? (await registryForRequest(context)).registry : null;

  return data({
    locale: params.locale ?? "en",
    query,
    queryTooLong,
    ...(hybridAdmission ? { hybridAdmission } : {}),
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
