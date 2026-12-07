import { createContext } from "react-router";
import { DEFAULT_ATTACHMENT_MAX_BYTES } from "./attachment-validation";

// Null means a supplied but invalid setting; absent configuration preserves the shipped default.
export const attachmentUploadMaxBytesContext = createContext<number | null>(DEFAULT_ATTACHMENT_MAX_BYTES);

export function parseAttachmentUploadMaxBytes(value: unknown): number | null {
  if (value === undefined) return DEFAULT_ATTACHMENT_MAX_BYTES;
  if (typeof value !== "string" || !/^[1-9][0-9]*$/u.test(value)) return null;
  const bytes = Number(value);
  return Number.isSafeInteger(bytes) && String(bytes) === value ? bytes : null;
}
