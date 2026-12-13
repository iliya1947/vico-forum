import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Link, useFetcher, useLocation, useNavigate, useRevalidator } from "react-router";
import { useTranslation } from "react-i18next";
import { useOwnerSnapshot } from "../super-admin/owner-snapshot";
import { useHeaderAuthSessionStamp } from "../auth/auth-controls";
import type { ForumMutationError, TopicBookmarkActionResult } from "./mutations.server";
import { forumBookmarksPath, forumTopicPath } from "./paths";
import { Breadcrumbs, EmptyState, ForumShell } from "./ui";

// Navigation state is client-only. Keep SSR and the first hydration render
// identical: neither can assume a restored position from an older-page URL.
const subscribeToDocument = () => () => {};
const hasDocument = () => true;
const noDocument = () => false;
type PositionScope = Pick<BookmarkPagePresentation, "actorId" | "sessionStamp">;
// A Document can traverse many older entries. Remember only positively admitted
// positions, not a tab-wide owner. Unknown/evicted, unmarked entries stay direct.
const positionLimit = 64;
const positions = new WeakMap<Document, Map<string, PositionScope>>();

function rememberPosition(doc: Document, entry: string, actorId: string, sessionStamp: string) {
  const seen = positions.get(doc) ?? new Map<string, PositionScope>();
  if (!positions.has(doc)) positions.set(doc, seen);
  seen.delete(entry);
  seen.set(entry, { actorId, sessionStamp });
  if (seen.size > positionLimit) {
    const oldest = seen.keys().next();
    if (!oldest.done) seen.delete(oldest.value);
  }
}

function foreignBookmarkPosition(state: unknown, href: string, scope: PositionScope): boolean {
  if (!state || typeof state !== "object" || !("vicoBookmarkPosition" in state)) return false;
  const mark = state.vicoBookmarkPosition;
  if (!mark || typeof mark !== "object" || !("href" in mark) || mark.href !== href) return false;
  // A marker for this specific position proves app provenance, independently
  // of whether its original scope is still available. It never admits rows.
  return !("actorId" in mark) || !("sessionStamp" in mark)
    || mark.actorId !== scope.actorId || mark.sessionStamp !== scope.sessionStamp;
}

function useBookmarkPosition(page: BookmarkPagePresentation, admitted: boolean) {
  const location = useLocation();
  const navigate = useNavigate();
  const client = useSyncExternalStore(subscribeToDocument, hasDocument, noDocument);
  const href = location.pathname + location.search;
  const older = new URLSearchParams(location.search).has("beforeSavedAt");
  const { actorId, sessionStamp, locale } = page;
  const entry = JSON.stringify([location.key, href]);
  const previous = client && older ? positions.get(document)?.get(entry) : undefined;
  const changedInEntry = previous !== undefined
    && (previous.actorId !== actorId || previous.sessionStamp !== sessionStamp);
  const reset = client && admitted && older && (changedInEntry || foreignBookmarkPosition(location.state, href, page));
  const replacing = useRef<string | null>(null);
  useEffect(() => {
    if (!client || !admitted) return;
    if (reset) {
      if (replacing.current !== location.key) {
        replacing.current = location.key;
        void navigate(forumBookmarksPath(locale), { replace: true });
      }
      return;
    }
    replacing.current = null;
    if (older) rememberPosition(document, entry, actorId, sessionStamp);
  }, [client, admitted, reset, location.key, older, entry, actorId, sessionStamp, locale, navigate]);
  return { older, reset };
}

export type BookmarkItemPresentation = { id: string; savedAt: string } & (
  | { unavailable: true }
  | {
    unavailable?: false;
    title: string;
    authorName: string;
    authorIdentityKind?: "deleted";
    category: { name: string };
    section: { name: string } | null;
  }
);
export interface BookmarkListNext {
  beforeSavedAt: string;
  beforeTopicId: string;
}

