import type {OwnerOperationalFactSink} from "../app/observability/operational-facts";
import { drizzle } from "drizzle-orm/node-postgres";
import { AccountStateUnavailableError } from "./account-state";
import { assertNoActiveUserMeasureRestriction } from "./user-measure-policy";
import type { Client } from "pg";
import { isPostgresAvailabilityFailure } from "../app/localization/persistent-registry";
import {
  bestEffortDiscardClient,
  createWebClient,
  isPostgresConnectionTimeout,
  isPostgresQueryTimeout,
} from "./postgres-deadlines";
import {
  DrizzleForumAttachments,
  type CreateDraftAttachmentInput,
  type ForumAttachmentMetadata,
  type ForumAttachmentSecurityEventPage,
  type RecordAttachmentSecurityEventInput,
} from "./forum-attachments";

export interface ForumAttachmentStore {
  admitUpload(ownerId: string, contextKey: string, draftId: string, attachmentId: string,
    options?: { replayOnly?: boolean }): Promise<ForumAttachmentMetadata | null>;
  recordUploadObject(actorId: string, objectKey: string): Promise<void>;
  activateUploadObject(actorId: string, objectKey: string, reservationEtag: string): Promise<void>;
  cancelOperation(ownerId: string, contextKey: string, operationId: string): Promise<void>;
  createDraftAttachment(input: CreateDraftAttachmentInput): Promise<ForumAttachmentMetadata>;
  readPublishedAttachment(postId: string, attachmentId: string): Promise<ForumAttachmentMetadata | null>;
  readDraftAttachment(ownerId: string, contextKey: string, draftId: string, attachmentId: string): Promise<ForumAttachmentMetadata | null>;
  recordSecurityEvent(input: RecordAttachmentSecurityEventInput): Promise<void>;
  readSecurityAttachmentEvents(page: number): Promise<ForumAttachmentSecurityEventPage>;
  listDraftAttachments(ownerId: string, contextKey: string, draftId: string): Promise<ForumAttachmentMetadata[]>;
}

export class ForumAttachmentStorageUnavailableError extends Error {
  constructor(options?: ErrorOptions) {
    super("forum attachment storage unavailable", options);
    this.name = "ForumAttachmentStorageUnavailableError";
  }
}

function isAttachmentStorageAvailabilityFailure(error: unknown): boolean {
  const seen = new Set<unknown>();
  let current = error;
  while (
    current
    && (typeof current === "object" || typeof current === "function")
    && !seen.has(current)
  ) {
    seen.add(current);
    if (
      current instanceof AccountStateUnavailableError
      || isPostgresAvailabilityFailure(current)
      || isPostgresConnectionTimeout(current)
      || isPostgresQueryTimeout(current)
    ) {
      return true;
    }
    current = (current as { cause?: unknown }).cause;
  }
  return false;
}

export function createHyperdriveForumAttachmentStore(
  connectionString: string,
  clientFactory: () => Client = () => createWebClient(connectionString),
  measureAdmission: typeof assertNoActiveUserMeasureRestriction = assertNoActiveUserMeasureRestriction,
  operational?:OwnerOperationalFactSink,
): ForumAttachmentStore {
  async function apply<T>(operation: (store: DrizzleForumAttachments) => Promise<T>): Promise<T> {
    const client = clientFactory();
    try {
      await client.connect();
      return await operation(new DrizzleForumAttachments(drizzle(client), measureAdmission,operational));
    } catch (error) {
      if (isAttachmentStorageAvailabilityFailure(error)) {
        throw new ForumAttachmentStorageUnavailableError({ cause: error });
      }
      throw error;
    } finally {
      await bestEffortDiscardClient(client);
    }
  }

  return {
    admitUpload: (ownerId, contextKey, draftId, attachmentId, options) =>
      apply((store) => store.admitUpload(ownerId, contextKey, draftId, attachmentId, options)),
    recordUploadObject: (actorId, key) => apply((store) => store.recordUploadObject(actorId, key)),
    activateUploadObject: (actorId, key, etag) => apply((store) => store.activateUploadObject(actorId, key, etag)),
    cancelOperation: (ownerId, contextKey, operationId) => apply((store) => store.cancelOperation(ownerId, contextKey, operationId)),
    createDraftAttachment: (input) => apply((store) => store.createDraftAttachment(input)),
    readPublishedAttachment: (postId, attachmentId) => apply((store) => store.readPublishedAttachment(postId, attachmentId)),
    readDraftAttachment: (ownerId, contextKey, draftId, attachmentId) =>
      apply((store) => store.readDraftAttachment(ownerId, contextKey, draftId, attachmentId)),
    recordSecurityEvent: (input) => apply((store) => store.recordSecurityEvent(input)),
    readSecurityAttachmentEvents: (page) => apply((store) => store.readSecurityAttachmentEvents(page)),
    listDraftAttachments: (ownerId, contextKey, draftId) =>
      apply((store) => store.listDraftAttachments(ownerId, contextKey, draftId)),
  };
}
