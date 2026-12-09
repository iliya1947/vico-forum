import {withOperationalFacts,type OwnerOperationalFactSink} from "../app/observability/operational-facts";
import { isFencedAttachmentKey } from "../app/forum/attachment-storage-protocol";
import { assertActiveAccountForDrizzleMutation } from "./account-state";
import { assertNoActiveUserMeasureRestriction } from "./user-measure-policy";
import { and, asc, desc, eq, isNull,sql,getTableColumns } from "drizzle-orm";
import type { NodePgDatabase } from "drizzle-orm/node-postgres";
import {
  forumAttachmentAdmission,
  forumAttachmentDraftRefs,
  forumAttachmentUploadObjects,
  forumAttachments,
  forumAttachmentSecurityEvents,
  forumPostAttachments,
  forumPosts,
  forumTopics,
} from "./schema";
import { isEditorDraftContextKey } from "./editor-draft-context";
import {
  retireAttachmentDraftGeneration,
  lockAttachmentDraftScope,
  resolveAttachmentDraftGeneration,
} from "./attachment-draft-generation";

export { ForumAttachmentDraftConflictError } from "./attachment-draft-generation";

export interface ForumAttachmentMetadata {
  id: string;
  objectKey: string;
  fileName: string;
  declaredMime: string;
  detectedType: string;
  responseMime: string;
  byteSize: number;
  verificationStatus: "type-checked";
  createdAt: string;
}

export interface CreateDraftAttachmentInput {
  id: string;
  ownerId: string;
  contextKey: string;
  draftId: string;
  objectKey: string;
  fileName: string;
  declaredMime: string;
  detectedType: string;
  responseMime: string;
  byteSize: number;
  verificationStatus: "type-checked";
  expectedVersion?: number;
  requireUploadRecord?: boolean;
}

export interface RecordAttachmentSecurityEventInput {
  uploadId: string;
  uploadedByUserId: string;
  contextKey: string;
  draftId: string;
  fileName: string;
  declaredMime: string;
  detectedType: string;
  reason: string;
  declaredByteSize: number;
}

export interface ForumAttachmentSecurityEvent extends RecordAttachmentSecurityEventInput {
  id: string;
  createdAt: Date;
}

export interface ForumAttachmentSecurityEventPage {
  events: ForumAttachmentSecurityEvent[];
  hasMore: boolean;
  page: number;
}

/** New uncommitted uploads share a per-account admission window. This is not
 * a storage quota; exact committed replay is checked before admission. */
export const ATTACHMENT_ADMISSION_LIMIT = 20;
export const ATTACHMENT_ADMISSION_WINDOW_SECONDS = 60;
export class ForumAttachmentRateLimitError extends Error {
  constructor(readonly retryAfterSeconds: number) {
    super("Attachment upload admission is rate limited");
    this.name = "ForumAttachmentRateLimitError";
  }
}

export class InvalidForumAttachmentError extends Error {
  constructor() {
    super("invalid forum attachment");
    this.name = "InvalidForumAttachmentError";
  }
}

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/iu;
export function isForumAttachmentUuid(value: string): boolean {
  return uuid.test(value);
}
const privateObjectKey = /^private\/(?:fenced-v1\/)?[0-9a-f-]{36}$/iu;

function validInput(input: CreateDraftAttachmentInput): boolean {
  return isForumAttachmentUuid(input.id)
    && isForumAttachmentUuid(input.draftId)
    && input.ownerId.length > 0
    && isEditorDraftContextKey(input.contextKey)
    && privateObjectKey.test(input.objectKey)
    && input.fileName.length > 0
    && input.fileName.length <= 255
    && typeof input.declaredMime === "string"
    && input.detectedType.length > 0
    && input.responseMime.length > 0
    && Number.isSafeInteger(input.byteSize)
    && input.byteSize > 0
    && input.verificationStatus === "type-checked"
    && (input.expectedVersion === undefined
      || (Number.isSafeInteger(input.expectedVersion) && input.expectedVersion >= 0));
}

