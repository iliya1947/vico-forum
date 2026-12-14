import { localizedRouteTitle, type RouteTitleMetaArgs } from "../localization/route-title";
import {strictPageQuery} from "../complaints/page-query";
import { data, redirect, replace, useActionData, useLoaderData, type RouterContextProvider } from "react-router";

import { authSessionForRequest } from "../auth/request-context";
import { forumReaderForRequest } from "../forum/request-context";
import { forumNotificationsPath, forumPostPath } from "../forum/paths";
import { forumMutationGuard, mutationFailure, runForumMutation, type ForumMutationError } from "../forum/mutations.server";
import { ForumRouteError } from "../forum/ui";
import { NotificationsView } from "../forum/views";
import { useOwnerSnapshot } from "../super-admin/owner-snapshot";
import { ForumStorageUnavailableError } from "../../db/hyperdrive-forum";
import { DELETED_USER_NAME } from "../../db/public-identity";
import type { Route } from "./+types/notifications";
import { registryForRequest } from "../localization/request-context";
import { RegistryConnectionUnavailableError } from "../localization/persistent-registry";

export type NotificationOpenActionError = {
  operation: "notificationOpen";
  notificationId: string;
  error: ForumMutationError["error"];
};

export function headers(){return {"Cache-Control":"private, no-store"};}

export function meta({ matches }: RouteTitleMetaArgs = { matches: [] }) {
  return localizedRouteTitle(matches, "notifications");
}

export async function loader({ params, context, url }: {
  params: { locale?: string };
  context: RouterContextProvider;
  url?:URL;
}) {
  const session = authSessionForRequest(context);
  if (!session) throw new Response("Unauthorized", { status: 401 });

  try {
    // React Router's normalized URL excludes .data/_routes transport metadata.
    const query = url?.searchParams ?? new URLSearchParams();
    const page = strictPageQuery(query, ["page", "notice"]);
    const notice = query.get("notice");
    if (notice !== null && notice !== "unavailable") {
      throw new Response("Invalid notification notice", { status: 400, headers: headers() });
    }
    const result=await forumReaderForRequest(context).readNotifications(session.user.id,page);
    if (page > 0 && result.total > 0 && result.items.length === 0) {
      throw redirect(forumNotificationsPath(params.locale ?? "en"), { headers: headers() });
    }
    const registry=result.items.some(item=>!item.unavailable&&item.topicSourceLocale&&item.topicSourceLocale!=="und")
      ? await registryForRequest(context).then(value=>value.registry).catch(error=>{
        if(error instanceof RegistryConnectionUnavailableError)return undefined;
        throw error;
      }) : undefined;
    return {
      accountId: session.user.id,
      locale:params.locale??"en",page:result.page,total:result.total,hasMore:result.hasMore,
      openUnavailable: notice === "unavailable",
      notifications:result.items.map(notification=>{
        const unavailable=notification.unavailable===true;
        return {
          id: notification.id, kind: notification.kind,
          ...(unavailable ? {unavailable: true as const} : {}),
          actorName: unavailable ? null
            : notification.kind==="reply"||notification.kind==="mention"
              ? notification.actorIdentityKind==="deleted" ? DELETED_USER_NAME : notification.actorName
              : null,
          ...(!unavailable && notification.actorIdentityKind==="deleted" &&
              (notification.kind==="reply"||notification.kind==="mention")
            ? {actorIdentityKind:"deleted" as const} : {}),
          topicId: unavailable ? null : notification.topicId,
          topicTitle: unavailable ? null : notification.topicTitle,
          topicSourceLocale: unavailable||notification.topicSourceLocale==="und" ? null : notification.topicSourceLocale,
          topicTitleDirection: !unavailable&&notification.topicSourceLocale&&notification.topicSourceLocale!=="und"
            ? registry?.find(notification.topicSourceLocale)?.locale.direction??"auto" as const : "auto" as const,
          postId: unavailable ? null : notification.postId,
          ...("caseId" in notification ? {caseId:unavailable ? null : notification.caseId} : {}),
          ...("appealId" in notification ? {appealId:unavailable ? null : notification.appealId} : {}),
          createdAt:new Date(notification.createdAt).toISOString(),
          readAt:notification.readAt===null?null:new Date(notification.readAt).toISOString(),
        };
      }),
    };
  } catch (error) {
    if (error instanceof ForumStorageUnavailableError) {
      throw new Response("Unavailable", { status: 503 });
    }
    throw error;
  }
}

