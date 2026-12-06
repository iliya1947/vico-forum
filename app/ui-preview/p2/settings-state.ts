import { createPreviewClock } from "./clock";
import type { RegistrationSettingsHistoryChange } from "../../../db/admin-history";
import type { AuthUser } from "../../auth/request-context";
import { isBoundOwner } from "../../authorization/owner";
import type { RegistrationSettingsCapability } from "../../settings/request-context";
import type { RegistrationSettings } from "../../../db/registration-settings";
import type { UserLocaleWriter } from "../../../db/hyperdrive-user-locale";
import type { UserPrivacyCapability } from "../../../db/hyperdrive-user-privacy";
import {
  RegistrationSettingsConflictError, RegistrationSettingsForbiddenError,
  RegistrationSettingsInvariantError, RegistrationSettingsValidationError,
} from "../../../db/registration-settings-error";
import { AccountInactiveError, AccountMissingError } from "../../../db/account-state-errors";
import { UserPrivacyAccountMissingError } from "../../../db/user-privacy-error";
import type { PreviewRawBaseline } from "./raw-baseline";

/** Only the controller owns mutable settings; request capabilities bind its
 * current authenticated identity, not form fields or actor-selection headers. */
export function createP2SettingsState(baseline: PreviewRawBaseline, clock: () => Date = createPreviewClock(baseline.referenceTime)) {
  let registration: RegistrationSettings | undefined;
  const locales = new Map<string, { locale: string; updatedAt: Date }>();
  const privacy = new Map<string, boolean>();
  let presence: PreviewRawBaseline["domains"]["presence"] | undefined;
  const readPresence = () => presence ?? baseline.domains.presence;
  const showOnline = (id: string) => privacy.get(id)
    ?? baseline.domains.privacy.find(row => row.userId === id)?.showOnline ?? true;
  function readRegistration(): RegistrationSettings {
    const value = registration ?? baseline.domains.registrationSettings;
    if (!value || typeof value.googleRegistrationEnabled !== "boolean"
      || typeof value.emailRegistrationEnabled !== "boolean"
      || !Number.isInteger(value.version) || value.version < 1 || value.version > 2147483647
      || typeof value.updatedAt !== "string" || !Number.isFinite(Date.parse(value.updatedAt))) {
      throw new RegistrationSettingsInvariantError("P2 email/Google registration settings are missing or invalid");
    }
    return { ...value };
  }

  function projectUser(user: AuthUser): AuthUser {
    const saved = locales.get(user.id);
    return saved ? { ...user, locale: saved.locale, updatedAt: new Date(saved.updatedAt) } : user;
  }

  function forRequest(currentActor: () => string | null, isTransientUser: (id: string) => boolean,
    history?: (id: string, change: RegistrationSettingsHistoryChange) => void) {
    function assertOwnActive(id: string) {
      if (currentActor() !== id) throw new AccountMissingError();
      const account = baseline.users.find(row => row.identity.id === id);
      if (!account && !isTransientUser(id)) throw new AccountMissingError();
      if (account && account.state.status !== "active") throw new AccountInactiveError();
    }
    const registrationSettings: RegistrationSettingsCapability = {
      async read() { return readRegistration(); },
      async update(actorId, input) {
        if (typeof input.googleRegistrationEnabled !== "boolean" || typeof input.emailRegistrationEnabled !== "boolean"
          || !Number.isInteger(input.expectedVersion) || input.expectedVersion < 1 || input.expectedVersion > 2147483647) {
          throw new RegistrationSettingsValidationError("Invalid registration settings update");
        }
        if (!isBoundOwner(actorId, baseline.ownerUserId)) {
          throw new RegistrationSettingsForbiddenError("Only the bound Owner may update registration");
        }
        assertOwnActive(actorId);
        const before = readRegistration();
        if (before.version !== input.expectedVersion) throw new RegistrationSettingsConflictError("Stale registration settings version");
        if (before.googleRegistrationEnabled === input.googleRegistrationEnabled
          && before.emailRegistrationEnabled === input.emailRegistrationEnabled) return before;
        if (before.version >= 2147483647) throw new RegistrationSettingsConflictError("Registration settings version exhausted");
        registration = {
          googleRegistrationEnabled: input.googleRegistrationEnabled,
          emailRegistrationEnabled: input.emailRegistrationEnabled,
          version: before.version + 1,
          updatedAt: new Date().toISOString(),
        };
        const fields = ({ googleRegistrationEnabled, emailRegistrationEnabled, version }: RegistrationSettings) => ({ googleRegistrationEnabled, emailRegistrationEnabled, version });
        history?.(actorId, { action: "settings.registrationChanged", targetType: "forum-settings", targetId: "registration", targetLabel: "Registration settings", context: { before: fields(before), after: fields(registration) } });
        return { ...registration };
      },
    };
    const userLocaleWriter: UserLocaleWriter = {
      async save(actorId, locale) {
        assertOwnActive(actorId);
        // The original Settings action owns exact tag eligibility and registry
        // health, just as for the production persistence adapter.
        locales.set(actorId, { locale, updatedAt: new Date() });
      },
    };
    const userPrivacy: UserPrivacyCapability = {
      async read(actorId) {
        try { assertOwnActive(actorId); }
        catch (error) {
          if (error instanceof AccountMissingError || error instanceof AccountInactiveError) {
            throw new UserPrivacyAccountMissingError();
          }
          throw error;
        }
        return showOnline(actorId);
      },
      async save(actorId, enabled) {
        assertOwnActive(actorId);
        if (typeof enabled !== "boolean") throw new TypeError("Invalid online visibility preference");
        privacy.set(actorId, enabled);
        if (!enabled) {
          // OFF always clears presence, including repeated OFF. ON only changes
          // the preference; a new heartbeat belongs to a later capability.
          presence = readPresence().filter(row => row.userId !== actorId);
        }
      },
    };
    function recordPresence(id: string) {
      assertOwnActive(id);
      if (!showOnline(id)) return;
      const seenAt = clock();
      const before = readPresence().find(row => row.userId === id);
      if (before && seenAt.getTime() - before.seenAt.getTime() < 45000) return;
      presence = [...readPresence().filter(row => row.userId !== id), { userId: id, seenAt }];
    }
    return { registrationSettings, userLocaleWriter, userPrivacy, recordPresence };
  }
  const clearPresence = (id: string) => { presence = readPresence().filter(row => row.userId !== id); };
  return { readRegistration, projectUser, forRequest, readPresence, showOnline, clearPresence };
}
export type P2SettingsState = ReturnType<typeof createP2SettingsState>;
