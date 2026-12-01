import { createContext, type RouterContextProvider } from "react-router";
import type { ForumReader } from "../../db/forum-repository";
import type { ForumWriter } from "../../db/hyperdrive-forum";
import { ForumRetrievalService } from "../../db/forum-retrieval";

export const forumReaderContext = createContext<ForumReader>();
export const forumWriterContext = createContext<ForumWriter>();
export const forumRetrievalContext = createContext<ForumRetrievalService | null>(null);
export const forumRetrievalAdmissionContext = createContext<((actorId: string) => Promise<void>) | null>(null);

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
