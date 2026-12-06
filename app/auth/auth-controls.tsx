import { useAdministrativeRouting } from "../administrative-routing/provider";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { Link, useLocation, useRevalidator } from "react-router";
import { useTranslation } from "react-i18next";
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

const HeaderAuthContext = createContext<{
  user: HeaderAuthUser | null;
  initialUserId: string | null;
  setUser(user: HeaderAuthUser | null): void;
  initialPresentationState: HeaderAuthPresentationState;
} | null>(null);

export function useHeaderAuthUser(): HeaderAuthUser | null {
  return useContext(HeaderAuthContext)?.user ?? null;
}

/** Present a private loader snapshot only for its currently admitted viewer. */
export function usePrivateViewerSnapshot(snapshot: object, viewerId: string): boolean {
  const auth = useContext(HeaderAuthContext);
  const currentLoaderMatches = auth?.initialUserId === viewerId;
  const matches = currentLoaderMatches && auth?.user?.id === viewerId;
  const [binding, setBinding] = useState(() => ({
    snapshot, viewerId, matched: matches, invalidated: !currentLoaderMatches,
  }));
  if (binding.snapshot !== snapshot || binding.viewerId !== viewerId) {
    setBinding({ snapshot, viewerId, matched: matches, invalidated: !currentLoaderMatches });
    return matches;
  }
  if (!binding.invalidated && (!currentLoaderMatches || (binding.matched && !matches))) {
    // Never show the same loaded snapshot again after a viewer transition.
    setBinding({ ...binding, invalidated: true });
    return false;
  }
  if (matches && !binding.invalidated && !binding.matched) {
    setBinding({ ...binding, matched: true });
  }
  return matches && !binding.invalidated;
}

export function HeaderAuthProvider({ initialUser, initialPresentationState = "idle", children }: {
  initialUser: HeaderAuthUser | null;
  initialPresentationState?: HeaderAuthPresentationState;
  children: ReactNode;
}) {
  const [user, setUser] = useState(initialUser);
  useEffect(() => {
    setUser(initialUser);
  }, [initialUser]);
  return (
    <HeaderAuthContext value={{ user, initialUserId: initialUser?.id ?? null, setUser, initialPresentationState }}>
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
  const { t } = useTranslation("common");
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
      onSuccess: () => { succeeded = true; handlers.onSuccess(); },
      onError: handlers.onError,
    }));
    if (succeeded) {
      auth?.setUser(null);
      await revalidator.revalidate();
    }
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
