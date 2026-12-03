/** Disposable local runtime only; DEFAULT production auth/admission composition. */
import { createApplication } from "../../../workers/app";
import { approval, fixtureBinding, policy, stableKey } from "./fixture";
const app = createApplication();
export default {
  fetch(request: Request, env: Parameters<typeof app.fetch>[1], context?: Parameters<typeof app.fetch>[2]) {
    const local = env as typeof env & { BETTER_AUTH_URL?: string; VICO_U6_LOCAL_FIXTURE?: string };
    const origin = "http://127.0.0.1:4242";
    if (new URL(request.url).origin !== origin || local.BETTER_AUTH_URL !== origin || local.VICO_U6_LOCAL_FIXTURE !== "disposable-u6-only") {
      return new Response("Local U6 fixture only", { status: 403 });
    }
    const mode = request.headers.get("X-U6-Fixture-Mode") ?? "valid";
    if (!["valid", "off", "consultant-off", "outage", "timeout"].includes(mode)) return new Response("Invalid fixture mode", { status: 400 });
    return app.fetch(request, { ...env,
      VICO_CONSULTANT_ENABLED: mode === "consultant-off" ? "false" : "true",
      VICO_USER_AI: mode === "off" ? undefined : fixtureBinding(env.WEB_HYPERDRIVE.connectionString, mode),
      VICO_USER_AI_POLICY: JSON.stringify(policy), VICO_USER_AI_ADMISSION_KEY: approval, VICO_USER_AI_IDENTITY_KEY: stableKey,
    } as typeof env, context);
  },
};
