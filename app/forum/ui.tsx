import { useEffect, type ReactNode } from "react";
import { takeCredentialProof } from "../auth/credential-recovery-client";
import { Link, isRouteErrorResponse, useLocation, useNavigate, useParams, useRouteError } from "react-router";
import { useTranslation } from "react-i18next";
import { forumAttentionPath, forumBookmarksPath, forumFiltersPath, forumIndexPath, forumNotificationsPath, forumPopularPath, forumSearchPath, forumTagsPath, forumUnansweredPath, forumUnreadPath, underDevelopmentPath } from "./paths";
import { AuthControls, useHeaderAuthUser } from "../auth/auth-controls";
import { useAdministratorPreferences, selectAttentionEntry } from "../settings/administrator-preferences";
import { useThemePreference } from "../theme-preference";
import { useLocaleNavigation } from "../localization/locale-navigation";
import { credentialLocaleSearch, safeForumReturnPath, verificationReturnPath } from "../auth/credential-path";
import vicoForumLogoLight from "../assets/vico-forum-logo-light.webp";
import vicoForumLogoDark from "../assets/vico-forum-logo-dark.webp";

export function ThemeToggle() {
  const { t } = useTranslation("common");
  const { theme, setPreference } = useThemePreference();
  const targetTheme = theme === "dark" ? "light" : "dark";

  return (
    <button
      className="theme-toggle"
      type="button"
      disabled={!theme}
      onClick={() => { if (theme) setPreference(targetTheme); }}
      aria-label={theme
        ? t(targetTheme === "dark" ? "switchToDarkTheme" : "switchToLightTheme")
        : t("themeLabel")}
    >
      <span className="theme-toggle-mark" aria-hidden="true">{theme === "dark" ? "☀" : "☾"}</span>
      <span>{theme === "dark" ? t("lightTheme") : theme === "light" ? t("darkTheme") : t("themeLabel")}</span>
    </button>
  );
}

function GlobeIcon() {
  return (
    <svg className="ui-icon" aria-hidden="true" viewBox="0 0 24 24">
      <circle cx="12" cy="12" r="8.5" />
      <path d="M3.8 12h16.4" />
      <path d="M12 3.5c2.4 2.2 3.8 5.2 3.8 8.5S14.4 18.3 12 20.5" />
      <path d="M12 3.5C9.6 5.7 8.2 8.7 8.2 12s1.4 6.3 3.8 8.5" />
    </svg>
  );
}

export function LanguageSwitcher({ locale }: { locale: string }) {
  const { locales, onLocaleChange } = useLocaleNavigation();
  const location = useLocation();
  const navigate = useNavigate();
  const current = locales.find((candidate) => candidate.tag === locale);

  if (locales.length < 2) return null;

  const changeLocale = (targetLocale: string) => {
    if (targetLocale === locale || !locales.some((candidate) => candidate.tag === targetLocale)) return;
    if (onLocaleChange) {
      onLocaleChange(targetLocale);
      return;
    }

    const segments = location.pathname.split("/");
    if (segments.length < 2) return;
    segments[1] = targetLocale;
    const recoveryPage = (segments[2] === "forgot-password" || segments[2] === "resend-verification")
      && (segments.length === 3 || (segments.length === 4 && segments[3] === ""));
    if (recoveryPage) {
      const destinations = new URLSearchParams(location.search).getAll("returnTo");
      if (destinations.length === 1) {
        const acceptedPath = verificationReturnPath(locale, destinations[0]!);
        const remappedPath = `/${encodeURIComponent(targetLocale)}${acceptedPath.slice(encodeURIComponent(locale).length + 1)}`;
        const search = new URLSearchParams({ returnTo: verificationReturnPath(targetLocale, remappedPath) });
        navigate(`${segments.join("/")}?${search}`);
        return;
      }
    }
    const credentialPage = segments[2] === "sign-in" || segments[2] === "sign-up";
    const search = credentialPage ? credentialLocaleSearch(locale, targetLocale, location.search) : location.search;
    navigate(credentialPage ? `${segments.join("/")}${search}`
      : safeForumReturnPath(targetLocale, segments.join("/"), search, location.hash));
  };

  const compactCode = (current?.tag ?? locale).split("-")[0].toUpperCase();

  return (
    <label className="language-switcher">
      <GlobeIcon />
      <span className="language-switcher-code" aria-hidden="true">{compactCode}</span>
      <select
        value={locale}
        aria-label={current?.nativeName ?? locale}
        onChange={(event) => changeLocale(event.currentTarget.value)}
      >
        {locales.map((candidate) => (
          <option key={candidate.tag} value={candidate.tag} dir={candidate.direction}>
            {candidate.nativeName}
          </option>
        ))}
      </select>
    </label>
  );
}

