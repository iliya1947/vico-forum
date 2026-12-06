import { safeMailAddress } from "../../auth/auth-mail-contract.server";
import { verificationMailDestination } from "../../auth/auth-mail-urls.server";
import { deliverLifecycleMail, type AuthMailRuntime } from "../../auth/auth-mail.server";
import type { AuthSession } from "../../auth/request-context";
import type { IssuedLifecycleProof } from "../../auth/lifecycle-state.server";
import type { PreviewRawUser } from "./raw-baseline";

const credentialOperations = ["request-password-reset", "reset-password", "request-password-create", "create-password"] as const;
type CredentialOperation = typeof credentialOperations[number];
export type AccountOperation = "change-email" | "confirm-email-change" | "unlink-account";
type AuthHttpOperation = CredentialOperation | AccountOperation | "sign-up/email" | "sign-in/email"
  | "inspect-email-verification" | "verify-email" | "send-verification-email"
  | "confirm-email-change-old" | "confirm-email-change-new";
type AuthStorageOperation = "session-lookup" | "account-security-read" | "account-security-write"
  | "registration-settings-read" | "registration-settings-write" | "privacy-read" | "privacy-write"
  | "administrator-preferences-read";

export type P2AuthFault =
  | { readonly operation: AuthHttpOperation; readonly outcome: "rate-limited" | "unavailable" }
  | { readonly operation: AuthStorageOperation; readonly outcome: "unavailable" };

export function previewAuthHttpFailure(fault: P2AuthFault | undefined, operation: AuthHttpOperation): Response | null {
  if (fault?.operation !== operation) return null;
  const limited = fault.outcome === "rate-limited";
  return Response.json({ code: limited ? "RATE_LIMITED" : "SERVICE_UNAVAILABLE" }, {
    status: limited ? 429 : 503,
    headers: { ...headers, ...(limited ? { "Retry-After": "10", "X-Retry-After": "10" } : {}) },
  });
}

type Purpose = "password-reset" | "password-create";
type Proof = IssuedLifecycleProof & { sessionId?: string };
type Account = PreviewRawUser;
const headers = { "Cache-Control": "private, no-store", "Referrer-Policy": "no-referrer" };
const reply = (status: number, code?: string) => Response.json(code ? { code } : { status: true }, { status, headers });
const invalid = () => reply(400, "INVALID_CREDENTIAL_OPERATION");

/** The local mail/credential boundary is fixture-only. The canonical UI
 * submits its real HTTP envelope; no test proof is returned by the endpoint.
 * State is owned by exactly one preview flow. */
