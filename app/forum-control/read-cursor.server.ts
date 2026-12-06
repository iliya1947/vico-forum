import { canonicalJson, InvalidTransportInput, parseUniqueJson } from "./transport-wire.server";

function bytes(value: string) { return new TextEncoder().encode(value); }
function hex(value: ArrayBuffer) { return Array.from(new Uint8Array(value), byte => byte.toString(16).padStart(2, "0")).join(""); }

export class InvalidReadCursorError extends Error {
  constructor() { super("Invalid read cursor"); }
}

/** Closed per-tool, grant and filter cursor. The native reader still validates
 * the enclosed keyset and resource-specific pagination constraints. */
export async function scopedReadCursor(secret: string, scope: readonly unknown[]) {
  const key = await crypto.subtle.importKey("raw", bytes(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign", "verify"]);
  const payload = (position: unknown) => bytes(canonicalJson(["forum-control-read-cursor-v1", scope, position]));
  return {
    async encode(position: unknown): Promise<string | null> {
      if (position === undefined || position === null) return null;
      return JSON.stringify([hex(await crypto.subtle.sign("HMAC", key, payload(position))), position]);
    },
    async decode(cursor: unknown): Promise<unknown> {
      if (cursor === undefined) return undefined;
      if (typeof cursor !== "string") throw new InvalidReadCursorError();
      let pair: unknown;
      // Bound JSON nesting before canonicalization and reject ambiguous keys.
      try { pair = parseUniqueJson(cursor); }
      catch (error) {
        if (error instanceof InvalidTransportInput) throw new InvalidReadCursorError();
        throw error;
      }
      if (!Array.isArray(pair) || pair.length !== 2 || typeof pair[0] !== "string" ||
          !/^[0-9a-f]{64}$/.test(pair[0]) || pair[1] == null) throw new InvalidReadCursorError();
      const signature = Uint8Array.from(pair[0].match(/../g)!, byte => Number.parseInt(byte, 16));
      if (!await crypto.subtle.verify("HMAC", key, signature, payload(pair[1]))) throw new InvalidReadCursorError();
      return pair[1];
    },
  };
}
