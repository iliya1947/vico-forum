import { createPreviewClock } from "./clock";
import { safeMailAddress } from "../../auth/auth-mail-contract.server";
import { createP2CredentialLifecycle, previewAuthHttpFailure, type P2AuthFault } from "./credential-lifecycle";
import { createP2AccountLifecycle } from "./account-lifecycle";
import { authMailRuntimeContext, type AuthMailRuntime } from "../../auth/auth-mail.server";
import { requestAttemptCollectorContext, withAttemptObservation } from "../../observability/attempt-collector.server";
import { createP2RequestAttempts } from "./request-attempts";
import { createP2RequestMail } from "./request-mail";
import { delayPreviewOperation, p2ProfileBaseline, type P2ScenarioProfile } from "./scenario-profile";
import { ForumAttachmentStorageUnavailableError } from "../../../db/forum-attachment-errors";
import { verificationMailDestination } from "../../auth/auth-mail-urls.server";
import { matchPath, type RouterContextProvider } from "react-router";
import type { AttachmentReference } from "../../forum/attachment-url";
import {
  AccountSecurityError, AuthSessionUnavailableError, authSessionForRequest, type AuthRuntime, type AuthSession, type AuthSessionResolution,
} from "../../auth/request-context";
import { initializeAuthContext } from "../../auth/session-context";
import { createP2PublicReadContext, type P2ForumReadFault } from "./public-read-context";
import { createP2ForumState } from "./forum-state";
import { createP2OwnerHistory } from "./owner-history";
import { createP2OwnerSystem } from "./owner-system";
import { ownerSystemMonitoringContext, ownerSa02MonitoringContext, ownerNativeMonitoringContext, ownerFilesMonitoringContext,
  ownerDataMonitoringContext, ownerLocalizationMonitoringContext, ownerIntegrationsMonitoringContext, ownerOverviewMonitoringContext } from "../../super-admin/request-context";
import { createP2OwnerLocalization } from "./owner-localization";
import { createP2OwnerData } from "./owner-data";
import { createP2OwnerIntegrations } from "./owner-integrations";
import { createP2OwnerOverview } from "./owner-overview";
import { createP2OwnerNative } from "./owner-native";
import { createP2OwnerFiles } from "./owner-files";
import { createP2OwnerProfile, type P2OwnerProfileFault } from "./owner-profile";
import { ownerProfileContext, ownerAccountLifecycleContext } from "../../profile/request-context";
import type { AccountState } from "../../../db/account-state";
import { createP2LocalizationState, type P2LocalizationScenario } from "./localization-state";
import {
  registryLoaderContext, uiTranslationStoreContext, contentTranslationPresentationContext,
  contentGenerationAdmissionContext, contentGenerationActionContext, contentGenerationStatusReaderContext, uiGenerationPolicyContext,
} from "../../localization/request-context";
import { createP2StructureCapabilities, type P2AdminForumFault } from "./structure-state";
import { createP2HiddenQueue } from "./hidden-queue";
import { adminForumContext } from "../../admin/forum.server";
import { adminUsersContext } from "../../admin/users.server";
import { adminHistoryContext } from "../../admin/history.server";
import { forumStructureReaderContext } from "../../admin/structure.server";
import { forumStructureWriterContext } from "../../admin/structure-actions.server";
import { topicMoveWriterContext } from "../../forum/topic-move.server";
import { hiddenQueueContext } from "../../admin/visibility-queue.server";
import type { UserMeasureRestrictionId } from "../../admin/user-measure-restrictions";
import { createP2MeasureState, type P2MeasureFault } from "./measure-state";
import { createP2ComplaintsState, type P2ComplaintFault } from "./complaints-state";
import { complaintSubmissionContext } from "../../complaints/request-context";
import { complaintQueueContext } from "../../complaints/queue-context";
import { complaintReviewContext } from "../../complaints/review-context";
import { complaintAppealContext } from "../../complaints/appeal-context";
import { userMeasureContext } from "../../measures/request-context";
import { createP2ForumWriter, type P2ForumWriteFault } from "./forum-writer";
import { forumWriterContext } from "../../forum/request-context";
import { forumAttachmentStoreContext, privateAttachmentBucketContext } from "../../forum/attachment-request-context";
import { AccountInactiveError, AccountMissingError } from "../../../db/account-state-errors";
import { authorizationContext, authorizationOwnerContext } from "../../authorization/request-context";
import { createP2AuthorizationReadCapability, createP2AuthorizationState, type P2AuthorizationIdentity } from "./authorization-read";
import { createP2AccountSecurityRuntime } from "./account-security";
import { createP2GoogleSocialAdapter, type P2GoogleScenario } from "./google-auth";
import { previewActorId, type PreviewActor, type PreviewRawBaseline } from "./raw-baseline";
import { createP2SettingsState, type P2SettingsState } from "./settings-state";
import { registrationSettingsContext } from "../../settings/request-context";
import { userLocaleWriterContext } from "../../settings/user-locale-context";
import { userPrivacyContext } from "../../settings/user-privacy-context";
import { RegistrationSettingsUnavailableError } from "../../../db/registration-settings-error";
import { UserPrivacyUnavailableError } from "../../../db/user-privacy-error";

import { AuthorizationUnavailableError } from "../../../db/authorization-error";

export type { P2AuthFault } from "./credential-lifecycle";
export type P2AuthSessionProfile = P2ScenarioProfile & {
  readonly authFault?: P2AuthFault;
  readonly accountSession?: "not-fresh";
  readonly forumReadFault?: P2ForumReadFault;
  readonly forumWriteFault?: P2ForumWriteFault;
  readonly adminForumFault?: P2AdminForumFault;
  readonly measureFault?: P2MeasureFault;
  readonly ownerProfileFault?: P2OwnerProfileFault;
  readonly authorizationRead?: "unavailable";
};

const sessionLookupUnavailable = () => new Response("Service unavailable. Please try again.", {
  status: 503, headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" },
});

/**
 * Preview controller selects a fixture actor before request routing; incoming
 * cookies and headers never choose it. B3 provides only canonical read/sign-out
 * HTTP semantics, not a second Better Auth/provider implementation.
 */
const previewActors: readonly PreviewActor[] = [
  "guest", "member", "moderator", "admin", "owner", "inactive",
];

export class P2AuthEndpointNotConfiguredError extends Error {
  constructor(method: string, pathname: string) {
    super("P2 Auth API not configured: " + method + " " + pathname);
    this.name = "P2AuthEndpointNotConfiguredError";
  }
}

