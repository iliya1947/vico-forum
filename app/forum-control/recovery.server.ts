import { decodeTransportJson, isRecord, readBoundedBody } from "./transport-wire.server";
import type { GitHubInboxBinding } from "./github-transport.server";

export const actionsIssuer = "https://token.actions.githubusercontent.com";
export const recoveryWorkflow = "forum-control-recovery.yml";
export interface ActionsRecoveryBinding {
  /** A protected branch, plus the separately pinned immutable workflow commit. */
  readonly ref: string;
  readonly sha: string;
}
export function validateRecoveryBinding(binding: ActionsRecoveryBinding): void {
  if (!/^refs\/heads\/[a-zA-Z0-9_/-]{1,100}$/.test(binding.ref) || binding.ref.includes("..") ||
      binding.ref.includes("//") || binding.ref.endsWith("/") || !/^[0-9a-f]{40}$/.test(binding.sha))
    throw new Error("Invalid Actions recovery binding");
}
function bytes(value: string): Uint8Array<ArrayBuffer> {
  if (!/^[a-zA-Z0-9_-]+$/.test(value)) throw new Error("Invalid JWT encoding");
  return Uint8Array.from(atob(value.replace(/-/g, "+").replace(/_/g, "/")), c => c.charCodeAt(0));
}
/** Fixed issuer/JWKS; never discover or fetch a token-controlled key URL.
 * The optional fetch seam belongs only to trusted local composition. */
export function createActionsRecoveryVerifier(inbox: GitHubInboxBinding, binding: ActionsRecoveryBinding,
  audience: string, fetcher: typeof fetch = fetch) {
  validateRecoveryBinding(binding);
  const url = new URL(audience);
  if (url.href !== url.origin + "/api/forum-control/actions" ||
      (url.protocol !== "https:" && !["127.0.0.1", "localhost", "[::1]"].includes(url.hostname)))
    throw new Error("Invalid recovery audience");
  return async (request: Request): Promise<boolean> => {
    try {
      if (request.headers.has("Cookie")) return false;
      const token = /^Bearer ([a-zA-Z0-9_.-]{1,16384})$/.exec(request.headers.get("Authorization") ?? "")?.[1];
      const parts = token?.split("."); if (!parts || parts.length !== 3) return false;
      const head = decodeTransportJson(bytes(parts[0])), claims = decodeTransportJson(bytes(parts[1]));
      if (!isRecord(head) || !Object.keys(head).every(k => ["alg", "kid", "typ", "x5t"].includes(k)) || head.alg !== "RS256" || head.typ !== "JWT" ||
          typeof head.kid !== "string" || head.kid.length < 1 || head.kid.length > 200 || !isRecord(claims)) return false;
      const now = Math.floor(Date.now() / 1000), repo = inbox.owner + "/" + inbox.repository;
      if (claims.iss !== actionsIssuer || claims.aud !== audience || claims.repository_id !== inbox.repositoryId ||
          claims.repository_owner_id !== inbox.repositoryOwnerId || claims.repository !== repo || claims.repository_visibility !== "private" ||
          claims.ref !== binding.ref || claims.sha !== binding.sha || claims.workflow_sha !== binding.sha ||
          claims.workflow_ref !== repo + "/.github/workflows/" + recoveryWorkflow + "@" + binding.ref ||
          claims.event_name !== "workflow_dispatch" || claims.runner_environment !== "github-hosted" ||
          claims.run_attempt !== "1" || typeof claims.run_id !== "string" || !/^[1-9][0-9]{0,19}$/.test(claims.run_id) ||
          typeof claims.jti !== "string" || !claims.jti || claims.jti.length > 200 ||
          ![claims.iat, claims.nbf, claims.exp].every(v => typeof v === "number" && Number.isSafeInteger(v)) ||
          Number(claims.nbf) > now || Number(claims.iat) > now + 30 || Number(claims.iat) < now - 600 ||
          Number(claims.exp) <= now || Number(claims.exp) > Number(claims.iat) + 600) return false;
      // Subject formats can be account-customized. Numeric repo/owner IDs,
      // workflow/ref/SHA and event above are the authority; require a subject
      // but do not substitute a guessed name-based subject for those checks.
      if (typeof claims.sub !== "string" || !claims.sub || claims.sub.length > 1024) return false;
      const response = await fetcher(actionsIssuer + "/.well-known/jwks", { redirect: "manual", signal: AbortSignal.timeout(5000) });
      if (response.status !== 200) return false;
      const jwks = decodeTransportJson(await readBoundedBody(response, 65536));
      if (!isRecord(jwks) || !Array.isArray(jwks.keys) || jwks.keys.length > 20) return false;
      const candidates = jwks.keys.filter(k => isRecord(k) && k.kid === head.kid);
      if (candidates.length !== 1) return false;
      const jwk = candidates[0];
      if (!isRecord(jwk) || jwk.kty !== "RSA" || jwk.use !== "sig" || jwk.alg !== "RS256" ||
          typeof jwk.n !== "string" || typeof jwk.e !== "string" || jwk.e.length > 16 || jwk.n.length > 1400 || bytes(jwk.n).length < 256 || Object.hasOwn(jwk, "d")) return false;
      // Carry validated RSA fields structurally, without a DOM-only type alias.
      // Preserve metadata such as key_ops for WebCrypto's own import checks.
      const key = await crypto.subtle.importKey("jwk", { ...jwk, kty: jwk.kty, n: jwk.n, e: jwk.e, alg: jwk.alg, use: jwk.use },
        { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["verify"]);
      return await crypto.subtle.verify("RSASSA-PKCS1-v1_5", key, bytes(parts[2]), new TextEncoder().encode(parts[0] + "." + parts[1]));
    } catch { return false; }
  };
}
