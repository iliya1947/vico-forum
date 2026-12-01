import { InvalidOwnerProfileSessionCursorError } from "./owner-profile-errors";

export type OwnerProfileSessionCursor = { v: 1; resource: "profile-sessions"; targetId: string; at: string; id: string };
const EXACT_TIME = /^([1-9][0-9]{3})-(0[1-9]|1[0-2])-(0[1-9]|[12][0-9]|3[01])T([01][0-9]|2[0-3]):([0-5][0-9]):([0-5][0-9])\.([0-9]{6})Z$/;

export function safeId(value: unknown): value is string {
  return typeof value === "string" && value.length > 0 && value.length <= 200 &&
    ![...value].some(char => { const cp = char.codePointAt(0) ?? 0; return cp < 32 || cp === 127; });
}
export function exactTimestamp(value: unknown): value is string {
  if (typeof value !== "string" || !EXACT_TIME.test(value)) return false;
  const millis = value.slice(0, 23) + "Z";
  const date = new Date(millis);
  return Number.isFinite(date.getTime()) && date.toISOString() === millis;
}
export function encodeBase64Url(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
function decodeBase64Url(value: string): string {
  const padded = value.replace(/-/g, "+").replace(/_/g, "/") + "=".repeat((4 - value.length % 4) % 4);
  const binary = atob(padded);
  return new TextDecoder("utf-8", { fatal: true }).decode(Uint8Array.from(binary, char => char.charCodeAt(0)));
}
export function parseOwnerProfileSessionCursor(value: string | undefined, targetId: string): OwnerProfileSessionCursor | null {
  if (value === undefined) return null;
  if (!safeId(targetId) || typeof value !== "string" || value.length < 4 || value.length > 1100 ||
      !value.startsWith("v1.") || !/^[A-Za-z0-9_-]+$/.test(value.slice(3))) {
    throw new InvalidOwnerProfileSessionCursorError();
  }
  try {
    const json = decodeBase64Url(value.slice(3));
    if (encodeBase64Url(json) !== value.slice(3)) throw new Error("Noncanonical cursor");
    const obj: unknown = JSON.parse(json);
    if (!obj || typeof obj !== "object" || Array.isArray(obj)) throw new Error("Invalid cursor");
    const result = obj as Record<string, unknown>;
    if (Object.keys(result).sort().join(",") !== "at,id,resource,targetId,v" ||
        result.v !== 1 || result.resource !== "profile-sessions" ||
        result.targetId !== targetId || !safeId(result.id) || !exactTimestamp(result.at)) {
      throw new Error("Invalid cursor");
    }
    return result as OwnerProfileSessionCursor;
  } catch {
    throw new InvalidOwnerProfileSessionCursorError();
  }
}
