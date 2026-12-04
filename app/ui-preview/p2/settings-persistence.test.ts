import { describe, expect, it } from "vitest";
import { authSessionForRequest } from "../../auth/request-context";
import { forumReaderContext } from "../../forum/request-context";
import { registryForRequest, registryLoaderContext } from "../../localization/request-context";
import { registrationSettingsContext } from "../../settings/request-context";
import { userLocaleWriterContext } from "../../settings/user-locale-context";
import { userPrivacyContext } from "../../settings/user-privacy-context";
import { action as forumAction, loader as forumLoader } from "../../routes/settings-forum";
import { action as localeAction, loader as localeLoader } from "../../routes/settings-user";
import { action as privacyAction, loader as privacyLoader } from "../../routes/settings-privacy";
import { loader as signUpLoader } from "../../routes/credential-sign-up";
import { loader as negotiate } from "../../routes/locale-negotiation";
import { action as authAction, loader as authLoader } from "../../routes/auth-api";
import { RegistrationSettingsForbiddenError, RegistrationSettingsValidationError } from "../../../db/registration-settings-error";
import { AccountMissingError } from "../../../db/account-state-errors";
import { UserPrivacyAccountMissingError } from "../../../db/user-privacy-error";
import { createP2RawBaseline } from "./raw-baseline";
import { createP2AuthSessionFlow } from "./session-context";
import { verificationAndSignIn } from "./registration-test-support";

const origin = "https://vico.test";
const seed = () => createP2RawBaseline(new Date("2026-11-24T10:00:00Z"));
type Flow = ReturnType<typeof createP2AuthSessionFlow>;
const params = { locale: "en" };
async function args(flow: Flow, request: Request) {
  return { request, params, context: (await flow.createRequestContext(request)).context };
}
const page = (path: string) => new Request(origin + path);
const form = (path: string, fields: Record<string, string> | [string, string][], from = origin) =>
  new Request(origin + path, {
    method: "POST", headers: { Origin: from, "X-Preview-Actor": "owner" },
    body: new URLSearchParams(fields),
  });
const policyForm = (version: number, google: boolean, email: boolean) => form("/en/settings/forum", {
  expectedVersion: String(version),
  ...(google ? { googleRegistrationEnabled: "on" } : {}),
  ...(email ? { emailRegistrationEnabled: "on" } : {}),
});
const localeForm = (id: string, locale: string) => form("/en/settings/user",
  { intent: "save-locale", expectedUserId: id, locale });
const privacyForm = (id: string, showOnline: boolean) => form("/en/settings/privacy",
  { intent: "save-online-visibility", expectedUserId: id, showOnline: String(showOnline) });
