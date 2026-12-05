/** Local acceptance entrypoint only. Uses the DEFAULT production composition.
 * Supply only a synthetic inference binding and explicit local configuration.
 */
import { createApplication } from "../../../workers/app";
import { createMockInference } from "./mock";
import { approval, policy, rotatedApproval, stableKey } from "./policy";
import type { WorkersAiBinding } from "../../../app/consultant/workers-ai.server";

const app = createApplication();
type LocalEnv = Parameters<typeof app.fetch>[1] & {
  BETTER_AUTH_URL?: string; VICO_U5_LOCAL_FIXTURE?: string; VICO_CONSULTANT_ENABLED?: string;
  VICO_USER_AI?: WorkersAiBinding; VICO_USER_AI_POLICY?: string;
  VICO_USER_AI_ADMISSION_KEY?: string; VICO_USER_AI_IDENTITY_KEY?: string;
};
export default {
  async fetch(request: Request, env: Parameters<typeof app.fetch>[1], context?: Parameters<typeof app.fetch>[2]) {
    const origin = "http://127.0.0.1:4242";
    const local = env as LocalEnv;
    if (new URL(request.url).origin !== origin || local.BETTER_AUTH_URL !== origin ||
        local.VICO_U5_LOCAL_FIXTURE !== "disposable-u5-only") {
      return new Response("Local fixture only", { status: 403 });
    }
    const variant = request.headers.get("X-U5-Fixture-Config") ?? "valid";
    const caseId = request.headers.get("X-U5-Fixture-Case") ?? "default";
    if (!/^[a-z0-9-]{1,80}$/u.test(caseId) || ![
      "valid", "off", "missing-policy", "invalid-policy", "missing-approval", "bad-approval",
      "missing-identity", "equal-keys", "wrong-identity", "rotated", "rotated-quota", "consultant-off",
    ].includes(variant)) return new Response("Invalid local control", { status: 400 });
    const trace = request.method === "POST" && new URL(request.url).pathname === "/en/consultant";
    const configured: LocalEnv = {
      ...env,
      VICO_CONSULTANT_ENABLED: variant === "consultant-off" ? "false" : "true",
      VICO_USER_AI: variant === "off" ? undefined : createMockInference(env.WEB_HYPERDRIVE.connectionString, caseId, trace),
      VICO_USER_AI_POLICY: variant === "missing-policy" ? undefined : variant === "invalid-policy" ? "{}"
        : JSON.stringify(variant === "rotated-quota" ? { ...policy, perUserDailyCalls: 1 } : policy),
      VICO_USER_AI_ADMISSION_KEY: variant === "missing-approval" ? undefined : variant === "bad-approval" ? "short"
        : variant === "equal-keys" ? stableKey : (variant === "rotated" || variant === "rotated-quota") ? rotatedApproval : approval,
      VICO_USER_AI_IDENTITY_KEY: variant === "missing-identity" ? undefined
        : variant === "wrong-identity" ? "synthetic-unexpected-identity-key-do-not-admit" : stableKey,
    };
    // Static, fixture-only phase markers; no request identifiers or content.
    if (trace) console.info("U5_PHASE worker-enter");
    try {
      const response = await app.fetch(request, configured, context);
      if (trace) console.info("U5_PHASE worker-response-" + response.status);
      return response;
    } catch (error) {
      if (trace) console.info("U5_PHASE worker-error");
      throw error;
    }
  },
};
