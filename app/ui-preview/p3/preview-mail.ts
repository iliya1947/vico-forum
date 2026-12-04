import type { AuthMailInput } from "../../auth/auth-mail-contract.server";
import { validatePreviewVirtualPath } from "../p0/pages-address";

export type PreviewRecoveryMessage = { id: string; recipient: string };

/** Only accepted synthetic reset mail; lifetime is the embedded controller.
 * The parent receives opaque IDs, never the proof or recovery URL. */
export function createPreviewRecoveryInbox(origin: string) {
  const messages = new Map<string, PreviewRecoveryMessage & { path: string }>();
  return {
    accept(input: AuthMailInput) {
      if (input.purpose !== "password-reset") return false;
      const target = new URL(input.actionURL);
      if (target.origin !== origin) throw new Error("Invalid preview recovery mail origin");
      const path = validatePreviewVirtualPath(target.pathname + target.search + target.hash);
      messages.set(input.recipient, { id: input.operationId, recipient: input.recipient, path });
      return true;
    },
    list(): PreviewRecoveryMessage[] {
      return [...messages.values()].map(({ id, recipient }) => ({ id, recipient }));
    },
    path(id: string): string | undefined {
      return [...messages.values()].find(message => message.id === id)?.path;
    },
    clear() { messages.clear(); },
  };
}
