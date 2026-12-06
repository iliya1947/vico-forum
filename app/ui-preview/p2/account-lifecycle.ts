import { safeMailAddress } from "../../auth/auth-mail-contract.server";
import { verificationMailDestination } from "../../auth/auth-mail-urls.server";
import { deliverLifecycleMail, type AuthMailRuntime } from "../../auth/auth-mail.server";
import { validateAccountSecurityWire } from "../../auth/account-security-wire.server";
import type { AuthSession, AccountSecuritySnapshot } from "../../auth/request-context";
import type { IssuedLifecycleProof } from "../../auth/lifecycle-state.server";
import type { PreviewRawUser } from "./raw-baseline";
import { previewAuthHttpFailure, type AccountOperation, type P2AuthFault } from "./credential-lifecycle";

type Phase = "old-address" | "new-address";
type Pending = IssuedLifecycleProof & { phase: Phase; sessionId: string; oldEmail: string; newEmail: string };
const headers = { "Cache-Control": "private, no-store", "Referrer-Policy": "no-referrer" };
const result = (status: number, code?: string) => Response.json(code ? {code} : {status:true}, {status, headers});
const invalid = () => result(400, "INVALID_ACCOUNT_OPERATION");
const conflict = () => result(409, "ACCOUNT_CONFLICT");

/** Preview-only capability backing the canonical account HTTP commands. All
 * state and mail proofs are local to one synthetic account controller. */
export function createP2AccountLifecycle(ports: {
  current(): AuthSession | null;
  byId(id: string): PreviewRawUser | undefined;
  byEmail(email: string): PreviewRawUser | undefined;
  verified(account: PreviewRawUser): boolean;
  fresh(session: AuthSession): boolean;
  commitEmail(id: string, email: string, keepSessionId: string): void;
  unlinkGoogle(id: string): void;
}, fault?: P2AuthFault) {
  const pending = new Map<string, Pending>();
  const live = (id: string) => {
    const value = pending.get(id);
    return value && value.expiresAt.getTime() > Date.now() ? value : undefined;
  };
  async function issue(session: AuthSession, account: PreviewRawUser, newEmail: string, phase: Phase,
    destination: ReturnType<typeof verificationMailDestination>, mail?: AuthMailRuntime) {
    const generation = crypto.randomUUID();
    const proof: Pending = {
      claims: { userId: account.identity.id, purpose: "email-change", phase, generation },
      token: "preview-email-" + generation,
      expiresAt: new Date(Date.now() + 60 * 60_000),
      recipient: phase === "old-address" ? account.identity.email : newEmail,
      savedLocale: account.identity.locale,
      phase, sessionId: session.session.id, oldEmail: account.identity.email, newEmail,
    };
    pending.set(account.identity.id, proof);
    await deliverLifecycleMail(mail, undefined, proof,
      phase === "old-address" ? "email-change-confirmation" : "email-change-verification", destination);
  }
  return {
    invalidate(id: string) { pending.delete(id); },
    pendingFor(id: string): AccountSecuritySnapshot["pendingEmailChange"] {
      const proof = live(id);
      return proof ? {phase:proof.phase,expiresAt:proof.expiresAt.toISOString()} : null;
    },
    proofFor(id: string) { return live(id)?.token; },
    async handle(request: Request, mail?: AuthMailRuntime): Promise<Response | null> {
      const url = new URL(request.url);
      const path = url.pathname;
      const operations: readonly AccountOperation[] = ["change-email", "confirm-email-change", "unlink-account"];
      const operation = operations.find(operation => path === "/api/auth/" + operation);
      if (!operation) return null;
      if (request.method !== "POST") return new Response(null,{status:405,headers:{...headers,Allow:"POST"}});
      const origin = request.headers.get("Origin");
      if (origin !== null && origin !== url.origin) return result(403,"INVALID_ORIGIN");
      const wire = await validateAccountSecurityWire(request, url.origin + "/api/auth");
      if (wire) return wire.response;
      let body: Record<string, unknown>;
      try { body = await request.json() as Record<string, unknown>; }
      catch { return invalid(); }
      const session = ports.current();
      if (!session) return result(401,"UNAUTHORIZED");
      if (request.headers.get("x-vico-account-user") !== session.user.id ||
        request.headers.get("x-vico-account-session") !== session.session.id) return conflict();
      if (!ports.fresh(session)) return invalid();
      const account = ports.byId(session.user.id);
      if (!account || account.state.status !== "active") return result(401,"UNAUTHORIZED");
      if (path.endsWith("/unlink-account")) {
        if (Object.keys(body).some(key => key !== "accountId" && key !== "providerId") ||
          (body.providerId !== undefined && body.providerId !== "google") ||
          typeof body.accountId !== "string") return invalid();
        if (body.accountId !== "preview-google-account:" + account.identity.id ||
          !account.methods.includes("google") || !account.methods.includes("password") ||
          !account.credentialPassword || !ports.verified(account)) return conflict();
        const blocked = previewAuthHttpFailure(fault, operation);
        if (blocked) return blocked;
        ports.unlinkGoogle(account.identity.id);
        return result(200);
      }
      if (!ports.verified(account)) return invalid();
      if (body.callbackURL !== undefined && typeof body.callbackURL !== "string") return invalid();
      let destination: ReturnType<typeof verificationMailDestination>;
      try { destination = verificationMailDestination(body.callbackURL as string | undefined,url.origin); }
      catch { return invalid(); }
      if (path.endsWith("/change-email")) {
        if (Object.keys(body).some(key => key !== "newEmail" && key !== "callbackURL") ||
          typeof body.newEmail !== "string") return invalid();
        const email = body.newEmail.trim().toLowerCase();
        if (!safeMailAddress(email) || email === account.identity.email) return invalid();
        const blocked = previewAuthHttpFailure(fault, operation);
        if (blocked) return blocked;
        await issue(session,account,email,"old-address",destination,mail);
        return result(200);
      }
      if (Object.keys(body).some(key => key !== "token" && key !== "callbackURL") ||
        typeof body.token !== "string") return invalid();
      const proof = live(account.identity.id);
      if (!proof || proof.token !== body.token || proof.sessionId !== session.session.id ||
        proof.oldEmail !== account.identity.email) return invalid();
      const blocked = previewAuthHttpFailure(fault, operation)
        ?? previewAuthHttpFailure(fault, proof.phase === "old-address" ? "confirm-email-change-old" : "confirm-email-change-new");
      if (blocked) return blocked;
      if (proof.phase === "old-address") {
        await issue(session,account,proof.newEmail,"new-address",destination,mail);
        return result(200);
      }
      const existing = ports.byEmail(proof.newEmail);
      if (existing && existing.identity.id !== account.identity.id) return conflict();
      ports.commitEmail(account.identity.id,proof.newEmail,session.session.id);
      pending.delete(account.identity.id);
      return result(200);
    },
  };
}