export function createP2CredentialLifecycle(ports: {
  current(): AuthSession | null;
  byEmail(email: string): Account | undefined;
  byId(id: string): Account | undefined;
  verified(account: Account): boolean;
  fresh(session: AuthSession): boolean;
  commit(id: string, password: string, keepSessionId?: string): void;
}, fault?: P2AuthFault) {
  const proofs = new Map<string, Proof>();
  const key = (id: string, purpose: Purpose) => id + ":" + purpose;
  const accountEligible = (account: Account | undefined, purpose: Purpose): account is Account =>
    !!account && account.state.status === "active" && ports.verified(account)
      && (purpose === "password-reset" ? account.methods.includes("password")
        : account.methods.includes("google") && !account.methods.includes("password"));
  function invalidate(userId: string) {
    for (const purpose of ["password-reset", "password-create"] as const) proofs.delete(key(userId, purpose));
  }
  async function issue(account: Account, purpose: Purpose, destination: ReturnType<typeof verificationMailDestination>,
    mail?: AuthMailRuntime, sessionId?: string) {
    const generation = crypto.randomUUID();
    const proof: Proof = {
      claims: { userId: account.identity.id, purpose, phase: "pending", generation },
      token: "preview-credential-" + generation,
      expiresAt: new Date(Date.now() + 30 * 60_000),
      recipient: account.identity.email,
      savedLocale: account.identity.locale,
      ...(sessionId ? { sessionId } : {}),
    };
    proofs.set(key(account.identity.id, purpose), proof);
    await deliverLifecycleMail(mail, undefined, proof, purpose, destination);
  }

  return {
    invalidate,
    proofFor(userId: string, purpose: Purpose): string | undefined {
      const proof = proofs.get(key(userId, purpose));
      return proof && proof.expiresAt.getTime() > Date.now() ? proof.token : undefined;
    },
    async handle(request: Request, mail?: AuthMailRuntime): Promise<Response | null> {
      const url = new URL(request.url);
      const path = url.pathname;
      if (path.startsWith("/api/auth/reset-password/")) return reply(404, "NOT_FOUND");
      const endpoint = credentialOperations.find(operation => path === "/api/auth/" + operation);
      if (!endpoint) return null;
      if (request.method !== "POST") return new Response(null, { status: 405, headers: { ...headers, Allow: "POST" } });
      const origin = request.headers.get("Origin");
      if (origin !== null && origin !== url.origin) return reply(403, "INVALID_ORIGIN");
      if (request.headers.get("Content-Type")?.split(";")[0]?.trim().toLowerCase() !== "application/json") return reply(415, "UNSUPPORTED_MEDIA_TYPE");
      let body: Record<string, unknown>;
      try {
        const value: unknown = await request.json();
        if (!value || typeof value !== "object" || Array.isArray(value)) return invalid();
        body = value as Record<string, unknown>;
      } catch { return invalid(); }
      const own = endpoint === "request-password-create" || endpoint === "create-password";
      const purpose: Purpose = own ? "password-create" : "password-reset";
      let session: AuthSession | null = null;
      if (own) {
        session = ports.current();
        if (!session) return reply(401, "UNAUTHORIZED");
        if (request.headers.get("x-vico-credential-user") !== session.user.id
          || request.headers.get("x-vico-credential-session") !== session.session.id) return reply(409, "ACCOUNT_CHANGED");
        if (!ports.fresh(session)) return invalid();
      }
      if (endpoint.startsWith("request-")) {
        const allowed = own ? ["redirectTo"] : ["email", "redirectTo"];
        if (Object.keys(body).some(field => !allowed.includes(field))
          || (body.redirectTo !== undefined && typeof body.redirectTo !== "string")
          || (!own && !safeMailAddress(body.email))) return invalid();
        let destination: ReturnType<typeof verificationMailDestination>;
        try { destination = verificationMailDestination(body.redirectTo as string | undefined, url.origin); }
        catch { return invalid(); }
        const blocked = previewAuthHttpFailure(fault, endpoint);
        if (blocked) return blocked;
        const account = session ? ports.byId(session.user.id) : ports.byEmail(String(body.email).toLowerCase());
        if (!accountEligible(account, purpose)) return own ? invalid() : reply(200);
        await issue(account, purpose, destination, mail, session?.session.id);
        return reply(200);
      }
      if (Object.keys(body).some(field => field !== "token" && field !== "newPassword")
        || typeof body.token !== "string" || typeof body.newPassword !== "string"
        || body.newPassword.length < 8 || body.newPassword.length > 128) return invalid();
      const blocked = previewAuthHttpFailure(fault, endpoint);
      if (blocked) return blocked;
      const proof = [...proofs.values()].find(value => value.token === body.token && value.claims.purpose === purpose);
      if (!proof || proof.expiresAt.getTime() <= Date.now()) return invalid();
      const account = ports.byId(proof.claims.userId);
      if (session && (session.user.id !== proof.claims.userId || session.session.id !== proof.sessionId)) return invalid();
      if (!accountEligible(account, purpose) || account.identity.email !== proof.recipient) return invalid();
      // Consume and invalidate synchronously with the local credential commit.
      ports.commit(account.identity.id, body.newPassword, session?.session.id);
      invalidate(account.identity.id);
      return reply(200);
    },
  };
}
