import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { I18nextProvider } from "react-i18next";
import { createMemoryRouter, RouterProvider } from "react-router";
import { canonicalEnglishCatalog } from "../localization/catalog";
import { createTranslationRuntime } from "../localization/runtime";
import { adminAccess } from "./access";
import { AdminTopicView } from "./topic";
import type { AdminTopic } from "./topic-model";
import { adminSectionPath } from "./forum-paths";
import { forumTopicPath } from "../forum/paths";

const access = adminAccess(new Set(["forum.post.history.read"]));
const topic: AdminTopic = {
  id: "t/עברית", title: { id: "tr", originalContent: "Original", sourceLocale: "he" },
  section: { id: "s/help", name: "Internal", category: { id: "help-solutions", name: "Help" } },
  authorName: "Author", isPinned: false, isSolved: true, isClosed: false, closureVersion: 0, bestAnswerPostId: "p3",
  needsDetails: false, duplicateOf: null, duplicateRelationshipId: null,
  posts: ["p1", "p2", "p3"].map((id, index) => ({
    id, authorId: index === 0 ? "author" : "other", authorName: index === 0 ? "Author" : "Other",
    authorImage: null, parentPostId: index === 0 ? null : "p1",
    createdAt: `2026-01-0${index+1}T00:00:00.000Z`, editedAt: null,
    body: { id: `rev-${id}`, originalContent: index === 0 ? "Safe **bold**" : "Reply", sourceLocale: index === 0 ? "en" : "he" },
    solutionModerationStatus: null, solutionOutdatedReason: null, solutionOutdatedReasonKind: null,
    attachments: index === 0 ? [{
      id: "123e4567-e89b-12d3-a456-426614174000", fileName: "image.png", byteSize: 16, detectedType: "png",
    }] : [],
  })),
};
const presentation = (contentId: string, content: string, dir: "ltr" | "rtl") => ({
  contentType: contentId === topic.id ? "topic-title" as const : "post-body" as const,
  contentId, revisionId: "revision",
  selected: "original" as const, content, contentLocale: dir === "rtl" ? "he" : "en",
  contentDirection: dir, originalContent: content, originalLocale: dir === "rtl" ? "he" : "en", originalDirection: dir,
});
let dispose = () => {};
afterEach(() => { cleanup(); dispose(); });

