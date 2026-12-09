import { createContext } from "react-router";
import { DEFAULT_ATTACHMENT_MAX_BYTES } from "./attachment-validation";

// null means configured but invalid. With no setting, use the existing product limit.
export const attachmentUploadMaxBytesContext = createContext<number | null>(DEFAULT_ATTACHMENT_MAX_BYTES);

export function parseAttachmentUploadMaxBytes(value: unknown): number | null {
  if (value === undefined) return DEFAULT_ATTACHMENT_MAX_BYTES;
  if (typeof value !== "string" || !/^[1-9][0-9]*$/u.test(value)) return null;
  const bytes = Number(value);
  // The environment can lower the current 50 MB policy, not raise it by itself.
  return Number.isSafeInteger(bytes) && bytes <= DEFAULT_ATTACHMENT_MAX_BYTES && String(bytes) === value
    ? bytes
    : null;
}