function BookmarkListRow({ item, actorId, locale, formatDate }: {
  item: BookmarkItemPresentation;
  actorId: string;
  locale: string;
  formatDate: Intl.DateTimeFormat;
}) {
  const { t } = useTranslation("common");
  const fetcher = useFetcher<TopicBookmarkActionResult | ForumMutationError>();
  const revalidator = useRevalidator();
  const [requiresRefresh, setRequiresRefresh] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const submitted = useRef(false);
  const handledResponse = useRef<unknown>(null);
  const pending = fetcher.state !== "idle";

  useEffect(() => {
    if (pending || !submitted.current || !fetcher.data || handledResponse.current === fetcher.data) return;
    submitted.current = false;
    handledResponse.current = fetcher.data;
    const result = fetcher.data;
    if ("operation" in result && result.operation === "topicBookmark" && "ok" in result && result.ok
      && result.topicId === item.id && result.actorId === actorId && result.bookmarked === false) {
      setRequiresRefresh(false);
    } else {
      setRequiresRefresh(true);
    }
  }, [pending, fetcher.data, item.id, actorId]);

  const refresh = () => {
    if (pending || refreshing) return;
    setRefreshing(true);
    void revalidator.revalidate()
      .then(() => setRequiresRefresh(false))
      .catch(() => setRequiresRefresh(true))
      .finally(() => setRefreshing(false));
  };

  return <li className="bookmarks-list-row" aria-busy={pending || refreshing}>
    {item.unavailable ? (
      <div className="bookmarks-topic-unavailable">
        <strong>{t("bookmarksUnavailableTopic")}</strong>
        <time dateTime={item.savedAt}>{t("bookmarksSavedAt", { date: formatDate.format(new Date(item.savedAt)) })}</time>
      </div>
    ) : (
      <Link className="bookmarks-topic-link" to={forumTopicPath(locale, item.id)}>
        <strong dir="auto">{item.title}</strong>
        <span className="bookmarks-topic-metadata">
          <span>{t("startedBy", { author: item.authorIdentityKind === "deleted" ? t("deletedUser") : item.authorName })}</span>
          <span><bdi dir="auto">{item.category.name}</bdi>{item.section && <> · <bdi dir="auto">{item.section.name}</bdi></>}</span>
          <time dateTime={item.savedAt}>{t("bookmarksSavedAt", { date: formatDate.format(new Date(item.savedAt)) })}</time>
        </span>
      </Link>
    )}
    <div className="bookmarks-row-actions">
      <fetcher.Form method="post" action={forumTopicPath(locale, item.id)}
        onSubmit={event => {
          if (pending || refreshing || requiresRefresh) { event.preventDefault(); return; }
          submitted.current = true;
        }}>
        <input type="hidden" name="intent" value="setTopicBookmark" />
        <input type="hidden" name="editorActorId" value={actorId} />
        <input type="hidden" name="bookmarked" value="false" />
        <button type="submit" disabled={pending || refreshing || requiresRefresh}>
          {t(pending ? "bookmarksRemoving" : "bookmarksRemove")}
        </button>
      </fetcher.Form>
      {requiresRefresh && <>
        <p role="alert">{t("bookmarksVerify")}</p>
        <button type="button" disabled={pending || refreshing} onClick={refresh}>
          {t("bookmarksRefresh")}
        </button>
      </>}
    </div>
  </li>;
}

interface BookmarkPagePresentation {
  locale: string;
  actorId: string;
  sessionStamp: string;
  items: readonly BookmarkItemPresentation[];
  next: BookmarkListNext | null;
}

export function BookmarksView({ page }: { page: BookmarkPagePresentation }) {
  const { t } = useTranslation("common");
  const matchesOwner = useOwnerSnapshot(page, page.actorId);
  const headerSessionStamp = useHeaderAuthSessionStamp();
  const showPage = matchesOwner && headerSessionStamp === page.sessionStamp;

  const { older, reset } = useBookmarkPosition(page, showPage);
  return <ForumShell locale={page.locale} variant="bookmarks">
    <Breadcrumbs locale={page.locale} items={[{ label: t("bookmarksNav") }]} />
    <header className="unanswered-heading">
      <h1>{t("bookmarksHeading")}</h1>
      <p>{t("bookmarksIntro")}</p>
    </header>
    {showPage && !reset && <BookmarkList key={page.sessionStamp} {...page} olderPage={older} />}
  </ForumShell>;
}

function BookmarkList({ locale, actorId, sessionStamp, items, next, olderPage }:
  BookmarkPagePresentation & { olderPage: boolean }) {
  const { t } = useTranslation("common");
  const formatDate = new Intl.DateTimeFormat(locale, {
    dateStyle: "medium", timeStyle: "short", timeZone: "UTC",
  });
  const nextQuery = next && new URLSearchParams({
    beforeSavedAt: next.beforeSavedAt, beforeTopicId: next.beforeTopicId,
  }).toString();

  const nextHref = nextQuery && `${forumBookmarksPath(locale)}?${nextQuery}`;
  return <>
    {items.length === 0 ? (
      <div className="unanswered-empty">
        <EmptyState>{t(olderPage ? "bookmarksEmptyPage" : "bookmarksEmpty")}</EmptyState>
      </div>
    ) : (
      <section className="bookmarks-list-wrap" aria-label={t("bookmarksList")}>
        <ul className="bookmarks-list">
          {items.map(item => <BookmarkListRow key={JSON.stringify([actorId, item.id])}
            actorId={actorId} item={item} locale={locale} formatDate={formatDate} />)}
        </ul>
      </section>
    )}
    {(olderPage || nextQuery) && <nav className="bookmarks-pagination" aria-label={t("bookmarksList")}>
      {olderPage && <Link to={forumBookmarksPath(locale)}>{t("bookmarksNewest")}</Link>}
      {nextHref && <Link to={nextHref}
        state={{ vicoBookmarkPosition: { href: nextHref, actorId, sessionStamp } }}>
        {t("bookmarksOlder")}
      </Link>}
    </nav>}
  </>;
}