function mount(longAuthorName?: string, closed = false, replacement?: AdminTopic) {
  const values = Object.fromEntries(Object.entries(canonicalEnglishCatalog.common).map(([key, v]) => [key, v.source]));
  const common = Object.fromEntries(Object.entries(values).flatMap(([key, v]) =>
    typeof v === "string" ? [[key, v]] : Object.entries(v as Record<string, string>).map(([kind, text]) => [`${key}_${kind}`, text])));
  const i18n = createTranslationRuntime({
    locale: { translationLocale: "en", direction: "ltr", formatting: { locale: "en", timeZone: "UTC" },
      fallbackLocales: [], nativeName: "English", presentationMetadata: {} },
    fallbackLocales: [], resourcesByLocale: { en: { common } }, bundleVersions: { en: { common: "test" } }, staleKeys: {},
  });
  const fixture = replacement ?? (longAuthorName ? {
    ...topic, authorName: longAuthorName,
    posts: topic.posts.map((post) => ({ ...post, authorName: longAuthorName })),
  } : { ...topic, isClosed: closed, closureVersion: closed ? 5 : 0 });
  const element = <AdminTopicView locale="en" access={access} topic={fixture}
    titlePresentation={presentation(topic.id, "נושא", "rtl")}
    postPresentations={[
      presentation("p1", "Safe **bold**", "ltr"),
      presentation("p2", "Reply", "rtl"), presentation("p3", "Best", "rtl"),
    ]}
    canManagePin={false} canManageAnySolution={false} canManageHelpDuplicate={false}
    canCorrectAnySourceLocale={false} canModerateHelpSolution={false} pendingDuplicateAppeal={null}/>;
  const router = createMemoryRouter([{ path: "*", element }], { initialEntries: ["/en/admin/forum/topics/t"] });
  dispose = () => router.dispose();
  return render(<I18nextProvider i18n={i18n}><RouterProvider router={router}/></I18nextProvider>).container;
}
describe("AP-07 admin topic presentation", () => {
  it("preserves valid 96-character author names in the admin message cards", () => {
    const author = "A".repeat(96);
    const node = mount(author);
    expect(node.querySelector(".admin-topic .topic-message-author strong")?.textContent).toBe(author);
    expect(node.querySelector(".admin-topic > p")?.textContent).toContain(author);
    expect(node.querySelectorAll(".admin-topic .topic-message")).toHaveLength(3);
  });

  it("uses one admin shell, translated title and bounded breadcrumb hierarchy", () => {
    const node = mount();
    expect(node.querySelectorAll("main")).toHaveLength(1);
    expect(node.querySelectorAll("h1")).toHaveLength(1);
    expect(node.querySelector(".admin-topic h2")?.textContent).toBe("נושא");
    expect(node.querySelector(".admin-topic h2")?.getAttribute("dir")).toBe("rtl");
    expect(node.querySelectorAll(".admin-forum-trail a")).toHaveLength(3);
    expect(node.querySelector('.admin-forum-trail a[href*="/sections/"]')?.getAttribute("href"))
      .toBe(adminSectionPath("en", "s/help"));
    expect(node.querySelector('form[action*="/admin/"]')).toBeNull();
  });

  it("keeps canonical post identity and permanent numbering after best-answer promotion", () => {
    const node = mount();
    const posts = [...node.querySelectorAll(".admin-topic .topic-message")];
    expect(posts.map((post) => post.id)).toEqual(["post-p1", "post-p3", "post-p2"]);
    expect(posts.map((post) => post.querySelector(".topic-message-anchor")?.textContent))
      .toEqual(["Message #1", "Message #3", "Message #2"]);
    expect(posts[1]?.querySelector("a.topic-message-parent-link")?.getAttribute("href")).toBe("#post-p1");
    expect(posts[1]?.querySelector("a.topic-message-anchor")?.getAttribute("href"))
      .toBe(forumTopicPath("en", topic.id) + "?post=p3#post-p3");
    expect(node.querySelector("strong")).not.toBeNull();
  });

  it("displays Closed independently from Solved without affecting message identity or attachments", () => {
    const node = mount(undefined, true);
    const statuses = node.querySelector(".admin-topic-status");
    expect(statuses?.textContent).toContain("Closed");
    expect(statuses?.textContent).toContain("Solved");
    expect(node.querySelectorAll(".admin-topic .topic-message")).toHaveLength(3);
    expect(node.querySelector(".topic-message-attachments a")?.getAttribute("href")).toContain("post=p1");
  });

  it("reuses safe markdown and canonical attachment membership URLs", () => {
    const node = mount();
    expect(node.querySelector(".topic-message .content-translation-body strong")?.textContent).toBe("bold");
    const href = node.querySelector(".topic-message-attachments a")?.getAttribute("href");
    expect(href).toBe("/api/attachments/file/123e4567-e89b-12d3-a456-426614174000?post=p1&view=inline");
    expect(node.querySelectorAll("script")).toHaveLength(0);
  });

  it.each(["root", "middle", "best"] as const)(
    "keeps stable hidden %s number, parent anchor, and solution actions without a source leak",
    (position) => {
      const hidden = (id: string, parentPostId: string | null) => ({
        kind: "hidden" as const, id, parentPostId, createdAt: "2026-01-01T00:00:00.000Z",
      });
      const posts: AdminTopic["posts"] = position === "root"
        ? [hidden("p1", null), topic.posts[1], topic.posts[2]]
        : position === "middle"
          ? [topic.posts[0], hidden("p2", "p1"), { ...topic.posts[2], parentPostId: "p2" }]
          : [topic.posts[0], topic.posts[1], hidden("p3", "p1")];
      const node = mount(undefined, false, { ...topic, posts });
      const cards = [...node.querySelectorAll(".admin-topic .topic-message")];
      expect(cards.map(card => card.id)).toEqual(["post-p1", "post-p3", "post-p2"]);
      expect(cards.map(card => card.querySelector(".topic-message-anchor")?.textContent))
        .toEqual(["Message #1", "Message #3", "Message #2"]);
      const hiddenCard = node.querySelector("[data-moderation-hidden-post]");
      expect(hiddenCard).not.toBeNull();
      expect(hiddenCard?.textContent).toContain("unavailable");
      expect(hiddenCard?.querySelector(".topic-message-profile-link")).toBeNull();
      expect(hiddenCard?.querySelector(".content-translation-body")).toBeNull();
      expect(hiddenCard?.querySelector(".topic-message-attachments")).toBeNull();
      expect(hiddenCard?.querySelector(".topic-admin-tools")).toBeNull();
      expect(hiddenCard?.querySelector(".topic-message-anchor")?.getAttribute("href"))
        .toContain("#post-p" + (position === "root" ? "1" : position === "middle" ? "2" : "3"));
      if (position === "root") {
        expect(hiddenCard?.classList.contains("original-question")).toBe(true);
        expect(hiddenCard?.textContent).toContain("Original question");
      }
      if (position === "middle") {
        expect(hiddenCard?.querySelector(".topic-message-parent-link")?.getAttribute("href")).toBe("#post-p1");
        expect(node.querySelector("#post-p3 .topic-message-parent-link")?.getAttribute("href")).toBe("#post-p2");
      }
      if (position === "best") {
        expect(hiddenCard?.classList.contains("best-answer")).toBe(true);
        expect(hiddenCard?.textContent).toContain("Best answer");
      }
    },
  );

});