function validSecurityEvent(input: RecordAttachmentSecurityEventInput): boolean {
  return (isForumAttachmentUuid(input.uploadId) || /^attachment-v1:[0-9a-f]{64}$/u.test(input.uploadId))
    && input.uploadedByUserId.length > 0
    && isEditorDraftContextKey(input.contextKey)
    && input.contextKey.length <= 4096
    && isForumAttachmentUuid(input.draftId)
    && input.fileName.length <= 32_768
    && input.declaredMime.length <= 512
    && input.detectedType.length > 0
    && input.detectedType.length <= 64
    && input.reason.length > 0
    && input.reason.length <= 128
    && Number.isSafeInteger(input.declaredByteSize)
    && input.declaredByteSize >= 0
    && input.declaredByteSize <= 2_147_483_647;
}

function toMetadata(row: typeof forumAttachments.$inferSelect): ForumAttachmentMetadata {
  return {
    id: row.id,
    objectKey: row.objectKey,
    fileName: row.fileName,
    declaredMime: row.declaredMime,
    detectedType: row.detectedType,
    responseMime: row.responseMime,
    byteSize: row.byteSize,
    verificationStatus: row.verificationStatus as "type-checked",
    createdAt: row.createdAt.toISOString(),
  };
}

export class DrizzleForumAttachments {
  constructor(
    private readonly db: NodePgDatabase,
    private readonly measureAdmission: typeof assertNoActiveUserMeasureRestriction = assertNoActiveUserMeasureRestriction,
    private readonly operational?:OwnerOperationalFactSink,
  ) {}

  /** Exact committed upload replay is checked before restricting new uploads. */
  async admitUpload(
    ownerId: string, contextKey: string, draftId: string, attachmentId: string,
    options?: { replayOnly?: boolean },
  ): Promise<ForumAttachmentMetadata | null> {
    if (!ownerId || !isEditorDraftContextKey(contextKey)
      || !isForumAttachmentUuid(draftId) || !isForumAttachmentUuid(attachmentId)) {
      throw new InvalidForumAttachmentError();
    }
    return this.db.transaction(async (tx) => {
      await lockAttachmentDraftScope(tx, ownerId, contextKey);
      await assertActiveAccountForDrizzleMutation(tx, ownerId);
      const generation = await resolveAttachmentDraftGeneration(tx, ownerId, contextKey, draftId);
      const [committed] = await tx.select({ attachment: forumAttachments }).from(forumAttachmentDraftRefs)
        .innerJoin(forumAttachments, eq(forumAttachments.id, forumAttachmentDraftRefs.attachmentId))
        .where(and(
          eq(forumAttachmentDraftRefs.ownerId, ownerId),
          eq(forumAttachmentDraftRefs.contextKey, contextKey),
          eq(forumAttachmentDraftRefs.draftId, generation),
          eq(forumAttachmentDraftRefs.attachmentId, attachmentId),
          eq(forumAttachments.ownerId, ownerId),
        )).limit(1);
      if (committed) return toMetadata(committed.attachment);
      if (options?.replayOnly) return null;
      await this.measureAdmission(tx, ownerId, "attachments.upload");
      // This actor row is already locked by active-account admission. Budget
      // every new/uncommitted attempt before the request can stream bytes or
      // reserve R2 state, including retries of an unsuccessful upload ID.
      // A committed stable-ID replay returned above without consuming a slot.
      const clock = await tx.execute<{ window_started_at_ms: number; retry_after_seconds: number }>(sql`
        with moment as (select clock_timestamp() as observed),
          admission_window as (select observed, date_trunc('minute', observed, 'UTC') as minute_start from moment)
        -- Drizzle's raw node-postgres path leaves timestamptz text unchanged.
        select (extract(epoch from minute_start) * 1000)::double precision as window_started_at_ms,
          greatest(1, ceil(extract(epoch from minute_start + interval '1 minute' - observed)))::integer
            as retry_after_seconds
        from admission_window
      `);
      const observed = clock.rows[0];
      if (!observed || !Number.isSafeInteger(observed.window_started_at_ms)
        || !Number.isSafeInteger(observed.retry_after_seconds)
        || observed.retry_after_seconds < 1 || observed.retry_after_seconds > ATTACHMENT_ADMISSION_WINDOW_SECONDS) {
        throw new Error("Attachment admission clock is invalid");
      }
      const windowStartedAt = new Date(observed.window_started_at_ms);
      if (!Number.isFinite(windowStartedAt.getTime())) throw new Error("Attachment admission clock is invalid");
      const [budget] = await tx.select({
        windowStartedAt: forumAttachmentAdmission.windowStartedAt,
        count: forumAttachmentAdmission.count,
      }).from(forumAttachmentAdmission).where(eq(forumAttachmentAdmission.actorId, ownerId));
      if (budget && budget.windowStartedAt.getTime() > observed.window_started_at_ms) {
        // Do not create an extra window when the authoritative clock retreats.
        throw new ForumAttachmentRateLimitError(ATTACHMENT_ADMISSION_WINDOW_SECONDS);
      }
      const currentWindow = budget?.windowStartedAt.getTime() === observed.window_started_at_ms;
      const count = currentWindow && budget ? budget.count : 0;
      if (count >= ATTACHMENT_ADMISSION_LIMIT) {
        throw new ForumAttachmentRateLimitError(observed.retry_after_seconds);
      }
      await tx.insert(forumAttachmentAdmission).values({
        actorId: ownerId, windowStartedAt: windowStartedAt,
        count: count + 1,
      }).onConflictDoUpdate({
        target: forumAttachmentAdmission.actorId,
        set: { windowStartedAt: windowStartedAt, count: count + 1 },
      });
      return null;
    });
  }

