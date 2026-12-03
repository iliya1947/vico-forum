import type { RouterContextProvider } from "react-router";
import { requireSameOrigin } from "../forum/mutations.server";
import { consultantDependenciesContext } from "../consultant/dependencies.server";
import { ConsultantInputError, readConsultantRequest } from "../consultant/input.server";
import { navigateConsultant } from "../consultant/navigation.server";
import { CONSULTANT_EXPECTED_ACTOR_HEADER, CONSULTANT_EXPECTED_SESSION_HEADER } from "../consultant/contract";
import { consultantSessionBinding } from "../consultant/identity.server";
import { AccountInactiveError, AccountMissingError, AccountStateUnavailableError } from "../../db/account-state";
import { explainCurrentTopic, wantsTopicExplanation } from "../consultant/grounded.server";
import { projectDisclosure } from "../consultant/disclosure.server";
import type { NavigationEvidenceCheck } from "../consultant/discovery.server";

const privacy = { "Cache-Control": "private, no-store", "Referrer-Policy": "no-referrer" };
export function headers() { return privacy; }
function failure(status: number, error: string): Response {
  return Response.json({ error }, { status, headers: { ...privacy, ...(status === 405 ? { Allow: "POST" } : {}) } });
}
export function loader(): Response { return failure(405, "method"); }

export async function action({ request, context }: { request: Request; context: RouterContextProvider }): Promise<Response> {
  if (request.method !== "POST") return failure(405, "method");
  if (!requireSameOrigin(request)) return failure(403, "origin");
  const deps = context.get(consultantDependenciesContext);
  // Worker initializes the canonical Better Auth session once per request;
  // that runtime resolves the current AccountState and suppresses inactive accounts.
  const session = deps.session();
  if (!session || !session.user.id || session.session.userId !== session.user.id ||
    !(session.session.expiresAt instanceof Date) || session.session.expiresAt.getTime() <= Date.now() ||
    !Number.isFinite(session.session.expiresAt.getTime())) return failure(401, "unauthenticated");
  // U2's tab may still show the previous actor after another tab changes the
  // cookie. Match its observation before accepting any question or context.
  // The optional header cannot select an actor or grant permission.
  const expectedActor = request.headers.get(CONSULTANT_EXPECTED_ACTOR_HEADER);
  if (expectedActor !== null && expectedActor !== encodeURIComponent(session.user.id)) {
    return failure(409, "account-changed");
  }
  const expectedSession = request.headers.get(CONSULTANT_EXPECTED_SESSION_HEADER);
  if (expectedSession !== null && expectedSession !== await consultantSessionBinding(session)) {
    return failure(409, "account-changed");
  }
  if (!deps.enabled) return failure(503, "unavailable");
  let input;
  try { input = await readConsultantRequest(request); }
  catch (error) {
    if (error instanceof ConsultantInputError) return failure(error.status, "invalid");
    throw error;
  }
  try {
    // The canonical pre-routing session is live. Check AccountState again after
    // reading the bounded request body, before resolving permissions or context.
    if (session.session.expiresAt.getTime() <= Date.now()) return failure(401, "unauthenticated");
    await deps.assertActive(session.user.id);
    const disclosure = await deps.disclosure(session.user.id);
    const provider = deps.provider();
    provider?.bindTurn(input.consultationId, input.turnId);
    if (disclosure.complete) await provider?.observeBoundTurn();
    const fallback = () => navigateConsultant(input, session.user.id, projectDisclosure(null, false), deps, request.signal);
    let usedU4 = false;
    let navigationEvidence: NavigationEvidenceCheck | undefined;
    let result = provider?.replayStatus ? await fallback()
      : await navigateConsultant(input, session.user.id, disclosure, deps, request.signal, () => { usedU4 = true; },
        check => { navigationEvidence = check; });
    const explanation = !provider?.replayStatus && disclosure.complete && wantsTopicExplanation(input) ? await explainCurrentTopic(input, deps) : null;
    // Closing the request side may wait for a database lock. Never publish
    // evidence, capabilities or a replay marker based on the pre-close checks.
    const requestFinished = provider ? await provider.endTurn() : true;
    let outputAllowed = requestFinished;
    if (!requestFinished) result = await fallback();
    if (request.signal.aborted) return failure(401, "unauthenticated");
    if (usedU4 || explanation || provider) {
      await deps.assertActive(session.user.id);
      let disclosureUnchanged = false;
      if (provider) {
        const fresh = await deps.disclosure(session.user.id, true);
        disclosureUnchanged = disclosure.complete && fresh.complete && fresh.exactOwner === disclosure.exactOwner &&
          fresh.layer === disclosure.layer && fresh.permissions.size === disclosure.permissions.size &&
          [...disclosure.permissions].every(permission => fresh.permissions.has(permission));
        const editorSuggestion = result.cards.some(card => card.labelKey.startsWith("retrievalSuggested"));
        if (!disclosureUnchanged || editorSuggestion && (await deps.restrictions(session.user.id)).has("topics.create")) {
          result = await fallback();
          outputAllowed = false;
        }
      }
      if (!await deps.freshSession(session) || request.signal.aborted || session.session.expiresAt.getTime() <= Date.now()) return failure(401, "unauthenticated");
      if (requestFinished && disclosureUnchanged && provider?.replayStatus) {
        return Response.json({ status: provider.replayStatus }, { status: 202, headers: privacy });
      }
    }
    // Every successful consultation, including provider-free catalog answers,
    // ends at the same current session/authority/resource boundary.
    {
      const boundary = deps.outputBoundary();
      if (!boundary) return failure(503, "unavailable");
      result = await boundary(session, async snapshot => {
        const fresh = deps.outputDisclosure(session.user.id, snapshot);
        const unchanged = disclosure.complete && fresh.complete && fresh.exactOwner === disclosure.exactOwner &&
          fresh.layer === disclosure.layer && fresh.permissions.size === disclosure.permissions.size &&
          [...disclosure.permissions].every(permission => fresh.permissions.has(permission));
        const editorSuggestion = result.cards.some(card => card.labelKey.startsWith("retrievalSuggested"));
        if (!outputAllowed || !unchanged || editorSuggestion && snapshot.restrictions.has("topics.create")) return fallback();
        if (navigationEvidence) {
          try { if (!await navigationEvidence(snapshot)) result = await fallback(); }
          catch { result = await fallback(); }
        }
        if (explanation) {
          try {
            if (await explanation.revalidate(snapshot)) { result.answer = explanation.answer; result.kind = "navigation"; }
          } catch { /* No model output on unavailable final canonical evidence. */ }
        }
        return result;
      });
      // Only synchronous abort/clock/serialization follows the final snapshot.
      // The finally close is the already memoized request-side close above.
    }
    if (request.signal.aborted || session.session.expiresAt.getTime() <= Date.now()) return failure(401, "unauthenticated");
    return Response.json(result, { headers: privacy });
  } catch (error) {
    if (error instanceof AccountInactiveError || error instanceof AccountMissingError) return failure(401, "unauthenticated");
    if (error instanceof AccountStateUnavailableError) return failure(503, "unavailable");
    throw error;
  } finally {
    await deps.provider()?.endTurn();
  }
}
