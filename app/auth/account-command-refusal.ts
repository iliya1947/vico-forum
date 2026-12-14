export type AccountCommand = "change-email" | "confirm-email-change" | "unlink-account";

// These codes describe the requested account change, not an unrelated write
// (such as accounting for an attempt) or the current state of the account.
export const accountRefusalCodes = {
  "temporarily-unavailable": "VICO_ACCOUNT_COMMAND_UNAVAILABLE",
  "session-required": "VICO_ACCOUNT_SESSION_REQUIRED",
  "account-changed": "VICO_ACCOUNT_IDENTITY_CHANGED",
  "unlink-refused": "VICO_ACCOUNT_UNLINK_REFUSED",
} as const;

export type AccountCommandRefusal = keyof typeof accountRefusalCodes;

export function accountCommandRefusal(command: AccountCommand, status: number, body: unknown): AccountCommandRefusal | null {
  if (!body || typeof body !== "object" || Array.isArray(body) || "status" in body ||
    !("operation" in body) || body.operation !== command || !("code" in body)) return null;
  if (status === 503 && body.code === accountRefusalCodes["temporarily-unavailable"]) return "temporarily-unavailable";
  if (status === 401 && body.code === accountRefusalCodes["session-required"]) return "session-required";
  if (status === 409 && body.code === accountRefusalCodes["account-changed"]) return "account-changed";
  if (command === "unlink-account" && status === 409 && body.code === accountRefusalCodes["unlink-refused"]) return "unlink-refused";
  return null;
}