  async recordUploadObject(actorId: string, objectKey: string): Promise<void> {
    if (!actorId || !isFencedAttachmentKey(objectKey)) throw new InvalidForumAttachmentError();
    // A fresh physical key has no existing journal dependency. Authorize before
    // creating PREPARING and commit it before the caller can reserve R2 bytes.
    await this.db.transaction(async (tx) => {
      await assertActiveAccountForDrizzleMutation(tx, actorId);
      await tx.insert(forumAttachmentUploadObjects).values({ objectKey });
    });
  }

  async activateUploadObject(actorId: string, objectKey: string, reservationEtag: string): Promise<void> {
    if (!actorId || !isFencedAttachmentKey(objectKey) || !reservationEtag.trim() || reservationEtag.length > 1024) {
      throw new InvalidForumAttachmentError();
    }
    await this.db.transaction(async (tx) => {
      // Keep the existing journal mutex BEFORE the actor mutex: metadata
      // finalization also takes journal FOR UPDATE before AccountState.
      const [record] = await tx.select().from(forumAttachmentUploadObjects)
        .where(eq(forumAttachmentUploadObjects.objectKey, objectKey)).for("update");
      if (!record || record.claimToken !== null || record.reservationEtag !== null) {
        throw new InvalidForumAttachmentError();
      }
      await assertActiveAccountForDrizzleMutation(tx, actorId);
      // A claim is irreversible. Lease recovery must never restore writer permission.
      const updated = await tx.update(forumAttachmentUploadObjects)
        .set({ reservationEtag })
        .where(and(eq(forumAttachmentUploadObjects.objectKey, objectKey),
          isNull(forumAttachmentUploadObjects.claimToken), isNull(forumAttachmentUploadObjects.reservationEtag)))
        .returning({ key: forumAttachmentUploadObjects.objectKey });
      if (!updated.length) throw new InvalidForumAttachmentError();
    });
  }