function SearchIcon() {
  return (
    <svg className="ui-icon" aria-hidden="true" viewBox="0 0 24 24">
      <circle cx="11" cy="11" r="6.5" />
      <path d="m16 16 4.25 4.25" />
    </svg>
  );
}

function BellIcon() {
  return (
    <svg className="ui-icon" aria-hidden="true" viewBox="0 0 24 24">
      <path d="M6.5 9.5a5.5 5.5 0 0 1 11 0v4l1.75 2.25H4.75L6.5 13.5z" />
      <path d="M10 18.25a2.3 2.3 0 0 0 4 0" />
    </svg>
  );
}

function DiscoveryIcon({ kind }: {
  kind: "unanswered" | "tags" | "popular" | "unread" | "bookmarks";
}) {
  if (kind === "unanswered") {
    return (
      <svg className="discovery-icon" aria-hidden="true" viewBox="0 0 24 24">
        <path d="M4 5.5h16v11H9l-5 3z" />
        <path d="M9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.9.4-1 1-1 1.7" />
        <path d="M12 15.6h.01" />
      </svg>
    );
  }

  if (kind === "tags") {
    return (
      <svg className="discovery-icon" aria-hidden="true" viewBox="0 0 24 24">
        <path d="M4.5 5.5h8.2l6.8 6.8-7.2 7.2-6.8-6.8z" />
        <circle cx="9" cy="9" r="1.2" />
      </svg>
    );
  }

  if (kind === "popular") {
    return (
      <svg className="discovery-icon" aria-hidden="true" viewBox="0 0 24 24">
        <path d="m4 16 5-5 4 4 7-8" />
        <path d="M15 7h5v5" />
      </svg>
    );
  }

  if (kind === "bookmarks") return (
    <svg className="discovery-icon" aria-hidden="true" viewBox="0 0 24 24">
      <path d="M6 4.5h12v15l-6-4-6 4z" />
    </svg>
  );

  return (
    <svg className="discovery-icon" aria-hidden="true" viewBox="0 0 24 24">
      <rect x="3.5" y="5.5" width="17" height="13" rx="1.5" />
      <path d="m4.5 7 7.5 6 7.5-6" />
    </svg>
  );
}

