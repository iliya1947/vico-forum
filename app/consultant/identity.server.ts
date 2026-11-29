import type { AuthSession } from "../auth/request-context";

/** A domain-separated digest of the opaque DB session ID, never the bearer
 * token. A renewal of this session preserves it; a different session does not.
 * This is only a mismatch guard, not proof of authentication or authorization. */
export async function consultantSessionBinding(session: AuthSession | null): Promise<string | null> {
  if (!session?.session.id || !session.user.id || session.session.userId !== session.user.id) return null;
  const bytes = new TextEncoder().encode(JSON.stringify(["vico-consultant-session-v1", session.user.id, session.session.id]));
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, "0")).join("");
}