  async createDraftAttachment(input: CreateDraftAttachmentInput): Promise<ForumAttachmentMetadata> {
    if (!validInput(input)) throw new InvalidForumAttachmentError();
    const createdAt = new Date();
    return withOperationalFacts(this.operational,facts=>this.db.transaction(async (tx) => {
      await lockAttachmentDraftScope(tx, input.ownerId, input.contextKey);
      const draftId = await resolveAttachmentDraftGeneration(tx, input.ownerId, input.contextKey, input.draftId);
      if (input.requireUploadRecord || isFencedAttachmentKey(input.objectKey)) {
        const [record] = await tx.select().from(forumAttachmentUploadObjects)
          .where(eq(forumAttachmentUploadObjects.objectKey, input.objectKey)).for("update");
        if (!record || !record.reservationEtag || record.claimToken !== null) throw new InvalidForumAttachmentError();
      }
      // The existing journal row lock must precede the actor mutex; both stay
      // on this transaction through metadata/ref writes and committed replays.
      await assertActiveAccountForDrizzleMutation(tx, input.ownerId);
      // Stable-ID retries preserve an already committed private asset even after a
      // measure begins. A new asset must pass the fresh in-transaction policy.
      const [committed] = await tx.select().from(forumAttachments)
        .where(eq(forumAttachments.id, input.id)).limit(1);
      if (committed) {
        if (committed.ownerId !== input.ownerId) throw new InvalidForumAttachmentError();
        const [reference] = await tx.select({ id: forumAttachmentDraftRefs.attachmentId })
          .from(forumAttachmentDraftRefs).where(and(
            eq(forumAttachmentDraftRefs.attachmentId, input.id),
            eq(forumAttachmentDraftRefs.ownerId, input.ownerId),
            eq(forumAttachmentDraftRefs.contextKey, input.contextKey),
            eq(forumAttachmentDraftRefs.draftId, draftId),
          )).limit(1);
        if (!reference) throw new InvalidForumAttachmentError();
        return toMetadata(committed);
      }
      await this.measureAdmission(tx, input.ownerId, "attachments.upload");
      const [created] = await tx.insert(forumAttachments).values({
        id: input.id,
        ownerId: input.ownerId,
        objectKey: input.objectKey,
        fileName: input.fileName,
        declaredMime: input.declaredMime,
        detectedType: input.detectedType,
        responseMime: input.responseMime,
        byteSize: input.byteSize,
        verificationStatus: input.verificationStatus,
        createdAt,
      }).onConflictDoNothing({
        target: forumAttachments.id,
      }).returning({...getTableColumns(forumAttachments),operationAt:sql<string>`to_char(${forumAttachments.createdAt} at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"')`});

      if (created) {
        await tx.insert(forumAttachmentDraftRefs).values({
          attachmentId: input.id,
          ownerId: input.ownerId,
          contextKey: input.contextKey,
          draftId,
          createdAt,
        });
        facts.captureFileAccepted(created);
        return toMetadata(created);
      }

      // The browser owns the upload ID so a retry after an ambiguous transport failure
      // can safely converge on the already committed attachment instead of duplicating it.
      const [existing] = await tx.select().from(forumAttachments)
        .where(and(
          eq(forumAttachments.id, input.id),
          eq(forumAttachments.ownerId, input.ownerId),
        ))
        .limit(1);
      if (!existing) throw new InvalidForumAttachmentError();

      const [reference] = await tx.select({ attachmentId: forumAttachmentDraftRefs.attachmentId })
        .from(forumAttachmentDraftRefs)
        .where(and(
          eq(forumAttachmentDraftRefs.attachmentId, input.id),
          eq(forumAttachmentDraftRefs.ownerId, input.ownerId),
          eq(forumAttachmentDraftRefs.contextKey, input.contextKey),
          eq(forumAttachmentDraftRefs.draftId, draftId),
        ))
        .limit(1);
      if (!reference) throw new InvalidForumAttachmentError();
      return toMetadata(existing);
    }));
  }

  async readPublishedAttachment(postId: string, attachmentId: string): Promise<ForumAttachmentMetadata | null> {
    if (!postId || postId.length > 4096 || !isForumAttachmentUuid(attachmentId)) throw new InvalidForumAttachmentError();
    const [row] = await this.db.select({ attachment: forumAttachments })
      .from(forumPostAttachments)
      .innerJoin(forumPosts, eq(forumPosts.id, forumPostAttachments.postId))
      .innerJoin(forumTopics, eq(forumTopics.id, forumPosts.topicId))
      .innerJoin(forumAttachments, eq(forumAttachments.id, forumPostAttachments.attachmentId))
      .where(and(
        eq(forumPostAttachments.postId, postId),
        eq(forumPostAttachments.attachmentId, attachmentId),
        eq(forumPosts.isHidden, false),
        eq(forumTopics.isHidden, false),
      )).limit(1);
    return row && row.attachment.verificationStatus === "type-checked" ? toMetadata(row.attachment) : null;
  }