export function ForumShell({
  locale,
  children,
  variant,
}: {
  locale: string;
  children: ReactNode;
  variant?: "attention" | "home" | "search" | "popular" | "unanswered" | "unread" | "bookmarks" | "notifications" | "tags" | "category" | "section" | "topic" | "admin" | "profile" | "system";
}) {
  const { t } = useTranslation("common");
  const authUser = useHeaderAuthUser();
  const administratorPreferences = useAdministratorPreferences(authUser?.id ?? null);
  const useApprovedHeader = variant === "home"
    || variant === "search"
    || variant === "popular"
    || variant === "unanswered"
    || variant === "unread"
    || variant === "bookmarks"
    || variant === "attention"
    || variant === "notifications"
    || variant === "tags"
    || variant === "category"
    || variant === "section"
    || variant === "topic"
    || variant === "profile"
    || variant === "admin"
    || variant === "system";

  return (
    <main className={
      variant === "attention"
        ? "forum-shell home-shell attention-shell"
        : variant === "home"
        ? "forum-shell home-shell"
        : variant === "search"
          ? "forum-shell home-shell search-shell"
        : variant === "popular"
          ? "forum-shell home-shell popular-shell"
          : variant === "unanswered"
            ? "forum-shell home-shell unanswered-shell"
            : variant === "unread"
              ? "forum-shell home-shell unread-shell"
              : variant === "bookmarks"
                ? "forum-shell home-shell bookmarks-shell"
              : variant === "notifications"
                ? "forum-shell home-shell notifications-shell"
            : variant === "tags"
              ? "forum-shell home-shell tags-shell"
              : variant === "category"
          ? "forum-shell home-shell category-shell"
          : variant === "section"
            ? "forum-shell home-shell section-shell"
            : variant === "topic"
              ? "forum-shell home-shell topic-shell"
              : variant === "admin"
                ? "forum-shell home-shell admin-shell"
                : variant === "profile"
                  ? "forum-shell home-shell profile-shell"
                : variant === "system"
                  ? "forum-shell home-shell system-shell"
                  : "forum-shell"
    }>
      <a className="skip-link" href="#forum-content">{t("skipToContent")}</a>
      <header className="site-header">
        <div className="site-header-top">
          <div className="brand-lockup">
            <Link className="brand" dir="ltr" to={forumIndexPath(locale)} aria-label={t("productName")}>
              {useApprovedHeader ? (
                <>
                  <span className="brand-mark" aria-hidden="true">
                    <img className="brand-mark-image brand-mark-light" src={vicoForumLogoLight} alt="" />
                    <img className="brand-mark-image brand-mark-dark" src={vicoForumLogoDark} alt="" />
                  </span>
                  <span className="brand-wordmark">
                    <span className="brand-primary">Vico</span>
                    <span className="brand-accent"> Forum</span>
                  </span>
                </>
              ) : t("productName")}
            </Link>
            <span className="site-tagline">{t("forumTagline")}</span>
          </div>

          <Link
            className="site-search"
            to={forumSearchPath(locale)}
            aria-label={t("searchForum")}
          >
            <SearchIcon />
            <span>{t("searchForum")}</span>
          </Link>

          <div className="site-header-actions">
            <LanguageSwitcher locale={locale} />
            <ThemeToggle />
          </div>
        </div>
        <div className="site-header-lower">
          <nav className="site-primary-nav" aria-label={t("primaryNavigation")}>
            {useApprovedHeader ? (
              <>
                <Link
                  className="home-discovery-link"
                  to={forumUnansweredPath(locale)}
                  aria-label={t("unansweredNav")}
                  title={t("unansweredNav")}
                >
                  <DiscoveryIcon kind="unanswered" />
                  <span>{t("unansweredNav")}</span>
                </Link>
                <Link
                  className="home-discovery-link"
                  to={forumTagsPath(locale)}
                  aria-label={t("tagsNav")}
                  title={t("tagsNav")}
                >
                  <DiscoveryIcon kind="tags" />
                  <span>{t("tagsNav")}</span>
                </Link>
                <Link
                  className="home-discovery-link"
                  to={forumPopularPath(locale)}
                  aria-label={t("popularNav")}
                  title={t("popularNav")}
                >
                  <DiscoveryIcon kind="popular" />
                  <span>{t("popularNav")}</span>
                </Link>
                {authUser ? (
                  <Link
                    className="home-discovery-link"
                    to={forumUnreadPath(locale)}
                    aria-label={t("unreadNav")}
                    title={t("unreadNav")}
                  >
                    <DiscoveryIcon kind="unread" />
                    <span>{t("unreadNav")}</span>
                  </Link>
                ) : null}
                {authUser ? (
                  <Link className="home-discovery-link" to={forumFiltersPath(locale)}
                    aria-label={t("personalFiltersNav")} title={t("personalFiltersNav")}>
                    <span aria-hidden="true">◉</span>
                    <span>{t("personalFiltersNav")}</span>
                  </Link>
                ) : null}
                {authUser ? (
                  <Link className="home-discovery-link" to={forumBookmarksPath(locale)}
                    aria-label={t("bookmarksNav")} title={t("bookmarksNav")}>
                    <DiscoveryIcon kind="bookmarks" />
                    <span>{t("bookmarksNav")}</span>
                  </Link>
                ) : null}
              </>
            ) : (
              <Link to={forumIndexPath(locale)}>{t("forumHomeNav")}</Link>
            )}
          </nav>
          <div className="site-account-actions">
            {authUser?.canViewModerationAttention ? (
              <Link
                className="header-attention-link"
                to={authUser.attentionEntryGroups
                  ? selectAttentionEntry(locale, authUser.attentionEntryGroups, administratorPreferences)
                  : forumAttentionPath(locale)}
                title={t("helpSolutionsNeedsAttentionMode")}
              >
                {t("helpSolutionsNeedsAttentionMode")}
              </Link>
            ) : null}
            {authUser ? (
              <Link
                className="header-icon-link notification-link"
                to={forumNotificationsPath(locale)}
                aria-label={authUser.unreadNotificationCount
                  ? t("notificationsUnreadLabel", { count: authUser.unreadNotificationCount })
                  : t("notifications")}
              >
                <BellIcon />
                {authUser.unreadNotificationCount ? (
                  <span className="notification-badge" aria-hidden="true">
                    {authUser.unreadNotificationCount > 99 ? "99+" : authUser.unreadNotificationCount}
                  </span>
                ) : null}
              </Link>
            ) : null}
            <AuthControls locale={locale} />
          </div>
        </div>
      </header>

      <div className="forum-content" id="forum-content" tabIndex={-1}>
        {children}
      </div>

      <footer className="site-footer">
        <nav aria-label={t("footerNavigation")}>
          <Link to={underDevelopmentPath(locale, "rules")}>{t("rulesNav")}</Link>
          <Link to={underDevelopmentPath(locale, "help")}>{t("helpNav")}</Link>
          <Link to={underDevelopmentPath(locale, "about")}>{t("aboutVicoNav")}</Link>
          <Link to={underDevelopmentPath(locale, "feedback")}>{t("feedbackNav")}</Link>
          <Link to={underDevelopmentPath(locale, "privacy")}>{t("privacyNav")}</Link>
        </nav>
      </footer>
    </main>
  );
}

