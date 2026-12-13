import type { RouterContextProvider } from "react-router";
import { data } from "react-router";
import { authSessionForRequest } from "../auth/request-context";
import {
  ConcurrentRevisionError,
  ForumAuthorizationError,
  ForumEntityNotFoundError,
  ForumPublicationContentLimitError,
  ForumStateConflictError,
  ForumPublicationReplayConflictError,
  ForumTopicClosedError,
  ForumVisibilityReasonError,
} from "../../db/forum-repository";
import { InvalidForumContentError } from "../../db/forum-service";
import { ForumWriteRateLimitError } from "../../db/forum-write-policy";
import { UserMeasureRestrictedError } from "../../db/user-measure-policy";
import { AccountInactiveError, AccountMissingError } from "../../db/account-state";
import { ForumStorageUnavailableError } from "../../db/hyperdrive-forum";
import { forumWriterForRequest } from "./request-context";
import { authorizationForRequest } from "../authorization/request-context";
import type { PermissionKey } from "../authorization/catalog";
import { AuthorizationUnavailableError } from "../../db/authorization-service";

export type PublicationNotice = "publicationUnconfirmed" | "publicationConflict" | "publicationReplayConflict" | "publicationActorChanged";

export interface ForumMutationError { publicationNotice?: PublicationNotice; intent?: "editPost"; error: "invalid" | "unauthenticated" | "origin" | "forbidden" | "notFound" | "conflict" | "topicClosed" | "rateLimited" | "unavailable" | "unexpected" }

export type TopicBookmarkActionResult = { operation: "topicBookmark" } & (
  | { ok: true; topicId: string; actorId: string; bookmarked: boolean }
  | { error: ForumMutationError["error"] }
);

export type TopicMuteActionResult = { operation: "topicMute" } & (
  | { ok: true; topicId: string; actorId: string; muted: boolean }
  | { error: ForumMutationError["error"] }
);

export type UserBlockActionResult = { operation: "userBlock" } & (
  | { ok: true; targetId: string; actorId: string; blocked: boolean }
  | { error: ForumMutationError["error"] }
);

export type TopicWatchActionResult = { operation: "topicWatch" } & (
  | { ok: true; topicId: string; actorId: string; watching: boolean }
  | { error: ForumMutationError["error"] }
);

export type TopicTitleEditResult = {
  operation: "topicTitleEdit";
} & ({ ok: true; revisionId: string } | {
  error: "conflict";
  currentTitle: { id: string; originalContent: string };
});

export interface HelpQuestionDraft {
  title: string;
  body: string;
  tags: string;
}

export interface HelpSimilarQuestionResult {
  id: string;
  title: string;
  replyCount: number;
  isSolved: boolean;
  tags: readonly { key: string; name: string }[];
  matchSource: "title" | "tags" | "body";
}

export type HelpSimilarQuestionsActionData = {
  operation: "helpSimilarQuestions";
  actorId: string;
  outcome: "results" | "empty" | "invalid" | "unavailable";
  draft: HelpQuestionDraft;
  results: readonly HelpSimilarQuestionResult[];
};

export type HelpQuestionActionData = ForumMutationError | HelpSimilarQuestionsActionData;

export interface SourceLocaleCorrectionMutationError {
  error: Exclude<ForumMutationError["error"], "rateLimited" | "unexpected" | "topicClosed">;
  operation: "sourceLocaleCorrection";
}

export function mutationFailure(error: ForumMutationError["error"], status: number, headers?: Record<string, string>) {
  return data<ForumMutationError>({ error }, { status, headers: { "Cache-Control": "private, no-store", ...headers } });
}

export function sourceLocaleCorrectionFailure(
  error: SourceLocaleCorrectionMutationError["error"],
  status: number,
) {
  return data<SourceLocaleCorrectionMutationError>(
    { error, operation: "sourceLocaleCorrection" },
    { status, headers: { "Cache-Control": "private, no-store" } },
  );
}

export function requireSameOrigin(request: Request) {
  const origin = request.headers.get("Origin");
  if (!origin) return false;
  try { return new URL(origin).origin === new URL(request.url).origin; } catch { return false; }
}

export function requiredFormText(formData: FormData, name: string): string | undefined {
  const value = formData.get(name);
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : undefined;
}

