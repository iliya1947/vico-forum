import type { RouterContextProvider } from "react-router";
import { createRequestAuthMailRuntime } from "../../../workers/auth-mail";
import { validMailMessage, type AuthMailInput, type AuthMailStatus } from "../../auth/auth-mail-contract.server";

export type P2MailScenario = "disabled" | "accepted" | "rejected" | "unavailable" | "uncertain";

/** Only the production local/fake runtime is selected. Neither provider
 * configuration nor a network function is passed to it. */
export function createP2RequestMail(request: Request, context: RouterContextProvider, scenario: P2MailScenario,
  onAccepted?: (input: AuthMailInput) => void,
) {
  const mode: "disabled" | "fake" = scenario === "disabled" ? "disabled" : "fake";
  const runtime = createRequestAuthMailRuntime({
    BETTER_AUTH_URL: new URL(request.url).origin, AUTH_MAIL_MODE: mode,
  }, context, "test", {
    fakeTransport: { async send(message) {
      const status: AuthMailStatus = validMailMessage(message) ? scenario : "rejected";
      return { status };
    } },
  });
  // Only the accepted, validated local mail envelope reaches a preview
  // observer. Neither proof nor recipient is returned by a product endpoint.
  if (!onAccepted) return { runtime, mode };
  return { mode, runtime: {
    ...runtime,
    async sendAuthMail(...args: Parameters<typeof runtime.sendAuthMail>) {
      const result = await runtime.sendAuthMail(...args);
      if (result.status === "accepted") {
        try { onAccepted(args[0]); } catch { /* Passive local mail observer. */ }
      }
      return result;
    },
  } };
}
