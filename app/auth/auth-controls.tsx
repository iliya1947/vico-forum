import { useAdministrativeRouting } from "../administrative-routing/provider";
import { createContext, useContext, useState, useSyncExternalStore, type ReactNode } from "react";
import { Link, useLocation, useRevalidator } from "react-router";
import { useCommonTranslation } from "../localization/common-translation-context";
import { ForumAvatar } from "../forum/avatar";
import { forumProfilePath } from "../forum/paths";
import { credentialPagePath, credentialReturnPath, safeForumReturnPath } from "./credential-path";
export { safeForumReturnPath } from "./credential-path";
import { authClientActions, type AuthClientActions } from "./auth-client";
import { settingsPath } from "../settings/paths";
import { useAdministratorPreferences, selectAdminEntry } from "../settings/administrator-preferences";
import type { AdminEntryId, AttentionEntryAccess } from "../settings/workspace-access";

export interface HeaderAuthUser {
  readonly id: string;
  readonly image?: string | null;
  readonly name: string;
  readonly canManageAuthorization?: boolean;
  readonly canViewAdminPanel?: boolean;
  readonly canViewSuperAdmin?: boolean;
  readonly adminEntryDestinations?: readonly AdminEntryId[];
  readonly attentionEntryGroups?: AttentionEntryAccess;
  readonly canViewModerationAttention?: boolean;
  readonly unreadNotificationCount?: number;
}
export type HeaderAuthPresentationState = "idle" | "pending" | "error";

type HeaderAuthSnapshot = HeaderAuthUser & { readonly sessionStamp: string };

// Per document, not persistent storage. Keep retirements across provider
// remounts so a pre-sign-out loader result cannot restore the old session.
const noRetiredSessions: ReadonlySet<string> = new Set();
let retiredSessions = noRetiredSessions;
const retiredSessionListeners = new Set<() => void>();

function subscribeToRetiredSessions(listener: () => void) {
  retiredSessionListeners.add(listener);
  return () => { retiredSessionListeners.delete(listener); };
}

function retireSessions(...stamps: (string | undefined)[]) {
  const next = new Set(retiredSessions);
  for (const stamp of stamps) {
    if (stamp) next.add(stamp);
  }
  if (next.size === retiredSessions.size) return;
  retiredSessions = next;
  for (const listener of retiredSessionListeners) listener();
}

const HeaderAuthContext = createContext<{
  user: HeaderAuthSnapshot | null;
  initialPresentationState: HeaderAuthPresentationState;
} | null>(null);

export function useHeaderAuthUser(): HeaderAuthUser | null {
  return useContext(HeaderAuthContext)?.user ?? null;
}

export function useHeaderAuthSessionStamp(): string | null {
  return useContext(HeaderAuthContext)?.user?.sessionStamp ?? null;
}

export function HeaderAuthProvider({ initialUser, initialPresentationState = "idle", children }: {
  initialUser: HeaderAuthSnapshot | null;
  initialPresentationState?: HeaderAuthPresentationState;
  children: ReactNode;
}) {
  const retired = useSyncExternalStore(
    subscribeToRetiredSessions, () => retiredSessions, () => noRetiredSessions,
  );
  const user = initialUser && !retired.has(initialUser.sessionStamp) ? initialUser : null;
  return (
    <HeaderAuthContext value={{ user, initialPresentationState }}>
      {children}
    </HeaderAuthContext>
  );
}

export function AuthControls({ locale, actions = authClientActions }: {
  locale: string;
  actions?: AuthClientActions;
}) {
  const auth = useContext(HeaderAuthContext);
  const location = useLocation();
  const revalidator = useRevalidator();
  const { t } = useCommonTranslation();
  const routing = useAdministrativeRouting();
  const [pending, setPending] = useState(auth?.initialPresentationState === "pending");
  const [error, setError] = useState(auth?.initialPresentationState === "error");
  const user = auth?.user ?? null;
  const preferences = useAdministratorPreferences(user?.id ?? null);

  const run = async (operation: (handlers: { onSuccess(): void; onError(): void }) => Promise<unknown>) => {
    if (pending) return;
    setPending(true);
    setError(false);
    let settled = false;
    const handlers = {
      onSuccess: () => { settled = true; },
      onError: () => { settled = true; setError(true); },
    };
    try {
      await operation(handlers);
      if (!settled) handlers.onSuccess();
    } catch {
      handlers.onError();
    } finally {
      setPending(false);
    }
    return !error;
  };

  const signOut = async () => {
    let succeeded = false;
    await run((handlers) => actions.signOut({
      onSuccess: (retiredSessionStamp) => {
        // The cookie sent to sign-out can be newer than the displayed header.
        retireSessions(retiredSessionStamp, user?.sessionStamp);
        succeeded = true;
        handlers.onSuccess();
      },
      onError: handlers.onError,
    }));
    if (succeeded) await revalidator.revalidate();
  };

  const presentationState = pending ? "pending" : error ? "error" : user ? "signed-in" : "guest";
  const returnTo = location.pathname === `/${encodeURIComponent(locale)}/sign-in`
    || location.pathname === `/${encodeURIComponent(locale)}/sign-up`
    ? credentialReturnPath(locale, new URLSearchParams(location.search).get("returnTo"))
    : safeForumReturnPath(locale, location.pathname, location.search, location.hash);

  return (
    <div className="auth-controls" data-state={presentationState} aria-busy={pending || undefined}>
      <div className="auth-controls-main">
        {user ? (
          <Link className="auth-user" to={forumProfilePath(locale, user.id)}>
            <ForumAvatar name={user.name} image={user.image} className="auth-avatar" />
            <span>{user.name}</span>
          </Link>
        ) : null}
        {(user?.canViewAdminPanel ?? user?.canManageAuthorization) ? (
          <Link className="auth-admin-link" to={user?.adminEntryDestinations?.length
            ? selectAdminEntry(locale, user.adminEntryDestinations, preferences, routing)
            : routing.admin.overview(locale)}>
            {t("adminPanelTitle")}
          </Link>
        ) : null}
        {user ? <Link className="auth-settings-link" to={settingsPath(locale)}>
          {t("adminSettings")}
        </Link> : null}
        {user || pending ? (
          <button className={user ? "auth-action auth-sign-out" : "auth-action auth-sign-in"}
            type="button" disabled={pending} onClick={user ? signOut : undefined}>
            {pending ? <span className="auth-spinner" aria-hidden="true" /> : null}
            <span>{pending ? t("authPending") : t("signOut")}</span>
          </button>
        ) : (
          <Link className="auth-action auth-sign-in"
            to={credentialPagePath(locale, "sign-in", returnTo)}>
            {t("signInGoogle")}
          </Link>
        )}
        {!user ? (
          <Link className="auth-action auth-sign-up"
            to={credentialPagePath(locale, "sign-up", returnTo)}>
            {t("signUp")}
          </Link>
        ) : null}
      </div>
      {error ? <span className="auth-feedback" role="alert">{t("authError")}</span> : null}
    </div>
  );
}