export function forumMutationGuard(request: Request, context: RouterContextProvider) {
  if (!authSessionForRequest(context)) return mutationFailure("unauthenticated", 401);
  if (!requireSameOrigin(request)) return mutationFailure("origin", 403);
}

/** A stale editor expectation is never used as authority to select the actor. */
export function editorIdentityGuard(form: FormData, context: RouterContextProvider, publication = false) {
  if (form.has("editorActorId") && form.get("editorActorId") !== authSessionForRequest(context)?.user.id) {
    return data<ForumMutationError>({ error: "conflict",
      ...(publication ? { publicationNotice: "publicationActorChanged" as const } : {}),
      ...(form.get("intent") === "editPost" ? { intent: "editPost" as const } : {}),
    }, { status: 409, headers: { "Cache-Control": "private, no-store" } });
  }
}

export function sourceLocaleCorrectionMutationGuard(
  request: Request,
  context: RouterContextProvider,
) {
  if (!authSessionForRequest(context)) {
    return sourceLocaleCorrectionFailure("unauthenticated", 401);
  }
  if (!requireSameOrigin(request)) return sourceLocaleCorrectionFailure("origin", 403);
}

export async function runForumMutation<T>(
  request: Request,
  context: RouterContextProvider,
  operation: (writer: ReturnType<typeof forumWriterForRequest>, authorId: string) => Promise<T>,
  kind?: "publication",
) {
  const denied = forumMutationGuard(request, context);
  if (denied) return denied;
  const session = authSessionForRequest(context);
  if (!session) return mutationFailure("unauthenticated", 401);
  try {
    return await operation(forumWriterForRequest(context), session.user.id);
  } catch (error) {
    // A persisted lifecycle change can win after the authenticated request preflight.
    if (error instanceof AccountInactiveError || error instanceof AccountMissingError)
      return mutationFailure("unauthenticated", 401);
    if (error instanceof InvalidForumContentError || error instanceof ForumPublicationContentLimitError || error instanceof ForumVisibilityReasonError)
      return mutationFailure("invalid", 400);
    if (error instanceof ForumEntityNotFoundError) return mutationFailure("notFound", 404);
    if (error instanceof ForumAuthorizationError || error instanceof UserMeasureRestrictedError) return mutationFailure("forbidden", 403);
    if (error instanceof ForumTopicClosedError) return mutationFailure("topicClosed", 409);
    if (error instanceof ForumStateConflictError || error instanceof ConcurrentRevisionError) {
      if (kind === "publication") return data<ForumMutationError>({
        error: "conflict", publicationNotice: error instanceof ForumPublicationReplayConflictError
          ? "publicationReplayConflict" : "publicationConflict",
      }, {status: 409, headers: {"Cache-Control": "private, no-store"}});
      return mutationFailure("conflict", 409);
    }
    if (error instanceof ForumWriteRateLimitError) {
      return mutationFailure("rateLimited", 429, {
        "Retry-After": String(Math.max(1, Math.ceil(error.retryAfterMs / 1_000))),
      });
    }
    if (error instanceof ForumStorageUnavailableError) {
      if (kind === "publication") return data<ForumMutationError>({
        error: "unavailable", publicationNotice: "publicationUnconfirmed",
      }, {status: 503, headers: {"Cache-Control": "private, no-store"}});
      return mutationFailure("unavailable", 503);
    }
    throw error;
  }
}

export async function runSourceLocaleCorrection<T>(
  request: Request,
  context: RouterContextProvider,
  operation: (writer: ReturnType<typeof forumWriterForRequest>, actorId: string) => Promise<T>,
) {
  const denied = sourceLocaleCorrectionMutationGuard(request, context);
  if (denied) return denied;
  const session = authSessionForRequest(context);
  if (!session) return sourceLocaleCorrectionFailure("unauthenticated", 401);
  try {
    return await operation(forumWriterForRequest(context), session.user.id);
  } catch (error) {
    if (error instanceof AccountInactiveError || error instanceof AccountMissingError)
      return sourceLocaleCorrectionFailure("unauthenticated", 401);
    if (error instanceof InvalidForumContentError) return sourceLocaleCorrectionFailure("invalid", 400);
    if (error instanceof ForumEntityNotFoundError) return sourceLocaleCorrectionFailure("notFound", 404);
    if (error instanceof ForumAuthorizationError || error instanceof UserMeasureRestrictedError) return sourceLocaleCorrectionFailure("forbidden", 403);
    if (error instanceof ForumStateConflictError || error instanceof ConcurrentRevisionError) {
      return sourceLocaleCorrectionFailure("conflict", 409);
    }
    if (error instanceof ForumStorageUnavailableError) return sourceLocaleCorrectionFailure("unavailable", 503);
    throw error;
  }
}

