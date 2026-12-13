export type CredentialMode = "sign-in" | "sign-up";

export function safeForumReturnPath(locale: string, pathname: string, search = "", hash = ""): string {
  const localeRoot = `/${encodeURIComponent(locale)}`;
  const localPath = pathname.startsWith("/") && !pathname.startsWith("//")
    && (pathname === localeRoot || pathname.startsWith(`${localeRoot}/`));
  if (!localPath) return localeRoot;
  // Account mail proofs must never become a nested returnTo query, including
  // when the protected landing renders its guest/error shell before capture.
  let accountLanding: boolean;
  try { accountLanding = /\/settings\/account\/?$/i.test(decodeURIComponent(pathname)); }
  catch { return localeRoot; }
  const sensitive = (value: string) => [...new URLSearchParams(value.slice(1)).keys()]
    .some(key => /^(?:token|purpose|callbackURL|returnTo)$/i.test(key));
  if (accountLanding || sensitive(search) || sensitive(hash)) return pathname;
  return `${pathname}${search.startsWith("?") ? search : ""}${hash.startsWith("#") ? hash : ""}`;
}

export function credentialPagePath(locale: string, mode: CredentialMode, returnTo: string): string {
  return `/${encodeURIComponent(locale)}/${mode}?returnTo=${encodeURIComponent(credentialReturnPath(locale, returnTo))}`;
}

/** Remap only a destination already accepted by the old locale's redirect guard. */
export function credentialLocaleSearch(locale: string, targetLocale: string, search: string): string {
  const query = new URLSearchParams(search);
  if (!query.has("returnTo")) return search;
  const safe = credentialReturnPath(locale, query.get("returnTo"));
  const oldRoot = `/${encodeURIComponent(locale)}`;
  const newRoot = `/${encodeURIComponent(targetLocale)}`;
  const remapped = `${newRoot}${safe.slice(oldRoot.length)}`;
  query.set("returnTo", credentialReturnPath(targetLocale, remapped));
  return `?${query}`;
}

/** Never follow an outside-origin or cross-locale redirect supplied by a client. */
export function credentialReturnPath(locale: string, requested: string | null): string {
  const fallback = `/${encodeURIComponent(locale)}`;
  if (!requested || !requested.startsWith("/") || requested.startsWith("//")) return fallback;
  try {
    const url = new URL(requested, "https://forum.invalid");
    if (url.origin !== "https://forum.invalid") return fallback;
    return safeForumReturnPath(locale, url.pathname, url.search, url.hash);
  } catch {
    return fallback;
  }
}

/** Email links use the AUTH-01 path-only return contract. Strip query/fragment
 * from ordinary forum destinations and reject auth recursion or ambiguous paths. */
function allowedVerificationReturnPath(locale: string, requested: string | null): string | null {
  const root = `/${encodeURIComponent(locale)}`;
  if (!requested || requested.length > 8192 || !requested.startsWith("/") ||
      requested.startsWith("//") || requested.trim() !== requested) return null;
  let decoded = requested.split(/[?#]/, 1)[0];
  const original = decoded;
  try {
    for (let i = 0; i < 4; i++) {
      if (/[\\\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/u.test(decoded) ||
          /%(?:2f|5c|3f|23)/i.test(decoded) ||
          decoded.split("/").some(part => part === "." || part === "..")) return null;
      const next = decodeURIComponent(decoded);
      if (next === decoded) {
        if (decoded !== root && !decoded.startsWith(root + "/")) return null;
        const first = decoded.slice(root.length + 1).split("/")[0];
        if (["sign-in", "sign-up", "verify-email", "resend-verification", "forgot-password", "reset-password"].includes(first)) return null;
        return new URL(original, "https://forum.invalid").pathname;
      }
      decoded = next;
    }
  } catch { /* Invalid percent encoding. */ }
  return null;
}

export function verificationReturnPath(locale: string, requested: string | null): string {
  return allowedVerificationReturnPath(locale, requested) ?? `/${encodeURIComponent(locale)}`;
}

/** Replace only the first path segment after the recovery form's guard has
 * proved its decoded value is the old locale. Preserve the remainder as encoded. */
export function recoveryLocaleSearch(locale: string, targetLocale: string, search: string): string {
  const values = new URLSearchParams(search).getAll("returnTo");
  if (values.length !== 1) return "";
  const path = allowedVerificationReturnPath(locale, values[0]);
  if (path === null) return "";
  const nextSegment = path.indexOf("/", 1);
  const suffix = nextSegment === -1 ? "" : path.slice(nextSegment);
  const remapped = allowedVerificationReturnPath(targetLocale, `/${encodeURIComponent(targetLocale)}${suffix}`);
  return remapped === null ? "" : "?" + new URLSearchParams({ returnTo: remapped }).toString();
}

export function verificationPagePath(locale: string, mode: "resend-verification" | "verify-email", returnTo: string): string {
  return `/${encodeURIComponent(locale)}/${mode}?returnTo=${encodeURIComponent(verificationReturnPath(locale, returnTo))}`;
}
