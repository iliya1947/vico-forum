import { localizedRouteTitle, type RouteTitleMetaArgs } from "../localization/route-title";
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

export async function loader({ params, context }: {
  params: { locale?: string };
  context: RouterContextProvider;
}) {
  const session = authSessionForRequest(context);
  if (!session) throw new Response("Unauthorized", {
    status: 401, headers: { "Cache-Control": "private, no-store" },
  });

  try {
    const topics = await forumReaderForRequest(context).readUnreadForUser(session.user.id);
    return data({
      locale: params.locale ?? "en",
      topics: topics.map(({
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
  return <UnreadView {...data} />;
}

export const ErrorBoundary = ForumRouteError;