export async function requireForumPermission(context: RouterContextProvider, permission: PermissionKey) {
  const session = authSessionForRequest(context);
  if (!session) return mutationFailure("unauthenticated", 401);
  try {
    if (!(await authorizationForRequest(context).forUser(session.user.id).has(permission))) {
      return mutationFailure("forbidden", 403);
    }
  } catch (error) {
    if (error instanceof AuthorizationUnavailableError) return mutationFailure("unavailable", 503);
    throw error;
  }
}

/** Untrusted operation choice, never an authority grant. Omitted markers retain legacy calls. */
function requestedOperationScope(form?: FormData): "own" | "any" | null | "invalid" {
  const values = form?.getAll("operationScope") ?? [];
  if (!values.length) return null;
  if (values.length !== 1 || (values[0] !== "own" && values[0] !== "any")) return "invalid";
  return values[0];
}

export async function sourceLocaleCorrectionScope(context: RouterContextProvider, form?: FormData) {
  const session = authSessionForRequest(context);
  if (!session) return { error: sourceLocaleCorrectionFailure("unauthenticated", 401) } as const;
  const requested = requestedOperationScope(form);
  if (requested === "invalid") return { error: sourceLocaleCorrectionFailure("invalid", 400) } as const;
  try {
    const resolver = authorizationForRequest(context).forUser(session.user.id);
    if (requested === "own") {
      if (await resolver.has("forum.sourceLocale.correctOwn")) return { scope: "own" as const };
      return { error: sourceLocaleCorrectionFailure("forbidden", 403) } as const;
    }
    if (await resolver.has("forum.sourceLocale.correctAny")) return { scope: "any" as const };
    if (requested === "any") return { error: sourceLocaleCorrectionFailure("forbidden", 403) } as const;
    if (await resolver.has("forum.sourceLocale.correctOwn")) return { scope: "own" as const };
    return { error: sourceLocaleCorrectionFailure("forbidden", 403) } as const;
  } catch (error) {
    if (error instanceof AuthorizationUnavailableError) {
      return { error: sourceLocaleCorrectionFailure("unavailable", 503) } as const;
    }
    throw error;
  }
}

export async function solutionScope(context: RouterContextProvider, form?: FormData) {
  const session = authSessionForRequest(context);
  if (!session) return { error: mutationFailure("unauthenticated", 401) } as const;
  const requested = requestedOperationScope(form);
  if (requested === "invalid") return { error: mutationFailure("invalid", 400) } as const;
  try {
    const resolver = authorizationForRequest(context).forUser(session.user.id);
    if (requested === "own") {
      if (await resolver.has("forum.solution.manageOwn")) return { scope: "own" as const, canConfirmOwn: true };
      return { error: mutationFailure("forbidden", 403) } as const;
    }
    if (await resolver.has("forum.solution.manageAny")) return { scope: "any" as const, canConfirmOwn: await resolver.has("forum.solution.manageOwn") };
    if (requested === "any") return { error: mutationFailure("forbidden", 403) } as const;
    if (await resolver.has("forum.solution.manageOwn")) return { scope: "own" as const, canConfirmOwn: true };
    return { error: mutationFailure("forbidden", 403) } as const;
  } catch (error) {
    if (error instanceof AuthorizationUnavailableError) {
      return { error: mutationFailure("unavailable", 503) } as const;
    }
    throw error;
  }
}

export interface PostEditSuccessData {
  operation: "postEdit";
  ok: true;
  topicId: string;
  postId: string;
  operationId: string;
}

export interface PostEditConflictData {
  operation: "postEdit";
  error: "conflict";
  post: Pick<import("../../db/forum-repository").ForumVisibleThreadPost, "id" | "body" | "attachments" | "editedAt">;
  completedOperationId?: string;
}
