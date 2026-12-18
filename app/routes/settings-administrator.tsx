import { useRef } from "react";
import { useAdministrativeRouting } from "../administrative-routing/provider";
import { data, Link, useLoaderData, type RouterContextProvider } from "react-router";
import { useCommonTranslation } from "../localization/common-translation-context";
import { authSessionForRequest } from "../auth/request-context";
import { useHeaderAuthUser } from "../auth/auth-controls";
import { authorizationForRequest, authorizationOwnerContext } from "../authorization/request-context";
import { isBoundOwner } from "../authorization/owner";
import { AuthorizationUnavailableError } from "../../db/authorization-service";
import { ADMIN_ADMISSION_PERMISSIONS, adminAccess } from "../admin/access";
import type { PermissionKey } from "../authorization/catalog";
import {
  ATTENTION_MODES, allowedAdminEntries, allowedAttentionEntries,
  canEnterAdministratorPreferences, type AdminEntryId,
  type AttentionEntryMode, type AttentionEntryGroup,
} from "../settings/workspace-access";
import {
  useAdministratorPreferenceSnapshot, retryAdministratorPreferences, updateAdministratorPreferences,
  selectAdminEntry, selectAttentionEntry,
} from "../settings/administrator-preferences";
import { SettingsShell } from "../settings/shell";
import { ForumRouteError } from "../forum/ui";
import { settingsPrivateHeaders } from "./settings";

export function headers() { return settingsPrivateHeaders; }

export async function loader({ params, context }: {
  params: { locale?: string }; context: RouterContextProvider;
}) {
  const session = authSessionForRequest(context);
  if (!session) throw new Response("Unauthenticated", { status: 401, headers: settingsPrivateHeaders });
  try {
    const permissions = authorizationForRequest(context).forUser(session.user.id);
    const resolved = await Promise.all(ADMIN_ADMISSION_PERMISSIONS.map(async key =>
      await permissions.has(key) ? key : null));
    const allowed = new Set<PermissionKey>(resolved.filter((key): key is NonNullable<typeof key> => key !== null));
    const admin = allowedAdminEntries(adminAccess(allowed));
    const [signals, duplicates, details, security, complaints, priorities, appeals] = await Promise.all([
      permissions.has("forum.solution.manageAny"),
      permissions.has("forum.helpDuplicate.manage"),
      permissions.has("forum.helpNeedsDetails.manage"),
      permissions.has("forum.attachmentSecurity.read"),
      permissions.has("forum.complaint.review"),
      permissions.has("forum.complaint.priority.manage"),
      permissions.has("forum.complaint.appeal.review"),
    ]);
    const attention = allowedAttentionEntries({
      canViewSignals: signals || duplicates || details,
      canReadSecurity: security,
      canReviewComplaints: complaints,
      canReviewAppeals: appeals,
      canManageComplaintPriorities: priorities,
    });
    if (!canEnterAdministratorPreferences(admin, attention)) throw new Response("Forbidden", {
      status: 403, headers: settingsPrivateHeaders,
    });
    return data({
      locale: params.locale ?? "en",
      accountId: session.user.id,
      canViewForum: isBoundOwner(session.user.id, context.get(authorizationOwnerContext)),
      admin, attention,
    }, { headers: settingsPrivateHeaders });
  } catch (error) {
    if (error instanceof AuthorizationUnavailableError) throw new Response("Unavailable", {
      status: 503, headers: settingsPrivateHeaders,
    });
    throw error;
  }
}

const adminLabels = {
  overview: "adminOverview", forum: "adminForum", users: "adminUsers",
  measures: "measuresAdmin", roles: "adminRoles", history: "adminHistory",
} as const satisfies Record<AdminEntryId, string>;
const modeLabels = {
  signals: "attentionModeSignals", complaints: "attentionModeComplaints",
  security: "attentionModeSecurity",
} as const satisfies Record<AttentionEntryMode, string>;
const groupLabels = {
  "needs-details": "helpSolutionsFilterNeedsDetails",
  "needs-review": "helpSolutionNeedsReview",
  "solution-outdated": "helpSolutionOutdated",
  duplicate: "helpDuplicateBadge", appeals: "helpAttentionAppeals",
  mixed: "helpAttentionMixed", group1: "complaintQueueHeading",
  group2: "complaintAppealsHeading", group3: "complaintHistoryHeading",
  attachments: "attentionSecurityAttachments",
} as const satisfies Record<AttentionEntryGroup, string>;

