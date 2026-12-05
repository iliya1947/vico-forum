import { createContext, type RouterContextProvider } from "react-router";
import type { ForumReader } from "../../db/forum-repository";
import type { ForumWriter } from "../../db/hyperdrive-forum";
import { ForumRetrievalService } from "../../db/forum-retrieval";
import type { AuthSession } from "../auth/request-context";
import type { UserAuthorization } from "../../db/authorization-repository";
import type { ForumOutputBoundary } from "../../db/forum-output-snapshot";

export const forumReaderContext = createContext<ForumReader>();
export const forumWriterContext = createContext<ForumWriter>();
export const forumRetrievalContext = createContext<ForumRetrievalService | null>(null);
// Presentation only; actual POST still requires the admitted provider.
export const forumRetrievalPresentationEnabledContext = createContext<boolean>(false);
export const forumRetrievalAdmissionContext = createContext<((actorId: string) => Promise<void>) | null>(null);
export const forumRetrievalSessionFreshnessContext = createContext<((session: AuthSession) => Promise<boolean>) | null>(null);
export const forumRetrievalFreshAuthorizationContext = createContext<((actorId: string) => Promise<UserAuthorization>) | null>(null);
export const forumOutputBoundaryContext = createContext<ForumOutputBoundary | null>(null);

/** Legacy isolated routes need only their existing lexical reader. */
export function forumRetrievalForRequest(context: RouterContextProvider): ForumRetrievalService {
  return context.get(forumRetrievalContext) ?? new ForumRetrievalService(forumReaderForRequest(context));
}

export class ForumReaderConfigurationError extends Error {
  constructor(options?: ErrorOptions) {
    super("forum reader is not configured", options);
    this.name = "ForumReaderConfigurationError";
  }
}

export function forumWriterForRequest(context: RouterContextProvider): ForumWriter {
  return context.get(forumWriterContext);
}

export function forumReaderForRequest(context: RouterContextProvider): ForumReader {
  try {
    return context.get(forumReaderContext);
  } catch (error) {
    throw new ForumReaderConfigurationError({ cause: error });
  }
}