export async function clientLoader({ request, params, serverLoader }: Route.ClientLoaderArgs) {
  try {
    return await serverLoader();
  } catch (error) {
    const current = window.location;
    const url = new URL(request.url);
    // A POP has already moved browser history. A pending PUSH has not:
    // replacing on PUSH would overwrite the valid page we just left.
    if (url.pathname === current.pathname && url.search === current.search
      && error instanceof Response && error.status === 302
      && error.headers.get("Location") === forumNotificationsPath(params.locale ?? "en")) {
      throw replace(forumNotificationsPath(params.locale ?? "en"), { status: error.status, headers: error.headers });
    }
    throw error;
  }
}

export async function action({ request, params, context }: {
  request: Request;
  params: { locale?: string };
  context: RouterContextProvider;
}) {
  const locale = typeof params.locale === "string" && params.locale.trim() ? params.locale : undefined;
  if (!locale) return mutationFailure("invalid", 400);

  const denied=forumMutationGuard(request,context);
  if(denied)return denied;
  if(request.method!=="POST"||
    request.headers.get("content-type")?.split(";")[0].trim().toLowerCase()!=="application/x-www-form-urlencoded"||
    !request.body)return mutationFailure("invalid",400);

  const reader=request.body.getReader();
  const chunks:Uint8Array[]=[];let total=0;
  try{
    while(true){
      const part=await reader.read();
      if(part.done)break;
      total+=part.value.byteLength;
      if(total>4096){await reader.cancel();return mutationFailure("invalid",400);}
      chunks.push(part.value);
    }
  }catch{return mutationFailure("invalid",400);}
  finally{reader.releaseLock();}
  const bytes=new Uint8Array(total);let offset=0;
  for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.byteLength;}
  let form:URLSearchParams;
  try{form=new URLSearchParams(new TextDecoder("utf-8",{fatal:true}).decode(bytes));}
  catch{return mutationFailure("invalid",400);}
  if([...form.keys()].some(key=>!["intent","notificationId"].includes(key)||form.getAll(key).length!==1)||
    form.get("intent")!=="open"||!form.has("notificationId"))return mutationFailure("invalid",400);
  const notificationId=form.get("notificationId")!;
  if(!/^[a-zA-Z0-9_-]{1,128}$/.test(notificationId))return mutationFailure("invalid",400);

  const result = await runForumMutation(request, context, async (writer, userId) => {
    const target = await writer.markNotificationRead({ userId, notificationId });
    return target.kind==="unavailable" ? redirect(forumNotificationsPath(locale) + "?notice=unavailable", { headers: headers() }) : target.kind==="complaint-appeal-result" ? redirect(`/${encodeURIComponent(locale)}/complaints/${encodeURIComponent(target.caseId)}/result#appeal-${encodeURIComponent(target.appealId)}`,{headers:headers()}) : target.kind==="complaint-decision" ? redirect(`/${encodeURIComponent(locale)}/complaints/${encodeURIComponent(target.caseId)}/result`,{headers:headers()}) : redirect(
      forumPostPath(locale, target.topicId, target.postId),
      {headers:headers()},
    );
  });
  if (result instanceof Response) return result;
  return data<NotificationOpenActionError>(
    { operation: "notificationOpen", notificationId, error: result.data.error },
    result.init ?? undefined,
  );
}

export default function NotificationsRoute() {
  const data = useLoaderData<typeof loader>();
  const outcome = useActionData<typeof action>();
  if (!useOwnerSnapshot(data, data.accountId)) return null;
  const rowOutcome = outcome && "operation" in outcome && outcome.operation === "notificationOpen"
    ? outcome : undefined;
  const openError = rowOutcome && data.notifications.some(row => row.id === rowOutcome.notificationId)
    ? rowOutcome : undefined;
  return <NotificationsView key={data.accountId} {...data} openError={openError}
    pageError={outcome && !openError ? outcome.error : undefined} />;
}

export const ErrorBoundary = ForumRouteError;
