import type { RouterContextProvider } from "react-router";
import { requireSameOrigin } from "../forum/mutations.server";
import { consultantDependenciesContext } from "../consultant/dependencies.server";
import { ConsultantInputError, readConsultantRequest } from "../consultant/input.server";
import { navigateConsultant } from "../consultant/navigation.server";
import { CONSULTANT_EXPECTED_ACTOR_HEADER, CONSULTANT_EXPECTED_SESSION_HEADER } from "../consultant/contract";
import { consultantSessionBinding } from "../consultant/identity.server";
import { AccountInactiveError, AccountMissingError, AccountStateUnavailableError } from "../../db/account-state";
import { explainCurrentTopic, wantsTopicExplanation } from "../consultant/grounded.server";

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
    deps.provider()?.bindTurn(input.consultationId, input.turnId);
    let usedU4 = false;
    const result = await navigateConsultant(input, session.user.id, disclosure, deps, request.signal, () => { usedU4 = true; });
    const explanation = disclosure.complete && wantsTopicExplanation(input) ? await explainCurrentTopic(input, deps) : null;
    // Close only the request side before the final publication gates. The
    // durable parent remains in-progress while any physical child is unknown.
    await deps.provider()?.endTurn();
    if (request.signal.aborted) return failure(401, "unauthenticated");
    if (usedU4 || explanation || deps.provider()) {
      await deps.assertActive(session.user.id);
      if (!await deps.freshSession(session)) return failure(401, "unauthenticated");
    }
    if (request.signal.aborted || session.session.expiresAt.getTime() <= Date.now()) return failure(401, "unauthenticated");
    const replay = deps.provider()?.replayStatus;
    if (replay) return Response.json({ status: replay }, { status: 202, headers: privacy });
    if (explanation) {
      const fresh = await deps.disclosure(session.user.id, true);
      try {
        if (fresh.complete && await explanation.revalidate()) { result.answer = explanation.answer; result.kind = "navigation"; }
      } catch { /* Unavailable late evidence keeps the ordinary local fallback. */ }
      // The last evidence/disclosure check is itself asynchronous. Recheck
      // the exact original session after it, not merely before it.
      if (!await deps.freshSession(session) || request.signal.aborted || session.session.expiresAt.getTime() <= Date.now()) return failure(401, "unauthenticated");
    }
    return Response.json(result, { headers: privacy });
  } catch (error) {
    if (error instanceof AccountInactiveError || error instanceof AccountMissingError) return failure(401, "unauthenticated");
    if (error instanceof AccountStateUnavailableError) return failure(503, "unavailable");
    throw error;
  } finally {
    await deps.provider()?.endTurn();
  }
}
