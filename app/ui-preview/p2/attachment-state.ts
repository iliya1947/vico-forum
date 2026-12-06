import type { ForumAttachmentMetadata, CreateDraftAttachmentInput, ForumAttachmentSecurityEvent } from "../../../db/forum-attachments";
import type { ForumAttachmentStore } from "../../../db/hyperdrive-forum-attachments";
import type { PrivateAttachmentBucket } from "../../forum/attachment-r2";
import { isFencedAttachmentKey, ATTACHMENT_UPLOAD_PREFIX } from "../../forum/attachment-storage-protocol";
import { isEditorDraftContextKey } from "../../../db/editor-draft-context";
import { isForumAttachmentUuid } from "../../../db/forum-attachment-id";
import { ForumAttachmentDraftConflictError, InvalidForumAttachmentError } from "../../../db/forum-attachment-errors";
import { ForumStateConflictError } from "../../../db/forum-errors";
import { AccountMissingError } from "../../../db/account-state-errors";
import { UserMeasureRestrictedError } from "../../../db/user-measures-error";
import type { PreviewRawBaseline } from "./raw-baseline";
import type { AttachmentReference } from "../../forum/attachment-url";

type Physical = { etag: string; bytes: Uint8Array | null };
type Journal = { ownerId: string; etag: string | null };
type Draft = { ownerId: string; contextKey: string; draftId: string; ids: Set<string> };
type Publication = {
  actorId: string; contextKey: string; draftId?: string;
  postId: string; attachmentIds?: readonly string[]; retainedAttachmentIds?: readonly string[];
};

const invalid = (): never => { throw new InvalidForumAttachmentError(); };
const conflict = (): never => { throw new ForumStateConflictError("invalid preview attachment publication"); };
const scopeKey = (owner: string, context: string, operation: string) =>
  JSON.stringify([owner, context, operation.toLowerCase()]);
const validScope = (owner: string, context: string, operation: string) =>
  Boolean(owner) && isEditorDraftContextKey(context) && isForumAttachmentUuid(operation);
const copyMetadata = (metadata: ForumAttachmentMetadata) => ({ ...metadata });
const mime = (type: string) => ({
  png: "image/png", jpeg: "image/jpeg", gif: "image/gif", webp: "image/webp",
  text: "text/plain",
} as Readonly<Record<string, string>>)[type] ?? "application/octet-stream";

/**
 * Controller-local test bytes and references. The production upload and
 * download handlers still own validation, response policy and request admission.
 * No durable storage, cleanup scheduler, SQL locks or R2 service simulation.
 */
