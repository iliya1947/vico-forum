import { expect } from "vitest";
import { action, loader } from "../../routes/auth-api";
import type { createP2AuthSessionFlow } from "./session-context";

type Flow = ReturnType<typeof createP2AuthSessionFlow>;
export async function verificationAndSignIn(flow: Flow, origin: string, email: string, password: string) {
  const token = flow.runtime.verificationProofFor(email);
  if (!token) throw new Error("Missing synthetic verification proof");
  const send = async (path: string, body?: object) => {
    const request = new Request(origin + "/api/auth/" + path, body ? {
      method: "POST", headers: { Origin: origin, "Content-Type": "application/json" }, body: JSON.stringify(body),
    } : undefined);
    const { context } = await flow.createRequestContext(request);
    return body ? action({ request, context }) : loader({ request, context });
  };
  expect((await send("inspect-email-verification?token=" + encodeURIComponent(token))).status).toBe(200);
  expect((await send("verify-email", { token })).status).toBe(200);
  expect((await send("sign-in/email", { email, password })).status).toBe(200);
}
