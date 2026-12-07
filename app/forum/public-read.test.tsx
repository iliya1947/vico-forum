import "@testing-library/jest-dom/vitest";
import type { ComponentType } from "react";
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { I18nextProvider } from "react-i18next";
import { RouterContextProvider, RouterProvider, createMemoryRouter, data, matchRoutes, redirect } from "react-router";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { ForumCategoryPage, ForumPopularPage, ForumReader, ForumSearchResult, ForumSectionPage, ForumTagPage, ForumUnreadTopicSummary, ForumTopicPage, ForumUnansweredTopicSummary } from "../../db/forum-repository";
import { ForumStorageUnavailableError } from "../../db/hyperdrive-forum";
import {
  HELP_SOLUTIONS_CATEGORY_ID,
  HELP_SOLUTIONS_SERVICE_SECTION_ID,
} from "../../db/forum-identifiers";
import { authSessionContext } from "../auth/request-context";
import { HeaderAuthProvider, type HeaderAuthUser } from "../auth/auth-controls";
import { authClientActions } from "../auth/auth-client";
import { complaintQueueContext } from "../complaints/queue-context";
import {complaintAppealContext} from "../complaints/appeal-context";
import { authorizationContext } from "../authorization/request-context";
import { userMeasureContext } from "../measures/request-context";
import { canonicalEnglishCatalog } from "../localization/catalog";
import { createTranslationRuntime } from "../localization/runtime";
import { ContentTranslationPresentationService, type ContentTranslationPresentation } from "../localization/content-translation-presentation";
import type { StoredContentTranslation } from "../localization/content-translation";
import { localeRegistry } from "../localization/registry";
import {
  contentTranslationPresentationContext,
  contentGenerationActionContext,
  contentGenerationStatusReaderContext,
  localeContext,
  registryLoaderContext,
} from "../localization/request-context";
import CategoryRoute, { loader as rawCategoryLoader, headers as categoryHeaders } from "../routes/category";
async function categoryLoader(args: Parameters<typeof rawCategoryLoader>[0]) {
  return (await rawCategoryLoader(args)).data;
}
import AttentionRoute, { loader as attentionLoader, action as attentionAction } from "../routes/attention";
import Home, { loader as homeLoader } from "../routes/home";
import PopularRoute, { loader as rawPopularLoader, headers as popularHeaders, meta as popularMeta } from "../routes/popular";
async function popularLoader(args: Parameters<typeof rawPopularLoader>[0]) {
  return (await rawPopularLoader(args)).data;
}
import SearchRoute, { loader as rawSearchLoader, headers as searchHeaders, meta as searchMeta } from "../routes/search";
async function searchLoader(args: Parameters<typeof rawSearchLoader>[0]) {
  return (await rawSearchLoader(args)).data;
}
import TagsRoute, { loader as rawTagsLoader, headers as tagsHeaders, meta as tagsMeta } from "../routes/tags";
async function tagsLoader(args: Parameters<typeof rawTagsLoader>[0]) {
  return (await rawTagsLoader(args)).data;
}
import TagRoute, { loader as rawTagLoader, headers as tagHeaders, meta as tagMeta } from "../routes/tag";
async function tagLoader(args: Parameters<typeof rawTagLoader>[0]) {
  return (await rawTagLoader(args)).data;
}
import UnansweredRoute, { loader as rawUnansweredLoader, headers as unansweredHeaders, meta as unansweredMeta } from "../routes/unanswered";
async function unansweredLoader(args: Parameters<typeof rawUnansweredLoader>[0]) {
  return (await rawUnansweredLoader(args)).data;
}
import UnreadRoute, { loader as rawUnreadLoader, headers as unreadHeaders } from "../routes/unread";
async function unreadLoader(args: Parameters<typeof rawUnreadLoader>[0]) {
  return (await rawUnreadLoader(args)).data;
}
import { ErrorBoundary as NotFoundErrorBoundary, loader as notFoundLoader } from "../routes/not-found";
import { ForumRouteError } from "./ui";
import SectionRoute, { loader as rawSectionLoader, headers as sectionHeaders } from "../routes/section";
async function sectionLoader(args: Parameters<typeof rawSectionLoader>[0]) {
  return (await rawSectionLoader(args)).data;
}
import TopicRoute, { loader as rawTopicLoader, headers as topicHeaders } from "../routes/topic";
async function topicLoader(args: Parameters<typeof rawTopicLoader>[0]) {
  const result = await rawTopicLoader(args);
  return "data" in result && "init" in result ? result.data : result;
}

import { forumCategoryPath, forumPopularPath, forumPostPath, forumSearchPath, forumSectionPath, forumTagPath, forumTagsPath, forumTopicPath, forumUnansweredPath } from "./paths";
import { forumReaderContext, forumWriterContext } from "./request-context";
import { forumAttachmentStoreContext } from "./attachment-request-context";

const category = {
  id: "development/core",
  name: "Development",
  sections: [{
    id: "typescript/basics",
    name: "TypeScript",
    topicCount: 1,
    postCount: 1,
    pinnedTopics: [{
      id: "typed/api",
      title: "How do I type an API?",
      authorName: "Ada",
      activityAt: new Date("2026-01-02"),
    }],
    latestTopics: [{
      id: "typed/api",
      title: "How do I type an API?",
      authorName: "Ada",
      activityAt: new Date("2026-01-02"),
    }],
  }],
};
const section = {
  id: "typescript/basics", name: "TypeScript", category: { id: "development/core", name: "Development" },
  topics: [{
    id: "typed/api", authorName: "Ada", postCount: 1, createdAt: new Date("2026-01-01"),
    isPinned: true,
    tags: [{ key: "typescript", name: "TypeScript" }],
    title: { id: "title-r1", originalContent: "How do I type an API?", sourceLocale: "en" },
  }],
};
const topic = {
  id: "typed/api", sectionId: "typescript/basics", authorId: "ada", authorName: "Ada", createdAt: new Date("2026-01-01"),
  isPinned: true, isSolved: false, isClosed: false, closureVersion: 0,
  bestAnswerPostId: null, needsDetails: false, duplicateOf: null, duplicateDisputed: false,
  title: section.topics[0]!.title,
  section: { id: "typescript/basics", name: "TypeScript", category: { id: "development/core", name: "Development" } },
  tags: [{ key: "typescript", name: "TypeScript" }],
  posts: [{
    id: "answer", topicId: "typed/api", authorId: "lin", authorName: "Lin", parentPostId: null, solutionModerationStatus: null, solutionOutdatedReason: null, solutionOutdatedReasonKind: null, createdAt: new Date("2026-01-02"),
    body: { id: "post-r1", originalContent: "Start with an explicit response type.", sourceLocale: "en" },
  }],
};

const helpTopic = {
  id: "help-question", sectionId: HELP_SOLUTIONS_SERVICE_SECTION_ID, authorId: "ada", authorName: "Ada",
  createdAt: new Date("2026-01-03"), isPinned: false, isSolved: false, isClosed: false, closureVersion: 0,
  bestAnswerPostId: "help-answer", needsDetails: false, duplicateOf: null, duplicateDisputed: false,
  title: { id: "help-title-r1", originalContent: "Why does my Worker lose auth state?", sourceLocale: "en" },
  section: {
    id: HELP_SOLUTIONS_SERVICE_SECTION_ID, name: "Questions",
    category: { id: HELP_SOLUTIONS_CATEGORY_ID, name: "Help & solutions" },
  },
  tags: [{ key: "cloudflare", name: "Cloudflare" }],
  posts: [
    {
      id: "help-question-post", topicId: "help-question", authorId: "ada", authorName: "Ada", parentPostId: null,
      solutionModerationStatus: null, solutionOutdatedReason: null, solutionOutdatedReasonKind: null,
      createdAt: new Date("2026-01-03"),
      body: { id: "help-question-body", originalContent: "The session disappears after redirect.", sourceLocale: "en" },
    },
    {
      id: "help-answer", topicId: "help-question", authorId: "lin", authorName: "Lin", parentPostId: "help-question-post",
      solutionModerationStatus: null, solutionOutdatedReason: null, solutionOutdatedReasonKind: null,
      createdAt: new Date("2026-01-04"),
      body: { id: "help-answer-body", originalContent: "Check the callback cookie boundary.", sourceLocale: "en" },
    },
    {
      id: "help-followup", topicId: "help-question", authorId: "ada", authorName: "Ada", parentPostId: "help-answer",
      solutionModerationStatus: null, solutionOutdatedReason: null, solutionOutdatedReasonKind: null,
      createdAt: new Date("2026-01-05"),
      body: { id: "help-followup-body", originalContent: "That helped, but the issue is not fully solved.", sourceLocale: "en" },
    },
  ],
};

const helpPage = {
  id: HELP_SOLUTIONS_CATEGORY_ID,
  name: "Help & solutions",
  questions: [{
    id: helpTopic.id,
    title: helpTopic.title.originalContent,
    authorName: helpTopic.authorName,
    replyCount: 2,
    isSolved: false,
    hasBestAnswer: true,
    solutionModerationStatus: null,
    solutionOutdatedReason: null,
    solutionOutdatedReasonKind: null,
    needsDetails: helpTopic.needsDetails,
    duplicateOf: helpTopic.duplicateOf,
    duplicateDisputed: helpTopic.duplicateDisputed,
    createdAt: helpTopic.createdAt,
    activityAt: helpTopic.posts.at(-1)!.createdAt,
    tags: helpTopic.tags,
  }],
};
const solvedHelpPage = {
  ...helpPage,
  questions: helpPage.questions.map((question) => ({ ...question, isSolved: true })),
};
const needsAttentionHelpPage = {
  ...helpPage,
  questions: helpPage.questions.map((question) => ({
    ...question,
    // Questions with replies are actionable only because a pending moderation signal exists.
    attention: { signals: { "needs-details": 1, duplicate: 1 }, totalSignals: 2, appeal: true },
  })),
};
const wantToHelpPage = {
  ...helpPage,
  questions: helpPage.questions.map((question) => ({
    ...question,
    authorName: "Lin",
    isSolved: false,
  })),
};
const forMePage = {
  ...wantToHelpPage,
  questions: wantToHelpPage.questions.map((question) => ({
    ...question,
    tags: [{ key: "workers", name: "Workers" }],
  })),
};

const reader: ForumReader = {
  readAdminOverviewCounts: async () => ({categories:0,sections:0,topics:0,posts:0}),
  searchMentionableUsers: async () => [],
  readProfile: async () => undefined,
  listCategories: async () => [{ id: category.id, name: category.name, sectionCount: 1 }],
  readHomepage: async () => [{
    id: category.id,
    name: category.name,
    sectionCount: 1,
    topicCount: 1,
    messageCount: 1,
    sections: [{
      id: section.id,
      name: section.name,
      topicCount: 1,
      messageCount: 1,
    }],
  }],
  readPopular: async () => ({
    "24h": [{
      id: topic.id,
      title: topic.title.originalContent,
      authorName: topic.authorName,
      activityCount: 3,
      latestActivityAt: topic.posts[0]!.createdAt,
    }],
    "7d": [{
      id: topic.id,
      title: topic.title.originalContent,
      authorName: topic.authorName,
      activityCount: 5,
      latestActivityAt: topic.posts[0]!.createdAt,
    }],
    "30d": [{
      id: topic.id,
      title: topic.title.originalContent,
      authorName: topic.authorName,
      activityCount: 8,
      latestActivityAt: topic.posts[0]!.createdAt,
    }],
  }),
  readUnanswered: async () => [{
    id: topic.id,
    title: topic.title.originalContent,
    sourceLocale: topic.title.sourceLocale,
    authorName: topic.authorName,
    createdAt: topic.createdAt,
    section: topic.section,
    category: topic.section.category,
  }],
  readTags: async () => [{ key: "typescript", name: "TypeScript", topicCount: 1 }],
  readTag: async (key) => key === "typescript" ? {
    tag: { key: "typescript", name: "TypeScript" },
    topics: [{
      id: topic.id,
      title: topic.title.originalContent,
      authorName: topic.authorName,
      postCount: topic.posts.length,
      createdAt: topic.createdAt,
      section: { id: topic.section.id, name: topic.section.name },
      category: topic.section.category,
      tags: topic.tags,
    }],
  } : undefined,
  readUnreadForUser: async () => [{
    id: topic.id,
    title: topic.title.originalContent,
    authorName: topic.authorName,
    state: "new" as const,
    firstUnreadPostId: topic.posts[0]!.id,
    latestPostId: topic.posts.at(-1)!.id,
    unreadCount: topic.posts.length,
    activityAt: topic.posts.at(-1)!.createdAt,
    section: { id: topic.section.id, name: topic.section.name },
    category: topic.section.category,
  }],
  readTopicWatch: async () => false,
  readTopicMute: async () => false,
  readMutedTopics: async () => ({ items: [], next: null }),
  readBlockedUsers: async () => ({ items: [], next: null }),
  readUserBlock: async () => false,
  readTopicBlockedAuthors: async () => [],
  readTopicBookmark: async () => false,
  readTopicBookmarks: async () => ({ items: [], next: null }),
  readTopicReadState: async (_userId, id) => id === topic.id ? {
    topicId: topic.id,
    state: "new" as const,
    lastReadPostId: null,
    firstUnreadPostId: topic.posts[0]!.id,
    latestPostId: topic.posts.at(-1)!.id,
  } : undefined,
  readOnlinePresence: async () => ({ count: 1, members: [{ id: "lin", name: "Lin", image: null }] }),
  readNotifications: async (_userId, page) => ({items:[],total:0,page,hasMore:false}),
  countUnreadNotifications: async () => 0,
  readReplyNotifications: async () => [],
  countUnreadReplyNotifications: async () => 0,
  readTopicPinState: async (id) => id === topic.id,
  readHelpSolutionsAll: async () => helpPage,
  readHelpSolutionsOpen: async () => helpPage,
  readHelpSolutionsActive: async () => helpPage,
  readHelpSolutionsNeedsAttention: async () => needsAttentionHelpPage,
  readHelpAttentionCases: async (_group, _visibility, page = 0) => ({ cases: [], hasMore: false, page }),
  readHelpAttentionCounts: async () => ({ "needs-details": 0, "needs-review": 0, "solution-outdated": 0, duplicate: 0, appeals: 0, mixed: 0 }),
  readHelpSolutionsSolved: async () => solvedHelpPage,
  readHelpSolutionsMine: async () => helpPage,
  readHelpSolutionsWantToHelp: async () => wantToHelpPage,
  readHelpSolutionsForMe: async () => forMePage,
  searchHelpSolutionsSimilar: async () => [],
  readPendingHelpDuplicateAppeal: async () => undefined,
  readHelpSignal: async () => undefined,
  search: async (query) => query.toLowerCase().includes("type") ? [{
    id: topic.id,
    title: topic.title.originalContent,
    sourceLocale: topic.title.sourceLocale,
    authorName: topic.authorName,
    postCount: topic.posts.length,
    activityAt: topic.posts[0]!.createdAt,
    section: { id: topic.section.id, name: topic.section.name },
    category: topic.section.category,
    tags: topic.tags,
  }] : [],
  readCategory: async (id) => id === category.id ? category : undefined,
  readSection: async (id) => id === section.id ? section : undefined,
  readPostHistory: async () => [],
  readPostLocation: async () => undefined,
  readTopicPage: async (id) => id === topic.id ? topic : id === helpTopic.id ? helpTopic : undefined,
};

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

function context(
  locale = "en",
  direction: "ltr" | "rtl" = locale === "he" ? "rtl" : "ltr",
  translations: readonly StoredContentTranslation[] = [],
) {
  const value = new RouterContextProvider();
  value.set(forumReaderContext, reader);
  value.set(userMeasureContext, {activeRestrictions:async()=>[]} as never);
  value.set(forumAttachmentStoreContext, {
    readSecurityAttachmentEvents: async (page: number) => ({ events: [], hasMore: false, page }),
  } as never);
  value.set(localeContext, {
    translationLocale: locale,
    fallbackLocales: locale === "en" ? [] : ["en"],
    direction,
    formatting: { locale, timeZone: "UTC" },
    nativeName: locale,
    presentationMetadata: {},
  });
  value.set(registryLoaderContext, async () => ({
    registry: localeRegistry,
    semanticIdentity: "test",
    health: { status: "healthy" as const },
  }));
  value.set(
    contentTranslationPresentationContext,
    new ContentTranslationPresentationService({
      readBatch: async () => ({ translations }),
    }),
  );
  return value;
}

function originalPresentation(
  contentType: "topic-title" | "post-body",
  contentId: string,
  revision: { id: string; originalContent: string; sourceLocale: string },
): ContentTranslationPresentation {
  const originalLocale = revision.sourceLocale === "und" ? undefined : revision.sourceLocale;
  return {
    contentType,
    contentId,
    revisionId: revision.id,
    selected: "original",
    content: revision.originalContent,
    contentLocale: originalLocale,
    contentDirection: originalLocale === "he" ? "rtl" : originalLocale ? "ltr" : "auto",
    originalContent: revision.originalContent,
    originalLocale,
    originalDirection: originalLocale === "he" ? "rtl" : originalLocale ? "ltr" : "auto",
    fallbackReason: "missing",
  };
}

function topicRenderData(
  value: ForumTopicPage = topic,
  overrides: Record<string, unknown> = {},
) {
  return {
    locale: "en",
    topic: value,
    titlePresentation: originalPresentation("topic-title", value.id, value.title),
    postPresentations: value.posts.filter((post) => post.kind !== "hidden").map((post) =>
      originalPresentation("post-body", post.id, post.body)
    ),
    generationUnits: [],
    canReply: false,
    canManageSolution: false,
    canConfirmOwnSolution: false,
    canManageAnySolution: false,
    isTopicAuthor: false,
    canCorrectTitleSourceLocale: false,
    canCorrectAnySourceLocale: false,
    canManagePin: false,
    canUseAdminPanel: false,
    correctablePostIds: [],
    topicReadState: null,
    ...overrides,
  };
}

function canonicalCommonResources(): Record<string, string> {
  const resources: Record<string, string> = {};
  for (const [key, descriptor] of Object.entries(canonicalEnglishCatalog.common)) {
    if (typeof descriptor.source === "string") {
      resources[key] = descriptor.source;
      continue;
    }
    for (const [branch, value] of Object.entries(descriptor.source)) {
      resources[`${key}_${branch}`] = value;
    }
  }
  return resources;
}

function runtime(locale: string, direction: "ltr" | "rtl") {
  const common = canonicalCommonResources();
  return createTranslationRuntime({
    locale: { translationLocale: locale, fallbackLocales: locale === "en" ? [] : ["en"], direction, formatting: { locale, timeZone: "UTC" }, nativeName: locale, presentationMetadata: {} },
    fallbackLocales: locale === "en" ? [] : ["en"], resourcesByLocale: { en: { common } }, bundleVersions: { en: { common: "test" } }, staleKeys: {},
  });
}

function renderRoute(Component: ComponentType, data: unknown, path: string, locale: string, direction: "ltr" | "rtl", headerUser: HeaderAuthUser | null = null) {
  const router = createMemoryRouter([{ id: "page", path: "*", Component, loader: () => data }], {
    initialEntries: [path],
  });
  return render(<div lang={locale} dir={direction}><I18nextProvider i18n={runtime(locale, direction)}><HeaderAuthProvider initialUser={headerUser}><RouterProvider router={router} /></HeaderAuthProvider></I18nextProvider></div>);
}

describe.each([
  { locale: "en", direction: "ltr" as const },
  { locale: "he", direction: "rtl" as const },
])("public forum read flow ($locale)", ({ locale, direction }) => {
  it("loads and links category → section → topic → posts with the canonical locale", async () => {
    const requestContext = context(locale, direction);
    const home = (await homeLoader({ params: { locale }, context: requestContext })).data;
    const categoryData = await categoryLoader({ params: { locale, categoryId: category.id }, context: requestContext });
    const sectionData = await sectionLoader({ params: { locale, sectionId: section.id }, context: requestContext });
    const topicData = await topicLoader({ params: { locale, topicId: topic.id }, context: requestContext });

    expect(home.categories).toHaveLength(1);
    expect(home.onlinePresence).toMatchObject({ count: 1, members: [{ id: "lin", name: "Lin" }] });
    expect(categoryData.kind).toBe("category");
    if (categoryData.kind !== "category") throw new Error("expected regular category page");
    expect(categoryData.category.sections).toHaveLength(1);
    expect(sectionData.section.topics).toHaveLength(1);
    expect(topicData.topic.posts[0]?.kind !== "hidden" ? topicData.topic.posts[0]?.body.originalContent : undefined).toBe("Start with an explicit response type.");
    expect(topicData.generationUnits).toEqual([]);

    const homeView = renderRoute(Home, home, `/${locale}`, locale, direction);
    expect(await screen.findByRole("link", { name: "Development" }))
      .toHaveAttribute("href", `/${locale}/categories/development%2Fcore`);
    expect(screen.getByRole("link", { name: /TypeScript/ }))
      .toHaveAttribute("href", `/${locale}/sections/typescript%2Fbasics`);
    expect(screen.queryByRole("button", { name: "Development" })).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Lin" })).toHaveAttribute("href", `/${locale}/users/lin`);
    expect(document.querySelector(".home-online-members")).toHaveTextContent("Lin");
    expect(document.querySelector(`[dir="${direction}"]`)).toBeInTheDocument();
    homeView.unmount();

    const categoryView = renderRoute(CategoryRoute, categoryData, forumCategoryPath(locale, category.id), locale, direction);
    const categorySectionLink = await screen.findByRole("link", { name: "TypeScript" });
    expect(categorySectionLink).toHaveAttribute("href", `/${locale}/sections/typescript%2Fbasics`);
    expect(categorySectionLink.closest("article")).toHaveClass("home-section-card");
    expect(screen.getByRole("heading", { name: "Latest topics" })).toBeVisible();
    categoryView.unmount();

    const sectionView = renderRoute(SectionRoute, sectionData, forumSectionPath(locale, section.id), locale, direction);
    expect(await screen.findByRole("link", { name: "Development" })).toHaveAttribute("href", `/${locale}/categories/development%2Fcore`);
    const sectionTopicLink = await screen.findByRole("link", { name: /How do I type an API\?/ });
    expect(sectionTopicLink).toHaveAttribute("href", `/${locale}/topics/typed%2Fapi`);
    expect(sectionTopicLink).toHaveClass("section-topic-card");
    sectionView.unmount();

    renderRoute(TopicRoute, topicData, forumTopicPath(locale, topic.id), locale, direction);
    expect(await screen.findByRole("link", { name: "Development" })).toHaveAttribute("href", `/${locale}/categories/development%2Fcore`);
    expect(await screen.findByRole("link", { name: "TypeScript" })).toHaveAttribute("href", `/${locale}/sections/typescript%2Fbasics`);
    expect(await screen.findByText("Start with an explicit response type.")).toBeInTheDocument();
    const messageAuthor = document.querySelector(".topic-shell .topic-message .topic-message-author");
    const authorLink = messageAuthor?.querySelector(".topic-message-profile-link");
    expect(authorLink).toHaveAttribute("href", `/${locale}/users/lin`);
    expect(authorLink).toHaveClass("topic-message-profile-link");
    expect(authorLink?.querySelector(".topic-message-avatar")).toBeInTheDocument();
    expect(authorLink?.querySelector(".topic-message-author-copy > strong")).toHaveTextContent("Lin");
    expect(messageAuthor?.querySelector(".topic-message-author-statuses")).toBeInTheDocument();
  });
});

describe("AP-10 restriction-aware first-party presentation",()=>{
  it("removes only sanctioned fresh controls while preserving public read and owner tools",async()=>{
    const ctx=context();
    ctx.set(authSessionContext,{user:{id:"lin",name:"Lin"}} as never);
    const granted=new Set([
      "forum.topic.create","forum.reply.create","forum.post.editOwn",
      "forum.complaint.create","forum.solution.manageOwn",
    ]);
    ctx.set(authorizationContext,{forUser:()=>({
      has:async(permission:string)=>granted.has(permission),
    })} as never);
    const active=vi.fn(async()=>[
      "topics.create","replies.create","posts.edit","attachments.upload",
      "complaints.submit","translations.generate",
    ]);
    ctx.set(userMeasureContext,{activeRestrictions:active} as never);
    const sectionData=await sectionLoader({params:{locale:"en",sectionId:section.id},context:ctx});
    expect(sectionData.canCreateTopic).toBe(false);
    expect(sectionData.canUploadAttachments).toBe(false);
    const help=await categoryLoader({params:{locale:"en",categoryId:HELP_SOLUTIONS_CATEGORY_ID},context:ctx});
    expect(help.kind).toBe("help-solutions");
    if(help.kind!=="help-solutions")throw Error("expected help");
    expect(help.canAskQuestion).toBe(false);
    expect(help.canUploadAttachments).toBe(false);
    const loaded=await topicLoader({params:{locale:"en",topicId:topic.id},context:ctx});
    expect(loaded.topic.id).toBe(topic.id);
    expect(loaded).toMatchObject({
      canReply:false,canSubmitComplaint:false,editablePostIds:[],canUploadAttachments:false,
    });
    expect(loaded.canManageSolution).toBe(false); // Non-owner of the topic, not a sanction.
    expect(active).toHaveBeenCalledWith("lin");
    ctx.set(userMeasureContext,{activeRestrictions:async()=>[]} as never);
    const restored=await topicLoader({params:{locale:"en",topicId:topic.id},context:ctx});
    expect(restored).toMatchObject({
      canReply:true,canSubmitComplaint:true,editablePostIds:["answer"],canUploadAttachments:true,
    });
  });
});

describe("optional homepage presence failures", () => {
  it("keeps categories available when online presence storage is temporarily unavailable", async () => {
    const ctx = context();
    ctx.set(forumReaderContext, {
      ...reader,
      readOnlinePresence: async () => { throw new ForumStorageUnavailableError(); },
    });
    const data = (await homeLoader({ params: { locale: "en" }, context: ctx })).data;
    expect(data.categories).toHaveLength(1);
    expect(data.onlinePresence).toBeNull();
    const page = renderRoute(Home, data, "/en", "en", "ltr");
    expect(await screen.findByRole("status")).toHaveTextContent("Online presence is temporarily unavailable.");
    page.unmount();
  });

  it("does not swallow unexpected online reader defects", async () => {
    const ctx = context();
    const bug = new Error("unexpected");
    ctx.set(forumReaderContext, {
      ...reader,
      readOnlinePresence: async () => { throw bug; },
    });
    await expect(homeLoader({ params: { locale: "en" }, context: ctx })).rejects.toBe(bug);
  });
});

