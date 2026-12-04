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

export function publishedAttachmentReference(postId: string, attachmentId: string): AttachmentReference {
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
export interface DraftAttachmentUrlLifetime {
  available(reference: DraftAttachmentReference): boolean;
  acquire(reference: DraftAttachmentReference, mode: AttachmentViewMode): { url: string; release(): void } | null;
}

const AttachmentUrlContext = createContext<{
  resolve: AttachmentUrlResolver;
  drafts?: DraftAttachmentUrlLifetime;
}>({ resolve: resolveAttachmentUrl });

export function AttachmentUrlProvider({ resolve, drafts, children }: {
  resolve: AttachmentUrlResolver;
  drafts?: DraftAttachmentUrlLifetime;
  children?: ReactNode;
}) {
  return <AttachmentUrlContext.Provider value={{ resolve, drafts }}>{children}</AttachmentUrlContext.Provider>;
}

export function useAttachmentUrlResolver(): AttachmentUrlResolver {
  return useContext(AttachmentUrlContext).resolve;
}

/** Production keeps synchronous native URLs (including SSR). The preview's
 * optional draft lifetime allocates only on commit and releases when the
 * final displayed reference disappears. A second consumer owns its own lease. */
export function useAttachmentUrl(reference: AttachmentReference | null, mode: AttachmentViewMode): string | null {
  const { resolve, drafts } = useContext(AttachmentUrlContext);
  const draft = reference?.kind === "draft" && drafts ? reference : null;
  const key = draft ? JSON.stringify(draft) : null;
  const available = !!draft && drafts!.available(draft);
  const [leased, setLeased] = useState<{ key: string; mode: AttachmentViewMode; url: string | null } | null>(null);
  useLayoutEffect(() => {
    if (!draft || !key || !available || !drafts) return;
    const lease = drafts.acquire(draft, mode);
    setLeased({ key, mode, url: lease?.url ?? null });
    return () => lease?.release();
  }, [drafts, key, mode, available]);
  if (draft) return available && leased?.key === key && leased.mode === mode ? leased.url : null;
  return reference ? resolve(reference, mode) : null;
}
