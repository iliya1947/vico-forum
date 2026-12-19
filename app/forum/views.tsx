import { DiscoveryEmptyState } from "./discovery-page";
import { useOwnerSnapshot } from "../super-admin/owner-snapshot";
import type {PendingAppealsPage} from "../../db/complaint-appeal-read";
import {appealReviewUrl} from "../complaints/appeal-review-view";
import type { ComplaintResolvedHistoryPage } from "../../db/complaint-history-read";
import { ComplaintResolvedHistoryList } from "../complaints/history-view";
import type { ForumNotificationSummary } from "../../db/forum-repository";
import type { NotificationOpenActionError } from "../routes/notifications";
import {TopicQuickActions} from "../admin/quick-actions";
import { TopicTitleEditor } from "./topic-title-editor";
import { TopicReadMarker } from "./topic-read-marker";
import { TopicWatchControl, type TopicWatchState } from "./topic-watch-control";
import { TopicBookmarkControl, type TopicBookmarkState } from "./topic-bookmark-control";
import { PersonalFilterControl, type PersonalFilterState } from "./personal-filter-control";
import {MessageQuickActions} from "../admin/message-quick-actions";
import { hiddenInspectionPath } from "../admin/visibility-queue-path";
import { useAdministrativeRouting } from "../administrative-routing/provider";
import type { AttachmentCancellationOutcome } from "./editor-attachments";
import { ForumAttachmentDisplay } from "./attachment-presentation";
import { ComplaintSubmissionForm } from "../complaints/submission-form";
import { ComplaintQueueList } from "../complaints/queue-view";
import { AttentionNextPage } from "./attention-next-page";
import { MAX_ATTENTION_PAGE } from "./attention-page-limit";
import type { ComplaintQueuePage } from "../complaints/queue-contract";
import { ForumInlineAttachmentProvider } from "./markdown";
import { useEffect, useLayoutEffect, useRef, useState, type ComponentPropsWithoutRef, type ReactNode } from "react";
import { Form, Link, useLocation, useMatches, useNavigate, useNavigation, useNavigationType, useRevalidator, useBlocker } from "react-router";
import { useTranslation } from "react-i18next";
import { useHeaderAuthSessionStamp, useHeaderAuthUser } from "../auth/auth-controls";
import { useAdministratorPreferences, recordAttentionIndex } from "../settings/administrator-preferences";
import { TechnicalDetails } from "../settings/technical-details";

import type {
  ForumAttentionQueueCase,
  ForumAttentionQueueCounts,
  ForumHelpSolutionsFilters,
  ForumHelpSolutionsPage,
  ForumPopularPeriod,
  ForumOnlinePresence,
  ForumPopularTopicSummary,

  ForumSearchResult,
  ForumSectionPage,
  ForumTagPage,
  ForumTagSummary,
  ForumTopicPage,
  ForumVisibleThreadPost,
  ForumTopicReadKind,
  ForumTopicReadState,
  ForumUnansweredTopicSummary,
  ForumUnreadTopicSummary,
} from "../../db/forum-repository";
import {
  HELP_SOLUTIONS_CATEGORY_ID,
  HELP_SOLUTIONS_SERVICE_SECTION_ID,
} from "../../db/forum-identifiers";
import type { ContentTranslationPresentation } from "../localization/content-translation-presentation";
import type { ContentGenerationUnitView } from "../localization/content-generation-view";
import type { ContentGenerationActionResponse } from "../localization/content-generation-response";
import type {
  ForumMutationError,
  PostEditConflictData,
  PostEditSuccessData,
  TopicWatchActionResult,
  TopicBookmarkActionResult,
  HelpQuestionActionData,
  HelpSimilarQuestionsActionData,
  SourceLocaleCorrectionMutationError,
} from "./mutations.server";
import { ForumAvatar } from "./avatar";
import { forumAttentionPath, forumProfilePath, forumCategoryPath, forumSearchPath, forumSectionPath, forumTagPath, forumTagsPath, forumTopicPath, forumPostPath } from "./paths";
import { forumSearchQueryTooLong, normalizeForumSearchQuery } from "./search-query";
import type { HomepageCategoryOverview } from "./homepage";
import {
  PostBodyContent,
  PostBodyTranslationControls,
  TopicTitlePresentation,
} from "./content-translation-view";
import {
  ContentGenerationNavigationBoundary,
  ContentGenerationUnitStatus,
} from "./content-generation-controls";
import { Breadcrumbs, EmptyState, ForumShell } from "./ui";
import { MarkdownEditor, type MarkdownEditorHandle } from "./markdown-editor";
import { attributedQuoteMarkdown, escapeSelectedQuoteMarkdown } from "./quote-markdown";

export function HomeView({
  locale,
  categories,
  onlinePresence = { count: 0, members: [] },
}: {
  locale: string;
  categories: readonly HomepageCategoryOverview[];
  onlinePresence?: ForumOnlinePresence | null;
}) {
  const { t } = useTranslation("common");
  const totals = categories.reduce(
    (sum, category) => ({
      sections: sum.sections + category.sectionCount,
      topics: sum.topics + category.topicCount,
      messages: sum.messages + category.messageCount,
    }),
    { sections: 0, topics: 0, messages: 0 },
  );

  return (
    <ForumShell locale={locale} variant="home">
      {categories.length === 0 ? <EmptyState>{t("categoriesEmpty")}</EmptyState> : (
        <>
          <section className="home-forum-categories" aria-label={t("categoriesHeading")}>
            {categories.map((category) => (
              <HomepageCategoryCard
                key={category.id}
                locale={locale}
                category={category}
              />
            ))}
          </section>
        </>
      )}

      <section className="home-information" aria-label={t("forumStatisticsHeading")}>
        <article className="home-information-card home-online-card">
          <h2>{t("whosOnlineHeading")}</h2>
          {onlinePresence ? <>
            <p>{t("onlineActiveCount", { count: onlinePresence.count })}</p>
            {onlinePresence.members.length ? (
              <ul className="home-online-members">
                {onlinePresence.members.map((member) => <li key={member.id}>
                  <Link to={forumProfilePath(locale, member.id)}><bdi dir="auto">{member.name}</bdi></Link>
                </li>)}
              </ul>
            ) : <p>{t("onlineNoMembers")}</p>}
          </> : <p role="status">{t("onlinePresenceUnavailable")}</p>}
          <p className="home-online-scope">{t("onlineMembersOnly")}</p>
        </article>
        <article className="home-information-card home-statistics-card">
          <h2>{t("forumStatisticsHeading")}</h2>
          <dl className="forum-statistics">
            <div>
              <dt>{t("sectionLabel")}</dt>
              <dd>{totals.sections}</dd>
            </div>
            <div>
              <dt>{t("topicsHeading")}</dt>
              <dd>{totals.topics}</dd>
            </div>
            <div>
              <dt>{t("postsColumn")}</dt>
              <dd>{totals.messages}</dd>
            </div>
          </dl>
        </article>
      </section>
    </ForumShell>
  );
}

type PopularPeriodPresentation = Record<
  ForumPopularPeriod,
  readonly (Pick<ForumPopularTopicSummary, "id" | "title" | "sourceLocale" | "authorName" | "authorIdentityKind" | "activityCount">
    & { titleDirection: "ltr" | "rtl" | "auto" })[]
>;

export function PopularView({
  locale,
  periods,
}: {
  locale: string;
  periods: PopularPeriodPresentation;
}) {
  const { t } = useTranslation("common");
  const columns = [
    { key: "24h" as const, label: t("popularPeriod24h") },
    { key: "7d" as const, label: t("popularPeriod7d") },
    { key: "30d" as const, label: t("popularPeriod30d") },
  ];

  return (
    <ForumShell locale={locale} variant="popular">
      <Breadcrumbs locale={locale} items={[{ label: t("popularNav") }]} />
      <header className="popular-heading">
        <p className="eyebrow">{t("popularEyebrow")}</p>
        <h1>{t("popularHeading")}</h1>
        <p>{t("popularIntro")}</p>
      </header>

      <section className="popular-columns" aria-label={t("popularHeading")}>
        {columns.map(({ key, label }) => (
          <article className="popular-period" key={key}>
            <header className="popular-period-heading">
              <h2>{label}</h2>
            </header>
            {periods[key].length === 0 ? (
              <EmptyState>{t("popularEmpty")}</EmptyState>
            ) : (
              <ol className="popular-topic-list">
                {periods[key].map((topic, index) => (
                  <li key={topic.id}>
                    <Link className="popular-topic-card" to={forumTopicPath(locale, topic.id)}>
                      <span className="popular-topic-rank" aria-hidden="true">{index + 1}</span>
                      <span className="popular-topic-copy">
                        <strong lang={topic.sourceLocale === "und" ? undefined : topic.sourceLocale} dir={topic.titleDirection}>{topic.title}</strong>
                        <small>{t("startedBy", { author: topic.authorIdentityKind === "deleted" ? t("deletedUser") : topic.authorName })}</small>
                      </span>
                      <span className="popular-topic-activity">
                        {t("messageCount", { count: topic.activityCount })}
                      </span>
                    </Link>
                  </li>
                ))}
              </ol>
            )}
          </article>
        ))}
      </section>
    </ForumShell>
  );
}

type UnansweredTopicPresentation = Pick<
  ForumUnansweredTopicSummary,
  "id" | "title" | "sourceLocale" | "authorName" | "authorIdentityKind" | "section" | "category"
> & { titleDirection: "ltr" | "rtl" | "auto" };