describe("Help & solutions modes and authoring", () => {
  it("renders real service-section questions and keeps the storage section out of navigation", async () => {
    const requestContext = context("en", "ltr");
    const data = await categoryLoader({
      params: { locale: "en", categoryId: HELP_SOLUTIONS_CATEGORY_ID },
      context: requestContext,
    });

    expect(data.kind).toBe("help-solutions");
    if (data.kind !== "help-solutions") throw new Error("expected Help & solutions page");
    expect(data.page.questions).toEqual([
      expect.objectContaining({
        id: helpTopic.id, replyCount: 2, isSolved: false, hasBestAnswer: true,
      }),
    ]);

    const pageView = renderRoute(
      CategoryRoute, data, forumCategoryPath("en", HELP_SOLUTIONS_CATEGORY_ID), "en", "ltr",
    );
    expect(await screen.findByRole("heading", { level: 1, name: "Help & solutions" })).toBeVisible();
    expect(screen.getByText("All")).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("link", { name: "Needs help" }))
      .toHaveAttribute("href", forumCategoryPath("en", HELP_SOLUTIONS_CATEGORY_ID) + "?mode=open");
    expect(screen.queryByRole("link", { name: "Want to help" })).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "For me" })).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Active" }))
      .toHaveAttribute("href", forumCategoryPath("en", HELP_SOLUTIONS_CATEGORY_ID) + "?mode=active");
    expect(screen.queryByRole("link", { name: "Needs attention" })).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Solutions" }))
      .toHaveAttribute("href", forumCategoryPath("en", HELP_SOLUTIONS_CATEGORY_ID) + "?mode=solutions");
    expect(screen.queryByRole("link", { name: "My questions" })).not.toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 2, name: "All questions" })).toBeVisible();
    expect(screen.queryByRole("form", { name: "Ask a question" })).not.toBeInTheDocument();
    expect(screen.getByText("Open")).toBeVisible();
    expect(screen.queryByText("Best answer")).not.toBeInTheDocument();
    expect(screen.getByText("2 replies")).toBeVisible();
    expect(screen.getByText("#Cloudflare")).toBeVisible();
    expect(screen.getByRole("link", { name: /Why does my Worker lose auth state/ }))
      .toHaveAttribute("href", forumTopicPath("en", helpTopic.id));
    pageView.unmount();

    const topicData = await topicLoader({
      params: { locale: "en", topicId: helpTopic.id },
      context: requestContext,
    });
    renderRoute(TopicRoute, topicData, forumTopicPath("en", helpTopic.id), "en", "ltr");
    expect(await screen.findByRole("link", { name: "Help & solutions" }))
      .toHaveAttribute("href", forumCategoryPath("en", HELP_SOLUTIONS_CATEGORY_ID));
    expect(screen.queryByRole("link", { name: "Questions" })).not.toBeInTheDocument();
    expect(document.querySelector(`a[href="/en/sections/${HELP_SOLUTIONS_SERVICE_SECTION_ID}"]`)).toBeNull();
  });

  it("shows dedicated question authoring only when topic creation is allowed", async () => {
    const requestContext = context("en", "ltr");
    requestContext.set(authSessionContext, {
      user: {
        id: "session-user",
        name: "Ada",
        email: "ada@example.test",
        emailVerified: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      session: {
        id: "session",
        token: "token",
        userId: "session-user",
        expiresAt: new Date(Date.now() + 60_000),
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    });
    requestContext.set(authorizationContext, {
      forUser: () => ({
        resolve: vi.fn(),
        has: vi.fn(async (permission) => permission === "forum.topic.create"),
      }),
    } as never);

    const data = await categoryLoader({
      params: { locale: "en", categoryId: HELP_SOLUTIONS_CATEGORY_ID },
      context: requestContext,
    });
    expect(data.kind).toBe("help-solutions");
    if (data.kind !== "help-solutions") throw new Error("expected Help & solutions page");
    expect(data.canAskQuestion).toBe(true);

    renderRoute(
      CategoryRoute,
      data,
      forumCategoryPath("en", HELP_SOLUTIONS_CATEGORY_ID),
      "en",
      "ltr",
    );

    const askButton = await screen.findByRole("button", { name: "Ask a question" });
    expect(askButton).toHaveAttribute("aria-expanded", "false");
    expect(screen.getByRole("link", { name: "All" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("link", { name: "Want to help" }))
      .toHaveAttribute("href", forumCategoryPath("en", HELP_SOLUTIONS_CATEGORY_ID) + "?mode=help");
    expect(screen.getByRole("link", { name: "For me" }))
      .toHaveAttribute("href", forumCategoryPath("en", HELP_SOLUTIONS_CATEGORY_ID) + "?mode=for-me");
    expect(screen.queryByRole("link", { name: "Needs attention" })).not.toBeInTheDocument();
    expect(screen.queryByRole("form", { name: "Ask a question" })).not.toBeInTheDocument();

    fireEvent.click(askButton);

    expect(askButton).toHaveAttribute("aria-expanded", "true");
    const form = await screen.findByRole("form", { name: "Ask a question" });
    expect(within(form).getByLabelText("Question title")).toBeRequired();
    const questionDetails = within(form).getByLabelText("Question details");
    expect(questionDetails).not.toBeRequired();
    expect(within(form).getByRole("toolbar", { name: "Markdown formatting" })).toBeInTheDocument();
    expect(within(form).getByRole("button", { name: "Advanced" })).toBeInTheDocument();
    fireEvent.change(questionDetails, { target: { value: "Draft body with **Markdown**." } });
    expect(new FormData(form as HTMLFormElement).get("body")).toBe("Draft body with **Markdown**.");
    expect(within(form).getByLabelText("Tags")).not.toBeRequired();
    const similarButton = within(form).getByRole("button", { name: "Check similar questions" });
    expect(similarButton).toBeEnabled();
    expect(similarButton).toHaveAttribute("name", "intent");
    expect(similarButton).toHaveAttribute("value", "checkSimilarHelpQuestions");
    const askQuestionButton = within(form).getByRole("button", { name: "Ask question" });
    await waitFor(() => expect(askQuestionButton).toBeEnabled());
    expect(askQuestionButton).toHaveAttribute("name", "intent");
    expect(askQuestionButton).toHaveAttribute("value", "createHelpQuestion");
    expect(within(form).queryByText("All fields are required.")).not.toBeInTheDocument();
    expect(form.querySelector('input[name="intent"]')).toBeNull();
    expect(form.querySelector('[name="sectionId"]')).toBeNull();
  });

  it("shows Needs help from persisted unsolved questions and falls back unknown modes to All", async () => {
    const requestContext = context("en", "ltr");
    const openData = await categoryLoader({
      request: new Request("https://forum.example/en/categories/help-solutions?mode=open"),
      params: { locale: "en", categoryId: HELP_SOLUTIONS_CATEGORY_ID },
      context: requestContext,
    });

    expect(openData.kind).toBe("help-solutions");
    if (openData.kind !== "help-solutions") throw new Error("expected Help & solutions page");
    expect(openData.mode).toBe("open");
    expect(openData.page.questions).toEqual([
      expect.objectContaining({ id: helpTopic.id, isSolved: false }),
    ]);

    const openView = renderRoute(
      CategoryRoute,
      openData,
      forumCategoryPath("en", HELP_SOLUTIONS_CATEGORY_ID) + "?mode=open",
      "en",
      "ltr",
    );
    expect(await screen.findByRole("link", { name: "Needs help" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("heading", { level: 2, name: "Questions needing help" })).toBeVisible();
    expect(screen.getByText("Open")).toBeVisible();
    openView.unmount();

    const unknownData = await categoryLoader({
      request: new Request("https://forum.example/en/categories/help-solutions?mode=unknown"),
      params: { locale: "en", categoryId: HELP_SOLUTIONS_CATEGORY_ID },
      context: requestContext,
    });
    expect(unknownData.kind).toBe("help-solutions");
    if (unknownData.kind !== "help-solutions") throw new Error("expected Help & solutions page");
    expect(unknownData.mode).toBe("all");
    expect(unknownData.page.questions).toHaveLength(1);
  });

  it("combines Help filters at the reader boundary and preserves them across modes", async () => {
    const filters = {
      solution: "open" as const,
      answers: "has" as const,
      quality: "needs-details" as const,
      relation: "standalone" as const,
    };
    const combinedPage = {
      ...helpPage,
      questions: helpPage.questions.map((question) => ({
        ...question,
        needsDetails: true,
        duplicateOf: null,
      })),
    };
    const readActive = vi.fn(async () => combinedPage);
    const requestContext = context("en", "ltr");
    requestContext.set(forumReaderContext, {
      ...reader,
      readHelpSolutionsActive: readActive,
    });

    const url = "https://forum.example/en/categories/help-solutions?mode=active&solution=open&answers=has&quality=needs-details&relation=standalone";
    const data = await categoryLoader({
      request: new Request(url),
      params: { locale: "en", categoryId: HELP_SOLUTIONS_CATEGORY_ID },
      context: requestContext,
    });

    expect(data.kind).toBe("help-solutions");
    if (data.kind !== "help-solutions") throw new Error("expected Help & solutions page");
    expect(data.filters).toEqual(filters);
    expect(readActive).toHaveBeenCalledWith(filters);

    renderRoute(
      CategoryRoute,
      data,
      "/en/categories/help-solutions?mode=active&solution=open&answers=has&quality=needs-details&relation=standalone",
      "en",
      "ltr",
    );

    expect(await screen.findByRole("combobox", { name: "Solution" })).toHaveValue("open");
    expect(screen.getByRole("combobox", { name: "Answers" })).toHaveValue("has");
    expect(screen.getByRole("combobox", { name: "Quality" })).toHaveValue("needs-details");
    expect(screen.getByRole("combobox", { name: "Relation" })).toHaveValue("standalone");
    expect(document.querySelector(".help-question-quality.is-needs-details")).toHaveTextContent("Needs details");
    expect(screen.queryByRole("option", { name: "Needs review" })).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Solutions" })).toHaveAttribute(
      "href",
      "/en/categories/help-solutions?mode=solutions&solution=open&answers=has&quality=needs-details&relation=standalone",
    );
    expect(screen.getByRole("link", { name: "Reset" })).toHaveAttribute(
      "href",
      "/en/categories/help-solutions?mode=active",
    );
  });

  it("keeps the Needs review filter behind solution moderation permission", async () => {
    const url = "https://forum.example/en/categories/help-solutions?solution=needs-review";
    const readAll = vi.fn(async () => helpPage);

    const guestContext = context("en", "ltr");
    guestContext.set(forumReaderContext, { ...reader, readHelpSolutionsAll: readAll });
    await expect(categoryLoader({
      request: new Request(url),
      params: { locale: "en", categoryId: HELP_SOLUTIONS_CATEGORY_ID },
      context: guestContext,
    })).rejects.toMatchObject({ status: 401 });
    expect(readAll).not.toHaveBeenCalled();

    const userContext = context("en", "ltr");
    userContext.set(authSessionContext, {
      user: {
        id: "filter-user",
        name: "Filter user",
        email: "filter-user@example.test",
        emailVerified: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      session: {
        id: "filter-user-session",
        token: "filter-user-token",
        userId: "filter-user",
        expiresAt: new Date(Date.now() + 60_000),
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    });
    userContext.set(forumReaderContext, { ...reader, readHelpSolutionsAll: readAll });
    userContext.set(authorizationContext, {
      forUser: () => ({
        resolve: vi.fn(),
        has: vi.fn(async () => false),
      }),
    } as never);
    await expect(categoryLoader({
      request: new Request(url),
      params: { locale: "en", categoryId: HELP_SOLUTIONS_CATEGORY_ID },
      context: userContext,
    })).rejects.toMatchObject({ status: 403 });
    expect(readAll).not.toHaveBeenCalled();

    const managerContext = context("en", "ltr");
    managerContext.set(authSessionContext, {
      user: {
        id: "filter-manager",
        name: "Filter manager",
        email: "filter-manager@example.test",
        emailVerified: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      session: {
        id: "filter-manager-session",
        token: "filter-manager-token",
        userId: "filter-manager",
        expiresAt: new Date(Date.now() + 60_000),
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    });
    managerContext.set(forumReaderContext, { ...reader, readHelpSolutionsAll: readAll });
    managerContext.set(authorizationContext, {
      forUser: () => ({
        resolve: vi.fn(),
        has: vi.fn(async (permission) => permission === "forum.solution.manageAny"),
      }),
    } as never);

    const data = await categoryLoader({
      request: new Request(url),
      params: { locale: "en", categoryId: HELP_SOLUTIONS_CATEGORY_ID },
      context: managerContext,
    });
    expect(data.kind).toBe("help-solutions");
    if (data.kind !== "help-solutions") throw new Error("expected Help & solutions page");
    expect(readAll).toHaveBeenCalledWith({ solution: "needs-review" });
    expect(data.canViewSolutionModeration).toBe(true);

    renderRoute(
      CategoryRoute,
      data,
      "/en/categories/help-solutions?solution=needs-review",
      "en",
      "ltr",
    );
    expect(await screen.findByRole("combobox", { name: "Solution" })).toHaveValue("needs-review");
    expect(screen.getByRole("option", { name: "Needs review" })).toBeVisible();
  });

  it("shows Want to help only to authenticated users and binds exclusion to the session identity", async () => {
    const helpUrl = "https://forum.example/en/categories/help-solutions?mode=help&userId=lin";
    const readWantToHelp = vi.fn(async () => wantToHelpPage);

    const guestContext = context("en", "ltr");
    guestContext.set(forumReaderContext, { ...reader, readHelpSolutionsWantToHelp: readWantToHelp });
    await expect(categoryLoader({
      request: new Request(helpUrl),
      params: { locale: "en", categoryId: HELP_SOLUTIONS_CATEGORY_ID },
      context: guestContext,
    })).rejects.toMatchObject({ status: 401 });
    expect(readWantToHelp).not.toHaveBeenCalled();

    const userContext = context("en", "ltr");
    userContext.set(authSessionContext, {
      user: {
        id: "ada",
        name: "Ada",
        email: "ada@example.test",
        emailVerified: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      session: {
        id: "session-help",
        token: "token-help",
        userId: "ada",
        expiresAt: new Date(Date.now() + 60_000),
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    });
    userContext.set(forumReaderContext, { ...reader, readHelpSolutionsWantToHelp: readWantToHelp });
    userContext.set(authorizationContext, {
      forUser: () => ({
        resolve: vi.fn(),
        has: vi.fn(async () => false),
      }),
    } as never);

    const data = await categoryLoader({
      request: new Request(helpUrl),
      params: { locale: "en", categoryId: HELP_SOLUTIONS_CATEGORY_ID },
      context: userContext,
    });

    expect(readWantToHelp).toHaveBeenCalledWith("ada", {});
    expect(data.kind).toBe("help-solutions");
    if (data.kind !== "help-solutions") throw new Error("expected Help & solutions page");
    expect(data.mode).toBe("help");
    expect(data.page.questions).toEqual([
      expect.objectContaining({ id: helpTopic.id, authorName: "Lin", isSolved: false }),
    ]);

    const helpView = renderRoute(
      CategoryRoute,
      data,
      forumCategoryPath("en", HELP_SOLUTIONS_CATEGORY_ID) + "?mode=help",
      "en",
      "ltr",
    );
    expect(await screen.findByRole("link", { name: "Want to help" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("heading", { level: 2, name: "Questions you can help with" })).toBeVisible();
    helpView.unmount();

    const emptyContext = context("en", "ltr");
    emptyContext.set(authSessionContext, userContext.get(authSessionContext));
    emptyContext.set(authorizationContext, userContext.get(authorizationContext));
    emptyContext.set(forumReaderContext, {
      ...reader,
      readHelpSolutionsWantToHelp: async () => ({ ...helpPage, questions: [] }),
    });
    const emptyData = await categoryLoader({
      request: new Request("https://forum.example/en/categories/help-solutions?mode=help"),
      params: { locale: "en", categoryId: HELP_SOLUTIONS_CATEGORY_ID },
      context: emptyContext,
    });
    if (emptyData.kind !== "help-solutions") throw new Error("expected Help & solutions page");

    renderRoute(
      CategoryRoute,
      emptyData,
      forumCategoryPath("en", HELP_SOLUTIONS_CATEGORY_ID) + "?mode=help",
      "en",
      "ltr",
    );
    expect(await screen.findByText("There are no open questions from other users right now.")).toBeVisible();
  });

  it("shows For me only to authenticated users and binds recommendation signals to the session identity", async () => {
    const forMeUrl = "https://forum.example/en/categories/help-solutions?mode=for-me&userId=lin&tags=postgresql";
    const readForMe = vi.fn(async () => forMePage);

    const guestContext = context("en", "ltr");
    guestContext.set(forumReaderContext, { ...reader, readHelpSolutionsForMe: readForMe });
    await expect(categoryLoader({
      request: new Request(forMeUrl),
      params: { locale: "en", categoryId: HELP_SOLUTIONS_CATEGORY_ID },
      context: guestContext,
    })).rejects.toMatchObject({ status: 401 });
    expect(readForMe).not.toHaveBeenCalled();

    const userContext = context("en", "ltr");
    userContext.set(authSessionContext, {
      user: {
        id: "ada",
        name: "Ada",
        email: "ada@example.test",
        emailVerified: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      session: {
        id: "session-for-me",
        token: "token-for-me",
        userId: "ada",
        expiresAt: new Date(Date.now() + 60_000),
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    });
    userContext.set(forumReaderContext, { ...reader, readHelpSolutionsForMe: readForMe });
    userContext.set(authorizationContext, {
      forUser: () => ({
        resolve: vi.fn(),
        has: vi.fn(async () => false),
      }),
    } as never);

    const data = await categoryLoader({
      request: new Request(forMeUrl),
      params: { locale: "en", categoryId: HELP_SOLUTIONS_CATEGORY_ID },
      context: userContext,
    });

    expect(readForMe).toHaveBeenCalledWith("ada", {});
    expect(data.kind).toBe("help-solutions");
    if (data.kind !== "help-solutions") throw new Error("expected Help & solutions page");
    expect(data.mode).toBe("for-me");
    expect(data.page.questions).toEqual([
      expect.objectContaining({ id: helpTopic.id, authorName: "Lin", isSolved: false }),
    ]);

    const forMeView = renderRoute(
      CategoryRoute,
      data,
      forumCategoryPath("en", HELP_SOLUTIONS_CATEGORY_ID) + "?mode=for-me",
      "en",
      "ltr",
    );
    expect(await screen.findByRole("link", { name: "For me" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("heading", { level: 2, name: "Questions for you" })).toBeVisible();
    forMeView.unmount();

    const emptyContext = context("en", "ltr");
    emptyContext.set(authSessionContext, userContext.get(authSessionContext));
    emptyContext.set(authorizationContext, userContext.get(authorizationContext));
    emptyContext.set(forumReaderContext, {
      ...reader,
      readHelpSolutionsForMe: async () => ({ ...helpPage, questions: [] }),
    });
    const emptyData = await categoryLoader({
      request: new Request("https://forum.example/en/categories/help-solutions?mode=for-me"),
      params: { locale: "en", categoryId: HELP_SOLUTIONS_CATEGORY_ID },
      context: emptyContext,
    });
    if (emptyData.kind !== "help-solutions") throw new Error("expected Help & solutions page");

    renderRoute(
      CategoryRoute,
      emptyData,
      forumCategoryPath("en", HELP_SOLUTIONS_CATEGORY_ID) + "?mode=for-me",
      "en",
      "ltr",
    );
    expect(await screen.findByText("There are no matching open questions for you right now.")).toBeVisible();
  });

  it("shows Active questions with replies and renders its empty state", async () => {
    const requestContext = context("en", "ltr");
    const data = await categoryLoader({
      request: new Request("https://forum.example/en/categories/help-solutions?mode=active"),
      params: { locale: "en", categoryId: HELP_SOLUTIONS_CATEGORY_ID },
      context: requestContext,
    });

    expect(data.kind).toBe("help-solutions");
    if (data.kind !== "help-solutions") throw new Error("expected Help & solutions page");
    expect(data.mode).toBe("active");
    expect(data.page.questions).toEqual([
      expect.objectContaining({ id: helpTopic.id, replyCount: 2 }),
    ]);

    const activeView = renderRoute(
      CategoryRoute,
      data,
      forumCategoryPath("en", HELP_SOLUTIONS_CATEGORY_ID) + "?mode=active",
      "en",
      "ltr",
    );
    expect(await screen.findByRole("link", { name: "Active" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("heading", { level: 2, name: "Active questions" })).toBeVisible();
    expect(screen.getByText("2 replies")).toBeVisible();
    activeView.unmount();

    const emptyContext = context("en", "ltr");
    emptyContext.set(forumReaderContext, {
      ...reader,
      readHelpSolutionsActive: async () => ({ ...helpPage, questions: [] }),
    });
    const emptyData = await categoryLoader({
      request: new Request("https://forum.example/en/categories/help-solutions?mode=active"),
      params: { locale: "en", categoryId: HELP_SOLUTIONS_CATEGORY_ID },
      context: emptyContext,
    });
    if (emptyData.kind !== "help-solutions") throw new Error("expected Help & solutions page");

    renderRoute(
      CategoryRoute,
      emptyData,
      forumCategoryPath("en", HELP_SOLUTIONS_CATEGORY_ID) + "?mode=active",
      "en",
      "ltr",
    );
    expect(await screen.findByText("There are no active questions right now.")).toBeVisible();
  });

  it("presents the protected moderator queue as individual actionable cases", async () => {
    const legacyPath = forumCategoryPath("en", HELP_SOLUTIONS_CATEGORY_ID) + "?mode=attention";
    const guestContext = context("en", "ltr");
    const readQueueCounts = vi.fn(async () => ({
      "needs-details": 2, "needs-review": 1, "solution-outdated": 0,
      duplicate: 1, appeals: 1, mixed: 1,
    }));
    const readQueue = vi.fn(async (_group: string, _visibility: unknown, page = 0) => ({
      cases: [{
        type: "signal" as const, id: "report-123", kind: "needs-details" as const,
        topicId: "help/topic", topicTitle: "Why are sessions lost?",
        submittedByUserId: "alice", submittedByName: "Alice",
        explanation: "Please include the session configuration.",
        createdAt: new Date("2026-10-10T12:00:00Z"),
        targetPostId: null, original: null,
      }],
      hasMore: true, page,
    }));
    guestContext.set(forumReaderContext, { ...reader, readHelpAttentionCases: readQueue });
    await expect(categoryLoader({
      request: new Request(`https://forum.example${legacyPath}`),
      params: { locale: "en", categoryId: HELP_SOLUTIONS_CATEGORY_ID }, context: guestContext,
    })).rejects.toMatchObject({ status: 302 });

    await expect(attentionLoader({
      request: new Request("https://forum.example/en/attention"),
      params: { locale: "en" }, context: guestContext,
    })).rejects.toMatchObject({ status: 401 });

    const regularContext = context("en", "ltr");
    regularContext.set(authSessionContext, {
      user: { id: "regular-user", name: "User", email: "u@example.test", emailVerified: true, createdAt: new Date(), updatedAt: new Date() },
      session: { id: "user-session", token: "u-token", userId: "regular-user", expiresAt: new Date(Date.now() + 60_000), createdAt: new Date(), updatedAt: new Date() },
    });
    regularContext.set(authorizationContext, {
      forUser: () => ({ resolve: vi.fn(), has: vi.fn(async (permission) => permission === "forum.topic.create") }),
    } as never);
    regularContext.set(forumReaderContext, { ...reader, readHelpAttentionCases: readQueue });
    await expect(attentionLoader({
      request: new Request("https://forum.example/en/attention"),
      params: { locale: "en" }, context: regularContext,
    })).rejects.toMatchObject({ status: 403 });
    expect(readQueue).not.toHaveBeenCalled();

    const managerContext = context("en", "ltr");
    managerContext.set(authSessionContext, {
      user: { id: "manager", name: "Manager", email: "m@example.test", emailVerified: true, createdAt: new Date(), updatedAt: new Date() },
      session: { id: "manager-session", token: "m-token", userId: "manager", expiresAt: new Date(Date.now() + 60_000), createdAt: new Date(), updatedAt: new Date() },
    });
    managerContext.set(authorizationContext, {
      forUser: () => ({
        resolve: vi.fn(),
        has: vi.fn(async (permission) => [
          "forum.solution.manageAny", "forum.helpDuplicate.manage", "forum.helpNeedsDetails.manage",
          "forum.attachmentSecurity.read",
        ].includes(permission)),
      }),
    } as never);
    managerContext.set(forumReaderContext, { ...reader, readHelpAttentionCases: readQueue, readHelpAttentionCounts: readQueueCounts });
    const signals = await attentionLoader({
      request: new Request("https://forum.example/en/attention?mode=signals&group=needs-details&page=1"),
      params: { locale: "en" }, context: managerContext,
    });
    expect(signals.mode).toBe("signals");
    expect(readQueue).toHaveBeenCalledWith("needs-details", {
      signalKinds: ["needs-details", "needs-review", "solution-outdated", "duplicate"],
      appeals: true,
    }, 1);
    const view = renderRoute(AttentionRoute, signals, "/en/attention?mode=signals&group=needs-details&page=1", "en", "ltr");
    expect(await screen.findByRole("heading", { level: 1, name: "Needs attention" })).toBeVisible();
    expect(screen.queryByText("Moderation")).not.toBeInTheDocument();
    expect(screen.getByRole("navigation", { name: "Attention groups" })).toBeVisible();
    expect(screen.getByRole("navigation", { name: "Attention modes" })).toBeVisible();
    expect(screen.getByRole("link", { name: "Signals" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("link", { name: "Mixed (1)" })).toHaveAttribute("href", "/en/attention?mode=signals&group=mixed");
    expect(screen.getByRole("link", { name: "Needs details (2)" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByText("Please include the session configuration.")).toBeVisible();
    expect(screen.getByText("Alice")).toBeVisible();
    expect(screen.getByRole("button", { name: "Accept signal" })).toBeEnabled();
    expect(screen.getByRole("button", { name: "Reject signal" })).toBeEnabled();
    expect(screen.getByRole("link", { name: "Next" })).toHaveAttribute("href", "/en/attention?mode=signals&group=needs-details&page=2");
    expect(screen.getByRole("link", { name: "Previous" })).toHaveAttribute("href", "/en/attention?mode=signals&group=needs-details");
    view.unmount();

    const calls = readQueue.mock.calls.length;
    const priorAuthorization=managerContext.get(authorizationContext);
    managerContext.set(authorizationContext,{...priorAuthorization,forUser:(id:string)=>{
      const resolver=priorAuthorization.forUser(id);return {...resolver,has:async(key: Parameters<typeof resolver.has>[0])=>key==="forum.complaint.review"||key==="forum.complaint.appeal.review"||await resolver.has(key)};
    }});
    managerContext.set(complaintQueueContext,{readQueue:vi.fn(async()=>({cases:[],total:0,page:0,hasMore:false}))} as never);
    managerContext.set(complaintAppealContext,{pendingQueue:vi.fn(async(_actor:string,page:number)=>({appeals:[],total:0,page,hasMore:false}))} as never);
    const complaints = await attentionLoader({
      request: new Request("https://forum.example/en/attention?mode=complaints&group=group2"),
      params: { locale: "en" }, context: managerContext,
    });
    expect(complaints).toMatchObject({ mode: "complaints", group: "group2", queue: null });
    expect(readQueue).toHaveBeenCalledTimes(calls);
    expect(readQueueCounts).toHaveBeenCalledTimes(calls);
    expect(readQueueCounts).toHaveBeenCalledTimes(calls);
    const complaintView = renderRoute(AttentionRoute, complaints, "/en/attention?mode=complaints&group=group2", "en", "ltr");
    expect(await screen.findByRole("link", { name: "Appeals" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByText("Pending appeals: 0")).toBeVisible();
    complaintView.unmount();

    const readSecurityEvents = vi.fn(async (page: number) => ({
      events: [{
        id: "security-event-1",
        uploadId: "23b93562-0550-4eef-88af-f951d6ea6138",
        uploadedByUserId: "uploader-1",
        contextKey: "topic:help/topic:reply",
        draftId: "76568e3b-7cf0-4f32-9847-051d5a9b8071",
        fileName: "masked\u202Etxt.exe",
        declaredMime: "text/plain",
        detectedType: "executable",
        reason: "executable-signature",
        declaredByteSize: 4,
        createdAt: new Date("2026-10-12T12:00:00Z"),
      }],
      hasMore: true,
      page,
    }));
    managerContext.set(forumAttachmentStoreContext, {
      readSecurityAttachmentEvents: readSecurityEvents,
    } as never);
    const security = await attentionLoader({
      request: new Request("https://forum.example/en/attention?mode=security"),
      params: { locale: "en" }, context: managerContext,
    });
    expect(security).toMatchObject({ mode: "security", group: "attachments", queue: null });
    expect(readSecurityEvents).toHaveBeenCalledWith(0);
    expect(readQueue).toHaveBeenCalledTimes(calls);
    const securityView = renderRoute(AttentionRoute, security, "/en/attention?mode=security", "en", "ltr", { id: "manager", name: "Manager" });
    expect(await screen.findByRole("link", { name: "Attachments" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("link", { name: "Attachments" })).toHaveAttribute("href", "/en/attention?mode=security&group=attachments");
    expect(screen.getByRole("link", { name: "Group 2" })).toBeVisible();
    expect(screen.getByRole("link", { name: "Group 3" })).toBeVisible();
    expect(screen.queryByRole("link", { name: "Group 1" })).not.toBeInTheDocument();
    expect(screen.getByText("masked\\u{202E}txt.exe")).toBeVisible();
    expect(screen.getByText("executable-signature")).toBeVisible();
    expect(screen.getByText("uploader-1")).not.toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: "Show technical details" }));
    expect(screen.getByText("uploader-1")).toBeVisible();
    expect(screen.queryByRole("button", { name: "Accept signal" })).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Next" })).toHaveAttribute(
      "href",
      "/en/attention?mode=security&group=attachments&page=1",
    );
    securityView.unmount();
    const securitySecondGroup = await attentionLoader({
      request: new Request("https://forum.example/en/attention?mode=security&group=group2"),
      params: { locale: "en" }, context: managerContext,
    });
    expect(securitySecondGroup.group).toBe("group2");
    expect(readSecurityEvents).toHaveBeenCalledTimes(1);
    const complaintsInvalidGroup = await attentionLoader({
      request: new Request("https://forum.example/en/attention?mode=complaints&group=attachments"),
      params: { locale: "en" }, context: managerContext,
    });
    expect(complaintsInvalidGroup.group).toBe("group1");
  });

  it("separates attachment-security reader authorization from Help moderation", async () => {
    const ctx = context("en", "ltr");
    ctx.set(authSessionContext, { user: { id: "security-reader", name: "Reader" },
      session: { id: "security-session", userId: "security-reader" } } as never);
    const readSecurity = vi.fn(async (page: number) => ({ events: [], hasMore: false, page }));
    const readHelp = vi.fn(async (_group: string, _visibility: unknown, page = 0) => ({ cases: [], hasMore: false, page }));
    const readCounts = vi.fn(async () => ({ "needs-details": 0, "needs-review": 0,
      "solution-outdated": 0, duplicate: 0, appeals: 0, mixed: 0 }));
    ctx.set(forumAttachmentStoreContext, { readSecurityAttachmentEvents: readSecurity } as never);
    ctx.set(forumReaderContext, { ...reader, readHelpAttentionCases: readHelp, readHelpAttentionCounts: readCounts });
    const allowed = new Set<string>(["forum.helpNeedsDetails.manage"]);
    ctx.set(authorizationContext, { forUser: () => ({ has: async (key: string) => allowed.has(key) }) } as never);
    const load = (url: string) => attentionLoader({ request: new Request(url), params: { locale: "en" }, context: ctx });
    const security = "https://forum.example/en/attention?mode=security&group=attachments";
    await expect(load(security)).rejects.toMatchObject({ status: 403 });
    expect(readSecurity).not.toHaveBeenCalled();
    expect((await load("https://forum.example/en/attention?mode=signals&group=needs-details")).queue).not.toBeNull();
    expect(readHelp).toHaveBeenCalledTimes(1);
    allowed.clear();
    allowed.add("forum.attachmentSecurity.read");
    const sec = await load(security);
    expect(sec.securityQueue).toMatchObject({ events: [], page: 0 });
    expect(readSecurity).toHaveBeenCalledTimes(1);
    // Shared header links to the bare route; security-only access must resolve there too.
    const defaultSecurity = await load("https://forum.example/en/attention");
    expect(defaultSecurity).toMatchObject({ mode: "security", group: "attachments" });
    expect(defaultSecurity.securityQueue).toMatchObject({ events: [], page: 0 });
    expect(readSecurity).toHaveBeenCalledTimes(2);
    await expect(load("https://forum.example/en/attention?mode=signals")).rejects.toMatchObject({ status: 403 });
    expect(readHelp).toHaveBeenCalledTimes(1);
    const rendered = renderRoute(AttentionRoute, defaultSecurity, "/en/attention", "en", "ltr",
      { id: "security-reader", name: "Reader", canViewModerationAttention: true });
    expect(await screen.findByRole("link", { name: "Security" })).toBeVisible();
    expect(screen.getByRole("link", { name: "Needs attention" })).toHaveAttribute("href", "/en/attention");
    expect(screen.queryByRole("link", { name: "Signals" })).not.toBeInTheDocument();
    rendered.unmount();
    allowed.clear();
    allowed.add("forum.helpDuplicate.manage");
    await expect(load(security)).rejects.toMatchObject({ status: 403 });
    expect(readSecurity).toHaveBeenCalledTimes(2);
  });

  it("requires origin and effective per-kind permission before processing a signal", async () => {
    const ctx = context("en", "ltr");
    const resolveHelpSignal = vi.fn(async () => {});
    const sampleSignal = {
      id: "signal-1", kind: "needs-details" as const,
      topicId: "help-1", targetPostId: null, proposedOriginalTopicId: null,
      submittedByUserId: "reporter", explanation: "Needs context",
      status: "pending" as const, createdAt: new Date(),
      resolvedByUserId: null, resolvedAt: null,
    };
    ctx.set(authSessionContext, {
      user: { id: "manager", name: "Manager", email: "m@example.test", emailVerified: true, createdAt: new Date(), updatedAt: new Date() },
      session: { id: "manager-session", token: "m-token", userId: "manager", expiresAt: new Date(Date.now() + 60_000), createdAt: new Date(), updatedAt: new Date() },
    });
    const has = vi.fn(async (permission: string) => permission === "forum.helpNeedsDetails.manage");
    ctx.set(authorizationContext, { forUser: () => ({ has, resolve: vi.fn() }) } as never);
    ctx.set(forumReaderContext, {
      ...reader, readHelpSignal: async () => sampleSignal,
    });
    ctx.set(forumWriterContext, { resolveHelpSignal } as never);
    const request = (topicId: string, origin: string) => new Request("https://forum.example/en/attention?mode=signals&group=needs-details", {
      method: "POST",
      headers: { Origin: origin },
      body: new URLSearchParams({ intent: "acceptHelpSignal", caseId: "signal-1", topicId }),
    });
    expect(await attentionAction({ request: request("help-1", "https://evil.example"), context: ctx })).toMatchObject({ init: { status: 403 } });
    expect(await attentionAction({ request: request("other-topic", "https://forum.example"), context: ctx })).toMatchObject({ init: { status: 404 } });
    expect(resolveHelpSignal).not.toHaveBeenCalled();
    const success = await attentionAction({ request: request("help-1", "https://forum.example"), context: ctx });
    expect(success).toBeInstanceOf(Response);
    if (!(success instanceof Response)) throw new Error("expected redirect response");
    expect(success.status).toBe(302);
    expect(success.headers.get("Location")).toBe("/en/attention?mode=signals&group=needs-details");
    expect(resolveHelpSignal).toHaveBeenCalledWith({
      signalId: "signal-1", actorId: "manager", resolution: "accepted",
    });
    has.mockImplementation(async () => false);
    const denied = await attentionAction({ request: request("help-1", "https://forum.example"), context: ctx });
    expect(denied).toMatchObject({ init: { status: 403 } });
    expect(resolveHelpSignal).toHaveBeenCalledTimes(1);
  });

  it("rejects stale appeal ids before issuing a moderation mutation", async () => {
    const ctx = context("en", "ltr");
    ctx.set(authSessionContext, {
      user: { id: "manager", name: "Manager", email: "m@example.test", emailVerified: true, createdAt: new Date(), updatedAt: new Date() },
      session: { id: "manager-session", token: "m-token", userId: "manager", expiresAt: new Date(Date.now() + 60_000), createdAt: new Date(), updatedAt: new Date() },
    });
    ctx.set(authorizationContext, {
      forUser: () => ({ has: vi.fn(async () => true), resolve: vi.fn() }),
    } as never);
    ctx.set(forumReaderContext, {
      ...reader,
      readPendingHelpDuplicateAppeal: async () => ({
        id: "appeal-current", relationshipId: "rel-1",
        explanation: "Disputed", createdAt: new Date(),
      }),
    });
    const resolveHelpDuplicateAppeal = vi.fn(async () => {});
    ctx.set(forumWriterContext, { resolveHelpDuplicateAppeal } as never);
    const request = new Request("https://forum.example/en/attention?mode=signals&group=appeals", {
      method: "POST", headers: { Origin: "https://forum.example" },
      body: new URLSearchParams({
        intent: "rejectHelpDuplicateAppeal", topicId: "help-1", caseId: "appeal-stale",
      }),
    });
    expect(await attentionAction({ request, context: ctx })).toMatchObject({ init: { status: 409 } });
    expect(resolveHelpDuplicateAppeal).not.toHaveBeenCalled();
  });

  it("shows My questions only to authenticated users and binds it to the session identity", async () => {
    const requestContext = context("en", "ltr");
    requestContext.set(authSessionContext, {
      user: {
        id: "ada",
        name: "Ada",
        email: "ada@example.test",
        emailVerified: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      session: {
        id: "session-mine",
        token: "token-mine",
        userId: "ada",
        expiresAt: new Date(Date.now() + 60_000),
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    });
    const readHelpSolutionsMine = vi.fn(async () => helpPage);
    requestContext.set(forumReaderContext, { ...reader, readHelpSolutionsMine });
    requestContext.set(authorizationContext, {
      forUser: () => ({
        resolve: vi.fn(),
        has: vi.fn(async () => false),
      }),
    } as never);

    const data = await categoryLoader({
      request: new Request("https://forum.example/en/categories/help-solutions?mode=mine&authorId=lin"),
      params: { locale: "en", categoryId: HELP_SOLUTIONS_CATEGORY_ID },
      context: requestContext,
    });

    expect(readHelpSolutionsMine).toHaveBeenCalledWith("ada", {});
    expect(data.kind).toBe("help-solutions");
    if (data.kind !== "help-solutions") throw new Error("expected Help & solutions page");
    expect(data.mode).toBe("mine");
    expect(data.isAuthenticated).toBe(true);
    expect(data.canAskQuestion).toBe(false);
    expect(data.page.questions).toEqual([
      expect.objectContaining({ id: helpTopic.id, authorName: "Ada" }),
    ]);

    renderRoute(
      CategoryRoute,
      data,
      forumCategoryPath("en", HELP_SOLUTIONS_CATEGORY_ID) + "?mode=mine",
      "en",
      "ltr",
    );
    expect(await screen.findByRole("link", { name: "My questions" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("heading", { level: 2, name: "My questions" })).toBeVisible();
    expect(screen.queryByRole("button", { name: "Ask a question" })).not.toBeInTheDocument();
  });

  it("renders the authenticated My questions empty state", async () => {
    const requestContext = context("en", "ltr");
    requestContext.set(authSessionContext, {
      user: {
        id: "ada",
        name: "Ada",
        email: "ada@example.test",
        emailVerified: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      session: {
        id: "session-mine-empty",
        token: "token-mine-empty",
        userId: "ada",
        expiresAt: new Date(Date.now() + 60_000),
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    });
    requestContext.set(forumReaderContext, {
      ...reader,
      readHelpSolutionsMine: async () => ({ ...helpPage, questions: [] }),
    });
    requestContext.set(authorizationContext, {
      forUser: () => ({
        resolve: vi.fn(),
        has: vi.fn(async () => false),
      }),
    } as never);

    const data = await categoryLoader({
      request: new Request("https://forum.example/en/categories/help-solutions?mode=mine"),
      params: { locale: "en", categoryId: HELP_SOLUTIONS_CATEGORY_ID },
      context: requestContext,
    });
    if (data.kind !== "help-solutions") throw new Error("expected Help & solutions page");

    renderRoute(
      CategoryRoute,
      data,
      forumCategoryPath("en", HELP_SOLUTIONS_CATEGORY_ID) + "?mode=mine",
      "en",
      "ltr",
    );
    expect(await screen.findByText("You have not asked any questions yet.")).toBeVisible();
  });

  it("rejects direct guest access to My questions without querying an author", async () => {
    const requestContext = context("en", "ltr");
    const readHelpSolutionsMine = vi.fn(async () => helpPage);
    requestContext.set(forumReaderContext, { ...reader, readHelpSolutionsMine });

    await expect(categoryLoader({
      request: new Request("https://forum.example/en/categories/help-solutions?mode=mine"),
      params: { locale: "en", categoryId: HELP_SOLUTIONS_CATEGORY_ID },
      context: requestContext,
    })).rejects.toMatchObject({ status: 401 });
    expect(readHelpSolutionsMine).not.toHaveBeenCalled();
  });

  it("keeps duplicate appeal details private and disputed badge moderator-only", async () => {
    const duplicateTopic = {
      ...helpTopic,
      bestAnswerPostId: null,
      duplicateOf: {
        id: "help-original",
        title: "Canonical original question",
      },
      duplicateRelationshipId: "duplicate-relation-1",
      duplicateDisputed: true,
    };
    const pendingAppeal = {
      id: "appeal-1",
      relationshipId: "duplicate-relation-1",
      explanation: "Private appeal reason.",
      createdAt: new Date("2026-10-08T18:00:00Z"),
    };

    const guestReadAppeal = vi.fn(async () => pendingAppeal);
    const guestContext = context("en", "ltr");
    guestContext.set(forumReaderContext, {
      ...reader,
      readTopicPage: async (id) => id === duplicateTopic.id ? duplicateTopic : undefined,
      readPendingHelpDuplicateAppeal: guestReadAppeal,
    });
    const guestData = await topicLoader({
      params: { locale: "en", topicId: duplicateTopic.id },
      context: guestContext,
    });
    expect(guestReadAppeal).not.toHaveBeenCalled();
    expect(guestData.topic.duplicateRelationshipId).toBeNull();
    const guestView = renderRoute(
      TopicRoute,
      guestData,
      forumTopicPath("en", duplicateTopic.id),
      "en",
      "ltr",
    );
    expect(await screen.findByText("Duplicate")).toBeVisible();
    expect(screen.queryByText("Disputed")).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Canonical original question" }))
      .toHaveAttribute("href", forumTopicPath("en", "help-original"));
    expect(screen.queryByText("Private appeal reason.")).not.toBeInTheDocument();
    guestView.unmount();

    const authorReadAppeal = vi.fn(async () => pendingAppeal);
    const authorContext = context("en", "ltr");
    authorContext.set(authSessionContext, {
      user: { id: "ada", name: "Ada", email: "ada@example.test", emailVerified: true, createdAt: new Date(), updatedAt: new Date() },
      session: { id: "author-session", token: "author-token", userId: "ada", expiresAt: new Date(Date.now() + 60_000), createdAt: new Date(), updatedAt: new Date() },
    });
    authorContext.set(authorizationContext, {
      forUser: () => ({
        resolve: vi.fn(),
        has: vi.fn(async () => false),
      }),
    } as never);
    authorContext.set(forumReaderContext, {
      ...reader,
      readTopicPage: async (id) => id === duplicateTopic.id ? duplicateTopic : undefined,
      readPendingHelpDuplicateAppeal: authorReadAppeal,
    });
    const authorData = await topicLoader({
      params: { locale: "en", topicId: duplicateTopic.id },
      context: authorContext,
    });
    expect(authorReadAppeal).toHaveBeenCalledWith(duplicateTopic.id);
    expect(authorData.topic.duplicateRelationshipId).toBeNull();
    const authorView = renderRoute(
      TopicRoute,
      authorData,
      forumTopicPath("en", duplicateTopic.id),
      "en",
      "ltr",
    );
    expect(await screen.findByText("Private appeal reason.")).toBeVisible();
    expect(screen.getByText("This duplicate status is disputed.")).toBeVisible();
    expect(screen.queryByRole("button", { name: "Accept dispute and remove duplicate" })).not.toBeInTheDocument();
    authorView.unmount();

    const managerReadAppeal = vi.fn(async () => pendingAppeal);
    const managerContext = context("en", "ltr");
    managerContext.set(authSessionContext, {
      user: { id: "manager", name: "Manager", email: "manager@example.test", emailVerified: true, createdAt: new Date(), updatedAt: new Date() },
      session: { id: "manager-session", token: "manager-token", userId: "manager", expiresAt: new Date(Date.now() + 60_000), createdAt: new Date(), updatedAt: new Date() },
    });
    managerContext.set(authorizationContext, {
      forUser: () => ({
        resolve: vi.fn(),
        has: vi.fn(async (permission) =>
          permission === "forum.helpDuplicate.manage"
          || permission === "forum.solution.manageAny"
          || permission === "forum.reply.create"
        ),
      }),
    } as never);
    managerContext.set(forumReaderContext, {
      ...reader,
      readTopicPage: async (id) => id === duplicateTopic.id ? duplicateTopic : undefined,
      readPendingHelpDuplicateAppeal: managerReadAppeal,
    });
    const managerData = await topicLoader({
      params: { locale: "en", topicId: duplicateTopic.id },
      context: managerContext,
    });
    expect(managerReadAppeal).toHaveBeenCalledWith(duplicateTopic.id);
    expect(managerData.canManageHelpDuplicate).toBe(true);
    expect(managerData.topic.duplicateRelationshipId).toBe("duplicate-relation-1");
    expect(managerData.canReply).toBe(true);
    const managerView = renderRoute(
      TopicRoute,
      managerData,
      forumTopicPath("en", duplicateTopic.id),
      "en",
      "ltr",
      {id:"manager",name:"Manager"},
    );
    expect(await screen.findByText("Private appeal reason.")).toBeVisible();
    expect(screen.getByText("Disputed")).toBeVisible();
    expect(screen.getByText("Started by Ada")).toBeVisible();
    expect(screen.queryByText("Select as best answer")).not.toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Add reply" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Reply" })).not.toBeInTheDocument();
    fireEvent.click(await screen.findByText("Quick actions"));
    expect(screen.queryByRole("button", { name: "Mark solved" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Accept dispute and remove duplicate" })).toBeVisible();
    expect(screen.getByRole("button", { name: "Reject dispute" })).toBeVisible();
    expect(document.querySelector<HTMLInputElement>(
      'input[name="expectedRelationshipId"]',
    )).toHaveValue("duplicate-relation-1");
    expect(document.querySelectorAll<HTMLInputElement>(
      'input[name="expectedAppealId"][value="appeal-1"]',
    )).toHaveLength(2);
    managerView.unmount();

    const degradedAuthorContext = context("en", "ltr");
    degradedAuthorContext.set(authSessionContext, {
      user: { id: "ada", name: "Ada", email: "ada@example.test", emailVerified: true, createdAt: new Date(), updatedAt: new Date() },
      session: { id: "degraded-author-session", token: "degraded-author-token", userId: "ada", expiresAt: new Date(Date.now() + 60_000), createdAt: new Date(), updatedAt: new Date() },
    });
    degradedAuthorContext.set(authorizationContext, {
      forUser: () => ({
        resolve: vi.fn(),
        has: vi.fn(async () => false),
      }),
    } as never);
    degradedAuthorContext.set(forumReaderContext, {
      ...reader,
      readTopicPage: async (id) => id === duplicateTopic.id ? duplicateTopic : undefined,
      readPendingHelpDuplicateAppeal: vi.fn(async () => {
        throw new ForumStorageUnavailableError();
      }),
    });
    const degradedAuthorData = await topicLoader({
      params: { locale: "en", topicId: duplicateTopic.id },
      context: degradedAuthorContext,
    });
    const degradedAuthorView = renderRoute(
      TopicRoute,
      degradedAuthorData,
      forumTopicPath("en", duplicateTopic.id),
      "en",
      "ltr",
    );
    expect(await screen.findByText("This duplicate status is disputed.")).toBeVisible();
    expect(screen.queryByText("Private appeal reason.")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Submit dispute" })).not.toBeInTheDocument();
    degradedAuthorView.unmount();
  });

  it("submits the observed duplicate relationship from the author form without disclosing it to guests", async () => {
    const duplicateTopic = {
      ...helpTopic,
      bestAnswerPostId: null,
      duplicateOf: { id: "help-original", title: "Original question" },
      duplicateRelationshipId: "observed-relationship-r1",
      duplicateDisputed: false,
    };
    const guestContext = context("en", "ltr");
    guestContext.set(forumReaderContext, {
      ...reader, readTopicPage: async () => duplicateTopic,
    });
    const guestData = await topicLoader({
      params: { locale: "en", topicId: duplicateTopic.id }, context: guestContext,
    });
    expect(guestData.topic.duplicateRelationshipId).toBeNull();
    expect(guestData.appealExpectedRelationshipId).toBeNull();
    const guestView = renderRoute(
      TopicRoute, guestData, forumTopicPath("en", duplicateTopic.id), "en", "ltr",
    );
    expect(document.querySelector(".help-duplicate-appeal-form")).toBeNull();
    guestView.unmount();

    const authorContext = context("en", "ltr");
    authorContext.set(authSessionContext, {
      user: { id: "ada", name: "Ada", email: "ada@example.test", emailVerified: true, createdAt: new Date(), updatedAt: new Date() },
      session: { id: "author-appeal-session", token: "author-appeal-token", userId: "ada", expiresAt: new Date(Date.now() + 60_000), createdAt: new Date(), updatedAt: new Date() },
    });
    authorContext.set(authorizationContext, {
      forUser: () => ({ resolve: vi.fn(), has: vi.fn(async () => false) }),
    } as never);
    authorContext.set(forumReaderContext, {
      ...reader, readTopicPage: async () => duplicateTopic,
    });
    const authorData = await topicLoader({
      params: { locale: "en", topicId: duplicateTopic.id }, context: authorContext,
    });
    expect(authorData.topic.duplicateRelationshipId).toBeNull();
    expect(authorData.appealExpectedRelationshipId).toBe("observed-relationship-r1");
    renderRoute(TopicRoute, authorData, forumTopicPath("en", duplicateTopic.id), "en", "ltr");
    expect(await screen.findByRole("button", { name: "Submit dispute" })).toBeVisible();
    expect(document.querySelector<HTMLInputElement>(
      '.help-duplicate-appeal-form input[name="expectedRelationshipId"]',
    )).toHaveValue("observed-relationship-r1");
  });

  it("duplicate-only permission does not expose an empty admin panel on ordinary topics", async () => {
    const requestContext = context("en", "ltr");
    requestContext.set(authSessionContext, {
      user: { id: "duplicate-manager", name: "Duplicate manager", email: "duplicate@example.test", emailVerified: true, createdAt: new Date(), updatedAt: new Date() },
      session: { id: "duplicate-manager-session", token: "duplicate-manager-token", userId: "duplicate-manager", expiresAt: new Date(Date.now() + 60_000), createdAt: new Date(), updatedAt: new Date() },
    });
    requestContext.set(authorizationContext, {
      forUser: () => ({
        resolve: vi.fn(),
        has: vi.fn(async (permission) => permission === "forum.helpDuplicate.manage"),
      }),
    } as never);

    const data = await topicLoader({
      params: { locale: "en", topicId: topic.id },
      context: requestContext,
    });
    expect(data.canManageHelpDuplicate).toBe(false);
    expect(data.canUseAdminPanel).toBe(false);

    renderRoute(TopicRoute, data, forumTopicPath("en", topic.id), "en", "ltr");
    expect(screen.queryByText("Quick actions")).not.toBeInTheDocument();
  });

  it("shows outdated and duplicate publicly while keeping disputed moderator-only in Help lists", async () => {
    const moderatedPage = {
      ...helpPage,
      questions: [
        {
          ...solvedHelpPage.questions[0]!,
          solutionModerationStatus: "outdated" as const,
          solutionOutdatedReason: "The provider removed the API used by this workaround.",
          solutionOutdatedReasonKind: null,
          duplicateOf: null,
          duplicateDisputed: false,
        },
        {
          ...helpPage.questions[0]!,
          id: "help-duplicate-list-question",
          title: "Repeated unresolved question",
          isSolved: false,
          hasBestAnswer: false,
          solutionModerationStatus: null,
          solutionOutdatedReason: null,
          solutionOutdatedReasonKind: null,
          duplicateOf: { id: "help-original", title: "Canonical original question" },
          duplicateDisputed: true,
        },
      ],
    };
    const guestContext = context("en", "ltr");
    guestContext.set(forumReaderContext, {
      ...reader,
      readHelpSolutionsAll: async () => moderatedPage,
    });

    const guestData = await categoryLoader({
      request: new Request("https://forum.example/en/categories/help-solutions?mode=all"),
      params: { locale: "en", categoryId: HELP_SOLUTIONS_CATEGORY_ID },
      context: guestContext,
    });
    if (guestData.kind !== "help-solutions") throw new Error("expected Help & solutions page");
    const guestView = renderRoute(
      CategoryRoute,
      guestData,
      forumCategoryPath("en", HELP_SOLUTIONS_CATEGORY_ID) + "?mode=all",
      "en",
      "ltr",
    );
    await waitFor(() => expect(document.querySelector(".help-question-duplicate")).toHaveTextContent("Duplicate"));
    expect(screen.getByText("Solution outdated")).toBeVisible();
    expect(screen.queryByText("Best answer")).not.toBeInTheDocument();
    expect(screen.queryByText("Disputed")).not.toBeInTheDocument();
    guestView.unmount();

    const managerContext = context("en", "ltr");
    managerContext.set(forumReaderContext, {
      ...reader,
      readHelpSolutionsAll: async () => moderatedPage,
    });
    managerContext.set(authSessionContext, {
      user: { id: "manager", name: "Manager", email: "manager@example.test", emailVerified: true, createdAt: new Date(), updatedAt: new Date() },
      session: { id: "manager-session", token: "manager-token", userId: "manager", expiresAt: new Date(Date.now() + 60_000), createdAt: new Date(), updatedAt: new Date() },
    });
    managerContext.set(authorizationContext, {
      forUser: () => ({
        resolve: vi.fn(),
        has: vi.fn(async (permission) =>
          permission === "forum.solution.manageAny" || permission === "forum.helpDuplicate.manage"
        ),
      }),
    } as never);

    const managerData = await categoryLoader({
      request: new Request("https://forum.example/en/categories/help-solutions?mode=all"),
      params: { locale: "en", categoryId: HELP_SOLUTIONS_CATEGORY_ID },
      context: managerContext,
    });
    if (managerData.kind !== "help-solutions") throw new Error("expected Help & solutions page");
    expect(managerData.canViewSolutionModeration).toBe(true);
    expect(managerData.canViewDuplicateDispute).toBe(true);
    renderRoute(
      CategoryRoute,
      managerData,
      forumCategoryPath("en", HELP_SOLUTIONS_CATEGORY_ID) + "?mode=all",
      "en",
      "ltr",
    );
    await waitFor(() => expect(document.querySelector(".help-question-duplicate")).toHaveTextContent("Duplicate"));
    expect(screen.getByText("Disputed")).toBeVisible();
    expect(screen.getByText("Solution outdated")).toBeVisible();
    expect(screen.queryByText("Best answer")).not.toBeInTheDocument();

    cleanup();
    const topicContext = context("en", "ltr");
    topicContext.set(forumReaderContext, {
      ...reader,
      readTopicPage: async (id) => id === helpTopic.id
        ? {
            ...helpTopic,
            isSolved: true,
            posts: helpTopic.posts.map((post) => post.id === "help-answer"
              ? {
                  ...post,
                  solutionModerationStatus: "outdated" as const,
                  solutionOutdatedReason: "The provider removed the API used by this workaround.",
                  solutionOutdatedReasonKind: null,
                }
              : post),
          }
        : undefined,
    });
    topicContext.set(authSessionContext, {
      user: { id: "manager", name: "Manager", email: "manager@example.test", emailVerified: true, createdAt: new Date(), updatedAt: new Date() },
      session: { id: "manager-session", token: "manager-token", userId: "manager", expiresAt: new Date(Date.now() + 60_000), createdAt: new Date(), updatedAt: new Date() },
    });
    topicContext.set(authorizationContext, {
      forUser: () => ({
        resolve: vi.fn(),
        has: vi.fn(async (permission) =>
          permission === "forum.solution.manageAny" || permission === "forum.helpDuplicate.manage"
        ),
      }),
    } as never);
    const topicData = await topicLoader({
      params: { locale: "en", topicId: helpTopic.id },
      context: topicContext,
    });
    expect(topicData.canModerateHelpSolution).toBe(true);
    expect(topicData.canUseAdminPanel).toBe(true);
    renderRoute(TopicRoute, topicData, forumTopicPath("en", helpTopic.id), "en", "ltr",
      {id:"manager",name:"Manager"});
    expect(await screen.findByText("Why this solution is outdated")).toBeVisible();
    const bestAnswer = screen.getByText("Best answer").closest("li");
    expect(bestAnswer).not.toBeNull();
    if (!bestAnswer) throw new Error("expected best answer message");
    expect(bestAnswer).toHaveTextContent("Solution outdated");
    expect(within(bestAnswer).getByText("The provider removed the API used by this workaround.")).toBeVisible();
    expect(bestAnswer.querySelector(".forum-post-content")?.lastElementChild).toHaveClass("solution-outdated-reason");
    expect(screen.queryByText("Topic tools")).not.toBeInTheDocument();
    fireEvent.click(screen.getByText("Quick actions"));
    expect(screen.getByRole("textbox", { name: "Reason the solution is outdated" }))
      .toHaveValue("The provider removed the API used by this workaround.");
    expect(screen.getByRole("button", { name: "Mark as needs review" })).toBeVisible();
    expect(screen.getByRole("button", { name: "Mark solution outdated" })).toBeVisible();
    expect(screen.getByRole("button", { name: "Clear solution status" })).toBeVisible();
    expect(screen.queryByRole("button", { name: "Confirm duplicate" })).not.toBeInTheDocument();
  });

  it("keeps needs-review topic badge hidden from public readers and visible to moderators", async () => {
    const needsReviewTopic = {
      ...helpTopic,
      isSolved: true,
      posts: helpTopic.posts.map((post) => post.id === "help-answer"
        ? { ...post, solutionModerationStatus: "needs-review" as const }
        : post),
    };

    const guestContext = context("en", "ltr");
    guestContext.set(forumReaderContext, {
      ...reader,
      readTopicPage: async (id) => id === needsReviewTopic.id ? needsReviewTopic : undefined,
    });
    const guestData = await topicLoader({
      params: { locale: "en", topicId: needsReviewTopic.id },
      context: guestContext,
    });
    const guestView = renderRoute(
      TopicRoute,
      guestData,
      forumTopicPath("en", needsReviewTopic.id),
      "en",
      "ltr",
    );
    expect(screen.queryByText("Needs review")).not.toBeInTheDocument();
    guestView.unmount();

    const managerContext = context("en", "ltr");
    managerContext.set(forumReaderContext, {
      ...reader,
      readTopicPage: async (id) => id === needsReviewTopic.id ? needsReviewTopic : undefined,
    });
    managerContext.set(authSessionContext, {
      user: { id: "manager", name: "Manager", email: "manager@example.test", emailVerified: true, createdAt: new Date(), updatedAt: new Date() },
      session: { id: "manager-session", token: "manager-token", userId: "manager", expiresAt: new Date(Date.now() + 60_000), createdAt: new Date(), updatedAt: new Date() },
    });
    managerContext.set(authorizationContext, {
      forUser: () => ({
        resolve: vi.fn(),
        has: vi.fn(async (permission) => permission === "forum.solution.manageAny"),
      }),
    } as never);
    const managerData = await topicLoader({
      params: { locale: "en", topicId: needsReviewTopic.id },
      context: managerContext,
    });
    renderRoute(
      TopicRoute,
      managerData,
      forumTopicPath("en", needsReviewTopic.id),
      "en",
      "ltr",
    );
    expect(await screen.findByText("Needs review")).toBeVisible();
  });

  it("keeps needs-review hidden from public Help lists and visible to moderators", async () => {
    const reviewPage = {
      ...solvedHelpPage,
      questions: solvedHelpPage.questions.map((question) => ({
        ...question,
        solutionModerationStatus: "needs-review" as const,
        solutionOutdatedReason: null,
        solutionOutdatedReasonKind: null,
      })),
    };

    const guestContext = context("en", "ltr");
    guestContext.set(forumReaderContext, {
      ...reader,
      readHelpSolutionsSolved: async () => reviewPage,
    });
    const guestData = await categoryLoader({
      request: new Request("https://forum.example/en/categories/help-solutions?mode=solutions"),
      params: { locale: "en", categoryId: HELP_SOLUTIONS_CATEGORY_ID },
      context: guestContext,
    });
    if (guestData.kind !== "help-solutions") throw new Error("expected Help & solutions page");
    const guestView = renderRoute(
      CategoryRoute,
      guestData,
      forumCategoryPath("en", HELP_SOLUTIONS_CATEGORY_ID) + "?mode=solutions",
      "en",
      "ltr",
    );
    expect(screen.queryByText("Needs review")).not.toBeInTheDocument();
    guestView.unmount();

    const managerContext = context("en", "ltr");
    managerContext.set(forumReaderContext, {
      ...reader,
      readHelpSolutionsSolved: async () => reviewPage,
    });
    managerContext.set(authSessionContext, {
      user: { id: "manager", name: "Manager", email: "manager@example.test", emailVerified: true, createdAt: new Date(), updatedAt: new Date() },
      session: { id: "manager-session", token: "manager-token", userId: "manager", expiresAt: new Date(Date.now() + 60_000), createdAt: new Date(), updatedAt: new Date() },
    });
    managerContext.set(authorizationContext, {
      forUser: () => ({
        resolve: vi.fn(),
        has: vi.fn(async (permission) => permission === "forum.solution.manageAny"),
      }),
    } as never);
    const managerData = await categoryLoader({
      request: new Request("https://forum.example/en/categories/help-solutions?mode=solutions"),
      params: { locale: "en", categoryId: HELP_SOLUTIONS_CATEGORY_ID },
      context: managerContext,
    });
    if (managerData.kind !== "help-solutions") throw new Error("expected Help & solutions page");
    renderRoute(
      CategoryRoute,
      managerData,
      forumCategoryPath("en", HELP_SOLUTIONS_CATEGORY_ID) + "?mode=solutions",
      "en",
      "ltr",
    );
    await waitFor(() => expect(document.querySelector(".help-question-solution-moderation.is-needs-review")).toHaveTextContent("Needs review"));
  });

  it("resets a stale outdated reason when the authoritative best answer changes on revalidation", async () => {
    const buildData = (bestAnswerPostId: string, outdatedReason: string | null) => {
      const solvedTopic = {
        ...helpTopic,
        isSolved: true,
        bestAnswerPostId,
        posts: helpTopic.posts.map((post) => {
          if (post.id === "help-answer") {
            return {
              ...post,
              solutionModerationStatus: bestAnswerPostId === post.id && outdatedReason ? "outdated" as const : null,
              solutionOutdatedReason: bestAnswerPostId === post.id ? outdatedReason : null,
              solutionOutdatedReasonKind: null,
            };
          }
          return {
            ...post,
            solutionModerationStatus: null,
            solutionOutdatedReason: null,
            solutionOutdatedReasonKind: null,
          };
        }),
      };
      return topicRenderData(solvedTopic, {
        canManageSolution: true,
        canManageAnySolution: true,
        canModerateHelpSolution: true,
        canUseAdminPanel: true,
      });
    };

    let currentData = buildData("help-answer", "Persisted old reason.");
    const router = createMemoryRouter([{
      id: "page",
      path: "*",
      Component: TopicRoute,
      loader: () => currentData,
    }], {
      initialEntries: [forumTopicPath("en", helpTopic.id)],
    });
    render(
      <div lang="en" dir="ltr">
        <I18nextProvider i18n={runtime("en", "ltr")}>
          <RouterProvider router={router} />
        </I18nextProvider>
      </div>,
    );

    fireEvent.click(await screen.findByText("Quick actions"));
    expect(document.querySelectorAll<HTMLInputElement>(
      'input[name="expectedBestAnswerPostId"][value="help-answer"]',
    )).toHaveLength(3);
    const reason = screen.getByRole("textbox", { name: "Reason the solution is outdated" });
    expect(reason).toHaveValue("Persisted old reason.");
    fireEvent.change(reason, { target: { value: "Unsaved stale reason." } });
    expect(reason).toHaveValue("Unsaved stale reason.");

    currentData = buildData("help-followup", null);
    await router.revalidate();

    await waitFor(() => {
      expect(screen.getByRole("textbox", { name: "Reason the solution is outdated" })).toHaveValue("");
    });
  });

  it("filters Solutions mode to solved questions and keeps All as the canonical default", async () => {
    const requestContext = context("en", "ltr");
    const data = await categoryLoader({
      request: new Request("https://forum.example/en/categories/help-solutions?mode=solutions"),
      params: { locale: "en", categoryId: HELP_SOLUTIONS_CATEGORY_ID },
      context: requestContext,
    });

    expect(data.kind).toBe("help-solutions");
    if (data.kind !== "help-solutions") throw new Error("expected Help & solutions page");
    expect(data.mode).toBe("solutions");
    expect(data.page.questions).toEqual([
      expect.objectContaining({ id: helpTopic.id, isSolved: true }),
    ]);

    renderRoute(
      CategoryRoute,
      data,
      forumCategoryPath("en", HELP_SOLUTIONS_CATEGORY_ID) + "?mode=solutions",
      "en",
      "ltr",
    );
    expect(await screen.findByRole("link", { name: "Solutions" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("link", { name: "All" }))
      .toHaveAttribute("href", forumCategoryPath("en", HELP_SOLUTIONS_CATEGORY_ID));
    expect(screen.getByRole("heading", { level: 2, name: "Solved questions" })).toBeVisible();
    expect(screen.queryByText("Open")).not.toBeInTheDocument();
    expect(document.querySelector(".help-question-status.is-solved")).toHaveTextContent("Solved");
  });
});
describe("Popular topics", () => {
  it("loads all three activity periods and keeps topic links locale-aware", async () => {
    const data = await popularLoader({
      params: { locale: "en" },
      context: context("en", "ltr"),
    });

    expect(data.periods["24h"][0]).toMatchObject({ id: topic.id, activityCount: 3 });
    expect(data.periods["7d"][0]).toMatchObject({ id: topic.id, activityCount: 5 });
    expect(data.periods["30d"][0]).toMatchObject({ id: topic.id, activityCount: 8 });

    renderRoute(PopularRoute, data, forumPopularPath("en"), "en", "ltr");

    expect(await screen.findByRole("heading", { level: 1, name: "Popular topics" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 2, name: "24 hours" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 2, name: "7 days" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 2, name: "30 days" })).toBeInTheDocument();

    const links = screen.getAllByRole("link", { name: /How do I type an API\?/ });
    expect(links).toHaveLength(3);
    for (const link of links) {
      expect(link).toHaveAttribute("href", forumTopicPath("en", topic.id));
    }
    expect(screen.getByText("3 messages")).toBeInTheDocument();
    expect(screen.getByText("5 messages")).toBeInTheDocument();
    expect(screen.getByText("8 messages")).toBeInTheDocument();
  });
});

describe("Forum search", () => {
  function renderNavigableSearch(initialSearch: string) {
    const loadedQueries: string[] = [];
    const router = createMemoryRouter([{
      id: "search",
      path: "/en/search",
      Component: SearchRoute,
      loader: ({ request }) => {
        loadedQueries.push(new URL(request.url).searchParams.get("q") ?? "");
        return searchLoader({
          request,
          params: { locale: "en" },
          context: context("en", "ltr"),
        });
      },
    }], { initialEntries: ["/en/search" + initialSearch] });

    render(
      <div lang="en" dir="ltr">
        <I18nextProvider i18n={runtime("en", "ltr")}>
          <HeaderAuthProvider initialUser={null}>
            <RouterProvider router={router} />
          </HeaderAuthProvider>
        </I18nextProvider>
      </div>,
    );

    return {
      router,
      loadedQueries,
      searchbox: () => screen.getByRole("searchbox", { name: "Search query" }),
      submit: () => fireEvent.click(within(screen.getByRole("search")).getByRole("button")),
      rawQuery: () => new URLSearchParams(router.state.location.search).get("q"),
    };
  }

  it("resets a dirty input on normalized-equivalent GET and Back/Forward entries", async () => {
    const search = renderNavigableSearch("?q=TypeScript");
    const equivalentRaw = "  ＴｙｐｅＳｃｒｉｐｔ  ";

    expect(await screen.findByRole("link", { name: /How do I type an API\?/u })).toBeInTheDocument();
    expect(search.rawQuery()).toBe("TypeScript");
    expect(search.searchbox()).toHaveValue("TypeScript");

    fireEvent.change(search.searchbox(), { target: { value: equivalentRaw } });
    expect(search.searchbox()).toHaveValue(equivalentRaw);
    search.submit();

    await waitFor(() => expect(search.rawQuery()).toBe(equivalentRaw));
    await waitFor(() => expect(search.searchbox()).toHaveValue("TypeScript"));
    expect(search.router.state.loaderData.search).toMatchObject({ query: "TypeScript" });
    expect(screen.getByRole("link", { name: /How do I type an API\?/u })).toBeInTheDocument();

    fireEvent.change(search.searchbox(), { target: { value: "Unsaved unrelated query" } });
    expect(search.searchbox()).toHaveValue("Unsaved unrelated query");
    expect(screen.getByRole("link", { name: /How do I type an API\?/u })).toBeInTheDocument();

    await search.router.navigate(-1);
    await waitFor(() => expect(search.rawQuery()).toBe("TypeScript"));
    await waitFor(() => expect(search.searchbox()).toHaveValue("TypeScript"));
    expect(search.router.state.loaderData.search).toMatchObject({ query: "TypeScript" });
    expect(screen.getByRole("link", { name: /How do I type an API\?/u })).toBeInTheDocument();

    fireEvent.change(search.searchbox(), { target: { value: "Another unsaved draft" } });
    await search.router.navigate(1);
    await waitFor(() => expect(search.rawQuery()).toBe(equivalentRaw));
    await waitFor(() => expect(search.searchbox()).toHaveValue("TypeScript"));
    expect(search.router.state.loaderData.search).toMatchObject({ query: "TypeScript" });
    expect(screen.getByRole("link", { name: /How do I type an API\?/u })).toBeInTheDocument();
    expect(search.loadedQueries).toContain(equivalentRaw);
  });

  it("resets a dirty input for empty and whitespace-equivalent history entries", async () => {
    const search = renderNavigableSearch("?q=");
    expect(await screen.findByRole("heading", { level: 1, name: "Search" })).toBeInTheDocument();
    expect(search.rawQuery()).toBe("");
    expect(search.searchbox()).toHaveValue("");
    expect(search.router.state.loaderData.search).toMatchObject({ query: "", results: [] });

    fireEvent.change(search.searchbox(), { target: { value: "   " } });
    expect(search.searchbox()).toHaveValue("   ");
    search.submit();
    await waitFor(() => expect(search.rawQuery()).toBe("   "));
    await waitFor(() => expect(search.searchbox()).toHaveValue(""));
    expect(search.router.state.loaderData.search).toMatchObject({ query: "", results: [] });

    fireEvent.change(search.searchbox(), { target: { value: "Unsaved query" } });
    expect(search.searchbox()).toHaveValue("Unsaved query");
    expect(screen.queryByRole("link", { name: /How do I type an API\?/u })).not.toBeInTheDocument();

    await search.router.navigate(-1);
    await waitFor(() => expect(search.rawQuery()).toBe(""));
    await waitFor(() => expect(search.searchbox()).toHaveValue(""));
    expect(search.router.state.loaderData.search).toMatchObject({ query: "", results: [] });

    fireEvent.change(search.searchbox(), { target: { value: "Unsaved again" } });
    await search.router.navigate(1);
    await waitFor(() => expect(search.rawQuery()).toBe("   "));
    await waitFor(() => expect(search.searchbox()).toHaveValue(""));
    expect(search.router.state.loaderData.search).toMatchObject({ query: "", results: [] });
    expect(search.loadedQueries).toContain("   ");
  });

  it("keeps URL, results, and search field synchronized through GET navigation and history", async () => {
    const loadedQueries: string[] = [];
    const router = createMemoryRouter([{
      path: "/en/search",
      Component: SearchRoute,
      loader: ({ request }) => {
        loadedQueries.push(new URL(request.url).searchParams.get("q") ?? "");
        return searchLoader({
          request,
          params: { locale: "en" },
          context: context("en", "ltr"),
        });
      },
    }], { initialEntries: ["/en/search?q=TypeScript"] });

    render(
      <div lang="en" dir="ltr">
        <I18nextProvider i18n={runtime("en", "ltr")}>
          <HeaderAuthProvider initialUser={null}>
            <RouterProvider router={router} />
          </HeaderAuthProvider>
        </I18nextProvider>
      </div>,
    );

    const searchbox = () => screen.getByRole("searchbox", { name: "Search query" });
    const submitSearch = () => fireEvent.click(
      within(screen.getByRole("search")).getByRole("button"),
    );
    const resultLink = () => screen.getByRole("link", { name: /How do I type an API\?/u });

    expect(await screen.findByRole("link", { name: /How do I type an API\?/u })).toBeInTheDocument();
    expect(router.state.location.search).toBe("?q=TypeScript");
    expect(searchbox()).toHaveValue("TypeScript");

    // Editing the input must not change committed search results before submit.
    fireEvent.change(searchbox(), { target: { value: "WebAssembly" } });
    expect(searchbox()).toHaveValue("WebAssembly");
    expect(resultLink()).toBeInTheDocument();
    submitSearch();

    await waitFor(() => expect(router.state.location.search).toBe("?q=WebAssembly"));
    expect(await screen.findByText("No topics found for “WebAssembly”.")).toBeInTheDocument();
    expect(searchbox()).toHaveValue("WebAssembly");

    await router.navigate(-1);
    await waitFor(() => expect(router.state.location.search).toBe("?q=TypeScript"));
    expect(await screen.findByRole("link", { name: /How do I type an API\?/u })).toBeInTheDocument();
    expect(searchbox()).toHaveValue("TypeScript");

    await router.navigate(1);
    await waitFor(() => expect(router.state.location.search).toBe("?q=WebAssembly"));
    expect(await screen.findByText("No topics found for “WebAssembly”.")).toBeInTheDocument();
    expect(searchbox()).toHaveValue("WebAssembly");

    fireEvent.change(searchbox(), { target: { value: "" } });
    submitSearch();
    await waitFor(() => expect(router.state.location.search).toBe("?q="));
    await waitFor(() => expect(searchbox()).toHaveValue(""));
    expect(screen.queryByRole("link", { name: /How do I type an API\?/u })).not.toBeInTheDocument();
    expect(loadedQueries).toContain("TypeScript");
    expect(loadedQueries).toContain("WebAssembly");
    expect(loadedQueries.at(-1)).toBe("");
  });

  it("loads a query through the public reader and keeps result links locale-aware", async () => {
    const request = new Request("https://forum.example/en/search?q=TypeScript");
    const data = await searchLoader({
      request,
      params: { locale: "en" },
      context: context("en", "ltr"),
    });

    expect(data.query).toBe("TypeScript");
    expect(data.results).toHaveLength(1);

    renderRoute(SearchRoute, data, forumSearchPath("en") + "?q=TypeScript", "en", "ltr");

    expect(await screen.findByRole("heading", { level: 1, name: "Search" })).toBeInTheDocument();
    expect(screen.getByRole("searchbox", { name: "Search query" })).toHaveValue("TypeScript");
    expect(screen.getByRole("link", { name: /How do I type an API\?/ }))
      .toHaveAttribute("href", forumTopicPath("en", topic.id));
    expect(screen.getByText("#TypeScript")).toBeInTheDocument();
  });

  it("renders a truthful no-results state", async () => {
    const data = await searchLoader({
      request: new Request("https://forum.example/en/search?q=WebAssembly"),
      params: { locale: "en" },
      context: context("en", "ltr"),
    });

    renderRoute(SearchRoute, data, forumSearchPath("en") + "?q=WebAssembly", "en", "ltr");
    expect(await screen.findByText("No topics found for “WebAssembly”.")).toBeInTheDocument();
  });
});

describe("Technology tags", () => {
  it("loads the tag index and a filtered tag page with locale-aware topic links", async () => {
    const indexData = await tagsLoader({ params: { locale: "en" }, context: context("en", "ltr") });
    renderRoute(TagsRoute, indexData, forumTagsPath("en"), "en", "ltr");
    expect(await screen.findByRole("heading", { level: 1, name: "Technology tags" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /#TypeScript/ })).toHaveAttribute("href", forumTagPath("en", "typescript"));

    cleanup();
    const pageData = await tagLoader({ params: { locale: "en", tagKey: "typescript" }, context: context("en", "ltr") });
    renderRoute(TagRoute, pageData, forumTagPath("en", "typescript"), "en", "ltr");
    expect(await screen.findByRole("heading", { level: 1, name: "#TypeScript" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /How do I type an API\?/ })).toHaveAttribute("href", forumTopicPath("en", topic.id));
  });
});

describe("DISCOVERY-01 generic public topic location", () => {
  const publicHelp = {
    id: helpTopic.id,
    title: helpTopic.title.originalContent,
    sourceLocale: helpTopic.title.sourceLocale,
    authorName: helpTopic.authorName,
    section: null,
    category: { id: HELP_SOLUTIONS_CATEGORY_ID, name: "Help & solutions" },
  };
  const publicNormal = {
    id: topic.id,
    title: topic.title.originalContent,
    sourceLocale: topic.title.sourceLocale,
    authorName: topic.authorName,
    section: { id: section.id, name: section.name },
    category: section.category,
  };
  const checkCards = async () => {
    const helpCard = await screen.findByRole("link", { name: /Why does my Worker lose auth state\?/u });
    const normalCard = screen.getByRole("link", { name: /How do I type an API\?/u });
    expect(helpCard).toHaveAttribute("href", forumTopicPath("en", helpTopic.id));
    expect(within(helpCard).getByText("Help & solutions")).toBeInTheDocument();
    expect(within(helpCard).queryByText("Questions")).not.toBeInTheDocument();
    expect(helpCard.textContent).not.toContain(" / ");
    expect(normalCard).toHaveAttribute("href", forumTopicPath("en", topic.id));
    expect(within(normalCard).getByText("Development")).toBeInTheDocument();
    expect(within(normalCard).getByText("TypeScript")).toBeInTheDocument();
  };

  it("does not expose service-section metadata in the public Unanswered loader or cards", async () => {
    vi.spyOn(reader, "readUnanswered").mockResolvedValue([
      { ...publicHelp, createdAt: helpTopic.createdAt },
      { ...publicNormal, createdAt: topic.createdAt },
    ]);
    const loaded = await unansweredLoader({ params: { locale: "en" }, context: context() });
    expect(JSON.stringify(loaded)).not.toContain(HELP_SOLUTIONS_SERVICE_SECTION_ID);
    expect(JSON.stringify(loaded)).not.toContain('"Questions"');
    renderRoute(UnansweredRoute, loaded, forumUnansweredPath("en"), "en", "ltr");
    await checkCards();
  });

  it("keeps both kinds of topic discoverable through Search and Tag detail", async () => {
    vi.spyOn(reader, "search").mockResolvedValue([
      { ...publicHelp, activityAt: helpTopic.createdAt, postCount: helpTopic.posts.length, tags: helpTopic.tags },
      { ...publicNormal, activityAt: topic.createdAt, postCount: topic.posts.length, tags: topic.tags },
    ]);
    const loaded = await searchLoader({
      request: new Request("https://forum.example/en/search?q=discovery"),
      params: { locale: "en" },
      context: context(),
    });
    expect(JSON.stringify(loaded)).not.toContain(HELP_SOLUTIONS_SERVICE_SECTION_ID);
    renderRoute(SearchRoute, loaded, forumSearchPath("en") + "?q=discovery", "en", "ltr");
    await checkCards();

    cleanup();
    vi.spyOn(reader, "readTag").mockResolvedValue({
      tag: { key: "discovery", name: "Discovery" },
      topics: [
        { ...publicHelp, postCount: helpTopic.posts.length, createdAt: helpTopic.createdAt, tags: helpTopic.tags },
        { ...publicNormal, postCount: topic.posts.length, createdAt: topic.createdAt, tags: topic.tags },
      ],
    });
    const tagged = await tagLoader({ params: { locale: "en", tagKey: "discovery" }, context: context() });
    expect(JSON.stringify(tagged)).not.toContain(HELP_SOLUTIONS_SERVICE_SECTION_ID);
    renderRoute(TagRoute, tagged, forumTagPath("en", "discovery"), "en", "ltr");
    await checkCards();
  });

  it("shows category-only Help identity in authenticated Unread/New cards", async () => {
    const loaded = { locale: "en", accountId: "unread-reader", topics: [
      { ...publicHelp, state: "new" as const, firstUnreadPostId: helpTopic.posts[0]!.id,
        latestPostId: helpTopic.posts[0]!.id, unreadCount: 1, activityAt: helpTopic.createdAt },
      { ...publicNormal, state: "unread" as const, firstUnreadPostId: topic.posts[0]!.id,
        latestPostId: topic.posts[0]!.id, unreadCount: 1, activityAt: topic.createdAt },
    ] };
    expect(JSON.stringify(loaded)).not.toContain(HELP_SOLUTIONS_SERVICE_SECTION_ID);
    renderRoute(UnreadRoute, loaded, "/en/unread", "en", "ltr", { id: loaded.accountId, name: "Unread reader" });
    const helpCard = await screen.findByRole("link", { name: /Why does my Worker lose auth state\?/u });
    const normalCard = screen.getByRole("link", { name: /How do I type an API\?/u });
    expect(helpCard).toHaveAttribute("href", forumTopicPath("en", helpTopic.id) + "?post=help-question-post#post-help-question-post");
    expect(within(helpCard).getByText("Help & solutions")).toBeInTheDocument();
    expect(within(helpCard).queryByText("Questions")).not.toBeInTheDocument();
    expect(within(normalCard).getByText("TypeScript")).toBeInTheDocument();
  });
});

describe("Unanswered topics", () => {
  it("loads unanswered topics and keeps topic links locale-aware", async () => {
    const data = await unansweredLoader({
      params: { locale: "en" },
      context: context("en", "ltr"),
    });

    expect(data.topics).toEqual([{
      id: topic.id,
      title: topic.title.originalContent,
      sourceLocale: topic.title.sourceLocale,
      titleDirection: "ltr",
      authorName: topic.authorName,
      section: topic.section,
      category: topic.section.category,
    }]);

    renderRoute(UnansweredRoute, data, forumUnansweredPath("en"), "en", "ltr");

    expect(await screen.findByRole("heading", { level: 1, name: "Unanswered topics" })).toBeInTheDocument();
    expect(screen.getByText("No replies yet")).toBeInTheDocument();
    expect(screen.getByText("Development")).toBeInTheDocument();
    expect(screen.getByText("TypeScript")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /How do I type an API\?/ }))
      .toHaveAttribute("href", forumTopicPath("en", topic.id));
  });
});

describe("I18N-UGC-META-01 original title language/direction", () => {
  const cases = [
    { uiLocale: "en", uiDirection: "ltr", sourceLocale: "he", title: "שאלת TypeScript", titleDirection: "rtl", expectedLang: "he" },
    { uiLocale: "he", uiDirection: "rtl", sourceLocale: "en", title: "TypeScript question", titleDirection: "ltr", expectedLang: "en" },
    { uiLocale: "he", uiDirection: "rtl", sourceLocale: "und", title: "Unknown source language", titleDirection: "auto", expectedLang: null },
    { uiLocale: "en", uiDirection: "ltr", sourceLocale: "zz", title: "Unregistered source language", titleDirection: "auto", expectedLang: "zz" },
  ] as const;

  it.each(cases)("preserves $sourceLocale title metadata on Search and Unanswered with $uiLocale UI", async ({
    uiLocale, uiDirection, sourceLocale, title, titleDirection, expectedLang,
  }) => {
    const location = {
      section: { id: topic.section.id, name: topic.section.name },
      category: topic.section.category,
    };
    vi.spyOn(reader, "search").mockResolvedValue([{
      id: topic.id,
      title,
      sourceLocale,
      authorName: topic.authorName,
      postCount: topic.posts.length,
      activityAt: topic.createdAt,
      ...location,
      tags: topic.tags,
    }]);
    const searched = await searchLoader({
      request: new Request(`https://forum.example/${uiLocale}/search?q=TypeScript`),
      params: { locale: uiLocale },
      context: context(uiLocale, uiDirection),
    });
    expect(searched.results).toMatchObject([{ title, sourceLocale, titleDirection }]);
    renderRoute(SearchRoute, searched, forumSearchPath(uiLocale) + "?q=TypeScript", uiLocale, uiDirection);
    const searchTitle = await screen.findByText(title);
    expect(searchTitle).toHaveAttribute("dir", titleDirection);
    if (expectedLang) expect(searchTitle).toHaveAttribute("lang", expectedLang);
    else expect(searchTitle).not.toHaveAttribute("lang");
    expect(searchTitle.closest("a")).toHaveAttribute("href", forumTopicPath(uiLocale, topic.id));

    cleanup();

    vi.spyOn(reader, "readUnanswered").mockResolvedValue([{
      id: topic.id,
      title,
      sourceLocale,
      authorName: topic.authorName,
      createdAt: topic.createdAt,
      ...location,
    }]);
    const unanswered = await unansweredLoader({
      params: { locale: uiLocale },
      context: context(uiLocale, uiDirection),
    });
    expect(unanswered.topics).toMatchObject([{ title, sourceLocale, titleDirection }]);
    renderRoute(UnansweredRoute, unanswered, forumUnansweredPath(uiLocale), uiLocale, uiDirection);
    const unansweredTitle = await screen.findByText(title);
    expect(unansweredTitle).toHaveAttribute("dir", titleDirection);
    if (expectedLang) expect(unansweredTitle).toHaveAttribute("lang", expectedLang);
    else expect(unansweredTitle).not.toHaveAttribute("lang");
    expect(unansweredTitle.closest("a")).toHaveAttribute("href", forumTopicPath(uiLocale, topic.id));
  });
});

describe("content translation presentation", () => {
  it("shows persisted current translations to a guest with provenance, original toggle, metadata and safe Markdown", async () => {
    const translations: StoredContentTranslation[] = [
      {
        contentType: "topic-title",
        contentId: topic.id,
        revisionId: topic.title.id,
        targetLocale: "he",
        sourceLocale: "en",
        translatedContent: "כותרת מתורגמת",
        provenance: {
          origin: "machine",
          provider: "provider",
          model: "model",
          attribution: "Provider attribution",
        },
      },
      {
        contentType: "post-body",
        contentId: topic.posts[0]!.id,
        revisionId: topic.posts[0]!.body.id,
        targetLocale: "he",
        sourceLocale: "en",
        translatedContent: "**טקסט מתורגם** <script>alert('x')</script> [Example](https://example.com)",
        provenance: {
          origin: "machine",
          provider: "provider",
          model: "model",
        },
      },
    ];

    const data = await topicLoader({
      params: { locale: "he", topicId: topic.id },
      context: context("he", "rtl", translations),
    });

    expect(data.titlePresentation).toMatchObject({
      selected: "translation",
      content: "כותרת מתורגמת",
      contentLocale: "he",
      contentDirection: "rtl",
    });
    expect(data.postPresentations[0]).toMatchObject({
      selected: "translation",
      contentLocale: "he",
      contentDirection: "rtl",
    });

    renderRoute(TopicRoute, data, "/he/topics/typed-api", "he", "rtl");

    const heading = await screen.findByRole("heading", { level: 1, name: "כותרת מתורגמת" });
    expect(heading).toHaveAttribute("lang", "he");
    expect(heading).toHaveAttribute("dir", "rtl");
    const originalQuestion = document.querySelector("#post-answer");
    const topicHeading = originalQuestion?.querySelector(".topic-question-heading");
    expect(originalQuestion).not.toBeNull();
    expect(topicHeading).not.toBeNull();
    expect(within(topicHeading as HTMLElement).getByText("Automatic translation")).toBeInTheDocument();
    expect(within(originalQuestion as HTMLElement).getAllByText("Automatic translation")).toHaveLength(2);
    expect(screen.getByText("Provider attribution")).toBeInTheDocument();
    expect(within(topicHeading as HTMLElement).getByText("Show original")).toBeInTheDocument();
    expect(within(topicHeading as HTMLElement).getByText("Show translation")).toBeInTheDocument();
    expect(within(originalQuestion as HTMLElement).getAllByText("Show original")).toHaveLength(2);
    expect(within(originalQuestion as HTMLElement).getByText("Hide original")).toBeInTheDocument();
    expect(screen.getByText("How do I type an API?").closest("[lang]")).toHaveAttribute("lang", "en");
    expect(screen.getByText("How do I type an API?").closest("[dir]")).toHaveAttribute("dir", "ltr");
    expect(document.querySelector("script")).toBeNull();
    expect(screen.getByRole("link", { name: "Example" })).toHaveAttribute("rel", "nofollow noopener noreferrer ugc");
    expect(screen.getByRole("link", { name: "Example" })).toHaveAttribute("target", "_blank");
  });
});


describe("personal Watch presentation", () => {
  const watcher = { id: "watcher-1", name: "Watch user" };
  it("renders only the current authenticated actor and does not require reply permission", async () => {
    renderRoute(TopicRoute, topicRenderData(topic, {
      watchActorId: watcher.id, topicWatchState: "off", canReply: false,
    }), "/en/topics/typed-api", "en", "ltr", watcher);
    const watch = await screen.findByRole("button", { name: "Watch topic" });
    expect(watch).toHaveAttribute("aria-pressed", "false");
    expect(document.querySelector(".topic-watch-status")).toHaveTextContent("Not watching this topic");
  });

  it("distinguishes on from unavailable without silently showing an Off action", async () => {
    renderRoute(TopicRoute, topicRenderData(topic, {
      watchActorId: watcher.id, topicWatchState: "on",
    }), "/he/topics/typed-api", "he", "rtl", watcher);
    expect(await screen.findByRole("button", { name: "Stop watching" })).toHaveAttribute("aria-pressed", "true");
  });

  it("hides the old actor's state after an account switch", async () => {
    renderRoute(TopicRoute, topicRenderData(topic, {
      watchActorId: "previous-actor", topicWatchState: "on",
    }), "/en/topics/typed-api", "en", "ltr", watcher);
    expect(screen.queryByRole("button", { name: "Stop watching" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Watch topic" })).not.toBeInTheDocument();
  });

  it("does not convert unknown storage state into a false Off state", async () => {
    renderRoute(TopicRoute, topicRenderData(topic, {
      watchActorId: watcher.id, topicWatchState: "unavailable",
    }), "/en/topics/typed-api", "en", "ltr", watcher);
    expect(await screen.findByText("Watch status is unavailable.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Refresh watch status" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Watch topic" })).not.toBeInTheDocument();
  });
});

describe("section topic count presentation", () => {
  it("keeps localized message count semantics inside compact topic rows", async () => {
    const data = {
      locale: "en",
      section: {
        id: "typescript",
        name: "TypeScript",
        category: { id: "development", name: "Development" },
        topics: [
          {
            id: "one",
            authorName: "Alex",
            postCount: 1,
            createdAt: new Date("2026-09-27T10:00:00Z"),
            tags: [],
            title: { id: "title-one", originalContent: "One message topic", sourceLocale: "en" },
          },
          {
            id: "two",
            authorName: "Sam",
            postCount: 2,
            createdAt: new Date("2026-09-27T11:00:00Z"),
            tags: [],
            title: { id: "title-two", originalContent: "Two message topic", sourceLocale: "en" },
          },
        ],
      },
      canCreateTopic: false,
    };

    renderRoute(SectionRoute, data, "/en/sections/typescript", "en", "ltr");

    expect(await screen.findByRole("group", { name: "1 message" })).toBeInTheDocument();
    expect(screen.getByRole("group", { name: "2 messages" })).toBeInTheDocument();
  });
});

describe("category count presentation", () => {
  it("composes topic and message totals through independent plural lookups", async () => {
    const data = {
      locale: "en",
      referenceTime: "2026-01-03T00:00:00.000Z",
      category: {
        ...category,
        sections: [
          {
            id: "mixed-one",
            name: "Mixed one",
            topicCount: 1,
            postCount: 2,
            pinnedTopics: [],
            latestTopics: [],
          },
          {
            id: "mixed-two",
            name: "Mixed two",
            topicCount: 2,
            postCount: 1,
            pinnedTopics: [],
            latestTopics: [],
          },
        ],
      },
    };

    renderRoute(CategoryRoute, data, "/en/categories/development", "en", "ltr");

    expect(await screen.findByRole("group", { name: "1 topic · 2 messages" })).toBeInTheDocument();
    expect(screen.getByRole("group", { name: "2 topics · 1 message" })).toBeInTheDocument();
  });
});

describe("forum path encoding", () => {
  it("encodes an opaque forum id as one path segment and round-trips the route param", () => {
    const categoryId = "a/b?c#d%e тема";
    const path = forumCategoryPath("en", categoryId);
    expect(path).toBe("/en/categories/a%2Fb%3Fc%23d%25e%20%D1%82%D0%B5%D0%BC%D0%B0");
    const matches = matchRoutes([{ path: "/:locale/categories/:categoryId" }], path);
    expect(matches?.[0]?.params).toMatchObject({ locale: "en", categoryId });
  });
});

describe("published editing presentation permissions", () => {
  it("shows history-specific loading text while reading protected post revisions", async () => {
    let resolveHistory!: (response: Response) => void;
    const pendingHistory = new Promise<Response>((resolve) => { resolveHistory = resolve; });
    const action = vi.fn(async ({ request }: { request: Request }) => {
      const fields = await request.formData();
      expect(fields.get("intent")).toBe("readPostHistory");
      expect(fields.get("postId")).toBe("answer");
      return pendingHistory;
    });
    const router = createMemoryRouter([{
      id: "page", path: "*", Component: TopicRoute,
      loader: () => topicRenderData(topic, { canReadPostHistory: true }),
      action,
    }], { initialEntries: ["/en/topics/typed-api"] });
    render(
      <div lang="en" dir="ltr">
        <I18nextProvider i18n={runtime("en", "ltr")}>
          <HeaderAuthProvider initialUser={{ id: "moderator", name: "Moderator" }}>
            <RouterProvider router={router} />
          </HeaderAuthProvider>
        </I18nextProvider>
      </div>,
    );

    fireEvent.click(await screen.findByRole("button", { name: "Edit history" }));
    expect(await screen.findByRole("status")).toHaveTextContent("Loading edit history…");
    expect(screen.queryByText("Restoring saved attachments…")).not.toBeInTheDocument();
    expect(canonicalEnglishCatalog.common.editorAttachmentRestoring.source)
      .toBe("Restoring saved attachments…");
    expect(action).toHaveBeenCalledTimes(1);

    resolveHistory(Response.json({
      operation: "postHistory", postId: "answer",
      revisions: [{
        id: "post-r0", authorId: "lin", authorName: "Lin",
        originalContent: "Private previous revision", createdAt: "2026-10-10T10:00:00Z",
      }],
    }));
    expect(await screen.findByText("Private previous revision")).toBeInTheDocument();
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
    router.dispose();
  });

  it("shows no edit/history control to a non-owner, but displays public edit date", async () => {
    const edited = {
      ...topic,
      posts: [{ ...topic.posts[0]!, editedAt: new Date("2026-10-10T10:00:00Z") }],
    };
    renderRoute(TopicRoute, topicRenderData(edited, {
      editablePostIds: [], canReadPostHistory: false,
    }), "/en/topics/typed-api", "en", "ltr");
    await screen.findByText(/Edited /u);
    expect(screen.queryByRole("button", { name: "Edit" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Edit history" })).not.toBeInTheDocument();
    expect(screen.queryByText("Private old revision")).not.toBeInTheDocument();
  });

  it("lets an authorized author open and cancel a distinct post edit draft", async () => {
    renderRoute(TopicRoute, topicRenderData(topic, {
      editablePostIds: ["answer"], canReadPostHistory: false,
    }), "/en/topics/typed-api", "en", "ltr", { id: "lin", name: "Lin" });
    fireEvent.click(await screen.findByRole("button", { name: "Edit" }));
    const editorForm = await screen.findByRole("form", { name: "Edit published message" });
    expect(editorForm.querySelector('input[name="postId"]')).toHaveValue("answer");
    expect(editorForm.querySelector('input[name="expectedRevisionId"]')).toHaveValue("post-r1");
    expect(editorForm.querySelector('input[name="editorOperationId"]')).not.toBeNull();
    expect(editorForm.querySelector('input[name="body"]')).toHaveValue("Start with an explicit response type.");
    fireEvent.click(within(editorForm).getByRole("button", { name: "Cancel" }));
    expect(screen.queryByRole("form", { name: "Edit published message" })).not.toBeInTheDocument();
    expect(screen.getByText("Start with an explicit response type.")).toBeInTheDocument();
  });
});

describe("published edit resume navigation", () => {
  it("keeps an edited message mounted when paging or going Back before Save or Cancel", async () => {
    const input = { ...topic, window: { firstPostId: "answer", pagePostIds: ["answer"], firstOrdinal: 1,
      previous: null, next: "answer", externalOrdinals: { answer: 1 }, moreReplyParents: [] } };
    const path = "/en/topics/typed%2Fapi";
    const router = createMemoryRouter([{ id: "page", path: "*", Component: TopicRoute,
      loader: () => topicRenderData(input, { editablePostIds: ["answer"] }) }],
      { initialEntries: [path + "?before=answer", path + "?view=compact"], initialIndex: 1 });
    render(<I18nextProvider i18n={runtime("en","ltr")}><HeaderAuthProvider initialUser={{id:"lin",name:"Lin"}}>
      <RouterProvider router={router}/></HeaderAuthProvider></I18nextProvider>);
    fireEvent.click(await screen.findByRole("button", { name:"Edit" }));
    const form = await screen.findByRole("form", { name:"Edit published message" });
    const advanced = within(form).getByRole("button", { name: "Advanced" });
    fireEvent.click(advanced);
    const area = form.querySelector("textarea")!;
    fireEvent.change(area, { target: { value:"My unpublished revision." } });
    const next = document.querySelector<HTMLAnchorElement>('a[rel="next"]')!;
    expect(next.getAttribute("href")).toContain("view=compact&after=answer");
    fireEvent.click(next);
    await waitFor(() => expect(within(form).getByRole("status")).toBeInTheDocument());
    expect(router.state.location.search).toBe("?view=compact");
    await act(async () => { await router.navigate(-1); });
    expect(router.state.location.search).toBe("?view=compact");
    expect(area).toHaveValue("My unpublished revision.");
    fireEvent.click(within(form).getByRole("button", { name:"Cancel" }));
    await act(async () => { await router.navigate(-1); });
    expect(router.state.location.search).toBe("?before=answer");
  });

  it("consumes the resume URL on Cancel, stays closed after same-topic refresh, and permits explicit reentry", async () => {
    const ownerId = "edit-resume-owner";
    const args = { editablePostIds: ["answer"], canReadPostHistory: false };
    const topicPath = "/en/topics/typed-api";
    const resumedUrl = topicPath + "?editPost=answer&view=compact#post-answer";
    const router = createMemoryRouter([{
      id: "page",
      path: "*",
      Component: TopicRoute,
      loader: () => topicRenderData(topic, { ...args, editablePostIds: [...args.editablePostIds] }),
    }], { initialEntries: [resumedUrl] });

    render(
      <div lang="en" dir="ltr">
        <I18nextProvider i18n={runtime("en", "ltr")}>
          <HeaderAuthProvider initialUser={{ id: ownerId, name: "Lin" }}>
            <RouterProvider router={router} />
          </HeaderAuthProvider>
        </I18nextProvider>
      </div>,
    );

    const form = await screen.findByRole("form", { name: "Edit published message" });
    await waitFor(() => expect(form.querySelector('input[name="editorOperationId"]')?.getAttribute("value")).toBeTruthy());
    fireEvent.click(within(form).getByRole("button", { name: "Cancel" }));
    await waitFor(() => {
      expect(screen.queryByRole("form", { name: "Edit published message" })).not.toBeInTheDocument();
      expect(router.state.location.search).toBe("?view=compact");
    });
    expect(router.state.location.hash).toBe("#post-answer");
    await router.revalidate();
    expect(screen.queryByRole("form", { name: "Edit published message" })).not.toBeInTheDocument();
    expect(router.state.location.search).toBe("?view=compact");

    await router.navigate(resumedUrl);
    const resumed = await screen.findByRole("form", { name: "Edit published message" });
    expect(resumed.querySelector('input[name="editorOperationId"]')).not.toBeNull();
  });
});

describe("published edit revision fence", () => {
  it.each(["", " \n"])("renders attachment-only posts without sending empty text to translation or generation (%j)", async (body) => {
    const emptyPost = { ...topic.posts[0]!, id: "attachment-only-post",
      body: { ...topic.posts[0]!.body, id: "attachment-only-revision", originalContent: body, sourceLocale: "und" },
      attachments: [{ id: "23b93562-0550-4eef-88af-f951d6ea6138", fileName: "only-file.txt", byteSize: 12, detectedType: "text" }] };
    const textPost = { ...topic.posts[0]!, id: "adjacent-text-post",
      body: { ...topic.posts[0]!.body, id: "adjacent-text-revision", originalContent: "Adjacent source", sourceLocale: "en" } };
    const page = { ...topic, posts: [emptyPost, textPost] };
    const ctx = context("he", "rtl");
    ctx.set(forumReaderContext, { ...reader, readTopicPage: async () => page });
    const readBatch = vi.fn(async (identities: readonly { contentId: string }[]) => {
      expect(identities.some((item) => item.contentId === emptyPost.id)).toBe(false);
      return { translations: [{ contentType: "post-body" as const,
      contentId: textPost.id, revisionId: textPost.body.id, targetLocale: "he", sourceLocale: "en",
      translatedContent: "Adjacent translation", provenance: { origin: "persistent_manual" as const } }] };
    });
    ctx.set(contentTranslationPresentationContext, new ContentTranslationPresentationService({ readBatch }));
    ctx.set(authSessionContext, { user: { id: "translation-capable-author" } } as never);
    ctx.set(authorizationContext, { forUser: () => ({ has: async (permission: string) => permission === "forum.translation.generate" }) } as never);
    ctx.set(contentGenerationActionContext, { enabled: true } as never);
    const readStatuses = vi.fn(async (revisions: readonly { contentType: "topic-title" | "post-body"; contentId: string; revisionId: string }[]) =>
      revisions.map((revision) => ({ ...revision, state: "idle" as const })));
    ctx.set(contentGenerationStatusReaderContext, { readCurrent: readStatuses });
    const loaded = await topicLoader({ params: { locale: "he", topicId: topic.id }, context: ctx });
    expect(loaded.postPresentations[0]).toMatchObject({ contentId: emptyPost.id, selected: "original", content: body });
    expect(loaded.postPresentations[1]).toMatchObject({ contentId: textPost.id, selected: "translation", content: "Adjacent translation" });
    expect(readBatch.mock.calls[0]?.[0]).not.toEqual(expect.arrayContaining([expect.objectContaining({ contentId: emptyPost.id })]));
    expect(readStatuses.mock.calls[0]?.[0]).not.toEqual(expect.arrayContaining([expect.objectContaining({ contentId: emptyPost.id })]));
    expect(loaded.generationUnits.some((unit) => unit.contentId === emptyPost.id)).toBe(false);
    renderRoute(TopicRoute, loaded, "/he/topics/typed-api", "he", "rtl",
      { id: "translation-capable-author", name: "Translation author" });
    expect(await screen.findByText("only-file.txt")).toBeInTheDocument();
    expect(screen.getByText("Adjacent translation")).toBeInTheDocument();
  });

  const json = (body: unknown) => new Response(JSON.stringify(body), {
    status: 200, headers: { "Content-Type": "application/json" },
  });

  it("keeps the original revision fence and typed text on same-topic revalidation until explicit rebase", async () => {
    const postId = "edit-fence-post";
    const ownerId = "edit-fence-owner";
    const original = { ...topic, posts: [{
      ...topic.posts[0]!, id: postId, authorId: ownerId,
      body: { ...topic.posts[0]!.body, id: "fence-r1" },
      attachments: [{id:"23b93562-0550-4eef-88af-f951d6ea6138",fileName:"A.txt",byteSize:5,detectedType:"text"}],
    }] };
    let current = original;
    const router = createMemoryRouter([{
      id: "page", path: "*", Component: TopicRoute,
      loader: () => topicRenderData(current, {
        editablePostIds: [postId], canReadPostHistory: false,
      }),
    }], { initialEntries: ["/en/topics/typed-api?editPost=" + postId] });
    vi.stubGlobal("fetch", vi.fn(async (url: string, options?: RequestInit) => {
      if (url.includes("mode=head")) return new Response(null, { status: 404 });
      if (url === "/en/drafts/data?mode=metadata") return json({ drafts: [] });
      if (url === "/api/attachments" && (options?.method === "GET" || options?.method === "PUT")) return json({ attachments: [] });
      throw new Error("Unexpected editor request: " + url);
    }));
    render(
      <div lang="en" dir="ltr">
        <I18nextProvider i18n={runtime("en", "ltr")}>
          <HeaderAuthProvider initialUser={{ id: ownerId, name: "Author" }}>
            <RouterProvider router={router} />
          </HeaderAuthProvider>
        </I18nextProvider>
      </div>,
    );
    const form = await screen.findByRole("form", { name: "Edit published message" });
    fireEvent.click(within(form).getByRole("button", { name: "Advanced" }));
    const textarea = form.querySelector("textarea")!;
    fireEvent.change(textarea, { target: { value: "My original unsaved edit " } });
    await waitFor(() => expect(within(form).getByRole("button", { name: "Save changes" })).toBeEnabled());
    expect(form.querySelector('input[name="expectedRevisionId"]')).toHaveValue("fence-r1");

    current = { ...original, posts: [{
      ...original.posts[0]!, attachments:[...original.posts[0]!.attachments,{id:"23b93562-0550-4eef-88af-f951d6ea6139",fileName:"B.txt",byteSize:5,detectedType:"text"}], body: {
        ...original.posts[0]!.body, id: "fence-r2", originalContent: "Someone else's current edit",
      },
    }] };
    await router.revalidate();
    await waitFor(() => expect(screen.getByText("Someone else's current edit")).toBeInTheDocument());
    expect(screen.getByRole("form", { name: "Edit published message" })).toBe(form);
    expect(textarea).toHaveValue("My original unsaved edit ");
    expect(form.querySelector('input[name="expectedRevisionId"]')).toHaveValue("fence-r1");
    expect(within(form).getByRole("button", { name: "Save changes" })).toBeDisabled();
    expect(within(form).getByRole("alert")).toHaveTextContent("This message changed");

    fireEvent.click(within(form).getByRole("button", { name: "Apply my edit to the current revision" }));
    expect(form.querySelector('input[name="expectedRevisionId"]')).toHaveValue("fence-r2");
    expect(textarea).toHaveValue("My original unsaved edit ");
    await waitFor(() => expect(within(form).getByRole("button", { name: "Save changes" })).toBeEnabled());

    expect(form.querySelector('input[name="editorRetainedAttachmentIds"]')).toHaveValue(JSON.stringify([
      "23b93562-0550-4eef-88af-f951d6ea6138","23b93562-0550-4eef-88af-f951d6ea6139",
    ]));
    current={...current,posts:[{...current.posts[0]!,body:{...current.posts[0]!.body,id:"fence-r3",originalContent:"Another concurrent edit"}}]};
    await router.revalidate();
    await waitFor(()=>expect(within(form).getByRole("button",{name:"Save changes"})).toBeDisabled());
    expect(form.querySelector('input[name="expectedRevisionId"]')).toHaveValue("fence-r2");
    fireEvent.click(within(form).getByRole("button",{name:"Apply my edit to the current revision"}));
    expect(form.querySelector('input[name="expectedRevisionId"]')).toHaveValue("fence-r3");
    expect(form.querySelector('input[name="editorRetainedAttachmentIds"]')).toHaveValue(JSON.stringify([
      "23b93562-0550-4eef-88af-f951d6ea6138","23b93562-0550-4eef-88af-f951d6ea6139",
    ]));
    expect(textarea).toHaveValue("My original unsaved edit ");
  });

  it("opens the published revision without fetching a former server text draft", async () => {
    const postId = "edit-remote-fence-post";
    const ownerId = "edit-remote-fence-owner";
    const contextKey = `post:${postId}:edit`;
    const published = { ...topic, posts: [{
      ...topic.posts[0]!, id: postId, authorId: ownerId,
      body: { ...topic.posts[0]!.body, id: "fence-r2", originalContent: "Updated published message" },
    }] };
    const now = new Date().toISOString();
    const remoteDraft = {
      contextKey, draftId: crypto.randomUUID(), version: 4, status: "active",
      title: "", snippet: "Remote unsaved edit ", editedAt: now, updatedAt: now,
      payload: { body: "Remote unsaved edit ", title: "", tags: "", parentPostId: null,
        publishedRevisionId: "fence-r1" },
    };
    vi.stubGlobal("fetch", vi.fn(async (url: string, options?: RequestInit) => {
      if (url.includes("mode=head")) return new Response(null, { status: 404 });
      if (url === "/en/drafts/data?mode=metadata") return json({ drafts: [remoteDraft] });
      if (url.startsWith("/en/drafts/data?mode=content&key=")) return json({ draft: remoteDraft });
      if (url === "/api/attachments" && (options?.method === "GET" || options?.method === "PUT")) return json({ attachments: [] });
      throw new Error("Unexpected editor request: " + url);
    }));
    const router = createMemoryRouter([{
      id: "page", path: "*", Component: TopicRoute,
      loader: () => topicRenderData(published, { editablePostIds: [postId], canReadPostHistory: false }),
    }], { initialEntries: ["/en/topics/typed-api?editPost=" + postId] });
    render(
      <div lang="en" dir="ltr">
        <I18nextProvider i18n={runtime("en", "ltr")}>
          <HeaderAuthProvider initialUser={{ id: ownerId, name: "Author" }}>
            <RouterProvider router={router} />
          </HeaderAuthProvider>
        </I18nextProvider>
      </div>,
    );
    const form = await screen.findByRole("form", { name: "Edit published message" });
    await waitFor(() => expect(form.querySelector('input[name="body"]')).toHaveValue("Updated published message"));
    expect(form.querySelector('input[name="expectedRevisionId"]')).toHaveValue("fence-r2");
    expect(within(form).queryByRole("alert")).not.toBeInTheDocument();
    expect(fetch).not.toHaveBeenCalled();
  });

  it.each([
    ["versioned", "fence-r1"],
    ["legacy without a baseline", undefined],
  ])("ignores a %s legacy text cache and opens only the current publication", async (_label, savedRevision) => {
    const postId = "edit-resume-fence-post";
    const ownerId = "edit-resume-fence-owner";
    const contextKey = `post:${postId}:edit`;
    const storageKey = "vico:editor:draft:" + encodeURIComponent(ownerId) + ":" + encodeURIComponent(contextKey);
    const existing = { ...topic, posts: [{
      ...topic.posts[0]!, id: postId, authorId: ownerId,
      body: { ...topic.posts[0]!.body, id: "fence-r2", originalContent: "Updated publication" },
    }] };
    const now = new Date().toISOString();
    localStorage.setItem(storageKey, JSON.stringify({
      ownerId, contextKey, draftId: crypto.randomUUID(), baseVersion: 1,
      editedAt: now, syncedEditedAt: null,
      payload: { body: "Recovered offline edit ", title: "", tags: "", parentPostId: null,
        ...(savedRevision ? { publishedRevisionId: savedRevision } : {}) },
    }));
    vi.stubGlobal("fetch", vi.fn(async (url: string, options?: RequestInit) => {
      if (url.includes("mode=head")) return new Response(null, { status: 404 });
      if (url === "/en/drafts/data?mode=metadata") return json({ drafts: [] });
      if (url === "/api/attachments" && (options?.method === "GET" || options?.method === "PUT")) return json({ attachments: [] });
      throw new Error("Unexpected editor request: " + url);
    }));
    try {
      const router = createMemoryRouter([{
        id: "page", path: "*", Component: TopicRoute,
        loader: () => topicRenderData(existing, {
          editablePostIds: [postId], canReadPostHistory: false,
        }),
      }], { initialEntries: ["/en/topics/typed-api?editPost=" + postId] });
      render(
        <div lang="en" dir="ltr">
          <I18nextProvider i18n={runtime("en", "ltr")}>
            <HeaderAuthProvider initialUser={{ id: ownerId, name: "Author" }}>
              <RouterProvider router={router} />
            </HeaderAuthProvider>
          </I18nextProvider>
        </div>,
      );
      const form = await screen.findByRole("form", { name: "Edit published message" });
      await waitFor(() => expect(form.querySelector('input[name="body"]')).toHaveValue("Updated publication"));
      expect(form.querySelector('input[name="expectedRevisionId"]')).toHaveValue("fence-r2");
      expect(within(form).queryByRole("alert")).not.toBeInTheDocument();
      expect(fetch).not.toHaveBeenCalled();
    } finally {
      localStorage.removeItem(storageKey);
    }
  });
});

describe("published edit submission lifecycle", () => {
  it("keeps a reply locked through loading and Cancel discards the unsent buffer", async () => {
    const json = (body: unknown) => new Response(JSON.stringify(body), { headers: { "Content-Type": "application/json" } });
    vi.stubGlobal("fetch", vi.fn(async (url: string) => {
      if (url.includes("mode=head")) return new Response(null, { status: 404 });
      if (url.includes("mode=metadata")) return json({ drafts: [] });
      if (url === "/api/attachments") return json({ attachments: [] });
      throw new Error("Unexpected request: " + url);
    }));
    let resolveAction!: () => void, resolveLoader!: (value: ReturnType<typeof topicRenderData>) => void;
    const pendingAction = new Promise<void>((resolve) => { resolveAction = resolve; });
    const pendingLoader = new Promise<ReturnType<typeof topicRenderData>>((resolve) => { resolveLoader = resolve; });
    let hold = false;
    const current = topicRenderData(topic, { canReply: true });
    const router = createMemoryRouter([{ path: "*", Component: TopicRoute,
      loader: () => hold ? pendingLoader : current,
      action: async () => { await pendingAction; return { error: "unavailable" }; },
    }], { initialEntries: ["/en/topics/typed-api"] });
    render(<I18nextProvider i18n={runtime("en", "ltr")}>
      <HeaderAuthProvider initialUser={{ id: "reply-loading-owner", name: "Author" }}>
        <RouterProvider router={router} />
      </HeaderAuthProvider>
    </I18nextProvider>);
    const form = await screen.findByRole("form", { name: "Add a reply" });
    fireEvent.click(within(form).getByRole("button", { name: "Advanced" }));
    const field = form.querySelector("textarea")!;
    fireEvent.change(field, { target: { value: "Recoverable reply " } });
    fireEvent.click(within(form).getByRole("button", { name: "Cancel" }));
    expect(screen.queryByRole("form", { name: "Add a reply" })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Add a reply" }));
    expect(field).toHaveValue("");
    fireEvent.change(field, { target: { value: "Recoverable reply " } });
    const publish = within(form).getByRole("button", { name: "Post reply" });
    await waitFor(() => expect(publish).toBeEnabled());
    fireEvent.click(publish);
    await waitFor(() => expect(router.state.navigation.state).toBe("submitting"));
    hold = true; resolveAction();
    await waitFor(() => expect(router.state.navigation.state).toBe("loading"));
    expect(field).toBeDisabled();
    expect(within(form).getByRole("button", { name: "Cancel" })).toBeDisabled();
    resolveLoader(current);
    await waitFor(() => expect(router.state.navigation.state).toBe("idle"));
    await waitFor(() => expect(field).toBeEnabled());
    expect(field).toHaveValue("Recoverable reply ");
  });

  it("keeps the editor and its publication barrier locked through loader revalidation", async () => {
    const json = (body: unknown) => new Response(JSON.stringify(body), {
      status: 200, headers: { "Content-Type": "application/json" },
    });
    vi.stubGlobal("fetch", vi.fn(async (url: string, options?: RequestInit) => {
      if (url.includes("mode=head")) return new Response(null, { status: 404 });
      if (url === "/en/drafts/data?mode=metadata") return json({ drafts: [] });
      if (url === "/api/attachments" && (options?.method === "GET" || options?.method === "PUT")) return json({ attachments: [] });
      throw new Error("Unexpected editor request: " + url);
    }));

    const editPostId = "edit-lifecycle-answer";
    const ownerId = "edit-lifecycle-author";
    const original = {
      ...topic,
      posts: [{ ...topic.posts[0]!, id: editPostId, authorId: ownerId,
        body: { ...topic.posts[0]!.body, id: "edit-lifecycle-r1" } }],
    };
    let resolveAction!: () => void;
    let resolveRevalidation!: (value: ReturnType<typeof topicRenderData>) => void;
    const actionPending = new Promise<void>((resolve) => { resolveAction = resolve; });
    const revalidationPending = new Promise<ReturnType<typeof topicRenderData>>((resolve) => {
      resolveRevalidation = resolve;
    });
    let holdRevalidation = false;
    let actionBody: FormDataEntryValue | null = null;
    const permissions = { editablePostIds: [editPostId], canReadPostHistory: false };
    let currentData = topicRenderData(original, permissions);
    const router = createMemoryRouter([{
      id: "page",
      path: "*",
      Component: TopicRoute,
      loader: () => holdRevalidation ? revalidationPending : currentData,
      action: async ({ request }) => {
        const submitted = await request.formData();
        expect(submitted.get("intent")).toBe("editPost");
        expect(submitted.get("postId")).toBe(editPostId);
        expect(submitted.get("expectedRevisionId")).toBe("edit-lifecycle-r1");
        actionBody = submitted.get("body");
        await actionPending;
        return null;
      },
    }], { initialEntries: ["/en/topics/typed-api?editPost=edit-lifecycle-answer&view=compact"] });

    render(
      <div lang="en" dir="ltr">
        <I18nextProvider i18n={runtime("en", "ltr")}>
          <HeaderAuthProvider initialUser={{ id: ownerId, name: "Lin" }}>
            <RouterProvider router={router} />
          </HeaderAuthProvider>
        </I18nextProvider>
      </div>,
    );

    const form = await screen.findByRole("form", { name: "Edit published message" });
    fireEvent.click(within(form).getByRole("button", { name: "Advanced" }));
    const textarea = form.querySelector("textarea")!;
    const save = form.querySelector('button[type="submit"]') as HTMLButtonElement;
    const cancel = within(form).getByRole("button", { name: "Cancel" });
    fireEvent.change(textarea, { target: { value: "Submitted text " } });
    await waitFor(() => expect(save).toBeEnabled());
    fireEvent.click(save);

    await waitFor(() => expect(router.state.navigation.state).toBe("submitting"));
    await waitFor(() => {
      expect(textarea).toBeDisabled();
      expect(save).toBeDisabled();
      expect(cancel).toBeDisabled();
      expect(form).toHaveAttribute("aria-busy", "true");
    });
    await waitFor(() => expect(actionBody).toBe("Submitted text "));

    const updatedTopic = {
      ...original,
      posts: [{ ...original.posts[0]!,
        body: { ...original.posts[0]!.body, id: "edit-lifecycle-r2", originalContent: "Submitted text " } }],
    };
    currentData = topicRenderData(updatedTopic, permissions);
    holdRevalidation = true;
    resolveAction();
    await waitFor(() => expect(router.state.navigation.state).toBe("loading"));
    await waitFor(() => {
      expect(textarea).toBeDisabled();
      expect(save).toBeDisabled();
      expect(cancel).toBeDisabled();
      expect(form).toHaveAttribute("aria-busy", "true");
    });
    expect(textarea).toHaveValue("Submitted text ");

    resolveRevalidation(currentData);
    await waitFor(() => expect(router.state.navigation.state).toBe("idle"));
    await waitFor(() => {
      expect(screen.queryByRole("form", { name: "Edit published message" })).not.toBeInTheDocument();
    });
    expect(screen.getByText("Submitted text")).toBeInTheDocument();
    await waitFor(() => expect(router.state.location.search).toBe("?view=compact"));
  });
  it("preserves the live edit and retry body after a real 400 failure even when local storage writes fail", async () => {
    const json = (body: unknown) => new Response(JSON.stringify(body), {
      status: 200, headers: { "Content-Type": "application/json" },
    });
    vi.stubGlobal("fetch", vi.fn(async (url: string, options?: RequestInit) => {
      if (url.includes("mode=head")) return new Response(null, { status: 404 });
      if (url === "/en/drafts/data?mode=metadata") return json({ drafts: [] });
      if (url === "/api/attachments" && (options?.method === "GET" || options?.method === "PUT")) return json({ attachments: [] });
      throw new Error("Unexpected editor request: " + url);
    }));

    const postId = "edit-failed-answer";
    const ownerId = "edit-failed-author";
    const original = {
      ...topic,
      posts: [{ ...topic.posts[0]!, id: postId, authorId: ownerId,
        body: { ...topic.posts[0]!.body, id: "edit-failed-r1" } }],
    };
    let resolveFirstAction!: () => void;
    const pendingAction = new Promise<void>((resolve) => { resolveFirstAction = resolve; });
    const submittedBodies: Array<FormDataEntryValue | null> = [];
    const router = createMemoryRouter([{
      id: "page",
      path: "*",
      Component: TopicRoute,
      loader: () => topicRenderData(original, {
        editablePostIds: [postId], canReadPostHistory: false,
      }),
      action: async ({ request }) => {
        const formData = await request.formData();
        submittedBodies.push(formData.get("body"));
        if (submittedBodies.length === 1) await pendingAction;
        return data({ error: "invalid" as const }, { status: 400 });
      },
    }], { initialEntries: ["/en/topics/typed-api"] });

    render(
      <div lang="en" dir="ltr">
        <I18nextProvider i18n={runtime("en", "ltr")}>
          <HeaderAuthProvider initialUser={{ id: ownerId, name: "Lin" }}>
            <RouterProvider router={router} />
          </HeaderAuthProvider>
        </I18nextProvider>
      </div>,
    );

    fireEvent.click(await screen.findByRole("button", { name: "Edit" }));
    const form = await screen.findByRole("form", { name: "Edit published message" });
    fireEvent.click(within(form).getByRole("button", { name: "Advanced" }));
    const textarea = form.querySelector("textarea")!;
    const save = form.querySelector('button[type="submit"]') as HTMLButtonElement;
    const cancel = within(form).getByRole("button", { name: "Cancel" });
    const storageFailure = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new DOMException("Storage quota exceeded", "QuotaExceededError");
    });
    try {
      fireEvent.change(textarea, { target: { value: "Failed edit stays local " } });
      await waitFor(() => expect(save).toBeEnabled());
      fireEvent.click(save);

      await waitFor(() => expect(router.state.navigation.state).toBe("submitting"));
      await waitFor(() => {
        expect(textarea).toBeDisabled();
        expect(cancel).toBeDisabled();
      });
      expect(submittedBodies).toEqual(["Failed edit stays local "]);
      resolveFirstAction();
      await waitFor(() => expect(router.state.navigation.state).toBe("idle"));
      await waitFor(() => {
        expect(textarea).toBeEnabled();
        expect(save).toBeEnabled();
        expect(cancel).toBeEnabled();
      });
      expect(textarea.isConnected).toBe(true);
      expect(screen.getByRole("form", { name: "Edit published message" })).toBe(form);
      expect(textarea).toHaveValue("Failed edit stays local ");
      expect(form.querySelector('input[name="body"]')).toHaveValue("Failed edit stays local ");
      expect(screen.getByRole("alert")).toBeInTheDocument();

      fireEvent.click(save);
      await waitFor(() => expect(submittedBodies).toHaveLength(2));
      expect(submittedBodies[1]).toBe("Failed edit stays local ");
      await waitFor(() => expect(router.state.navigation.state).toBe("idle"));
    } finally {
      storageFailure.mockRestore();
    }
  });

});

describe("published attachment caller integration", () => {
  it("resolves inline images and inert source previews from verified types, not names", async () => {
    const imageId = "23b93562-0550-4eef-88af-f951d6ea6138";
    const sourceId = "76568e3b-7cf0-4f32-9847-051d5a9b8071";
    const published = { ...topic, posts: [{
      ...topic.posts[0]!,
      body: {
        ...topic.posts[0]!.body,
        originalContent: `Before ![shot](vico-attachment:${imageId}) after`,
      },
      attachments: [
        { id: imageId, fileName: "verified-source-name.txt", byteSize: 7, detectedType: "png" },
        { id: sourceId, fileName: "misleading.png", byteSize: 21, detectedType: "text" },
      ],
    }] };
    renderRoute(TopicRoute, topicRenderData(published), "/en/topics/typed-api", "en", "ltr");
    await waitFor(() => expect(document.querySelector("[data-message-body]")).not.toBeNull());
    const body = document.querySelector("[data-message-body]");
    expect(body).not.toBeNull();
    const image = within(body as HTMLElement).getByAltText("verified-source-name.txt");
    expect(image).toHaveAttribute("src", `/api/attachments/file/${imageId}?post=answer&view=inline`);
    const safePreview = screen.getByRole("link", { name: "Preview" });
    expect(safePreview).toHaveAttribute("href",
      `/api/attachments/file/${sourceId}?post=answer&view=text`);
    expect(screen.queryByAltText("misleading.png")).not.toBeInTheDocument();
  });
});

describe("forum read states", () => {
  it("keeps section-wide counts when the topic window is empty", async () => {
    renderRoute(SectionRoute, {
      locale: "en",
      section: { ...section, totalTopics: 61, totalMessages: 137, topics: [] },
      canCreateTopic: false,
      topicReadStates: null,
      routePage: 3,
      more: false,
    }, "/en/sections/typescript%2Fbasics?page=3", "en", "ltr");
    await screen.findByRole("heading", { name: "TypeScript" });
    const stats = document.querySelector<HTMLElement>(".section-heading-stats")!;
    expect(within(stats).getByText("61 topics")).toBeVisible();
    expect(within(stats).getByText("137 messages")).toBeVisible();
  });

  it("keeps the selected reply destination and ordinal off-window until explicitly cleared or published", async () => {
    const root = { ...topic.posts[0]!, id: "root" };
    const target = {
      ...root, id: "target", parentPostId: "root",
      body: { ...root.body, id: "target-body", originalContent: "This is the intended reply destination." },
    };
    const later = {
      ...root, id: "later",
      body: { ...root.body, id: "later-body", originalContent: "This is on a later page." },
    };
    const first: ForumTopicPage = { ...topic, posts: [root, target], window: {
      firstPostId: root.id, pagePostIds: [root.id, target.id], firstOrdinal: 1,
      previous: null, next: target.id, externalOrdinals: {}, moreReplyParents: [],
    } };
    const next: ForumTopicPage = { ...topic, posts: [root, later], window: {
      firstPostId: root.id, pagePostIds: [later.id], firstOrdinal: 3,
      previous: later.id, next: null, externalOrdinals: { [root.id]: 1 }, moreReplyParents: [],
    } };
    let submitted: FormData | undefined;
    const posted = { ...later, id: "posted", parentPostId: target.id,
      body: { ...later.body, id: "posted-body", originalContent: "Draft for message two." } };
    const published: ForumTopicPage = { ...next, posts: [root, later, posted], window: {
      firstPostId: root.id, pagePostIds: [later.id, posted.id], firstOrdinal: 3,
      previous: later.id, next: null, externalOrdinals: { [root.id]: 1, [target.id]: 2 }, moreReplyParents: [],
    } };
    const router = createMemoryRouter([{
      id: "page",
      path: "*",
      Component: TopicRoute,
      loader: ({ request }) => {
        const params = new URL(request.url).searchParams;
        return topicRenderData(params.get("post") === posted.id ? published : params.has("after") ? next : first,
          { canReply: true });
      },
      action: async ({ request }) => {
        submitted = await request.formData();
        return redirect(forumPostPath("en", topic.id, posted.id));
      },
    }], { initialEntries: ["/en/topics/typed%2Fapi"] });
    render(<I18nextProvider i18n={runtime("en", "ltr")}>
      <HeaderAuthProvider initialUser={null}><RouterProvider router={router} /></HeaderAuthProvider>
    </I18nextProvider>);
    await screen.findByText(target.body.originalContent);
    const post = document.querySelector<HTMLElement>("#post-target")!;
    fireEvent.click(within(post).getByRole("button", { name: "Reply" }));
    const form = screen.getByRole("form", { name: "Add a reply" }) as HTMLFormElement;
    expect(await within(form).findByText("Replying to Message #2")).toBeVisible();
    expect(new FormData(form).get("parentPostId")).toBe("target");
    fireEvent.click(within(form).getByRole("button", { name: "Advanced" }));
    fireEvent.change(form.querySelector("textarea")!, { target: { value: "Draft for message two." } });
    fireEvent.click(screen.getByRole("link", { name: "Next" }));
    await screen.findByText(later.body.originalContent);
    expect(screen.queryByText(target.body.originalContent)).not.toBeInTheDocument();
    expect(screen.getByRole("form", { name: "Add a reply" })).toBe(form);
    expect(within(form).getByText("Replying to Message #2")).toBeVisible();
    expect(new FormData(form).get("parentPostId")).toBe("target");
    expect(new FormData(form).get("body")).toBe("Draft for message two.");
    fireEvent.click(within(form).getByRole("button", { name: "Reply to topic instead" }));
    expect(new FormData(form).has("parentPostId")).toBe(false);
    fireEvent.click(screen.getByRole("link", { name: "Previous" }));
    await screen.findByText(target.body.originalContent);
    fireEvent.click(within(document.querySelector<HTMLElement>("#post-target")!).getByRole("button", { name: "Reply" }));
    fireEvent.click(screen.getByRole("link", { name: "Next" }));
    await screen.findByText(later.body.originalContent);
    const submit = within(form).getByRole("button", { name: "Post reply" });
    await waitFor(() => expect(submit).toBeEnabled());
    fireEvent.click(submit);
    await waitFor(() => expect(submitted?.get("parentPostId")).toBe("target"));
    expect(submitted?.get("body")).toBe("Draft for message two.");
    await waitFor(() => expect(router.state.location.hash).toBe("#post-posted"));
    await waitFor(() => expect(new FormData(form).has("parentPostId")).toBe(false));
  });

  it("marks only the latest post present in the delivered topic snapshot", async () => {
    const delivered = { ...topic, posts: [topic.posts[0]!] };
    const submitted: string[] = [];
    const routeData = topicRenderData(delivered, {
      topicReadState: {
        topicId: delivered.id,
        state: "unread",
        lastReadPostId: null,
        firstUnreadPostId: delivered.posts[0]!.id,
        // A concurrent read-state query observed a post not present in `delivered`.
        latestPostId: "concurrent-post-not-delivered",
      },
    });
    const router = createMemoryRouter([{
      id: "page",
      path: "*",
      Component: TopicRoute,
      loader: () => routeData,
      action: async ({ request }) => {
        const form = await request.formData();
        submitted.push(String(form.get("postId")));
        return data({ ok: true });
      },
    }], { initialEntries: ["/en/topics/typed-api"] });

    render(<div lang="en" dir="ltr"><I18nextProvider i18n={runtime("en", "ltr")}>
      <HeaderAuthProvider initialUser={null}><RouterProvider router={router} /></HeaderAuthProvider>
    </I18nextProvider></div>);

    await waitFor(() => expect(submitted).toEqual([delivered.posts[0]!.id]));
    expect(submitted).not.toContain("concurrent-post-not-delivered");
  });

  it("targets direct replies, exposes parent/child anchors, and quotes only selected message text", async () => {
    const seed = topic.posts[0]!;
    const question = {
      ...seed,
      id: "question",
      authorName: "Ada",
      parentPostId: null,
      body: { id: "post-q", originalContent: "Selected words from the question.", sourceLocale: "en" },
    };
    const reply = {
      ...seed,
      id: "reply",
      authorName: "Lin",
      parentPostId: "question",
      body: { id: "post-r", originalContent: "Direct reply.", sourceLocale: "en" },
    };
    const replyTopic = { ...topic, posts: [question, reply] };

    renderRoute(
      TopicRoute,
      topicRenderData(replyTopic, { canReply: true }),
      "/en/topics/typed-api",
      "en",
      "ltr",
    );

    await screen.findByText("Selected words from the question.");
    const questionCard = document.querySelector("#post-question");
    const replyCard = document.querySelector("#post-reply");
    expect(questionCard).not.toBeNull();
    expect(replyCard).not.toBeNull();

    const parentLinks = within(replyCard as HTMLElement).getAllByRole("link", { name: "Reply to #1" });
    expect(parentLinks).toHaveLength(2);
    for (const parentLink of parentLinks) {
      expect(parentLink).toHaveAttribute("href", "#post-question");
    }
    expect(within(questionCard as HTMLElement).getByRole("navigation", { name: "Direct replies" })
      .querySelector('a[href="#post-reply"]')).not.toBeNull();

    fireEvent.click(within(questionCard as HTMLElement).getByRole("button", { name: "Reply" }));
    const replyForm = screen.getByRole("form", { name: "Add a reply" });
    expect(await screen.findByText("Replying to Message #1")).toBeInTheDocument();
    expect(replyForm.querySelector('input[name="parentPostId"]')).toHaveValue("question");

    const replyBody = within(replyForm).getByLabelText("Reply");
    const replyEditor = replyBody.closest(".markdown-editor");
    fireEvent.click(within(replyForm).getByRole("button", { name: "Preview" }));
    expect(replyEditor).toHaveAttribute("data-mode", "preview");

    const bodyElement = questionCard!.querySelector("[data-message-body]");
    if (!bodyElement) throw new Error("message body selection target missing");
    vi.spyOn(window, "getSelection").mockReturnValue({
      rangeCount: 1,
      isCollapsed: false,
      toString: () => "Selected words",
      getRangeAt: () => ({
        startContainer: bodyElement,
        endContainer: bodyElement,
      }),
    } as unknown as Selection);

    fireEvent.click(within(questionCard as HTMLElement).getByRole("button", { name: "Quote" }));
    expect(replyEditor).toHaveAttribute("data-mode", "write");
    expect(replyEditor).toHaveAttribute("data-authoring", "simple");
    expect(replyBody).toHaveValue("> [↳ Ada · #1](/en/topics/typed%2Fapi?post=question#post-question)\n>\n> Selected words\n\n");
    fireEvent.click(within(questionCard as HTMLElement).getByRole("button", { name: "Quote entire message" }));
    expect((replyBody as HTMLTextAreaElement).value).toContain("> Selected words from the question.");
    expect(document.activeElement).toHaveAttribute("data-visual-text", "true");

    vi.spyOn(window, "getSelection").mockReturnValue({
      rangeCount: 0,
      isCollapsed: true,
      toString: () => "",
    } as unknown as Selection);
    fireEvent.click(within(replyCard as HTMLElement).getByRole("button", { name: "Quote" }));
    expect(screen.getByText("Select text in this message to quote it.")).toBeInTheDocument();
  });

  it("copies a clean permanent locale-aware message link, keeps one active status, and reports clipboard failure", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal("navigator", { ...navigator, clipboard: { writeText } });

    const secondPost = {
      ...topic.posts[0]!,
      id: "follow-up",
      authorName: "Maya",
      body: { id: "post-r2", originalContent: "Follow-up.", sourceLocale: "en" },
    };
    const multiPostTopic = { ...topic, posts: [topic.posts[0]!, secondPost] };

    renderRoute(TopicRoute, topicRenderData(multiPostTopic), "/en/topics/typed-api?temporary=1", "en", "ltr");

    const firstCopyButton = await screen.findByRole("button", { name: "Copy link to Message #1" });
    fireEvent.click(firstCopyButton);

    await waitFor(() => {
      expect(writeText).toHaveBeenCalledWith(expect.stringMatching(/\/en\/topics\/typed%2Fapi\?post=answer#post-answer$/));
    });
    expect(screen.getAllByText("Copied")).toHaveLength(1);

    const secondCopyButton = screen.getByRole("button", { name: "Copy link to Message #2" });
    fireEvent.click(secondCopyButton);

    await waitFor(() => {
      expect(writeText).toHaveBeenCalledWith(expect.stringMatching(/\/en\/topics\/typed%2Fapi\?post=follow-up#post-follow-up$/));
      expect(screen.getAllByText("Copied")).toHaveLength(1);
    });

    writeText.mockRejectedValueOnce(new Error("denied"));
    fireEvent.click(firstCopyButton);
    expect(await screen.findByText("Could not copy link.")).toBeInTheDocument();
    expect(screen.queryByText("Copied")).not.toBeInTheDocument();
  });

  it("shows public solved state, highlights the answer, and links to its stable post anchor", async () => {
    const seed = topic.posts[0]!;
    const question = {
      ...seed,
      id: "question",
      authorId: "ada",
      authorName: "Ada",
      createdAt: new Date("2026-01-01"),
      body: { id: "post-q", originalContent: "Question.", sourceLocale: "en" },
    };
    const answer = { ...seed, id: "answer", createdAt: new Date("2026-01-02") };
    const solvedTopic = { ...topic, isSolved: true, bestAnswerPostId: "answer", posts: [question, answer] };
    renderRoute(TopicRoute, topicRenderData(solvedTopic), "/en/topics/typed-api", "en", "ltr");
    expect(await screen.findByText("Solved")).toBeInTheDocument();
    expect(screen.getByText("Best answer").closest("li")).toHaveAttribute("id", "post-answer");
    expect(screen.getByText("Best answer").closest("li")).toHaveClass("best-answer");
    expect(screen.getByRole("link", { name: "Go to solution" })).toHaveAttribute("href", "#post-answer");
    expect(screen.queryByRole("button", { name: "Select as best answer" })).not.toBeInTheDocument();
  });

  it("promotes the selected best answer after the original question without renumbering anchors", async () => {
    const seed = topic.posts[0]!;
    const question = {
      ...seed,
      id: "question",
      authorName: "Ada",
      body: { id: "post-q", originalContent: "Question.", sourceLocale: "en" },
    };
    const reply = {
      ...seed,
      id: "reply",
      authorName: "Lin",
      body: { id: "post-r2", originalContent: "First reply.", sourceLocale: "en" },
    };
    const best = {
      ...seed,
      id: "best",
      authorName: "Sam",
      body: { id: "post-r3", originalContent: "Selected answer.", sourceLocale: "en" },
    };
    const later = {
      ...seed,
      id: "later",
      authorName: "Maya",
      body: { id: "post-r4", originalContent: "Later reply.", sourceLocale: "en" },
    };
    const solvedTopic = {
      ...topic,
      isSolved: true,
      bestAnswerPostId: "best",
      posts: [question, reply, best, later],
    };

    renderRoute(
      TopicRoute,
      topicRenderData(solvedTopic),
      "/en/topics/typed-api",
      "en",
      "ltr",
    );

    expect(await screen.findByText("Best answer")).toBeInTheDocument();

    const cards = Array.from(document.querySelectorAll(".topic-message"));
    expect(cards.map((card) => card.id)).toEqual([
      "post-question",
      "post-best",
      "post-reply",
      "post-later",
    ]);
    expect(cards.map((card) => card.querySelector(".topic-message-anchor")?.textContent)).toEqual([
      "Message #1",
      "Message #3",
      "Message #2",
      "Message #4",
    ]);
  });

  it("keeps a replaced Help answer marked outdated while the new best answer stays clean", async () => {
    const seed = helpTopic.posts[0]!;
    const question = {
      ...seed,
      id: "question",
      body: { id: "post-q", originalContent: "Question.", sourceLocale: "en" },
    };
    const oldBest = {
      ...helpTopic.posts[1]!,
      id: "old-best",
      solutionModerationStatus: "outdated" as const,
      solutionOutdatedReason: null,
      solutionOutdatedReasonKind: "best-answer-replaced" as const,
      body: { id: "post-old", originalContent: "Old solution.", sourceLocale: "en" },
    };
    const newBest = {
      ...helpTopic.posts[2]!,
      id: "new-best",
      solutionModerationStatus: null,
      solutionOutdatedReason: null,
      solutionOutdatedReasonKind: null,
      body: { id: "post-new", originalContent: "Current solution.", sourceLocale: "en" },
    };
    const solvedTopic = {
      ...helpTopic,
      isSolved: true,
      bestAnswerPostId: "new-best",
      posts: [question, oldBest, newBest],
    };

    renderRoute(
      TopicRoute,
      topicRenderData(solvedTopic),
      "/en/topics/help-question",
      "en",
      "ltr",
    );

    const currentBest = await screen.findByText("Best answer");
    expect(currentBest.closest("li")).toHaveAttribute("id", "post-new-best");
    expect(currentBest.closest("li")).not.toHaveTextContent("Solution outdated");

    const oldAnswer = document.querySelector("#post-old-best");
    expect(oldAnswer).not.toBeNull();
    expect(oldAnswer).toHaveTextContent("Solution outdated");
    expect(within(oldAnswer as HTMLElement).getByText("A new best answer was selected.")).toBeVisible();
    expect(oldAnswer?.querySelector(".forum-post-content")?.lastElementChild).toHaveClass("solution-outdated-reason");
  });

  it("keeps message metadata in the author column while best-answer selection stays beside topic controls", async () => {
    const seed = topic.posts[0]!;
    const question = {
      ...seed,
      id: "question",
      authorId: "ada",
      authorName: "Ada",
      createdAt: new Date("2026-01-01"),
      body: { id: "post-q", originalContent: "Question.", sourceLocale: "en" },
    };
    const answer = { ...seed, id: "answer", createdAt: new Date("2026-01-02") };
    const followup = {
      ...seed,
      id: "followup",
      authorId: "sam",
      authorName: "Sam",
      createdAt: new Date("2026-01-03"),
      body: { id: "post-r2", originalContent: "Follow-up explanation.", sourceLocale: "en" },
    };
    const solvedTopic = {
      ...topic,
      isSolved: true,
      bestAnswerPostId: "answer",
      posts: [question, answer, followup],
    };

    renderRoute(
      TopicRoute,
      topicRenderData(solvedTopic, { canManageSolution: true }),
      "/en/topics/typed-api",
      "en",
      "ltr",
    );

    expect(await screen.findByText("Best answer")).toBeInTheDocument();

    const bestPost = document.querySelector("#post-answer");
    const followupPost = document.querySelector("#post-followup");
    expect(bestPost).not.toBeNull();
    expect(followupPost).not.toBeNull();

    const bestHeader = bestPost!.children.item(0);
    const bestContent = bestPost!.children.item(1);
    expect(bestPost!.children).toHaveLength(2);
    expect(bestHeader?.tagName).toBe("HEADER");
    expect(bestContent).toHaveClass("forum-post-content");
    expect(bestHeader).toContainElement(bestPost!.querySelector(".best-answer-label"));
    expect(bestHeader).toContainElement(bestPost!.querySelector(".topic-message-anchor"));
    expect(bestContent).toContainElement(bestPost!.querySelector(".post-body"));
    expect(bestHeader).not.toContainElement(bestContent as HTMLElement);

    const followupHeader = followupPost!.children.item(0);
    const followupContent = followupPost!.children.item(1);
    expect(followupPost!.children).toHaveLength(2);
    expect(followupHeader?.tagName).toBe("HEADER");
    expect(followupContent).toHaveClass("forum-post-content");
    expect(followupHeader).toContainElement(followupPost!.querySelector(".topic-message-anchor"));
    expect(followupContent).toContainElement(followupPost!.querySelector(".post-body"));
    expect(followupContent!.querySelector(".solution-form")).toBeNull();
    expect(screen.queryByText("Message tools")).not.toBeInTheDocument();

    const bestAnswerSelector = screen.getByText("Select as best answer").closest("details");
    expect(bestAnswerSelector).not.toBeNull();
    expect(bestAnswerSelector?.closest(".topic-breadcrumb-actions")).not.toBeNull();
    fireEvent.click(screen.getByText("Select as best answer"));
    expect(within(bestAnswerSelector as HTMLElement).getByRole("button", { name: "Message #3" })).toBeVisible();
  });

  it("keeps the topic title and original question in one message card", async () => {
    renderRoute(
      TopicRoute,
      topicRenderData(topic),
      "/en/topics/typed-api",
      "en",
      "ltr",
    );

    const heading = await screen.findByRole("heading", { level: 1, name: "How do I type an API?" });
    const originalQuestion = heading.closest("li");
    expect(originalQuestion).not.toBeNull();
    expect(originalQuestion).toHaveClass("original-question");
    if (!originalQuestion) throw new Error("expected original question card");
    expect(within(originalQuestion).getByText("Start with an explicit response type.")).toBeVisible();
    expect(document.querySelector(".topic-heading")).not.toBeInTheDocument();
  });

  it("shows the admin panel on regular topics for moderation capabilities only", async () => {
    const unsolvedTopic = { ...topic, isSolved: false, bestAnswerPostId: null };

    const managerView = renderRoute(
      TopicRoute,
      topicRenderData(unsolvedTopic, {
        canManageSolution: true,
        canManageAnySolution: true,
        canCorrectTitleSourceLocale: true,
        canCorrectAnySourceLocale: true,
        canManagePin: true,
        canUseAdminPanel: true,
      }),
      "/en/topics/typed-api",
      "en",
      "ltr",
    );

    const adminPanel = await screen.findByText("Quick actions");
    expect(adminPanel.closest("details")).not.toHaveAttribute("open");
    expect(screen.getByRole("button", { name: "Mark as solved" }).closest("details")).toBe(adminPanel.closest("details"));
    expect(screen.getByRole("button", { name: /Pin topic|Unpin topic/ }).closest("details")).toBe(adminPanel.closest("details"));
    managerView.unmount();

    renderRoute(
      TopicRoute,
      topicRenderData(unsolvedTopic),
      "/en/topics/typed-api",
      "en",
      "ltr",
    );
    expect(screen.queryByText("Quick actions")).not.toBeInTheDocument();
  });

  it("shows solution controls only to the topic author behind progressive disclosure", async () => {
    const seed = topic.posts[0]!;
    const question = {
      ...seed,
      id: "question",
      authorId: "ada",
      authorName: "Ada",
      createdAt: new Date("2026-01-01"),
      body: { id: "post-q", originalContent: "Question.", sourceLocale: "en" },
    };
    const reply = { ...seed, id: "answer", createdAt: new Date("2026-01-02") };
    const unsolvedTopic = { ...topic, posts: [question, reply] };
    const unsolved = topicRenderData(unsolvedTopic, { canReply: true, canManageSolution: true, isTopicAuthor: true });
    const authorView = renderRoute(TopicRoute, unsolved, "/en/topics/typed-api", "en", "ltr");
    const topicTools = await screen.findByText("Topic tools");
    const topicToolsDetails = topicTools.closest("details");
    expect(topicToolsDetails).not.toBeNull();
    expect(topicToolsDetails).not.toHaveAttribute("open");
    expect(screen.getByRole("button", { name: "Mark as solved" }).closest("details")).toBe(topicToolsDetails);

    const bestAnswerSelector = screen.getByText("Select as best answer").closest("details");
    expect(bestAnswerSelector).not.toBeNull();
    expect(bestAnswerSelector?.closest(".topic-breadcrumb-actions")).not.toBeNull();
    expect(screen.queryByText("Message tools")).not.toBeInTheDocument();
    fireEvent.click(screen.getByText("Select as best answer"));
    expect(within(bestAnswerSelector as HTMLElement).getByRole("button", { name: "Message #2" })).toBeVisible();
    authorView.unmount();

    renderRoute(TopicRoute, { ...unsolved, canManageSolution: false }, "/en/topics/typed-api", "en", "ltr");
    expect(screen.queryByText("Topic tools")).not.toBeInTheDocument();
    expect(screen.queryByText("Select as best answer")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Mark as solved" })).not.toBeInTheDocument();
  });

  it("keeps a selected best answer on an unsolved topic and asks only the topic author whether the problem is solved", async () => {
    const seed = topic.posts[0]!;
    const question = {
      ...seed,
      id: "question",
      authorId: "ada",
      authorName: "Ada",
      createdAt: new Date("2026-01-01"),
      body: { id: "post-q", originalContent: "Question.", sourceLocale: "en" },
    };
    const answer = { ...seed, id: "answer", createdAt: new Date("2026-01-02") };
    const unsolvedWithBest = { ...topic, isSolved: false, bestAnswerPostId: "answer", posts: [question, answer] };
    const authorView = renderRoute(
      TopicRoute,
      topicRenderData(unsolvedWithBest, { canManageSolution: true, canConfirmOwnSolution: true, isTopicAuthor: true }),
      "/en/topics/typed-api?solutionPrompt=answer#solution-confirmation",
      "en",
      "ltr",
    );

    expect(await screen.findByText("Best answer")).toBeInTheDocument();
    expect(screen.getByText("Problem solved?").closest("section")).toHaveAttribute("id", "solution-confirmation");
    expect(screen.getByRole("button", { name: "Yes, mark as solved" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "No, keep it unsolved" }))
      .toHaveAttribute("href", "/en/topics/typed%2Fapi?post=answer#post-answer");
    authorView.unmount();

    renderRoute(
      TopicRoute,
      topicRenderData(unsolvedWithBest, { canManageSolution: true, isTopicAuthor: false }),
      "/en/topics/typed-api?solutionPrompt=answer#solution-confirmation",
      "en",
      "ltr",
    );
    expect(await screen.findByText("Best answer")).toBeInTheDocument();
    expect(screen.queryByText("Problem solved?")).not.toBeInTheDocument();
  });

  it("does not offer own confirmation to an Any-only author even with a prompt URL", async () => {
    const question={...topic.posts[0]!,id:"question",authorId:"ada"};
    const answer={...topic.posts[0]!,id:"answer"};
    renderRoute(TopicRoute,topicRenderData({...topic,bestAnswerPostId:"answer",posts:[question,answer]}, {
      canManageSolution:true,canManageAnySolution:true,canConfirmOwnSolution:false,isTopicAuthor:true,canUseAdminPanel:true,
    }),"/en/topics/typed-api?solutionPrompt=answer","en","ltr");
    expect(await screen.findByText("Best answer")).toBeInTheDocument();
    expect(screen.queryByText("Problem solved?")).not.toBeInTheDocument();
    expect(document.querySelector('.topic-admin-tools input[value="markSolved"]')).not.toBeNull();
  });

  it("keeps title source-locale correction while message-level correction waits for the admin-panel redesign", async () => {
    renderRoute(
      TopicRoute,
      topicRenderData(topic, {
        canCorrectTitleSourceLocale: true,
        correctablePostIds: ["answer"],
      }),
      "/en/topics/typed-api",
      "en",
      "ltr",
    );

    const topicTools = await screen.findByText("Topic tools");
    const topicToolsDetails = topicTools.closest("details");
    expect(topicToolsDetails).not.toHaveAttribute("open");
    expect(screen.queryByText("Message tools")).not.toBeInTheDocument();

    const correctionButtons = screen.getAllByRole("button", { name: "Correct language" });
    expect(correctionButtons).toHaveLength(1);
    expect(within(topicToolsDetails as HTMLElement).getByRole("button", { name: "Correct language" })).toBeInTheDocument();
    expect(screen.getAllByText("Source language: en")).toHaveLength(1);
    expect(document.querySelector('input[name="expectedRevisionId"][value="title-r1"]')).not.toBeNull();
    expect(document.querySelector('input[name="postId"][value="answer"]')).toBeNull();
  });

  it("shows accessible forum write forms only for an authenticated loader result", async () => {
    const guestView = renderRoute(SectionRoute, { locale: "en", section, canCreateTopic: false, topicReadStates: null }, "/en/sections/typescript", "en", "ltr");
    expect(screen.queryByRole("form", { name: "Create a new topic" })).not.toBeInTheDocument();
    guestView.unmount();

    const authenticatedView = renderRoute(SectionRoute, { locale: "en", section, canCreateTopic: true, topicReadStates: { [topic.id]: "read" } }, "/en/sections/typescript", "en", "ltr");
    const createTopicForm = await screen.findByRole("form", { name: "Create a new topic" });
    expect(createTopicForm).toHaveClass("section-create-form");
    expect(createTopicForm.querySelector('input[name="intent"]')).toHaveValue("createTopic");
    expect(screen.getByLabelText("Topic title")).toHaveAttribute("aria-describedby", "create-topic-title-help");
    expect(within(createTopicForm).getByRole("toolbar", { name: "Markdown formatting" })).toBeInTheDocument();
    expect(within(createTopicForm).getByRole("button", { name: "Advanced" })).toBeInTheDocument();
    expect(screen.getByText("Markdown and fenced code blocks are supported.")).toBeInTheDocument();
    authenticatedView.unmount();

    renderRoute(TopicRoute, topicRenderData(topic, { canReply: true }), "/en/topics/typed-api", "en", "ltr");
    const replyForm = await screen.findByRole("form", { name: "Add a reply" });
    expect(replyForm).toHaveClass("topic-reply-form");
    expect(replyForm.querySelector('input[name="intent"]')).toHaveValue("reply");
    expect(screen.getByLabelText("Reply")).toHaveAttribute("aria-describedby", "reply-body-help");
    expect(within(replyForm).getByRole("toolbar", { name: "Markdown formatting" })).toBeInTheDocument();
    expect(within(replyForm).getByRole("button", { name: "Advanced" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Post reply" })).toBeDisabled();
  });

  it("shows a pending state while create-topic submission is in flight", async () => {
    let resolveAction!: () => void;
    const actionPromise = new Promise<null>((resolve) => {
      resolveAction = () => resolve(null);
    });
    const router = createMemoryRouter([{
      id: "page",
      path: "*",
      Component: SectionRoute,
      loader: () => ({ locale: "en", section, canCreateTopic: true }),
      action: () => actionPromise,
    }], { initialEntries: ["/en/sections/typescript"] });

    render(
      <div lang="en" dir="ltr">
        <I18nextProvider i18n={runtime("en", "ltr")}>
          <RouterProvider router={router} />
        </I18nextProvider>
      </div>,
    );

    const form = await screen.findByRole("form", { name: "Create a new topic" });
    fireEvent.change(form.querySelector("textarea")!, { target: { value: "Ready topic body" } });
    fireEvent.submit(form);

    expect(await screen.findByRole("button", { name: "Creating topic…" })).toBeDisabled();
    expect(screen.getByLabelText("Topic title")).toBeDisabled();
    expect(form).toHaveAttribute("aria-busy", "true");

    resolveAction();
    await waitFor(() => {
      expect(screen.getByRole("button", { name: "Create topic" })).toBeEnabled();
    });
  });

  it("shows a pending state only for the reply submission", async () => {
    let resolveAction!: () => void;
    const actionPromise = new Promise<null>((resolve) => {
      resolveAction = () => resolve(null);
    });
    const router = createMemoryRouter([{
      id: "page",
      path: "*",
      Component: TopicRoute,
      loader: () => topicRenderData(topic, { canReply: true }),
      action: () => actionPromise,
    }], { initialEntries: ["/en/topics/typed-api"] });

    render(
      <div lang="en" dir="ltr">
        <I18nextProvider i18n={runtime("en", "ltr")}>
          <RouterProvider router={router} />
        </I18nextProvider>
      </div>,
    );

    const form = await screen.findByRole("form", { name: "Add a reply" });
    fireEvent.change(form.querySelector("textarea")!, { target: { value: "Ready reply body" } });
    fireEvent.submit(form);

    expect(await screen.findByRole("button", { name: "Posting reply…" })).toBeDisabled();
    expect(screen.getByLabelText("Reply")).toBeDisabled();
    expect(form).toHaveAttribute("aria-busy", "true");

    resolveAction();
    await waitFor(() => {
      expect(screen.getByRole("button", { name: "Post reply" })).toBeDisabled();
      expect(screen.getByRole("form", { name: "Add a reply" })).toHaveAttribute("aria-busy", "false");
    });
  });

  it("returns route-level 404 responses for missing entities", async () => {
    await expect(categoryLoader({ params: { locale: "en", categoryId: "missing" }, context: context() })).rejects.toMatchObject({ status: 404 });
  });

  it("renders the localized forum not-found state for an unknown locale-scoped URL", async () => {
    const router = createMemoryRouter([{
      path: "*",
      loader: notFoundLoader,
      ErrorBoundary: NotFoundErrorBoundary,
    }], {
      initialEntries: ["/en/does-not-exist"],
    });

    render(<I18nextProvider i18n={runtime("en", "ltr")}><RouterProvider router={router} /></I18nextProvider>);

    expect(await screen.findByRole("heading", { name: "Forum page not found" })).toBeInTheDocument();
    expect(screen.getByText("The category, section, or topic does not exist.")).toBeInTheDocument();
    expect(screen.queryByText("Unexpected Application Error!")).not.toBeInTheDocument();
  });
});


describe("AP10-MIRA-10 fresh restriction keeps existing Editor 2.0 operations", () => {
  const author = { id: "retained-editor", name: "Editor" };
  function stubAttachmentEndpoints() {
    vi.stubGlobal("fetch", vi.fn(async (url: string, options?: RequestInit) => {
      if (url === "/api/attachments" && options?.method === "DELETE")
        return new Response(null, { status: 204 });
      if (url.includes("mode=head")) return new Response(null, { status: 404 });
      if (url.includes("mode=metadata"))
        return new Response(JSON.stringify({ drafts: [] }), { headers: { "Content-Type": "application/json" } });
      if (url === "/api/attachments")
        return new Response(JSON.stringify({ attachments: [] }), { headers: { "Content-Type": "application/json" } });
      throw new Error("Unexpected editor attachment request: " + url);
    }));
  }
  function mount<T>(Component: ComponentType, initial: T, path: string) {
    let current = initial;
    const action = vi.fn(async () => null);
    const router = createMemoryRouter([{
      id: "page", path: "*", Component, loader: () => current, action,
    }], { initialEntries: [path] });
    render(<I18nextProvider i18n={runtime("en", "ltr")}>
      <HeaderAuthProvider initialUser={author}><RouterProvider router={router} /></HeaderAuthProvider>
    </I18nextProvider>);
    return {
      action, router,
      update: async (next: T) => {
        current = next;
        await act(async () => { await router.revalidate(); });
      },
    };
  }
  function typeAndCheckHistory(form: HTMLElement, text: string) {
    const advanced = within(form).queryByRole("button", { name: "Advanced" });
    if (advanced) fireEvent.click(advanced);
    const textarea = form.querySelector("textarea")!;
    fireEvent.change(textarea, { target: { value: text } });
    fireEvent.change(textarea, { target: { value: text + " more" } });
    return textarea;
  }
  function verifyHistory(form: HTMLElement, textarea: HTMLTextAreaElement, text: string) {
    expect(textarea).toHaveValue(text + " more");
    fireEvent.click(within(form).getByRole("button", { name: "Undo" }));
    expect(textarea).toHaveValue(text);
    fireEvent.click(within(form).getByRole("button", { name: "Redo" }));
    expect(textarea).toHaveValue(text + " more");
  }

  it("retains Create Topic text, Undo/Redo, in-flight upload and Cancel without reopening a forbidden create", async () => {
    stubAttachmentEndpoints();
    class HeldUpload {
      static instances: HeldUpload[] = [];
      aborted = false;
      status = 0;
      responseText = "";
      responseType: XMLHttpRequestResponseType = "";
      upload = { onprogress: null };
      onload: null | (() => void) = null;
      onerror: null | (() => void) = null;
      onabort: null | (() => void) = null;
      constructor() { HeldUpload.instances.push(this); }
      open() {}
      setRequestHeader() {}
      send() {}
      abort() { this.aborted = true; this.onabort?.(); }
    }
    vi.stubGlobal("XMLHttpRequest", HeldUpload as unknown as typeof XMLHttpRequest);
    const initial = {
      locale: "en", section, canCreateTopic: true,
      canUploadAttachments: true, topicReadStates: null,
    };
    const state = mount(SectionRoute, initial, "/en/sections/typescript");
    try {
      const form = await screen.findByRole("form", { name: "Create a new topic" });
      const title = within(form).getByLabelText("Topic title");
      fireEvent.change(title, { target: { value: "Unsent topic title" } });
      const textarea = typeAndCheckHistory(form, "Unsent topic body");
      const attach = within(form).getByLabelText("Attach");
      const operationId = await waitFor(() => {
        expect(attach).toBeEnabled();
        const id = form.querySelector<HTMLInputElement>('input[name="editorOperationId"]')?.value;
        expect(id).toMatch(/^[0-9a-f-]{36}$/i);
        return id!;
      });
      fireEvent.change(attach, {
        target: { files: [new File(["unpublished"], "trace.txt", { type: "text/plain" })] },
      });
      expect(HeldUpload.instances).toHaveLength(1);
      const upload = HeldUpload.instances[0]!;
      expect(upload.aborted).toBe(false);
      expect(within(form).getByRole("button", { name: "Remove" })).toBeEnabled();

      await state.update({ ...initial, canCreateTopic: false });
      expect(screen.getByRole("form", { name: "Create a new topic" })).toBe(form);
      expect(title).toHaveValue("Unsent topic title");
      expect(form.querySelector("textarea")).toBe(textarea);
      expect(form.querySelector<HTMLInputElement>('input[name="editorOperationId"]')).toHaveValue(operationId);
      expect(upload.aborted).toBe(false);
      verifyHistory(form, textarea, "Unsent topic body");
      expect(within(form).getByRole("button", { name: "Create topic" })).toBeDisabled();
      expect(within(form).getByRole("button", { name: "Cancel" })).toBeEnabled();
      expect(screen.queryByRole("link", { name: "Create a new topic" })).not.toBeInTheDocument();
      fireEvent.submit(form);
      expect(state.action).not.toHaveBeenCalled();

      fireEvent.click(within(form).getByRole("button", { name: "Cancel" }));
      expect(screen.queryByRole("form", { name: "Create a new topic" })).not.toBeInTheDocument();
      await waitFor(() => expect(fetch).toHaveBeenCalledWith("/api/attachments", expect.objectContaining({ method: "DELETE" })));
      await state.update({ ...initial, canCreateTopic: false });
      expect(screen.queryByRole("form", { name: "Create a new topic" })).not.toBeInTheDocument();
    } finally { state.router.dispose(); }
  });

  it("retains an opened Help question and disables both publication and similarity submit", async () => {
    stubAttachmentEndpoints();
    const initial = {
      kind: "help-solutions" as const, locale: "en", mode: "all" as const, filters: {},
      page: { ...helpPage, questions: helpPage.questions.map(question => ({
        ...question, createdAt: question.createdAt.toISOString(), activityAt: question.activityAt.toISOString(),
      })) },
      referenceTime: "2026-11-06T00:00:00.000Z",
      isAuthenticated: true, canAskQuestion: true, canUploadAttachments: true,
      canViewSolutionModeration: false, canViewDuplicateDispute: false,
    };
    const state = mount(CategoryRoute, initial, forumCategoryPath("en", HELP_SOLUTIONS_CATEGORY_ID));
    try {
      fireEvent.click(await screen.findByRole("button", { name: "Ask a question" }));
      const form = await screen.findByRole("form", { name: "Ask a question" });
      const title = within(form).getByLabelText("Question title");
      fireEvent.change(title, { target: { value: "Unsent Help question" } });
      const textarea = typeAndCheckHistory(form, "Unsent Help text");
      const operationId = await waitFor(() => {
        const id = form.querySelector<HTMLInputElement>('input[name="editorOperationId"]')?.value;
        expect(id).toMatch(/^[0-9a-f-]{36}$/i);
        return id!;
      });

      await state.update({ ...initial, canAskQuestion: false });
      expect(screen.getByRole("form", { name: "Ask a question" })).toBe(form);
      expect(title).toHaveValue("Unsent Help question");
      expect(form.querySelector("textarea")).toBe(textarea);
      expect(form.querySelector<HTMLInputElement>('input[name="editorOperationId"]')).toHaveValue(operationId);
      verifyHistory(form, textarea, "Unsent Help text");
      expect(within(form).getByRole("button", { name: "Ask question" })).toBeDisabled();
      expect(within(form).getByRole("button", { name: "Check similar questions" })).toBeDisabled();
      expect(within(form).getByRole("button", { name: "Cancel" })).toBeEnabled();
      fireEvent.submit(form);
      expect(state.action).not.toHaveBeenCalled();

      fireEvent.click(within(form).getByRole("button", { name: "Cancel" }));
      expect(screen.queryByRole("form", { name: "Ask a question" })).not.toBeInTheDocument();
      await waitFor(() => expect(fetch).toHaveBeenCalledWith("/api/attachments", expect.objectContaining({ method: "DELETE" })));
      await state.update({ ...initial, canAskQuestion: false });
      expect(screen.queryByRole("form", { name: "Ask a question" })).not.toBeInTheDocument();
      expect(screen.queryByRole("button", { name: "Ask a question" })).not.toBeInTheDocument();
    } finally { state.router.dispose(); }
  });

  it("retains Published Edit content, revision and operation until Cancel after posts.edit restriction", async () => {
    stubAttachmentEndpoints();
    const initial = topicRenderData(topic, { editablePostIds: ["answer"], canReadPostHistory: false });
    const state = mount(TopicRoute, initial, "/en/topics/typed-api");
    try {
      fireEvent.click(await screen.findByRole("button", { name: "Edit" }));
      const form = await screen.findByRole("form", { name: "Edit published message" });
      const textarea = typeAndCheckHistory(form, "Unsent published edit");
      const operationId = await waitFor(() => {
        const id = form.querySelector<HTMLInputElement>('input[name="editorOperationId"]')?.value;
        expect(id).toMatch(/^[0-9a-f-]{36}$/i);
        return id!;
      });
      expect(form.querySelector('input[name="expectedRevisionId"]')).toHaveValue("post-r1");

      await state.update(topicRenderData(topic, { editablePostIds: [], canReadPostHistory: false }));
      expect(screen.getByRole("form", { name: "Edit published message" })).toBe(form);
      expect(form.querySelector("textarea")).toBe(textarea);
      expect(form.querySelector<HTMLInputElement>('input[name="editorOperationId"]')).toHaveValue(operationId);
      expect(form.querySelector('input[name="expectedRevisionId"]')).toHaveValue("post-r1");
      verifyHistory(form, textarea, "Unsent published edit");
      expect(within(form).getByRole("button", { name: "Save changes" })).toBeDisabled();
      expect(within(form).getByRole("button", { name: "Cancel" })).toBeEnabled();
      expect(screen.queryByRole("button", { name: "Edit" })).not.toBeInTheDocument();
      fireEvent.submit(form);
      expect(state.action).not.toHaveBeenCalled();

      fireEvent.click(within(form).getByRole("button", { name: "Cancel" }));
      expect(screen.queryByRole("form", { name: "Edit published message" })).not.toBeInTheDocument();
      await waitFor(() => expect(fetch).toHaveBeenCalledWith("/api/attachments", expect.objectContaining({ method: "DELETE" })));
      await state.update(topicRenderData(topic, { editablePostIds: [], canReadPostHistory: false }));
      expect(screen.queryByRole("form", { name: "Edit published message" })).not.toBeInTheDocument();
      expect(screen.queryByRole("button", { name: "Edit" })).not.toBeInTheDocument();
    } finally { state.router.dispose(); }
  });
});

describe("AP-08 closed topic participation and mounted reply recovery", () => {
  const editorActor = { id: "reply-closure-editor", name: "Reply author" };
  const response = (body: unknown) => new Response(JSON.stringify(body), {
    headers: { "Content-Type": "application/json" },
  });
  const stubUploads = () => vi.stubGlobal("fetch", vi.fn(async (url: string) => {
    if (url.includes("mode=head")) return new Response(null, { status: 404 });
    if (url.includes("mode=metadata")) return response({ drafts: [] });
    if (url === "/api/attachments") return response({ attachments: [] });
    throw new Error("Unexpected attachment request: " + url);
  }));
  function mountedTopic(initial: ReturnType<typeof topicRenderData>, action?: (args: { request: Request }) => Promise<unknown>) {
    let current = initial;
    const load = vi.fn(() => current);
    const mutation = vi.fn(action ?? (async () => ({ error: "invalid" })));
    const router = createMemoryRouter([{
      id: "page", path: "*", Component: TopicRoute, loader: load, action: mutation,
    }], { initialEntries: ["/en/topics/typed-api"] });
    render(<I18nextProvider i18n={runtime("en", "ltr")}>
      <HeaderAuthProvider initialUser={editorActor}><RouterProvider router={router}/></HeaderAuthProvider>
    </I18nextProvider>);
    return {
      router, load, mutation,
      update: async (next: ReturnType<typeof topicRenderData>) => {
        current = next;
        await act(async () => { await router.revalidate(); });
      },
    };
  }

  it.each(["en", "he"] as const)("shows independent Closed status but never an initial composer or Reply/Quote in %s", async locale => {
    const closed = { ...topic, isClosed: true, closureVersion: 3, isSolved: true };
    const data = topicRenderData(closed, { canReply: true });
    renderRoute(TopicRoute, { ...data, locale }, forumTopicPath(locale, closed.id), locale,
      locale === "he" ? "rtl" : "ltr", editorActor);
    expect(await screen.findByText("New replies are disabled until this topic is reopened.")).toBeVisible();
    expect(screen.getByText("Closed")).toBeVisible();
    expect(screen.queryByRole("form", { name: "Add a reply" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Reply" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Quote" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Quote entire message" })).not.toBeInTheDocument();
    // A solved topic still displays its existing persisted solution marker.
    expect(screen.getAllByText("Solved").length).toBeGreaterThan(0);
  });

  it("retains the same in-memory editor, text, Undo and Cancel after closure and restores explicit publish on reopen", async () => {
    stubUploads();
    const current = topicRenderData(topic, { canReply: true });
    const state = mountedTopic(current);
    try {
      const form = await screen.findByRole("form", { name: "Add a reply" });
      const advanced = within(form).queryByRole("button", { name: "Advanced" });
      if (advanced) fireEvent.click(advanced);
      const textarea = form.querySelector("textarea")!;
      fireEvent.change(textarea, { target: { value: "Before closure" } });
      fireEvent.change(textarea, { target: { value: "Before closure and more" } });
      await waitFor(() => expect(within(form).getByRole("button", { name: "Post reply" })).toBeEnabled());

      await state.update(topicRenderData({ ...topic, isClosed: true, closureVersion: 1 }, { canReply: true }));
      const retained = await screen.findByRole("form", { name: "Add a reply" });
      expect(retained).toBe(form);
      expect(retained.querySelector("textarea")).toBe(textarea);
      expect(textarea).toHaveValue("Before closure and more");
      expect(textarea).not.toBeDisabled();
      expect(within(retained).getByRole("button", { name: "Post reply" })).toBeDisabled();
      expect(within(retained).getByRole("button", { name: "Cancel" })).toBeEnabled();
      expect(within(retained).getByText(/text and attachments remain in the editor/i)).toBeVisible();
      fireEvent.click(within(retained).getByRole("button", { name: "Undo" }));
      expect(textarea).not.toHaveValue("Before closure and more");
      fireEvent.click(within(retained).getByRole("button", { name: "Redo" }));
      expect(textarea).toHaveValue("Before closure and more");
      expect(screen.queryByRole("button", { name: "Reply" })).not.toBeInTheDocument();
      fireEvent.submit(retained);
      expect(state.mutation).not.toHaveBeenCalled();

      await state.update(topicRenderData({ ...topic, isClosed: false, closureVersion: 2 }, { canReply: true }));
      expect(await screen.findByRole("form", { name: "Add a reply" })).toBe(form);
      expect(textarea).toHaveValue("Before closure and more");
      await waitFor(() => expect(within(form).getByRole("button", { name: "Post reply" })).toBeEnabled());
      expect(state.mutation).not.toHaveBeenCalled();

      // The user may still cancel and discard the mounted in-memory operation.
      fireEvent.click(within(form).getByRole("button", { name: "Cancel" }));
      expect(screen.queryByRole("form", { name: "Add a reply" })).not.toBeInTheDocument();
    } finally { state.router.dispose(); }
  });

  it("preserves a selected in-flight attachment and its upload operation while closing and reopening", async () => {
    stubUploads();
    class HeldUpload {
      static instances: HeldUpload[] = [];
      aborted = false;
      status = 0;
      responseText = "";
      responseType: XMLHttpRequestResponseType = "";
      upload = { onprogress: null };
      onload: null | (() => void) = null;
      onerror: null | (() => void) = null;
      onabort: null | (() => void) = null;
      constructor() { HeldUpload.instances.push(this); }
      open() {}
      operationId = "";
      setRequestHeader(name: string, value: string) {
        if (name === "X-Vico-Operation-Id") this.operationId = value;
      }
      send() {}
      abort() { this.aborted = true; this.onabort?.(); }
    }
    vi.stubGlobal("XMLHttpRequest", HeldUpload as unknown as typeof XMLHttpRequest);
    const state = mountedTopic(topicRenderData(topic, { canReply: true }));
    try {
      const form = await screen.findByRole("form", { name: "Add a reply" });
      const attach = await within(form).findByLabelText("Attach");
      // The file picker can appear before the attachment operation has initialized.
      // Select only after its real operation ID is ready, not merely after DOM mount.
      const operation = await waitFor(() => {
        expect(attach).toBeEnabled();
        const id = form.querySelector<HTMLInputElement>('input[name="editorOperationId"]')?.value;
        expect(id).toMatch(/^[0-9a-f-]{36}$/i);
        return id!;
      });
      fireEvent.change(attach, {
        target: { files: [new File(["unsent bytes"], "notes.txt", { type: "text/plain" })] },
      });
      expect(HeldUpload.instances).toHaveLength(1);
      const upload = HeldUpload.instances[0]!;
      expect(upload.operationId).toBe(operation);
      expect(upload.aborted).toBe(false);
      expect(within(form).getByRole("button", { name: "Remove" })).toBeEnabled();
      await state.update(topicRenderData({ ...topic, isClosed: true, closureVersion: 1 }, { canReply: true }));
      expect(screen.getByRole("form", { name: "Add a reply" })).toBe(form);
      expect(form.querySelector<HTMLInputElement>('input[name="editorOperationId"]')).toHaveValue(operation);
      expect(within(form).getByRole("button", { name: "Remove" })).toBeEnabled();
      expect(upload.aborted).toBe(false);
      expect(within(form).getByRole("button", { name: "Post reply" })).toBeDisabled();
      await state.update(topicRenderData({ ...topic, isClosed: false, closureVersion: 2 }, { canReply: true }));
      expect(form.querySelector<HTMLInputElement>('input[name="editorOperationId"]')).toHaveValue(operation);
      expect(within(form).getByRole("button", { name: "Remove" })).toBeEnabled();
      expect(upload.aborted).toBe(false);
      expect(state.mutation).not.toHaveBeenCalled();
    } finally { state.router.dispose(); }
  });

  it("keeps an open composer on fresh permission revocation without permitting publish", async () => {
    stubUploads();
    const state = mountedTopic(topicRenderData(topic, { canReply: true }));
    try {
      const form = await screen.findByRole("form", { name: "Add a reply" });
      const advanced = within(form).queryByRole("button", { name: "Advanced" });
      if (advanced) fireEvent.click(advanced);
      const textarea = form.querySelector("textarea")!;
      fireEvent.change(textarea, { target: { value: "Unsent content" } });
      await state.update(topicRenderData(topic, { canReply: false }));
      expect(screen.getByRole("form", { name: "Add a reply" })).toBe(form);
      expect(textarea).toHaveValue("Unsent content");
      expect(within(form).getByRole("button", { name: "Post reply" })).toBeDisabled();
      expect(within(form).getByRole("button", { name: "Cancel" })).toBeEnabled();
      expect(within(form).getByText("You cannot post replies here now. Your text remains in the editor.")).toBeVisible();
      fireEvent.submit(form);
      expect(state.mutation).not.toHaveBeenCalled();
    } finally { state.router.dispose(); }
  });

  it("revalidates once after a stale reply 403 restriction while retaining the mounted editor", async () => {
    stubUploads();
    let current = topicRenderData(topic, { canReply: true, canUploadAttachments: true });
    const action = vi.fn(async () => {
      current = topicRenderData(topic, { canReply: false, canUploadAttachments: true });
      return data({ error: "forbidden" }, { status: 403 });
    });
    let releaseRefresh!: () => void;
    const refreshPending = new Promise<void>(resolve => { releaseRefresh = resolve; });
    const loader = vi.fn(async () => {
      if (loader.mock.calls.length > 1) await refreshPending;
      return current;
    });
    const router = createMemoryRouter([{
      id: "page", path: "*", Component: TopicRoute, loader, action,
    }], { initialEntries: ["/en/topics/typed-api"] });
    try {
      render(<I18nextProvider i18n={runtime("en", "ltr")}>
        <HeaderAuthProvider initialUser={editorActor}><RouterProvider router={router}/></HeaderAuthProvider>
      </I18nextProvider>);
      const form = await screen.findByRole("form", { name: "Add a reply" });
      const advanced = within(form).queryByRole("button", { name: "Advanced" });
      if (advanced) fireEvent.click(advanced);
      const textarea = form.querySelector("textarea")!;
      fireEvent.change(textarea, { target: { value: "Reply retained after deny" } });
      const operationId = form.querySelector<HTMLInputElement>('input[name="editorOperationId"]')?.value;
      await waitFor(() => expect(within(form).getByRole("button", { name: "Post reply" })).toBeEnabled());
      await waitFor(() => expect(within(form).getByLabelText("Attach")).toBeEnabled());
      fireEvent.click(within(form).getByRole("button", { name: "Post reply" }));
      await waitFor(() => expect(action).toHaveBeenCalledTimes(1));
      await waitFor(() => expect(loader.mock.calls.length).toBeGreaterThan(1));
      // The server's fresh permission snapshot is deliberately still pending.
      expect(screen.getByRole("form", { name: "Add a reply" })).toBe(form);
      expect(textarea).toHaveValue("Reply retained after deny");
      expect(form.querySelector<HTMLInputElement>('input[name="editorOperationId"]')).toHaveValue(operationId);
      expect(within(form).getByRole("button", { name: "Post reply" })).toBeDisabled();
      expect(within(form).getByRole("button", { name: "Cancel" })).toBeEnabled();
      expect(within(form).getByLabelText("Attach")).toBeDisabled();
      fireEvent.submit(form);
      expect(action).toHaveBeenCalledTimes(1);

      releaseRefresh();
      await waitFor(() => expect(screen.getByText("You cannot post replies here now. Your text remains in the editor.")).toBeVisible());
      expect(screen.getByRole("form", { name: "Add a reply" })).toBe(form);
      expect(textarea).toHaveValue("Reply retained after deny");
      expect(form.querySelector<HTMLInputElement>('input[name="editorOperationId"]')).toHaveValue(operationId);
      expect(within(form).getByRole("button", { name: "Post reply" })).toBeDisabled();
      expect(within(form).getByRole("button", { name: "Cancel" })).toBeEnabled();
      expect(action).toHaveBeenCalledTimes(1);
    } finally { releaseRefresh(); router.dispose(); }
  });

  it("uses a single 409 topicClosed response to revalidate without retry or editor loss", async () => {
    stubUploads();
    let current = topicRenderData(topic, { canReply: true });
    const action = vi.fn(async () => {
      current = topicRenderData({ ...topic, isClosed: true, closureVersion: 1 }, { canReply: true });
      return data({ error: "topicClosed" }, { status: 409 });
    });
    const loader = vi.fn(() => current);
    const router = createMemoryRouter([{
      id: "page", path: "*", Component: TopicRoute, loader, action,
    }], { initialEntries: ["/en/topics/typed-api"] });
    try {
      render(<I18nextProvider i18n={runtime("en", "ltr")}>
        <HeaderAuthProvider initialUser={editorActor}><RouterProvider router={router}/></HeaderAuthProvider>
      </I18nextProvider>);
      const form = await screen.findByRole("form", { name: "Add a reply" });
      const advanced = within(form).queryByRole("button", { name: "Advanced" });
      if (advanced) fireEvent.click(advanced);
      const textarea = form.querySelector("textarea")!;
      fireEvent.change(textarea, { target: { value: "Race-sensitive reply" } });
      await waitFor(() => expect(within(form).getByRole("button", { name: "Post reply" })).toBeEnabled());
      fireEvent.click(within(form).getByRole("button", { name: "Post reply" }));
      await waitFor(() => expect(action).toHaveBeenCalledTimes(1));
      await waitFor(() => expect(loader.mock.calls.length).toBeGreaterThan(1));
      expect(await screen.findByText("New replies are disabled until this topic is reopened.")).toBeVisible();
      expect(within(form).getByRole("button", { name: "Post reply" })).toBeDisabled();
      expect(textarea).toHaveValue("Race-sensitive reply");
      expect(screen.getByRole("form", { name: "Add a reply" })).toBe(form);
      expect(action).toHaveBeenCalledTimes(1);
    } finally { router.dispose(); }
  });
});

describe.each([
  { locale: "en", direction: "ltr" as const },
  { locale: "he", direction: "rtl" as const },
])("SA04-C1 canonical topic route and presentation ($locale)", ({ locale, direction }) => {
  it("masks deleted identity before route serialization and display, retaining active post links/content", async () => {
    const mixed: ForumTopicPage = {
      ...topic,
      authorName: "SECRET_C1_TOPIC_AUTHOR", authorIdentityKind: "deleted",
      posts: [
        {
          ...topic.posts[0]!, authorId: "deleted-post",
          authorName: "SECRET_C1_POST_AUTHOR", authorImage: "https://images.example.test/SECRET_C1_POST_AVATAR.png",
          authorIdentityKind: "deleted",
        },
        {
          ...topic.posts[0]!, id: "active-post", authorId: "active-post-author",
          authorName: "Active member", authorImage: "https://images.example.test/active.png",
          body: { id: "active-post-body", originalContent: "Visible active answer", sourceLocale: "en" },
        },
      ],
    };
    const ctx = context(locale, direction);
    ctx.set(forumReaderContext, { ...reader, readTopicPage: async () => mixed });
    const loaded = await topicLoader({ params: { locale, topicId: mixed.id }, context: ctx });
    expect(loaded.topic).toMatchObject({
      authorId: mixed.authorId, authorName: "Deleted user", authorIdentityKind: "deleted",
      posts: [
        { authorId: "deleted-post", authorName: "Deleted user", authorImage: null, authorIdentityKind: "deleted" },
        { authorId: "active-post-author", authorName: "Active member", authorImage: "https://images.example.test/active.png" },
      ],
    });
    const serialized = JSON.stringify(loaded);
    for (const secret of ["SECRET_C1_TOPIC_AUTHOR", "SECRET_C1_POST_AUTHOR", "SECRET_C1_POST_AVATAR"]) {
      expect(serialized).not.toContain(secret);
    }
    const mounted = renderRoute(TopicRoute, loaded, forumTopicPath(locale, mixed.id), locale, direction);
    await waitFor(() => expect(mounted.container.querySelectorAll(".topic-message-profile-link")).toHaveLength(2));
    const links = Array.from(mounted.container.querySelectorAll<HTMLAnchorElement>(".topic-message-profile-link"));
    expect(links[0]).toHaveAttribute("href", `/${locale}/users/deleted-post`);
    expect(links[0]).toHaveTextContent("Deleted user");
    expect(links[0]!.querySelector("img")).toBeNull();
    expect(links[1]).toHaveAttribute("href", `/${locale}/users/active-post-author`);
    expect(links[1]).toHaveTextContent("Active member");
    expect(links[1]!.querySelector("img")).toHaveAttribute("src", "https://images.example.test/active.png");
    expect(mounted.container).toHaveTextContent("Visible active answer");
    for (const secret of ["SECRET_C1_TOPIC_AUTHOR", "SECRET_C1_POST_AUTHOR", "SECRET_C1_POST_AVATAR"]) {
      expect(mounted.container.textContent).not.toContain(secret);
      expect(mounted.container.innerHTML).not.toContain(secret);
    }
    mounted.unmount();

    // A malformed presentation fixture must still not render raw deleted identity.
    const defensive = renderRoute(TopicRoute, topicRenderData(mixed), forumTopicPath(locale, mixed.id), locale, direction);
    await waitFor(() => expect(defensive.container.querySelectorAll(".topic-message-profile-link")).toHaveLength(2));
    expect(defensive.container).not.toHaveTextContent("SECRET_C1_POST_AUTHOR");
    expect(defensive.container.innerHTML).not.toContain("SECRET_C1_POST_AVATAR");
    defensive.unmount();
  });
});

describe.each([
  { locale: "en", direction: "ltr" as const },
  { locale: "he", direction: "rtl" as const },
])("SA04-C2 canonical category and section lists ($locale)", ({ locale, direction }) => {
  const mixedCategory: ForumCategoryPage = {
    ...category,
    sections: [{
      ...category.sections[0]!,
      topicCount: 3, postCount: 4,
      pinnedTopics: [
        { id: "c2/pinned-deleted", title: "Pinned deleted", authorName: "SECRET_C2_PINNED_NAME",
          authorIdentityKind: "deleted", activityAt: new Date("2026-10-05T12:00:00Z") },
        { id: "c2/pinned-active", title: "Pinned active", authorName: "Active pinned",
          activityAt: new Date("2026-10-04T12:00:00Z") },
      ],
      latestTopics: [
        { id: "c2/latest-deleted", title: "Latest deleted", authorName: "SECRET_C2_LATEST_NAME",
          authorIdentityKind: "deleted", activityAt: new Date("2026-10-06T12:00:00Z") },
        { id: "c2/latest-active", title: "Latest active", authorName: "Active latest",
          activityAt: new Date("2026-10-05T12:00:00Z") },
      ],
    }],
  };
  const mixedSection: ForumSectionPage = {
    ...section,
    topics: [
      { ...section.topics[0]!, id: "c2/section-deleted", authorName: "SECRET_C2_SECTION_NAME",
        authorIdentityKind: "deleted", isPinned: true },
      { ...section.topics[0]!, id: "c2/section-active", authorName: "Active section",
        isPinned: false, title: { id: "c2-active-title", originalContent: "Active section topic", sourceLocale: "en" } },
    ],
  };

  it("removes deleted raw identity before public route serialization, keeps selected IDs, timestamps and counts", async () => {
    const ctx = context(locale, direction);
    ctx.set(forumReaderContext, {
      ...reader,
      readCategory: async () => mixedCategory,
      readSection: async () => mixedSection,
    });
    const categoryData = await categoryLoader({
      params: { locale, categoryId: mixedCategory.id }, context: ctx,
    });
    if (categoryData.kind !== "category") throw new Error("expected category");
    expect(categoryData.category.sections[0]).toMatchObject({
      topicCount: 3, postCount: 4,
      pinnedTopics: [
        { id: "c2/pinned-deleted", title: "Pinned deleted", authorName: "Deleted user", authorIdentityKind: "deleted" },
        { id: "c2/pinned-active", title: "Pinned active", authorName: "Active pinned" },
      ],
      latestTopics: [
        { id: "c2/latest-deleted", title: "Latest deleted", authorName: "Deleted user", authorIdentityKind: "deleted" },
        { id: "c2/latest-active", title: "Latest active", authorName: "Active latest" },
      ],
    });
    expect(categoryData.category.sections[0]!.pinnedTopics.map((topic) => topic.activityAt))
      .toEqual(mixedCategory.sections[0]!.pinnedTopics.map((topic) => topic.activityAt.toISOString()));
    expect(categoryData.category.sections[0]!.latestTopics.map((topic) => topic.activityAt))
      .toEqual(mixedCategory.sections[0]!.latestTopics.map((topic) => topic.activityAt.toISOString()));
    expect(categoryData.category.sections[0]!.pinnedTopics[1]).not.toHaveProperty("authorIdentityKind");

    const sectionData = await sectionLoader({ params: { locale, sectionId: mixedSection.id }, context: ctx });
    expect(sectionData.section.topics).toMatchObject([
      { id: "c2/section-deleted", authorName: "Deleted user", authorIdentityKind: "deleted", isPinned: true },
      { id: "c2/section-active", authorName: "Active section", isPinned: false },
    ]);
    expect(sectionData.section.topics[1]).not.toHaveProperty("authorIdentityKind");
    expect(sectionData.section.topics.map(({ id, title, postCount, createdAt, isPinned, tags }) => ({
      id, title, postCount, createdAt, isPinned, tags,
    }))).toEqual(mixedSection.topics.map(({ id, title, postCount, createdAt, isPinned, tags }) => ({
      id, title, postCount, createdAt, isPinned, tags,
    })));
    expect(sectionData.topicReadStates).toBeNull();
    for (const marker of ["SECRET_C2_PINNED_NAME", "SECRET_C2_LATEST_NAME", "SECRET_C2_SECTION_NAME"]) {
      expect(JSON.stringify(categoryData)).not.toContain(marker);
      expect(JSON.stringify(sectionData)).not.toContain(marker);
    }

    const mountedCategory = renderRoute(CategoryRoute, categoryData, forumCategoryPath(locale, mixedCategory.id), locale, direction);
    expect(await screen.findByRole("link", { name: "Pinned deleted" }))
      .toHaveAttribute("href", forumTopicPath(locale, "c2/pinned-deleted"));
    expect(screen.getByRole("link", { name: "Latest deleted" }))
      .toHaveAttribute("href", forumTopicPath(locale, "c2/latest-deleted"));
    expect(mountedCategory.container).toHaveTextContent("Deleted user");
    expect(mountedCategory.container).toHaveTextContent("Active latest");
    expect(mountedCategory.container).toHaveTextContent("3");
    expect(mountedCategory.container).toHaveTextContent("4");
    expect(mountedCategory.container.innerHTML).not.toContain("SECRET_C2_");
    mountedCategory.unmount();

    const mountedSection = renderRoute(SectionRoute, sectionData, forumSectionPath(locale, mixedSection.id), locale, direction);
    expect(await screen.findByRole("link", { name: /Active section topic/ }))
      .toHaveAttribute("href", forumTopicPath(locale, "c2/section-active"));
    expect(mountedSection.container).toHaveTextContent("Deleted user");
    expect(mountedSection.container).toHaveTextContent("Active section");
    expect(mountedSection.container.innerHTML).not.toContain("SECRET_C2_");
    mountedSection.unmount();

    // UI receives an intentionally raw fixture: the deleted marker must still control presentation.
    const rawCategory = renderRoute(CategoryRoute, {
      ...categoryData, category: {
        ...categoryData.category, sections: mixedCategory.sections.map((value) => ({
          ...value, pinnedTopics: value.pinnedTopics.map((topic) => ({ ...topic, activityAt: topic.activityAt.toISOString() })),
          latestTopics: value.latestTopics.map((topic) => ({ ...topic, activityAt: topic.activityAt.toISOString() })),
        })),
      },
    }, forumCategoryPath(locale, mixedCategory.id), locale, direction);
    expect(await screen.findByRole("link", { name: "Latest deleted" })).toBeVisible();
    expect(rawCategory.container.innerHTML).not.toContain("SECRET_C2_");
    rawCategory.unmount();

    const rawSection = renderRoute(SectionRoute, { ...sectionData, section: mixedSection },
      forumSectionPath(locale, mixedSection.id), locale, direction);
    expect(await screen.findByRole("link", { name: /Active section topic/ })).toBeVisible();
    expect(rawSection.container.innerHTML).not.toContain("SECRET_C2_");
    rawSection.unmount();
  });
});

describe.each([
  { locale: "en", direction: "ltr" as const },
  { locale: "he", direction: "rtl" as const },
])("SA04-C3a Popular and Unanswered public author boundaries ($locale)", ({ locale, direction }) => {
  const mixedPopular: ForumPopularPage = {
    "24h": [
      { id: "c3a/popular-24h-deleted", title: "C3a 24h deleted",
        authorName: "SECRET_C3A_POPULAR_24H", authorIdentityKind: "deleted",
        activityCount: 4, latestActivityAt: new Date("2026-11-12T11:00:00Z") },
      { id: "c3a/popular-24h-active", title: "C3a 24h active",
        authorName: "Active C3a member", activityCount: 2,
        latestActivityAt: new Date("2026-11-12T10:00:00Z") },
    ],
    "7d": [
      { id: "c3a/popular-7d-deleted", title: "C3a 7d deleted",
        authorName: "SECRET_C3A_POPULAR_7D", authorIdentityKind: "deleted",
        activityCount: 6, latestActivityAt: new Date("2026-11-10T11:00:00Z") },
    ],
    "30d": [
      { id: "c3a/popular-30d-deleted", title: "C3a 30d deleted",
        authorName: "SECRET_C3A_POPULAR_30D", authorIdentityKind: "deleted",
        activityCount: 12, latestActivityAt: new Date("2026-10-30T11:00:00Z") },
    ],
  };
  const mixedUnanswered: ForumUnansweredTopicSummary[] = [
    {
      id: "c3a/unanswered-deleted", title: "C3a unanswered deleted", sourceLocale: "he",
      authorName: "SECRET_C3A_UNANSWERED", authorIdentityKind: "deleted",
      createdAt: new Date("2026-11-12T09:00:00Z"),
      section: { id: "c3a/section", name: "C3a section" },
      category: { id: "c3a/category", name: "C3a category" },
    },
    {
      id: "c3a/unanswered-active", title: "C3a unanswered active", sourceLocale: "en",
      authorName: "Active unanswered member", createdAt: new Date("2026-11-11T09:00:00Z"),
      section: null, category: { id: "c3a/category", name: "C3a category" },
    },
  ];

  it("masks inactive authors in both public loaders and DOM while preserving activity and original title metadata", async () => {
    const ctx = context(locale, direction);
    ctx.set(forumReaderContext, {
      ...reader,
      readPopular: async () => mixedPopular,
      readUnanswered: async () => mixedUnanswered,
    });

    const popularData = await popularLoader({ params: { locale }, context: ctx });
    expect(popularData.periods).toMatchObject({
      "24h": [
        { id: "c3a/popular-24h-deleted", title: "C3a 24h deleted", authorName: "Deleted user",
          authorIdentityKind: "deleted", activityCount: 4 },
        { id: "c3a/popular-24h-active", authorName: "Active C3a member", activityCount: 2 },
      ],
      "7d": [{ id: "c3a/popular-7d-deleted", authorName: "Deleted user",
        authorIdentityKind: "deleted", activityCount: 6 }],
      "30d": [{ id: "c3a/popular-30d-deleted", authorName: "Deleted user",
        authorIdentityKind: "deleted", activityCount: 12 }],
    });
    expect(popularData.periods["24h"][1]).not.toHaveProperty("authorIdentityKind");
    for (const period of ["24h", "7d", "30d"] as const) {
      expect(popularData.periods[period].map(({ id, title, activityCount }) =>
        ({ id, title, activityCount }))).toEqual(mixedPopular[period].map(({ id, title, activityCount }) =>
        ({ id, title, activityCount })));
      expect(popularData.periods[period][0]).not.toHaveProperty("latestActivityAt");
    }
    expect(JSON.stringify(popularData)).not.toContain("SECRET_C3A_");

    const unansweredData = await unansweredLoader({ params: { locale }, context: ctx });
    expect(unansweredData.topics).toMatchObject([
      { id: "c3a/unanswered-deleted", authorName: "Deleted user",
        authorIdentityKind: "deleted", sourceLocale: "he", titleDirection: "rtl",
        section: { id: "c3a/section" }, category: { id: "c3a/category" } },
      { id: "c3a/unanswered-active", authorName: "Active unanswered member",
        sourceLocale: "en", titleDirection: "ltr", section: null },
    ]);
    expect(unansweredData.topics[1]).not.toHaveProperty("authorIdentityKind");
    expect(unansweredData.topics.map(({ id, title, sourceLocale, section, category }) =>
      ({ id, title, sourceLocale, section, category })))
      .toEqual(mixedUnanswered.map(({ id, title, sourceLocale, section, category }) =>
        ({ id, title, sourceLocale, section, category })));
    expect(JSON.stringify(unansweredData)).not.toContain("SECRET_C3A_");

    const popularView = renderRoute(PopularRoute, popularData, forumPopularPath(locale), locale, direction);
    expect(await screen.findByRole("link", { name: /C3a 24h deleted/ }))
      .toHaveAttribute("href", forumTopicPath(locale, "c3a/popular-24h-deleted"));
    expect(popularView.container).toHaveTextContent("Deleted user");
    expect(popularView.container).toHaveTextContent("Active C3a member");
    expect(popularView.container).toHaveTextContent("4");
    expect(popularView.container).toHaveTextContent("6");
    expect(popularView.container).toHaveTextContent("12");
    expect(popularView.container.innerHTML).not.toContain("SECRET_C3A_");
    popularView.unmount();

    const unansweredView = renderRoute(UnansweredRoute, unansweredData, forumUnansweredPath(locale), locale, direction);
    expect(await screen.findByRole("link", { name: /C3a unanswered deleted/ }))
      .toHaveAttribute("href", forumTopicPath(locale, "c3a/unanswered-deleted"));
    const originalTitle = await screen.findByText("C3a unanswered deleted");
    expect(originalTitle).toHaveAttribute("lang", "he");
    expect(originalTitle).toHaveAttribute("dir", "rtl");
    expect(unansweredView.container).toHaveTextContent("Deleted user");
    expect(unansweredView.container).toHaveTextContent("Active unanswered member");
    expect(unansweredView.container).toHaveTextContent("C3a section");
    expect(unansweredView.container.innerHTML).not.toContain("SECRET_C3A_");
    unansweredView.unmount();

    // Presentation must also refuse raw original identities supplied with a deleted marker.
    const rawPopular = renderRoute(PopularRoute, {
      ...popularData,
      periods: {
        "24h": popularData.periods["24h"].map((entry) => entry.authorIdentityKind === "deleted"
          ? { ...entry, authorName: "SECRET_C3A_POPULAR_24H" } : entry),
        "7d": popularData.periods["7d"].map((entry) => entry.authorIdentityKind === "deleted"
          ? { ...entry, authorName: "SECRET_C3A_POPULAR_7D" } : entry),
        "30d": popularData.periods["30d"].map((entry) => entry.authorIdentityKind === "deleted"
          ? { ...entry, authorName: "SECRET_C3A_POPULAR_30D" } : entry),
      },
    }, forumPopularPath(locale), locale, direction);
    expect(await screen.findByRole("link", { name: /C3a 30d deleted/ })).toBeVisible();
    expect(rawPopular.container.innerHTML).not.toContain("SECRET_C3A_");
    rawPopular.unmount();

    const rawUnanswered = renderRoute(UnansweredRoute, {
      ...unansweredData,
      topics: unansweredData.topics.map((entry, i) => i === 0
        ? { ...entry, authorName: "SECRET_C3A_UNANSWERED" } : entry),
    }, forumUnansweredPath(locale), locale, direction);
    expect(await screen.findByRole("link", { name: /C3a unanswered deleted/ })).toBeVisible();
    expect(rawUnanswered.container.innerHTML).not.toContain("SECRET_C3A_");
    rawUnanswered.unmount();
  });
});

describe.each([
  { locale: "en", direction: "ltr" as const },
  { locale: "he", direction: "rtl" as const },
])("SA04-C3b Tag and Search author privacy ($locale)", ({ locale, direction }) => {
  const mixedTag: ForumTagPage = {
    tag: { key: "c3b-shared", name: "C3b shared" },
    topics: [
      { id: "c3b/tag-deleted", title: "C3b Tagged deleted title",
        authorName: "SECRET_C3B_TAG_DELETED", authorIdentityKind: "deleted",
        postCount: 2, createdAt: new Date("2026-11-11T12:00:00Z"),
        section: { id: "c3b/section", name: "C3b section" },
        category: { id: "c3b/category", name: "C3b category" },
        tags: [{ key: "c3b-shared", name: "C3b shared" }] },
      { id: "c3b/tag-active", title: "C3b Tagged active title",
        authorName: "Active C3b member", postCount: 1,
        createdAt: new Date("2026-11-10T12:00:00Z"),
        section: null, category: { id: "c3b/category", name: "C3b category" },
        tags: [{ key: "c3b-shared", name: "C3b shared" }] },
    ],
  };
  const mixedSearch: ForumSearchResult[] = [
    { id: "c3b/search-deleted", title: "C3b QuartzNeedle result", sourceLocale: "he",
      authorName: "SECRET_C3B_SEARCH_DELETED", authorIdentityKind: "deleted",
      postCount: 3, activityAt: new Date("2026-11-12T11:00:00Z"),
      section: { id: "c3b/section", name: "C3b section" },
      category: { id: "c3b/category", name: "C3b category" },
      tags: [{ key: "c3b-shared", name: "C3b shared" }] },
    { id: "c3b/search-active", title: "C3b active result", sourceLocale: "en",
      authorName: "Active search author", postCount: 1,
      activityAt: new Date("2026-11-10T11:00:00Z"),
      section: null, category: { id: "c3b/category", name: "C3b category" },
      tags: [] },
  ];

  it("masks raw deleted identity and lifecycle in public loaders and DOM while retaining links, counts and metadata", async () => {
    const ctx = context(locale, direction);
    const unexpectedActor = "SECRET_C3B_PRIVATE_DEACTIVATOR";
    ctx.set(forumReaderContext, {
      ...reader,
      readTag: async () => ({
        ...mixedTag,
        topics: mixedTag.topics.map((topic) => ({
          ...topic, authorDeactivatedByUserId: unexpectedActor,
        })),
      }),
      search: async () => mixedSearch.map((topic) => ({
        ...topic, authorDeactivatedByUserId: unexpectedActor,
      })),
    });

    const tagData = await tagLoader({ params: { locale, tagKey: "c3b-shared" }, context: ctx });
    expect(tagData.locale).toBe(locale);
    expect(tagData.page.tag).toEqual(mixedTag.tag);
    expect(tagData.page.topics).toMatchObject([
      { id: "c3b/tag-deleted", title: "C3b Tagged deleted title",
        authorName: "Deleted user", authorIdentityKind: "deleted", postCount: 2,
        section: { id: "c3b/section" }, category: { id: "c3b/category" } },
      { id: "c3b/tag-active", authorName: "Active C3b member", postCount: 1, section: null },
    ]);
    expect(tagData.page.topics[0]!.createdAt).toEqual(mixedTag.topics[0]!.createdAt);
    expect(tagData.page.topics.map((row) => [row.id, row.title, row.postCount, row.createdAt,
      row.section, row.category, row.tags]))
      .toEqual(mixedTag.topics.map((row) => [row.id, row.title, row.postCount, row.createdAt,
        row.section, row.category, row.tags]));
    expect(tagData.page.topics[1]).not.toHaveProperty("authorIdentityKind");
    expect(JSON.stringify(tagData)).not.toContain("SECRET_C3B_");

    const searchData = await searchLoader({
      request: new Request(`https://forum.example/${locale}/search?q=QuartzNeedle`),
      params: { locale }, context: ctx,
    });
    expect(searchData.query).toBe("QuartzNeedle");
    expect(searchData.queryTooLong).toBe(false);
    expect(searchData.results).toMatchObject([
      { id: "c3b/search-deleted", title: "C3b QuartzNeedle result", authorName: "Deleted user",
        authorIdentityKind: "deleted", sourceLocale: "he", titleDirection: "rtl",
        postCount: 3, section: { id: "c3b/section" }, category: { id: "c3b/category" } },
      { id: "c3b/search-active", authorName: "Active search author",
        sourceLocale: "en", titleDirection: "ltr", postCount: 1, section: null },
    ]);
    expect(searchData.results.map((row) => [row.id, row.title, row.sourceLocale, row.postCount,
      row.activityAt, row.section, row.category, row.tags]))
      .toEqual(mixedSearch.map((row) => [row.id, row.title, row.sourceLocale, row.postCount,
        row.activityAt, row.section, row.category, row.tags]));
    expect(searchData.results[1]).not.toHaveProperty("authorIdentityKind");
    expect(JSON.stringify(searchData)).not.toContain("SECRET_C3B_");

    const tagDOM = renderRoute(TagRoute, tagData, forumTagPath(locale, "c3b-shared"), locale, direction);
    expect(await screen.findByRole("link", { name: /C3b Tagged deleted title/ }))
      .toHaveAttribute("href", forumTopicPath(locale, "c3b/tag-deleted"));
    expect(tagDOM.container).toHaveTextContent("Deleted user");
    expect(tagDOM.container).toHaveTextContent("Active C3b member");
    expect(tagDOM.container).toHaveTextContent("C3b section");
    expect(tagDOM.container).toHaveTextContent("C3b shared");
    expect(tagDOM.container).toHaveTextContent("2");
    expect(tagDOM.container.innerHTML).not.toContain("SECRET_C3B_");
    tagDOM.unmount();

    const searchDOM = renderRoute(SearchRoute, searchData, forumSearchPath(locale) + "?q=QuartzNeedle", locale, direction);
    expect(await screen.findByRole("link", { name: /C3b QuartzNeedle result/ }))
      .toHaveAttribute("href", forumTopicPath(locale, "c3b/search-deleted"));
    expect(await screen.findByText("C3b QuartzNeedle result"))
      .toHaveAttribute("lang", "he");
    expect(screen.getByText("C3b QuartzNeedle result")).toHaveAttribute("dir", "rtl");
    expect(searchDOM.container).toHaveTextContent("Deleted user");
    expect(searchDOM.container).toHaveTextContent("Active search author");
    expect(searchDOM.container).toHaveTextContent("3");
    expect(searchDOM.container.innerHTML).not.toContain("SECRET_C3B_");
    searchDOM.unmount();

    // Even a malformed deleted-author display object cannot reinsert an original name in the DOM.
    const rawTag = renderRoute(TagRoute, { ...tagData, page: mixedTag }, forumTagPath(locale, "c3b-shared"), locale, direction);
    expect(await screen.findByRole("link", { name: /C3b Tagged deleted title/ })).toBeVisible();
    expect(rawTag.container.innerHTML).not.toContain("SECRET_C3B_");
    rawTag.unmount();

    const rawSearch = renderRoute(SearchRoute, {
      ...searchData,
      results: searchData.results.map((entry, index) => index === 0
        ? { ...entry, authorName: "SECRET_C3B_SEARCH_DELETED" } : entry),
    }, forumSearchPath(locale) + "?q=QuartzNeedle", locale, direction);
    expect(await screen.findByRole("link", { name: /C3b QuartzNeedle result/ })).toBeVisible();
    expect(rawSearch.container.innerHTML).not.toContain("SECRET_C3B_");
    rawSearch.unmount();
  });
});

describe.each([
  { locale: "en", direction: "ltr" as const },
  { locale: "he", direction: "rtl" as const },
])("SA04-C3c authenticated Unread author privacy ($locale)", ({ locale, direction }) => {
  const mixed: ForumUnreadTopicSummary[] = [
    {
      id: "c3c/unread-deleted", title: "C3c unread deleted", authorName: "SECRET_C3C_UNREAD_NAME",
      authorIdentityKind: "deleted", state: "unread",
      firstUnreadPostId: "c3c-reply", latestPostId: "c3c-reply", unreadCount: 2,
      activityAt: new Date("2026-11-12T12:00:00Z"),
      section: { id: "c3c/section", name: "C3c section" },
      category: { id: "c3c/category", name: "C3c category" },
    },
    {
      id: "c3c/new-deleted", title: "C3c new deleted", authorName: "SECRET_C3C_NEW_NAME",
      authorIdentityKind: "deleted", state: "new",
      firstUnreadPostId: "c3c-start", latestPostId: "c3c-latest", unreadCount: 3,
      activityAt: new Date("2026-11-12T11:00:00Z"),
      section: null, category: { id: "c3c/category", name: "C3c category" },
    },
    {
      id: "c3c/active", title: "C3c active topic", authorName: "Active C3c member",
      state: "new", firstUnreadPostId: "c3c-active-start", latestPostId: "c3c-active-start",
      unreadCount: 1, activityAt: new Date("2026-11-12T10:00:00Z"),
      section: { id: "c3c/section", name: "C3c section" },
      category: { id: "c3c/category", name: "C3c category" },
    },
  ];

  it("keeps session-only access, read state and destinations while suppressing raw inactive identity in route and DOM", async () => {
    const guest = context(locale, direction);
    await expect(unreadLoader({ params: { locale }, context: guest }))
      .rejects.toMatchObject({ status: 401 });

    const ctx = context(locale, direction);
    ctx.set(authSessionContext, { user: { id: "c3c-reader" } } as never);
    const readUnreadForUser = vi.fn(async () => mixed.map((entry) => ({
      ...entry, authorDeactivatedByUserId: "SECRET_C3C_PRIVATE_ACTOR",
      authorRetainAtLeastUntil: "SECRET_C3C_PRIVATE_RETENTION",
    })));
    ctx.set(forumReaderContext, { ...reader, readUnreadForUser });
    const loaded = await unreadLoader({ params: { locale }, context: ctx });
    expect(readUnreadForUser).toHaveBeenCalledWith("c3c-reader", {offset:0,limit:51});
    expect(loaded.locale).toBe(locale);
    expect(loaded.accountId).toBe("c3c-reader");
    expect(loaded.topics).toMatchObject([
      { id: "c3c/unread-deleted", authorName: "Deleted user", authorIdentityKind: "deleted",
        state: "unread", firstUnreadPostId: "c3c-reply", latestPostId: "c3c-reply", unreadCount: 2 },
      { id: "c3c/new-deleted", authorName: "Deleted user", authorIdentityKind: "deleted",
        state: "new", firstUnreadPostId: "c3c-start", latestPostId: "c3c-latest", unreadCount: 3 },
      { id: "c3c/active", authorName: "Active C3c member", state: "new", unreadCount: 1 },
    ]);
    expect(loaded.topics[2]).not.toHaveProperty("authorIdentityKind");
    expect(loaded.topics.map((row) => [
      row.id, row.title, row.state, row.firstUnreadPostId, row.latestPostId,
      row.unreadCount, row.activityAt, row.section, row.category,
    ])).toEqual(mixed.map((row) => [
      row.id, row.title, row.state, row.firstUnreadPostId, row.latestPostId,
      row.unreadCount, row.activityAt, row.section, row.category,
    ]));
    expect(JSON.stringify(loaded)).not.toContain("SECRET_C3C_");

    const headerViewer = { id: "c3c-reader", name: "C3c viewer" };
    const view = renderRoute(UnreadRoute, loaded, `/${locale}/unread`, locale, direction, headerViewer);
    const unreadCard = await screen.findByRole("link", { name: /C3c unread deleted/u });
    const newCard = screen.getByRole("link", { name: /C3c new deleted/u });
    const activeCard = screen.getByRole("link", { name: /C3c active topic/u });
    expect(unreadCard).toHaveAttribute("href", forumTopicPath(locale, "c3c/unread-deleted") + "?post=c3c-reply#post-c3c-reply");
    expect(newCard).toHaveAttribute("href", forumTopicPath(locale, "c3c/new-deleted") + "?post=c3c-start#post-c3c-start");
    expect(activeCard).toHaveAttribute("href", forumTopicPath(locale, "c3c/active") + "?post=c3c-active-start#post-c3c-active-start");
    expect(within(unreadCard).getByText("2")).toBeInTheDocument();
    expect(within(newCard).getByText("3")).toBeInTheDocument();
    expect(within(unreadCard).getByText("C3c section")).toBeInTheDocument();
    expect(within(newCard).queryByText("C3c section")).not.toBeInTheDocument();
    expect(view.container).toHaveTextContent("Deleted user");
    expect(view.container).toHaveTextContent("Active C3c member");
    expect(view.container.innerHTML).not.toContain("SECRET_C3C_");
    view.unmount();

    // A malformed deleted presentation fixture must not reintroduce the original name.
    const rawView = renderRoute(UnreadRoute, { ...loaded, topics: mixed }, `/${locale}/unread`, locale, direction, headerViewer);
    expect(await screen.findByRole("link", { name: /C3c unread deleted/u })).toBeVisible();
    expect(rawView.container.innerHTML).not.toContain("SECRET_C3C_");
    rawView.unmount();

    const otherViewer = renderRoute(UnreadRoute, loaded, `/${locale}/unread`, locale, direction,
      { id: "c3c-other-reader", name: "Another viewer" });
    await waitFor(() => expect(otherViewer.container.querySelector("a, h1")).toBeNull());
    expect(otherViewer.container).not.toHaveTextContent("C3c unread deleted");
    otherViewer.unmount();
  });
});

describe.each([
  { locale: "en", direction: "ltr" as const },
  { locale: "he", direction: "rtl" as const },
])("SA04-C3d1 canonical Help question-summary author privacy ($locale)", ({ locale, direction }) => {
  it("defends loader and rendered shared Help modes against raw deactivated identity without losing question state", async () => {
    const rawQuestions = [
      {
        ...helpPage.questions[0]!,
        id: "c3d1/deleted", title: "C3d1 private-author question",
        authorName: "SECRET_C3D1_DELETED_NAME", authorIdentityKind: "deleted" as const,
        isSolved: true, hasBestAnswer: true, replyCount: 4,
        solutionModerationStatus: "needs-review" as const,
        needsDetails: true, duplicateDisputed: true,
        attention: { signals: { "needs-review": 1 }, totalSignals: 1, appeal: false, reviewRequired: true },
        authorImage: "SECRET_C3D1_AVATAR", authorDeactivatedByUserId: "SECRET_C3D1_DEACTIVATOR",
        authorRetainAtLeastUntil: "SECRET_C3D1_RETAIN",
        tags: [{ key: "c3d1", name: "C3d1 tag" }],
      },
      {
        ...helpPage.questions[0]!,
        id: "c3d1/active", title: "C3d1 active-author question",
        authorName: "Active C3d1 author",
        isSolved: false, hasBestAnswer: false, replyCount: 1,
      },
    ];
    const page = { ...helpPage, questions: rawQuestions };
    const ctx = context(locale, direction);
    const readHelpSolutionsAll = vi.fn(async () => page);
    const readHelpSolutionsSolved = vi.fn(async () => ({
      ...page, questions: [rawQuestions[0]!],
    }));
    ctx.set(forumReaderContext, {
      ...reader, readHelpSolutionsAll, readHelpSolutionsSolved,
    } as ForumReader);

    for (const mode of ["all", "solutions"] as const) {
      const href = forumCategoryPath(locale, HELP_SOLUTIONS_CATEGORY_ID) +
        (mode === "solutions" ? "?mode=solutions" : "");
      const data = await categoryLoader({
        request: new Request("https://forum.example" + href),
        params: { locale, categoryId: HELP_SOLUTIONS_CATEGORY_ID }, context: ctx,
      });
      expect(data.kind).toBe("help-solutions");
      if (data.kind !== "help-solutions") throw new Error("Expected Help category");
      expect(data.mode).toBe(mode);
      expect(data.page.questions[0]).toMatchObject({
        id: "c3d1/deleted", title: "C3d1 private-author question",
        authorName: "Deleted user", authorIdentityKind: "deleted",
        isSolved: true, hasBestAnswer: true, replyCount: 4,
        solutionModerationStatus: null,
        needsDetails: true, duplicateDisputed: false,
        tags: [{ key: "c3d1", name: "C3d1 tag" }],
      });
      expect(data.page.questions[0]).not.toHaveProperty("attention");
      expect(data.page.questions[0]!.createdAt).toBe(rawQuestions[0]!.createdAt.toISOString());
      expect(data.page.questions[0]!.activityAt).toBe(rawQuestions[0]!.activityAt.toISOString());
      if (mode === "all") {
        expect(data.page.questions[1]).toMatchObject({
          id: "c3d1/active", authorName: "Active C3d1 author", replyCount: 1,
        });
        expect(data.page.questions[1]).not.toHaveProperty("authorIdentityKind");
      }
      expect(JSON.stringify(data)).not.toContain("SECRET_C3D1_");
      const view = renderRoute(CategoryRoute, data, href, locale, direction);
      expect(await screen.findByRole("link", { name: /C3d1 private-author question/u }))
        .toHaveAttribute("href", forumTopicPath(locale, "c3d1/deleted"));
      expect(view.container).toHaveTextContent("Deleted user");
      expect(view.container).toHaveTextContent("C3d1 tag");
      expect(view.container.innerHTML).not.toContain("SECRET_C3D1_");
      if (mode === "all") {
        expect(screen.getByRole("link", { name: /C3d1 active-author question/u }))
          .toHaveAttribute("href", forumTopicPath(locale, "c3d1/active"));
        expect(view.container).toHaveTextContent("Active C3d1 author");
      }
      view.unmount();
    }
    expect(readHelpSolutionsAll).toHaveBeenCalledTimes(1);
    expect(readHelpSolutionsSolved).toHaveBeenCalledTimes(1);

    // Even an unmasked authorName in malformed marked route data cannot appear in the UI.
    const rawData = await categoryLoader({
      request: new Request("https://forum.example" + forumCategoryPath(locale, HELP_SOLUTIONS_CATEGORY_ID)),
      params: { locale, categoryId: HELP_SOLUTIONS_CATEGORY_ID }, context: ctx,
    });
    if (rawData.kind !== "help-solutions") throw new Error("Expected Help category");
    const malformed = {
      ...rawData,
      page: {
        ...rawData.page,
        questions: rawData.page.questions.map((question, index) => index === 0
          ? { ...question, authorName: "SECRET_C3D1_RAW_PRESENTATION_NAME" } : question),
      },
    };
    const rawView = renderRoute(
      CategoryRoute, malformed, forumCategoryPath(locale, HELP_SOLUTIONS_CATEGORY_ID), locale, direction,
    );
    expect(await screen.findByRole("link", { name: /C3d1 private-author question/u })).toBeVisible();
    expect(rawView.container.innerHTML).not.toContain("SECRET_C3D1_");
    rawView.unmount();
  });
});

describe.each([
  { locale: "en", direction: "ltr" as const },
  { locale: "he", direction: "rtl" as const },
])("SA04-C3d2 authenticated For-me author projection ($locale)", ({ locale, direction }) => {
  it("uses only the session user and safe existing Help serialization/view for active and deleted candidate authors", async () => {
    const rawQuestions = [
      {
        ...helpPage.questions[0]!,
        id: "c3d2/deleted",
        title: "C3d2 inactive author question",
        authorName: "SECRET_C3D2_RAW_AUTHOR", authorIdentityKind: "deleted" as const,
        authorImage: "SECRET_C3D2_IMAGE", authorDeactivatedAt: "SECRET_C3D2_DEACTIVATION",
        authorDeactivatedByUserId: "SECRET_C3D2_ACTOR",
        authorRetainAtLeastUntil: "SECRET_C3D2_RETENTION",
        replyCount: 2, needsDetails: true,
        tags: [{ key: "c3d2-tag", name: "C3d2 tag" }],
      },
      {
        ...helpPage.questions[0]!,
        id: "c3d2/active",
        title: "C3d2 active author question",
        authorName: "Active C3d2 Author",
        replyCount: 1, needsDetails: false,
      },
    ];
    const readForMe = vi.fn(async () => ({ ...helpPage, questions: rawQuestions }));
    const href = forumCategoryPath(locale, HELP_SOLUTIONS_CATEGORY_ID) +
      "?mode=for-me&userId=spoofed&tags=spoofed&answers=has&quality=needs-details";
    const guest = context(locale, direction);
    guest.set(forumReaderContext, { ...reader, readHelpSolutionsForMe: readForMe } as ForumReader);
    await expect(categoryLoader({
      request: new Request("https://forum.example" + href),
      params: { locale, categoryId: HELP_SOLUTIONS_CATEGORY_ID },
      context: guest,
    })).rejects.toMatchObject({ status: 401 });
    expect(readForMe).not.toHaveBeenCalled();

    const user = context(locale, direction);
    user.set(authSessionContext, {
      user: {
        id: "session-c3d2-author", name: "Session C3d2", email: "session-c3d2@example.test",
        emailVerified: true, createdAt: new Date(), updatedAt: new Date(),
      },
      session: {
        id: "session-c3d2", token: "token-c3d2", userId: "session-c3d2-author",
        expiresAt: new Date(Date.now() + 60_000), createdAt: new Date(), updatedAt: new Date(),
      },
    });
    user.set(forumReaderContext, { ...reader, readHelpSolutionsForMe: readForMe } as ForumReader);
    user.set(authorizationContext, {
      forUser: () => ({ resolve: vi.fn(), has: vi.fn(async () => false) }),
    } as never);

    const data = await categoryLoader({
      request: new Request("https://forum.example" + href),
      params: { locale, categoryId: HELP_SOLUTIONS_CATEGORY_ID },
      context: user,
    });
    expect(readForMe).toHaveBeenCalledTimes(1);
    expect(readForMe).toHaveBeenCalledWith("session-c3d2-author", {
      answers: "has", quality: "needs-details",
    });
    expect(data.kind).toBe("help-solutions");
    if (data.kind !== "help-solutions") throw new Error("Expected Help route");
    expect(data.mode).toBe("for-me");
    expect(data.filters).toEqual({ answers: "has", quality: "needs-details" });
    expect(data.page.questions).toHaveLength(2);
    expect(data.page.questions[0]).toMatchObject({
      id: "c3d2/deleted", title: "C3d2 inactive author question",
      authorName: "Deleted user", authorIdentityKind: "deleted",
      replyCount: 2, needsDetails: true, tags: [{ key: "c3d2-tag", name: "C3d2 tag" }],
    });
    expect(data.page.questions[0]!.createdAt).toBe(rawQuestions[0]!.createdAt.toISOString());
    expect(data.page.questions[0]!.activityAt).toBe(rawQuestions[0]!.activityAt.toISOString());
    expect(data.page.questions[1]).toMatchObject({
      id: "c3d2/active", authorName: "Active C3d2 Author", replyCount: 1,
    });
    expect(data.page.questions[1]).not.toHaveProperty("authorIdentityKind");
    expect(JSON.stringify(data)).not.toContain("SECRET_C3D2_");
    const rendered = renderRoute(CategoryRoute, data, href, locale, direction);
    expect(await screen.findByRole("link", { name: /C3d2 inactive author question/u }))
      .toHaveAttribute("href", forumTopicPath(locale, "c3d2/deleted"));
    expect(screen.getByRole("link", { name: /C3d2 active author question/u }))
      .toHaveAttribute("href", forumTopicPath(locale, "c3d2/active"));
    expect(rendered.container).toHaveTextContent("Deleted user");
    expect(rendered.container).toHaveTextContent("Active C3d2 Author");
    expect(rendered.container).toHaveTextContent("C3d2 tag");
    expect(rendered.container.innerHTML).not.toContain("SECRET_C3D2_");
    rendered.unmount();

    // Reusing C3d1 Help cards also neutralizes an intentionally raw marked display fixture.
    const malformed = {
      ...data,
      page: {
        ...data.page,
        questions: data.page.questions.map((question, index) => index === 0
          ? { ...question, authorName: "SECRET_C3D2_MALFORMED_PRESENTATION" } : question),
      },
    };
    const malformedView = renderRoute(CategoryRoute, malformed, href, locale, direction);
    expect(await screen.findByRole("link", { name: /C3d2 inactive author question/u })).toBeVisible();
    expect(malformedView.container.innerHTML).not.toContain("SECRET_C3D2_");
    malformedView.unmount();
  });
});


describe("personal Block presentation in ordinary TopicView", () => {
  it("keeps post relationships and anchors while withholding blocked body until reveal", async () => {
    const blocked = { ...helpTopic, posts: helpTopic.posts.map(post => post.id === "help-answer"
      ? { ...post, body: { ...post.body, originalContent: "A message hidden by personal Block." },
        attachments: [{ id: "block-attachment", fileName: "hidden.txt", byteSize: 4, detectedType: "text" }] }
      : post) };
    renderRoute(TopicRoute, topicRenderData(blocked, {
      blockedActorId: "viewer-a", blockedAuthorIds: ["lin"], canReply: true,
    }), "/en/topics/help-question", "en", "ltr", { id: "viewer-a", name: "Viewer" });

    expect(await screen.findByText("Message from a blocked author is hidden.")).toBeInTheDocument();
    expect(screen.queryByText("A message hidden by personal Block.")).not.toBeInTheDocument();
    expect(screen.queryByText("hidden.txt")).not.toBeInTheDocument();
    expect(document.querySelector("#post-help-answer [data-message-body]")).toBeNull();
    expect(document.getElementById("post-help-answer")).toBeInTheDocument();
    expect(document.querySelector('#post-help-answer a[href="#post-help-answer"]')).not.toBeNull();
    expect(screen.getByText("The session disappears after redirect.")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Show message" }));
    expect(await screen.findByText("A message hidden by personal Block.")).toBeInTheDocument();
    expect(document.querySelector("#post-help-answer [data-message-body]")).not.toBeNull();
    expect(document.getElementById("post-help-answer")).toBeInTheDocument();
  });

  it("fails closed on A to guest sign-out until a fresh guest loader replaces A's Block graph", async () => {
    const blocked = { ...helpTopic, posts: helpTopic.posts.map(post => post.id === "help-answer"
      ? { ...post, body: { ...post.body, originalContent: "Private Block test body." } }
      : post) };
    const actorSnapshot = topicRenderData(blocked, {
      blockedActorId: "viewer-a", blockedAuthorIds: ["lin"],
    });
    const guestSnapshot = topicRenderData(blocked, {
      blockedActorId: null, blockedAuthorIds: [],
    });
    let releaseGuest!: (value: typeof guestSnapshot) => void;
    const pendingGuestLoader = new Promise<typeof guestSnapshot>(resolve => { releaseGuest = resolve; });
    let reads = 0;
    const router = createMemoryRouter([{
      id: "page", path: "/en/topics/:topicId", Component: TopicRoute,
      loader: () => ++reads === 1 ? actorSnapshot : pendingGuestLoader,
    }], { initialEntries: ["/en/topics/help-question"] });
    const signOut = vi.spyOn(authClientActions, "signOut").mockImplementation(async handlers => {
      handlers.onSuccess();
    });
    render(<I18nextProvider i18n={runtime("en", "ltr")}>
      <HeaderAuthProvider initialUser={{ id: "viewer-a", name: "Viewer" }}>
        <RouterProvider router={router} />
      </HeaderAuthProvider>
    </I18nextProvider>);

    expect(await screen.findByText("Message from a blocked author is hidden.")).toBeInTheDocument();
    expect(screen.queryByText("Private Block test body.")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Sign out" }));
    await waitFor(() => expect(signOut).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(document.querySelector('.auth-controls[data-state="guest"]')).not.toBeNull());
    // Auth has changed immediately, but the old actor-A loader is still on screen.
    expect(document.querySelector("#post-help-answer [data-filtered-post]")).not.toBeNull();
    expect(document.querySelector("#post-help-question-post [data-filtered-post]")).not.toBeNull();
    expect(document.querySelector("#post-help-answer [data-message-body]")).toBeNull();
    expect(screen.queryByText("Private Block test body.")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Show message" })).not.toBeInTheDocument();
    expect(screen.getAllByText("Personal filters are refreshing.").length).toBeGreaterThan(0);
    expect(document.getElementById("post-help-answer")).toBeInTheDocument();

    await act(async () => { releaseGuest(guestSnapshot); await pendingGuestLoader; });
    await waitFor(() => expect(screen.getByText("Private Block test body.")).toBeInTheDocument());
    expect(document.querySelectorAll("[data-filtered-post]")).toHaveLength(0);
    expect(document.querySelector("#post-help-answer [data-message-body]")).not.toBeNull();
    expect(document.querySelector("#post-help-question-post [data-message-body]")).not.toBeNull();
    expect(document.getElementById("post-help-answer")).toBeInTheDocument();
  });

  it("renders hidden tombstones without author/Reveal/source/actions, retaining anchors and reply relations", async () => {
    const hidden = {
      kind: "hidden" as const, id: "answer", topicId: topic.id,
      parentPostId: null, createdAt: new Date("2026-01-02"),
    };
    const visible = {
      ...topic.posts[0]!, id: "visible-reply", parentPostId: "answer",
      authorId: "ada", authorName: "Ada",
      body: { id: "visible-reply-rev", originalContent: "Visible answer remains.", sourceLocale: "en" },
    };
    const page: ForumTopicPage = { ...topic, posts: [hidden, visible] };
    renderRoute(TopicRoute, topicRenderData(page, {
      canReply: true, editablePostIds: [], canManageAnySolution: true,
      blockedActorId: "viewer-a", blockedAuthorIds: ["lin"],
    }), "/en/topics/typed%2Fapi", "en", "ltr", { id: "viewer-a", name: "Viewer" });
    expect(await screen.findByText("This message is unavailable.")).toBeInTheDocument();
    expect(document.querySelector("#post-answer[data-moderation-hidden-post]")).not.toBeNull();
    expect(document.querySelector("#post-answer [data-message-body]")).toBeNull();
    expect(document.querySelector('#post-answer a[href="#post-answer"]')).not.toBeNull();
    expect(document.querySelector('#post-answer a[href="#post-visible-reply"]')).not.toBeNull();
    expect(document.querySelector("#post-answer .topic-message-profile-link")).toBeNull();
    expect(document.querySelector("#post-answer .topic-message-mobile-actions-toggle")).toBeNull();
    expect(document.querySelector("#post-answer .message-quick-actions")).toBeNull();
    expect(document.querySelector("#post-answer button")).toBeNull();
    expect(screen.queryByRole("button", { name: "Show message" })).not.toBeInTheDocument();
    expect(screen.getByText("Visible answer remains.")).toBeInTheDocument();
  });
  it("B7-B2b links hidden tombstones only for the same authorized viewer without exposing hidden CAS", async () => {
    const hidden = {
      kind: "hidden" as const, id: "hidden/post-1", topicId: topic.id,
      parentPostId: null, createdAt: new Date("2026-01-02"),
    };
    const page: ForumTopicPage = { ...topic, posts: [hidden] };
    // The public serializable DTO has no private revision/version, for moderators or guests.
    expect(page.posts[0]).toEqual(hidden);
    expect(JSON.stringify(page.posts[0])).not.toMatch(/revision|visibilityVersion|originalContent|sourceLocale|attachment/i);
    for (const { locale, direction } of [
      { locale: "en", direction: "ltr" as const },
      { locale: "he", direction: "rtl" as const },
    ]) {
      const view=renderRoute(TopicRoute,topicRenderData(page,{
        locale,canManageVisibility:true,watchActorId:"moderator1",
      }),forumTopicPath(locale,topic.id),locale,direction,{id:"moderator1",name:"Moderator"});
      try {
        await screen.findByText("This message is unavailable.");
        const tombstone=view.container.querySelector("[data-moderation-hidden-post]");
        expect(tombstone).not.toBeNull();
        const link=tombstone?.querySelector<HTMLAnchorElement>(".topic-message-private-inspection a");
        expect(link?.textContent).toBe("Inspect");
        expect(link?.getAttribute("aria-label")).toBe("Inspect: Message #1");
        const href=link?.getAttribute("href");
        expect(href).toBe(`/${locale}/admin/forum/topics/typed%2Fapi/inspect?postId=hidden%2Fpost-1`);
        const destination=new URL(href!,"https://forum.test");
        expect([...destination.searchParams.keys()]).toEqual(["postId"]);
        expect(destination.searchParams.get("postId")).toBe(hidden.id);
        expect(destination.pathname).not.toContain("revision");
        expect(tombstone?.querySelector("[data-message-body]")).toBeNull();
        expect(tombstone?.querySelector(".message-admin-tools, .visibility-hide-form, .visibility-restore-form")).toBeNull();
        expect(tombstone?.querySelector("button")).toBeNull();
        expect(JSON.stringify(page.posts[0])).not.toContain("visibilityVersion");
      } finally {view.unmount();}
    }

    for(const { permission, snapshotActorId, headerUser } of [
      { permission:false, snapshotActorId:"moderator1", headerUser:{id:"moderator1",name:"Moderator"} },
      { permission:true, snapshotActorId:"moderator1", headerUser:{id:"another-user",name:"Other"} },
      { permission:true, snapshotActorId:"moderator1", headerUser:null },
      { permission:true, snapshotActorId:null, headerUser:{id:"moderator1",name:"Moderator"} },
    ]) {
      const view=renderRoute(TopicRoute,topicRenderData(page,{
        canManageVisibility:permission,watchActorId:snapshotActorId,
      }),forumTopicPath("en",topic.id),"en","ltr",headerUser);
      try {
        await screen.findByText("This message is unavailable.");
        const tombstone=view.container.querySelector("[data-moderation-hidden-post]");
        expect(tombstone?.querySelector(".topic-message-private-inspection")).toBeNull();
        expect(tombstone?.querySelector("button")).toBeNull();
        expect(tombstone?.querySelector("[data-message-body]")).toBeNull();
      } finally {view.unmount();}
    }
  });

  it("B7-SC1-01 invalidates a hidden-post inspector link across A→B→A until a fresh public loader GET", async () => {
    const hidden = {
      kind: "hidden" as const, id: "hidden/post-1", topicId: topic.id,
      parentPostId: null, createdAt: new Date("2026-01-02"),
    };
    const page: ForumTopicPage = { ...topic, posts: [hidden] };
    const privateFlags = { canManageVisibility: true, watchActorId: "moderator1" };
    let snapshot = topicRenderData(page, privateFlags);
    const loader = vi.fn(() => snapshot);
    const router = createMemoryRouter([
      { id: "page", path: "*", Component: TopicRoute, loader },
    ], { initialEntries: [forumTopicPath("en", topic.id)] });
    const i18n = runtime("en", "ltr");
    const moderator: HeaderAuthUser = { id: "moderator1", name: "Moderator" };
    const other: HeaderAuthUser = { id: "other-user", name: "Other" };
    const tree = (viewer: HeaderAuthUser | null) =>
      <I18nextProvider i18n={i18n}>
        <HeaderAuthProvider initialUser={viewer}>
          <RouterProvider router={router} />
        </HeaderAuthProvider>
      </I18nextProvider>;
    const view = render(tree(moderator));
    const inspectorLink = () =>
      view.container.querySelector<HTMLAnchorElement>(".topic-message-private-inspection a");
    try {
      await screen.findByText("This message is unavailable.");
      await waitFor(() => expect(inspectorLink()).not.toBeNull());
      for (const newViewer of [other, null]) {
        const before = loader.mock.calls.length;
        await act(async () => { view.rerender(tree(newViewer)); });
        expect(inspectorLink()).toBeNull();
        await act(async () => { view.rerender(tree(moderator)); });
        // The header switched back, but the same loader still carries stale authority.
        expect(inspectorLink()).toBeNull();
        expect(loader).toHaveBeenCalledTimes(before);

        // Only a new GET/snapshot may re-enable the link for the current actor.
        snapshot = topicRenderData(page, privateFlags);
        await act(async () => { router.revalidate(); });
        await waitFor(() => expect(loader.mock.calls.length).toBeGreaterThan(before));
        await waitFor(() => expect(inspectorLink()).not.toBeNull());
        expect(inspectorLink()?.getAttribute("href"))
          .toBe("/en/admin/forum/topics/typed%2Fapi/inspect?postId=hidden%2Fpost-1");
        expect(view.container.querySelector("[data-moderation-hidden-post] [data-message-body]")).toBeNull();
      }
    } finally {
      router.dispose();
      view.unmount();
    }
  });

  it("renders a hidden middle parent with stable message numbers and bidirectional descendant anchors", async () => {
    const root = {
      ...topic.posts[0]!, id: "tree-root", authorId: "ada", authorName: "Ada", parentPostId: null,
      body: { id: "tree-root-revision", originalContent: "Visible root remains.", sourceLocale: "en" },
    };
    const hiddenMiddle = {
      kind: "hidden" as const, id: "tree-middle", topicId: topic.id,
      parentPostId: "tree-root", createdAt: new Date("2026-01-03"),
    };
    const child = {
      ...topic.posts[0]!, id: "tree-leaf", authorId: "ada", authorName: "Ada", parentPostId: "tree-middle",
      body: { id: "tree-leaf-revision", originalContent: "Visible descendant remains.", sourceLocale: "en" },
    };
    const page: ForumTopicPage = {
      ...topic, bestAnswerPostId: null, posts: [root, hiddenMiddle, child],
    };
    const rendered = renderRoute(TopicRoute, topicRenderData(page, {
      canReply: true, canManageAnySolution: true,
      blockedActorId: "viewer-a", blockedAuthorIds: ["lin"],
    }), forumTopicPath("en", topic.id), "en", "ltr", { id: "viewer-a", name: "Viewer" });
    expect(await screen.findByText("This message is unavailable.")).toBeInTheDocument();
    expect(rendered.container.querySelector("#post-tree-root")).not.toBeNull();
    expect(rendered.container.querySelector("#post-tree-middle[data-moderation-hidden-post]")).not.toBeNull();
    expect(rendered.container.querySelector("#post-tree-leaf")).not.toBeNull();
    const middle = rendered.container.querySelector("#post-tree-middle")!;
    expect(middle.querySelector('a[href="#post-tree-middle"]')).not.toBeNull();
    expect(middle.querySelector('a[href="#post-tree-root"]')).not.toBeNull();
    expect(middle.querySelector('a[href="#post-tree-leaf"]')).not.toBeNull();
    expect(rendered.container.querySelector('#post-tree-leaf a[href="#post-tree-middle"]')).not.toBeNull();
    expect(middle.querySelector(".topic-message-author-number")).toHaveTextContent("2");
    expect(rendered.container.querySelector('#post-tree-leaf .topic-message-author-number')).toHaveTextContent("3");
    expect(middle.querySelector("[data-message-body]")).toBeNull();
    expect(middle.querySelector(".topic-message-profile-link")).toBeNull();
    expect(middle.querySelector(".message-quick-actions")).toBeNull();
    expect(middle.querySelector("button")).toBeNull();
    expect(screen.queryByRole("button", { name: "Show message" })).not.toBeInTheDocument();
    expect(await screen.findByText("Visible descendant remains.")).toBeInTheDocument();
  });

});


describe("B3 protected Help appeal masked card", () => {
  it("renders hidden source placeholders without public links and retains exact resolution form IDs", async () => {
    const hiddenId = "b3-hidden-duplicate-6132";
    const payload = {
      locale: "en", accountId: "moderator1", mode: "signals" as const, group: "appeals" as const,
      queue: {
        cases: [{
          type: "appeal" as const, kind: "appeal" as const, id: "b3-appeal-6132",
          topicId: hiddenId, topicTitle: "", topicUnavailable: true,
          original: null,
          submittedByUserId: "author", submittedByName: "Author",
          explanation: "Appeal remains available", createdAt: new Date("2026-01-20").toISOString(),
          targetPostId: null,
        }],
        hasMore: false, page: 0,
      },
      securityQueue: null, counts: {
        "needs-details": 0, "needs-review": 0, "solution-outdated": 0,
        duplicate: 0, appeals: 1, mixed: 0,
      },
      canViewHelpAttention: true, canReadSecurityAttachments: false,
      canReviewComplaints: false, canReviewAppeals: false,
    };
    const rendered=renderRoute(AttentionRoute,payload,
      "/en/attention?mode=signals&group=appeals","en","ltr",
      {id:"moderator1",name:"Moderator"});
    expect(await screen.findByText("Topic unavailable")).toBeInTheDocument();
    expect(rendered.container.querySelector(".attention-case-topic")).toHaveTextContent("Topic unavailable");
    expect(rendered.container.querySelector(".attention-case-topic")?.tagName).toBe("SPAN");
    expect(rendered.container.querySelector('.attention-case a[href^="/en/topics/"]')).toBeNull();
    expect(rendered.container.querySelector(".attention-case-original"))
      .toHaveTextContent("Original topic unavailable");
    expect(rendered.container.querySelector(".attention-case-original a")).toBeNull();
    expect(rendered.container.querySelector('input[name="topicId"]'))
      .toHaveValue(hiddenId);
    expect(rendered.container.querySelector('input[name="caseId"]'))
      .toHaveValue("b3-appeal-6132");
    expect(rendered.container.querySelector('button[name="intent"][value="rejectHelpDuplicateAppeal"]'))
      .not.toBeNull();
    expect(rendered.container.querySelector('button[name="intent"][value="acceptHelpDuplicateAppeal"]'))
      .not.toBeNull();
  });
});

describe("B3 public source and negative-response sentinels", () => {
  it("excludes hidden revisions and unsolicited translations from topic data and rendered HTML", async () => {
    const hiddenId = "b3-hidden-middle";
    const hidden = {
      kind: "hidden" as const, id: hiddenId, topicId: topic.id,
      parentPostId: null, createdAt: new Date("2026-01-02"),
    };
    const visible = {
      ...topic.posts[0]!, id: "b3-visible-descendant", parentPostId: hiddenId,
      authorId: "ada", authorName: "Ada",
      body: { id: "b3-visible-revision", originalContent: "B3_VISIBLE_DESCENDANT_6021", sourceLocale: "en" },
    };
    const hiddenRevision = "B3_SECRET_HIDDEN_REVISION_6021";
    const hiddenTranslation = "B3_SECRET_HIDDEN_TRANSLATION_6021";
    const rogueTranslation: StoredContentTranslation = {
      contentType: "post-body", contentId: hiddenId, revisionId: hiddenRevision,
      targetLocale: "he", sourceLocale: "en", translatedContent: hiddenTranslation,
      provenance: { origin: "persistent_manual" },
    };
    const readBatch = vi.fn(async (identities: readonly { contentId: string; revisionId: string }[]) => {
      void identities;
      return { translations: [rogueTranslation] };
    });
    const ctx = context("he", "rtl");
    ctx.set(forumReaderContext, {
      ...reader, readTopicPage: async () => ({ ...topic, posts: [hidden, visible] }),
    });
    ctx.set(contentTranslationPresentationContext, new ContentTranslationPresentationService({ readBatch }));

    const loaded = await rawTopicLoader({
      params: { locale: "he", topicId: topic.id }, context: ctx,
    });
    expect(new Headers(loaded.init?.headers).get("Cache-Control")).toBe("no-store");
    expect(loaded.data.topic.posts[0]).toEqual(hidden);
    expect(loaded.data.topic.posts[1]).toMatchObject({ id: visible.id, parentPostId: hiddenId });
    expect(loaded.data.postPresentations.map((item) => item.contentId)).toEqual([visible.id]);
    expect(readBatch).toHaveBeenCalledTimes(1);
    expect(readBatch.mock.calls[0]![0].map((item) => item.contentId))
      .toEqual([topic.id, visible.id]);
    expect(readBatch.mock.calls[0]![0].map((item) => item.revisionId))
      .not.toContain(hiddenRevision);
    const serialized = JSON.stringify(loaded.data);
    for (const secret of [hiddenRevision, hiddenTranslation]) {
      expect(serialized).not.toContain(secret);
    }

    const rendered = renderRoute(TopicRoute, loaded.data,
      forumTopicPath("he", topic.id), "he", "rtl");
    expect(await screen.findByText("B3_VISIBLE_DESCENDANT_6021")).toBeInTheDocument();
    expect(rendered.container.querySelector("#post-b3-hidden-middle[data-moderation-hidden-post]"))
      .not.toBeNull();
    expect(rendered.container.querySelector('#post-b3-visible-descendant a[href="#post-b3-hidden-middle"]'))
      .not.toBeNull();
    for (const secret of [hiddenRevision, hiddenTranslation]) {
      expect(rendered.container.innerHTML).not.toContain(secret);
    }
    expect(rendered.container.querySelector("#post-b3-hidden-middle [data-message-body]"))
      .toBeNull();
  });

  it("gives missing and hidden topics the same neutral 404 before translations or metadata", async () => {
    const ctx = context("he", "rtl");
    const readTopicPage = vi.fn(async () => undefined);
    const registry = vi.fn(async () => ({
      registry: localeRegistry, semanticIdentity: "test",
      health: { status: "healthy" as const },
    }));
    const readBatch = vi.fn(async () => ({ translations: [] }));
    ctx.set(forumReaderContext, { ...reader, readTopicPage });
    ctx.set(registryLoaderContext, registry);
    ctx.set(contentTranslationPresentationContext, new ContentTranslationPresentationService({ readBatch }));

    const responses: Response[] = [];
    for (const id of ["b3-secret-hidden-topic", "b3-nonexistent-topic"]) {
      const response = await rawTopicLoader({
        params: { locale: "he", topicId: id }, context: ctx,
      }).catch((error: unknown) => error);
      expect(response).toBeInstanceOf(Response);
      responses.push(response as Response);
    }
    expect(readTopicPage).toHaveBeenCalledTimes(2);
    expect(registry).not.toHaveBeenCalled();
    expect(readBatch).not.toHaveBeenCalled();
    expect(responses.map((response) => response.status)).toEqual([404, 404]);
    expect(await Promise.all(responses.map((response) => response.text())))
      .toEqual(["Not Found", "Not Found"]);
    const documentHeaders = topicHeaders({
      parentHeaders: new Headers({ "Cache-Control": "public, max-age=3600" }),
      loaderHeaders: new Headers(),
      actionHeaders: new Headers(),
      errorHeaders: new Headers({ "Cache-Control": "public, max-age=3600" }),
    });
    expect(documentHeaders.get("Cache-Control")).toBe("no-store");
  });
});

describe("B3 neutral public document-error presentation", () => {
  it.each([
    { status: 404, expected: "Forum page not found" },
    { status: 503, expected: "Temporarily unavailable" },
  ])("hides raw title, body and revision in a mounted $status boundary", async ({ status, expected }) => {
    const secrets = [
      "B3_SECRET_ERROR_TITLE_6240",
      "B3_SECRET_ERROR_BODY_6240",
      "B3_SECRET_ERROR_REVISION_6240",
    ];
    const raw = secrets.join(" ");
    const response = new Response(raw, {
      status,
      headers: { "X-Hidden-Metadata": raw, "Cache-Control": "public, max-age=3600" },
    });
    const router = createMemoryRouter([{
      id: "page",
      path: "/:locale/topics/:topicId",
      Component: TopicRoute,
      loader: async () => { throw response; },
      ErrorBoundary: ForumRouteError,
    }], { initialEntries: ["/en/topics/b3-hidden-6240"] });

    const rendered = render(
      <I18nextProvider i18n={runtime("en", "ltr")}>
        <HeaderAuthProvider initialUser={null}>
          <RouterProvider router={router} />
        </HeaderAuthProvider>
      </I18nextProvider>,
    );
    expect(await screen.findByRole("heading", { name: expected })).toBeInTheDocument();
    expect(rendered.container.querySelector("[data-status]")).toHaveAttribute("data-status", String(status));
    for (const secret of secrets) expect(rendered.container.innerHTML).not.toContain(secret);
    expect(rendered.container.innerHTML).not.toContain("X-Hidden-Metadata");
    expect(screen.queryByText(raw)).not.toBeInTheDocument();

    const documentHeaders = topicHeaders({
      parentHeaders: new Headers({ "Cache-Control": "public, max-age=3600" }),
      loaderHeaders: new Headers(),
      actionHeaders: new Headers(),
      errorHeaders: response.headers,
    });
    expect(documentHeaders.get("Cache-Control")).toBe("no-store");
    expect(documentHeaders.get("X-Hidden-Metadata")).toBeNull();
  });
});

describe("B3 public document error and metadata sentinels", () => {
  it("renders identical neutral 404 HTML for hidden and absent topics and a hidden-only tag", async () => {
    const secret = "B3_SECRET_HIDDEN_TITLE_IN_URL_7331";
    const ctx = context("en", "ltr");
    const readTopicPage = vi.fn(async () => undefined);
    const readTag = vi.fn(async () => undefined);
    ctx.set(forumReaderContext, { ...reader, readTopicPage, readTag });

    const snapshots: string[] = [];
    for (const target of [
      { path: `/en/topics/${secret}`, tag: false },
      { path: "/en/topics/b3-absent-topic-7331", tag: false },
      { path: "/en/tags/b3-hidden-only-7331", tag: true },
    ]) {
      const router = createMemoryRouter([{
        path: target.tag ? "/:locale/tags/:tagKey" : "/:locale/topics/:topicId",
        loader: ({ params }) => target.tag
          ? rawTagLoader({ params, context: ctx })
          : rawTopicLoader({ params, context: ctx }),
        Component: target.tag ? TagRoute : TopicRoute,
        ErrorBoundary: ForumRouteError,
      }], { initialEntries: [target.path] });

      const rendered = render(
        <I18nextProvider i18n={runtime("en", "ltr")}>
          <HeaderAuthProvider initialUser={null}><RouterProvider router={router} /></HeaderAuthProvider>
        </I18nextProvider>,
      );
      expect(await screen.findByRole("heading", { name: "Forum page not found" }))
        .toBeInTheDocument();
      expect(rendered.container.querySelector('[role="alert"][data-status="404"]'))
        .not.toBeNull();
      const html = rendered.container.querySelector('[role="alert"][data-status="404"]')?.outerHTML ?? "";
      expect(html).not.toContain(secret);
      expect(html).not.toContain("Not Found");
      expect(html).not.toContain("B3_SECRET_HIDDEN_REVISION_7331");
      snapshots.push(html);
      rendered.unmount();
    }

    expect(snapshots[0]).toBe(snapshots[1]);
    expect(snapshots[1]).toBe(snapshots[2]);
    expect(readTopicPage).toHaveBeenCalledTimes(2);
    expect(readTag).toHaveBeenCalledTimes(1);
  });

  it("keeps public discovery document metadata independent of hidden topic data", () => {
    const titles = [searchMeta(), tagsMeta(), tagMeta(), popularMeta(), unansweredMeta()];
    expect(titles).toEqual([
      [{ title: "Search · Vico Forum" }],
      [{ title: "Tags · Vico Forum" }],
      [{ title: "Tag · Vico Forum" }],
      [{ title: "Popular · Vico Forum" }],
      [{ title: "Unanswered · Vico Forum" }],
    ]);
    expect(JSON.stringify(titles)).not.toContain("B3_SECRET_HIDDEN_TITLE_IN_URL_7331");
  });
});

describe("B3 public content cache policy", () => {

  it("does not cache the tag index even with cacheable parent or error headers", async () => {
    const index = await rawTagsLoader({
      params: { locale: "en" }, context: context(),
    });
    expect(index.data.tags).toHaveLength(1);
    expect(new Headers(index.init?.headers).get("Cache-Control")).toBe("no-store");
    const headers = tagsHeaders(routeHeaders("public, max-age=600"));
    expect(headers.get("Cache-Control")).toBe("no-store");
    expect(headers.get("X-Parent-Test")).toBe("retained");
    const errorHeaders = tagsHeaders({
      ...routeHeaders("public, max-age=600"),
      errorHeaders: new Headers({ "Cache-Control": "public, max-age=3600" }),
    });
    expect(errorHeaders.get("Cache-Control")).toBe("no-store");
  });

  it("does not cache tagged topics or a neutral missing-tag 404", async () => {
    const tagged = await rawTagLoader({
      params: { locale: "en", tagKey: "typescript" }, context: context(),
    });
    expect(tagged.data.page.topics).toHaveLength(1);
    expect(new Headers(tagged.init?.headers).get("Cache-Control")).toBe("no-store");
    const headers = tagHeaders(routeHeaders("public, max-age=600"));
    expect(headers.get("Cache-Control")).toBe("no-store");
    expect(headers.get("X-Parent-Test")).toBe("retained");

    const missing = context();
    missing.set(forumReaderContext, { ...reader, readTag: async () => undefined });
    await expect(rawTagLoader({
      params: { locale: "en", tagKey: "hidden-tag" }, context: missing,
    })).rejects.toMatchObject({ status: 404 });
    const errorHeaders = tagHeaders({
      ...routeHeaders("public, max-age=600"),
      errorHeaders: new Headers({ "Cache-Control": "public, max-age=3600" }),
    });
    expect(errorHeaders.get("Cache-Control")).toBe("no-store");
  });


  const routeHeaders = (parentCache: string) => ({
    parentHeaders: new Headers({ "Cache-Control": parentCache, "X-Parent-Test": "retained" }),
    loaderHeaders: new Headers(),
    actionHeaders: new Headers(),
    errorHeaders: undefined,
  });

  it("sets no-store for public Section and private no-store for signed-in read state", async () => {
    const guest=await rawSectionLoader({
      params:{locale:"en",sectionId:section.id},context:context(),
    });
    expect(guest.data.section.id).toBe(section.id);
    expect(new Headers(guest.init?.headers).get("Cache-Control")).toBe("no-store");

    const ctx=context();
    ctx.set(authSessionContext,{user:{id:"lin",name:"Lin"}} as never);
    ctx.set(authorizationContext,{forUser:()=>({has:async()=>false})} as never);
    const signed=await rawSectionLoader({
      params:{locale:"en",sectionId:section.id},context:ctx,
    });
    expect(signed.data.topicReadStates).toEqual({[topic.id]:"new"});
    expect(new Headers(signed.init?.headers).get("Cache-Control")).toBe("private, no-store");

    const publicHeaders=sectionHeaders(routeHeaders("public, max-age=600"));
    expect(publicHeaders.get("Cache-Control")).toBe("no-store");
    expect(publicHeaders.get("X-Parent-Test")).toBe("retained");
    const actionHeaders=sectionHeaders({
      ...routeHeaders("public, max-age=600"),
      actionHeaders:new Headers({"Cache-Control":"private, no-store","Retry-After":"60"}),
    });
    expect(actionHeaders.get("Cache-Control")).toBe("private, no-store");
    expect(actionHeaders.get("Retry-After")).toBe("60");
  });

  it("sets no-store on public Category and Help, private no-store on signed-in Help", async () => {
    const normal=await rawCategoryLoader({
      params:{locale:"en",categoryId:category.id},context:context(),
    });
    expect(normal.data.kind).toBe("category");
    expect(new Headers(normal.init?.headers).get("Cache-Control")).toBe("no-store");

    const help=await rawCategoryLoader({
      params:{locale:"en",categoryId:HELP_SOLUTIONS_CATEGORY_ID},context:context(),
    });
    expect(help.data.kind).toBe("help-solutions");
    expect(new Headers(help.init?.headers).get("Cache-Control")).toBe("no-store");

    const ctx=context();
    ctx.set(authSessionContext,{user:{id:"ada",name:"Ada"}} as never);
    ctx.set(authorizationContext,{forUser:()=>({has:async()=>false})} as never);
    const privateHelp=await rawCategoryLoader({
      params:{locale:"en",categoryId:HELP_SOLUTIONS_CATEGORY_ID},context:ctx,
    });
    expect(privateHelp.data.kind).toBe("help-solutions");
    expect(new Headers(privateHelp.init?.headers).get("Cache-Control")).toBe("private, no-store");

    const headers=categoryHeaders(routeHeaders("public, max-age=600"));
    expect(headers.get("Cache-Control")).toBe("no-store");
    expect(headers.get("X-Parent-Test")).toBe("retained");
    const actionHeaders=categoryHeaders({
      ...routeHeaders("public, max-age=600"),
      actionHeaders:new Headers({"Cache-Control":"private, no-store","Retry-After":"60"}),
    });
    expect(actionHeaders.get("Cache-Control")).toBe("private, no-store");
    expect(actionHeaders.get("Retry-After")).toBe("60");
  });

  it("prevents cacheable 404 and dependency-error headers for Section/Category", async () => {
    const missing=context();
    missing.set(forumReaderContext,{
      ...reader,readSection:async()=>undefined,readCategory:async()=>undefined,
    });
    await expect(rawSectionLoader({
      params:{locale:"en",sectionId:"hidden-section"},context:missing,
    })).rejects.toMatchObject({status:404});
    await expect(rawCategoryLoader({
      params:{locale:"en",categoryId:"hidden-category"},context:missing,
    })).rejects.toMatchObject({status:404});
    for(const routeHeadersExport of [sectionHeaders,categoryHeaders]){
      const headers=routeHeadersExport({
        ...routeHeaders("public, max-age=600"),
        errorHeaders:new Headers({"Cache-Control":"public, max-age=3600"}),
      });
      expect(headers.get("Cache-Control")).toBe("no-store");
      expect(headers.get("X-Parent-Test")).toBe("retained");
    }
  });

  it("does not cache Popular rankings or dependency-error documents", async () => {
    const loaded = await rawPopularLoader({ params: { locale: "en" }, context: context() });
    expect(loaded.data.periods["24h"]).toHaveLength(1);
    expect(new Headers(loaded.init?.headers).get("Cache-Control")).toBe("no-store");
    const headers = popularHeaders(routeHeaders("public, max-age=600"));
    expect(headers.get("Cache-Control")).toBe("no-store");
    expect(headers.get("X-Parent-Test")).toBe("retained");

    const failed = context();
    failed.set(forumReaderContext, {
      ...reader, readPopular: async () => { throw new ForumStorageUnavailableError(); },
    });
    await expect(rawPopularLoader({ params: { locale: "en" }, context: failed }))
      .rejects.toMatchObject({ status: 503 });
    const errorHeaders = popularHeaders({
      ...routeHeaders("public, max-age=600"),
      errorHeaders: new Headers({ "Cache-Control": "public, max-age=3600" }),
    });
    expect(errorHeaders.get("Cache-Control")).toBe("no-store");
  });

  it("does not cache Unanswered listings or dependency-error documents", async () => {
    const loaded = await rawUnansweredLoader({ params: { locale: "en" }, context: context() });
    expect(loaded.data.topics).toHaveLength(1);
    expect(new Headers(loaded.init?.headers).get("Cache-Control")).toBe("no-store");
    const headers = unansweredHeaders(routeHeaders("public, max-age=600"));
    expect(headers.get("Cache-Control")).toBe("no-store");
    expect(headers.get("X-Parent-Test")).toBe("retained");

    const failed = context();
    failed.set(forumReaderContext, {
      ...reader, readUnanswered: async () => { throw new ForumStorageUnavailableError(); },
    });
    await expect(rawUnansweredLoader({ params: { locale: "en" }, context: failed }))
      .rejects.toMatchObject({ status: 503 });
    const errorHeaders = unansweredHeaders({
      ...routeHeaders("public, max-age=600"),
      errorHeaders: new Headers({ "Cache-Control": "public, max-age=3600" }),
    });
    expect(errorHeaders.get("Cache-Control")).toBe("no-store");
  });

  it("keeps Unread loader, document and negative responses private no-store", async () => {
    const guest = context();
    const readGuest = vi.fn(reader.readUnreadForUser);
    guest.set(forumReaderContext, { ...reader, readUnreadForUser: readGuest });
    const denied = await rawUnreadLoader({ params: { locale: "en" }, context: guest })
      .catch((error: unknown) => error);
    expect(denied).toBeInstanceOf(Response);
    expect((denied as Response).status).toBe(401);
    expect((denied as Response).headers.get("Cache-Control")).toBe("private, no-store");
    expect(readGuest).not.toHaveBeenCalled();

    const ctx = context();
    ctx.set(authSessionContext, { user: { id: "reader" } } as never);
    const loaded = await rawUnreadLoader({ params: { locale: "en" }, context: ctx });
    expect(loaded.data.topics).toHaveLength(1);
    expect(new Headers(loaded.init?.headers).get("Cache-Control")).toBe("private, no-store");
    expect(unreadHeaders()).toEqual({ "Cache-Control": "private, no-store" });

    const unavailable = context();
    unavailable.set(authSessionContext, { user: { id: "reader" } } as never);
    unavailable.set(forumReaderContext, {
      ...reader, readUnreadForUser: async () => { throw new ForumStorageUnavailableError(); },
    });
    const failed = await rawUnreadLoader({ params: { locale: "en" }, context: unavailable })
      .catch((error: unknown) => error);
    expect(failed).toBeInstanceOf(Response);
    expect((failed as Response).status).toBe(503);
    expect((failed as Response).headers.get("Cache-Control")).toBe("private, no-store");
    expect(await (failed as Response).text()).toBe("Unavailable");
  });

  it("sets no-store on anonymous topic loader data and document responses", async () => {
    const result = await rawTopicLoader({
      params: { locale: "en", topicId: topic.id }, context: context(),
    });
    expect(result.data.topic.id).toBe(topic.id);
    expect(new Headers(result.init?.headers).get("Cache-Control")).toBe("no-store");

    const headers = topicHeaders(routeHeaders("public, max-age=600"));
    expect(headers.get("Cache-Control")).toBe("no-store");
    expect(headers.get("X-Parent-Test")).toBe("retained");

    const action = topicHeaders({
      ...routeHeaders("public, max-age=600"),
      actionHeaders: new Headers({ "Cache-Control": "private, no-store", "Retry-After": "60" }),
    });
    expect(action.get("Cache-Control")).toBe("private, no-store");
    expect(action.get("Retry-After")).toBe("60");
  });

  it("returns neutral topic 404 without retaining a cacheable document", async () => {
    const ctx = context();
    ctx.set(forumReaderContext, { ...reader, readTopicPage: async () => undefined });
    await expect(rawTopicLoader({
      params: { locale: "en", topicId: "hidden-topic" }, context: ctx,
    })).rejects.toMatchObject({ status: 404 });
    const headers = topicHeaders({
      ...routeHeaders("public, max-age=600"),
      errorHeaders: new Headers(),
    });
    expect(headers.get("Cache-Control")).toBe("no-store");
    expect(headers.get("X-Parent-Test")).toBe("retained");
    const staleErrorHeaders = topicHeaders({
      ...routeHeaders("public, max-age=600"),
      errorHeaders: new Headers({ "Cache-Control": "public, max-age=3600" }),
    });
    expect(staleErrorHeaders.get("Cache-Control")).toBe("no-store");
  });

  it("sets no-store on search hits and misses in loader data and documents", async () => {
    const hits = await rawSearchLoader({
      request: new Request("https://forum.example/en/search?q=TypeScript"),
      params: { locale: "en" }, context: context(),
    });
    expect(hits.data.results).toHaveLength(1);
    expect(new Headers(hits.init?.headers).get("Cache-Control")).toBe("no-store");
    const misses = await rawSearchLoader({
      request: new Request("https://forum.example/en/search?q=NoSuchTopic"),
      params: { locale: "en" }, context: context(),
    });
    expect(misses.data.results).toEqual([]);
    expect(new Headers(misses.init?.headers).get("Cache-Control")).toBe("no-store");
    const headers = searchHeaders(routeHeaders("public, max-age=600"));
    expect(headers.get("Cache-Control")).toBe("no-store");
    expect(headers.get("X-Parent-Test")).toBe("retained");
    const staleErrorHeaders = searchHeaders({
      ...routeHeaders("public, max-age=600"),
      errorHeaders: new Headers({ "Cache-Control": "public, max-age=3600" }),
    });
    expect(staleErrorHeaders.get("Cache-Control")).toBe("no-store");
  });
});
