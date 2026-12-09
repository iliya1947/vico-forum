import { localizedRouteTitle, type RouteTitleMetaArgs } from "../localization/route-title";
import {DiscoveryPager,DISCOVERY_PAGE_SIZE,discoveryPage,discoveryWindow} from "../forum/discovery-page";
import { forumReadLoader } from "../forum/read-availability.server";
import { data, useLoaderData, type RouterContextProvider, type HeadersArgs } from "react-router";

import { forumReaderForRequest } from "../forum/request-context";
import { ForumRouteError } from "../forum/ui";
import { TagsView } from "../forum/views";

export function meta({ matches }: RouteTitleMetaArgs = { matches: [] }) {
  return localizedRouteTitle(matches, "tagsHeading");
}

/** Visibility can change between requests; do not cache public tag discovery or errors. */
export function headers({ parentHeaders }: HeadersArgs): Headers {
  const result = new Headers(parentHeaders);
  result.set("Cache-Control", "no-store");
  return result;
}

export const loader = forumReadLoader(async function loader({ params, context, request }: {
  params: { locale?: string };
  context: RouterContextProvider;
  request?: Request;
}) {
  const routePage=discoveryPage(request);
  const tags=await forumReaderForRequest(context).readTags(discoveryWindow(routePage));
  return data({
    routePage,more:tags.length>DISCOVERY_PAGE_SIZE,
    locale: params.locale ?? "en",
    tags: tags.slice(0,DISCOVERY_PAGE_SIZE),
  }, { headers: { "Cache-Control": "no-store" } });
});

export default function TagsRoute() {
  const data = useLoaderData<typeof loader>();
  return <TagsView {...data} pagination={<DiscoveryPager page={data.routePage} more={data.more}/>} />;
}

export const ErrorBoundary = ForumRouteError;
