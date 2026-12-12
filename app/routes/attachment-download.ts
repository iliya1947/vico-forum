import type { RouterContextProvider } from "react-router";
import { authSessionForRequest } from "../auth/request-context";
import { AccountInactiveError, AccountMissingError, AccountStateUnavailableError } from "../../db/account-state";
import {
  privateAttachmentBucketContext,
  attachmentStoreForRequest,
} from "../forum/attachment-request-context";
import { AttachmentReadUnavailableError } from "../forum/attachment-r2";
import { ForumAttachmentDraftConflictError, InvalidForumAttachmentError, isForumAttachmentUuid,
  type ForumAttachmentMetadata } from "../../db/forum-attachments";
import { ForumAttachmentStorageUnavailableError } from "../../db/hyperdrive-forum-attachments";

function failure(status: number): Response {
  return new Response(null, {
    status,
    headers: { "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" },
  });
}

function disposition(name: string): string {
  const fallback = name.replace(/[^\x20-\x7e]|["\\]/gu, "_").slice(0, 180) || "attachment";
  const encoded = encodeURIComponent(name).replace(/[!'()*]/gu, (char) =>
    "%" + char.charCodeAt(0).toString(16).toUpperCase());
  return `attachment; filename="${fallback}"; filename*=UTF-8''${encoded}`;
}

export async function loader({ request, params, context }: {
  request: Request;
  params: { attachmentId?: string };
  context: RouterContextProvider;
}): Promise<Response> {
  const attachmentId = params.attachmentId ?? "";
  if (!isForumAttachmentUuid(attachmentId)) return failure(404);
  const query = new URL(request.url).searchParams;
  const postId = query.get("post");
  const draftId = query.get("operation");
  const contextKey = query.get("context");
  const view = query.get("view");
  if (view !== null && view !== "inline" && view !== "text") return failure(400);
  if ((postId !== null) === (draftId !== null) || (postId !== null && contextKey !== null)) {
    return failure(400);
  }
  let attachment;
  try {
    const store = attachmentStoreForRequest(context);
    if (postId !== null) {
      attachment = await store.readPublishedAttachment(postId, attachmentId);
    } else {
      const owner = authSessionForRequest(context)?.user.id;
      if (!owner) return failure(401);
      if (!contextKey || !draftId) return failure(400);
      attachment = await store.readDraftAttachment(owner, contextKey, draftId, attachmentId);
    }
  } catch (error) {
    if (error instanceof AccountInactiveError || error instanceof AccountMissingError) return failure(401);
    if (error instanceof InvalidForumAttachmentError || error instanceof ForumAttachmentDraftConflictError) return failure(404);
    if (error instanceof AccountStateUnavailableError || error instanceof ForumAttachmentStorageUnavailableError) return failure(503);
    throw error;
  }
  if (!attachment) return failure(404);
  return deliverAttachment(context,attachment,view);
}

/** Shared download/inline/text policy for the public and independently authorized private path. */
export async function deliverAttachment(
  context: RouterContextProvider, attachment: Pick<ForumAttachmentMetadata, "objectKey" | "byteSize" | "fileName" | "detectedType">,
  view: string | null, delivery: "ordinary" | "protected" = "ordinary",
): Promise<Response> {
  try {
    // Restrict inline rendering to signatures verified by the upload gate.
    // Source, SVG and HTML remain inert plain-text previews by explicit user action.
    const rasterMimes: Record<string, string> = {
      png: "image/png", jpeg: "image/jpeg", gif: "image/gif", webp: "image/webp",
    };
    const raster = view === "inline" ? rasterMimes[attachment.detectedType] : undefined;
    const textPreview = view === "text" && attachment.detectedType === "text"
      && attachment.byteSize <= 1_000_000;
    if (view && !raster && !textPreview) return failure(404);
    const bucket = context.get(privateAttachmentBucketContext);
    if (!bucket) return failure(503);
    const key = attachment.objectKey;
    const range = { offset: 0, length: attachment.byteSize };
    let object;
    try {
      object = await bucket.get(key, { range });
    } catch (error) {
      if (error instanceof AttachmentReadUnavailableError) return failure(503);
      throw error;
    }
    if (!object?.body) return failure(503);
    if (object.size !== attachment.byteSize) {
      void object.body.cancel().catch(() => {});
      return failure(503);
    }
    return new Response(object.body, {
      status: 200,
      headers: {
        "Content-Type": raster ?? (textPreview ? "text/plain; charset=utf-8" : "application/octet-stream"),
        "Content-Disposition": raster || textPreview ? "inline" : disposition(attachment.fileName),
        "Content-Security-Policy": "sandbox",
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    if (delivery === "ordinary") return failure(503);
    console.error("Unexpected protected attachment delivery failure");
    return failure(500);
  }
}
