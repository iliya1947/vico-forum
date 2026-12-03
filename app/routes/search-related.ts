import type { RouterContextProvider } from "react-router";
import { authSessionForRequest } from "../auth/request-context";
import { AccountInactiveError, AccountMissingError, AccountStateUnavailableError } from "../../db/account-state";
import { ForumStorageUnavailableError } from "../../db/hyperdrive-forum";
import { requireSameOrigin } from "../forum/mutations.server";
import { forumRetrievalForRequest, forumRetrievalAdmissionContext, forumRetrievalSessionFreshnessContext, forumOutputBoundaryContext } from "../forum/request-context";
import { localeContext } from "../localization/request-context";
import { consultantSessionBinding } from "../consultant/identity.server";
import { CONSULTANT_EXPECTED_ACTOR_HEADER, CONSULTANT_EXPECTED_SESSION_HEADER } from "../consultant/contract";
import { publicRetrievalCards } from "../forum/retrieval-presentation";
import { SEARCH_NATIVE_LIMIT, SEARCH_RELATED_LIMIT, type SearchRelatedResponse } from "../forum/retrieval-contract";
import { boundedRetrievalQuery } from "../../db/forum-retrieval-document";
import { matchingPublicRetrievalSources } from "../../db/forum-retrieval-source";

const privacy = { "Cache-Control": "private, no-store", "Referrer-Policy": "no-referrer" };
export function headers() { return privacy; }
function failure(status: number, error: string): Response {
  return Response.json({ error }, { status, headers: { ...privacy, ...(status === 405 ? { Allow: "POST" } : {}) } });
}
export function loader(): Response { return failure(405, "method"); }

async function readQuery(request: Request): Promise<string | null> {
  if (request.headers.get("Content-Type")?.split(";")[0].trim().toLowerCase() !== "application/json" ||
    !request.body || Number(request.headers.get("Content-Length") ?? "0") > 2048) return null;
  const reader = request.body.getReader();
  const bytes = new Uint8Array(2048);
  let offset = 0;
  try {
    for (;;) {
      const part = await reader.read();
      if (part.done) break;
      if (offset + part.value.byteLength > bytes.length) { await reader.cancel().catch(() => undefined); return null; }
      bytes.set(part.value, offset); offset += part.value.byteLength;
    }
    const value: unknown = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes.subarray(0, offset)));
    if (!value || typeof value !== "object" || Array.isArray(value) || Object.keys(value).length !== 1 ||
      !("query" in value) || typeof value.query !== "string") return null;
    return boundedRetrievalQuery(value.query);
  } catch { return null; }
  finally { reader.releaseLock(); }
}

/** Progressive, signed-in enhancement only. Ordinary Search is always a
 * separate canonical lexical GET and does not require this endpoint. */
export async function action({ request, params, context }: {
  request: Request; params: { locale?: string }; context: RouterContextProvider;
}): Promise<Response> {
  if (request.method !== "POST") return failure(405, "method");
  if (!requireSameOrigin(request)) return failure(403, "origin");
  const session = authSessionForRequest(context);
  const expiresAt = session?.session.expiresAt;
  if (!session || session.user.id !== session.session.userId || !(expiresAt instanceof Date) ||
    !Number.isFinite(expiresAt.getTime()) || expiresAt.getTime() <= Date.now()) return failure(401, "unauthenticated");
  const binding = await consultantSessionBinding(session);
  if (!binding || request.headers.get(CONSULTANT_EXPECTED_ACTOR_HEADER) !== encodeURIComponent(session.user.id) ||
    request.headers.get(CONSULTANT_EXPECTED_SESSION_HEADER) !== binding) return failure(409, "account-changed");
  const retrieval = forumRetrievalForRequest(context);
  if (!retrieval.semanticEnabled) return failure(503, "unavailable");
  const query = await readQuery(request);
  if (!query || !params.locale) return failure(400, "invalid");
  const assertActive = context.get(forumRetrievalAdmissionContext);
  const freshSession = context.get(forumRetrievalSessionFreshnessContext);
  if (!assertActive || !freshSession) return failure(503, "unavailable");
  const locale = context.get(localeContext).translationLocale;
  try {
    await assertActive(session.user.id);
    if (request.signal.aborted || expiresAt.getTime() <= Date.now()) return failure(401, "unauthenticated");
    const result = await retrieval.hybridSearch({ scope: "forum", query, limit: SEARCH_NATIVE_LIMIT }, SEARCH_NATIVE_LIMIT + SEARCH_RELATED_LIMIT, request.signal);
    // Native lexical items retain their full presentation and priority. Only
    // non-overlapping verified related topics enrich that existing result list.
    const lexicalIds = new Set(result.lexical.items.map(item => item.id));
    const cards = publicRetrievalCards(locale, result.ranked.filter(item => !lexicalIds.has(item.source.id)), SEARCH_RELATED_LIMIT);
    await assertActive(session.user.id);
    if (!await freshSession(session) || request.signal.aborted || expiresAt.getTime() <= Date.now()) return failure(401, "unauthenticated");
    const boundary = context.get(forumOutputBoundaryContext);
    if (!boundary) return failure(503, "unavailable");
    const selected = new Set(cards.map(card => card.id));
    const expected = result.ranked.filter(item => selected.has(item.source.id)).map(item => item.source);
    const currentCards = await boundary(session, async snapshot => {
      const valid = matchingPublicRetrievalSources(expected, await snapshot.publicSources([...selected]));
      return cards.filter(card => valid.has(card.id));
    });
    if (request.signal.aborted || expiresAt.getTime() <= Date.now()) return failure(401, "unauthenticated");
    return Response.json({ query, cards: currentCards } satisfies SearchRelatedResponse, { headers: privacy });
  } catch (error) {
    if (error instanceof AccountInactiveError || error instanceof AccountMissingError) return failure(401, "unauthenticated");
    if (error instanceof AccountStateUnavailableError || error instanceof ForumStorageUnavailableError) return failure(503, "unavailable");
    throw error;
  }
}
