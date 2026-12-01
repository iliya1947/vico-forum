import type { RouterContextProvider } from "react-router";
import { createRequestAuthMailRuntime } from "../../../workers/auth-mail";
import { validMailMessage, type AuthMailStatus } from "../../auth/auth-mail-contract.server";

export type P2MailScenario = "disabled" | "accepted" | "rejected" | "unavailable" | "uncertain";

/** Only the production local/fake runtime is selected. Neither provider
 * configuration nor a network function is passed to it. */
export function createP2RequestMail(request: Request, context: RouterContextProvider, scenario: P2MailScenario) {
  const mode: "disabled" | "fake" = scenario === "disabled" ? "disabled" : "fake";
  const runtime = createRequestAuthMailRuntime({
    BETTER_AUTH_URL: new URL(request.url).origin, AUTH_MAIL_MODE: mode,
  }, context, "test", {
    fakeTransport: { async send(message) {
      const status: AuthMailStatus = validMailMessage(message) ? scenario : "rejected";
      return { status };
    } },
  });
  return { runtime, mode };
}
