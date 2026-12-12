import { createContext, type RouterContextProvider } from "react-router";
import { authSessionForRequest } from "../auth/request-context";
import {
  HiddenQueueForbiddenError, HiddenQueueUnavailableError,
  type HiddenQueueQuery, type HiddenQueueReader, type HiddenInspectionTarget, type HiddenRevisionCursor,
} from "../../db/private-visibility-queue";

export const hiddenQueueContext = createContext<HiddenQueueReader>();
export const hiddenQueuePrivateHeaders = { "Cache-Control": "private, no-store" };

async function hiddenRead<T>(context: RouterContextProvider,
  read: (reader: HiddenQueueReader, actorId: string) => Promise<T>): Promise<T> {
  const session = authSessionForRequest(context);
  if (!session) throw new Response("Unauthorized", { status: 401, headers: hiddenQueuePrivateHeaders });
  try {
    return await read(context.get(hiddenQueueContext), session.user.id);
  } catch (error) {
    if (error instanceof HiddenQueueForbiddenError) {
      throw new Response("Forbidden", { status: 403, headers: hiddenQueuePrivateHeaders });
    }
    if (error instanceof HiddenQueueUnavailableError) {
      throw new Response("Unavailable", { status: 503, headers: hiddenQueuePrivateHeaders });
    }
    // Do not serialize a private reader exception or its data.
    console.error("Unexpected private visibility read failure");
    throw new Response("Internal Server Error", { status: 500, headers: hiddenQueuePrivateHeaders });
  }
}

export function readHiddenQueue(context: RouterContextProvider, query: HiddenQueueQuery) {
  return hiddenRead(context, (reader, actor) => reader.list(actor, query));
}

export function readHiddenInspection(context: RouterContextProvider, target: HiddenInspectionTarget) {
  return hiddenRead(context, (reader, actor) => reader.inspect(actor, target));
}

export function readHiddenPostRevisions(context: RouterContextProvider,
  target: Extract<HiddenInspectionTarget, { kind: "post" }>, before?: HiddenRevisionCursor) {
  return hiddenRead(context, (reader, actor) => reader.revisions(actor, target, before));
}

export function readHiddenAttachment(context: RouterContextProvider, topicId: string, postId: string, attachmentId: string) {
  return hiddenRead(context, (reader, actor) => reader.attachment(actor, topicId, postId, attachmentId));
}
