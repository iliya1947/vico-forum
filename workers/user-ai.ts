import type { RouterContextProvider } from "react-router";
import { authSessionForRequest } from "../app/auth/request-context";
import { consultantDependenciesContext } from "../app/consultant/dependencies.server";
import { validUserAiPolicy, validUserAiSecret, type UserAiPolicy } from "../app/consultant/provider-policy.server";
import { WorkersAiProvider, type WorkersAiBinding } from "../app/consultant/workers-ai.server";
import { createHyperdriveUserAiAdmission } from "../db/workers-ai-admission";

export type RequestUserAiFactory = (request: Request, env: Env, context: RouterContextProvider, connection: string, keepAlive?: (task: Promise<void>) => void) => WorkersAiProvider | null;

/** Configuration is absent by default. This does not install a Cloudflare
 * binding, secret, cron or external resource. Deployment approval is Stage 6. */
export const createRequestUserAi: RequestUserAiFactory = (request, env, context, connection, keepAlive) => {
  const session = authSessionForRequest(context);
  if (request.method !== "POST" || !session) return null;
  const config = env as Env & { VICO_USER_AI?: WorkersAiBinding; VICO_USER_AI_POLICY?: string; VICO_USER_AI_ADMISSION_KEY?: string; VICO_USER_AI_IDENTITY_KEY?: string };
  // Admission approval may rotate. The independently stored identity key
  // is stable for the account's durable accounting namespace (v1).
  if (!config.VICO_USER_AI || typeof config.VICO_USER_AI.run !== "function" || !config.VICO_USER_AI_POLICY ||
      !validUserAiSecret(config.VICO_USER_AI_ADMISSION_KEY) || !validUserAiSecret(config.VICO_USER_AI_IDENTITY_KEY) ||
      config.VICO_USER_AI_ADMISSION_KEY === config.VICO_USER_AI_IDENTITY_KEY) return null;
  try {
    const policy = JSON.parse(config.VICO_USER_AI_POLICY) as UserAiPolicy;
    if (!validUserAiPolicy(policy)) return null;
    const deps = context.get(consultantDependenciesContext);
    if (!deps.enabled) return null;
    return new WorkersAiProvider(config.VICO_USER_AI, policy, config.VICO_USER_AI_IDENTITY_KEY,
      createHyperdriveUserAiAdmission(connection, policy), session.user.id, async () => {
        if (session.session.expiresAt.getTime() <= Date.now()) return false;
        await deps.assertActive(session.user.id);
        return await deps.freshSession(session) && (await deps.disclosure(session.user.id, true)).complete;
      }, request.signal, keepAlive);
  } catch { return null; }
};