const privateHeaders = { "Cache-Control": "private, no-store" };
async function policy(flow: Flow) {
  return (await forumLoader(await args(flow, page("/en/settings/forum")))).data.registration;
}
async function setPolicy(flow: Flow, version: number, google: boolean, email: boolean) {
  const result = await forumAction(await args(flow, policyForm(version, google, email)));
  expect(result).toMatchObject({ data: { ok: true }, init: { headers: privateHeaders } });
}
async function auth(flow: Flow, path: string, body?: object) {
  const request = body === undefined ? page(path) : new Request(origin + path, {
    method: "POST", headers: { Origin: origin, "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const { context } = await args(flow, request);
  return body === undefined ? authLoader({ request, context }) : authAction({ request, context });
}
const signup = (flow: Flow, email: string) => auth(flow, "/api/auth/sign-up/email",
  { email, name: "Preview applicant", password: "Preview-Applicant-2026!" });
async function startGoogle(flow: Flow) {
  const result = await auth(flow, "/api/auth/sign-in/social",
    { provider: "google", callbackURL: "/en", errorCallbackURL: "/en/sign-up", disableRedirect: true });
  expect(result.status).toBe(200);
  const envelope = await result.json() as { url: string };
  return new URL(envelope.url).pathname + new URL(envelope.url).search;
}
async function signOut(flow: Flow) {
  expect((await auth(flow, "/api/auth/sign-out", {})).status).toBe(200);
}
async function signIn(flow: Flow, base: ReturnType<typeof seed>, id: string) {
  const account = base.users.find(row => row.identity.id === id)!;
  const result = await auth(flow, "/api/auth/sign-in/email",
    { email: account.identity.email, password: account.credentialPassword });
  expect(result.status).toBe(200);
  return result.json();
}
async function localeState(flow: Flow) {
  return (await localeLoader(await args(flow, page("/en/settings/user")))).data;
}
async function privacyState(flow: Flow) {
  return (await privacyLoader(await args(flow, page("/en/settings/privacy")))).data;
}
async function publicPresence(flow: Flow) {
  const { context } = await args(flow, page("/en"));
  return context.get(forumReaderContext).readOnlinePresence();
}

describe("P2-B9 registration settings, locale and privacy through canonical routes", () => {
  it("persists CAS policy, preserves no-op and rejects stale/forged writes; guest UI and existing sign-in share it", async () => {
    const base = seed();
    const before = JSON.stringify(base);
    const flow = createP2AuthSessionFlow(base, "owner");
    const initial = await policy(flow);
    expect(initial).toEqual(base.domains.registrationSettings);
    const old = await args(flow, page("/en/settings/forum"));
    const cap = old.context.get(registrationSettingsContext);
    await setPolicy(flow, initial.version, true, true);
    expect(await policy(flow)).toEqual(initial);
    await setPolicy(flow, initial.version, false, false);
    const closed = await policy(flow);
    expect(closed).toMatchObject({ version: initial.version + 1, googleRegistrationEnabled: false, emailRegistrationEnabled: false });
    expect(await cap.read()).toEqual(closed);
    const conflict = await forumAction(await args(flow, policyForm(initial.version, false, false)));
    expect(conflict).toMatchObject({ data: { ok: false, error: "conflict" }, init: { status: 409, headers: privateHeaders } });
    await expect(cap.update(base.actorIds.admin, { expectedVersion: closed.version,
      googleRegistrationEnabled: true, emailRegistrationEnabled: true })).rejects.toBeInstanceOf(RegistrationSettingsForbiddenError);
    await expect(cap.update(base.ownerUserId, { expectedVersion: 0,
      googleRegistrationEnabled: true, emailRegistrationEnabled: true })).rejects.toBeInstanceOf(RegistrationSettingsValidationError);
    const extra = await forumAction(await args(flow, form("/en/settings/forum",
      { expectedVersion: String(closed.version), actorId: base.ownerUserId })));
    expect(extra).toMatchObject({ data: { error: "invalid" }, init: { status: 400, headers: privateHeaders } });
    const originDenied = await forumAction(await args(flow, form("/en/settings/forum",
      { expectedVersion: String(closed.version) }, "https://foreign.invalid")));
    expect(originDenied).toMatchObject({ data: { error: "forbidden" }, init: { status: 403, headers: privateHeaders } });
    expect(await policy(flow)).toEqual(closed);
    const detached = await cap.read();
    detached.emailRegistrationEnabled = true;
    expect(await cap.read()).toEqual(closed);
    expect((await signup(flow, "closed@example.invalid")).status).toBe(403);
    await signOut(flow);
    const guestPage = await signUpLoader(await args(flow, page("/en/sign-up")));
    expect(guestPage.data.registrationFlags).toEqual({ googleRegistrationEnabled: false, emailRegistrationEnabled: false });
    expect(guestPage.init?.headers).toMatchObject({ "Cache-Control": "no-store" });
    await expect(forumLoader(await args(flow, page("/en/settings/forum")))).rejects.toMatchObject({ status: 401 });
    await expect(cap.update(base.ownerUserId, { expectedVersion: closed.version,
      googleRegistrationEnabled: true, emailRegistrationEnabled: true })).rejects.toBeInstanceOf(AccountMissingError);
    await signIn(flow, base, base.actorIds.member);
    await expect(forumLoader(await args(flow, page("/en/settings/forum")))).rejects.toMatchObject({ status: 403 });
    await expect(forumAction(await args(flow, policyForm(closed.version, true, true)))).rejects.toMatchObject({ status: 403 });
    // Existing Google Owner can still log in while both creation flags are closed.
    expect((await auth(flow, await startGoogle(flow))).status).toBe(302);
    expect(authSessionForRequest((await args(flow, page("/en"))).context)?.user.id).toBe(base.ownerUserId);
    await setPolicy(flow, closed.version, true, true);
    expect((await policy(flow)).version).toBe(closed.version + 1);
    await signOut(flow);
    expect((await signUpLoader(await args(flow, page("/en/sign-up")))).data.registrationFlags)
      .toEqual({ googleRegistrationEnabled: true, emailRegistrationEnabled: true });
    expect((await signup(flow, "reopened@example.invalid")).status).toBe(200);
    expect(JSON.stringify(base)).toBe(before);
    expect(await policy(createP2AuthSessionFlow(base, "owner"))).toEqual(initial);
  });

  it("checks the updated Google policy at actual callback and supports already-created accounts", async () => {
    const base = seed();
    const flow = createP2AuthSessionFlow(base, "owner", "new-account");
    const pending = await startGoogle(flow);
    await setPolicy(flow, 1, false, true);
    const denied = await auth(flow, pending);
    expect(denied.status).toBe(302);
    expect(denied.headers.get("Location")).toContain("vico_google_registration_closed");
    expect(flow.runtime.transientAuthorizationUsers()).toHaveLength(0);
    expect(authSessionForRequest((await args(flow, page("/en"))).context)?.user.id).toBe(base.ownerUserId);
    await setPolicy(flow, 2, true, false);
    expect((await signup(flow, "email-closed@example.invalid")).status).toBe(403);
    const callback = await startGoogle(flow);
    expect((await auth(flow, callback)).status).toBe(302);
    expect(authSessionForRequest((await args(flow, page("/en"))).context)?.user.id).toBe("preview-google-registered");
    expect(flow.runtime.transientAuthorizationUsers()).toHaveLength(1);
    const id = "preview-google-registered";
    expect(await localeAction(await args(flow, localeForm(id, "he")))).toMatchObject({ status: 303 });
    expect(await privacyAction(await args(flow, privacyForm(id, false)))).toMatchObject({ data: { saved: true } });
    await signOut(flow);
    expect((await auth(flow, await startGoogle(flow))).status).toBe(302);
    expect(flow.runtime.transientAuthorizationUsers()).toHaveLength(1);
    expect(await localeState(flow)).toMatchObject({ accountId: id, preferredLocale: "he" });
    expect(await privacyState(flow)).toMatchObject({ accountId: id, showOnline: false });
    expect(await policy(createP2AuthSessionFlow(base, "owner"))).toEqual(base.domains.registrationSettings);
  });

  it("rejects a real registration change at exhausted version but permits a matching no-op", async () => {
    const original = seed();
    const base = { ...original, domains: { ...original.domains, registrationSettings: {
      ...original.domains.registrationSettings, version: 2147483647,
    } } };
    const flow = createP2AuthSessionFlow(base, "owner");
    await setPolicy(flow, 2147483647, true, true);
    expect(await forumAction(await args(flow, policyForm(2147483647, false, true))))
      .toMatchObject({ data: { error: "conflict" }, init: { status: 409, headers: privateHeaders } });
    expect(await policy(flow)).toEqual(base.domains.registrationSettings);
  });

  it("saves canonical locale and projects it into future requests, Auth HTTP and locale negotiation without cross-account bleed", async () => {
    const base = seed();
    const before = JSON.stringify(base);
    const flow = createP2AuthSessionFlow(base, "member");
    const id = base.actorIds.member;
    const oldArgs = await args(flow, page("/en/settings/user"));
    const oldSession = authSessionForRequest(oldArgs.context)!;
    expect((await localeLoader(oldArgs)).data.preferredLocale).toBe("en");
    const result = await localeAction(await args(flow, localeForm(id, "he")));
    expect(result).toBeInstanceOf(Response);
    if (!(result instanceof Response)) throw new Error("expected locale redirect");
    expect(result.status).toBe(303);
    expect(result.headers.get("Location")).toBe("/he/settings/user?localeSaved=1");
    expect(result.headers.get("Cache-Control")).toBe("private, no-store");
    expect(oldSession.user.locale).toBe("en");
    expect(await localeState(flow)).toMatchObject({ locale: "en", preferredLocale: "he", localeAvailable: true });
    const projectedArgs = await args(flow, page("/en/settings/user"));
    const projected = authSessionForRequest(projectedArgs.context)!;
    expect(projected.user.locale).toBe("he");
    expect(projected.session.id).toBe(oldSession.session.id);
    expect(flow.runtime.isCurrentAuthorizationSession(oldSession)).toBe(true);
    expect(flow.runtime.isCurrentAuthorizationSession(projected)).toBe(true);
    expect(await (await auth(flow, "/api/auth/get-session")).json()).toMatchObject({ user: { id, locale: "he" } });
    const negotiation = await negotiate(await args(flow, page("/"))).catch((error: unknown) => error);
    expect(negotiation).toBeInstanceOf(Response);
    if (!(negotiation instanceof Response)) throw new Error("expected locale negotiation redirect");
    expect(negotiation.status).toBe(307);
    expect(negotiation.headers.get("Location")).toBe("/he/");
    await expect(projectedArgs.context.get(userLocaleWriterContext).save(base.actorIds.moderator, "he"))
      .rejects.toBeInstanceOf(AccountMissingError);
    await signIn(flow, base, base.actorIds.moderator);
    expect(await localeState(flow)).toMatchObject({ accountId: base.actorIds.moderator, preferredLocale: "ru" });
    expect(flow.runtime.isCurrentAuthorizationSession(projected)).toBe(false);
    await expect(projectedArgs.context.get(userLocaleWriterContext).save(id, "ru")).rejects.toBeInstanceOf(AccountMissingError);
    const reentered = await signIn(flow, base, id);
    expect(reentered).toMatchObject({ user: { id, locale: "he" } });
    expect(await localeState(flow)).toMatchObject({ accountId: id, preferredLocale: "he" });
    expect(JSON.stringify(base)).toBe(before);
    expect((await localeState(createP2AuthSessionFlow(base, "member"))).preferredLocale).toBe("en");
  });

  it("retains locale route validation, method, origin, identity and registry health boundaries", async () => {
    const base = seed();
    const flow = createP2AuthSessionFlow(base, "member");
    const id = base.actorIds.member;
    const expected = await localeState(flow);
    for (const tag of ["iw", "zz", "HE", "ka"]) {
      expect(await localeAction(await args(flow, localeForm(id, tag))))
        .toMatchObject({ data: { error: "invalid" }, init: { status: 400, headers: privateHeaders } });
    }
    expect(await localeAction(await args(flow, localeForm(base.actorIds.owner, "he"))))
      .toMatchObject({ data: { error: "conflict" }, init: { status: 409, headers: privateHeaders } });
    expect(await localeAction(await args(flow, form("/en/settings/user",
      { intent: "save-locale", expectedUserId: id, locale: "he" }, "https://foreign.invalid"))))
      .toMatchObject({ data: { error: "origin" }, init: { status: 403, headers: privateHeaders } });
    await expect(localeAction(await args(flow, page("/en/settings/user")))).rejects.toMatchObject({ status: 405 });
    const degraded = await args(flow, localeForm(id, "en"));
    const healthy = await registryForRequest(degraded.context);
    degraded.context.set(registryLoaderContext, async () => ({ ...healthy, health: { status: "degraded", reason: "unavailable" } }));
    expect(await localeAction(degraded))
      .toMatchObject({ data: { error: "unavailable" }, init: { status: 503, headers: privateHeaders } });
    expect(await localeState(flow)).toEqual(expected);
    for (const actor of ["guest", "inactive"] as const) {
      const denied = createP2AuthSessionFlow(base, actor);
      await expect(localeLoader(await args(denied, page("/en/settings/user")))).rejects.toMatchObject({ status: 401 });
      await expect(localeAction(await args(denied, localeForm(id, "he")))).rejects.toMatchObject({ status: 401 });
    }
  });

  it("persists own privacy, clears online presence even across OFF/ON, and leaves other accounts and raw facts intact", async () => {
    const base = seed();
    const before = JSON.stringify(base);
    const id = base.actorIds.moderator;
    const flow = createP2AuthSessionFlow(base, "moderator");
    const first = await privacyLoader(await args(flow, page("/en/settings/privacy")));
    expect(first).toMatchObject({ data: { accountId: id, showOnline: true }, init: { headers: privateHeaders } });
    const oldArgs = await args(flow, page("/en"));
    const reader = oldArgs.context.get(forumReaderContext);
    const original = await reader.readOnlinePresence();
    expect(original.members.map(member => member.id)).toContain(id);
    for (const enabled of [false, false, true]) {
      expect(await privacyAction(await args(flow, privacyForm(id, enabled))))
        .toMatchObject({ data: { saved: true }, init: { headers: privateHeaders } });
      expect((await privacyState(flow)).showOnline).toBe(enabled);
      expect(await publicPresence(flow)).toEqual({ count: 0, members: [] });
      expect(await reader.readOnlinePresence()).toEqual({ count: 0, members: [] });
    }
    const cap = oldArgs.context.get(userPrivacyContext);
    await expect(cap.read(base.actorIds.member)).rejects.toBeInstanceOf(UserPrivacyAccountMissingError);
    await expect(cap.save(base.actorIds.member, true)).rejects.toBeInstanceOf(AccountMissingError);
    await signIn(flow, base, base.actorIds.member);
    expect(await privacyState(flow)).toMatchObject({ accountId: base.actorIds.member, showOnline: false });
    await expect(cap.save(id, false)).rejects.toBeInstanceOf(AccountMissingError);
    expect(await privacyAction(await args(flow, privacyForm(base.actorIds.member, true))))
      .toMatchObject({ data: { saved: true } });
    expect((await privacyState(flow)).showOnline).toBe(true);
    expect(await publicPresence(flow)).toEqual({ count: 0, members: [] });
    await signIn(flow, base, id);
    expect((await privacyState(flow)).showOnline).toBe(true);
    expect(await publicPresence(flow)).toEqual({ count: 0, members: [] });
    expect(JSON.stringify(base)).toBe(before);
    expect(await publicPresence(createP2AuthSessionFlow(base, "guest"))).toEqual(original);
    expect((await privacyState(createP2AuthSessionFlow(base, "member"))).showOnline).toBe(false);
    expect((await privacyState(createP2AuthSessionFlow(base, "owner"))).showOnline).toBe(true);
  });

  it("validates privacy writes and isolates personal settings of a newly registered user", async () => {
    const base = seed();
    const flow = createP2AuthSessionFlow(base, "guest");
    const email = "settings-new@example.invalid";
    expect((await signup(flow, email)).status).toBe(200);
    await verificationAndSignIn(flow, origin, email, "Preview-Applicant-2026!");
    const id = "preview-registered-1";
    expect(await privacyState(flow)).toMatchObject({ accountId: id, showOnline: true });
    expect(await privacyAction(await args(flow, privacyForm(base.ownerUserId, false))))
      .toMatchObject({ data: { error: "conflict" }, init: { status: 409, headers: privateHeaders } });
    expect(await privacyAction(await args(flow, form("/en/settings/privacy",
      { intent: "save-online-visibility", expectedUserId: id, showOnline: "on" }))))
      .toMatchObject({ data: { error: "invalid" }, init: { status: 400, headers: privateHeaders } });
    expect(await privacyAction(await args(flow, form("/en/settings/privacy",
      { intent: "save-online-visibility", expectedUserId: id, showOnline: "false" }, "https://foreign.invalid"))))
      .toMatchObject({ data: { error: "origin" }, init: { status: 403, headers: privateHeaders } });
    await expect(privacyAction(await args(flow, page("/en/settings/privacy")))).rejects.toMatchObject({ status: 405 });
    expect((await privacyState(flow)).showOnline).toBe(true);
    expect(await privacyAction(await args(flow, privacyForm(id, false)))).toMatchObject({ data: { saved: true } });
    expect(await localeAction(await args(flow, localeForm(id, "ru")))).toMatchObject({ status: 303 });
    expect(await localeState(flow)).toMatchObject({ accountId: id, preferredLocale: "ru" });
    expect(await privacyState(flow)).toMatchObject({ accountId: id, showOnline: false });
    const previous = await args(flow, page("/en/settings/privacy"));
    const staleLocale = previous.context.get(userLocaleWriterContext);
    const stalePrivacy = previous.context.get(userPrivacyContext);
    await signOut(flow);
    await expect(privacyLoader(await args(flow, page("/en/settings/privacy")))).rejects.toMatchObject({ status: 401 });
    const login = await auth(flow, "/api/auth/sign-in/email", { email, password: "Preview-Applicant-2026!" });
    expect(await login.json()).toMatchObject({ user: { id, locale: "ru" } });
    await expect(staleLocale.save(id, "he")).rejects.toBeInstanceOf(AccountMissingError);
    await expect(stalePrivacy.save(id, true)).rejects.toBeInstanceOf(AccountMissingError);
    await expect(stalePrivacy.read(id)).rejects.toBeInstanceOf(UserPrivacyAccountMissingError);
    expect((await privacyState(flow)).showOnline).toBe(false);
    expect((await localeState(flow)).preferredLocale).toBe("ru");
    const independent = createP2AuthSessionFlow(base, "guest");
    expect((await signup(independent, email)).status).toBe(200);
    await verificationAndSignIn(independent, origin, email, "Preview-Applicant-2026!");
    expect((await localeState(independent)).preferredLocale).toBeNull();
    expect((await privacyState(independent)).showOnline).toBe(true);
    for (const actor of ["guest", "inactive"] as const) {
      const denied = createP2AuthSessionFlow(base, actor);
      await expect(privacyAction(await args(denied, privacyForm(id, true)))).rejects.toMatchObject({ status: 401 });
      await expect(privacyLoader(await args(denied, page("/en/settings/privacy")))).rejects.toMatchObject({ status: 401 });
    }
  });
});