export default function SettingsAdministratorRoute() {
  const state = useLoaderData<typeof loader>();
  const { t } = useCommonTranslation();
  const routing = useAdministrativeRouting();
  const headerAccountId = useHeaderAuthUser()?.id;
  // A still-mounted route must never read/write account A's browser preferences for B.
  const accountId = headerAccountId === state.accountId ? state.accountId : null;
  const {values: prefs, temporary} = useAdministratorPreferenceSnapshot(accountId);
  const save = (changes: Parameters<typeof updateAdministratorPreferences>[1]) =>
    updateAdministratorPreferences(accountId, changes);
  const adminSelect = useRef<HTMLSelectElement>(null);
  const usingAdminFallback = !state.admin.includes(prefs.adminDefault);
  const selectedAdmin = usingAdminFallback ? state.admin[0] : prefs.adminDefault;
  const modes = ATTENTION_MODES.filter(mode => state.attention[mode].length > 0);
  const selectedMode = modes.includes(prefs.attentionDefaultMode)
    ? prefs.attentionDefaultMode : modes[0];
  const groups = selectedMode ? state.attention[selectedMode] : [];
  const selectedGroup = groups.includes(prefs.attentionDefaultGroup)
    ? prefs.attentionDefaultGroup : groups[0];

  return <SettingsShell locale={state.locale} canViewForum={state.canViewForum} current="administrator">
    <section className="admin-overview settings-overview settings-administrator" aria-labelledby="settings-administrator-heading">
      <h2 id="settings-administrator-heading">{t("settingsAdministrator")}</h2>
      {temporary ? <>
        <p role="status">{t("settingsAdminTemporary")}</p>
        <button type="button" disabled={!accountId} onClick={() => retryAdministratorPreferences(accountId)}>
          {t("settingsAdminRetrySave")}
        </button>
      </> : <p>{t("settingsAdminLocalHint")}</p>}
      {state.admin.length ? <fieldset className="settings-workspace-fieldset">
        <legend>{t("settingsAdminNavigation")}</legend>
        <label htmlFor="settings-admin-entry">{t("settingsAdminOpenBehavior")}</label>
        <select id="settings-admin-entry" disabled={!accountId} value={prefs.adminEntry}
          onChange={event => save({ adminEntry: event.currentTarget.value as "default" | "last" })}>
          <option value="default">{t("settingsAdminUseDefault")}</option>
          <option value="last">{t("settingsAdminUseLast")}</option>
        </select>
        <label htmlFor="settings-admin-default">{t("settingsAdminDefaultDestination")}</label>
        <select id="settings-admin-default" ref={adminSelect} disabled={!accountId} value={selectedAdmin}
          onChange={event => save({ adminDefault: event.currentTarget.value as AdminEntryId })}>
          {state.admin.map(id => <option key={id} value={id}>{t(adminLabels[id])}</option>)}
        </select>
        {usingAdminFallback && selectedAdmin ? <button type="button" disabled={!accountId}
          onClick={() => {
            adminSelect.current?.focus();
            save({ adminDefault: selectedAdmin });
          }}>
          {t("settingsAdminSaveDisplayedDefault")}
        </button> : null}
        <Link className="settings-workspace-entry" to={selectAdminEntry(state.locale, state.admin, prefs, routing)}>
          {t("settingsAdminOpenAdmin")}
        </Link>
      </fieldset> : null}
      {modes.length ? <fieldset className="settings-workspace-fieldset">
        <legend>{t("settingsAdminAttention")}</legend>
        <label htmlFor="settings-attention-entry">{t("settingsAdminOpenBehavior")}</label>
        <select id="settings-attention-entry" disabled={!accountId} value={prefs.attentionEntry}
          onChange={event => save({ attentionEntry: event.currentTarget.value as "default" | "last" })}>
          <option value="default">{t("settingsAdminUseDefault")}</option>
          <option value="last">{t("settingsAdminUseLast")}</option>
        </select>
        <label htmlFor="settings-attention-mode">{t("settingsAdminDefaultMode")}</label>
        <select id="settings-attention-mode" disabled={!accountId} value={selectedMode}
          onChange={event => {
            const mode = event.currentTarget.value as AttentionEntryMode;
            if (!modes.includes(mode)) return;
            save({ attentionDefaultMode: mode, attentionDefaultGroup: state.attention[mode][0]! });
          }}>
          {modes.map(mode => <option key={mode} value={mode}>{t(modeLabels[mode])}</option>)}
        </select>
        <label htmlFor="settings-attention-group">{t("settingsAdminDefaultGroup")}</label>
        <select id="settings-attention-group" disabled={!accountId} value={selectedGroup}
          onChange={event => {
            const group = event.currentTarget.value as AttentionEntryGroup;
            // The displayed mode can be a read-only fallback after permissions change.
            if (selectedMode && groups.includes(group)) {
              save({ attentionDefaultMode: selectedMode, attentionDefaultGroup: group });
            }
          }}>
          {groups.map(group => <option key={group} value={group}>{t(groupLabels[group])}</option>)}
        </select>
        <Link className="settings-workspace-entry" to={selectAttentionEntry(state.locale, state.attention, prefs)}>
          {t("settingsAdminOpenAttention")}
        </Link>
      </fieldset> : null}
      <fieldset className="settings-workspace-fieldset">
        <legend>{t("settingsAdminPresentation")}</legend>
        <label htmlFor="settings-admin-density">{t("settingsAdminDensity")}</label>
        <select id="settings-admin-density" disabled={!accountId} value={prefs.density}
          onChange={event => save({ density: event.currentTarget.value as "comfortable" | "compact" })}>
          <option value="comfortable">{t("settingsAdminComfortable")}</option>
          <option value="compact">{t("settingsAdminCompact")}</option>
        </select>
        <label className="settings-workspace-checkbox">
          <input type="checkbox" disabled={!accountId} checked={prefs.technicalDetailsExpanded}
            onChange={event => save({ technicalDetailsExpanded: event.currentTarget.checked })}/>
          <span>{t("settingsAdminTechnicalDefault")}</span>
        </label>
      </fieldset>
    </section>
  </SettingsShell>;
}
export const ErrorBoundary = ForumRouteError;
