import { localizedRouteTitle, type RouteTitleMetaArgs } from "../localization/route-title";
import {DiscoveryPager,DISCOVERY_PAGE_SIZE,discoveryPage,discoveryWindow} from "../forum/discovery-page";
import { forumReadLoader } from "../forum/read-availability.server";
import { DELETED_USER_NAME } from "../../db/public-identity";
import { data, useLoaderData, type RouterContextProvider, type HeadersArgs } from "react-router";

import { forumReaderForRequest } from "../forum/request-context";
import { registryForRequest } from "../localization/request-context";
import { ForumRouteError } from "../forum/ui";
import { UnansweredView } from "../forum/views";

export function meta({ matches }: RouteTitleMetaArgs = { matches: [] }) {
  return localizedRouteTitle(matches, "unansweredHeading");
}

/** Hide/Restore changes this public listing immediately, including error results. */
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
  const topics = await forumReaderForRequest(context).readUnanswered(discoveryWindow(routePage));
  const registry = topics.length > 0 ? (await registryForRequest(context)).registry : null;
  return data({
    routePage,more:topics.length>DISCOVERY_PAGE_SIZE,
    locale: params.locale ?? "en",
    topics: topics.slice(0,DISCOVERY_PAGE_SIZE).map(({ id, title, sourceLocale, authorName, authorIdentityKind, section, category }) => ({
      id,
      title,
      sourceLocale,
      titleDirection: sourceLocale === "und"
        ? ("auto" as const)
        : (registry?.find(sourceLocale)?.locale.direction ?? ("auto" as const)),
      authorName: authorIdentityKind === "deleted" ? DELETED_USER_NAME : authorName,
      ...(authorIdentityKind === "deleted" ? { authorIdentityKind } : {}),
      section,
      category,
    })),
  }, { headers: { "Cache-Control": "no-store" } });
});

export default function UnansweredRoute() {
  const data = useLoaderData<typeof loader>();
  return <UnansweredView {...data} pagination={<DiscoveryPager page={data.routePage} more={data.more}/>} />;
}

export const ErrorBoundary = ForumRouteError;
