import type { RouterContextProvider } from "react-router";
import { authSessionForRequest } from "../app/auth/request-context";
import { consultantDependenciesContext } from "../app/consultant/dependencies.server";
import { validUserAiPolicy, type UserAiPolicy } from "../app/consultant/provider-policy.server";
import { WorkersAiProvider, type WorkersAiBinding } from "../app/consultant/workers-ai.server";
import { createHyperdriveUserAiAdmission } from "../db/workers-ai-admission";

export type RequestUserAiFactory = (request: Request, env: Env, context: RouterContextProvider, connection: string) => WorkersAiProvider | null;

/** Configuration is absent by default. This does not install a Cloudflare
 * binding, secret, cron or external resource. Deployment approval is Stage 6. */
export const createRequestUserAi: RequestUserAiFactory = (request, env, context, connection) => {
  const session = authSessionForRequest(context);
  if (request.method !== "POST" || !session) return null;
  const config = env as Env & { VICO_USER_AI?: WorkersAiBinding; VICO_USER_AI_POLICY?: string; VICO_USER_AI_ADMISSION_KEY?: string };
  if (!config.VICO_USER_AI || !config.VICO_USER_AI_POLICY || !config.VICO_USER_AI_ADMISSION_KEY) return null;
  try {
    const policy = JSON.parse(config.VICO_USER_AI_POLICY) as UserAiPolicy;
    if (!validUserAiPolicy(policy)) return null;
    const deps = context.get(consultantDependenciesContext);
    if (!deps.enabled) return null;
    return new WorkersAiProvider(config.VICO_USER_AI, policy, config.VICO_USER_AI_ADMISSION_KEY,
      createHyperdriveUserAiAdmission(connection, policy), session.user.id, async () => {
        if (session.session.expiresAt.getTime() <= Date.now()) return false;
        await deps.assertActive(session.user.id);
        return await deps.freshSession(session) && (await deps.disclosure(session.user.id, true)).complete;
      }, request.signal);
  } catch { return null; }
};
