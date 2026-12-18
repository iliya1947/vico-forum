import { localizedRouteTitle, type RouteTitleMetaArgs } from "../localization/route-title";
import {readBoundedFormData} from "../forum/bounded-form.server";
import { useState } from "react";
import { data, useFetcher, useActionData, useLoaderData, useNavigation, type RouterContextProvider } from "react-router";
import { useCommonTranslation } from "../localization/common-translation-context";
import { useHeaderAuthSessionStamp, useHeaderAuthUser } from "../auth/auth-controls";
import { authSessionPresentationStamp } from "../auth/session-presentation.server";
import { authSessionForRequest } from "../auth/request-context";
import { authorizationOwnerContext } from "../authorization/request-context";
import { isBoundOwner } from "../authorization/owner";
import { requireSameOrigin } from "../forum/mutations.server";
import { ForumRouteError } from "../forum/ui";
import { userPrivacyContext } from "../settings/user-privacy-context";
import { SettingsShell } from "../settings/shell";
import { UserPrivacyAccountMissingError } from "../../db/user-privacy";
import { UserPrivacyUnavailableError } from "../../db/hyperdrive-user-privacy";
import { AccountInactiveError, AccountMissingError } from "../../db/account-state";
import { settingsPrivateHeaders } from "./settings";

type Args = { request: Request; params: { locale?: string }; context: RouterContextProvider };
type PrivacyError = "invalid" | "origin" | "conflict" | "unavailable";
type PrivacyOutcome = { sessionStamp: string } & ({ saved: true; showOnline: boolean } | { error: PrivacyError });

export function headers() { return settingsPrivateHeaders; }
export function meta({ matches }: RouteTitleMetaArgs = { matches: [] }) {
  return localizedRouteTitle(matches, "settingsPrivacy");
}

export async function loader({ params, context }: Args) {
  const session = authSessionForRequest(context);
  if (!session) throw new Response("Unauthenticated", { status: 401, headers: settingsPrivateHeaders });
  let showOnline: boolean;
  try {
    showOnline = await context.get(userPrivacyContext).read(session.user.id);
  } catch (error) {
    if (error instanceof UserPrivacyAccountMissingError) throw new Response("Conflict", {
      status: 409, headers: settingsPrivateHeaders,
    });
    if (error instanceof UserPrivacyUnavailableError) throw new Response("Unavailable", {
      status: 503, headers: settingsPrivateHeaders,
    });
    throw error;
  }
  return data({
    locale: params.locale ?? "en",
    accountId: session.user.id,
    sessionStamp: await authSessionPresentationStamp(session.session.token),
    showOnline,
    canViewForum: isBoundOwner(session.user.id, context.get(authorizationOwnerContext)),
  }, { headers: settingsPrivateHeaders });
}

function exactlyOneString(form: FormData, field: string): string | null {
  const values = form.getAll(field);
  return values.length === 1 && typeof values[0] === "string" ? values[0] : null;
}

export async function action({ request, context }: Args) {
  const session = authSessionForRequest(context);
  if (!session) throw new Response("Unauthenticated", { status: 401, headers: settingsPrivateHeaders });
  if (request.method !== "POST") throw new Response("Method Not Allowed", {
    status: 405, headers: { ...settingsPrivateHeaders, Allow: "POST" },
  });
  const sessionStamp = await authSessionPresentationStamp(session.session.token);
  const failure = (error: PrivacyError, status: number) =>
    data<PrivacyOutcome>({ error, sessionStamp }, { status, headers: settingsPrivateHeaders });
  if (!requireSameOrigin(request)) return failure("origin", 403);
  let form: FormData;
  try { form = await readBoundedFormData(request); }
  catch { return failure("invalid", 400); }
  if ([...form.keys()].some(key => !["intent", "expectedUserId", "showOnline", "onlineVisibilityControl"].includes(key))) {
    return failure("invalid", 400);
  }
  const intent = exactlyOneString(form, "intent");
  const expectedUserId = exactlyOneString(form, "expectedUserId");
  const native = form.getAll("onlineVisibilityControl");
  const nativeCheckbox = native.length === 1 && native[0] === "checkbox-v1";
  if (native.length && !nativeCheckbox) return failure("invalid", 400);
  const submittedValues = form.getAll("showOnline");
  const value = nativeCheckbox
    ? submittedValues.length === 0 ? "false"
      : submittedValues.length === 1 && submittedValues[0] === "true" ? "true" : null
    : exactlyOneString(form, "showOnline");
  if (intent !== "save-online-visibility" || !expectedUserId || (value !== "true" && value !== "false")) {
    return failure("invalid", 400);
  }
  if (expectedUserId !== session.user.id) return failure("conflict", 409);
  try {
    await context.get(userPrivacyContext).save(session.user.id, value === "true");
    return data<PrivacyOutcome>({ saved: true, showOnline: value === "true", sessionStamp }, { headers: settingsPrivateHeaders });
  } catch (error) {
    if (error instanceof AccountInactiveError || error instanceof AccountMissingError) {
      throw new Response("Unauthenticated", { status: 401, headers: settingsPrivateHeaders });
    }
    if (error instanceof UserPrivacyUnavailableError) return failure("unavailable", 503);
    throw error;
  }
}

