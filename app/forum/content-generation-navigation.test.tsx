import { act, cleanup, render, screen, waitFor, within } from "@testing-library/react";
import {
  createMemoryRouter,
  RouterProvider,
  useLoaderData,
  type ActionFunctionArgs,
} from "react-router";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("react-i18next", () => ({
  useTranslation: () => ({
    t: (key: string) => key,
  }),
}));

import {
  ContentGenerationNavigationBoundary,
  ContentGenerationUnitStatus,
} from "./content-generation-controls";
import type { ContentGenerationUnitView } from "../localization/content-generation-view";
import type { ContentGenerationActionResponse } from "../localization/content-generation-response";

type PageData = {
  locale: string;
  topicId: string;
  units: readonly ContentGenerationUnitView[];
};

function pageUnit(locale: string, topicId: string): ContentGenerationUnitView {
  const contentId = `post-${topicId}`;
  return {
    key: JSON.stringify(["post-body", contentId, `${contentId}-r1`, locale]),
    contentType: "post-body",
    contentId,
    revisionId: `${contentId}-r1`,
    targetLocale: locale,
    state: "idle",
    automatic: true,
    explicitRequired: false,
  };
}

function TestPage() {
  const data = useLoaderData() as PageData;
  return (
    <section aria-label={data.locale + ":" + data.topicId}>
      <ContentGenerationNavigationBoundary
        pageIdentity={JSON.stringify([data.locale, data.topicId])}
        units={data.units}
      >
        {data.units.map((unit) => (
          <ContentGenerationUnitStatus key={unit.key} unit={unit} />
        ))}
      </ContentGenerationNavigationBoundary>
    </section>
  );
}

function createRouter(
  action: (args: ActionFunctionArgs) => Promise<ContentGenerationActionResponse>,
) {
  return createMemoryRouter([{
    path: "/:locale/topics/:topicId",
    loader: ({ params }) => {
      const locale = params.locale ?? "en";
      const topicId = params.topicId ?? "";
      return {
        locale,
        topicId,
        units: [pageUnit(locale, topicId)],
      } satisfies PageData;
    },
    action,
    Component: TestPage,
  }], {
    initialEntries: ["/he/topics/topic-1"],
  });
}

async function waitForPageFeedback(page: string, feedback: string) {
  await waitFor(() => {
    const region = screen.getByRole("region", { name: page });
    expect(within(region).getByText(feedback)).not.toBeNull();
  });
}

function createDeferredRouter() {
  const pending = new Map<string, {
    resolve: (response: ContentGenerationActionResponse) => void;
    promise: Promise<ContentGenerationActionResponse>;
  }>();
  const submissions: string[] = [];
  const router = createRouter(async ({ request, params }) => {
    const formData = await request.formData();
    const identity = `${params.locale}:${params.topicId}:${String(formData.get("postId"))}`;
    submissions.push(identity);
    let resolve!: (response: ContentGenerationActionResponse) => void;
    const promise = new Promise<ContentGenerationActionResponse>((complete) => {
      resolve = complete;
    });
    pending.set(identity, { resolve, promise });
    return promise;
  });
  async function finish(identity: string, outcome: "queued" | "unavailable") {
    const request = pending.get(identity);
    if (!request) throw new Error("Missing deferred submission: " + identity);
    await act(async () => {
      request.resolve({ operation: "contentGeneration", outcome });
      await request.promise;
    });
  }
  return { router, submissions, finish };
}

afterEach(() => {
  cleanup();
});

describe("content generation router navigation lifecycle", () => {
  it("starts a fresh automatic snapshot on topic and locale navigation but not same-location revalidation", async () => {
    const { router, submissions, finish } = createDeferredRouter();

    render(<RouterProvider router={router} />);

    await waitFor(() => expect(submissions).toEqual(["he:topic-1:post-topic-1"]));
    await waitForPageFeedback("he:topic-1", "translationRequesting");
    await finish("he:topic-1:post-topic-1", "queued");
    await waitForPageFeedback("he:topic-1", "translationPending");
    await waitFor(() => expect(router.state.revalidation).toBe("idle"));

    await act(async () => { await router.revalidate(); });
    await waitFor(() => expect(router.state.revalidation).toBe("idle"));
    await waitForPageFeedback("he:topic-1", "translationPending");
    expect(submissions).toEqual(["he:topic-1:post-topic-1"]);

    await act(async () => { await router.navigate("/he/topics/topic-2"); });
    await waitFor(() => expect(submissions).toEqual([
      "he:topic-1:post-topic-1",
      "he:topic-2:post-topic-2",
    ]));
    await waitForPageFeedback("he:topic-2", "translationRequesting");
    await finish("he:topic-2:post-topic-2", "queued");
    await waitForPageFeedback("he:topic-2", "translationPending");

    await act(async () => { await router.navigate("/ru/topics/topic-2"); });
    await waitFor(() => expect(submissions).toEqual([
      "he:topic-1:post-topic-1",
      "he:topic-2:post-topic-2",
      "ru:topic-2:post-topic-2",
    ]));
    await waitForPageFeedback("ru:topic-2", "translationRequesting");
    await finish("ru:topic-2:post-topic-2", "queued");
    await waitForPageFeedback("ru:topic-2", "translationPending");
    expect(submissions).toEqual([
      "he:topic-1:post-topic-1",
      "he:topic-2:post-topic-2",
      "ru:topic-2:post-topic-2",
    ]);
  });

  it("does not attach an old page in-flight result to the newly navigated page", async () => {
    const { router, submissions, finish } = createDeferredRouter();

    render(<RouterProvider router={router} />);

    await waitFor(() => expect(submissions).toEqual(["he:topic-1:post-topic-1"]));
    await waitForPageFeedback("he:topic-1", "translationRequesting");

    await act(async () => { await router.navigate("/he/topics/topic-2"); });
    await waitFor(() => expect(submissions).toEqual([
      "he:topic-1:post-topic-1",
      "he:topic-2:post-topic-2",
    ]));
    // Submission is not a React commit. Observe the new page's requesting
    // state before delivering the old result, not just the callback array.
    await waitForPageFeedback("he:topic-2", "translationRequesting");
    expect(screen.queryByRole("region", { name: "he:topic-1" })).toBeNull();

    await finish("he:topic-1:post-topic-1", "unavailable");
    expect(screen.queryByText("translationUnavailable")).toBeNull();
    expect(within(screen.getByRole("region", { name: "he:topic-2" }))
      .queryByText("translationRequesting")).not.toBeNull();
    expect(screen.queryByText("translationPending")).toBeNull();

    await finish("he:topic-2:post-topic-2", "queued");
    await waitForPageFeedback("he:topic-2", "translationPending");
    expect(screen.queryByText("translationUnavailable")).toBeNull();
    expect(screen.queryByText("translationRequesting")).toBeNull();
    expect(submissions).toEqual(["he:topic-1:post-topic-1", "he:topic-2:post-topic-2"]);
  });
});
