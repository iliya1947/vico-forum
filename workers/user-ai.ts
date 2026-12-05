import type { RouterContextProvider } from "react-router";
import { authSessionForRequest } from "../app/auth/request-context";
import { consultantDependenciesContext, requestUserAiEgressFence } from "../app/consultant/dependencies.server";
import type { Disclosure } from "../app/consultant/disclosure.server";
import { WorkersAiProvider } from "../app/consultant/workers-ai.server";
import { createHyperdriveUserAiAdmission } from "../db/workers-ai-admission";
import { approvedWorkersAiConfig } from "../app/consultant/workers-ai-account.server";

export type RequestUserAiFactory = (request: Request, env: Env, context: RouterContextProvider, connection: string, keepAlive?: (task: Promise<void>) => void) => WorkersAiProvider | null;

/** A signed-in GET may advertise the progressive POST affordance only.
 * No provider object, durable admission, or inference is created by it. */
export function requestUserAiPresentationEnabled(env: Env, context: RouterContextProvider): boolean {
  return !!authSessionForRequest(context) && context.get(consultantDependenciesContext).enabled && !!approvedWorkersAiConfig(env);
}

export const createRequestUserAi: RequestUserAiFactory = (request, env, context, connection, keepAlive) => {
  const session = authSessionForRequest(context);
  if (request.method !== "POST" || !session) return null;
  const config = approvedWorkersAiConfig(env);
  if (!config) return null;
  const deps = context.get(consultantDependenciesContext);
  if (!deps.enabled) return null;
  let initial: Disclosure | undefined;
  try {
    return new WorkersAiProvider(config.binding, config.policy, config.identityKey,
      createHyperdriveUserAiAdmission(connection, config.policy), session.user.id, async () => {
        if (session.session.expiresAt.getTime() <= Date.now()) return false;
        await deps.assertActive(session.user.id);
        const fresh = await deps.disclosure(session.user.id, true);
        initial ??= fresh;
        return fresh.complete && await deps.freshSession(session);
      }, request.signal, keepAlive, requestUserAiEgressFence(deps, session, () => initial));
  } catch { return null; }
};
