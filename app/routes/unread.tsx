import { localizedRouteTitle, type RouteTitleMetaArgs } from "../localization/route-title";
import {useOwnerSnapshot} from "../super-admin/owner-snapshot";
import {DiscoveryPager,DISCOVERY_PAGE_SIZE,discoveryPage,discoveryWindow} from "../forum/discovery-page";
import { data, useLoaderData, type RouterContextProvider } from "react-router";
import { DELETED_USER_NAME } from "../../db/public-identity";

import { authSessionForRequest } from "../auth/request-context";
import { forumReaderForRequest } from "../forum/request-context";
import { ForumRouteError } from "../forum/ui";
import { UnreadView } from "../forum/views";
import { ForumStorageUnavailableError } from "../../db/hyperdrive-forum";

export function meta({ matches }: RouteTitleMetaArgs = { matches: [] }) {
  return localizedRouteTitle(matches, "unreadHeading");
}

/** User-specific unread positions must never enter shared or browser caches. */
export function headers() { return { "Cache-Control": "private, no-store" }; }

export async function loader({ params, context, request }: {
  params: { locale?: string };
  context: RouterContextProvider;
  request?: Request;
}) {
  const session = authSessionForRequest(context);
  if (!session) throw new Response("Unauthorized", {
    status: 401, headers: { "Cache-Control": "private, no-store" },
  });

  try {
    const routePage=discoveryPage(request);
    const topics = await forumReaderForRequest(context).readUnreadForUser(session.user.id, discoveryWindow(routePage));
    return data({
    accountId:session.user.id,routePage,more:topics.length>DISCOVERY_PAGE_SIZE,
      locale: params.locale ?? "en",
      topics: topics.slice(0,DISCOVERY_PAGE_SIZE).map(({
        id, title, authorName, authorIdentityKind, state, firstUnreadPostId, latestPostId,
        unreadCount, activityAt, section, category,
      }) => ({
        id, title,
        authorName: authorIdentityKind === "deleted" ? DELETED_USER_NAME : authorName,
        ...(authorIdentityKind === "deleted" ? { authorIdentityKind } : {}),
        state, firstUnreadPostId, latestPostId, unreadCount, activityAt, section, category,
      })),
    }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    if (error instanceof ForumStorageUnavailableError) {
      throw new Response("Unavailable", {
        status: 503, headers: { "Cache-Control": "private, no-store" },
      });
    }
    throw error;
  }
}

export default function UnreadRoute() {
  const data = useLoaderData<typeof loader>();
  if (!useOwnerSnapshot(data,data.accountId)) return null;
  return <UnreadView {...data} pagination={<DiscoveryPager page={data.routePage} more={data.more}/>} />;
}

export const ErrorBoundary = ForumRouteError;
