import { createContext, useContext, useLayoutEffect, useState, type ReactNode } from "react";

export type AttachmentViewMode = "download" | "inline" | "text";
export type AttachmentReference =
  | { kind: "published"; attachmentId: string; postId: string }
  | { kind: "draft"; attachmentId: string; operationId: string; contextKey: string };

export type AttachmentUrlResolver = (
  reference: AttachmentReference,
  mode: AttachmentViewMode,
) => string | null;

/**
 * Shared, mode-aware native URL seam. Production remains the original guarded
 * HTTP download endpoint; only preview supplies a browser-local byte resolver.
 */
export function resolveAttachmentUrl(
  reference: AttachmentReference,
  mode: AttachmentViewMode,
): string {
  const base = "/api/attachments/file/" + encodeURIComponent(reference.attachmentId);
  const query = reference.kind === "published"
    ? "?post=" + encodeURIComponent(reference.postId)
    : "?operation=" + encodeURIComponent(reference.operationId)
      + "&context=" + encodeURIComponent(reference.contextKey);
  return base + query + (mode === "download" ? "" : "&view=" + mode);
}

export function publishedAttachmentReference(postId: string, attachmentId: string): PublishedAttachmentReference {
  return { kind: "published", postId, attachmentId };
}

export function draftAttachmentReference(
  operationId: string, contextKey: string, attachmentId: string,
): AttachmentReference {
  return { kind: "draft", operationId, contextKey, attachmentId };
}

/** Existing edit references arrive as published URLs; validate and recover identity. */
export function parseAttachmentReference(url: string): AttachmentReference {
  const parsed = new URL(url, "https://vico-attachment.invalid");
  if (parsed.origin !== "https://vico-attachment.invalid" || parsed.hash
    || parsed.pathname.split("/").length !== 5
    || !parsed.pathname.startsWith("/api/attachments/file/")) {
    throw new Error("Invalid published attachment reference");
  }
  const attachmentId = decodeURIComponent(parsed.pathname.slice("/api/attachments/file/".length));
  if (!attachmentId || attachmentId.includes("/") || parsed.searchParams.getAll("post").length !== 1
    || parsed.searchParams.size !== 1) {
    throw new Error("Invalid published attachment reference");
  }
  const postId = parsed.searchParams.get("post")!;
  return publishedAttachmentReference(postId, attachmentId);
}

export type DraftAttachmentReference = Extract<AttachmentReference, { kind: "draft" }>;
export type PublishedAttachmentReference = Extract<AttachmentReference, { kind: "published" }>;
interface AttachmentUrlLifetime<Reference extends AttachmentReference> {
  available(reference: Reference): boolean;
  acquire(reference: Reference, mode: AttachmentViewMode): { url: string; release(): void } | null;
}
export type DraftAttachmentUrlLifetime = AttachmentUrlLifetime<DraftAttachmentReference>;
export type PublishedAttachmentUrlLifetime = AttachmentUrlLifetime<PublishedAttachmentReference>;

const AttachmentUrlContext = createContext<{
  resolve: AttachmentUrlResolver;
  drafts?: DraftAttachmentUrlLifetime;
  published?: PublishedAttachmentUrlLifetime;
}>({ resolve: resolveAttachmentUrl });

export function AttachmentUrlProvider({ resolve, drafts, published, children }: {
  resolve: AttachmentUrlResolver;
  drafts?: DraftAttachmentUrlLifetime;
  published?: PublishedAttachmentUrlLifetime;
  children?: ReactNode;
}) {
  return <AttachmentUrlContext.Provider value={{ resolve, drafts, published }}>{children}</AttachmentUrlContext.Provider>;
}

export function useAttachmentUrlResolver(): AttachmentUrlResolver {
  return useContext(AttachmentUrlContext).resolve;
}

/** Production keeps synchronous native URLs (including SSR). Optional preview
 * lifetimes acquire only on commit, with a separate lease per consumer. */
export function useAttachmentUrl(reference: AttachmentReference | null, mode: AttachmentViewMode): string | null {
  const { resolve, drafts, published } = useContext(AttachmentUrlContext);
  const managed = reference?.kind === "draft" ? !!drafts : reference?.kind === "published" && !!published;
  const key = managed ? JSON.stringify(reference) : null;
  const available = reference?.kind === "draft" ? drafts?.available(reference)
    : reference?.kind === "published" ? published?.available(reference) : false;
  const [leased, setLeased] = useState<{ key: string; mode: AttachmentViewMode; url: string | null } | null>(null);
  useLayoutEffect(() => {
    if (!reference || !key || !available) return;
    const lease = reference.kind === "draft" ? drafts?.acquire(reference, mode) : published?.acquire(reference, mode);
    setLeased({ key, mode, url: lease?.url ?? null });
    return () => lease?.release();
  }, [drafts, published, key, mode, available]);
  if (managed) return available && leased?.key === key && leased.mode === mode ? leased.url : null;
  return reference ? resolve(reference, mode) : null;
}