type PrivacyEdit = {
  baseline: boolean;
  value: boolean;
  generation: number;
  attempt?: { generation: number; value: boolean; previous: PrivacyOutcome | undefined };
};

function PrivacyForm({ accountId, sessionStamp, showOnline, documentOutcome }: {
  accountId: string; sessionStamp: string; showOnline: boolean; documentOutcome?: PrivacyOutcome;
}) {
  const { t } = useCommonTranslation();
  const fetcher = useFetcher<PrivacyOutcome>();
  const navigating = useNavigation().state !== "idle";
  const busy = navigating || fetcher.state !== "idle";
  const [edit, setEdit] = useState<PrivacyEdit>({ baseline: showOnline, value: showOnline, generation: 0 });
  if (edit.baseline !== showOnline) {
    // The owning submission's own reload isn't an edit. A different observed
    // persisted value is a new baseline, not permission to revive an old result.
    const ownReload = edit.attempt?.generation === edit.generation && edit.attempt.value === showOnline;
    setEdit({ baseline: showOnline, value: showOnline, generation: ownReload ? edit.generation : edit.generation + 1,
      attempt: ownReload ? edit.attempt : undefined });
  }
  const attempt = edit.attempt;
  const candidate = attempt
    ? attempt.generation === edit.generation && fetcher.data !== attempt.previous ? fetcher.data : undefined
    : edit.generation === 0 ? documentOutcome : undefined;
  const outcome = !busy && candidate?.sessionStamp === sessionStamp
    && (!("saved" in candidate) || candidate.showOnline === edit.value) ? candidate : undefined;
  return <>
    {outcome && "error" in outcome && <p role="alert">{t(privacyErrors[outcome.error])}</p>}
    {outcome && "saved" in outcome && <p role="status">{t("settingsPrivacySaved")}</p>}
    <fetcher.Form method="post" className="settings-privacy-form" aria-busy={busy || undefined}
      onSubmit={event => {
        if (busy) { event.preventDefault(); return; }
        setEdit(current => ({ ...current, attempt: {
          generation: current.generation, value: current.value, previous: fetcher.data,
        } }));
      }}>
      <input type="hidden" name="intent" value="save-online-visibility" />
      <input type="hidden" name="expectedUserId" value={accountId} />
      <input type="hidden" name="onlineVisibilityControl" value="checkbox-v1" />
      <label className="settings-privacy-choice">
        <input type="checkbox" name="showOnline" value="true" checked={edit.value} onChange={event => {
          const value = event.currentTarget.checked;
          setEdit(current => ({ ...current, value, generation: current.generation + 1 }));
        }} disabled={busy} />
        <span>{t("settingsPrivacyShowOnline")}</span>
      </label>
      <p>{t(edit.value ? "settingsPrivacyVisible" : "settingsPrivacyHidden")}</p>
      <button type="submit" disabled={busy}>{t(busy ? "authPending" : "settingsPrivacySave")}</button>
    </fetcher.Form>
  </>;
}

const privacyErrors = {
  invalid: "settingsPrivacyInvalid",
  origin: "settingsPrivacyForbidden",
  conflict: "settingsLocaleConflict",
  unavailable: "settingsPrivacyUnavailable",
} as const;

export default function SettingsPrivacyRoute() {
  const state = useLoaderData<typeof loader>();
  const outcome = useActionData<typeof action>();
  const { t } = useCommonTranslation();
  const currentUserId = useHeaderAuthUser()?.id;
  const currentStamp = useHeaderAuthSessionStamp();
  const currentAccount = currentUserId === state.accountId && currentStamp === state.sessionStamp;
  return <SettingsShell locale={state.locale} canViewForum={state.canViewForum} current="privacy">
    <section className="admin-overview settings-overview settings-privacy">
      <h2>{t("settingsPrivacy")}</h2>
      <p>{t("settingsPrivacyIntro")}</p>
      {!currentAccount ? <p role="alert">{t("settingsLocaleConflict")}</p> :
        <PrivacyForm key={state.sessionStamp} accountId={state.accountId} sessionStamp={state.sessionStamp}
          showOnline={state.showOnline} documentOutcome={outcome} />}
    </section>
  </SettingsShell>;
}

export const ErrorBoundary = ForumRouteError;