function sessionForUser(baseline: PreviewRawBaseline, actorId: string): AuthSession | null {
  const account = baseline.users.find((user) => user.identity.id === actorId);
  if (!account || account.state.userId !== actorId) {
    throw new Error("P2 selected account identity is missing or mismatched");
  }
  // An existing signed Better Auth session is NOT sufficient for a deactivated
  // account in production; retain the raw record but reject authenticated identity.
  if (account.state.status !== "active") return null;

  const now = baseline.referenceTime.getTime();
  if (!Number.isFinite(now)) throw new Error("P2 invalid session reference time");
  const sessions = baseline.domains.sessions.filter((session) =>
    session.userId === actorId
    && session.issuedAt.getTime() <= now
    && session.expiresAt.getTime() > now);
  if (sessions.length > 1) {
    // A future multi-session fixture needs an explicit session selector.
    throw new Error("P2 ambiguous active session for selected actor");
  }
  const record = sessions[0];
  if (!record) return null;

  return {
    user: {
      ...account.identity,
      createdAt: new Date(account.identity.createdAt),
      updatedAt: new Date(account.identity.updatedAt),
    },
    session: {
      id: record.id,
      // Fixture-only server token. Never used as a cookie or provider credential.
      token: "p2-internal-only:" + record.id,
      userId: actorId,
      createdAt: new Date(record.issuedAt),
      updatedAt: new Date(record.issuedAt),
      expiresAt: new Date(record.expiresAt),
    },
  };
}

function sessionForActor(baseline: PreviewRawBaseline, actor: PreviewActor): AuthSession | null {
  if (!previewActors.includes(actor)) throw new Error("P2 unknown preview actor");
  const actorId = previewActorId(baseline, actor);
  return actorId === null ? null : sessionForUser(baseline, actorId);
}

const authResponseHeaders = {
  "Content-Type": "application/json; charset=utf-8",
  "Cache-Control": "private, no-store",
  Pragma: "no-cache",
} as const;

/** Local fixture-only Auth endpoints; provider result is selected by trusted preview scenario. */
export interface P2AuthRuntime extends AuthRuntime {
  handle(request: Request, mail?: AuthMailRuntime, observeRegistrationDenied?: () => void): Promise<Response>;
  /** Controller-only synthetic mail proof, never a product HTTP response. */
  verificationProofFor(email: string): string | undefined;
  credentialProofFor(userId: string, purpose: "password-reset" | "password-create"): string | undefined;
  emailChangeProofFor(userId: string): string | undefined;
  /** Read controller-local account identities, not sessions, methods or credentials. */
  transientAuthorizationUsers(): readonly P2AuthorizationIdentity[];
  transientForumUsers(): readonly AuthSession["user"][];
  /** Compare the request-bound session with the controller’s current session. */
  isCurrentAuthorizationSession(session: AuthSession | null): boolean;
  /** Native preview presentation uses the same current synthetic session. */
  presentationActorId(): string | null;
  previewAccounts(): readonly Pick<PreviewRawBaseline["users"][number], "identity" | "state" | "methods">[];
  previewSessions(): PreviewRawBaseline["domains"]["sessions"];
  setPreviewAccountState(state: AccountState): void;
}