export function UnansweredView({
  locale,
  pagination,
  routePage = 0,
  topics,
}: {
  locale: string;
  pagination?: ReactNode;
  routePage?: number;
  topics: readonly UnansweredTopicPresentation[];
}) {
  const { t } = useTranslation("common");

  return (
    <ForumShell locale={locale} variant="unanswered">
      <Breadcrumbs locale={locale} items={[{ label: t("unansweredNav") }]} />

      <header className="unanswered-heading">
        <p className="eyebrow">{t("unansweredEyebrow")}</p>
        <h1>{t("unansweredHeading")}</h1>
        <p>{t("unansweredIntro")}</p>
      </header>

      {topics.length === 0 ? (
        <div className="unanswered-empty">
          <DiscoveryEmptyState page={routePage} emptyCollection={t("unansweredEmpty")} />
        </div>
      ) : (
        <section className="unanswered-topics" aria-label={t("unansweredHeading")}>
          <ul className="unanswered-topic-list">
            {topics.map((topic) => (
              <li key={topic.id}>
                <Link className="unanswered-topic-card" to={forumTopicPath(locale, topic.id)}>
                  <span className="unanswered-topic-main">
                    <span className="unanswered-topic-icon" aria-hidden="true">
                      <svg viewBox="0 0 24 24">
                        <path d="M4 5.5h16v11H9l-5 3z" />
                        <path d="M9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.9.4-1 1-1 1.7" />
                        <path d="M12 15.6h.01" />
                      </svg>
                    </span>
                    <span className="unanswered-topic-copy">
                      <strong lang={topic.sourceLocale === "und" ? undefined : topic.sourceLocale} dir={topic.titleDirection}>{topic.title}</strong>
                      <small>{t("startedBy", { author: topic.authorIdentityKind === "deleted" ? t("deletedUser") : topic.authorName })}</small>
                    </span>
                  </span>

                  <span className="unanswered-topic-location">
                    <span>{topic.category.name}</span>
                    {topic.section ? <>
                      <span aria-hidden="true"> / </span>
                      <span>{topic.section.name}</span>
                    </> : null}
                  </span>

                  <span className="unanswered-topic-status">{t("unansweredNoReplies")}</span>

                  <span className="unanswered-topic-enter" aria-hidden="true">
                    <svg viewBox="0 0 24 24">
                      <path d="m9 5 7 7-7 7" />
                    </svg>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    {pagination}
    </ForumShell>
  );
}


type UnreadTopicPresentation = Pick<
  ForumUnreadTopicSummary,
  "id" | "title" | "authorName" | "authorIdentityKind" | "state" | "firstUnreadPostId" | "unreadCount" | "section" | "category"
>;

export function UnreadView({
  locale,
  pagination,
  routePage = 0,
  topics,
}: {
  locale: string;
  pagination?: ReactNode;
  routePage?: number;
  topics: readonly UnreadTopicPresentation[];
}) {
  const { t } = useTranslation("common");
  const unreadTopics = topics.filter((topic) => topic.state === "unread");
  const newTopics = topics.filter((topic) => topic.state === "new");

  const topicList = (items: readonly UnreadTopicPresentation[]) => (
    <ul className="unanswered-topic-list">
      {items.map((topic) => (
        <li key={topic.id}>
          <Link
            className="unanswered-topic-card unread-topic-card"
            to={forumPostPath(locale, topic.id, topic.firstUnreadPostId)}
          >
            <span className="unanswered-topic-main">
              <span className="unanswered-topic-icon" aria-hidden="true">
                <svg viewBox="0 0 24 24">
                  <rect x="3.5" y="5.5" width="17" height="13" rx="1.5" />
                  <path d="m4.5 7 7.5 6 7.5-6" />
                </svg>
              </span>
              <span className="unanswered-topic-copy">
                <strong dir="auto">{topic.title}</strong>
                <small>{t("startedBy", {
                  author: topic.authorIdentityKind === "deleted" ? t("deletedUser") : topic.authorName,
                })}</small>
              </span>
            </span>

            <span className="unanswered-topic-location">
              <span>{topic.category.name}</span>
              {topic.section ? <span>{topic.section.name}</span> : null}
            </span>

            <span className="unanswered-topic-enter unread-topic-enter" aria-hidden="true">
              <strong className="unread-topic-enter-count">{topic.unreadCount}</strong>
              <svg viewBox="0 0 24 24">
                <path d="m9 5 7 7-7 7" />
              </svg>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );

  return (
    <ForumShell locale={locale} variant="unread">
      <Breadcrumbs locale={locale} items={[{ label: t("unreadNav") }]} />

      <header className="unanswered-heading">
        <h1>{t("unreadHeading")}</h1>
        <p>{t("unreadIntro")}</p>
      </header>

      {topics.length === 0 ? (
        <div className="unanswered-empty">
          <DiscoveryEmptyState page={routePage} emptyCollection={t("unreadEmpty")} />
        </div>
      ) : (
        <div className="unread-topic-groups">
          {unreadTopics.length > 0 ? (
            <section className="unanswered-topics unread-topic-group" aria-labelledby="unread-existing-heading">
              <h2 id="unread-existing-heading" className="unread-topic-group-heading">
                {t("unreadExistingHeading")}
              </h2>
              {topicList(unreadTopics)}
            </section>
          ) : null}

          {newTopics.length > 0 ? (
            <section className="unanswered-topics unread-topic-group" aria-labelledby="unread-new-heading">
              <h2 id="unread-new-heading" className="unread-topic-group-heading">
                {t("unreadNewHeading")}
              </h2>
              {topicList(newTopics)}
            </section>
          ) : null}
        </div>
      )}
    {pagination}
    </ForumShell>
  );
}

type NotificationPresentation = Omit<ForumNotificationSummary, "createdAt" | "readAt"> & {
  topicTitleDirection?:"ltr"|"rtl"|"auto";
  createdAt: string;
  readAt: string | null;
};

export function NotificationsView({
  locale,
  notifications,
  page=0,
  hasMore=false,
  openUnavailable=false,
  openError,
  pageError,
}: {
  locale: string;
  notifications: readonly NotificationPresentation[];
  page?:number;
  hasMore?:boolean;
  total?:number;
  openUnavailable?:boolean;
  openError?: NotificationOpenActionError;
  pageError?: NotificationOpenActionError["error"];
}) {
  const { t } = useTranslation("common");
  const navigation = useNavigation();
  const canGoNext = hasMore && page < MAX_ATTENTION_PAGE;
  const formatter = new Intl.DateTimeFormat(locale, {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "UTC",
  });

  return (
    <ForumShell locale={locale} variant="notifications">
      <Breadcrumbs locale={locale} items={[{ label: t("notifications") }]} />

      <header className="notifications-heading">
        <h1>{t("notifications")}</h1>
        <p>{t("notificationIntro")}</p>
        {openUnavailable && !openError && !pageError && navigation.state === "idle" ? <p role="status">
          {t("notificationUnavailable")}
        </p> : null}
        {pageError && navigation.state === "idle" ? <p className="forum-write-alert" role="alert">
          {t(pageError === "unauthenticated" ? "forumWriteError_unauthenticated"
            : pageError === "origin" ? "forumWriteError_origin" : "notificationOpenFailed")}
        </p> : null}
      </header>

      {notifications.length === 0 ? (
        <div className="notifications-empty">
          <EmptyState>{t("notificationEmpty")}</EmptyState>
        </div>
      ) : (
        <section className="notifications-list-wrap" aria-label={t("notifications")}>
          <ul className="notifications-list">
            {notifications.map(notification => <NotificationRow key={notification.id}
              notification={notification} formatter={formatter} openError={openError} />)}
          </ul>
          {(page>0||canGoNext)?<nav className="attention-case-pagination" aria-label={t("attentionCasePagination")}>
            {page>0?<Link to={page===1?"?page=0":`?page=${page-1}`}>{t("attentionCasePrevious")}</Link>:null}
            {canGoNext?<Link to={`?page=${page+1}`}>{t("attentionCaseNext")}</Link>:null}
          </nav>:null}
        </section>
      )}
    </ForumShell>
  );
}

function ForumSearchForm({locale,initialQuery,queryTruncated}:{locale:string;initialQuery:string;queryTruncated:boolean}) {
  const { t } = useTranslation("common");
  const [query, setQuery] = useState(initialQuery);
  const [showTruncation, setShowTruncation] = useState(queryTruncated);
  const tooLong = forumSearchQueryTooLong(normalizeForumSearchQuery(query));
  return <Form className="forum-search-form" method="get" action={forumSearchPath(locale)} role="search"
    onSubmit={event=>{if(tooLong)event.preventDefault();}}>
    <label htmlFor="forum-search-query">{t("searchInputLabel")}</label>
    <div className="forum-search-row">
      <input id="forum-search-query" name="q" type="search" value={query}
        onChange={event=>{setQuery(event.currentTarget.value);setShowTruncation(false);}} aria-invalid={tooLong||undefined}
        aria-describedby={tooLong?"forum-search-query-limit":undefined} autoComplete="off" dir="auto"
        placeholder={t("searchInputPlaceholder")}/>
      <button type="submit">{t("searchSubmit")}</button>
    </div>
    {tooLong?<p id="forum-search-query-limit" role="alert">
      {t("searchTooLong")}{showTruncation ? <>{" "}{t("searchQueryTruncated")}</> : null}
    </p>:null}
  </Form>;
}

function NotificationRow({ notification, formatter, openError }: {
  notification: NotificationPresentation;
  formatter: Intl.DateTimeFormat;
  openError?: NotificationOpenActionError;
}) {
  const { t } = useTranslation("common");
  const navigation = useNavigation();
  const pending = navigation.state !== "idle"
    && navigation.formData?.get("notificationId") === notification.id;
  const failed = navigation.state === "idle"
    && openError?.notificationId === notification.id;
  const unread = notification.readAt === null;
  const unavailable = notification.unavailable === true;
  const deletedActor = !unavailable && notification.actorIdentityKind === "deleted";
  const actorLabel = unavailable ? "" : deletedActor ? t("deletedUser") : notification.actorName ?? "";
  const openLabel = unavailable ? t("notificationUnavailable")
    : notification.kind === "complaint-decision" ? t("notificationOpenDecision")
    : notification.kind === "complaint-appeal-result" ? t("notificationOpenAppealResult")
    : [t(notification.kind === "mention" ? "notificationOpenMention" : "notificationOpen"),
      notification.topicTitle].filter(Boolean).join(": ");
  return (
    <li>
      <Form method="post" className="notification-form" aria-busy={pending} onSubmit={event => {
        // One navigation channel makes a later selection supersede the earlier
        // action/redirect, instead of racing independent row fetchers.
        if (pending) event.preventDefault();
      }}>
        <input type="hidden" name="intent" value="open" />
        <input type="hidden" name="notificationId" value={notification.id} />
        <button
          className={[ "notification-card", unread?"is-unread":null, (notification.kind==="complaint-decision"||notification.kind==="complaint-appeal-result")?"is-system":null ].filter(Boolean).join(" ")}
          type="submit" disabled={pending}
          aria-label={openLabel}
        >
          {!unavailable && notification.kind!=="complaint-decision"&&notification.kind!=="complaint-appeal-result"?<span className="notification-avatar" aria-hidden="true">
            {deletedActor ? "" : actorLabel.trim().slice(0, 1).toUpperCase()}
          </span>:null}
          <span className="notification-copy">
            <span className="notification-summary">
              {unavailable ? <strong>{t("notificationUnavailable")}</strong> :
                notification.kind==="complaint-decision"||notification.kind==="complaint-appeal-result"?
                <strong>{t(notification.kind==="complaint-decision"?"notificationDecisionResult":"complaintAppealNotification")}</strong>:
                <><span>{t(notification.kind==="mention"?"notificationMentionBy":"notificationReplyBy",{actor:actorLabel})}</span>
                <strong lang={notification.topicSourceLocale??undefined} dir={notification.topicTitleDirection??"auto"}>{notification.topicTitle}</strong></>}
            </span>
            <time dateTime={notification.createdAt}>
              {formatter.format(new Date(notification.createdAt))}
            </time>
          </span>
          <span className={unread ? "notification-state is-unread" : "notification-state"}>
            {t(unread ? "notificationUnread" : "notificationRead")}
          </span>
          <span className="notification-enter" aria-hidden="true">
            <svg viewBox="0 0 24 24"><path d="m9 5 7 7-7 7" /></svg>
          </span>
        </button>
      </Form>
      {pending ? <p role="status">{t("notificationOpening")}</p>
        : failed ? <p className="forum-write-alert" role="alert">{t("notificationOpenFailed")}</p> : null}
    </li>
  );
}

export function SearchView({
  locale,
  query,
  results,
  queryTooLong = false,
  queryTruncated = false,
}: {
  locale: string;
  query: string;
  results: readonly (ForumSearchResult & { titleDirection: "ltr" | "rtl" | "auto" })[];
  queryTooLong?: boolean;
  queryTruncated?: boolean;
}) {
  const { t } = useTranslation("common");
  const location = useLocation();

  return (
    <ForumShell locale={locale} variant="search">
      <Breadcrumbs locale={locale} items={[{ label: t("searchHeading") }]} />
      <header className="search-heading">
        <p className="eyebrow">{t("searchEyebrow")}</p>
        <h1>{t("searchHeading")}</h1>
        <p>{t("searchIntro")}</p>
      </header>

      <ForumSearchForm key={location.key} locale={locale} initialQuery={query} queryTruncated={queryTruncated}/>

      {queryTooLong ? null : !query ? (
        <div className="search-empty"><EmptyState>{t("searchPrompt")}</EmptyState></div>
      ) : results.length === 0 ? (
        <div className="search-empty"><EmptyState>{t("searchNoResults", { query })}</EmptyState></div>
      ) : (
        <section className="search-results" aria-label={t("searchResultsHeading", { query })}>
          <header className="search-results-heading">
            <h2>{t("searchResultsHeading", { query })}</h2>
            <span>{t("searchResultCount", { count: results.length })}</span>
          </header>
          <ul className="section-topic-list">
            {results.map((topic) => (
              <li key={topic.id}>
                <Link className="section-topic-card search-result-card" to={forumTopicPath(locale, topic.id)}>
                  <span className="section-topic-main">
                    <span className="section-topic-icon search-result-icon" aria-hidden="true">
                      <svg viewBox="0 0 24 24">
                        <circle cx="10.5" cy="10.5" r="5.5" />
                        <path d="m15 15 4.5 4.5" />
                      </svg>
                    </span>
                    <span className="section-topic-copy">
                      <strong lang={topic.sourceLocale === "und" ? undefined : topic.sourceLocale} dir={topic.titleDirection}>{topic.title}</strong>
                      <small>{t("startedBy", { author: topic.authorIdentityKind === "deleted" ? t("deletedUser") : topic.authorName })}</small>
                      {topic.tags.length > 0 ? (
                        <span className="topic-tag-list" aria-label={t("topicTagsLabel")}>
                          {topic.tags.map((tag) => <span className="topic-tag" key={tag.key}>#{tag.name}</span>)}
                        </span>
                      ) : null}
                    </span>
                  </span>
                  <span className="tag-topic-location">
                    <span>{topic.category.name}</span>
                    {topic.section ? <>
                      <span aria-hidden="true"> / </span>
                      <span>{topic.section.name}</span>
                    </> : null}
                  </span>
                  <span className="section-topic-count" aria-label={t("messageCount", { count: topic.postCount })}>
                    <strong aria-hidden="true">{topic.postCount}</strong>
                    <small aria-hidden="true">{t("postsColumn")}</small>
                  </span>
                  <span className="section-topic-enter" aria-hidden="true">
                    <svg viewBox="0 0 24 24"><path d="m9 5 7 7-7 7" /></svg>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </ForumShell>
  );
}

export function TagsView({
  locale,
  pagination,
  routePage = 0,
  tags,
}: {
  locale: string;
  pagination?: ReactNode;
  routePage?: number;
  tags: readonly ForumTagSummary[];
}) {
  const { t } = useTranslation("common");
  return (
    <ForumShell locale={locale} variant="tags">
      <Breadcrumbs locale={locale} items={[{ label: t("tagsNav") }]} />
      <header className="tags-heading">
        <p className="eyebrow">{t("tagsEyebrow")}</p>
        <h1>{t("tagsHeading")}</h1>
        <p>{t("tagsIntro")}</p>
      </header>
      {tags.length === 0 ? (
        <div className="tags-empty"><DiscoveryEmptyState page={routePage} emptyCollection={t("tagsEmpty")} /></div>
      ) : (
        <section className="tags-grid" aria-label={t("tagsHeading")}>
          {tags.map((tag) => (
            <Link className="tag-card" key={tag.key} to={forumTagPath(locale, tag.key)}>
              <strong>#{tag.name}</strong>
              <span>{t("tagTopicCount", { count: tag.topicCount })}</span>
            </Link>
          ))}
        </section>
      )}
    {pagination}
    </ForumShell>
  );
}

export function TagView({
  locale,
  pagination,
  routePage = 0,
  page,
}: {
  locale: string;
  pagination?: ReactNode;
  routePage?: number;
  page: Omit<ForumTagPage, "topics"> & {
    topics: readonly (ForumTagPage["topics"][number] & { titleDirection: "ltr" | "rtl" | "auto" })[];
  };
}) {
  const { t } = useTranslation("common");
  return (
    <ForumShell locale={locale} variant="tags">
      <Breadcrumbs locale={locale} items={[
        { label: t("tagsNav"), to: forumTagsPath(locale) },
        { label: page.tag.name },
      ]} />
      <header className="tags-heading">
        <p className="eyebrow">{t("tagsEyebrow")}</p>
        <h1>#{page.tag.name}</h1>
        <p>{t("tagTopicsIntro")}</p>
      </header>
      {page.topics.length === 0 ? (
        <div className="tags-empty"><DiscoveryEmptyState page={routePage} emptyCollection={t("tagTopicsEmpty")} /></div>
      ) : (
        <section className="section-topics tag-topics" aria-label={t("tagTopicsHeading", { tag: page.tag.name })}>
          <ul className="section-topic-list">
            {page.topics.map((topic) => (
              <li key={topic.id}>
                <Link className="section-topic-card" to={forumTopicPath(locale, topic.id)}>
                  <span className="section-topic-main">
                    <span className="section-topic-icon" aria-hidden="true">
                      <svg viewBox="0 0 24 24">
                        <path d="M4.5 5.5h8.2l6.8 6.8-7.2 7.2-6.8-6.8z" />
                        <circle cx="9" cy="9" r="1.2" />
                      </svg>
                    </span>
                    <span className="section-topic-copy">
                      <strong lang={topic.sourceLocale === "und" ? undefined : topic.sourceLocale} dir={topic.titleDirection}>{topic.title}</strong>
                      <small>{t("startedBy", { author: topic.authorIdentityKind === "deleted" ? t("deletedUser") : topic.authorName })}</small>
                      <span className="topic-tag-list" aria-label={t("topicTagsLabel")}>
                        {topic.tags.map((tag) => <span className="topic-tag" key={tag.key}>#{tag.name}</span>)}
                      </span>
                    </span>
                  </span>
                  <span className="tag-topic-location">
                    <span>{topic.category.name}</span>
                    {topic.section ? <>
                      <span aria-hidden="true"> / </span>
                      <span>{topic.section.name}</span>
                    </> : null}
                  </span>
                  <span className="section-topic-count" aria-label={t("messageCount", { count: topic.postCount })}>
                    <strong aria-hidden="true">{topic.postCount}</strong>
                    <small aria-hidden="true">{t("postsColumn")}</small>
                  </span>
                  <span className="section-topic-enter" aria-hidden="true">
                    <svg viewBox="0 0 24 24"><path d="m9 5 7 7-7 7" /></svg>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    {pagination}
    </ForumShell>
  );
}

function HomepageCategoryCard({
  locale,
  category,
}: {
  locale: string;
  category: HomepageCategoryOverview;
}) {
  const { t } = useTranslation("common");
  const categoryLabel = category.id === HELP_SOLUTIONS_CATEGORY_ID ? t("helpSolutionsHeading") : category.name;
  const [expanded, setExpanded] = useState(false);
  const detailsId = `home-category-${category.id.replace(/[^a-zA-Z0-9_-]/g, "-")}-sections`;
  const hasMoreSections = category.sections.length > 3;
  const remainingSectionCount = Math.max(0, category.sections.length - 3);
  const visibleSections = expanded ? category.sections : category.sections.slice(0, 3);

  return (
    <article className="home-category-card">
      <header className="home-category-header">
        <div className="home-category-identity">
          <HomepageCategoryIcon icon={category.icon} name={categoryLabel} />
          <div className="home-category-copy">
            <h2>
              <Link to={forumCategoryPath(locale, category.id)}>{categoryLabel}</Link>
            </h2>
            <p>{category.description ?? t("homepageSectionFallbackDescription")}</p>
          </div>
        </div>

        <div className="home-category-summary" role="group" aria-label={categoryLabel}>
          <span>{t("sectionCount", { count: category.sectionCount })}</span>
          <span aria-hidden="true">·</span>
          <span>{t("topicCount", { count: category.topicCount })}</span>
          <span aria-hidden="true">·</span>
          <span>{t("messageCount", { count: category.messageCount })}</span>
        </div>
      </header>

      {category.sections.length > 0 ? (
        <div id={detailsId} className="home-category-details">
          <div className="home-category-sections">
            <ul className="home-category-section-list">
              {visibleSections.map((section) => (
                <li key={section.id}>
                  <Link className="home-category-section-row" to={forumSectionPath(locale, section.id)}>
                    <span className="home-category-section-icon" aria-hidden="true">
                      <svg viewBox="0 0 24 24">
                        <path d="M4 6.5h6l2 2h8v9H4z" />
                        <path d="M7 12h10M7 15h7" />
                      </svg>
                    </span>

                    <span className="home-category-section-copy">
                      <strong>{section.name}</strong>
                      <span className="home-category-section-description">
                        {t("homepageSectionFallbackDescription")}
                      </span>
                    </span>

                    <span
                      className="home-category-section-stats"
                      role="group"
                      aria-label={`${t("topicCount", { count: section.topicCount })} · ${t("messageCount", { count: section.messageCount })}`}
                    >
                      <span aria-hidden="true">
                        <strong>{section.topicCount}</strong>
                        <small>{t("topicsHeading")}</small>
                      </span>
                      <span aria-hidden="true">
                        <strong>{section.messageCount}</strong>
                        <small>{t("postsColumn")}</small>
                      </span>
                    </span>

                    <span className="home-category-section-enter" aria-hidden="true">
                      <svg viewBox="0 0 24 24">
                        <path d="m9 5 7 7-7 7" />
                      </svg>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>
      ) : null}

      {hasMoreSections ? (
        <button
          className="home-category-toggle"
          type="button"
          aria-expanded={expanded}
          aria-controls={detailsId}
          aria-label={
            expanded
              ? t("homepageFewerSections")
              : t("homepageMoreSections", { count: remainingSectionCount })
          }
          onClick={() => setExpanded((value) => !value)}
        >
          <span className="home-category-toggle-core" aria-hidden="true">
            <svg viewBox="0 0 20 20">
              <path d={expanded ? "m5 12 5-5 5 5" : "m5 8 5 5 5-5"} />
            </svg>
          </span>
        </button>
      ) : null}
    </article>
  );
}

function HomepageCategoryIcon({ icon, name }: { icon?: string; name: string }) {
  const path = (() => {
    switch (icon) {
      case "help":
        return <><path d="M4 5.5h16v10H9l-5 4z" /><path d="M8 9.5h8M8 12.5h5" /></>;
      case "ai":
        return <><path d="M7 5.5h10l2 4v7H5v-7z" /><path d="M8.5 10.5h.01M15.5 10.5h.01M9 14h6" /><path d="M12 3v2.5" /></>;
      case "code":
        return <><path d="m8 7-4 5 4 5M16 7l4 5-4 5M14 4l-4 16" /></>;
      case "deploy":
        return <><path d="M12 3v12M7.5 7.5 12 3l4.5 4.5" /><path d="M5 14v5h14v-5" /></>;
      case "projects":
        return <><path d="M4 7h7l2 2h7v10H4z" /><path d="M7 4h6l2 3" /></>;
      case "community":
        return <><circle cx="9" cy="9" r="3" /><circle cx="17" cy="10" r="2.5" /><path d="M3.5 19c.6-3.2 2.5-5 5.5-5s5 1.8 5.5 5M14 15c2.9-.3 4.8 1 5.5 4" /></>;
      default:
        return null;
    }
  })();

  return (
    <div className="home-category-icon" aria-hidden="true">
      {path ? <svg viewBox="0 0 24 24">{path}</svg> : name.trim().slice(0, 1).toUpperCase()}
    </div>
  );
}

type CategoryTopicPresentation = {
  id: string;
  title: string;
  sourceLocale?: string;
  titleDirection?: "ltr" | "rtl" | "auto";
  authorName: string;
  authorIdentityKind?: "deleted";
  activityAt: string;
};

type CategorySectionPresentation = {
  id: string;
  name: string;
  topicCount: number;
  postCount: number;
  pinnedTopics: readonly CategoryTopicPresentation[];
  latestTopics: readonly CategoryTopicPresentation[];
};

type CategoryPagePresentation = {
  totals?: {sections:number;topics:number;messages:number};
  id: string;
  name: string;
  sections: readonly CategorySectionPresentation[];
};

const CATEGORY_SECTION_COMPACT_PINNED_LIMIT = 3;
const CATEGORY_SECTION_COMPACT_LATEST_LIMIT = 2;
const CATEGORY_SECTION_MOBILE_QUERY = "(max-width: 29.99rem)";

function useCategorySectionMobileLayout(): boolean {
  const [mobile, setMobile] = useState(false);

  useEffect(() => {
    const media = window.matchMedia?.(CATEGORY_SECTION_MOBILE_QUERY);
    if (!media) return undefined;

    const sync = () => setMobile(media.matches);
    sync();
    media.addEventListener("change", sync);
    return () => media.removeEventListener("change", sync);
  }, []);

  return mobile;
}

function CategorySectionCard({
  locale,
  section,
  referenceTime,
}: {
  locale: string;
  section: CategorySectionPresentation;
  referenceTime: string;
}) {
  const { t } = useTranslation("common");
  const mobileLayout = useCategorySectionMobileLayout();
  const [expanded, setExpanded] = useState(false);
  const [mobileDetailsOpen, setMobileDetailsOpen] = useState(false);
  const pinned = expanded && !mobileLayout
    ? section.pinnedTopics
    : section.pinnedTopics.slice(0, CATEGORY_SECTION_COMPACT_PINNED_LIMIT);
  const latest = expanded && !mobileLayout
    ? section.latestTopics
    : section.latestTopics.slice(0, CATEGORY_SECTION_COMPACT_LATEST_LIMIT);
  const hasMore = section.pinnedTopics.length > CATEGORY_SECTION_COMPACT_PINNED_LIMIT
    || section.latestTopics.length > CATEGORY_SECTION_COMPACT_LATEST_LIMIT;
  const controlExpanded = mobileLayout ? mobileDetailsOpen : expanded;
  const detailsId = `category-section-${section.id.replace(/[^a-zA-Z0-9_-]/g, "-")}`;

  const toggleDetails = () => {
    if (mobileLayout) {
      setMobileDetailsOpen((value) => !value);
      return;
    }
    setExpanded((value) => !value);
  };

  return (
    <article
      className="home-section-card"
      data-mobile-details={mobileDetailsOpen ? "open" : "closed"}
    >
      <div className="home-section-identity">
        <div className="home-section-icon" aria-hidden="true">
          <svg viewBox="0 0 24 24">
            <path d="M4 6.5h6l2 2h8v9H4z" />
            <path d="M7 12h10M7 15h7" />
          </svg>
        </div>
        <div>
          <h2>
            <Link to={forumSectionPath(locale, section.id)}>{section.name}</Link>
          </h2>
          <p>{t("homepageSectionFallbackDescription")}</p>
        </div>
      </div>

      <div className="home-section-column home-section-pinned" id={`${detailsId}-pinned`}>
        <h3>{t("pinnedHeading")}</h3>
        <CategorySectionTopicList
          locale={locale}
          topics={pinned}
          emptyLabel={t("homepagePinnedEmpty")}
          referenceTime={referenceTime}
          showActivity={false}
          pinned
        />
      </div>

      <div className="home-section-column home-section-latest" id={`${detailsId}-latest`}>
        <h3>{t("latestTopicsHeading")}</h3>
        <CategorySectionTopicList
          locale={locale}
          topics={latest}
          emptyLabel={t("homepageLatestEmpty")}
          referenceTime={referenceTime}
          showActivity
        />
      </div>

      <div
        className="home-section-stats"
        id={`${detailsId}-stats`}
        role="group"
        aria-label={`${t("topicCount", { count: section.topicCount })} · ${t("messageCount", { count: section.postCount })}`}
      >
        <span>
          <strong>{section.topicCount}</strong>
          {t("topicsHeading")}
        </span>
        <span>
          <strong>{section.postCount}</strong>
          {t("postsColumn")}
        </span>
      </div>

      <Link
        className="home-section-enter"
        to={forumSectionPath(locale, section.id)}
        aria-label={t("enterForumSection", { section: section.name })}
      >
        <svg aria-hidden="true" viewBox="0 0 24 24">
          <path d="m9 5 7 7-7 7" />
        </svg>
      </Link>

      <button
        className="home-section-expand"
        type="button"
        disabled={!mobileLayout && !hasMore}
        aria-expanded={controlExpanded}
        aria-controls={`${detailsId}-pinned ${detailsId}-latest ${detailsId}-stats`}
        aria-label={t(mobileLayout
          ? (controlExpanded ? "categorySectionHideDetails" : "categorySectionShowDetails")
          : (controlExpanded ? "homepageCollapse" : "homepageExpand"))}
        onClick={toggleDetails}
      >
        <svg aria-hidden="true" viewBox="0 0 20 20">
          <path d={controlExpanded ? "m5 12 5-5 5 5" : "m5 8 5 5 5-5"} />
        </svg>
      </button>
    </article>
  );
}

function CategorySectionTopicList({
  locale,
  topics,
  emptyLabel,
  emptyHref,
  referenceTime,
  showActivity,
  pinned = false,
}: {
  locale: string;
  topics: readonly CategoryTopicPresentation[];
  emptyLabel: string;
  emptyHref?: string;
  referenceTime: string;
  showActivity: boolean;
  pinned?: boolean;
}) {
  const { t } = useTranslation("common");
  if (topics.length === 0) {
    return (
      <p className="home-topic-empty">
        {emptyHref ? <Link to={emptyHref}>{emptyLabel}</Link> : emptyLabel}
      </p>
    );
  }

  return (
    <ul className="home-topic-list">
      {topics.map((topic) => (
        <li key={topic.id} className={showActivity ? "home-latest-topic" : undefined}>
          {showActivity ? (
            <span className="home-topic-avatar" aria-hidden="true">
              {(topic.authorIdentityKind === "deleted" ? t("deletedUser") : topic.authorName).trim().slice(0, 1).toUpperCase()}
            </span>
          ) : null}
          <span className="home-topic-copy">
            <span className="home-topic-title">
              {pinned ? <span className="home-pinned-marker" aria-hidden="true" /> : null}
              <Link to={forumTopicPath(locale, topic.id)} lang={topic.sourceLocale === "und" ? undefined : topic.sourceLocale}
                dir={topic.titleDirection ?? "auto"}>{topic.title}</Link>
            </span>
            {showActivity ? (
              <span className="home-topic-meta">
                <span>{topic.authorIdentityKind === "deleted" ? t("deletedUser") : topic.authorName}</span>
                <span aria-hidden="true">·</span>
                <time dateTime={topic.activityAt}>
                  {formatCategorySectionActivity(topic.activityAt, referenceTime, locale)}
                </time>
              </span>
            ) : null}
          </span>
        </li>
      ))}
    </ul>
  );
}

function formatCategorySectionActivity(activityAt: string, referenceTime: string, locale: string): string {
  const activity = Date.parse(activityAt);
  const reference = Date.parse(referenceTime);
  if (!Number.isFinite(activity) || !Number.isFinite(reference)) return "";

  const difference = activity - reference;
  const absolute = Math.abs(difference);
  const minute = 60_000;
  const hour = 60 * minute;
  const day = 24 * hour;
  const week = 7 * day;

  let unit: Intl.RelativeTimeFormatUnit;
  let divisor: number;
  if (absolute < hour) {
    unit = "minute";
    divisor = minute;
  } else if (absolute < day) {
    unit = "hour";
    divisor = hour;
  } else if (absolute < week) {
    unit = "day";
    divisor = day;
  } else {
    unit = "week";
    divisor = week;
  }

  try {
    return new Intl.RelativeTimeFormat(locale, { numeric: "auto" }).format(
      Math.round(difference / divisor),
      unit,
    );
  } catch {
    return new Intl.RelativeTimeFormat("en", { numeric: "auto" }).format(
      Math.round(difference / divisor),
      unit,
    );
  }
}

function useAttachmentCancellationNotice(scope: string, composerOpen: boolean, editedPost: string | null = null) {
  const latest = useRef<Promise<AttachmentCancellationOutcome> | null>(null);
  const previous = useRef({ scope, composerOpen, editedPost });
  const [unconfirmed, setUnconfirmed] = useState(false);
  useLayoutEffect(() => {
    const old = previous.current;
    previous.current = { scope, composerOpen, editedPost };
    // Closing a composer must leave its pending acknowledgement observable.
    // Starting a new one (or changing owners/targets) supersedes that feedback.
    if (scope !== old.scope || (composerOpen && !old.composerOpen) || (editedPost && editedPost !== old.editedPost)) {
      latest.current = null;
      setUnconfirmed(false);
    }
  }, [scope, composerOpen, editedPost]);
  function track(result: Promise<AttachmentCancellationOutcome>) {
    latest.current = result;
    setUnconfirmed(false);
    void result.then(outcome => {
      if (latest.current === result) setUnconfirmed(outcome === "unconfirmed");
    });
  }
  function supersede() {
    if (latest.current !== null) {
      latest.current = null;
      setUnconfirmed(false);
    }
  }
  return { unconfirmed, track, supersede };
}

type HelpSolutionsQuestionPresentation = Omit<
  ForumHelpSolutionsPage["questions"][number],
  "createdAt" | "activityAt"
> & {
  createdAt: string;
  activityAt: string;
};

type HelpSolutionsPagePresentation = Omit<ForumHelpSolutionsPage, "questions"> & {
  questions: readonly HelpSolutionsQuestionPresentation[];
};

export function HelpSolutionsView({
  locale,
  mode,
  filters = {},
  page,
  referenceTime,
  isAuthenticated = false,
  canAskQuestion = false,
  canUploadAttachments = true,
  canViewSolutionModeration = false,
  canViewDuplicateDispute = false,
  actionData,
}: {
  locale: string;
  mode: "all" | "open" | "help" | "for-me" | "active" | "solutions" | "mine";
  filters?: ForumHelpSolutionsFilters;
  page: HelpSolutionsPagePresentation;
  referenceTime: string;
  isAuthenticated?: boolean;
  canAskQuestion?: boolean;
  canUploadAttachments?: boolean;
  canViewSolutionModeration?: boolean;
  canViewDuplicateDispute?: boolean;
  actionData?: HelpQuestionActionData;
}) {
  const { t } = useTranslation("common");
  const navigation = useNavigation();
  const [cancelledAction, setCancelledAction] = useState<HelpQuestionActionData>();
  const currentAction = actionData === cancelledAction ? undefined : actionData;
  const similarAction: HelpSimilarQuestionsActionData | undefined =
    currentAction && "operation" in currentAction && currentAction.operation === "helpSimilarQuestions"
      ? currentAction
      : undefined;
  const mutationError = currentAction && "error" in currentAction ? currentAction.error : undefined;
  const invalidTags = currentAction && "error" in currentAction && currentAction.invalidField === "tags";
  const [questionComposerOpen, setQuestionComposerOpen] = useState(Boolean(similarAction));
  const [questionReady, setQuestionReady] = useState(false);
  const questionScope = JSON.stringify([locale, useHeaderAuthUser()?.id ?? null]);
  const [retainedQuestionScope, setRetainedQuestionScope] = useState<string | null>(
    canAskQuestion && questionComposerOpen ? questionScope : null,
  );
  // Only a previously opened composer survives a permission change; a fresh one stays gated.
  useEffect(() => {
    setRetainedQuestionScope(current => canAskQuestion && questionComposerOpen
      ? questionScope : questionComposerOpen && current === questionScope ? current : null);
  }, [canAskQuestion, questionComposerOpen, questionScope]);
  const questionEditorMounted = questionComposerOpen
    && (canAskQuestion || retainedQuestionScope === questionScope);

  const questionCancelNotice = useAttachmentCancellationNotice(questionScope, questionEditorMounted);

  const submittingHelpQuestion = navigation.state !== "idle";
  const submittingIntent = navigation.formData?.get("intent");
  const isSimilarChecking =
    submittingHelpQuestion
    && submittingIntent === "checkSimilarHelpQuestions";
  const isQuestionSubmitting =
    submittingHelpQuestion
    && submittingIntent === "createHelpQuestion";
  const isQuestionFormBusy = isQuestionSubmitting || isSimilarChecking;
  const categoryPath = forumCategoryPath(locale, HELP_SOLUTIONS_CATEGORY_ID);
  const helpPathForMode = (
    nextMode: "all" | "open" | "help" | "for-me" | "active" | "solutions" | "mine",
    keepFilters = true,
  ) => {
    const params = new URLSearchParams();
    if (nextMode !== "all") params.set("mode", nextMode);
    if (keepFilters) {
      if (filters.solution) params.set("solution", filters.solution);
      if (filters.answers) params.set("answers", filters.answers);
      if (filters.quality) params.set("quality", filters.quality);
      if (filters.relation) params.set("relation", filters.relation);
    }
    const query = params.toString();
    return query ? `${categoryPath}?${query}` : categoryPath;
  };
  const allPath = helpPathForMode("all");
  const openPath = helpPathForMode("open");
  const helpPath = helpPathForMode("help");
  const forMePath = helpPathForMode("for-me");
  const activePath = helpPathForMode("active");
  const solutionsPath = helpPathForMode("solutions");
  const minePath = helpPathForMode("mine");
  const resetFiltersPath = helpPathForMode(mode, false);
  const filterDraftScope = helpPathForMode(mode);
  const draftFromApplied = () => ({
    scope: filterDraftScope,
    values: {
      solution: filters.solution ?? "",
      answers: filters.answers ?? "",
      quality: filters.quality ?? "",
      relation: filters.relation ?? "",
    },
  });
  const [storedFilterDraft, setFilterDraft] = useState(draftFromApplied);
  // Sync a committed navigation without replacing the focused select elements.
  const routeFilterDraft = storedFilterDraft.scope === filterDraftScope ? storedFilterDraft : draftFromApplied();
  // Do not restore a previously selected moderation option if it ceases to be available.
  const filterDraft = !canViewSolutionModeration && routeFilterDraft.values.solution === "needs-review"
    ? { ...routeFilterDraft, values: { ...routeFilterDraft.values, solution: "" } }
    : routeFilterDraft;
  if (filterDraft !== storedFilterDraft) setFilterDraft(filterDraft);
  const setFilterDraftValue = (name: keyof typeof filterDraft.values, value: string) => {
    setFilterDraft(current => ({ ...current, values: { ...current.values, [name]: value } }));
  };
  const hasHelpFilters = Boolean(filters.solution || filters.answers || filters.quality || filters.relation);
  const allMode = mode === "all";
  const openMode = mode === "open";
  const helpMode = mode === "help";
  const forMeMode = mode === "for-me";
  const activeMode = mode === "active";
  const solutionsMode = mode === "solutions";
  const mineMode = mode === "mine";
  const listHeading = t(
    openMode
      ? "helpSolutionsNeedsHelpHeading"
      : helpMode
        ? "helpSolutionsWantToHelpHeading"
        : forMeMode
          ? "helpSolutionsForMeHeading"
          : activeMode
            ? "helpSolutionsActiveHeading"
          : solutionsMode
            ? "helpSolutionsSolutionsHeading"
            : mineMode
              ? "helpSolutionsMineHeading"
              : "helpSolutionsAllHeading",
  );
  const emptyCopy = t(
    openMode
      ? "helpSolutionsNeedsHelpEmpty"
      : helpMode
        ? "helpSolutionsWantToHelpEmpty"
        : forMeMode
          ? "helpSolutionsForMeEmpty"
          : activeMode
            ? "helpSolutionsActiveEmpty"
          : solutionsMode
            ? "helpSolutionsSolutionsEmpty"
            : mineMode
              ? "helpSolutionsMineEmpty"
              : "helpSolutionsEmpty",
  );

  return (
    <ForumShell locale={locale} variant="category">
      {questionCancelNotice.unconfirmed && <p className="forum-write-alert" role="status">{t("editorAttachmentCancellationUnconfirmed")}</p>}
      <div className="help-solutions-page">
        <Breadcrumbs locale={locale} items={[{ label: t("helpSolutionsHeading") }]} />

        <header className="help-solutions-heading">
          <div>
            <p className="eyebrow">{t("categoryLabel")}</p>
            <h1>{t("helpSolutionsHeading")}</h1>
            <p>{t("helpSolutionsIntro")}</p>
          </div>
          {canAskQuestion ? (
            <button
              type="button"
              className="help-solutions-ask-toggle"
              aria-expanded={questionComposerOpen}
              aria-controls="help-question-create-form"
              onClick={() => setQuestionComposerOpen((open) => !open)}
            >
              {t("helpSolutionsAskHeading")}
            </button>
          ) : null}
        </header>

        <nav className="help-solutions-modes" aria-label={t("helpSolutionsHeading")}>
          <Link
            className={"help-solutions-mode" + (allMode ? " is-active" : "")}
            to={allPath}
            aria-current={allMode ? "page" : undefined}
          >
            {t("helpSolutionsAllMode")}
          </Link>
          <Link
            className={"help-solutions-mode" + (openMode ? " is-active" : "")}
            to={openPath}
            aria-current={openMode ? "page" : undefined}
          >
            {t("helpSolutionsNeedsHelpMode")}
          </Link>
          {isAuthenticated ? (
            <Link
              className={"help-solutions-mode" + (helpMode ? " is-active" : "")}
              to={helpPath}
              aria-current={helpMode ? "page" : undefined}
            >
              {t("helpSolutionsWantToHelpMode")}
            </Link>
          ) : null}
          <Link
            className={"help-solutions-mode" + (activeMode ? " is-active" : "")}
            to={activePath}
            aria-current={activeMode ? "page" : undefined}
          >
            {t("helpSolutionsActiveMode")}
          </Link>

          <Link
            className={"help-solutions-mode" + (solutionsMode ? " is-active" : "")}
            to={solutionsPath}
            aria-current={solutionsMode ? "page" : undefined}
          >
            {t("helpSolutionsSolutionsMode")}
          </Link>
          {isAuthenticated ? (
            <Link
              className={"help-solutions-mode" + (forMeMode ? " is-active" : "")}
              to={forMePath}
              aria-current={forMeMode ? "page" : undefined}
            >
              {t("helpSolutionsForMeMode")}
            </Link>
          ) : null}
          {isAuthenticated ? (
            <Link
              className={"help-solutions-mode" + (mineMode ? " is-active" : "")}
              to={minePath}
              aria-current={mineMode ? "page" : undefined}
            >
              {t("helpSolutionsMineMode")}
            </Link>
          ) : null}
        </nav>

        <Form method="get" className="help-solutions-filters" aria-label={t("helpSolutionsFiltersHeading")}>
          {mode !== "all" ? <input type="hidden" name="mode" value={mode} /> : null}
          <label>
            <span>{t("helpSolutionsFilterSolution")}</span>
            <select name="solution" value={filterDraft.values.solution}
              onChange={event => setFilterDraftValue("solution", event.currentTarget.value)}>
              <option value="">{t("helpSolutionsFilterAny")}</option>
              <option value="open">{t("helpSolutionsFilterUnresolved")}</option>
              <option value="solved">{t("helpSolutionsFilterSolved")}</option>
              {canViewSolutionModeration ? (
                <option value="needs-review">{t("helpSolutionsFilterNeedsReview")}</option>
              ) : null}
              <option value="outdated">{t("helpSolutionsFilterOutdated")}</option>
            </select>
          </label>
          <label>
            <span>{t("helpSolutionsFilterAnswers")}</span>
            <select name="answers" value={filterDraft.values.answers}
              onChange={event => setFilterDraftValue("answers", event.currentTarget.value)}>
              <option value="">{t("helpSolutionsFilterAny")}</option>
              <option value="none">{t("helpSolutionsFilterNoAnswers")}</option>
              <option value="has">{t("helpSolutionsFilterHasAnswers")}</option>
            </select>
          </label>
          <label>
            <span>{t("helpSolutionsFilterQuality")}</span>
            <select name="quality" value={filterDraft.values.quality}
              onChange={event => setFilterDraftValue("quality", event.currentTarget.value)}>
              <option value="">{t("helpSolutionsFilterAny")}</option>
              <option value="normal">{t("helpSolutionsFilterNormal")}</option>
              <option value="needs-details">{t("helpSolutionsFilterNeedsDetails")}</option>
            </select>
          </label>
          <label>
            <span>{t("helpSolutionsFilterRelation")}</span>
            <select name="relation" value={filterDraft.values.relation}
              onChange={event => setFilterDraftValue("relation", event.currentTarget.value)}>
              <option value="">{t("helpSolutionsFilterAny")}</option>
              <option value="standalone">{t("helpSolutionsFilterStandalone")}</option>
              <option value="duplicate">{t("helpDuplicateBadge")}</option>
            </select>
          </label>
          <div className="help-solutions-filter-actions">
            <button type="submit">{t("helpSolutionsFilterApply")}</button>
            {hasHelpFilters ? <Link to={resetFiltersPath}>{t("helpSolutionsFilterReset")}</Link> : null}
          </div>
        </Form>

        {questionEditorMounted ? (
          <Form
            id="help-question-create-form"
            method="post"
            onSubmit={event => { if (!canAskQuestion) event.preventDefault(); }}
            className="forum-write-form help-question-create-form"
            aria-labelledby="help-question-create-heading"
            aria-busy={isQuestionFormBusy}
          >
            <header className="forum-write-header">
              <div>
                <p className="eyebrow">{t("authoringLabel")}</p>
                <h2 id="help-question-create-heading">{t("helpSolutionsAskHeading")}</h2>
              </div>
              <p>{t("helpSolutionsAskHelp")}</p>
            </header>

            {mutationError && !invalidTags ? (
              <p className="forum-write-alert" role="alert">
                {t(`forumWriteError_${mutationError}`)}
              </p>
            ) : null}

            <div className="forum-write-fields">
              <div className="forum-write-field">
                <label htmlFor="help-question-title">{t("helpSolutionsQuestionTitleLabel")}</label>
                <input
                  id="help-question-title"
                  name="title"
                  required
                  defaultValue={similarAction?.draft.title}
                  disabled={isQuestionFormBusy}
                  aria-describedby="help-question-title-help"
                />
                <small id="help-question-title-help">{t("topicTitleHelp")}</small>
              </div>

              <div className="forum-write-field">
                <label htmlFor="help-question-body">{t("helpSolutionsQuestionBodyLabel")}</label>
                <MarkdownEditor
                  id="help-question-body"
                  editorContextKey="help:new" editorLocale={locale}
                  onAttachmentCancellation={questionCancelNotice.track}
                  allowAttachmentUploads={canUploadAttachments}
                  publicationIntent="createHelpQuestion"
                  publicationPending={isQuestionSubmitting}
                  publicationDisabled={!canAskQuestion}
                  onPublicationReadyChange={setQuestionReady}
                  actions={<>
                    <button type="button" data-editor-cancel disabled={isQuestionFormBusy} onClick={() => { setCancelledAction(actionData); setQuestionComposerOpen(false); }}>{t("postEditCancel")}</button>
                    <button type="submit" name="intent" value="createHelpQuestion" disabled={isQuestionFormBusy || !questionReady || !canAskQuestion}>
                      {t(isQuestionSubmitting ? "helpSolutionsAskSubmitting" : "helpSolutionsAskSubmit")}
                    </button>
                  </>}
                  name="body"
                  rows={8}
                  defaultValue={similarAction?.draft.body}
                  disabled={isQuestionFormBusy}
                  describedBy="help-question-body-help"
                />
                <small id="help-question-body-help">{t("messageBodyHelp")}</small>
              </div>

              <div className="forum-write-field">
                <label htmlFor="help-question-tags">{t("topicTagsInputLabel")}</label>
                <input
                  id="help-question-tags"
                  name="tags"
                  defaultValue={similarAction?.draft.tags}
                  disabled={isQuestionFormBusy}
                  aria-invalid={invalidTags || undefined}
                  aria-describedby={invalidTags ? "help-question-tags-help help-question-tags-error" : "help-question-tags-help"}
                />
                <small id="help-question-tags-help">{t("topicTagsInputHelp")}</small>
                {invalidTags && <p id="help-question-tags-error" className="forum-write-alert" role="alert">{t("topicTagsError")}</p>}
              </div>
            </div>

            {similarAction ? (
              <section className="help-similar-results" aria-live="polite" aria-labelledby="help-similar-heading">
                <h3 id="help-similar-heading">{t("helpSolutionsSimilarHeading")}</h3>
                {similarAction.outcome === "results" ? (
                  <>
                    <p>{t("helpSolutionsSimilarIntro")}</p>
                    <ul>
                      {similarAction.results.map((question) => (
                        <li key={question.id}>
                          <Link to={forumTopicPath(locale, question.id)}>
                            <strong dir="auto">{question.title}</strong>
                            <span>{t(question.isSolved ? "solved" : "helpSolutionsOpen")}</span>
                            <span>{t("helpSolutionsReplyCount", { count: question.replyCount })}</span>
                            <span>
                              {t(
                                question.matchSource === "title"
                                  ? "helpSolutionsSimilarMatchTitle"
                                  : question.matchSource === "tags"
                                    ? "helpSolutionsSimilarMatchTags"
                                    : "helpSolutionsSimilarMatchBody",
                              )}
                            </span>
                            {question.tags.length > 0 ? (
                              <span className="topic-tag-list" aria-label={t("topicTagsLabel")}>
                                {question.tags.map((tag) => (
                                  <span className="topic-tag" key={tag.key}>#{tag.name}</span>
                                ))}
                              </span>
                            ) : null}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </>
                ) : (
                  <p>
                    {t(
                      similarAction.outcome === "empty"
                        ? "helpSolutionsSimilarEmpty"
                        : similarAction.outcome === "invalid"
                          ? "helpSolutionsSimilarInvalid"
                          : "helpSolutionsSimilarUnavailable",
                    )}
                  </p>
                )}
              </section>
            ) : null}

            <footer className="forum-write-actions help-question-create-actions">
              <button
                type="submit"
                name="intent"
                value="checkSimilarHelpQuestions"
                formNoValidate
                className="help-similar-check"
                disabled={isQuestionFormBusy || !canAskQuestion}
              >
                {t(isSimilarChecking ? "helpSolutionsSimilarChecking" : "helpSolutionsSimilarCheck")}
              </button>
            </footer>
          </Form>
        ) : null}

        <section className="help-solutions-questions" aria-labelledby="help-solutions-mode-heading">
          <h2 id="help-solutions-mode-heading">{listHeading}</h2>
          {page.questions.length === 0 ? (
            <EmptyState>{hasHelpFilters ? t("helpSolutionsFilteredEmpty") : emptyCopy}</EmptyState>
          ) : (
            <HelpQuestionCards
              questions={page.questions}
              locale={locale}
              referenceTime={referenceTime}
              canViewSolutionModeration={canViewSolutionModeration}
              canViewDuplicateDispute={canViewDuplicateDispute}
            />
          )}
        </section>
      </div>
    </ForumShell>
  );
}

export type AttentionMode = "signals" | "complaints" | "security";
export type AttentionGroup = "needs-details" | "needs-review" | "solution-outdated" | "duplicate" | "appeals" | "mixed" | "attachments" | "group1" | "group2" | "group3";

type AttentionCasePresentation = Omit<ForumAttentionQueueCase, "createdAt"> & { createdAt: string };
type AttentionQueuePresentation = {
  cases: AttentionCasePresentation[];
  hasMore: boolean;
  page: number;
};
type SecurityAttachmentEventPresentation = {
  id: string;
  uploadId: string;
  uploadedByUserId: string;
  contextKey: string;
  draftId: string;
  fileName: string;
  declaredMime: string;
  detectedType: string;
  reason: string;
  declaredByteSize: number;
  createdAt: string;
};
type SecurityAttachmentQueuePresentation = {
  events: SecurityAttachmentEventPresentation[];
  hasMore: boolean;
  page: number;
};

export function AttentionCenterView({ locale, accountId = null, mode, group, queue, securityQueue = null, counts, actionData,
  complaintQueue = null, complaintHistory = null,complaintAppeals=null, canManageComplaintPriorities = false, canReviewComplaints = false,canReviewAppeals=false, canViewHelpAttention = true, canReadSecurityAttachments = true, isPreview = false }: {
  locale: string;
  accountId?: string | null;
  mode: AttentionMode;
  group: AttentionGroup;
  queue: AttentionQueuePresentation | null;
  securityQueue?: SecurityAttachmentQueuePresentation | null;
  counts?: ForumAttentionQueueCounts | null;
  canViewHelpAttention?: boolean;
  canReadSecurityAttachments?: boolean;
  canReviewComplaints?: boolean;
  canReviewAppeals?: boolean;
  complaintAppeals?:PendingAppealsPage|null;
  canManageComplaintPriorities?: boolean;
  complaintQueue?: ComplaintQueuePage | null;
  complaintHistory?: ComplaintResolvedHistoryPage | null;
  referenceTime?: string;
  actionData?: ForumMutationError;
  isPreview?: boolean;
}) {
  const { t } = useTranslation("common");
  const authUser = useHeaderAuthUser();
  const safeAccountId = authUser?.id === accountId ? accountId : null;
  const preferences = useAdministratorPreferences(safeAccountId);
  const location = useLocation();
  useEffect(() => {
    if (safeAccountId && !isPreview && location.pathname === forumAttentionPath(locale)) {
      recordAttentionIndex(safeAccountId, mode, group);
    }
  }, [safeAccountId, isPreview, location.pathname, locale, mode, group]);
  const pathFor = (nextMode: AttentionMode, nextGroup?: string, nextPage?: number) => {
    const params = new URLSearchParams({ mode: nextMode });
    if (nextGroup) params.set("group", nextGroup);
    if (nextPage && nextPage > 0) params.set("page", String(nextPage));
    return `${forumAttentionPath(locale)}?${params}`;
  };
  const groups = mode === "signals" ? [
    { id: "needs-details", label: t("helpSolutionsFilterNeedsDetails") },
    { id: "needs-review", label: t("helpSolutionNeedsReview") },
    { id: "solution-outdated", label: t("helpSolutionOutdated") },
    { id: "duplicate", label: t("helpDuplicateBadge") },
    { id: "appeals", label: t("helpAttentionAppeals") },
    { id: "mixed", label: t("helpAttentionMixed") },
  ] : mode === "security" ? [
    { id: "attachments", label: t("attentionSecurityAttachments") },
    { id: "group2", label: t("attentionPlaceholderGroup2") },
    { id: "group3", label: t("attentionPlaceholderGroup3") },
  ] : [
    { id: "group1", label: t("complaintQueueHeading") },
    { id: "group2", label: t("complaintAppealsHeading") },
    { id: "group3", label: t("complaintHistoryHeading") },
  ];
  const activeGroup = groups.find(item => item.id === group) ?? groups[0]!;
  const cases = queue?.cases ?? [];
  return (
    <ForumShell locale={locale} variant="attention">
      <div className="help-solutions-page attention-center-page" data-density={preferences.density}>
        <Breadcrumbs locale={locale} items={[{ label: t("helpSolutionsNeedsAttentionMode") }]} />
        <header className="help-solutions-heading attention-center-heading">
          <h1>{t("helpSolutionsNeedsAttentionMode")}</h1>
          <nav className="help-solutions-modes attention-mode-nav" aria-label={t("attentionModeNavigation")}>
            {(["signals", "complaints", "security"] as const)
              .filter(item => item === "security" ? canReadSecurityAttachments : item === "complaints" ? canReviewComplaints || canReviewAppeals || canManageComplaintPriorities : canViewHelpAttention)
              .map(item => (
              <Link key={item}
                className={"help-solutions-mode" + (mode === item ? " is-active" : "")}
                to={pathFor(item)} aria-current={mode === item ? "page" : undefined}>
                {t(item === "signals" ? "attentionModeSignals"
                  : item === "complaints" ? "attentionModeComplaints" : "attentionModeSecurity")}
              </Link>
            ))}
          </nav>
        </header>
        <div className="attention-center-toolbar">
          <nav className="help-solutions-modes attention-group-nav" aria-label={t("attentionGroupNavigation")}>
            {groups.filter(item=>mode!=="complaints"||(
              item.id==="group2"?canReviewAppeals:canReviewComplaints)).map(item => (
              <Link key={item.id}
                className={"help-solutions-mode" + (activeGroup.id === item.id ? " is-active" : "")}
                to={pathFor(mode, item.id)} aria-current={activeGroup.id === item.id ? "page" : undefined}>
                {item.label}{mode === "signals" && counts
                  ? ` (${counts[item.id as keyof ForumAttentionQueueCounts]})` : ""}
              </Link>
            ))}
          </nav>
        </div>
        <section className="help-solutions-questions" aria-labelledby="attention-group-heading">
          <h2 id="attention-group-heading">{activeGroup.label}</h2>
          {actionData?.error ? (
            <p className="attention-case-error" role="alert">
              {t(actionData.error === "notFound"
                ? "attentionCaseNoLongerPending" : "attentionCaseActionFailed")}
            </p>
          ) : null}
          {mode === "complaints" && canManageComplaintPriorities && <Link to={`/${encodeURIComponent(locale)}/attention/complaints/settings`}>{t("complaintPrioritySettingsHeading")}</Link>}
          {mode === "complaints" && group === "group1" && complaintQueue ? (
            <ComplaintQueueList locale={locale} queue={complaintQueue}/>
          ) : mode==="complaints" && group==="group2" && complaintAppeals ? (
            <div className="complaint-appeals-queue">
              <p>{t("complaintAppealQueueTotal",{number:complaintAppeals.total})}</p>
              <ul className="attention-case-list">{complaintAppeals.appeals.map(appeal=><li key={appeal.id}>
                <article className="attention-case">
                  <p>{t("complaintHistoryAppealOrdinal",{number:appeal.ordinal})}</p>
                  <p>{t(appeal.kind==="post"?"complaintTargetPost":"complaintTargetTitle")}</p>
                  <p dir={appeal.sourceDirection??"auto"} lang={appeal.sourceLocale==="und"?undefined:appeal.sourceLocale}>{appeal.excerpt}</p>
                  <p>{appeal.effectiveOutcome==="confirmed"?t("complaintReviewConfirmed"):t("complaintReviewNotConfirmed")}</p>
                  {appeal.ownInitialDecision?<p>{t("complaintAppealPreferOther")}</p>:null}
                  <Link to={appealReviewUrl(locale,appeal.caseId,appeal.id)}>{t("complaintAppealOpen")}</Link>
                </article>
              </li>)}</ul>
              {(complaintAppeals.page>0||complaintAppeals.hasMore)?<nav aria-label={t("attentionCasePagination")} className="attention-case-pagination">
                {complaintAppeals.page>0?<Link to={pathFor(mode,group,complaintAppeals.page-1)}>{t("attentionCasePrevious")}</Link>:null}
                <AttentionNextPage page={complaintAppeals.page} hasMore={complaintAppeals.hasMore} link={next=>pathFor(mode,group,next)}/>
              </nav>:null}
            </div>
          ) : mode==="complaints" && group==="group3" && complaintHistory ? (
            <ComplaintResolvedHistoryList locale={locale} history={complaintHistory}/>
          ) : mode === "security" && group === "attachments" ? (
            !securityQueue || securityQueue.events.length === 0 ? (
              <EmptyState>{t("attentionSecurityAttachmentsEmpty")}</EmptyState>
            ) : (
              <ul className="attention-case-list">
                {securityQueue.events.map(event => <li key={event.id}>
                  <SecurityAttachmentEventCard event={event} locale={locale} accountId={safeAccountId} />
                </li>)}
              </ul>
            )
          ) : mode !== "signals" ? (
            <EmptyState>{t("attentionPlaceholderEmpty")}</EmptyState>
          ) : cases.length === 0 ? (
            <EmptyState>{t(queue && (queue.page > 0 || queue.hasMore)
              ? "helpSolutionsNeedsAttentionPageEmpty" : "helpSolutionsNeedsAttentionEmpty")}</EmptyState>
          ) : (
            <ul className="attention-case-list">
              {cases.map(item => <li key={item.type + ":" + item.id}>
                <AttentionCaseCard item={item} locale={locale} isPreview={isPreview} accountId={safeAccountId} />
              </li>)}
            </ul>
          )}
          {mode === "signals" && queue && (queue.page > 0 || queue.hasMore) ? (
            <nav className="attention-case-pagination" aria-label={t("attentionCasePagination")}>
              {queue.page > 0 ? <Link to={pathFor(mode, group, queue.page - 1)}>{t("attentionCasePrevious")}</Link> : null}
              <span>{queue.page + 1}</span>
              <AttentionNextPage page={queue.page} hasMore={queue.hasMore} link={next=>pathFor(mode,group,next)}/>
            </nav>
          ) : mode === "security" && group === "attachments" && securityQueue
            && (securityQueue.page > 0 || securityQueue.hasMore) ? (
            <nav className="attention-case-pagination" aria-label={t("attentionCasePagination")}>
              {securityQueue.page > 0
                ? <Link to={pathFor(mode, group, securityQueue.page - 1)}>{t("attentionCasePrevious")}</Link>
                : null}
              <span>{securityQueue.page + 1}</span>
              <AttentionNextPage page={securityQueue.page} hasMore={securityQueue.hasMore} link={next=>pathFor(mode,group,next)}/>
            </nav>
          ) : null}
        </section>
      </div>
    </ForumShell>
  );
}

function safeSecurityText(value: string): string {
  return [...value].map((character) => {
    const codePoint = character.codePointAt(0) ?? 0;
    return codePoint < 32 || codePoint === 127 || /\p{Cf}/u.test(character)
      ? `\\u{${codePoint.toString(16).toUpperCase()}}`
      : character;
  }).join("");
}

function SecurityAttachmentEventCard({ event, locale, accountId }: {
  event: SecurityAttachmentEventPresentation;
  locale: string;
  accountId: string | null;
}) {
  const { t } = useTranslation("common");
  const dateLabel = new Intl.DateTimeFormat(locale, {
    dateStyle: "medium", timeStyle: "short", timeZone: "UTC",
  }).format(new Date(event.createdAt));
  return (
    <article className="attention-case attention-security-attachment-event">
      <div className="attention-case-heading">
        <span className="attention-case-kind">{t("attentionSecurityAttachmentEvent")}</span>
        <span className="attention-case-id">#{event.id}</span>
        <time dateTime={event.createdAt}>{dateLabel} UTC</time>
      </div>
      <div className="attention-case-explanation">
        <strong>{t("attentionSecurityAttachmentFile")}</strong>
        <p><bdi dir="auto">{safeSecurityText(event.fileName)}</bdi></p>
      </div>
      <div className="attention-case-metadata">
        <span>{t("attentionSecurityAttachmentReason")}: <code>{event.reason}</code></span>
        <span>{t("attentionSecurityAttachmentDeclaredType")}: <code>{event.declaredMime || "—"}</code></span>
        <span>{t("attentionSecurityAttachmentDetectedType")}: <code>{event.detectedType}</code></span>
        <span>{t("attentionSecurityAttachmentSize")}: {event.declaredByteSize} B</span>
        <TechnicalDetails accountId={accountId}>
          <span>{t("attentionSecurityAttachmentUploadId")}: <code>{event.uploadId}</code></span>
          <span>{t("attentionSecurityAttachmentUploaderId")}: <code>{event.uploadedByUserId}</code></span>
          <span>{t("attentionSecurityAttachmentContext")}: <code>{safeSecurityText(event.contextKey)}</code></span>
          <span>{t("attentionSecurityAttachmentDraft")}: <code>{event.draftId}</code></span>
        </TechnicalDetails>
      </div>
    </article>
  );
}

function AttentionCaseCard({ item, locale, isPreview, accountId }: {
  item: AttentionCasePresentation;
  locale: string;
  isPreview: boolean;
  accountId: string | null;
}) {
  const { t } = useTranslation("common");
  const label = item.kind === "appeal" ? t("helpAttentionAppeals")
    : item.kind === "review-status" ? t("attentionCaseReviewStatus")
    : item.kind === "needs-details" ? t("helpSolutionsFilterNeedsDetails")
    : item.kind === "needs-review" ? t("helpSolutionNeedsReview")
    : item.kind === "solution-outdated" ? t("helpSolutionOutdated")
    : t("helpDuplicateBadge");
  const url = forumTopicPath(locale, item.topicId);
  const pending = useNavigation();
  const waitingForOriginal=item.type==="signal"&&item.kind==="duplicate"&&!item.original;
  const pendingThis = pending.state !== "idle" && pending.formData?.get("caseId") === item.id
    && pending.formData?.get("topicId") === item.topicId;
  const acceptIntent = item.type === "appeal" ? "acceptHelpDuplicateAppeal" : "acceptHelpSignal";
  const rejectIntent = item.type === "appeal" ? "rejectHelpDuplicateAppeal" : "rejectHelpSignal";
  const pendingIntent = pendingThis ? pending.formData?.get("intent") : null;
  const dateLabel = new Intl.DateTimeFormat(locale, {
    dateStyle: "medium", timeStyle: "short", timeZone: "UTC",
  }).format(new Date(item.createdAt));
  return (
    <article className="attention-case">
      <div className="attention-case-heading">
        <span className="attention-case-kind">{label}</span>
        <span className="attention-case-id">#{item.id}</span>
        {item.type !== "review-status" ? <time dateTime={item.createdAt}>{dateLabel} UTC</time> : null}
      </div>
      {item.topicUnavailable
        ? <span className="attention-case-topic">{t("attentionCaseTopicUnavailable")}</span>
        : <Link className="attention-case-topic" to={url}><bdi dir="auto">{item.topicTitle}</bdi></Link>}
      <div className="attention-case-metadata">
        {item.submittedByUserId && item.submittedByName ? (
          <span>{t("attentionCaseReporter")}: <Link to={forumProfilePath(locale, item.submittedByUserId)}>
            <bdi dir="auto">{item.submittedByName}</bdi>
          </Link></span>
        ) : <span>{t("attentionCaseModeratorStatus")}</span>}
        {item.targetPostId ? (
          <Link to={forumPostPath(locale, item.topicId, item.targetPostId)}>
            {t("attentionCaseTargetAnswer")}
          </Link>
        ) : null}
      </div>
      {item.explanation ? (
        <div className="attention-case-explanation">
          <strong>{t("attentionCaseExplanation")}</strong>
          <p dir="auto">{item.explanation}</p>
        </div>
      ) : null}
      {item.original ? (
        <p className="attention-case-original">
          {t("attentionCaseOriginal")}: <Link to={forumTopicPath(locale, item.original.id)}>
            <bdi dir="auto">{item.original.title}</bdi>
          </Link>
        </p>
      ) : item.type === "appeal" || waitingForOriginal ? (
        <p className="attention-case-original">
          {t("attentionCaseOriginal")}: {t("helpDuplicateOriginalUnavailable")}
        </p>
      ) : null}
      {item.type === "review-status" ? (
        <p className="attention-case-guidance">{t("attentionCaseReviewGuidance")}</p>
      ) : waitingForOriginal ? (
        <p className="attention-case-guidance">{t("attentionDuplicateSignalPendingUnavailable")}</p>
      ) : (
        <Form method="post" className="attention-case-actions">
          {accountId && <input type="hidden" name="editorActorId" value={accountId} />}
          <input type="hidden" name="topicId" value={item.topicId} />
          <input type="hidden" name="caseId" value={item.id} />
          <button type="submit" name="intent"
            value={rejectIntent}
            disabled={isPreview || !accountId || pendingThis}>
            {t(pendingIntent === rejectIntent ? "attentionCaseProcessing"
              : item.type === "appeal" ? "helpDuplicateAppealReject" : "attentionCaseReject")}
          </button>
          <button type="submit" name="intent"
            value={acceptIntent}
            disabled={isPreview || !accountId || pendingThis} className="attention-case-accept">
            {t(pendingIntent === acceptIntent ? "attentionCaseProcessing"
              : item.type === "appeal" ? "helpDuplicateAppealAccept" : "attentionCaseAccept")}
          </button>
        </Form>
      )}
    </article>
  );
}

function HelpQuestionCards({
  questions,
  locale,
  referenceTime,
  canViewSolutionModeration,
  canViewDuplicateDispute,
}: {
  questions: readonly HelpSolutionsQuestionPresentation[];
  locale: string;
  referenceTime: string;
  canViewSolutionModeration: boolean;
  canViewDuplicateDispute: boolean;
}) {
  const { t } = useTranslation("common");
  return (
            <ul className="help-question-list">
              {questions.map((question) => (
                <li key={question.id}>
                  <Link className="help-question-card" to={forumTopicPath(locale, question.id)}>
                    <span className="help-question-main">
                      <span className="help-question-title-row">
                        <strong dir="auto">{question.title}</strong>
                        <span className={"help-question-status " + (question.isSolved ? "is-solved" : "is-open")}>
                          {t(question.isSolved ? "solved" : "helpSolutionsOpen")}
                        </span>
                        {question.hasBestAnswer ? (
                          <span className="help-question-solution-moderation">{t("bestAnswer")}</span>
                        ) : null}
                        {question.solutionModerationStatus === "outdated"
                          || (canViewSolutionModeration && question.solutionModerationStatus === "needs-review") ? (
                          <span className={"help-question-solution-moderation is-" + question.solutionModerationStatus}>
                            {t(
                              question.solutionModerationStatus === "needs-review"
                                ? "helpSolutionNeedsReview"
                                : "helpSolutionOutdated",
                            )}
                          </span>
                        ) : null}
                        {question.needsDetails ? (
                          <span className="help-question-quality is-needs-details">{t("helpSolutionsFilterNeedsDetails")}</span>
                        ) : null}
                        {question.duplicateOf ? (
                          <span className="help-question-duplicate">{t("helpDuplicateBadge")}</span>
                        ) : null}
                        {canViewDuplicateDispute && question.duplicateDisputed ? (
                          <span className="help-question-duplicate-disputed">{t("helpDuplicateDisputed")}</span>
                        ) : null}
                      </span>
                      {question.attention && question.attention.totalSignals > 0 ? (
                        <span className="help-attention-pending-count">
                          {t("helpAttentionPendingSignals", { count: question.attention.totalSignals })}
                        </span>
                      ) : null}
                      <small>{t("startedBy", {
                        author: question.authorIdentityKind === "deleted" ? t("deletedUser") : question.authorName,
                      })}</small>
                      {question.tags.length > 0 ? (
                        <span className="topic-tag-list" aria-label={t("topicTagsLabel")}>
                          {question.tags.map((tag) => (
                            <span className="topic-tag" key={tag.key}>#{tag.name}</span>
                          ))}
                        </span>
                      ) : null}
                    </span>

                    <span className="help-question-activity">
                      {t("helpSolutionsUpdated", {
                        time: formatCategorySectionActivity(question.activityAt, referenceTime, locale),
                      })}
                    </span>

                    <span className="help-question-reply-count">
                      {t("helpSolutionsReplyCount", { count: question.replyCount })}
                    </span>

                    <span className="help-question-enter" aria-hidden="true">
                      <svg viewBox="0 0 24 24"><path d="m9 5 7 7-7 7" /></svg>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
  );
}


export function CategoryView({
  locale,
  pagination,
  routePage = 0,
  category,
  referenceTime,
}: {
  locale: string;
  pagination?: ReactNode;
  routePage?: number;
  category: CategoryPagePresentation;
  referenceTime: string;
}) {
  const { t } = useTranslation("common");
  const totals = category.totals ?? category.sections.reduce(
    (sum, section) => ({
      topics: sum.topics + section.topicCount,
      messages: sum.messages + section.postCount,
    }),
    { topics: 0, messages: 0 },
  );

  return (
    <ForumShell locale={locale} variant="category">
      <Breadcrumbs locale={locale} items={[{ label: category.name }]} />

      <section className="category-heading">
        <div>
          <p className="eyebrow">{t("categoryLabel")}</p>
          <h1>{category.name}</h1>
        </div>
        <div className="category-heading-stats" aria-label={category.name}>
          <span>{t("sectionCount", { count: category.totals?.sections ?? category.sections.length })}</span>
          <span aria-hidden="true">·</span>
          <span>{t("topicCount", { count: totals.topics })}</span>
          <span aria-hidden="true">·</span>
          <span>{t("messageCount", { count: totals.messages })}</span>
        </div>
      </section>

      {category.sections.length === 0 ? (
        <div className="category-empty">
          <DiscoveryEmptyState page={routePage} emptyCollection={t("sectionsEmpty")} />
        </div>
      ) : (
        <section className="category-sections" aria-label={t("sectionCount", { count: category.sections.length })}>
          <ul className="category-section-list">
            {category.sections.map((section) => (
              <li key={section.id}>
                <CategorySectionCard
                  locale={locale}
                  section={section}
                  referenceTime={referenceTime}
                />
              </li>
            ))}
          </ul>
        </section>
      )}
    {pagination}
    </ForumShell>
  );
}

export function SectionView({
  locale,
  pagination,
  routePage = 0,
  section,
  referenceTime,
  canCreateTopic,
  canUploadAttachments = true,
  showCreateEditor = true,
  topicReadStates,
  actionData,
}: {
  locale: string;
  pagination?: ReactNode;
  routePage?: number;
  section: Omit<ForumSectionPage, "topics"> & {
    topics: Array<Omit<ForumSectionPage["topics"][number], "activityAt"> & {
      activityAt?: string;
      titleDirection?: "ltr" | "rtl" | "auto";
    }>;
  };
  referenceTime?: string;
  canCreateTopic: boolean;
  canUploadAttachments?: boolean;
  showCreateEditor?: boolean;
  topicReadStates: Readonly<Record<string, ForumTopicReadKind>> | null;
  actionData?: ForumMutationError;
}) {
  const { t } = useTranslation("common");
  const navigation = useNavigation();
  const [topicReady, setTopicReady] = useState(false);
  const [composerOpen, setComposerOpen] = useState(true);
  const [cancelledCreateAction, setCancelledCreateAction] = useState<ForumMutationError>();
  const currentCreateAction = actionData === cancelledCreateAction ? undefined : actionData;
  const focusCreateTitle = useRef(false);
  const createTitleRef = useRef<HTMLInputElement>(null);
  const createScope = JSON.stringify([section.id, useHeaderAuthUser()?.id ?? null]);
  const [retainedCreateScope, setRetainedCreateScope] = useState<string | null>(
    canCreateTopic && composerOpen ? createScope : null,
  );
  useEffect(() => {
    setRetainedCreateScope(current => canCreateTopic && composerOpen
      ? createScope : composerOpen && current === createScope ? current : null);
  }, [canCreateTopic, composerOpen, createScope]);
  const createEditorMounted = showCreateEditor && composerOpen && (canCreateTopic || retainedCreateScope === createScope);
  const createCancelNotice = useAttachmentCancellationNotice(createScope, !!createEditorMounted);
  useEffect(() => {
    if (!createEditorMounted || !focusCreateTitle.current) return;
    focusCreateTitle.current = false;
    createTitleRef.current?.focus();
  }, [createEditorMounted]);
  const isCreateTopicSubmitting =
    navigation.state !== "idle"
    && navigation.formData?.get("intent") === "createTopic";
  const messageTotal = section.totalMessages ?? section.topics.reduce((sum, topic) => sum + topic.postCount, 0);

  return (
    <ForumShell locale={locale} variant="section">
      {createCancelNotice.unconfirmed && <p className="forum-write-alert" role="status">{t("editorAttachmentCancellationUnconfirmed")}</p>}
      <Breadcrumbs locale={locale} items={[
        { label: section.category.name, to: forumCategoryPath(locale, section.category.id) },
        { label: section.name },
      ]} />

      <section className="section-heading">
        <div>
          <p className="eyebrow">{t("sectionLabel")}</p>
          <h1>{section.name}</h1>
        </div>

        <div className="section-heading-side">
          <div className="section-heading-stats" aria-label={section.name}>
            <span>{t("topicCount", { count: section.totalTopics ?? section.topics.length })}</span>
            <span aria-hidden="true">·</span>
            <span>{t("messageCount", { count: messageTotal })}</span>
          </div>
          {canCreateTopic ? (
            <a className="section-create-topic-link" href="#create-topic" onClick={event => {
              if (composerOpen) return;
              event.preventDefault();
              focusCreateTitle.current = true;
              setComposerOpen(true);
            }}>
              {t("createTopicHeading")}
            </a>
          ) : null}
        </div>
      </section>

      {section.topics.length === 0 ? (
        <div className="section-empty">
          <DiscoveryEmptyState page={routePage} emptyCollection={t("topicsEmpty")} />
        </div>
      ) : (
        <section className="section-topics" aria-label={t("topicsHeading")}>
          <ul className="section-topic-list">
            {section.topics.map((topic) => (
              <li key={topic.id}>
                <Link className="section-topic-card" to={forumTopicPath(locale, topic.id)}>
                  <span className="section-topic-main">
                    <span className="section-topic-icon" aria-hidden="true">
                      <svg viewBox="0 0 24 24">
                        <path d="M4 5.5h16v11H9l-5 3z" />
                        <path d="M8 10h8M8 13h5" />
                      </svg>
                    </span>
                    <span className="section-topic-copy">
                      <span className="section-topic-title-line">
                        <strong lang={topic.title.sourceLocale === "und" ? undefined : topic.title.sourceLocale}
                          dir={topic.titleDirection ?? "auto"}>{topic.title.originalContent}</strong>
                        {topic.isPinned ? <span className="pinned-topic-badge">{t("pinnedHeading")}</span> : null}
                      </span>
                      <small>{t("startedBy", { author: topic.authorIdentityKind === "deleted" ? t("deletedUser") : topic.authorName })}</small>
                      {topic.isSolved
                        ? <small>{t("solved")}</small>
                        : topic.replyCount === 0 ? <small>{t("unansweredNav")}</small> : null}
                      {topic.replyCount !== undefined
                        ? <small>{t("helpSolutionsReplyCount", { count: topic.replyCount })}</small>
                        : null}
                      {topic.activityAt && referenceTime ? (
                        <small><time dateTime={topic.activityAt}>
                          {t("helpSolutionsUpdated", { time: formatCategorySectionActivity(topic.activityAt, referenceTime, locale) })}
                        </time></small>
                      ) : null}
                      {topicReadStates?.[topic.id] ? (
                        <small className={`section-topic-read-state is-${topicReadStates[topic.id]}`}>
                          {topicReadStates[topic.id] === "new"
                            ? t("unreadNew")
                            : topicReadStates[topic.id] === "unread"
                              ? t("unreadNav")
                              : t("readStateRead")}
                        </small>
                      ) : null}
                      {topic.tags.length > 0 ? (
                        <span className="topic-tag-list" aria-label={t("topicTagsLabel")}>
                          {topic.tags.map((tag) => <span className="topic-tag" key={tag.key}>#{tag.name}</span>)}
                        </span>
                      ) : null}
                    </span>
                  </span>

                  <span
                    className="section-topic-count"
                    role="group"
                    aria-label={t("messageCount", { count: topic.postCount })}
                  >
                    <strong aria-hidden="true">{topic.postCount}</strong>
                    <small aria-hidden="true">{t("postsColumn")}</small>
                  </span>

                  <span className="section-topic-enter" aria-hidden="true">
                    <svg viewBox="0 0 24 24">
                      <path d="m9 5 7 7-7 7" />
                    </svg>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {createEditorMounted && (
        <Form
          hidden={!composerOpen}
          onSubmit={event => { if (!canCreateTopic) event.preventDefault(); }}
          key={createScope}
          id="create-topic"
          method="post"
          className="forum-write-form section-create-form"
          aria-labelledby="create-topic-heading"
          aria-busy={isCreateTopicSubmitting}
        >
          <input type="hidden" name="intent" value="createTopic" />

          <header className="forum-write-header">
            <div>
              <p className="eyebrow">{t("authoringLabel")}</p>
              <h2 id="create-topic-heading">{t("createTopicHeading")}</h2>
            </div>
            <p>{t("createTopicHelp")}</p>
          </header>

          {currentCreateAction?.error && currentCreateAction.invalidField !== "tags" && (
            <p className="forum-write-alert" role="alert">
              {t(`forumWriteError_${currentCreateAction.error}`)}
            </p>
          )}

          <div className="forum-write-fields">
            <div className="forum-write-field">
              <label htmlFor="create-topic-title">{t("topicTitleLabel")}</label>
              <input
                ref={createTitleRef}
                id="create-topic-title"
                name="title"
                required
                disabled={isCreateTopicSubmitting}
                aria-describedby="create-topic-title-help"
              />
              <small id="create-topic-title-help">{t("topicTitleHelp")}</small>
            </div>

            <div className="forum-write-field">
              <label htmlFor="create-topic-tags">{t("topicTagsInputLabel")}</label>
              <input
                id="create-topic-tags"
                name="tags"
                disabled={isCreateTopicSubmitting}
                aria-invalid={currentCreateAction?.invalidField === "tags" || undefined}
                aria-describedby={currentCreateAction?.invalidField === "tags" ? "create-topic-tags-help create-topic-tags-error" : "create-topic-tags-help"}
              />
              <small id="create-topic-tags-help">{t("topicTagsInputHelp")}</small>
              {currentCreateAction?.invalidField === "tags" && <p id="create-topic-tags-error" className="forum-write-alert" role="alert">{t("topicTagsError")}</p>}
            </div>

            <div className="forum-write-field">
              <label htmlFor="create-topic-body">{t("initialPostLabel")}</label>
              <MarkdownEditor
                id="create-topic-body"
                editorContextKey={`section:${section.id}:new`} editorLocale={locale}
                onAttachmentCancellation={createCancelNotice.track}
                allowAttachmentUploads={canUploadAttachments}
                publicationIntent="createTopic"
                publicationPending={isCreateTopicSubmitting}
                publicationDisabled={!canCreateTopic}
                onPublicationReadyChange={setTopicReady}
                actions={<>
                  <button type="button" data-editor-cancel disabled={isCreateTopicSubmitting} onClick={() => {
                    setCancelledCreateAction(actionData);
                    setTopicReady(false);
                    setComposerOpen(false);
                  }}>{t("postEditCancel")}</button>
                  <button type="submit" disabled={isCreateTopicSubmitting || !topicReady || !canCreateTopic}>
                    {t(isCreateTopicSubmitting ? "createTopicSubmitting" : "createTopicSubmit")}
                  </button>
                </>}
                name="body"
                rows={8}
                disabled={isCreateTopicSubmitting}
                describedBy="create-topic-body-help"
              />
              <small id="create-topic-body-help">{t("messageBodyHelp")}</small>
            </div>
          </div>
        </Form>
      )}
    {pagination}
    </ForumShell>
  );
}

export type TopicViewActionData =
  | PostEditConflictData
  | PostEditSuccessData
  | TopicWatchActionResult
  | TopicBookmarkActionResult
  | ForumMutationError
  | SourceLocaleCorrectionMutationError
  | ContentGenerationActionResponse;

type MessageLinkState = "copied" | "error";
type MessageLinkFeedback = { postId: string; state: MessageLinkState } | null;

function MessagePermalinkControl({
  postId,
  messageNumber,
  feedback,
  onCopy,
}: {
  postId: string;
  messageNumber: number;
  feedback: MessageLinkFeedback;
  onCopy: (postId: string) => Promise<void>;
}) {
  const { t } = useTranslation("common");
  const messageLabel = t("postNumber", { number: messageNumber });
  const state = feedback?.postId === postId ? feedback.state : null;

  return (
    <span className="topic-message-permalink">
      <button
        type="button"
        className="topic-message-copy-link"
        onClick={() => void onCopy(postId)}
        aria-label={t("copyMessageLinkFor", { message: messageLabel })}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M10 13a5 5 0 0 0 7.1.1l2-2a5 5 0 0 0-7.1-7.1l-1.1 1.1" />
          <path d="M14 11a5 5 0 0 0-7.1-.1l-2 2A5 5 0 0 0 12 20l1.1-1.1" />
        </svg>
        <span>{t("copyMessageLink")}</span>
      </button>
      {state && (
        <span className={state === "error" ? "message-link-status is-error" : "message-link-status"} role="status" aria-live="polite">
          {t(state === "copied" ? "messageLinkCopied" : "messageLinkCopyFailed")}
        </span>
      )}
    </span>
  );
}

function TopicPostNavigation({ href, ...props }: { href: string } & Omit<ComponentPropsWithoutRef<"a">, "href">) {
  return href.startsWith("#") ? <a {...props} href={href}/> : <Link {...props} to={href}/>;
}

export function TopicView({
  locale,
  topic: loadedTopic,
  titlePresentation,
  postPresentations,
  generationUnits,
  canReply,
  canUploadAttachments = true,
  editablePostIds = [],
  correctablePostIds = [],
  canReadPostHistory = false,
  canEditOwnTitle = false,
  watchActorId = null,
  topicWatchState = null,
  bookmarkActorId = null,
  topicBookmarkState = null,
  muteActorId = null,
  topicMuteState = null,
  blockedActorId,
  blockedAuthorIds,
  canSubmitComplaint = false,
  canManageSolution,
  canConfirmOwnSolution = false,
  canManageAnySolution = false,
  canModerateHelpSolution = false,
  canManageHelpDuplicate = false,
  pendingDuplicateAppeal = null,
  isTopicAuthor = false,
  appealExpectedRelationshipId = null,
  canCorrectTitleSourceLocale,
  canCorrectAnySourceLocale = false,
  canManagePin,
  canManageClosure = false,
  canManageVisibility = false,
  canMoveTopic = false,
  canUseAdminPanel = false,
  topicReadState,
  readAdmission,
  actionData,
}: {
  locale: string;
  topic: ForumTopicPage;
  titlePresentation: ContentTranslationPresentation;
  postPresentations: readonly ContentTranslationPresentation[];
  generationUnits: readonly ContentGenerationUnitView[];
  canReply: boolean;
  canUploadAttachments?: boolean;
  editablePostIds?: readonly string[];
  correctablePostIds?: readonly string[];
  canReadPostHistory?: boolean;
  canEditOwnTitle?: boolean;
  watchActorId?: string | null;
  topicWatchState?: TopicWatchState | null;
  bookmarkActorId?: string | null;
  topicBookmarkState?: TopicBookmarkState | null;
  muteActorId?: string | null;
  topicMuteState?: PersonalFilterState | null;
  blockedActorId?: string | null;
  blockedAuthorIds?: readonly string[];
  canSubmitComplaint?: boolean;
  canManageSolution: boolean;
  canConfirmOwnSolution?: boolean;
  canManageAnySolution?: boolean;
  canModerateHelpSolution?: boolean;
  canManageHelpDuplicate?: boolean;
  pendingDuplicateAppeal?: {
    id: string;
    relationshipId: string;
    explanation: string;
    createdAt: string;
  } | null;
  isTopicAuthor?: boolean;
  appealExpectedRelationshipId?: string | null;
  canCorrectTitleSourceLocale: boolean;
  canCorrectAnySourceLocale?: boolean;
  canManagePin: boolean;
  canManageClosure?: boolean;
  canManageVisibility?: boolean;
  canMoveTopic?: boolean;
  canUseAdminPanel?: boolean;
  topicReadState: ForumTopicReadState | null;
  readAdmission?: { sessionStamp: string } | null;
  actionData?: TopicViewActionData;
}) {
  const [editRecovery, setEditRecovery] = useState<{
    topicId: string; loaderRevisionId: string; post: PostEditConflictData["post"]; completedOperationId?: string;
  } | null>(null);
  const [recoveredAction, setRecoveredAction] = useState<PostEditConflictData | null>(null);
  // Reconcile a new conflict before committing a render with an older body
  // presentation. A repeat loader render must not reapply an old action.
  if (actionData && "operation" in actionData && actionData.operation === "postEdit" && "error" in actionData
    && recoveredAction !== actionData) {
    setRecoveredAction(actionData);
    const baseline = loadedTopic.posts.find((post): post is ForumVisibleThreadPost => post.kind !== "hidden" && post.id === actionData.post.id);
    if (baseline) setEditRecovery({ topicId: loadedTopic.id, loaderRevisionId: baseline.body.id, post: actionData.post, completedOperationId: actionData.completedOperationId });
  }
  // A new loader snapshot supersedes recovery data; later failed submissions do not.
  const recoveryBaseline = editRecovery?.topicId === loadedTopic.id
    ? loadedTopic.posts.find((post): post is ForumVisibleThreadPost => post.kind !== "hidden" && post.id === editRecovery.post.id && post.body.id === editRecovery.loaderRevisionId)
    : null;
  const recoveredPost = recoveryBaseline && editRecovery
    ? {
        ...recoveryBaseline,
        ...editRecovery.post,
      } : null;
  const topic = recoveredPost ? {
    ...loadedTopic, posts: loadedTopic.posts.map((post) => post.id === recoveredPost.id ? recoveredPost : post),
  } : loadedTopic;
  const currentGenerationUnits = recoveredPost
    ? generationUnits.filter((unit) => unit.contentType !== "post-body"
      || unit.contentId !== recoveredPost.id || unit.revisionId === recoveredPost.body.id)
    : generationUnits;
  const generationByContentId = new Map(currentGenerationUnits.map((unit) => [unit.contentId, unit]));
  const titleGenerationUnit = generationByContentId.get(topic.id);
  const presentedPosts = new Map(postPresentations.map((presentation) => [presentation.contentId, presentation]));
  const correctionError = actionData
    && "operation" in actionData
    && actionData.operation === "sourceLocaleCorrection"
    ? actionData.error
    : null;
  const forumWriteError = actionData && "error" in actionData && (!("operation" in actionData) || actionData.operation === "postEdit")
    ? actionData.error
    : null;
  const canParticipate = canReply && !topic.duplicateOf && !topic.isClosed;
  const canShowOwnTopicTools =
    (canManageSolution && !canManageAnySolution && !topic.isSolved && !topic.duplicateOf)
    || (canCorrectTitleSourceLocale && !canCorrectAnySourceLocale);
  const threadWindow = topic.window;
  const originalPost = threadWindow ? topic.posts.find(post => post.id === threadWindow.firstPostId) : topic.posts[0];
  const bestAnswerPost = topic.bestAnswerPostId
    ? topic.posts.find((post) => post.id === topic.bestAnswerPostId)
    : undefined;
  const orderedPosts = originalPost
    ? [
        originalPost,
        ...(bestAnswerPost && bestAnswerPost.id !== originalPost.id ? [bestAnswerPost] : []),
        ...topic.posts.slice(1).filter((post) => post.id !== bestAnswerPost?.id),
      ]
    : [];
  const messageNumberById = threadWindow
    ? new Map([...Object.entries(threadWindow.externalOrdinals),
        ...threadWindow.pagePostIds.map((id, index) => [id, threadWindow.firstOrdinal + index] as const)])
    : new Map(topic.posts.map((post, index) => [post.id, index + 1]));
  // A local anchor preserves the current source/view query and scrolls without
  // reloading. Replies outside this rendered window need a server-visible target.
  const postNavigationHref = (id: string) => orderedPosts.some(post => post.id === id)
    ? "#post-" + encodeURIComponent(id) : forumPostPath(locale, topic.id, id);
  const replyListPath = (parent: string, after?: string) => {
    const params = new URLSearchParams({ post: parent, replies: "1" });
    if (after) params.set("afterReply", after);
    return forumTopicPath(locale, topic.id) + "?" + params + "#replies-" + encodeURIComponent(parent);
  };
  const expandedReplyListFor = (id: string) => {
    const list = threadWindow?.replyList;
    return list?.parent === id && (list.ids.length > 0 || list.next) ? list : undefined;
  };
  const additionalReplyLinks = (id: string) => {
    if (!threadWindow) return null;
    const list = expandedReplyListFor(id);
    if (list) return <nav id={"replies-" + id} aria-label={t("directReplies")}>
      {list.ids.map(replyId => <TopicPostNavigation key={replyId} href={postNavigationHref(replyId)}>
        {t("postNumber", { number: messageNumberById.get(replyId)! })}
      </TopicPostNavigation>)}
      {list.next ? <Link rel="next" to={replyListPath(id, list.next)}>{t("attentionCaseNext")}</Link> : null}
    </nav>;
    return threadWindow.moreReplyParents.includes(id)
      ? <Link id={threadWindow.replyList?.parent === id ? "replies-" + id : undefined}
          to={replyListPath(id)}>{t("directReplies")}</Link> : null;
  };
  const moderatorBestAnswerCandidates = canManageAnySolution && !topic.duplicateOf
    ? topic.posts.flatMap((post) => {
        const number = messageNumberById.get(post.id);
        return post.kind !== "hidden" && number !== undefined && number > 1
          ? [{ id: post.id, number }] : [];
      })
    : [];
  const ownBestAnswerReplacementUnavailable = canManageSolution && !canManageAnySolution
    && !topic.duplicateOf && bestAnswerPost?.kind === "hidden";
  const selectableBestAnswerPosts = canManageSolution && !canManageAnySolution && !topic.duplicateOf
    && !ownBestAnswerReplacementUnavailable
    ? topic.posts.slice(1).filter((post) => post.kind !== "hidden" && post.id !== topic.bestAnswerPostId)
    : [];
  const directRepliesByParent = new Map<string, string[]>();
  for (const post of topic.posts) {
    if (!post.parentPostId) continue;
    const replies = directRepliesByParent.get(post.parentPostId) ?? [];
    replies.push(post.id);
    directRepliesByParent.set(post.parentPostId, replies);
  }
  // The expanded reply window replaces the compact in-thread links for that parent.
  const inlineReplyIds = (parentId: string) => expandedReplyListFor(parentId)
    ? [] : directRepliesByParent.get(parentId) ?? [];
  const { t } = useTranslation("common");
  const routing = useAdministrativeRouting();
  const location = useLocation();
  const navigate = useNavigate();
  const revalidator = useRevalidator();
  const headerActorId = useHeaderAuthUser()?.id ?? null;
  // A returning actor cannot re-trust the same loader snapshot after a viewer
  // switch or sign-out. Only a fresh public GET can reopen the inspector link.
  // The private inspection route independently enforces fresh authorization.
  const loaderData = useMatches().at(-1)?.loaderData;
  const topicSnapshot = loaderData && typeof loaderData === "object" ? loaderData : topic;
  const matchesTopicSnapshot = useOwnerSnapshot(topicSnapshot, watchActorId ?? undefined);
  const canShowTopicPrivateSnapshot = watchActorId !== null && matchesTopicSnapshot;
  const canOpenHiddenInspection = canManageVisibility && canShowTopicPrivateSnapshot;
  // Canonical loaders supply an explicit private snapshot even for guests.
  // Legacy view-only test stubs without filter metadata do not represent a stale actor.
  // Guest->authenticated, A->B, and A->guest must not use a prior actor's graph.
  const hasBlockSnapshot = blockedAuthorIds !== undefined;
  const blockSnapshotIsStale = hasBlockSnapshot && headerActorId !== (blockedActorId ?? null);
  const blockedAuthorSet = new Set(blockedAuthorIds ?? []);
  const blockScope = blockSnapshotIsStale ? null : JSON.stringify([headerActorId, topic.id]);
  const [revealedBlockedPosts, setRevealedBlockedPosts] = useState<{
    scope: string | null; posts: ReadonlyMap<string, string>;
  }>(() => ({ scope: blockScope, posts: new Map() }));
  // A reveal belongs to one post, for as long as that author remains blocked.
  if (revealedBlockedPosts.scope !== blockScope) {
    setRevealedBlockedPosts({ scope: blockScope, posts: new Map() });
  } else if ([...revealedBlockedPosts.posts.values()].some(author => !blockedAuthorSet.has(author))) {
    setRevealedBlockedPosts({
      scope: blockScope,
      posts: new Map([...revealedBlockedPosts.posts].filter(([, author]) => blockedAuthorSet.has(author))),
    });
  }
  const replyScope = JSON.stringify([topic.id, headerActorId]);
  // Keep only an already-mounted composer across closure/revalidation, never across actor/topic.
  const [retainedReplyScope, setRetainedReplyScope] = useState<string | null>(canParticipate ? replyScope : null);
  useEffect(() => {
    setRetainedReplyScope(current => canParticipate ? replyScope : current === replyScope ? current : null);
  }, [canParticipate, replyScope]);
  const replyEditorMounted = canParticipate || retainedReplyScope === replyScope;
  const [closedReplyResponseVersion, setClosedReplyResponseVersion] = useState<number | null>(null);
  const lastClosedReplyResponse = useRef<unknown>(null);
  const bestAnswerMenu = useRef<HTMLDetailsElement>(null);
  const solutionConfirmation = useRef<HTMLElement>(null);
  const attemptedBestAnswer = useRef<{ scope: string; postId: string; locationKey: string } | null>(null);
  const solutionNavigationType = useNavigationType();
  const solutionPromptPostId = new URLSearchParams(location.search).get("solutionPrompt");
  const promptedBestAnswerPostId =
    isTopicAuthor
    && canConfirmOwnSolution
    && !topic.isSolved
    && topic.bestAnswerPostId
    && topic.bestAnswerPostId === solutionPromptPostId
      ? topic.bestAnswerPostId
      : null;
  const pageHref = (direction: "before" | "after", anchor: string) => {
    const params = new URLSearchParams(location.search);
    for (const key of ["before", "after", "post", "editPost", "solutionPrompt", "replies", "afterReply"]) params.delete(key);
    params.set(direction, anchor);
    return forumTopicPath(locale, topic.id) + "?" + params;
  };
  const [messageLinkFeedback, setMessageLinkFeedback] = useState<MessageLinkFeedback>(null);
  const [replyTarget, setReplyTarget] = useState<{ scope: string; postId: string; ordinal: number } | null>(null);
  const [replyReady, setReplyReady] = useState(false);
  const [replyComposerOpen, setReplyComposerOpen] = useState(true);
  const replyNeedsFocusRef = useRef(false);
  const [editingPostId, setEditingPostId] = useState<string | null>(null);
  const editScope = JSON.stringify([topic.id, headerActorId]);
  const [editingPostScope, setEditingPostScope] = useState<string | null>(null);
  const topicCancelNotice = useAttachmentCancellationNotice(replyScope, replyEditorMounted && replyComposerOpen,
    editingPostScope === editScope ? editingPostId : null);
  // Reply and Edit can both be open. Continuing either is a new interaction
  // even if its composer did not need to be opened again.
  const topicEditorActivity = {
    onFocusCapture: topicCancelNotice.supersede,
    onInputCapture: topicCancelNotice.supersede,
    onDropCapture: topicCancelNotice.supersede,
  };
  const [editBaseRevisionId, setEditBaseRevisionId] = useState<string | null>(null);
  const [editReady, setEditReady] = useState(false);
  const editEditorRef = useRef<MarkdownEditorHandle>(null);
  const [editNavigationHeld, setEditNavigationHeld] = useState(false);
  const releasingEdit = useRef(false);
  const dirtyEditor = () => !releasingEdit.current && !!editingPostId && editingPostScope === editScope
    && !!editEditorRef.current?.hasUncommittedChanges();
  // Same-topic pagination changes which editor is mounted. Block link/history
  // navigation with a dirty edit; the author keeps the actual editor state
  // until selecting its ordinary Save or Cancel action.
  const blocker = useBlocker(({ currentLocation, nextLocation }) =>
    dirtyEditor() && currentLocation.pathname === nextLocation.pathname
      && currentLocation.search !== nextLocation.search);
  useEffect(() => {
    if (blocker.state !== "blocked") return;
    blocker.reset();
    setEditNavigationHeld(true);
    editEditorRef.current?.focus();
  }, [blocker]);
  useEffect(() => {
    if (!editingPostId || editingPostScope !== editScope) return;
    const protectUnload = (event: BeforeUnloadEvent) => {
      if (!editEditorRef.current?.hasUncommittedChanges()) return;
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", protectUnload);
    return () => window.removeEventListener("beforeunload", protectUnload);
  }, [editingPostId, editingPostScope, editScope]);
  const editPublicationRef = useRef<{
    postId: string; operationId: string; scope: string;
  } | null>(null);
  const [quoteSelectionErrorPostId, setQuoteSelectionErrorPostId] = useState<string | null>(null);
  const [openMessageActionsPostId, setOpenMessageActionsPostId] = useState<string | null>(null);
  // The draft's destination belongs to its actor/topic, not to the current
  // window. An absent target is still submitted for the server to validate.
  const activeReplyTarget = replyTarget?.scope === replyScope ? replyTarget : null;
  const messageLinkRequestId = useRef(0);
  const replyEditorRef = useRef<MarkdownEditorHandle>(null);
  const replyPublicationRef = useRef<{
    topicId: string;
    scope: string;
    parentPostId: string | null;
    existingPostIds: Set<string>;
  } | null>(null);
  const navigation = useNavigation();
  useLayoutEffect(() => {
    if (navigation.state !== "idle") return;
    const attempt = attemptedBestAnswer.current;
    attemptedBestAnswer.current = null;
    if (!attempt || attempt.scope !== replyScope || solutionNavigationType === "POP"
      || attempt.locationKey === location.key || attempt.postId !== promptedBestAnswerPostId) return;
    if (bestAnswerMenu.current) bestAnswerMenu.current.open = false;
    solutionConfirmation.current?.focus({ preventScroll: true });
  }, [location.key, navigation.state, promptedBestAnswerPostId, replyScope, solutionNavigationType]);

  // 409 does not guarantee loader revalidation. Refresh once; never resubmit the reply.
  useEffect(() => {
    if (navigation.state !== "idle" || forumWriteError !== "topicClosed"
      || !actionData || lastClosedReplyResponse.current === actionData) return;
    lastClosedReplyResponse.current = actionData;
    setClosedReplyResponseVersion(topic.closureVersion);
    void revalidator.revalidate();
  }, [navigation.state, forumWriteError, actionData, topic.closureVersion, revalidator]);
  // A denied stale reply does not reliably revalidate its route on HTTP 403.
  // Refresh permission/restriction presentation once without replaying the POST or
  // unmounting the already-open editor (which retains text and explicit Cancel).
  const lastDeniedReplyResponse = useRef<unknown>(null);
  const [deniedReplyRefreshing, setDeniedReplyRefreshing] = useState(false);
  // Prevent a repeat submit before the 403 effect runs and throughout its loader refresh.
  const freshDeniedReply = forumWriteError === "forbidden" && !!actionData
    && replyPublicationRef.current?.scope === replyScope
    && lastDeniedReplyResponse.current !== actionData;
  useEffect(() => {
    if (navigation.state !== "idle" || !freshDeniedReply) return;
    lastDeniedReplyResponse.current = actionData;
    setDeniedReplyRefreshing(true);
    void revalidator.revalidate().finally(() => setDeniedReplyRefreshing(false));
  }, [navigation.state, freshDeniedReply, actionData, revalidator]);
  const closedReplyErrorActive = forumWriteError === "topicClosed"
    && (closedReplyResponseVersion === null || closedReplyResponseVersion === topic.closureVersion);
  const replyPublicationAllowed = canParticipate && !closedReplyErrorActive
    && !freshDeniedReply && !deniedReplyRefreshing;
  const headerSessionStamp = useHeaderAuthSessionStamp();
  // A document POST has route action data, not fetcher data. Keep its failure
  // only on the returned page; the loader still owns both confirmed states.
  const personalActionScope = JSON.stringify([location.key, topic.id, headerActorId, headerSessionStamp]);
  const [documentFailure, setDocumentFailure] = useState(() =>
    actionData && "error" in actionData && "operation" in actionData
      && (actionData.operation === "topicWatch" || actionData.operation === "topicBookmark")
      ? { result: actionData, scope: personalActionScope } : null);
  if (documentFailure && (documentFailure.result !== actionData || documentFailure.scope !== personalActionScope)) {
    setDocumentFailure(null);
  }
  const mountedTopicIdRef = useRef(topic.id);

  useEffect(() => {
    if (mountedTopicIdRef.current === topic.id) return;
    mountedTopicIdRef.current = topic.id;
    setReplyReady(false);
    setQuoteSelectionErrorPostId(null);
    setOpenMessageActionsPostId(null);
    replyPublicationRef.current = null;
    editPublicationRef.current = null;
    setEditingPostId(null);
    setEditingPostScope(null);
    setEditBaseRevisionId(null);
  }, [topic.id]);

  useEffect(() => {
    setReplyTarget(current => current?.scope === replyScope ? current : null);
    setReplyReady(false);
    if (replyPublicationRef.current?.scope !== replyScope) replyPublicationRef.current = null;
  }, [replyScope]);

  useEffect(() => {
    const requested = new URLSearchParams(location.search).get("editPost");
    if (requested && editablePostIds.includes(requested)
      && (editingPostId !== requested || editingPostScope !== editScope)) {
      releasingEdit.current = false;
      setEditBaseRevisionId(topic.posts.find((post): post is ForumVisibleThreadPost => post.kind !== "hidden" && post.id === requested)?.body.id ?? null);
      setEditReady(false);
      setEditingPostId(requested);
      setEditingPostScope(editScope);
    }
  }, [location.search, topic.id, editablePostIds, editScope]);

  function openPostEditor(postId: string, revisionId: string) {
    if (editingPostId === postId) { editEditorRef.current?.focus(); return; }
    if (dirtyEditor()) { setEditNavigationHeld(true); editEditorRef.current?.focus(); return; }
    releasingEdit.current = false;
    setEditNavigationHeld(false);
    setEditRecovery((current) => current ? { ...current, completedOperationId: undefined } : current);
    setEditBaseRevisionId(revisionId);
    setEditReady(false);
    setEditingPostId(postId);
    setEditingPostScope(editScope);
  }

  function closePostEditor(savedPostId?: string) {
    releasingEdit.current = true;
    setEditNavigationHeld(false);
    setEditRecovery((current) => current ? { ...current, completedOperationId: undefined } : current);
    if (savedPostId) editEditorRef.current?.resetAfterPublication();
    else editEditorRef.current?.cancelOperation();
    setEditingPostId(null);
    setEditingPostScope(null);
    setEditBaseRevisionId(null);
    setEditReady(false);
    if (savedPostId) {
      void navigate(forumPostPath(locale, topic.id, savedPostId), { replace: true, preventScrollReset: true });
      return;
    }
    const params = new URLSearchParams(location.search);
    if (!params.has("editPost")) return;
    params.delete("editPost");
    const search = params.toString();
    void navigate({
      pathname: location.pathname,
      search: search ? `?${search}` : "",
      hash: location.hash,
    }, { replace: true, preventScrollReset: true });
  }

  useEffect(() => {
    const submitted = editPublicationRef.current;
    if (!submitted || navigation.state !== "idle") return;
    editPublicationRef.current = null;
    if (submitted.scope !== editScope || editingPostScope !== editScope || submitted.postId !== editingPostId || !actionData
      || !("operation" in actionData) || actionData.operation !== "postEdit" || !("ok" in actionData)
      || actionData.ok !== true || actionData.topicId !== topic.id
      || actionData.postId !== submitted.postId || actionData.operationId !== submitted.operationId) return;
    closePostEditor(submitted.postId);
  }, [navigation.state, actionData, editScope, editingPostScope, editingPostId, topic.id]);

  useEffect(() => {
    if (
      navigation.state !== "submitting"
      || navigation.formData?.get("intent") !== "reply"
    ) return;
    if (replyPublicationRef.current?.scope === replyScope) return;
    const parent = navigation.formData.get("parentPostId");
    replyPublicationRef.current = {
      topicId: topic.id,
      scope: replyScope,
      parentPostId: typeof parent === "string" && parent ? parent : null,
      existingPostIds: new Set(topic.posts.map((post) => post.id)),
    };
  }, [navigation.state, navigation.formData, replyScope, topic.id, topic.posts]);

  useEffect(() => {
    const pending = replyPublicationRef.current;
    if (!pending) return;
    if (navigation.state === "loading" && navigation.formData?.get("intent") !== "reply") {
      // A later GET superseded the pending form; its anchor is not a reply receipt.
      replyPublicationRef.current = null;
      return;
    }
    if (navigation.state !== "idle") return;
    if (forumWriteError) {
      replyPublicationRef.current = null;
      return;
    }
    if (pending.scope !== replyScope || pending.topicId !== topic.id || !location.hash.startsWith("#post-")) return;
    let postId: string;
    try {
      postId = decodeURIComponent(location.hash.slice("#post-".length));
    } catch {
      return;
    }
    const published = topic.posts.find((post) => post.id === postId && post.kind !== "hidden");
    if (!postId || new URLSearchParams(location.search).get("post") !== postId
      || pending.existingPostIds.has(postId) || !published
      || published.kind === "hidden" || published.parentPostId !== pending.parentPostId
      || (headerActorId !== null && published.authorId !== headerActorId)) return;
    setReplyTarget(null);
    setQuoteSelectionErrorPostId(null);
    replyEditorRef.current?.resetAfterPublication();
    replyPublicationRef.current = null;
  }, [forumWriteError, headerActorId, location.hash, location.search, navigation.formData, navigation.state, replyScope, topic.id, topic.posts]);

  // Legacy external links only have a fragment, which SSR never receives.
  // Rewrite only an off-window post. New links always carry an SSR query.
  const legacyFragment = location.hash.startsWith("#post-") ? location.hash.slice(6) : null;
  let legacyTarget: string | null = null;
  if (threadWindow && legacyFragment && !new URLSearchParams(location.search).has("post")) {
    try {
      const candidate = decodeURIComponent(legacyFragment);
      if (candidate && candidate.length <= 1024 && !candidate.includes("\u0000")
        && !orderedPosts.some(post => post.id === candidate)) legacyTarget = candidate;
    } catch { /* An invalid fragment does not alter what this page displays. */ }
  }
  useEffect(() => {
    if (legacyTarget) {
      const params = new URLSearchParams(location.search);
      params.delete("before"); params.delete("after"); params.delete("replies"); params.delete("afterReply"); params.set("post", legacyTarget);
      void navigate({ pathname: location.pathname, search: "?" + params, hash: location.hash }, { replace: true });
    }
  }, [legacyTarget, location.pathname, location.search, location.hash, navigate]);

  const visiblePostIds = new Set(topic.posts.filter(post => post.kind !== "hidden").map(post => post.id));
  // Use the actually delivered main range, not the URL that selected it.
  // Anchors, pinned answers and extra direct replies can sit outside the page.
  const visibleReadRange = threadWindow?.pagePostIds.filter(id => visiblePostIds.has(id));
  const deliveredLatestPostId = canShowTopicPrivateSnapshot && topicReadState && !legacyTarget ? (threadWindow
    ? (topicReadState.firstUnreadPostId && threadWindow.pagePostIds.includes(topicReadState.firstUnreadPostId)
      ? visibleReadRange?.at(-1) : undefined)
    : topic.posts.at(-1)?.id) : undefined;

  const completedEditOperationId = editRecovery?.topicId === topic.id && editRecovery.post.id === editingPostId
    ? editRecovery.completedOperationId : undefined;
  const isEditSubmitting = navigation.state !== "idle"
    && (navigation.formData?.get("intent") === "editPost"
      || (navigation.state === "loading" && editPublicationRef.current !== null));
  const isReplySubmitting = navigation.state !== "idle"
    && (navigation.formData?.get("intent") === "reply"
      || (navigation.state === "loading" && replyPublicationRef.current !== null));

  async function copyMessageLink(postId: string) {
    const requestId = ++messageLinkRequestId.current;
    setMessageLinkFeedback(null);

    try {
      if (!navigator.clipboard?.writeText) throw new Error("Clipboard API unavailable");
      const permanentUrl = new URL(forumPostPath(locale, topic.id, postId), window.location.origin).href;
      await navigator.clipboard.writeText(permanentUrl);
      if (requestId === messageLinkRequestId.current) {
        setMessageLinkFeedback({ postId, state: "copied" });
      }
    } catch {
      if (requestId === messageLinkRequestId.current) {
        setMessageLinkFeedback({ postId, state: "error" });
      }
    }
  }


  useEffect(() => {
    if (!replyComposerOpen) document.querySelector<HTMLButtonElement>(".forum-composer-resume")?.focus();
    if (replyComposerOpen && replyNeedsFocusRef.current) {
      replyNeedsFocusRef.current = false;
      focusReplyForm();
    }
  }, [replyComposerOpen]);

  function focusReplyForm() {
    if (!replyComposerOpen) {
      replyNeedsFocusRef.current = true;
      setReplyComposerOpen(true);
      return;
    }
    replyEditorRef.current?.focus();
    const heading = document.getElementById("reply-heading");
    if (typeof heading?.scrollIntoView === "function") {
      heading.scrollIntoView({ block: "center", behavior: "smooth" });
    }
  }

  function targetReply(postId: string) {
    const ordinal = messageNumberById.get(postId);
    if (ordinal === undefined) return;
    setReplyTarget({ scope: replyScope, postId, ordinal });
    setQuoteSelectionErrorPostId(null);
    focusReplyForm();
  }

  function insertAttributedQuote(postId: string, content: string) {
    const source = topic.posts.find((post) => post.kind !== "hidden" && post.id === postId);
    const editor = replyEditorRef.current;
    const ordinal = messageNumberById.get(postId);
    if (!source || source.kind === "hidden" || !editor || ordinal === undefined) return;
    const permalink = forumPostPath(locale, topic.id, postId);
    const quote = attributedQuoteMarkdown({
      author: source.authorIdentityKind === "deleted" ? t("deletedUser") : source.authorName,
      messageNumber: ordinal,
      permalink,
      content,
    });
    setReplyTarget({ scope: replyScope, postId, ordinal });
    setQuoteSelectionErrorPostId(null);
    editor.insertQuote(quote);
    if (!replyComposerOpen) { replyNeedsFocusRef.current = true; setReplyComposerOpen(true); }
    const heading = document.getElementById("reply-heading");
    if (typeof heading?.scrollIntoView === "function") {
      heading.scrollIntoView({ block: "center", behavior: "smooth" });
    }
  }

  function quoteWholeMessage(postId: string) {
    const source = topic.posts.find((post) => post.kind !== "hidden" && post.id === postId);
    if (source && source.kind !== "hidden") insertAttributedQuote(postId, source.body.originalContent);
  }

  function quoteSelectedText(postId: string) {
    const postElement = document.getElementById(`post-${postId}`);
    const selection = window.getSelection();
    const range = selection && selection.rangeCount === 1 ? selection.getRangeAt(0) : null;

    // Both endpoints must belong to ONE rendered text version of this post.
    // The original's summary (including the translator's credit) is UI, not body text.
    const bodies = postElement?.querySelectorAll<HTMLElement>(
      "[data-message-body], details[open] > [data-original-message-body]",
    );
    const bodyElement = range && bodies && Array.from(bodies).find((body) =>
      body.contains(range.startContainer) && body.contains(range.endContainer));

    if (
      !bodyElement
      || !range
      || selection?.isCollapsed
      || [...bodyElement.querySelectorAll("button, summary, .forum-code-toolbar, [data-quote-clipped], .forum-markdown-spoiler:not([open]) > :not(summary)")]
        .some((folded) => range.intersectsNode(folded))
    ) {
      setQuoteSelectionErrorPostId(postId);
      return;
    }

    const selectedText = selection?.toString() ?? "";
    if (!selectedText.trim()) {
      setQuoteSelectionErrorPostId(postId);
      return;
    }
    insertAttributedQuote(postId, escapeSelectedQuoteMarkdown(selectedText));
  }
  const solutionLink = topic.bestAnswerPostId ? (
    <TopicPostNavigation className="topic-solution-link" href={postNavigationHref(topic.bestAnswerPostId)}>
      {t("goToSolution")}
    </TopicPostNavigation>
  ) : null;

  return (
    <ContentGenerationNavigationBoundary
      pageIdentity={JSON.stringify([locale, topic.id])}
      units={currentGenerationUnits}
    >
      <ForumShell locale={locale} variant="topic">
        {canShowTopicPrivateSnapshot && watchActorId && headerSessionStamp
          && readAdmission?.sessionStamp === headerSessionStamp &&
          <TopicReadMarker key={JSON.stringify([watchActorId, headerSessionStamp, topic.id])}
            actorId={watchActorId} sessionStamp={headerSessionStamp} windowKey={JSON.stringify(visibleReadRange ?? null)}
            postId={deliveredLatestPostId && visiblePostIds.has(deliveredLatestPostId) ? deliveredLatestPostId : undefined} />}
      {topicCancelNotice.unconfirmed && <p className="forum-write-alert" role="status">{t("editorAttachmentCancellationUnconfirmed")}</p>}
        <div className="topic-breadcrumb-row">
          <Breadcrumbs
            locale={locale}
            items={topic.section.id === HELP_SOLUTIONS_SERVICE_SECTION_ID
              ? [
                  { label: t("helpSolutionsHeading"), to: forumCategoryPath(locale, HELP_SOLUTIONS_CATEGORY_ID) },
                  { label: titlePresentation.content, lang: titlePresentation.contentLocale, dir: titlePresentation.contentDirection },
                ]
              : [
                  { label: topic.section.category.name, to: forumCategoryPath(locale, topic.section.category.id) },
                  { label: topic.section.name, to: forumSectionPath(locale, topic.section.id) },
                  { label: titlePresentation.content, lang: titlePresentation.contentLocale, dir: titlePresentation.contentDirection },
                ]}
          />

          {(selectableBestAnswerPosts.length > 0 || canUseAdminPanel || canManageVisibility || canMoveTopic) ? (
            <div className="topic-breadcrumb-actions">
              {selectableBestAnswerPosts.length > 0 ? (
                <details className="topic-best-answer-tools" ref={bestAnswerMenu}>
                  <summary>{t("selectBestAnswer")}</summary>
                  <div className="topic-best-answer-panel">
                    {selectableBestAnswerPosts.map((post) => (
                      <Form method="post" className="solution-form topic-best-answer-form" key={post.id}
                        onSubmit={event => {
                          if (event.defaultPrevented) return;
                          attemptedBestAnswer.current = { scope: replyScope, postId: post.id, locationKey: location.key };
                        }}>
                        <input type="hidden" name="intent" value="selectBestAnswer" />
                        <input type="hidden" name="operationScope" value="own" />
                        <input type="hidden" name="postId" value={post.id} />
                        <button type="submit">{t("postNumber", { number: messageNumberById.get(post.id)! })}</button>
                      </Form>
                    ))}
                  </div>
                </details>
              ) : null}

              {canShowTopicPrivateSnapshot && (canUseAdminPanel || canManageVisibility || canMoveTopic) ? (
                <TopicQuickActions locale={locale} topic={topic} actorId={watchActorId}
                  postCandidates={moderatorBestAnswerCandidates}
                  canManagePin={canManagePin} canManageClosure={canManageClosure}
                  canManageVisibility={canManageVisibility} canMoveTopic={canMoveTopic}
                  canManageAnySolution={canManageAnySolution} canManageHelpDuplicate={canManageHelpDuplicate}
                  canCorrectAnySourceLocale={canCorrectAnySourceLocale} canModerateHelpSolution={canModerateHelpSolution}
                  pendingDuplicateAppeal={pendingDuplicateAppeal}/>

              ) : null}
            </div>
          ) : null}
        </div>

        {ownBestAnswerReplacementUnavailable && canShowTopicPrivateSnapshot
          ? <p className="topic-page-alert">{t("bestAnswerReplacementUnavailable")}</p> : null}
        {canSubmitComplaint && canShowTopicPrivateSnapshot && watchActorId && (
          <ComplaintSubmissionForm key={JSON.stringify([watchActorId, topic.id])} accountId={watchActorId} locale={locale} topicId={topic.id} revisionId={topic.title.id} />
        )}
        {correctionError && <p className="topic-page-alert" role="alert">{t(`sourceLocaleCorrectionError_${correctionError}`)}</p>}
        {forumWriteError && (forumWriteError !== "topicClosed" || closedReplyErrorActive) && <p className="topic-page-alert" role="alert">{t(forumWriteError === "conflict" && actionData && (
          ("operation" in actionData && actionData.operation === "postEdit")
          || ("intent" in actionData && actionData.intent === "editPost"))
          ? "postEditConflict" : `forumWriteError_${forumWriteError}`)}</p>}

        {topic.isClosed ? (
          <div className="topic-closed-notice" role="status">
            <strong>{t("topicClosedStatus")}</strong>
            <span>{t("topicClosedNotice")}</span>
          </div>
        ) : null}

        {topic.duplicateOf ? (
          <section className="help-duplicate-notice" aria-label={t("helpDuplicateBadge")}>
            <div className="help-duplicate-notice-main">
              <strong>{t("helpDuplicateBadge")}</strong>
              <span>
                {t("helpDuplicateOf")}{" "}
                {topic.duplicateOf.unavailable
                  ? <span>{t("helpDuplicateOriginalUnavailable")}</span>
                  : <Link to={forumTopicPath(locale, topic.duplicateOf.id)} dir="auto">
                      {topic.duplicateOf.title}
                    </Link>}
              </span>
              {canShowTopicPrivateSnapshot && canManageHelpDuplicate && topic.duplicateDisputed ? (
                <span className="help-duplicate-disputed-badge">{t("helpDuplicateDisputed")}</span>
              ) : null}
            </div>

            {canShowTopicPrivateSnapshot && canManageHelpDuplicate && pendingDuplicateAppeal ? (
              <div className="help-duplicate-appeal-pending help-duplicate-appeal-moderator-message">
                <strong>{t("helpDuplicateAppealReviewHeading")}</strong>
                <span>{t("startedBy", { author: topic.authorIdentityKind === "deleted" ? t("deletedUser") : topic.authorName })}</span>
                <p>{pendingDuplicateAppeal.explanation}</p>
              </div>
            ) : null}

            {canShowTopicPrivateSnapshot && isTopicAuthor ? (
              topic.duplicateDisputed ? (
                <div className="help-duplicate-appeal-pending">
                  <strong>{t("helpDuplicateAppealPending")}</strong>
                  {pendingDuplicateAppeal ? <p>{pendingDuplicateAppeal.explanation}</p> : null}
                </div>
              ) : (
                <Form method="post" className="help-duplicate-appeal-form">
                  <input type="hidden" name="intent" value="appealHelpDuplicate" />
                  <input type="hidden" name="expectedRelationshipId" value={appealExpectedRelationshipId ?? ""} />
                  <label>
                    {t("helpDuplicateAppealExplanationLabel")}
                    <textarea name="explanation" required maxLength={1000} rows={3} />
                  </label>
                  <button type="submit">{t("helpDuplicateAppealSubmit")}</button>
                </Form>
              )
            ) : null}
          </section>
        ) : null}

        {promptedBestAnswerPostId && (
          <section id="solution-confirmation" ref={solutionConfirmation} tabIndex={-1}
            className="solution-confirmation" aria-label={t("problemSolvedPrompt")}>
            <strong>{t("problemSolvedPrompt")}</strong>
            <div className="solution-confirmation-actions">
              <Form method="post" className="solution-form">
                <input type="hidden" name="intent" value="markSolved" />
                <input type="hidden" name="operationScope" value="own" />
                <button type="submit">{t("problemSolvedYes")}</button>
              </Form>
              <Link
                className="solution-confirmation-dismiss"
                to={forumPostPath(locale, topic.id, promptedBestAnswerPostId)}
              >
                {t("problemSolvedNo")}
              </Link>
            </div>
          </section>
        )}

        {/* These topic controls keep their fetchers when the first post is hidden or restored. */}
        {documentFailure && (
          <p className="forum-write-alert" role="alert">
            {t(`forumWriteError_${documentFailure.result.error}`)}{" "}
            {t(documentFailure.result.operation === "topicWatch" ? "topicWatchVerify" : "topicBookmarkVerify")}{" "}
            <Link to={location.pathname + location.search + location.hash}>
              {t(documentFailure.result.operation === "topicWatch" ? "topicWatchRefresh" : "topicBookmarkRefresh")}
            </Link>
          </p>
        )}
        {originalPost && headerActorId ? (
          <div className="topic-personal-controls" onSubmitCapture={documentFailure ? () => setDocumentFailure(null) : undefined}>
            {headerActorId && headerActorId === watchActorId && topicWatchState &&
              <TopicWatchControl key={JSON.stringify(["watch", topic.id, headerActorId])}
                topicId={topic.id} actorId={headerActorId} locale={locale} state={topicWatchState} />}
            {headerActorId && headerActorId === bookmarkActorId && topicBookmarkState &&
              <TopicBookmarkControl key={JSON.stringify(["bookmark", topic.id, headerActorId])}
                topicId={topic.id} actorId={headerActorId} locale={locale} state={topicBookmarkState} />}
            {headerActorId && headerActorId === muteActorId && topicMuteState &&
              <PersonalFilterControl key={JSON.stringify(["topic", topic.id, headerActorId])}
                kind="topic" targetId={topic.id} actorId={headerActorId} locale={locale} state={topicMuteState} />}
          </div>
        ) : null}

        {threadWindow && (threadWindow.previous || threadWindow.next) ? (
          <nav aria-label={t("attentionCasePagination")} className="attention-case-pagination">
            {threadWindow.previous ? <Link rel="prev" to={pageHref("before", threadWindow.previous)}>{t("attentionCasePrevious")}</Link> : null}
            {threadWindow.next ? <Link rel="next" to={pageHref("after", threadWindow.next)}>{t("attentionCaseNext")}</Link> : null}
          </nav>
        ) : null}
        {orderedPosts.length === 0 ? (
          <div className="topic-empty">
            <EmptyState>{t("postsEmpty")}</EmptyState>
          </div>
        ) : (
          <ol className="post-list topic-message-list">
            {orderedPosts.map((post) => {
              const messageNumber = messageNumberById.get(post.id)!;
              const isOriginalQuestion = post.id === originalPost?.id;
              const isBestAnswer = topic.bestAnswerPostId === post.id;
              if (post.kind === "hidden") {
                const parentNumber = post.parentPostId ? messageNumberById.get(post.parentPostId) : undefined;
                const replyIds = inlineReplyIds(post.id);
                return (
                  <li id={`post-${post.id}`} key={post.id}
                    className="forum-post topic-message moderation-hidden-post"
                    data-moderation-hidden-post>
                    <header className="topic-message-author">
                      {isOriginalQuestion && topic.isPinned && (
                        <span className="topic-message-author-statuses">
                          <strong className="pinned-topic-badge">{t("pinnedHeading")}</strong>
                        </span>
                      )}
                      <TopicPostNavigation className="topic-message-anchor topic-message-author-number"
                        href={postNavigationHref(post.id)}>
                        {t("postNumber", { number: messageNumber })}
                      </TopicPostNavigation>
                    </header>
                    {isOriginalQuestion && (
                      <div className="topic-question-heading">
                        <div className="topic-question-heading-main">
                          <TopicTitlePresentation presentation={titlePresentation} />
                        </div>
                        {bestAnswerPost && bestAnswerPost.kind !== "hidden" ? solutionLink : null}
                      </div>
                    )}
                    <div className="topic-message-body topic-message-filtered" role="note">
                      <p>{t("moderationHiddenPostNotice")}</p>
                    </div>
                    {canOpenHiddenInspection ? (
                      <p className="topic-message-private-inspection">
                        <Link to={hiddenInspectionPath(locale,
                          {kind:"post",topicId:topic.id,postId:post.id},routing)}
                          aria-label={t("adminHiddenInspectorOpen") + ": " + t("postNumber", {number:messageNumber})}>
                          {t("adminHiddenInspectorOpen")}
                        </Link>
                      </p>
                    ) : null}
                    <div className="topic-message-footer">
                      <div className="topic-message-relations">
                        {parentNumber !== undefined && (
                          <TopicPostNavigation href={postNavigationHref(post.parentPostId!)}>
                            {t("replyToMessageNumberCompact", { number: parentNumber })}
                          </TopicPostNavigation>
                        )}
                        {additionalReplyLinks(post.id)}
                        {replyIds.map((id) => (
                          <TopicPostNavigation key={id} href={postNavigationHref(id)}>
                            {t("postNumber", { number: messageNumberById.get(id)! })}
                          </TopicPostNavigation>
                        ))}
                      </div>
                    </div>
                  </li>
                );
              }
              const generationUnit = generationByContentId.get(post.id);
              const messageLinkState =
                messageLinkFeedback?.postId === post.id ? messageLinkFeedback.state : null;
              const parentMessageNumber =
                post.parentPostId ? messageNumberById.get(post.parentPostId) : undefined;
              const directReplyIds = inlineReplyIds(post.id);
              const postPresentation = presentedPosts.get(post.id)!;
              const isBlockedAuthor = blockedAuthorSet.has(post.authorId);
              const isRevealed = !blockSnapshotIsStale && revealedBlockedPosts.scope === blockScope
                && revealedBlockedPosts.posts.get(post.id) === post.authorId;
              const postCollapsed = blockSnapshotIsStale || (isBlockedAuthor && !isRevealed);
              // Recovery only replaces a presentation for a different revision.
              // A conflict can also concern attachments, without changing the body.
              const recoveryNeedsOriginal = recoveredPost?.id === post.id && postPresentation.revisionId !== post.body.id;
              const showsTranslation = !recoveryNeedsOriginal && postPresentation.selected === "translation";
              const inlineAttachments = postCollapsed ? [] : (post.attachments ?? []).map((attachment) => ({
                ...attachment,
                url: `/api/attachments/file/${encodeURIComponent(attachment.id)}?post=${encodeURIComponent(post.id)}`,
              }));
              const outdatedReason = post.solutionModerationStatus === "outdated"
                ? post.solutionOutdatedReasonKind === "best-answer-replaced"
                  ? t("helpSolutionOutdatedReasonBestAnswerReplaced")
                  : post.solutionOutdatedReason
                : null;

              return (
                <li
                  id={`post-${post.id}`}
                  className={[
                    "forum-post",
                    "topic-message",
                    isOriginalQuestion ? "original-question" : "",
                    isBestAnswer ? "best-answer" : "",
                  ].filter(Boolean).join(" ")}
                  key={post.id}
                >
                  <header className="topic-message-author">
                    <Link className="topic-message-profile-link" to={forumProfilePath(locale, post.authorId)}>
                      <ForumAvatar name={post.authorIdentityKind === "deleted" ? t("deletedUser") : post.authorName} image={post.authorIdentityKind === "deleted" ? null : post.authorImage} className="topic-message-avatar" />
                      <span className="topic-message-author-copy"><strong dir="auto">{post.authorIdentityKind === "deleted" ? t("deletedUser") : post.authorName}</strong></span>
                    </Link>
                    <span className="topic-message-author-statuses">
                      {isOriginalQuestion && (
                        <strong className="original-question-label">{t("originalQuestion")}</strong>
                      )}
                      {isOriginalQuestion && topic.isPinned && (
                        <strong className="pinned-topic-badge">{t("pinnedHeading")}</strong>
                      )}
                      {isOriginalQuestion && topic.isSolved && (
                        <strong className="solved-badge">{t("solved")}</strong>
                      )}
                      {isBestAnswer && (
                        <strong className="best-answer-label">{t("bestAnswer")}</strong>
                      )}
                      {canShowTopicPrivateSnapshot && canModerateHelpSolution && post.solutionModerationStatus === "needs-review" && (
                        <strong className="solution-moderation-badge is-needs-review">{t("helpSolutionNeedsReview")}</strong>
                      )}
                      {post.solutionModerationStatus === "outdated" && (
                        <strong className="solution-moderation-badge is-outdated">{t("helpSolutionOutdated")}</strong>
                      )}
                    </span>
                    <TopicPostNavigation
                      className="topic-message-anchor topic-message-author-number"
                      href={postNavigationHref(post.id)}
                    >
                      {t("postNumber", { number: messageNumber })}
                    </TopicPostNavigation>
                  </header>

                  <div className="forum-post-content">
                    <div className="topic-message-mobile-head">
                      {parentMessageNumber !== undefined && (
                        <TopicPostNavigation
                          className="topic-message-mobile-parent-link"
                          href={postNavigationHref(post.parentPostId!)}
                        >
                          {t("replyToMessageNumberCompact", { number: parentMessageNumber })}
                        </TopicPostNavigation>
                      )}
                      <div className="topic-message-mobile-actions">
                        <button
                          type="button"
                          className="topic-message-mobile-actions-toggle"
                          aria-expanded={openMessageActionsPostId === post.id}
                          aria-controls={`message-actions-${post.id}`}
                          onClick={() => {
                            setOpenMessageActionsPostId((current) => current === post.id ? null : post.id);
                          }}
                        >
                          <span>{t("messageActions")}</span>
                          <span aria-hidden="true">{openMessageActionsPostId === post.id ? "⌃" : "⌄"}</span>
                        </button>
                        {openMessageActionsPostId === post.id && (
                          <div
                            id={`message-actions-${post.id}`}
                            className="topic-message-mobile-actions-menu"
                          >
                            {canParticipate && (
                              <button type="button" onClick={() => targetReply(post.id)}>
                                {t("replyToMessage")}
                              </button>
                            )}
                            {canParticipate && !postCollapsed && (
                              <button type="button" onClick={() => quoteWholeMessage(post.id)}>
                                {t("quoteWholeMessage")}
                              </button>
                            )}
                            {canParticipate && !postCollapsed && (
                              <button type="button" onClick={() => quoteSelectedText(post.id)}>
                                {t("quoteSelectedText")}
                              </button>
                            )}
                            <button type="button" onClick={() => void copyMessageLink(post.id)}>
                              {t("copyMessageLink")}
                            </button>
                            {editablePostIds.includes(post.id) && (
                              <button type="button" onClick={() => openPostEditor(post.id, post.body.id)}>
                                {t("postEdit")}
                              </button>
                            )}
                            {quoteSelectionErrorPostId === post.id && (
                              <span className="topic-message-mobile-action-feedback" role="status" aria-live="polite">
                                {t("quoteSelectionRequired")}
                              </span>
                            )}
                            {messageLinkState && (
                              <span
                                className={messageLinkState === "error"
                                  ? "topic-message-mobile-action-feedback is-error"
                                  : "topic-message-mobile-action-feedback"}
                                role="status"
                                aria-live="polite"
                              >
                                {t(messageLinkState === "copied" ? "messageLinkCopied" : "messageLinkCopyFailed")}
                              </span>
                            )}
                          </div>
                        )}
                      </div>
                    </div>

                    {isOriginalQuestion ? (
                      <div className="topic-question-heading">
                        <div className="topic-question-heading-main">
                          <TopicTitlePresentation presentation={titlePresentation} />
                          {headerActorId && <TopicTitleEditor
                            key={JSON.stringify([topic.id, headerActorId])}
                            topicId={topic.id} actorId={headerActorId} locale={locale}
                            title={topic.title} canEdit={canEditOwnTitle}
                          />}
                          {titleGenerationUnit && (
                            <div className="topic-generation-status">
                              <ContentGenerationUnitStatus unit={titleGenerationUnit} />
                            </div>
                          )}
                          {topic.tags.length > 0 ? (
                            <nav className="topic-tag-list topic-question-tags" aria-label={t("topicTagsLabel")}>
                              {topic.tags.map((tag) => (
                                <Link className="topic-tag" key={tag.key} to={forumTagPath(locale, tag.key)}>#{tag.name}</Link>
                              ))}
                            </nav>
                          ) : null}
                        </div>

                        {solutionLink}
                      </div>
                    ) : null}

                    {postCollapsed ? (
                      <div className="topic-message-body topic-message-filtered" role="note" data-filtered-post>
                        <p>{t(blockSnapshotIsStale ? "personalFiltersRefreshing" : "blockedPostNotice")}</p>
                        {!blockSnapshotIsStale && (
                          <button type="button" onClick={() => setRevealedBlockedPosts(current => ({
                            scope: blockScope, posts: new Map(current.scope === blockScope ? current.posts : []).set(post.id, post.authorId),
                          }))}>{t("blockedPostReveal")}</button>
                        )}
                      </div>
                    ) : (
                    <div
                      data-message-body
                      className={showsTranslation
                        ? "topic-message-body has-translation"
                        : "topic-message-body"}
                    >
                      <ForumInlineAttachmentProvider attachments={inlineAttachments}>
                        <PostBodyContent presentation={recoveryNeedsOriginal ? {
                          ...postPresentation, selected: "original", content: post.body.originalContent,
                          originalContent: post.body.originalContent,
                          contentLocale: post.body.sourceLocale === "und" ? undefined : post.body.sourceLocale,
                          originalLocale: post.body.sourceLocale === "und" ? undefined : post.body.sourceLocale,
                          contentDirection: "auto", originalDirection: "auto",
                        } : postPresentation} />
                      </ForumInlineAttachmentProvider>
                    </div>
                    )}

                    {!postCollapsed && post.editedAt ? (
                      <small className="topic-message-edited">
                        {t("postEditedAt", { date: new Date(post.editedAt).toLocaleString(locale, { timeZone: "UTC" }) })}
                      </small>
                    ) : null}

                    {!postCollapsed && editingPostId === post.id && editingPostScope === editScope ? (
                      <Form method="post" className="forum-write-form topic-post-edit-form" {...topicEditorActivity}
                        onSubmit={event => {
                          if (event.defaultPrevented) return;
                          if (!editablePostIds.includes(post.id) || editingPostScope !== editScope) {
                            event.preventDefault();
                            return;
                          }
                          const operationId = new FormData(event.currentTarget).get("editorOperationId");
                          if (typeof operationId === "string" && operationId) {
                            editPublicationRef.current = { postId: post.id, operationId, scope: editScope };
                          }
                        }}
                        aria-label={t("postEditHeading")} aria-busy={isEditSubmitting}>
                        <input type="hidden" name="postId" value={post.id} />
                        <input type="hidden" name="expectedRevisionId" value={editBaseRevisionId ?? ""} />
                        <input type="hidden" name="editResponse" value="receipt" />
                        <h3>{t("postEditHeading")}</h3>
                        {editNavigationHeld ? <p role="status">{t("postEditHeading")}: {t("postEditSave")} / {t("postEditCancel")}</p> : null}
                        <MarkdownEditor
                          key={post.id}
                          ref={editEditorRef}
                          id={"edit-post-" + post.id}
                          name="body"
                          rows={8}
                          defaultValue={post.body.originalContent}
                          initialPublishedRevisionId={post.body.id}
                          editorContextKey={`post:${post.id}:edit`}
                          editorLocale={locale}
                          allowAttachmentUploads={canUploadAttachments}
                          onAttachmentCancellation={topicCancelNotice.track}
                          publicationIntent="editPost"
                          publicationPending={isEditSubmitting}
                          publicationDisabled={!editablePostIds.includes(post.id)}
                          onPublicationReadyChange={setEditReady}
                          actions={<>
                            <button type="button" disabled={isEditSubmitting} onClick={() => closePostEditor()}>{t("postEditCancel")}</button>
                            <button type="submit" name="intent" value="editPost"
                              disabled={!editReady || isEditSubmitting || !editablePostIds.includes(post.id) || !!completedEditOperationId || editBaseRevisionId !== post.body.id}>{t("postEditSave")}</button>
                          </>}
                          disabled={isEditSubmitting}
                          existingInlineAttachments={(post.attachments ?? []).map((attachment) => ({
                            ...attachment,
                            url: `/api/attachments/file/${encodeURIComponent(attachment.id)}?post=${encodeURIComponent(post.id)}`,
                          }))}
                        />
                        {editBaseRevisionId !== post.body.id || completedEditOperationId ? (
                          <div className="topic-page-alert" role="alert">
                            <p>{t(editBaseRevisionId ? "postEditRevisionChanged" : "postEditRevisionUnknown")}</p>
                            <button type="button" disabled={isEditSubmitting} onClick={() => {
                              if (editEditorRef.current?.rebasePublishedAttachments(completedEditOperationId)) {
                                setEditBaseRevisionId(post.body.id);
                                setEditRecovery((current) => current ? { ...current, completedOperationId: undefined } : current);
                              }
                            }}>{t("postEditAcceptCurrentRevision")}</button>
                          </div>
                        ) : null}
                      </Form>
                    ) : null}

                    {!postCollapsed && post.attachments && post.attachments.length > 0 ? (
                      <div className="topic-message-attachments" aria-label={t("editorAttachments")}>
                        {post.attachments.map((attachment) => (
                          <ForumAttachmentDisplay key={attachment.id} attachment={attachment}
                            url={`/api/attachments/file/${encodeURIComponent(attachment.id)}?post=${encodeURIComponent(post.id)}`} />
                        ))}
                      </div>
                    ) : null}

                    {!postCollapsed && generationUnit && (
                      <div className="message-generation-status">
                        <ContentGenerationUnitStatus unit={generationUnit} />
                      </div>
                    )}

                    <div className="topic-message-footer">
                      <div className="topic-message-relations">
                        {parentMessageNumber !== undefined && (
                          <TopicPostNavigation
                            className="topic-message-parent-link"
                            href={postNavigationHref(post.parentPostId!)}
                          >
                            {t("replyToMessageNumberCompact", { number: parentMessageNumber })}
                          </TopicPostNavigation>
                        )}
                        <TopicPostNavigation
                          className="topic-message-mobile-number"
                          href={postNavigationHref(post.id)}
                          aria-label={t("postNumber", { number: messageNumber })}
                        >
                          #{messageNumber}
                        </TopicPostNavigation>
                        {additionalReplyLinks(post.id)}
                        {directReplyIds.length > 0 && (
                          <nav className="topic-message-direct-replies" aria-label={t("directReplies")}>
                            <span className="topic-message-direct-replies-label-desktop">{t("directReplies")}:</span>
                            <span className="topic-message-direct-replies-label-mobile">{t("directRepliesCompact")}</span>
                            {directReplyIds.map((replyId) => (
                              <TopicPostNavigation key={replyId} href={postNavigationHref(replyId)}>
                                #{messageNumberById.get(replyId)}
                              </TopicPostNavigation>
                            ))}
                          </nav>
                        )}
                      </div>

                      {!postCollapsed && showsTranslation && (
                        <ForumInlineAttachmentProvider attachments={inlineAttachments}>
                          <PostBodyTranslationControls presentation={postPresentation} />
                        </ForumInlineAttachmentProvider>
                      )}
                      <MessageQuickActions locale={locale} topicId={topic.id} postId={post.id}
                        revisionId={post.body.id} sourceLocale={post.body.sourceLocale}
                        actorId={watchActorId} canHideVisibility={canManageVisibility}
                        visibilityVersion={post.visibilityVersion}
                        canCorrectAnySourceLocale={canCorrectAnySourceLocale}
                        canCorrectOwnSourceLocale={canShowTopicPrivateSnapshot && !canCorrectAnySourceLocale
                          && correctablePostIds.includes(post.id)}
                        canReadPostHistory={canReadPostHistory}/>
                      <div className="topic-message-desktop-actions">
                        <MessagePermalinkControl
                          postId={post.id}
                          messageNumber={messageNumber}
                          feedback={messageLinkFeedback}
                          onCopy={copyMessageLink}
                        />
                        {editablePostIds.includes(post.id) && (
                          <button type="button" onClick={() => openPostEditor(post.id, post.body.id)}>
                            {t("postEdit")}
                          </button>
                        )}
                        {canParticipate && (
                          <div className="topic-message-participation">
                            <div className="topic-message-participation-actions">
                              {!postCollapsed && (
                                <>
                                  <button type="button" onClick={() => quoteWholeMessage(post.id)}>
                                    {t("quoteWholeMessage")}
                                  </button>
                                  <button type="button" onClick={() => quoteSelectedText(post.id)}>
                                    {t("quoteSelectedText")}
                                  </button>
                                </>
                              )}
                              <button type="button" onClick={() => targetReply(post.id)}>
                                {t("replyToMessage")}
                              </button>
                            </div>
                            {quoteSelectionErrorPostId === post.id && (
                              <span className="topic-message-quote-feedback" role="status" aria-live="polite">
                                {t("quoteSelectionRequired")}
                              </span>
                            )}
                          </div>
                        )}
                      </div>
                    </div>

                    {isOriginalQuestion && canShowOwnTopicTools ? (
                      <details className="secondary-tools message-secondary-tools topic-question-tools">
                        <summary>{t("topicTools")}</summary>
                        <div className="secondary-tools-panel">
                          {canManageSolution && !canManageAnySolution && !topic.isSolved ? (
                            <Form method="post" className="solution-form secondary-tools-form">
                              <input type="hidden" name="intent" value="markSolved" />
                              <input type="hidden" name="operationScope" value="own" />
                              <button type="submit">{t("markSolved")}</button>
                            </Form>
                          ) : null}

                          {canCorrectTitleSourceLocale && !canCorrectAnySourceLocale ? (
                            <Form method="post" className="source-locale-form secondary-tools-form">
                              <input type="hidden" name="intent" value="correctTitleSourceLocale" />
                              <input type="hidden" name="operationScope" value="own" />
                              <input type="hidden" name="expectedRevisionId" value={topic.title.id} />
                              <p>{t("sourceLocaleCurrent", { locale: topic.title.sourceLocale })}</p>
                              <label>
                                {t("sourceLocaleCorrectionInput")}
                                <input
                                  name="sourceLocale"
                                  required
                                  defaultValue={topic.title.sourceLocale === "und" ? "" : topic.title.sourceLocale}
                                  autoComplete="off"
                                />
                              </label>
                              <button type="submit">{t("sourceLocaleCorrectionSubmit")}</button>
                            </Form>
                          ) : null}
                        </div>
                      </details>
                    ) : null}

                    {canSubmitComplaint && canShowTopicPrivateSnapshot && watchActorId && (
                      <ComplaintSubmissionForm key={JSON.stringify([watchActorId, topic.id, post.id])} accountId={watchActorId} locale={locale} topicId={topic.id} postId={post.id} revisionId={post.body.id} />
                    )}
                    {outdatedReason ? (
                      <div className="solution-outdated-reason">
                        <strong>{t("helpSolutionOutdatedReasonLabel")}</strong>
                        <span dir="auto">{outdatedReason}</span>
                      </div>
                    ) : null}
                  </div>
                </li>
              );
            })}
          </ol>
        )}

        {canParticipate && !replyComposerOpen ? (
          <button type="button" className="forum-composer-resume" onClick={focusReplyForm}>{t("replyHeading")}</button>
        ) : null}
        {replyEditorMounted && (
          <Form
            hidden={!replyComposerOpen}
            method="post"
            className="forum-write-form topic-reply-form"
            {...topicEditorActivity}
            aria-labelledby="reply-heading"
            aria-busy={isReplySubmitting}
            onSubmit={event => {
              if (!replyPublicationAllowed) { event.preventDefault(); return; }
              // Capture intent before a fast 403 can skip the submitting render.
              replyPublicationRef.current = {
                topicId: topic.id,
                scope: replyScope,
                parentPostId: activeReplyTarget?.postId ?? null,
                existingPostIds: new Set(topic.posts.map(post => post.id)),
              };
            }}
          >
            <input type="hidden" name="intent" value="reply" />
            {activeReplyTarget && <input type="hidden" name="parentPostId" value={activeReplyTarget.postId} />}

            <header className="forum-write-header">
              <div>
                <p className="eyebrow">{t("authoringLabel")}</p>
                <h2 id="reply-heading">{t("replyHeading")}</h2>
              </div>
              <p>{t("replyHelp")}</p>
            </header>

            {activeReplyTarget && (
              <div className="reply-target-banner">
                <span>{t("replyingToMessage", { number: messageNumberById.get(activeReplyTarget.postId) ?? activeReplyTarget.ordinal })}</span>
                <button
                  type="button"
                  onClick={() => {
                    setReplyTarget(null);
                    setQuoteSelectionErrorPostId(null);
                    replyEditorRef.current?.focus();
                  }}
                >
                  {t("clearReplyTarget")}
                </button>
              </div>
            )}

            {!replyPublicationAllowed ? (
              <p className="topic-reply-paused" role="status">{t(topic.isClosed ? "topicReplyPaused" : "topicReplyUnavailable")}</p>
            ) : null}
            <div className="forum-write-fields">
              <div className="forum-write-field">
                <label htmlFor="reply-body">{t("replyBodyLabel")}</label>
                <MarkdownEditor
                  key={replyScope}
                  ref={replyEditorRef}
                  id="reply-body"
                  editorContextKey={`topic:${topic.id}:reply`} editorLocale={locale}
                  clipboardTargetKey={activeReplyTarget?.postId ?? null}
                  onAttachmentCancellation={topicCancelNotice.track}
                  allowAttachmentUploads={canUploadAttachments && !freshDeniedReply && !deniedReplyRefreshing}
                  publicationIntent="reply"
                  publicationPending={isReplySubmitting}
                  publicationDisabled={!replyPublicationAllowed}
                  onPublicationReadyChange={setReplyReady}
                  actions={<>
                    <button type="button" disabled={isReplySubmitting} onClick={() => {
                      replyEditorRef.current?.cancelOperation();
                      replyPublicationRef.current = null;
                      setReplyTarget(null);
                      setQuoteSelectionErrorPostId(null);
                      setReplyComposerOpen(false);
                    }}>{t("postEditCancel")}</button>
                    <button type="submit" disabled={isReplySubmitting || !replyReady || !replyPublicationAllowed}>
                      {t(isReplySubmitting ? "replySubmitting" : "replySubmit")}
                    </button>
                  </>}
                  name="body"
                  rows={8}
                  disabled={isReplySubmitting}
                  describedBy="reply-body-help"
                />
                <small id="reply-body-help">{t("messageBodyHelp")}</small>
              </div>
            </div>

          </Form>
        )}
      </ForumShell>
    </ContentGenerationNavigationBoundary>
  );
}
