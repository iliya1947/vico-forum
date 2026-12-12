import { localizedRouteTitle, type RouteTitleMetaArgs } from "../localization/route-title";
import {DiscoveryPager,DISCOVERY_PAGE_SIZE,discoveryPage,discoveryWindow} from "../forum/discovery-page";
import { forumReadLoader } from "../forum/read-availability.server";
import { DELETED_USER_NAME } from "../../db/public-identity";
import { data, useLoaderData, type RouterContextProvider, type HeadersArgs } from "react-router";

import { forumReaderForRequest } from "../forum/request-context";
import { registryForRequest } from "../localization/request-context";
import { ForumRouteError } from "../forum/ui";
import { TagView } from "../forum/views";

export function meta({ matches }: RouteTitleMetaArgs = { matches: [] }) {
  const data = matches.find(match => match?.id === "routes/tag")?.loaderData as
    { page?: { tag?: { name?: unknown } } } | undefined;
  const tag = data?.page?.tag?.name;
  return typeof tag === "string"
    ? localizedRouteTitle(matches, "tagTopicsHeading", { tag })
    : localizedRouteTitle(matches, "tagsHeading");
}

/** Visibility can change between requests; do not cache public tag discovery or errors. */
export function headers({ parentHeaders }: HeadersArgs): Headers {
  const result = new Headers(parentHeaders);
  result.set("Cache-Control", "no-store");
  return result;
}

export const loader = forumReadLoader(async function loader({ params, context, request }: {
  params: { locale?: string; tagKey?: string };
  context: RouterContextProvider;
  request?: Request;
}) {
  const routePage=discoveryPage(request);
  const page = await forumReaderForRequest(context).readTag(params.tagKey ?? "", discoveryWindow(routePage));
  if (!page) throw new Response("Not Found", { status: 404 });
  const registry = page.topics.length > 0 ? (await registryForRequest(context)).registry : null;
  return data({
    routePage,more:page.topics.length>DISCOVERY_PAGE_SIZE,
    locale: params.locale ?? "en",
    page: {
      tag: page.tag,
      topics: page.topics.slice(0,DISCOVERY_PAGE_SIZE).map(({
        id, title, sourceLocale, authorName, authorIdentityKind, postCount, createdAt, section, category, tags,
      }) => ({
        id, title, sourceLocale,
        titleDirection: sourceLocale === "und"
          ? ("auto" as const)
          : (registry?.find(sourceLocale)?.locale.direction ?? ("auto" as const)),
        authorName: authorIdentityKind === "deleted" ? DELETED_USER_NAME : authorName,
        ...(authorIdentityKind === "deleted" ? { authorIdentityKind } : {}),
        postCount, createdAt, section, category, tags,
      })),
    },
  }, { headers: { "Cache-Control": "no-store" } });
});

export default function TagRoute() {
  const data = useLoaderData<typeof loader>();
  return <TagView {...data} pagination={<DiscoveryPager page={data.routePage} more={data.more}/>} />;
}

export const ErrorBoundary = ForumRouteError;