export function createP2AuthRuntime(
  baseline: PreviewRawBaseline, actor: PreviewActor, googleScenario: P2GoogleScenario = "existing",
  settings: P2SettingsState = createP2SettingsState(baseline),
  replaceBaselineState?: (state: AccountState) => void,
  replaceBaselineIdentity?: (identity: AuthSession["user"]) => void,
  deferGoogleRedirect = false,
  authFault?: P2AuthFault,
  clock: () => Date = createPreviewClock(baseline.referenceTime),
): P2AuthRuntime {
  let activeSession = sessionForActor(baseline, actor);
  // Registrations are transient to this preview flow; published seed users and
  // authorship never change, and another instance starts from the same baseline.
  const registered = new Map<string, {
    readonly account: PreviewRawBaseline["users"][number];
  }>();
  const verifiedEmails = new Set<string>();
  const verificationProofs = new Map<string, { token: string; userId: string; expiresAt: number }>();
  const emailAccount = (email: string) => rawAccounts().find(user => user.identity.email.toLowerCase() === email);
  const verified = (account: PreviewRawBaseline["users"][number]) => account.identity.emailVerified || verifiedEmails.has(account.identity.id);
  const eligible = (account: PreviewRawBaseline["users"][number] | undefined) =>
    !!account && account.state.status === "active" && account.methods.includes("password") && !verified(account);
  const issueVerification = async (email: string, destination: ReturnType<typeof verificationMailDestination>, mail?: AuthMailRuntime) => {
    const account = emailAccount(email);
    if (!account || !eligible(account)) return;
    const operationId = crypto.randomUUID();
    const token = "preview-verification-" + operationId;
    verificationProofs.set(email, { token, userId: account.identity.id, expiresAt: Date.now() + 3_600_000 });
    // As in committed signup/resend, delivery failure does not undo issuance
    // or expose account existence through the public response.
    if (!mail) return;
    try {
      const actionURL = await mail.buildActionURL({ purpose: "email-verification", token, ...destination });
      await mail.sendAuthMail({ purpose: "email-verification", recipient: email, locale: destination.locale,
        actionURL, operationId });
    } catch { /* Local mail is non-authoritative. */ }
  };
  const liveProof = (token: string) => [...verificationProofs].find(([email, proof]) => {
    const account = emailAccount(email);
    return proof.token === token && proof.expiresAt > Date.now()
      && account?.identity.id === proof.userId && eligible(account);
  });

  let registrationSequence = 0;
  // Never mutate the shared baseline or registered account records on password change.
  // Both the original Settings action and canonical Auth HTTP read this same overlay.
  const changedPasswords = new Map<string, string>();
  const createdPasswords = new Set<string>();
  const changedIdentities = new Map<string, AuthSession["user"]>();
  const googleMethods = new Map<string, boolean>();
  const effectiveAccount = (account: PreviewRawBaseline["users"][number]): PreviewRawBaseline["users"][number] => {
    const id = account.identity.id;
    const password = changedPasswords.get(id);
    let methods = createdPasswords.has(id) && !account.methods.includes("password")
      ? [...account.methods, "password" as const] : account.methods;
    const google = googleMethods.get(id);
    if (google === false) methods = methods.filter(method => method !== "google");
    if (google === true && !methods.includes("google")) methods = [...methods,"google"];
    return { ...account, identity: changedIdentities.get(id) ?? account.identity,
      credentialPassword: password ?? account.credentialPassword, methods };
  };
  const passwordChangeAttempts: number[] = [];
  // Revoke only from this preview controller; raw fixture sessions stay immutable.
  const revokedSessionIds = new Set<string>();
  const liveSession = (session: AuthSession, now: number) =>
    !revokedSessionIds.has(session.session.id)
    && session.session.createdAt.getTime() <= now
    && session.session.expiresAt.getTime() > now;
  const current = () => activeSession && liveSession(activeSession, clock().getTime()) ? activeSession : null;
  const establishedSessions = new Map<string, AuthSession["session"]>();
  if (activeSession) establishedSessions.set(activeSession.session.id, activeSession.session);
  function sessionRows(): PreviewRawBaseline["domains"]["sessions"] {
    const rows = new Map(baseline.domains.sessions.map(row => [row.id, row]));
    for (const row of establishedSessions.values()) rows.set(row.id, {
      id: row.id, userId: row.userId, issuedAt: row.createdAt, expiresAt: row.expiresAt,
    });
    return [...rows.values()];
  }
  const rawAccounts = () => [...baseline.users, ...[...registered.values()].map(item => item.account), ...transientGoogle.values()].map(effectiveAccount);
  // Locale projection must not invalidate a still-current authenticated session
  // or allow an old request after a session transition.
  const projectedSessions = new WeakMap<AuthSession, AuthSession>();
  const projectedCurrent = (): AuthSession | null => {
    const session = current();
    if (!session) return null;
    const account = rawAccounts().find(row => row.identity.id === session.user.id && row.state.status === "active");
    if (!account) return null;
    const identity = account.identity.email === session.user.email && verified(account) === session.user.emailVerified
      ? session.user : { ...account.identity, emailVerified: verified(account) };
    const user = settings.projectUser(identity);
    if (user === session.user) return session;
    const projected = { ...session, user };
    projectedSessions.set(projected, session);
    return projected;
  };
  const transientGoogle = new Map<string, PreviewRawBaseline["users"][number]>();
  const google = createP2GoogleSocialAdapter(baseline, actor, googleScenario, (session) => {
    activeSession = session;
    establishedSessions.set(session.session.id, session.session);
    if (!baseline.users.some((item) => item.identity.id === session.user.id) && !transientGoogle.has(session.user.id)
      && ![...registered.values()].some(item => item.account.identity.id === session.user.id)) {
      transientGoogle.set(session.user.id, {
        identity: session.user,
        state: { status: "active", userId: session.user.id },
        methods: ["google"], credentialPassword: null,
      });
    }
  }, email => !!emailAccount(email), settings.readRegistration,
    id => {
      const account = rawAccounts().find(row => row.identity.id === id);
      return !account || (account.state.status === "active" && account.methods.includes("google"));
    }, {
      current: projectedCurrent,
      account(id) {
        const account = rawAccounts().find(row => row.identity.id === id && row.state.status === "active");
        return account ? {user:account.identity,hasGoogle:account.methods.includes("google")} : undefined;
      },
      connect(id) { googleMethods.set(id,true); },
    }, deferGoogleRedirect, clock);
  const freshSession = (session: AuthSession) => {
    const now = clock().getTime();
    return liveSession(session, now) && now - session.session.createdAt.getTime() < 86_400_000;
  };
  function revokeOtherSessions(id: string, keepSessionId?: string) {
    for (const row of sessionRows()) {
      if (row.userId === id && row.id !== keepSessionId) {
        revokedSessionIds.add(row.id);
      }
    }
    if (activeSession?.user.id === id && activeSession.session.id !== keepSessionId) {
      revokedSessionIds.add(activeSession.session.id);
      activeSession = null;
    }
  }
  const credentials = createP2CredentialLifecycle({
    current: projectedCurrent,
    byEmail: emailAccount,
    byId: id => rawAccounts().find(row => row.identity.id === id),
    verified,
    fresh: freshSession,
    commit(id, password, keepSessionId) {
      const account = rawAccounts().find(row => row.identity.id === id);
      if (!account || account.state.status !== "active") throw new AccountMissingError();
      if (!account.methods.includes("password")) createdPasswords.add(id);
      changedPasswords.set(id, password);
      revokeOtherSessions(id,keepSessionId);
      accountLifecycle.invalidate(id);
    },
  }, authFault);
  const accountLifecycle = createP2AccountLifecycle({
    current: projectedCurrent,
    byId: id => rawAccounts().find(row => row.identity.id === id),
    byEmail: emailAccount,
    verified,
    fresh: freshSession,
    commitEmail(id,email,keepSessionId) {
      const account = rawAccounts().find(row => row.identity.id === id);
      if (!account || account.state.status !== "active") throw new AccountMissingError();
      const identity = {...account.identity,email,emailVerified:true,updatedAt:new Date()};
      changedIdentities.set(id,identity);
      if (baseline.users.some(row => row.identity.id === id)) replaceBaselineIdentity?.(identity);
      const entry = [...registered].find(([,row]) => row.account.identity.id === id);
      if (entry) {
        registered.delete(entry[0]);
        registered.set(email,{account:{...entry[1].account,identity}});
      }
      for (const [key,proof] of verificationProofs) if (proof.userId === id) verificationProofs.delete(key);
      credentials.invalidate(id);
      revokeOtherSessions(id,keepSessionId);
      if (activeSession?.user.id === id) activeSession = {...activeSession,user:identity};
    },
    unlinkGoogle(id) { googleMethods.set(id,false); },
  }, authFault);
  const accountSecurity = createP2AccountSecurityRuntime(baseline, projectedCurrent, userId =>
    rawAccounts().find(row => row.identity.id === userId), {
    passwordFor: (userId) => {
      return rawAccounts().find(item => item.identity.id === userId)?.credentialPassword ?? null;
    },
    storePassword: (userId, password) => {
      changedPasswords.set(userId, password);
      credentials.invalidate(userId);
      accountLifecycle.invalidate(userId);
    },
    admitAttempt: () => {
      // There is no trusted client-IP transport in preview: use a per-flow
      // 3-per-10-second window rather than trusting spoofable request headers.
      const now = Date.now();
      while (passwordChangeAttempts.length && passwordChangeAttempts[0]! <= now - 10_000) {
        passwordChangeAttempts.shift();
      }
      if (passwordChangeAttempts.length >= 3) {
        throw new AccountSecurityError("rate-limited",
          Math.max(1, Math.ceil((passwordChangeAttempts[0]! + 10_000 - now) / 1000)));
      }
      passwordChangeAttempts.push(now);
    },
  }, revokedSessionIds, accountLifecycle.pendingFor, sessionRows, clock);

  function failAccountSecurity(operation: "account-security-read" | "account-security-write", identity: Parameters<typeof accountSecurity.read>[1]) {
    if (authFault?.operation !== operation) return;
    const selected = projectedCurrent();
    if (!selected) throw new AccountSecurityError("unauthenticated");
    if (selected.user.id !== identity.userId || selected.session.id !== identity.sessionId) {
      throw new AccountSecurityError("account-changed");
    }
    throw new AccountSecurityError("unavailable");
  }
  const security: typeof accountSecurity = authFault?.operation === "account-security-read"
    || authFault?.operation === "account-security-write" ? {
      async read(...args) { failAccountSecurity("account-security-read", args[1]); return accountSecurity.read(...args); },
      async changePassword(...args) { failAccountSecurity("account-security-write", args[1]); return accountSecurity.changePassword(...args); },
      async revokeOneOther(...args) { failAccountSecurity("account-security-write", args[1]); return accountSecurity.revokeOneOther(...args); },
      async revokeAllOthers(...args) { failAccountSecurity("account-security-write", args[1]); return accountSecurity.revokeAllOthers(...args); },
    } : accountSecurity;

  return {
    security,
    presentationActorId() { return projectedCurrent()?.user.id ?? null; },
    previewAccounts() {
      return rawAccounts().map(account => ({
        identity: settings.projectUser({ ...account.identity, emailVerified: verified(account) }),
        state: account.state, methods: [...account.methods],
      }));
    },
    previewSessions() {
      return sessionRows().filter(row => !revokedSessionIds.has(row.id));
    },
    setPreviewAccountState(state) {
      if (baseline.users.some(row => row.identity.id === state.userId)) {
        if (!replaceBaselineState) throw new Error("P2 lifecycle is not configured outside the controller");
        replaceBaselineState(state);
        return;
      }
      const email = [...registered].find(([, item]) => item.account.identity.id === state.userId)?.[0];
      if (email !== undefined) {
        const account = registered.get(email)!.account;
        registered.set(email, { account: { ...account, state } });
        return;
      }
      const googleAccount = transientGoogle.get(state.userId);
      if (!googleAccount) throw new AccountMissingError();
      transientGoogle.set(state.userId, { ...googleAccount, state });
    },
    isCurrentAuthorizationSession(session) {
      return session !== null && !revokedSessionIds.has(session.session.id)
        && rawAccounts().some(row => row.identity.id === session.user.id && row.state.status === "active")
        && (session === current() || projectedSessions.get(session) === current());
    },
    transientForumUsers() {
      return rawAccounts().filter(row => !baseline.users.some(seed => seed.identity.id === row.identity.id)).map(row => row.identity);
    },
    transientAuthorizationUsers() {
      return rawAccounts().filter(row => !baseline.users.some(seed => seed.identity.id === row.identity.id))
        .map(({ identity: {id,name,email} }) => ({id,name,email}));
    },
    emailChangeProofFor: accountLifecycle.proofFor,
    credentialProofFor: credentials.proofFor,
    verificationProofFor(email) {
      const proof = verificationProofs.get(email.toLowerCase());
      return proof && liveProof(proof.token) ? proof.token : undefined;
    },
    async getSession(headers: Headers): Promise<AuthSessionResolution> {
      void headers; // Only the trusted preview actor is authoritative.
      if (authFault?.operation === "session-lookup") throw new AuthSessionUnavailableError();
      return { session: projectedCurrent(), headers: new Headers() };
    },
    async handle(request: Request, mail?: AuthMailRuntime, observeRegistrationDenied?: () => void): Promise<Response> {
      const accountResponse = await accountLifecycle.handle(request,mail);
      if (accountResponse) return accountResponse;
      const credentialResponse = await credentials.handle(request, mail);
      if (credentialResponse) return credentialResponse;
      const googleResponse = await google.handle(request, observeRegistrationDenied);
      if (googleResponse) return googleResponse;
      const url = new URL(request.url);
      if (url.pathname === "/api/auth/get-session") {
        if (request.method !== "GET") {
          return new Response(JSON.stringify({ code: "METHOD_NOT_ALLOWED" }), {
            status: 405, headers: { ...authResponseHeaders, Allow: "GET" },
          });
        }
        if (authFault?.operation === "session-lookup") return sessionLookupUnavailable();
        // Better Auth 1.7.7 exposes { session, user } or JSON null; no wrapper.
        const session = projectedCurrent();
        return new Response(JSON.stringify(session), { headers: authResponseHeaders });
      }
      if (url.pathname === "/api/auth/change-password") {
        if (request.method !== "POST") {
          return new Response(JSON.stringify({ code: "METHOD_NOT_ALLOWED" }), {
            status: 405, headers: { ...authResponseHeaders, Allow: "POST" },
          });
        }
        const origin = request.headers.get("Origin");
        if (origin) {
          let valid = false;
          try { valid = new URL(origin).origin === url.origin; } catch { /* malformed */ }
          if (!valid) return new Response(JSON.stringify({ code: "INVALID_ORIGIN" }), {
            status: 403, headers: authResponseHeaders,
          });
        }
        if (request.headers.get("Content-Type")?.split(";")[0]?.trim().toLowerCase() !== "application/json") {
          return new Response(JSON.stringify({ code: "UNSUPPORTED_MEDIA_TYPE" }), {
            status: 415, headers: authResponseHeaders,
          });
        }
        let input: unknown;
        try { input = await request.json(); }
        catch { return new Response(JSON.stringify({ code: "INVALID_BODY" }), {
          status: 400, headers: authResponseHeaders,
        }); }
        if (!input || typeof input !== "object" || Array.isArray(input)) {
          return new Response(JSON.stringify({ code: "INVALID_BODY" }), {
            status: 400, headers: authResponseHeaders,
          });
        }
        const body = input as Record<string, unknown>;
        if (typeof body.currentPassword !== "string" || typeof body.newPassword !== "string"
          || (body.revokeOtherSessions !== undefined && body.revokeOtherSessions !== false)) {
          return new Response(JSON.stringify({ code: "INVALID_BODY" }), {
            status: 400, headers: authResponseHeaders,
          });
        }
        const selected = current();
        if (!selected) return new Response(JSON.stringify({ code: "UNAUTHORIZED" }), {
          status: 401, headers: authResponseHeaders,
        });
        try {
          await security.changePassword(request.headers, {
            userId: selected.user.id, sessionId: selected.session.id,
          }, body.currentPassword, body.newPassword);
        } catch (error) {
          if (!(error instanceof AccountSecurityError)) throw error;
          const codes = {
            "invalid-password": ["INVALID_PASSWORD", 400],
            "no-password": ["CREDENTIAL_ACCOUNT_NOT_FOUND", 400],
            unauthenticated: ["UNAUTHORIZED", 401],
            "account-changed": ["UNAUTHORIZED", 401],
            "rate-limited": ["RATE_LIMITED", 429],
            unavailable: ["SERVICE_UNAVAILABLE", 503],
          } as const;
          if (!(error.code in codes)) throw error;
          const [code, status] = codes[error.code as keyof typeof codes];
          const headers = new Headers(authResponseHeaders);
          if (status === 429) {
            headers.set("Retry-After", String(error.retryAfterSeconds ?? 10));
            headers.set("X-Retry-After", String(error.retryAfterSeconds ?? 10));
          }
          return new Response(JSON.stringify({ code }), { status, headers });
        }
        // Pinned Better Auth 1.7.7 response when revokeOtherSessions=false:
        // password updated; existing current/other sessions preserved.
        return new Response(JSON.stringify({ token: null, user: selected.user }), {
          headers: authResponseHeaders,
        });
      }
      if (["/api/auth/inspect-email-verification", "/api/auth/verify-email", "/api/auth/send-verification-email"].includes(url.pathname)) {
        const inspect = url.pathname.endsWith("/inspect-email-verification");
        const resend = url.pathname.endsWith("/send-verification-email");
        const method = inspect ? "GET" : "POST";
        const reply = (value: object, status = 200, extra: Record<string, string> = {}) =>
          new Response(JSON.stringify(value), { status, headers: { ...authResponseHeaders, "Referrer-Policy": "no-referrer", ...extra } });
        if (request.method !== method) return reply({ code: "METHOD_NOT_ALLOWED" }, 405, { Allow: method });
        const origin = request.headers.get("Origin");
        if (origin !== null && origin !== url.origin) return reply({ code: "INVALID_ORIGIN" }, 403);
        let body: Record<string, unknown>;
        if (inspect) {
          const tokens = url.searchParams.getAll("token");
          if (tokens.length !== 1 || url.searchParams.size !== 1) return reply({ code: "INVALID_TOKEN" }, 400);
          body = { token: tokens[0] };
        } else {
          if (request.headers.get("Content-Type")?.split(";")[0]?.trim().toLowerCase() !== "application/json")
            return reply({ code: "UNSUPPORTED_MEDIA_TYPE" }, 415);
          try {
            const raw: unknown = await request.json();
            if (!raw || typeof raw !== "object" || Array.isArray(raw)) return reply({ code: "INVALID_BODY" }, 400);
            body = raw as Record<string, unknown>;
          } catch { return reply({ code: "INVALID_BODY" }, 400); }
        }
        if (resend) {
          if (Object.keys(body).some(key => !["email", "callbackURL"].includes(key))
            || !safeMailAddress(body.email) || (body.callbackURL !== undefined && typeof body.callbackURL !== "string"))
            return reply({ code: "INVALID_BODY" }, 400);
          let destination: ReturnType<typeof verificationMailDestination>;
          try { destination = verificationMailDestination(body.callbackURL as string | undefined, url.origin); }
          catch { return reply({ code: "INVALID_CALLBACK_URL" }, 400); }
          const blocked = previewAuthHttpFailure(authFault, "send-verification-email");
          if (blocked) return blocked;
          await issueVerification(body.email.toLowerCase(), destination, mail);
          return reply({ status: true });
        }
        if (Object.keys(body).length !== 1 || typeof body.token !== "string") return reply({ code: "INVALID_TOKEN" }, 400);
        const blocked = previewAuthHttpFailure(authFault, inspect ? "inspect-email-verification" : "verify-email");
        if (blocked) return blocked;
        const match = liveProof(body.token);
        if (!match) return reply({ code: "INVALID_TOKEN" }, 400);
        if (!inspect) {
          const [email, proof] = match;
          verifiedEmails.add(proof.userId);
          verificationProofs.delete(email);
        }
        return reply({ status: true });
      }
      if (url.pathname === "/api/auth/sign-up/email") {
        if (request.method !== "POST") {
          return new Response(JSON.stringify({ code: "METHOD_NOT_ALLOWED" }), {
            status: 405, headers: { ...authResponseHeaders, Allow: "POST" },
          });
        }
        const origin = request.headers.get("Origin");
        if (origin) {
          let sameOrigin = false;
          try { sameOrigin = new URL(origin).origin === url.origin; } catch { /* invalid */ }
          if (!sameOrigin) return new Response(JSON.stringify({ code: "INVALID_ORIGIN" }), {
            status: 403, headers: authResponseHeaders,
          });
        }
        const media = request.headers.get("Content-Type")?.split(";")[0]?.trim().toLowerCase();
        let input: unknown;
        try {
          if (media === "application/json") input = await request.json();
          else if (media === "application/x-www-form-urlencoded") {
            const form = new URLSearchParams(await request.text());
            input = {
              name: form.get("name"), email: form.get("email"), password: form.get("password"),
              ...(form.has("callbackURL") ? { callbackURL: form.get("callbackURL") } : {}),
            };
          } else return new Response(JSON.stringify({ code: "UNSUPPORTED_MEDIA_TYPE" }), {
            status: 415, headers: authResponseHeaders,
          });
        } catch {
          return new Response(JSON.stringify({ code: "INVALID_BODY" }), {
            status: 400, headers: authResponseHeaders,
          });
        }
        if (!input || typeof input !== "object" || Array.isArray(input)) {
          return new Response(JSON.stringify({ code: "INVALID_BODY" }), {
            status: 400, headers: authResponseHeaders,
          });
        }
        const body = input as Record<string, unknown>;
        if (typeof body.name !== "string" || typeof body.email !== "string"
          || typeof body.password !== "string"
          || (body.callbackURL !== undefined && typeof body.callbackURL !== "string")
          || (body.rememberMe !== undefined && typeof body.rememberMe !== "boolean")) {
          return new Response(JSON.stringify({ code: "INVALID_BODY" }), {
            status: 400, headers: authResponseHeaders,
          });
        }
        const name = body.name.trim();
        if (!name || name.length > 100) {
          return new Response(JSON.stringify({ code: "INVALID_NAME" }), {
            status: 400, headers: authResponseHeaders,
          });
        }
        if (!safeMailAddress(body.email)) {
          return new Response(JSON.stringify({ code: "INVALID_EMAIL" }), {
            status: 400, headers: authResponseHeaders,
          });
        }
        if (body.password.length < 8 || body.password.length > 128) {
          return new Response(JSON.stringify({ code: "INVALID_PASSWORD" }), {
            status: 400, headers: authResponseHeaders,
          });
        }
        let destination: ReturnType<typeof verificationMailDestination>;
        try { destination = verificationMailDestination(body.callbackURL as string | undefined, url.origin); }
        catch { return new Response(JSON.stringify({ code: "INVALID_CALLBACK_URL" }), { status: 400, headers: authResponseHeaders }); }
        const blocked = previewAuthHttpFailure(authFault, "sign-up/email");
        if (blocked) return blocked;
        const email = body.email.toLowerCase();
        const acknowledge = () => new Response(JSON.stringify({ status: true, token: null }), {
          headers: { ...authResponseHeaders, "Referrer-Policy": "no-referrer" },
        });
        if (emailAccount(email)) return acknowledge();
        // This is the current server-side creation gate, not a UI flag. Do not
        // cache it at runtime creation or default an invalid setting to open.
        if (!settings.readRegistration().emailRegistrationEnabled) {
          observeRegistrationDenied?.();
          return new Response(JSON.stringify({
            code: "vico_email_registration_closed", message: "New email registrations are closed.",
          }), { status: 403, headers: authResponseHeaders });
        }
        // Fresh signup is an unverified account, not an authenticated session.
        const number = ++registrationSequence;
        const userId = "preview-registered-" + number;
        if (baseline.users.some((entry) => entry.identity.id === userId)) throw new Error("P2 generated user ID collision");
        const now = new Date(baseline.referenceTime);
        const user = { id: userId, name, email, emailVerified: false, image: null,
          createdAt: new Date(now), updatedAt: new Date(now) };
        registered.set(email, { account: { identity: user, state: { status: "active", userId },
          methods: ["password"], credentialPassword: body.password } });
        await issueVerification(email, destination, mail);
        return acknowledge();
      }
      if (url.pathname === "/api/auth/sign-in/email") {
        if (request.method !== "POST") {
          return new Response(JSON.stringify({ code: "METHOD_NOT_ALLOWED" }), {
            status: 405, headers: { ...authResponseHeaders, Allow: "POST" },
          });
        }
        const origin = request.headers.get("Origin");
        if (origin) {
          let valid = false;
          try { valid = new URL(origin).origin === url.origin; } catch { /* invalid */ }
          if (!valid) {
            return new Response(JSON.stringify({ code: "INVALID_ORIGIN" }), {
              status: 403, headers: authResponseHeaders,
            });
          }
        }
        // The pinned Better Auth client sends JSON; original endpoint also accepts
        // URL-encoded form data. Never accept a client-provided actor/user ID.
        const media = request.headers.get("Content-Type")?.split(";")[0]?.trim().toLowerCase();
        let raw: unknown;
        try {
          if (media === "application/json") raw = await request.json();
          else if (media === "application/x-www-form-urlencoded") {
            const params = new URLSearchParams(await request.text());
            raw = {
              email: params.get("email"), password: params.get("password"),
              ...(params.has("callbackURL") ? { callbackURL: params.get("callbackURL") } : {}),
            };
          } else {
            return new Response(JSON.stringify({ code: "UNSUPPORTED_MEDIA_TYPE" }), {
              status: 415, headers: authResponseHeaders,
            });
          }
        } catch {
          return new Response(JSON.stringify({ code: "INVALID_BODY" }), {
            status: 400, headers: authResponseHeaders,
          });
        }
        if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
          return new Response(JSON.stringify({ code: "INVALID_BODY" }), {
            status: 400, headers: authResponseHeaders,
          });
        }
        const body = raw as Record<string, unknown>;
        if (typeof body.email !== "string" || typeof body.password !== "string"
          || (body.callbackURL !== undefined && typeof body.callbackURL !== "string")
          || (body.rememberMe !== undefined && typeof body.rememberMe !== "boolean")) {
          return new Response(JSON.stringify({ code: "INVALID_BODY" }), {
            status: 400, headers: authResponseHeaders,
          });
        }
        if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(body.email)) {
          return new Response(JSON.stringify({ code: "INVALID_EMAIL" }), {
            status: 400, headers: authResponseHeaders,
          });
        }
        // Only a local callback path may become an HTTP Location. Real provider,
        // cross-origin and scheme-relative callbacks are deliberately out of B4.
        if (body.callbackURL !== undefined && (!body.callbackURL.startsWith("/")
          || body.callbackURL.startsWith("//") || body.callbackURL.includes("\\"))) {
          return new Response(JSON.stringify({ code: "INVALID_CALLBACK_URL" }), {
            status: 400, headers: authResponseHeaders,
          });
        }
        const blocked = previewAuthHttpFailure(authFault, "sign-in/email");
        if (blocked) return blocked;
        const normalizedEmail = body.email.toLowerCase();
        const created = registered.get(normalizedEmail);
        const account = emailAccount(normalizedEmail);
        if (!account || !account.methods.includes("password")
          || (changedPasswords.get(account.identity.id) ?? account.credentialPassword) !== body.password
          || account.state.status !== "active") {
          return new Response(JSON.stringify({
            code: "INVALID_EMAIL_OR_PASSWORD", message: "Invalid email or password",
          }), { status: 401, headers: authResponseHeaders });
        }
        if (!verified(account)) return new Response(JSON.stringify({ code: "EMAIL_NOT_VERIFIED", message: "Email not verified" }), {
          status: 403, headers: authResponseHeaders,
        });
        // A fresh sign-in issues a session now, never borrows the seeded
        // controller session's age or expiry. Preserve the first registered
        // session's deterministic fixture ID, then use distinct IDs.
        const userId = account.identity.id;
        const firstRegisteredId = created ? userId.replace("preview-registered-", "preview-registered-session-") : null;
        const id = firstRegisteredId && !establishedSessions.has(firstRegisteredId)
          ? firstRegisteredId : "preview-session-" + crypto.randomUUID();
        const now = clock();
        const resolved: AuthSession = { user: { ...account.identity, emailVerified: true }, session: {
          id, token: "p2-internal-only:" + id, userId,
          createdAt: now, updatedAt: new Date(now), expiresAt: new Date(now.getTime() + 7 * 86_400_000),
        } };
        activeSession = resolved;
        establishedSessions.set(resolved.session.id, resolved.session);
        const headers = new Headers(authResponseHeaders);
        headers.append("Set-Cookie", "better-auth.session_token="
          + encodeURIComponent(resolved.session.token) + "; Path=/; HttpOnly; SameSite=Lax"
          + (url.protocol === "https:" ? "; Secure" : ""));
        if (body.callbackURL) headers.set("Location", body.callbackURL);
        return new Response(JSON.stringify({
          redirect: Boolean(body.callbackURL),
          token: resolved.session.token,
          ...(body.callbackURL ? { url: body.callbackURL } : {}),
          user: settings.projectUser(resolved.user),
        }), { headers });
      }
      if (url.pathname === "/api/auth/sign-out") {
        if (request.method !== "POST") {
          return new Response(JSON.stringify({ code: "METHOD_NOT_ALLOWED" }), {
            status: 405, headers: { ...authResponseHeaders, Allow: "POST" },
          });
        }
        // The real Better Auth endpoint checks same-origin requests. Never let a
        // foreign Origin trigger a local actor transition.
        const origin = request.headers.get("Origin");
        if (origin) {
          let sameOrigin = false;
          try { sameOrigin = new URL(origin).origin === url.origin; } catch { /* invalid */ }
          if (!sameOrigin) {
            return new Response(JSON.stringify({ code: "INVALID_ORIGIN" }), {
              status: 403, headers: authResponseHeaders,
            });
          }
        }
        if (activeSession) revokedSessionIds.add(activeSession.session.id);
        activeSession = null;
        // Match the pinned Better Auth core sign-out envelope and expired cookie
        // names. The preview does not issue or accept any authentication token.
        const headers = new Headers(authResponseHeaders);
        for (const name of ["session_token", "session_data", "dont_remember"]) {
          headers.append("Set-Cookie",
            "better-auth." + name + "=; Max-Age=0; Path=/; HttpOnly; SameSite=Lax"
              + (url.protocol === "https:" ? "; Secure" : ""));
        }
        return new Response(JSON.stringify({ success: true }), { headers });
      }
      throw new P2AuthEndpointNotConfiguredError(request.method, url.pathname);
    },
  };
}