  async readDraftAttachment(ownerId: string, contextKey: string, draftId: string, attachmentId: string): Promise<ForumAttachmentMetadata | null> {
    if (!ownerId || !isEditorDraftContextKey(contextKey)
      || !isForumAttachmentUuid(draftId) || !isForumAttachmentUuid(attachmentId)) throw new InvalidForumAttachmentError();
    return this.db.transaction(async (tx) => {
      await lockAttachmentDraftScope(tx, ownerId, contextKey);
      await assertActiveAccountForDrizzleMutation(tx, ownerId);
      const current = await resolveAttachmentDraftGeneration(tx, ownerId, contextKey, draftId);
      // A direct file request must honor the authoritative 30-day text-draft TTL
      // even when no metadata/get request has run cleanup yet. This is read-only:
      // viewing an attachment must never extend or accelerate draft sync.
      const [row] = await tx.select({ attachment: forumAttachments }).from(forumAttachmentDraftRefs)
        .innerJoin(forumAttachments, and(
          eq(forumAttachments.id, forumAttachmentDraftRefs.attachmentId),
          eq(forumAttachments.ownerId, forumAttachmentDraftRefs.ownerId),
        )).where(and(
          eq(forumAttachmentDraftRefs.ownerId, ownerId),
          eq(forumAttachmentDraftRefs.contextKey, contextKey),
          eq(forumAttachmentDraftRefs.draftId, current),
          eq(forumAttachmentDraftRefs.attachmentId, attachmentId),
        )).limit(1);
      return row && row.attachment.verificationStatus === "type-checked" ? toMetadata(row.attachment) : null;
    });
  }

  async recordSecurityEvent(input: RecordAttachmentSecurityEventInput): Promise<void> {
    if (!validSecurityEvent(input)) throw new InvalidForumAttachmentError();
    await this.db.insert(forumAttachmentSecurityEvents).values({
      id: crypto.randomUUID(),
      ...input,
    }).onConflictDoNothing({
      target: forumAttachmentSecurityEvents.uploadId,
    });
  }

  async readSecurityAttachmentEvents(page: number): Promise<ForumAttachmentSecurityEventPage> {
    if (!Number.isSafeInteger(page) || page < 0 || page > 10_000) {
      throw new InvalidForumAttachmentError();
    }
    const pageSize = 50;
    const rows = await this.db.select().from(forumAttachmentSecurityEvents)
      .orderBy(
        desc(forumAttachmentSecurityEvents.createdAt),
        desc(forumAttachmentSecurityEvents.id),
      )
      .limit(pageSize + 1)
      .offset(page * pageSize);
    return {
      events: rows.slice(0, pageSize),
      hasMore: rows.length > pageSize,
      page,
    };
  }

  async listDraftAttachments(ownerId: string, contextKey: string, draftId: string) {
    if (!ownerId || !isEditorDraftContextKey(contextKey) || !isForumAttachmentUuid(draftId)) throw new InvalidForumAttachmentError();
    return this.db.transaction(async (tx) => {
      await lockAttachmentDraftScope(tx, ownerId, contextKey);
      await assertActiveAccountForDrizzleMutation(tx, ownerId);
      const generation = await resolveAttachmentDraftGeneration(tx, ownerId, contextKey, draftId);
      const rows = await tx.select({ attachment: forumAttachments }).from(forumAttachmentDraftRefs)
        .innerJoin(forumAttachments, eq(forumAttachments.id, forumAttachmentDraftRefs.attachmentId))
        .where(and(eq(forumAttachmentDraftRefs.ownerId, ownerId), eq(forumAttachmentDraftRefs.contextKey, contextKey),
          eq(forumAttachmentDraftRefs.draftId, generation))).orderBy(asc(forumAttachments.createdAt));
      return rows.map(({attachment}) => toMetadata(attachment));
    });
  }

  async cancelOperation(ownerId: string, contextKey: string, draftId: string): Promise<void> {
    if (!ownerId || !isEditorDraftContextKey(contextKey) || !isForumAttachmentUuid(draftId)) throw new InvalidForumAttachmentError();
    await this.db.transaction(async (tx) => {
      await lockAttachmentDraftScope(tx, ownerId, contextKey);
      // Even an idempotent/empty Cancel must prove a live actor before it can
      // acknowledge completion or remove the operation's temporary references.
      await assertActiveAccountForDrizzleMutation(tx, ownerId);
      await retireAttachmentDraftGeneration(tx, ownerId, contextKey, draftId);
      await tx.delete(forumAttachmentDraftRefs).where(and(eq(forumAttachmentDraftRefs.ownerId, ownerId),
        eq(forumAttachmentDraftRefs.contextKey, contextKey), eq(forumAttachmentDraftRefs.draftId, draftId)));
    });
  }
}
