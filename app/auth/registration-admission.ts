import type { BetterAuthOptions } from "better-auth";
import { eq } from "drizzle-orm";
import type { NodePgDatabase } from "drizzle-orm/node-postgres";
import { forumRegistrationSettings } from "../../db/schema";
import { RegistrationSettingsInvariantError, type RegistrationFlags } from "../../db/registration-settings";

type UserInfoValidator = NonNullable<NonNullable<BetterAuthOptions["user"]>["validateUserInfo"]>;

/** Shared uncached SET-02 read. The preflight does not replace the actual
 * create-user check and never depends on the submitted identity. */
export async function readRegistrationFlags(database: NodePgDatabase, lockForCreate = false): Promise<RegistrationFlags> {
  const query = database.select({
    googleRegistrationEnabled: forumRegistrationSettings.googleRegistrationEnabled,
    emailRegistrationEnabled: forumRegistrationSettings.emailRegistrationEnabled,
  }).from(forumRegistrationSettings).where(eq(forumRegistrationSettings.id, 1));

  // The native email and OAuth creation transactions own this connection.
  // A shared row lock orders creation commits against the owner’s settings update.
  const rows = await (lockForCreate ? query.for("share") : query);
  if (rows.length !== 1 || typeof rows[0].googleRegistrationEnabled !== "boolean"
    || typeof rows[0].emailRegistrationEnabled !== "boolean") {
    throw new RegistrationSettingsInvariantError("Registration settings singleton is missing or invalid");
  }
  return rows[0];
}

/**
 * Better Auth 1.7.7 invokes this gate only at the actual user-provisioning seam.
 * An OAuth sign-in or explicit account link is not new registration.
 */
export function createRegistrationAdmission(database: NodePgDatabase): UserInfoValidator {
  return async ({ source }) => {
    if (source.action !== "create-user") return;

    const method = source.method === "email-password"
      ? "email" : source.method === "oauth" && source.oauth?.providerId === "google"
        ? "google" : null;
    // Do not silently open unsupported registration methods added by future auth plugins.
    if (!method) {
      return { error: "vico_registration_method_unsupported", errorDescription: "This registration method is unavailable." };
    }

    // Re-read at actual creation; the earlier email challenge preflight is not authority.
    const flags = await readRegistrationFlags(database, true);

    if (method === "google" && !flags.googleRegistrationEnabled) {
      return { error: "vico_google_registration_closed", errorDescription: "New Google registrations are closed." };
    }
    if (method === "email" && !flags.emailRegistrationEnabled) {
      return { error: "vico_email_registration_closed", errorDescription: "New email registrations are closed." };
    }
  };
}