export interface P2SessionReadContext {
  readonly context: RouterContextProvider;
  readonly authHeaders: Headers;
  readonly attempts: ReturnType<typeof createP2RequestAttempts>["snapshot"];
  finalize(): Promise<void>;
}

/**
 * Reuse the original pre-routing Worker initialization with an actual typed
 * AuthRuntime and the existing raw public read services. No extra role claim,
 * Owner binding, endpoint transport or privilege context is supplied here.
 */
export async function createP2SessionReadContext(
  baseline: PreviewRawBaseline,
  actor: PreviewActor,
  request: Request,
): Promise<P2SessionReadContext> {
  return createP2AuthSessionFlow(baseline, actor).createRequestContext(request);
}

/**
 * A controller-owned flow reuses the same AuthRuntime across fresh requests.
 * Sign-out persists as Guest within that flow; a new preview instance resets it.
 */
export function createP2AuthSessionFlow(
  baseline: PreviewRawBaseline, actor: PreviewActor, googleScenario: P2GoogleScenario = "existing",
  complaintFault?: P2ComplaintFault,
  localizationScenario: P2LocalizationScenario = "baseline",
  profile: P2AuthSessionProfile = {},
  onAcceptedMail?: Parameters<typeof createP2RequestMail>[3],
) {
  baseline = p2ProfileBaseline(baseline, profile);
  const mailScenario = profile.mail ?? "disabled", attachmentScenario = profile.attachments;
  if (profile.accountSession === "not-fresh") {
    // Preserve the selected live session's identity and expiry. Derive its age
    // from the fixture clock so the actual freshness checks, not a fake DTO,
    // produce the Account/Security denial.
    const selected = sessionForActor(baseline, actor);
    if (selected) baseline = {
      ...baseline,
      domains: {
        ...baseline.domains,
        sessions: baseline.domains.sessions.map(row =>
          row.id === selected.session.id
            ? { ...row, issuedAt: new Date(baseline.referenceTime.getTime() - 2 * 86_400_000) }
            : row),
      },
    };
  }
  // Each controller owns its account records; no mutation of the caller's seed.
  const users = baseline.users.map(row => ({ ...row }));
  baseline = { ...baseline, users };
  const clock = createPreviewClock(baseline.referenceTime);
  const settings = createP2SettingsState(baseline, clock);
  const runtime = createP2AuthRuntime(baseline, actor, googleScenario, settings, state => {
    const index = users.findIndex(row => row.identity.id === state.userId);
    if (index < 0) throw new AccountMissingError();
    users[index] = { ...users[index]!, state };
  }, identity => {
    const index = users.findIndex(row => row.identity.id === identity.id);
    if (index < 0) throw new AccountMissingError();
    users[index] = {...users[index]!,identity};
  }, profile.deferGoogleRedirect === true, profile.authFault, clock);
  const authorizationState = createP2AuthorizationState(baseline);
  const forum = createP2ForumState(baseline, () => runtime.transientForumUsers(),
    id => runtime.previewAccounts().find(row => row.identity.id === id)?.state, clock);
  const ownerHistory = createP2OwnerHistory(forum);
  const ownerSystem = createP2OwnerSystem(forum, settings, ownerHistory, runtime);
  const attachments = forum.attachments;
  const measures = createP2MeasureState(forum, authorizationState.rawPermissions, profile.measureFault);
  const complaints = createP2ComplaintsState(forum, complaintFault);
  ownerHistory.bindNativeSources(measures, complaints);
  const localization = createP2LocalizationState(forum, localizationScenario);
  const ownerNative = createP2OwnerNative(forum, settings, authorizationState, measures, complaints, ownerHistory, localization);
  const ownerFiles = createP2OwnerFiles(forum, complaints, ownerHistory);
  const ownerLocalization = createP2OwnerLocalization(forum, localization, ownerHistory);
  const ownerData = createP2OwnerData(forum, settings, runtime, authorizationState, measures, complaints, localization, ownerHistory);
  function assertActive(id: string) {
    const account = runtime.previewAccounts().find(user => user.identity.id === id);
    if (!account) throw new AccountMissingError();
    if (account.state.status !== "active") throw new AccountInactiveError();
  }
  async function createRequestContext(request: Request, suppliedContext?: RouterContextProvider): Promise<P2SessionReadContext> {
      const authorization = createP2AuthorizationReadCapability(baseline, () => runtime.transientAuthorizationUsers(), authorizationState);
      const context = createP2PublicReadContext(baseline, settings, forum, authorization, localizationScenario === "registry-unavailable", suppliedContext, profile.forumReadFault);
      context.set(authorizationOwnerContext, baseline.ownerUserId);
      context.set(ownerSystemMonitoringContext, ownerSystem);
      context.set(ownerSa02MonitoringContext, ownerSystem);
      context.set(ownerNativeMonitoringContext, ownerNative);
      context.set(ownerFilesMonitoringContext, ownerFiles);
      context.set(ownerLocalizationMonitoringContext, ownerLocalization);
      context.set(ownerDataMonitoringContext, ownerData);
      const attempts = createP2RequestAttempts();
      context.set(requestAttemptCollectorContext, attempts.collector);
      const mail = createP2RequestMail(request, context, mailScenario, onAcceptedMail);
      context.set(authMailRuntimeContext, mail.runtime);
      const observedRuntime = withAttemptObservation({
        ...runtime, handle: request => runtime.handle(request, mail.runtime, () => attempts.collector.recordRegistrationDenied()),
      }, attempts.collector);
      try {
        const authHeaders = await initializeAuthContext(context, request, observedRuntime);
        attempts.collector.setResolvedActor(authSessionForRequest(context)?.user.id);
        // Account existence is independent of the selected session: management
        // reads include registered identities even after sign-out or actor switch.
        const session = authSessionForRequest(context);
        const currentActor = () => session && runtime.isCurrentAuthorizationSession(session) ? session.user.id : null;
        const requestAuthorization = createP2AuthorizationReadCapability(
          baseline, () => runtime.transientAuthorizationUsers(),
          authorizationState, currentActor, measures.isRestricted, forum.recordHistory, profile.authorizationRead);
        // This settings loader consumes authorization, not a preferences
        // repository. Leave other request paths and permission handles intact.
        const administratorPreferencesUnavailable =
          profile.authFault?.operation === "administrator-preferences-read"
          && matchPath("/:locale/settings/administrator", new URL(request.url).pathname) !== null;
        context.set(authorizationContext, administratorPreferencesUnavailable ? {
          ...requestAuthorization,
          forUser(id) {
            const resolver = requestAuthorization.forUser(id);
            return id === currentActor() ? {
              ...resolver,
              async has() { throw new AuthorizationUnavailableError(); },
            } : resolver;
          },
        } : requestAuthorization);
        const ownerProfile = createP2OwnerProfile(forum, settings, runtime, ownerHistory, currentActor, profile.ownerProfileFault);
        context.set(ownerProfileContext, ownerProfile);
        context.set(ownerAccountLifecycleContext, ownerProfile);
        const admit = (id: string, restriction?: UserMeasureRestrictionId) => {
          if (currentActor() !== id) throw new AccountMissingError();
          assertActive(id);
          if (restriction) measures.assertRestriction(id, restriction);
        };
        const localizationCapabilities = localization.forRequest(admit, context.get(registryLoaderContext));
        context.set(uiTranslationStoreContext, localizationCapabilities.uiStore);
        context.set(uiGenerationPolicyContext, null);
        context.set(contentTranslationPresentationContext, localizationCapabilities.presentation);
        context.set(contentGenerationAdmissionContext, localizationCapabilities.admission);
        context.set(contentGenerationActionContext, localizationCapabilities.generation);
        // Derive configuration from the actual request contexts, not worker
        // availability or the success/failure scenario of a simulated action.
        const ownerIntegrations = createP2OwnerIntegrations(forum, settings, runtime, ownerHistory, ownerSystem, {
          generationEnabled: context.get(contentGenerationActionContext).enabled,
          generationAdmissionWired: context.get(contentGenerationAdmissionContext) !== null,
        }, mail.mode);
        context.set(ownerIntegrationsMonitoringContext, ownerIntegrations);
        context.set(ownerOverviewMonitoringContext, createP2OwnerOverview(forum, ownerHistory, ownerSystem,
          ownerNative, ownerFiles, ownerLocalization, ownerData, ownerIntegrations));
        // Enabled preview generation makes the otherwise dormant topic-loader
        // status dependency mandatory; production Worker still leaves generation disabled.
        context.set(contentGenerationStatusReaderContext, localizationCapabilities.statusReader);
        const structure = createP2StructureCapabilities(forum, context.get(authorizationContext), admit, currentActor, profile.adminForumFault);
        context.set(adminForumContext, structure.adminForum);
        context.set(adminUsersContext, structure.adminUsers);
        context.set(adminHistoryContext, structure.adminHistory);
        context.set(forumStructureReaderContext, structure.reader);
        context.set(forumStructureWriterContext, structure.writer);
        context.set(topicMoveWriterContext, structure.move);
        context.set(hiddenQueueContext, createP2HiddenQueue(forum, context.get(authorizationContext), admit));
        context.set(userMeasureContext, measures.forRequest(admit));
        const complaintCapabilities = complaints.forRequest(context.get(authorizationContext), admit, currentActor());
        context.set(complaintSubmissionContext, complaintCapabilities.submission);
        context.set(complaintQueueContext, complaintCapabilities.queue);
        context.set(complaintReviewContext, complaintCapabilities.review);
        context.set(complaintAppealContext, complaintCapabilities.appeal);
        const capabilities = settings.forRequest(currentActor,
          id => runtime.transientAuthorizationUsers().some(user => user.id === id), forum.recordHistory);
        const operation = profile.authFault?.operation;
        context.set(registrationSettingsContext, operation === "registration-settings-read"
          || operation === "registration-settings-write" ? {
          async read() {
            if (operation === "registration-settings-read") throw new RegistrationSettingsUnavailableError();
            return capabilities.registrationSettings.read();
          },
          async update(...args) {
            if (operation === "registration-settings-write") throw new RegistrationSettingsUnavailableError();
            return capabilities.registrationSettings.update(...args);
          },
        } : capabilities.registrationSettings);
        context.set(userLocaleWriterContext, capabilities.userLocaleWriter);
        context.set(userPrivacyContext, operation === "privacy-read" || operation === "privacy-write" ? {
          async read(...args) {
            if (operation === "privacy-read") throw new UserPrivacyUnavailableError();
            return capabilities.userPrivacy.read(...args);
          },
          async save(...args) {
            if (operation === "privacy-write") throw new UserPrivacyUnavailableError();
            return capabilities.userPrivacy.save(...args);
          },
        } : capabilities.userPrivacy);
        context.set(forumWriterContext, createP2ForumWriter(forum, currentActor, assertActive, capabilities.recordPresence, complaints.isParticipant, context.get(authorizationContext), measures.assertRestriction, profile.publication, profile.forumWriteFault));
        const attachmentCapabilities = attachments.forRequest(currentActor, assertActive, measures.assertRestriction);
        const store = attachmentCapabilities.store;
        context.set(forumAttachmentStoreContext, {
          ...store,
          async admitUpload(...args: Parameters<typeof store.admitUpload>) {
            if (attachmentScenario === "storage-unavailable") throw new ForumAttachmentStorageUnavailableError();
            if (attachmentScenario === "delayed-upload") await delayPreviewOperation(request.signal);
            request.signal.throwIfAborted();
            return store.admitUpload(...args);
          },
          async readPublishedAttachment(...args: Parameters<typeof store.readPublishedAttachment>) {
            if (attachmentScenario === "storage-unavailable") throw new ForumAttachmentStorageUnavailableError();
            return store.readPublishedAttachment(...args);
          },
          async readDraftAttachment(...args: Parameters<typeof store.readDraftAttachment>) {
            if (attachmentScenario === "storage-unavailable") throw new ForumAttachmentStorageUnavailableError();
            return store.readDraftAttachment(...args);
          },
          async listDraftAttachments(...args: Parameters<typeof store.listDraftAttachments>) {
            if (attachmentScenario === "storage-unavailable") throw new ForumAttachmentStorageUnavailableError();
            return store.listDraftAttachments(...args);
          },
        });
        context.set(privateAttachmentBucketContext, attachmentScenario === "bucket-unavailable" ? null : attachmentCapabilities.bucket);
        return { context, authHeaders, attempts: attempts.snapshot, finalize: attempts.finalize };
      } catch (error) {
        await attempts.finalize();
        if (error instanceof AuthSessionUnavailableError) throw sessionLookupUnavailable();
        throw error;
      }
  }
  return {
    runtime, createRequestContext,
    subscribePublishedRetirement: attachments.subscribePublishedRetirement,
    readAttachmentAsset(reference: AttachmentReference) {
      if (attachmentScenario === "bucket-unavailable" || attachmentScenario === "storage-unavailable") return null;
      return attachments.presentationAsset(reference, runtime.presentationActorId());
    },
    /** The request host owns one finalization for the complete handler call,
     * including thrown redirects/errors; no per-loader premature flush. */
    async runRequest<T>(request: Request, handle: (scope: P2SessionReadContext) => Promise<T>): Promise<T> {
      const scope = await createRequestContext(request);
      try { return await handle(scope); }
      finally { await scope.finalize(); }
    },
  };
}
