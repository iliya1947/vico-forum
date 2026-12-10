/** Equality only, not a credential. The random session token remains server-side. */
export async function authSessionPresentationStamp(sessionToken: string): Promise<string> {
  const payload = new TextEncoder().encode(JSON.stringify(["vico.auth-presentation.v2", sessionToken]));
  const digest = await crypto.subtle.digest("SHA-256", payload);
  return Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, "0")).join("");
}