export function createP2AttachmentState(baseline: PreviewRawBaseline, isPublicPost: (id: string) => boolean) {
  const physical = new Map<string, Physical>();
  const journal = new Map<string, Journal>();
  const metadata = new Map<string, ForumAttachmentMetadata>();
  const drafts = new Map<string, Draft>();
  const completed = new Set<string>();
  const published = new Map<string, Set<string>>();
  const retirementListeners = new Set<(postId: string, ids: readonly string[]) => void>();
  const events = new Map<string, ForumAttachmentSecurityEvent>();

  for (const ref of baseline.attachments) {
    const payload = baseline.domains.attachmentPayloads.find(row => row.attachmentId === ref.id);
    const post = baseline.posts.find(row => row.id === ref.postId);
    if (!payload || !post || !isForumAttachmentUuid(ref.id)) throw new Error("invalid preview attachment fixture");
    const id = ref.id.toLowerCase();
    const bytes = Uint8Array.from(atob(payload.bytesBase64), char => char.charCodeAt(0));
    if (bytes.byteLength !== ref.byteSize || bytes.byteLength !== payload.byteSize || !bytes.byteLength) {
      throw new Error("preview attachment payload length mismatch");
    }
    if (!metadata.has(id)) {
      const objectKey = ATTACHMENT_UPLOAD_PREFIX + crypto.randomUUID();
      physical.set(objectKey, { etag: "baseline", bytes });
      metadata.set(id, {
        id, objectKey, fileName: ref.fileName, declaredMime: mime(ref.detectedType),
        detectedType: ref.detectedType, responseMime: mime(ref.detectedType),
        byteSize: ref.byteSize, verificationStatus: "type-checked", createdAt: post.createdAt.toISOString(),
      });
    }
    const ids = published.get(post.id) ?? new Set<string>();
    ids.add(id);
    published.set(post.id, ids);
  }

  function liveDraft(owner: string, context: string, operation: string) {
    if (!validScope(owner, context, operation)) return invalid();
    const key = scopeKey(owner, context, operation);
    if (completed.has(key)) throw new ForumAttachmentDraftConflictError("gone");
    return drafts.get(key);
  }

  function lookup(id: string): ForumAttachmentMetadata {
    const row = metadata.get(id);
    if (!row) throw new Error("preview attachment reference has no metadata: " + id);
    return row;
  }

  function publishedAttachments(postId: string) {
    return [...(published.get(postId) ?? [])].map(id => copyMetadata(lookup(id)));
  }

  function publishedMetadata(postId: string, id: string) {
    return isPublicPost(postId) && published.get(postId)?.has(id) ? lookup(id) : null;
  }
  function draftMetadata(owner: string, context: string, operation: string, id: string) {
    return liveDraft(owner, context, operation)?.ids.has(id) ? lookup(id) : null;
  }

  /** Native presentation reads the same currently admitted references and
   * immutable bytes as the local download capability, not a second store. */
  function presentationAsset(reference: AttachmentReference, actorId: string | null) {
    if (!isForumAttachmentUuid(reference.attachmentId)) return null;
    const id = reference.attachmentId.toLowerCase();
    let row: ForumAttachmentMetadata | null;
    if (reference.kind === "published") row = publishedMetadata(reference.postId, id);
    else {
      if (!actorId || !validScope(actorId, reference.contextKey, reference.operationId)) return null;
      if (completed.has(scopeKey(actorId, reference.contextKey, reference.operationId))) return null;
      row = draftMetadata(actorId, reference.contextKey, reference.operationId, id);
    }
    if (!row || row.verificationStatus !== "type-checked") return null;
    const bytes = physical.get(row.objectKey)?.bytes;
    if (!bytes || bytes.byteLength !== row.byteSize) return null;
    return { reference, fileName: row.fileName, detectedType: row.detectedType, bytes: bytes.slice() };
  }

  function hasBytes(id: string) {
    const row = metadata.get(id);
    return Boolean(row && physical.get(row.objectKey)?.bytes?.byteLength === row.byteSize);
  }

  function selection(input: Publication): string[] {
    const selected = input.attachmentIds ?? [];
    if (!Array.isArray(selected) || selected.some(id => !isForumAttachmentUuid(id))) return conflict();
    const added = selected.map(id => id.toLowerCase());
    if (new Set(added).size !== added.length || (!input.draftId && added.length)) return conflict();
    const previous = [...(published.get(input.postId) ?? [])];
    const retained = (input.retainedAttachmentIds ?? previous).map(id => id.toLowerCase());
    if (new Set(retained).size !== retained.length || retained.some(id => !previous.includes(id))) return conflict();
    if (input.draftId) {
      let draft: Draft | undefined;
      try { draft = liveDraft(input.actorId, input.contextKey, input.draftId); }
      catch (error) {
        if (error instanceof ForumAttachmentDraftConflictError || error instanceof InvalidForumAttachmentError) return conflict();
        throw error;
      }
      if (added.some(id => !draft?.ids.has(id) || !hasBytes(id))) return conflict();
    }
    const ids = [...retained, ...added];
    if (new Set(ids).size !== ids.length || ids.some(id => !hasBytes(id))) return conflict();
    return ids;
  }

  /**
   * Called synchronously by the ForumWriter after its actor/content/revision
   * admission. Validation precedes any reference change; unselected uploads
   * lose their private refs and a completed operation cannot be reopened.
   */
  function publish(input: Publication) {
    const ids = selection(input);
    const previous = published.get(input.postId);
    const next = new Set(ids);
    published.set(input.postId, next);
    if (input.draftId) {
      const key = scopeKey(input.actorId, input.contextKey, input.draftId);
      completed.add(key);
      drafts.delete(key);
    }
    const removed = [...(previous ?? [])].filter(id => !next.has(id));
    if (removed.length) for (const listener of retirementListeners) listener(input.postId, removed);
  }

  function subscribePublishedRetirement(listener: (postId: string, ids: readonly string[]) => void) {
    retirementListeners.add(listener);
    return () => { retirementListeners.delete(listener); };
  }

  function forRequest(currentActor: () => string | null, assertActive: (id: string) => void,
    assertRestriction?: (id: string, restriction: "attachments.upload") => void) {
    function own(id: string) {
      if (currentActor() !== id) throw new AccountMissingError();
      assertActive(id);
    }
    function uploadAllowed(id: string) {
      if (assertRestriction) { assertRestriction(id, "attachments.upload"); return; }
      if (id === baseline.ownerUserId) return;
      if (baseline.domains.measures.some(row => row.targetUserId === id
        && row.liftedAt === null && row.createdAt <= baseline.referenceTime
        && (row.expiresAt === null || row.expiresAt > baseline.referenceTime)
        && row.restrictions.includes("attachments.upload"))) {
        throw new UserMeasureRestrictedError("attachments.upload");
      }
    }
    const ownsJournal = (key: string) => {
      const row = journal.get(key);
      return row && row.ownerId === currentActor() ? row : undefined;
    };
    const bucket: PrivateAttachmentBucket = {
      async reserve(key) {
        const row = ownsJournal(key);
        if (!isFencedAttachmentKey(key) || !row || row.etag !== null || physical.has(key)) return null;
        own(row.ownerId);
        const etag = crypto.randomUUID();
        physical.set(key, { etag, bytes: null });
        return { etag };
      },
      async listReservations({ limit, cursor }) {
        if (!Number.isSafeInteger(limit) || limit < 1) throw new RangeError("invalid preview reservation limit");
        const keys = [...physical.entries()].filter(([key, row]) =>
          isFencedAttachmentKey(key) && row.bytes === null && (!cursor || key > cursor))
          .map(([key]) => key).sort();
        return { keys: keys.slice(0, limit), ...(keys.length > limit ? { cursor: keys[limit - 1] } : {}) };
      },
      async put(key, content, { byteLength, reservationEtag }) {
        const row = ownsJournal(key);
        const entry = physical.get(key);
        if (!row || !entry || entry.bytes !== null || !reservationEtag
          || row.etag !== reservationEtag || entry.etag !== reservationEtag
          || !Number.isSafeInteger(byteLength) || byteLength <= 0) {
          await content.cancel().catch(() => {});
          return null;
        }
        own(row.ownerId);
        const bytes = new Uint8Array(await new Response(content).arrayBuffer());
        // Awaiting a stream must not revive a stale request, deleted reservation
        // or already committed competing PUT.
        if (currentActor() !== row.ownerId || physical.get(key) !== entry
          || entry.bytes !== null || bytes.byteLength !== byteLength) return null;
        own(row.ownerId);
        entry.bytes = bytes;
        return { size: bytes.byteLength };
      },
      async get(key, { range }) {
        const bytes = physical.get(key)?.bytes;
        if (!bytes) return null;
        const { offset, length } = range;
        if (!Number.isSafeInteger(offset) || !Number.isSafeInteger(length)
          || offset < 0 || length < 0 || offset + length > bytes.byteLength) {
          throw new RangeError("invalid preview attachment range");
        }
        const slice = bytes.slice(offset, offset + length);
        return { size: bytes.byteLength, body: new ReadableStream<Uint8Array>({
          start(controller) { controller.enqueue(slice); controller.close(); },
        }) };
      },
      async delete(key) {
        // The upload route deletes only its own failed/uncommitted physical
        // attempts. Never delete a referenced payload via this request seam.
        const row = ownsJournal(key);
        if (!row) return;
        own(row.ownerId);
        if ([...metadata.values()].some(value => value.objectKey === key)) return;
        physical.delete(key);
      },
    };
    const store: ForumAttachmentStore = {
      async admitUpload(owner, context, operation, attachmentId) {
        if (!isForumAttachmentUuid(attachmentId)) return invalid();
        own(owner);
        const id = attachmentId.toLowerCase();
        const draft = liveDraft(owner, context, operation);
        if (draft?.ids.has(id)) return copyMetadata(lookup(id));
        uploadAllowed(owner);
        return null;
      },
      async recordUploadObject(owner, key) {
        own(owner);
        if (!isFencedAttachmentKey(key) || journal.has(key) || physical.has(key)) return invalid();
        journal.set(key, { ownerId: owner, etag: null });
      },
      async activateUploadObject(owner, key, etag) {
        own(owner);
        const row = journal.get(key);
        if (!isFencedAttachmentKey(key) || !etag.trim() || etag.length > 1024
          || !row || row.ownerId !== owner || row.etag !== null || physical.get(key)?.etag !== etag) return invalid();
        row.etag = etag;
      },
      async createDraftAttachment(input: CreateDraftAttachmentInput) {
        own(input.ownerId);
        const draft = liveDraft(input.ownerId, input.contextKey, input.draftId);
        if (!isForumAttachmentUuid(input.id) || !isFencedAttachmentKey(input.objectKey)
          || !input.fileName || input.fileName.length > 255 || typeof input.declaredMime !== "string"
          || !input.detectedType || !input.responseMime || input.verificationStatus !== "type-checked"
          || !Number.isSafeInteger(input.byteSize) || input.byteSize <= 0
          || (input.expectedVersion !== undefined && (!Number.isSafeInteger(input.expectedVersion) || input.expectedVersion < 0))) return invalid();
        const row = journal.get(input.objectKey);
        const entry = physical.get(input.objectKey);
        if (!row || !entry || row.ownerId !== input.ownerId || !row.etag || entry.etag !== row.etag
          || entry.bytes?.byteLength !== input.byteSize) return invalid();
        const id = input.id.toLowerCase();
        const existing = metadata.get(id);
        if (existing) {
          if (!draft?.ids.has(id)) return invalid();
          return copyMetadata(existing);
        }
        uploadAllowed(input.ownerId);
        if ([...metadata.values()].some(value => value.objectKey === input.objectKey)) return invalid();
        const value: ForumAttachmentMetadata = {
          id, objectKey: input.objectKey, fileName: input.fileName, declaredMime: input.declaredMime,
          detectedType: input.detectedType, responseMime: input.responseMime, byteSize: input.byteSize,
          verificationStatus: input.verificationStatus, createdAt: new Date().toISOString(),
        };
        const active = draft ?? { ownerId: input.ownerId, contextKey: input.contextKey,
          draftId: input.draftId.toLowerCase(), ids: new Set<string>() };
        metadata.set(id, value);
        active.ids.add(id);
        drafts.set(scopeKey(input.ownerId, input.contextKey, input.draftId), active);
        return copyMetadata(value);
      },
      async cancelOperation(owner, context, operation) {
        own(owner);
        if (!validScope(owner, context, operation)) return invalid();
        const key = scopeKey(owner, context, operation);
        completed.add(key);
        drafts.delete(key);
      },
      async readPublishedAttachment(postId, attachmentId) {
        if (!postId || postId.length > 4096 || !isForumAttachmentUuid(attachmentId)) return invalid();
        const id = attachmentId.toLowerCase();
        const row = publishedMetadata(postId, id);
        return row ? copyMetadata(row) : null;
      },
      async readDraftAttachment(owner, context, operation, attachmentId) {
        own(owner);
        if (!isForumAttachmentUuid(attachmentId)) return invalid();
        const id = attachmentId.toLowerCase();
        const row = draftMetadata(owner, context, operation, id);
        return row ? copyMetadata(row) : null;
      },
      async listDraftAttachments(owner, context, operation) {
        own(owner);
        return [...(liveDraft(owner, context, operation)?.ids ?? [])].map(id => copyMetadata(lookup(id)))
          .sort((a, b) => a.createdAt.localeCompare(b.createdAt) || a.id.localeCompare(b.id));
      },
      async recordSecurityEvent(input) {
        own(input.uploadedByUserId);
        if (!(isForumAttachmentUuid(input.uploadId) || /^attachment-v1:[0-9a-f]{64}$/u.test(input.uploadId))
          || !validScope(input.uploadedByUserId, input.contextKey, input.draftId)
          || input.contextKey.length > 4096 || input.fileName.length > 32768 || input.declaredMime.length > 512
          || !input.detectedType || input.detectedType.length > 64 || !input.reason || input.reason.length > 128
          || !Number.isSafeInteger(input.declaredByteSize) || input.declaredByteSize < 0
          || input.declaredByteSize > 2147483647) return invalid();
        if (!events.has(input.uploadId)) events.set(input.uploadId, {
          ...input, id: crypto.randomUUID(), createdAt: new Date(),
        });
      },
      async readSecurityAttachmentEvents(page) {
        // The canonical Attention loader owns the independent security permission.
        if (!Number.isSafeInteger(page) || page < 0 || page > 10000) return invalid();
        const rows = [...events.values()].sort((a, b) =>
          b.createdAt.getTime() - a.createdAt.getTime() || b.id.localeCompare(a.id));
        return { page, hasMore: rows.length > (page + 1) * 50,
          events: rows.slice(page * 50, (page + 1) * 50).map(row => ({ ...row, createdAt: new Date(row.createdAt) })) };
      },
    };
    return { bucket, store };
  }

  const monitoring = () => ({
    assets: [...metadata.values()], drafts: [...drafts.values()], journal: [...journal.values()],
    published: [...published.values()], completed: completed.size, securityEvents: [...events.values()],
  });
  return { forRequest, publish, selection, publishedAttachments, presentationAsset, monitoring, subscribePublishedRetirement };
}
