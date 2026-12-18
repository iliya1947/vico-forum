import { ForumAttachmentDisplay } from "./attachment-presentation";
import { useEffect, useRef, useState, type ClipboardEvent, type DragEvent } from "react";
import { useCommonTranslation } from "../localization/common-translation-context";
import type { UiKey } from "../localization/catalog";
export interface DraftAttachment {
    id: string;
    fileName: string;
    detectedType: string;
    responseMime: string;
    byteSize: number;
    verificationStatus: "type-checked";
}
type UploadStatus = "uploading" | "selecting" | "stored" | "error" | "removing";
type UploadEntry = {
    id: string;
    draftId: string;
    fileName: string;
    byteSize: number;
    status: UploadStatus;
    progress: number | null;
    file: File | null;
    attachment: DraftAttachment | null;
    error: string | null;
    retryAfterSeconds?: number;
    removeError: boolean;
    retrySourceBlocked?: boolean;
    publishedUrl: string | null;
};
export type AttachmentCancellationOutcome = "not-needed" | "confirmed" | "unconfirmed";
export type AddInlineImage = (id: string, name: string) => void;

interface Props {
    ownerId: string | null;
    contextKey?: string;
    disabled: boolean;
    allowNewUploads?: boolean;
    publishedAttachments?: readonly {
        id: string;
        url: string;
        fileName: string;
        byteSize: number;
        detectedType: string;
    }[];
    insertImageBatch(admit: (add: AddInlineImage) => void): void;
    excludedAttachments?: readonly string[];
    removeImage(id: string, recoverable: boolean): void;
    replaceImage(oldId: string, newId: string): boolean;
}
function encoded(value: string): string {
    return encodeURIComponent(value);
}
function fallbackClipboardName(file: File): string {
    if (file.name.trim())
        return file.name;
    const extension = file.type === "image/jpeg" ? "jpg"
        : file.type === "image/gif" ? "gif"
            : file.type === "image/webp" ? "webp"
                : "png";
    return `pasted-image-${Date.now()}.${extension}`;
}
function uploadErrorKey(reason: string | null): UiKey<"common"> {
    if (reason === "gone")
        return "editorAttachmentErrorUnavailable";
    if (reason === "too-large")
        return "editorAttachmentErrorTooLarge";
    if (reason === "empty")
        return "editorAttachmentErrorEmpty";
    if (reason === "invalid-name")
        return "editorAttachmentErrorName";
    if (reason === "forbidden-extension"
        || reason === "forbidden-mime"
        || reason === "executable-signature")
        return "editorAttachmentErrorUnsafe";
    if (reason === "signature-mismatch"
        || reason === "mime-mismatch"
        || reason === "binary-content"
        || reason === "insufficient-evidence"
        || reason === "invalid-structure")
        return "editorAttachmentErrorType";
    if (reason === "unsupported-extension")
        return "editorAttachmentErrorUnsupported";
    if (reason === "unauthenticated")
        return "editorAttachmentErrorUnauthenticated";
    if (reason === "forbidden")
        return "editorAttachmentErrorForbidden";
    if (reason === "notFound")
        return "editorAttachmentErrorContext";
    if (reason === "unavailable")
        return "editorAttachmentErrorUnavailable";
    if (reason === "rateLimited")
        return "editorAttachmentErrorRateLimited";
    return "editorAttachmentErrorGeneric";
}
function parseJson(text: string): Record<string, unknown> | null {
    try {
        const value = JSON.parse(text);
        return value && typeof value === "object" ? value as Record<string, unknown> : null;
    }
    catch {
        return null;
    }
}
function storedAttachment(value: unknown): DraftAttachment | null {
    if (!value || typeof value !== "object")
        return null;
    const item = value as Record<string, unknown>;
    if (typeof item.id !== "string"
        || typeof item.fileName !== "string"
        || typeof item.detectedType !== "string"
        || typeof item.responseMime !== "string"
        || typeof item.byteSize !== "number"
        || item.verificationStatus !== "type-checked")
        return null;
    return {
        id: item.id,
        fileName: item.fileName,
        detectedType: item.detectedType,
        responseMime: item.responseMime,
        byteSize: item.byteSize,
        verificationStatus: "type-checked",
    };
}
function restoredEntry(attachment: DraftAttachment, draftId: string, publishedUrl: string | null = null): UploadEntry {
    return {
        id: attachment.id,
        draftId,
        fileName: attachment.fileName,
        byteSize: attachment.byteSize,
        status: "stored",
        progress: 100,
        file: null,
        attachment,
        error: null,
        removeError: false,
        publishedUrl,
    };
}
function likelySecretFile(name: string): boolean {
    const lower = name.trim().toLowerCase();
    return lower === ".env" || lower.startsWith(".env.");
}
export function useEditorAttachments({ ownerId, contextKey, disabled, allowNewUploads = true, publishedAttachments = [], excludedAttachments, insertImageBatch, removeImage, replaceImage }: Props) {
    const { t, i18n } = useCommonTranslation();
    const [draftId, setOperationId] = useState("");
    const [entries, setEntries] = useState<UploadEntry[]>([]);
    const [publicationWarning, setPublicationWarning] = useState(false);
    const callbacksRef = useRef({ insertImageBatch, removeImage, replaceImage });
    callbacksRef.current = { insertImageBatch, removeImage, replaceImage };
    const identity = JSON.stringify([ownerId, contextKey, draftId]);
    const identityRef = useRef(identity);
    identityRef.current = identity;
    const requestsRef = useRef(new Map<string, XMLHttpRequest>());
    const retiredOperationRef = useRef<string | null>(null);
    const publicationAttemptedRef = useRef(false);
    const publicationOutcomeUnknownRef = useRef(false);
    // Removed in-flight requests may still finish on the server, but their callbacks
    // must not affect the mounted selection or published-edit operation.
    const ignoredRequestsRef = useRef(new WeakSet<XMLHttpRequest>());
    const previousScope = useRef(JSON.stringify([ownerId, contextKey]));
    const headers = {
        "X-Vico-Editor-Context": encoded(contextKey ?? ""),
        "X-Vico-Operation-Id": draftId,
        "X-Vico-Expected-User-Id": encoded(ownerId ?? ""),
    };
    function initialEntries(): UploadEntry[] {
        return publishedAttachments.map((file) => restoredEntry({ ...file, responseMime: "application/octet-stream", verificationStatus: "type-checked" }, draftId, file.url));
    }
    const [initialized, setInitialized] = useState(false);
    useEffect(() => {
        const scope = JSON.stringify([ownerId, contextKey]);
        if (!initialized || previousScope.current !== scope) {
            previousScope.current = scope;
            retiredOperationRef.current = null;
            publicationAttemptedRef.current = false;
            publicationOutcomeUnknownRef.current = false;
            setEntries(initialEntries());
            setInitialized(true);
            setOperationId(crypto.randomUUID());
        }
    }, [ownerId, contextKey, initialized]);
    useEffect(() => {
        identityRef.current = identity;
        const requests = requestsRef.current;
        return () => {
            if (identityRef.current === identity) identityRef.current = "";
            for (const request of requests.values()) request.abort();
            requests.clear();
        };
    }, [identity]);
    const attachmentUrl = (entry: UploadEntry) => entry.publishedUrl
        ?? `/api/attachments/file/${encoded(entry.id)}?operation=${encoded(entry.draftId)}&context=${encoded(contextKey ?? "")}`;
    const canAdd = !!ownerId && !!contextKey && initialized && !disabled && allowNewUploads;
    const selected = entries.filter(entry => !excludedAttachments?.includes(entry.id));
    const hasUnsettled = selected.some((entry) => entry.status !== "stored");
    const publicationOutcomeUnknown = publicationOutcomeUnknownRef.current;
    const blocking = !!contextKey && (!initialized || hasUnsettled
        || publicationOutcomeUnknown || retiredOperationRef.current === draftId);
    const selectedIds = selected.filter((entry) => entry.status === "stored" && entry.publishedUrl === null).map((entry) => entry.id).sort();
    const retainedAttachmentIds = selected.filter((entry) => entry.status === "stored" && entry.publishedUrl !== null).map((entry) => entry.id).sort();
    function setEntry(id: string, update: (entry: UploadEntry) => UploadEntry) {
        setEntries((current) => current.map((entry) => entry.id === id ? update(entry) : entry));
    }
    function reset() {
        publicationAttemptedRef.current = false;
        publicationOutcomeUnknownRef.current = false;
        freshOperation();
        setEntries(initialEntries());
        setPublicationWarning(false);
    }
    function freshOperation() {
        const next = crypto.randomUUID();
        retiredOperationRef.current = null;
        identityRef.current = JSON.stringify([ownerId, contextKey, next]);
        const retiredRequests = requestsRef.current;
        // The old effect cleanup must not abort a Retry started before the new render.
        requestsRef.current = new Map();
        for (const request of retiredRequests.values()) request.abort();
        retiredRequests.clear();
        setOperationId(next);
        return next;
    }
    function rebasePublishedAttachments(completedOperationId?: string) {
        if (!initialized) return false;
        const publishedIds = new Set(publishedAttachments.map(file => file.id));
        const baseline = initialEntries();
        const restart = (!!completedOperationId && completedOperationId === draftId)
            || retiredOperationRef.current === draftId;
        publicationAttemptedRef.current = false;
        publicationOutcomeUnknownRef.current = false;
        const operation = restart ? freshOperation() : draftId;
        // An ACK-lost upload can already be published. It is retained exactly once.
        // Other uploads from a completed operation keep their File for explicit Retry.
        setEntries(current => [...baseline, ...current.filter(entry => entry.publishedUrl === null && !publishedIds.has(entry.id))
            .filter(entry => entry.draftId === operation || !excludedAttachments?.includes(entry.id))
            .map(entry => entry.draftId !== operation ? { ...entry, status: "error" as const, progress: null, error: "unavailable" } : entry)]);
        return true;
    }
    async function cancel(): Promise<AttachmentCancellationOutcome> {
        // The editor may close immediately. Only a typed acknowledgement confirms
        // closing the previous operation; it says nothing about physical cleanup.
        const operationHeaders = headers;
        reset();
        if (!ownerId || !contextKey || !draftId) return "not-needed";
        const controller = new AbortController();
        const timeout = window.setTimeout(() => controller.abort(), 15_000);
        try {
            const response = await fetch("/api/attachments", {
                method: "DELETE", credentials: "same-origin", headers: operationHeaders, signal: controller.signal,
            });
            if (!response.ok) return "unconfirmed";
            const result = parseJson(await response.text());
            return result?.outcome === "cancelled" ? "confirmed" : "unconfirmed";
        } catch { return "unconfirmed"; }
        finally { window.clearTimeout(timeout); }
    }
    function retireOperation(operationId: string) {
        retiredOperationRef.current = operationId;
        // A retired operation alone does not prove whether a previous Publish committed.
        if (publicationAttemptedRef.current) publicationOutcomeUnknownRef.current = true;
        // Every staged reference from this operation is unusable, even when its own upload succeeded.
        for (const request of requestsRef.current.values()) {
            ignoredRequestsRef.current.add(request);
            request.abort();
        }
        requestsRef.current.clear();
        setEntries(current => current.map(entry => entry.publishedUrl === null && entry.draftId === operationId
            ? { ...entry, status: "error", progress: null, error: "gone" } : entry));
    }
    function startUpload(file: File, stableId: string = crypto.randomUUID(), replaceId?: string, operationId = draftId, addInline?: AddInlineImage) {
        if (!canAdd)
            return;
        const namedFile = file.name.trim() ? file : new File([file], fallbackClipboardName(file), { type: file.type });
        if (!replaceId && likelySecretFile(namedFile.name) && !window.confirm(t("editorAttachmentSecretWarning")))
            return;
        const identityAtStart = JSON.stringify([ownerId, contextKey, operationId]);
        const entry: UploadEntry = { id: stableId, draftId: operationId, fileName: namedFile.name, byteSize: namedFile.size,
            status: "uploading", progress: 0, file: namedFile, attachment: null, error: null, removeError: false, publishedUrl: null };
        if (replaceId) {
            setEntry(replaceId, () => entry);
        } else {
            setEntries((current) => [...current, entry]);
        }
        setPublicationWarning(false);
        if (!replaceId && namedFile.type.startsWith("image/"))
            addInline?.(stableId, namedFile.name);
        const request = new XMLHttpRequest();
        const requests = requestsRef.current;
        requests.set(stableId, request);
        const forgetRequest = () => {
            if (requests.get(stableId) === request) requests.delete(stableId);
        };
        const active = () => identityRef.current === identityAtStart
            && !ignoredRequestsRef.current.has(request);
        request.upload.onprogress = (event) => {
            if (active() && event.lengthComputable)
                setEntry(stableId, (current) => ({ ...current, progress: Math.round(event.loaded / event.total * 100) }));
        };
        request.onload = () => {
            forgetRequest();
            if (!active())
                return;
            const payload = parseJson(request.responseText), attachment = storedAttachment(payload?.attachment);
            if (request.status === 201 && payload?.outcome === "stored" && attachment) {
                setEntry(stableId, () => ({ ...restoredEntry(attachment, operationId), file: namedFile }));
                return;
            }
            const rateLimited = request.status === 429 && payload?.error === "rateLimited";
            const retryAfter = rateLimited ? request.getResponseHeader("Retry-After") : null;
            const retryAfterSeconds = retryAfter && /^[1-9][0-9]?$/.test(retryAfter) && Number(retryAfter) <= 60
                ? Number(retryAfter) : undefined;
            setEntry(stableId, (current) => ({ ...current, status: "error", progress: null, retryAfterSeconds,
                error: rateLimited ? "rateLimited" : typeof payload?.reason === "string" && payload.reason !== "rateLimited"
                    ? payload.reason : typeof payload?.error === "string" && payload.error !== "rateLimited" ? payload.error : "unavailable" }));
            if (request.status === 410 && payload?.error === "gone") retireOperation(operationId);
        };
        const failure = () => { forgetRequest(); if (active())
            setEntry(stableId, (current) => ({ ...current, status: "error", progress: null, error: "unavailable" })); };
        request.onerror = failure;
        request.onabort = failure;
        request.open("POST", "/api/attachments");
        request.responseType = "text";
        request.setRequestHeader("Content-Type", namedFile.type || "application/octet-stream");
        request.setRequestHeader("X-Vico-Attachment-Id", stableId);
        request.setRequestHeader("X-Vico-Attachment-Name", encoded(namedFile.name));
        request.setRequestHeader("X-Vico-Attachment-Size", String(namedFile.size));
        request.setRequestHeader("X-Vico-Editor-Context", encoded(contextKey ?? ""));
        request.setRequestHeader("X-Vico-Operation-Id", operationId);
        request.setRequestHeader("X-Vico-Expected-User-Id", encoded(ownerId ?? ""));
        request.send(namedFile);
    }
    function addFiles(files: FileList | readonly File[]) {
        if (!canAdd) return;
        const operationId = retiredOperationRef.current === draftId && files.length ? freshOperation() : draftId;
        callbacksRef.current.insertImageBatch(add => {
            for (const file of Array.from(files)) startUpload(file, undefined, undefined, operationId, add);
        });
    }
    function retry(entry: UploadEntry) {
        if (!entry.file || !canAdd) return;
        const restart = retiredOperationRef.current === draftId;
        const nextId = restart || entry.draftId !== draftId ? crypto.randomUUID() : entry.id;
        // Check all history before rotating an operation, replacing a file row or sending bytes.
        if (nextId !== entry.id && !callbacksRef.current.replaceImage(entry.id, nextId)) {
            setEntry(entry.id, current => ({ ...current, retrySourceBlocked: true }));
            return;
        }
        startUpload(entry.file, nextId, entry.id, restart ? freshOperation() : draftId);
    }
    function remove(entry: UploadEntry) {
        if (disabled) return;
        const request = requestsRef.current.get(entry.id);
        if (request) ignoredRequestsRef.current.add(request);
        // Keep successfully stored entries in the current editor operation for Undo.
        // Pending or failed entries cannot become available through Markdown history alone.
        const recoverable = entry.status === "stored";
        callbacksRef.current.removeImage(entry.id, recoverable);
        if (recoverable) return;
        // Excluded entries belong to Undo, not to the operation's current selection.
        if (retiredOperationRef.current === draftId && !publicationOutcomeUnknownRef.current
            && !selected.some(item => item.id !== entry.id && item.publishedUrl === null)) freshOperation();
        setEntries(current => current.filter(item => item.id !== entry.id));
    }
    function handleDrop(event: DragEvent<HTMLElement>) { if (event.dataTransfer.files.length) {
        event.preventDefault();
        event.stopPropagation();
        addFiles(event.dataTransfer.files);
    } }
    function handleDragOver(event: DragEvent<HTMLElement>) { if (event.dataTransfer.types.includes("Files"))
        event.preventDefault(); }
    function handlePaste(event: ClipboardEvent<HTMLElement>) {
        const files = Array.from(event.clipboardData?.files ?? []).filter(file => file.type.startsWith("image/"));
        if (files.length) {
            event.preventDefault();
            event.stopPropagation();
            addFiles(files);
        }
    }
    const number = new Intl.NumberFormat(i18n.language, { maximumFractionDigits: 1 });
    function formattedBytes(bytes: number): string {
        if (bytes < 1024)
            return t("editorAttachmentBytes", { count: bytes });
        if (bytes < 1024 * 1024) {
            return t("editorAttachmentKilobytes", { size: number.format(bytes / 1024) });
        }
        return t("editorAttachmentMegabytes", { size: number.format(bytes / (1024 * 1024)) });
    }
    const lifecycleMessage = publicationOutcomeUnknown
        ? <p className="markdown-editor-attachment-error" role="alert">{t("editorAttachmentPublicationOutcomeUnknown")}</p>
        : null;
    const controls = contextKey ? (<div className="markdown-editor-attachment-controls">
        <label className={"markdown-editor-attach-button" + (!canAdd ? " is-disabled" : "")}>
          <input type="file" multiple aria-label={t("editorAttach")} disabled={!canAdd} onChange={(event) => {
            if (event.currentTarget.files)
                addFiles(event.currentTarget.files);
            event.currentTarget.value = "";
        }}/>
          <span aria-hidden="true">📎</span>
          <span>{t("editorAttach")}</span>
        </label>
        <span className="markdown-editor-attachment-hint">{t("editorAttachmentDropHint")}</span>
      </div>) : null;
    const details = contextKey && (lifecycleMessage || entries.length > 0 || publicationWarning) ? (<section className="markdown-editor-attachments" aria-label={t("editorAttachments")}>
      {lifecycleMessage}
      {selected.length > 0 ? (<ul className="markdown-editor-attachment-list">
          {selected.map((entry) => (<li key={entry.id} className={"markdown-editor-attachment is-" + entry.status}>
              <div className="markdown-editor-attachment-copy">
                <strong dir="auto">{entry.fileName}</strong>
                <span>{formattedBytes(entry.byteSize)}</span>
                {entry.status === "uploading" || entry.status === "selecting" ? (<span>
                    {entry.progress === null
                        ? t("editorAttachmentUploading")
                        : t("editorAttachmentUploadingProgress", { progress: entry.progress })}
                  </span>) : entry.status === "stored" ? (<span>{t("editorAttachmentUploaded")}</span>) : entry.status === "removing" ? (<span>{t("editorAttachmentRemoving")}</span>) : (<span className="is-error">{entry.retrySourceBlocked ? t("editorAttachmentRetrySourceBlocked") : entry.error === "rateLimited" && entry.retryAfterSeconds !== undefined
                    ? t("editorAttachmentErrorRateLimitedTimed", { seconds: entry.retryAfterSeconds })
                    : t(uploadErrorKey(entry.error))}</span>)}
                {entry.removeError ? (<span className="is-error">{t("editorAttachmentRemoveError")}</span>) : null}
              </div>
              {entry.status === "stored" && entry.attachment && contextKey ? (<ForumAttachmentDisplay attachment={entry.attachment} url={attachmentUrl(entry)} deferImage compact/>) : null}
              <div className="markdown-editor-attachment-actions">
                {entry.status === "error" ? (<button type="button" disabled={disabled || !allowNewUploads} onClick={() => retry(entry)}>
                    {t("editorAttachmentRetry")}
                  </button>) : null}
                {entry.status !== "removing" ? (<button type="button" disabled={disabled} onClick={() => void remove(entry)}>
                      {t("editorAttachmentRemove")}
                    </button>) : null}
              </div>
              {entry.status === "uploading" && entry.progress !== null ? (<progress value={entry.progress} max={100} aria-label={t("editorAttachmentProgress", { file: entry.fileName })}/>) : null}
            </li>))}
        </ul>) : null}

      {publicationWarning && blocking ? (<p className="markdown-editor-attachment-error" role="alert">
          {t(hasUnsettled
                ? "editorAttachmentPublicationBlocked"
                : "editorAttachmentPublicationUnavailable")}
        </p>) : null}
    </section>) : null;
    return {
        blocking,
        operationId: draftId,
        canReplayPublication() {
            return identityRef.current === identity && retiredOperationRef.current !== draftId
                && !publicationOutcomeUnknownRef.current;
        },
        markPublicationStarted() { publicationAttemptedRef.current = true; },
        selectedAttachmentIds: selectedIds,
        retainedAttachmentIds,
        cancel,
        reset,
        rebasePublishedAttachments,
        previewAttachments: selected.filter((entry) => entry.status === "stored" && entry.attachment && contextKey)
            .map((entry) => ({
            id: entry.id,
            fileName: entry.fileName,
            byteSize: entry.byteSize,
            detectedType: entry.attachment!.detectedType,
            url: attachmentUrl(entry),
        })),
        controls,
        details,
        element: <>{controls}{details}</>,
        handleDrop,
        handleDragOver,
        handlePaste,
        markPublicationAttempt() {
            if (blocking)
                setPublicationWarning(true);
        },
    };
}
