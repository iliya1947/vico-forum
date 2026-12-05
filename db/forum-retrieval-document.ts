import { RETRIEVAL_PROJECTION_VERSION, type PublicRetrievalSource } from "./forum-retrieval-source";
import { USER_AI_INDEX_MODEL } from "../app/consultant/provider-policy.server";

export const RETRIEVAL_DIMENSIONS = 256;
export const RETRIEVAL_INPUT_MAX_BYTES = 8192;

export type RetrievalInputPart = Readonly<{
  kind: "title" | "tag" | "question" | "best-answer" | "reply";
  locale: string | null;
  text: string;
}>;

export interface RetrievalIndexDocument {
  readonly projectionVersion: number;
  /** Changes when selected canonical revision identity or ordering changes. */
  readonly sourceSignature: string;
  /** Changes only when bounded embedding input changes. */
  readonly inputDigest: string;
  readonly parts: readonly RetrievalInputPart[];
}

// U3 fixtures and the U5 admitted adapter share the bounded vector contract.
// No binding or external activation is implied by a registered model ID.
export class RetrievalFixtureRetryableError extends Error {}

/** No document inference was admitted. Budget/concurrency/dedupe availability
 * can change independently of the source; defer without burning a retry. */
export class RetrievalAdmissionDeferredError extends Error {}

export interface RetrievalDocumentContext {
  /** Stable logical document identity shared by its bounded retries. */
  occurrence: string;
  /** Exact index claim token; replay of this attempt must not dispatch twice. */
  attempt: string;
  revalidate: () => Promise<boolean>;
  signal?: AbortSignal;
}

export interface RetrievalFixtureProvider {
  readonly modelId: string;
  embed(parts: readonly RetrievalInputPart[], context?: RetrievalDocumentContext): Promise<readonly number[]>;
}

const encoder = new TextEncoder();

function bytePrefix(value: string, maximum: number): string {
  let bytes = 0;
  let result = "";
  for (const codePoint of value) {
    bytes += encoder.encode(codePoint).length;
    if (bytes > maximum) break;
    result += codePoint;
  }
  return result;
}

// Conservative exclusion for obvious credentials/PII in the bounded public
// text. This is not a complete detector and does not authorize external egress.
// A suspicious source is left to canonical lexical search, not partially sent.
export function unsuitableText(value: string): boolean {
  return /-----BEGIN [A-Z ]*PRIVATE KEY-----/iu.test(value)
    || /\b(?:bearer|basic)\s+[a-z0-9+/=_-]{8,}/iu.test(value)
    || /\beyJ[a-z0-9_-]+\.[a-z0-9_-]+\.[a-z0-9_-]+/iu.test(value)
    || /\b(?:password|passwd|api[-_]?key|secret|access[-_]?token|refresh[-_]?token|session[-_]?token|authorization)\s*[:=]/iu.test(value)
    || /\b[a-z][a-z0-9+.-]*:\/\/[^/\s:@]+:[^/\s@]+@/iu.test(value)
    || /[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/iu.test(value);
}

/** Query-only guard, deliberately separate from the native lexical input. */
export function boundedRetrievalQuery(value: string): string | null {
  const query = value.normalize("NFKC").trim().replace(/\s+/gu, " ");
  return query && query.length <= 200 && !/[\p{Cc}\p{Cs}\p{Cf}]/u.test(query) && !unsuitableText(query) ? query : null;
}

async function digest(value: unknown): Promise<string> {
  const bytes = await crypto.subtle.digest("SHA-256", encoder.encode(JSON.stringify(value)));
  return Array.from(new Uint8Array(bytes), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

/** In-memory only: neither the parts nor the source text are durable index data. */
export async function buildRetrievalIndexDocument(
  source: PublicRetrievalSource,
): Promise<RetrievalIndexDocument | null> {
  // A truncated/over-limit tag inventory is not complete evidence.
  if (!source.title.trim() || source.tags.length > 10 ||
    source.tags.some((tag) => !tag.trim() || tag.length > 64) ||
    source.posts.length > 6 || new Set(source.posts.map((post) => post.id)).size !== source.posts.length) {
    return null;
  }
  const tags = [...source.tags].sort();
  const allText = [source.title, ...tags, ...source.posts.map((post) => post.excerpt)];
  if (allText.some(unsuitableText)) return null;

  const parts: RetrievalInputPart[] = [
    { kind: "title", locale: source.sourceLocale, text: bytePrefix(source.title, 640) },
    ...tags.map((text): RetrievalInputPart => ({ kind: "tag", locale: null, text: bytePrefix(text, 128) })),
  ];
  for (const post of source.posts) {
    if (!post.excerpt.trim()) continue;
    const part: RetrievalInputPart = {
      kind: post.kind,
      locale: post.sourceLocale,
      text: bytePrefix(post.excerpt, post.kind === "reply" ? 480 : 1280),
    };
    if (encoder.encode(JSON.stringify([...parts, part])).length <= RETRIEVAL_INPUT_MAX_BYTES) {
      parts.push(part);
    } else if (post.kind !== "reply") {
      return null;
    }
  }
  if (encoder.encode(JSON.stringify(parts)).length > RETRIEVAL_INPUT_MAX_BYTES) return null;

  return {
    projectionVersion: RETRIEVAL_PROJECTION_VERSION,
    sourceSignature: await digest([
      RETRIEVAL_PROJECTION_VERSION, source.id, source.titleRevisionId, source.sourceLocale,
      tags, source.posts.map((post) => [post.id, post.revisionId, post.kind, post.sourceLocale]),
    ]),
    inputDigest: await digest([RETRIEVAL_PROJECTION_VERSION, parts]),
    parts,
  };
}

export function isRetrievalFixtureModelId(value: unknown): value is string {
  return typeof value === "string" && /^fixture:[a-z0-9][a-z0-9._-]{0,63}$/u.test(value);
}

export function isRetrievalModelId(value: unknown): value is string {
  return isRetrievalFixtureModelId(value) || value === USER_AI_INDEX_MODEL;
}

export function fixtureModelId(provider: RetrievalFixtureProvider): string {
  if (!isRetrievalModelId(provider.modelId)) {
    throw new RangeError("Unregistered retrieval model identifier");
  }
  return provider.modelId;
}

/** Normalize and reject malformed, zero or non-finite fixture embeddings. */
export function normalizeRetrievalVector(value: readonly number[]): number[] | null {
  if (!Array.isArray(value) || value.length !== RETRIEVAL_DIMENSIONS ||
    Array.from(value).some((component) => typeof component !== "number" || !Number.isFinite(component))) return null;
  const norm = Math.hypot(...value);
  if (!Number.isFinite(norm) || norm === 0) return null;
  const result = value.map((component) => Math.fround(component / norm));
  return result.every(Number.isFinite) && result.some((component) => component !== 0) ? result : null;
}