export function Breadcrumbs({ locale, items }: {
  locale: string;
  items: Array<{ label: string; to?: string }>;
}) {
  const { t } = useTranslation("common");
  return (
    <nav className="breadcrumbs" aria-label={t("breadcrumbsLabel")}>
      <Link to={forumIndexPath(locale)}>{t("forumHomeNav")}</Link>
      {items.map((item, index) => (
        <span key={`${item.label}-${index}`}>
          <span aria-hidden="true"> / </span>
          {item.to ? <Link to={item.to}>{item.label}</Link> : <span aria-current="page">{item.label}</span>}
        </span>
      ))}
    </nav>
  );
}

export function EmptyState({ children }: { children: ReactNode }) {
  return <p className="empty-state">{children}</p>;
}

export function ForumRouteError({ recoveryAction }: { recoveryAction?: ReactNode } = {}) {
  const error = useRouteError();
  const { t } = useTranslation("common");
  const params = useParams();
  const location = useLocation();
  const status = isRouteErrorResponse(error) ? error.status : 500;
  const locale = params.locale ?? location.pathname.split("/").filter(Boolean)[0] ?? "en";
  useEffect(() => {
    // An error landing cannot authorize this proof. Discard it rather than
    // preserving it through sign-in or a retry in another session.
    takeCredentialProof("email-change");
    takeCredentialProof();
  }, [location.hash]);

  const copy = status === 401
    ? { heading: t("routeUnauthenticatedHeading"), body: t("routeUnauthenticatedBody") }
    : status === 403
      ? { heading: t("routeForbiddenHeading"), body: t("routeForbiddenBody") }
      : status === 404
        ? { heading: t("forumNotFoundHeading"), body: t("forumNotFoundBody") }
        : status === 503
          ? { heading: t("routeUnavailableHeading"), body: t("routeUnavailableBody") }
          : { heading: t("forumErrorHeading"), body: t("forumErrorBody") };

  return (
    <ForumShell locale={locale} variant="system">
      <section className="system-state" role="alert" data-status={status}>
        <div className="system-state-code" aria-hidden="true">{status}</div>
        <div className="system-state-copy">
          <p className="eyebrow">{t("systemStateEyebrow")}</p>
          <h1>{copy.heading}</h1>
          <p>{copy.body}</p>
          {recoveryAction ?? <Link className="system-state-action" to={forumIndexPath(locale)}>
            {t("routeBackToForum")}
          </Link>}
        </div>
      </section>
    </ForumShell>
  );
}
