import { isPostgresAvailabilityFailure } from "../app/localization/persistent-registry";
import { isPostgresConnectionTimeout, isPostgresQueryTimeout } from "./postgres-deadlines";

/** Call only at the owning pg read/lease, with the driver's immediate error. */
export function isDirectPostgresReadUnavailable(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const { code, message } = error as { code?: unknown; message?: unknown };
  // The general timeout helpers also traverse causes; this boundary does not.
  const direct = { code, message };
  return isPostgresAvailabilityFailure(error)
    || isPostgresConnectionTimeout(direct) || isPostgresQueryTimeout(direct);
}
