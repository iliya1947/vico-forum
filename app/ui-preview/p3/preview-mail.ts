import type { AuthMailInput, AuthMailPurpose } from "../../auth/auth-mail-contract.server";
import { validatePreviewVirtualPath } from "../p0/pages-address";

export type PreviewMailMessage = { id: string; recipient: string; purpose: AuthMailPurpose };

export const previewMailLabels: Readonly<Record<AuthMailPurpose, string>> = {
  "email-verification": "Open email verification link",
  "password-reset": "Open password reset link",
  "password-create": "Open password creation link",
  "email-change-confirmation": "Open old email confirmation link",
  "email-change-verification": "Open new email verification link",
};

/** Recognize the actual credential landing addresses without publishing
 * their private query/fragment to controller state. */
export function containsMailProof(path: string, origin: string): boolean {
  const url = new URL(path, origin);
  return /\/(?:verify-email|reset-password|settings\/account)\/?$/u.test(url.pathname)
    && (url.searchParams.has("token") || new URLSearchParams(url.hash.slice(1)).has("token"));
}

/** Accepted synthetic auth/account mail; lifetime is one embedded runtime.
 * The parent receives opaque IDs and labels, never proof-bearing URLs. */
export function createPreviewMailInbox(origin: string) {
  const messages = new Map<string, PreviewMailMessage & { path: string }>();
  return {
    accept(input: AuthMailInput) {
      if (!Object.hasOwn(previewMailLabels, input.purpose)) return false;
      const target = new URL(input.actionURL);
      if (target.origin !== origin) throw new Error("Invalid preview auth mail origin");
      const path = validatePreviewVirtualPath(target.pathname + target.search + target.hash);
      const key = JSON.stringify([input.recipient, input.purpose]);
      messages.set(key, { id: crypto.randomUUID(), recipient: input.recipient, purpose: input.purpose, path });
      return true;
    },
    list(): PreviewMailMessage[] {
      return [...messages.values()].map(({ id, recipient, purpose }) => ({ id, recipient, purpose }));
    },
    path(id: string): string | undefined {
      return [...messages.values()].find(message => message.id === id)?.path;
    },
    clear() { messages.clear(); },
  };
}
