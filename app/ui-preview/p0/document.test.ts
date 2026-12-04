// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { rootDocumentLocale } from "../../root-document";
import { createPreviewDocumentAdapter } from "./document";
import { createMemoryRouter, type MetaFunction } from "react-router";

type Snapshot = Parameters<ReturnType<typeof createPreviewDocumentAdapter>["sync"]>[0];

function state(locale = "en", direction: "ltr" | "rtl" = "ltr"): Snapshot {
  return {
    initialized: true,
    matches: [
      { route: { id: "root" }, pathname: "/", params: {} },
      { route: { id: "routes/locale-boundary" }, pathname: "/" + locale, params: { locale } },
      {
        route: { id: "routes/topic" },
        pathname: "/" + locale + "/topics/sample",
        params: { locale, topicId: "sample" },
      },
    ],
    loaderData: {
      "routes/locale-boundary": {
        locale: {
          translationLocale: locale,
          direction,
        },
      },
      "routes/topic": { topic: { id: "sample" } },
    },
    location: { pathname: "/" + locale + "/topics/sample", search: "", hash: "", state: null, key: "fixture" },
    errors: null,
  } as unknown as Snapshot;
}

function modules() {
  return new Map<string, Record<string, unknown>>([
    ["root", {
      links: () => [{ rel: "stylesheet", href: "/shared.css" }],
      meta: () => [{ title: "Parent title" }, { name: "parent-only", content: "ignored" }],
    }],
    ["routes/locale-boundary", {
      links: () => [{ rel: "icon", href: "/favicon.ico" }],
    }],
    ["routes/topic", {
      meta: ({ loaderData, params }: { loaderData: unknown; params: { topicId?: string } }) => {
        expect(loaderData).toEqual({ topic: { id: "sample" } });
        expect(params.topicId).toBe("sample");
        return [
          { title: "Topic title" },
          { name: "description", content: "Topic page" },
          { tagName: "link", rel: "canonical", href: "/en/topics/sample" },
        ];
      },
    }],
  ]);
}

beforeEach(() => {
  document.head.innerHTML = "<title>Fallback document</title>";
  document.documentElement.lang = "en";
  document.documentElement.dir = "ltr";
});

afterEach(() => {
  document.head.innerHTML = "";
});

describe("shared Framework root document mapping", () => {
  it("keeps the exact production locale resolution for raw and nested snapshots", () => {
    expect(rootDocumentLocale([])).toEqual({ lang: "en", dir: "ltr" });
    expect(rootDocumentLocale([{
      loaderData: { locale: { translationLocale: "he", direction: "rtl" } },
    }])).toEqual({ lang: "he", dir: "rtl" });
    expect(rootDocumentLocale([{
      loaderData: { translationLocale: "ru", direction: "ltr" },
    }])).toEqual({ lang: "ru", dir: "ltr" });
  });

  it("applies matched meta and links exports with child meta override, without duplicate head nodes", () => {
    const adapter = createPreviewDocumentAdapter(modules());
    const next = state("he", "rtl");
    adapter.sync(next);
    expect(document.documentElement.lang).toBe("he");
    expect(document.documentElement.dir).toBe("rtl");
    expect(document.title).toBe("Topic title");
    expect(document.querySelector('meta[name="description"]')?.getAttribute("content")).toBe("Topic page");
    expect(document.querySelector('meta[name="parent-only"]')).toBeNull();
    expect([...document.querySelectorAll('link[rel="stylesheet"]')].map((node) => node.getAttribute("href")))
      .toEqual(["/shared.css"]);
    expect(document.querySelector('link[rel="icon"]')?.getAttribute("href")).toBe("/favicon.ico");
    expect(document.querySelector('link[rel="canonical"]')?.getAttribute("href")).toBe("/en/topics/sample");

    adapter.sync(next);
    expect(document.querySelectorAll("[data-vico-preview-document]")).toHaveLength(4);
    adapter.dispose();
    expect(document.querySelectorAll("[data-vico-preview-document]")).toHaveLength(0);
    expect(document.title).toBe("Fallback document");
  });

  it("supplies React Router v8 loaderData to matched parent and current meta exports", () => {
    const productionStyle = modules();
    productionStyle.set("routes/topic", {
      meta: ({ loaderData, matches }: {
        loaderData: { topic: { id: string } };
        matches: Array<{ id: string; loaderData?: { locale?: { translationLocale: string } } }>;
      }) => {
        const locale = matches.find((match) => match.id === "routes/locale-boundary")?.loaderData?.locale?.translationLocale;
        expect(matches.find((match) => match.id === "routes/topic")?.loaderData)
          .toEqual(loaderData);
        return [{ title: locale + " · " + loaderData.topic.id }];
      },
    });
    createPreviewDocumentAdapter(productionStyle).sync(state("he", "rtl"));
    expect(document.title).toBe("he · sample");
  });

  it("defers loader-dependent metadata until initial success or failure, then follows ordinary navigation", async () => {
    let release!: (value: { heading: string }) => void;
    const pending = new Promise<{ heading: string }>(resolve => { release = resolve; });
    const sharedMeta = vi.fn(({ loaderData, error }: Parameters<MetaFunction>[0]) => [
      { title: error ? "Shared route error" : (loaderData as { heading: string }).heading },
    ]);
    const adapter = createPreviewDocumentAdapter(new Map([["sample", { meta: sharedMeta }]]));
    const router = createMemoryRouter([{
      id: "sample", path: "/:step", Component: () => null, ErrorBoundary: () => null,
      loader: ({ params }) => {
        if (params.step === "error") throw new Response("Missing", { status: 404 });
        return params.step === "initial" ? pending : { heading: "Next heading" };
      },
    }], { initialEntries: ["/initial"] });
    const stop = router.subscribe(state => adapter.sync(state));
    try {
      adapter.sync(router.state);
      expect(router.state.initialized).toBe(false);
      expect(sharedMeta).not.toHaveBeenCalled();
      expect(document.title).toBe("Fallback document");
      release({ heading: "Initial heading" });
      await vi.waitFor(() => expect(document.title).toBe("Initial heading"));
      await router.navigate("/next");
      expect(document.title).toBe("Next heading");
      await router.navigate("/error");
      expect(document.title).toBe("Shared route error");
      expect(router.state.errors?.sample).toBeDefined();
    } finally { release({ heading: "Initial heading" }); stop(); router.dispose(); adapter.dispose(); }
  });

  it("rejects unsupported metadata rather than treating malformed exports as valid", () => {
    const broken = modules();
    broken.set("routes/topic", { meta: () => ({ title: "not-an-array" }) });
    expect(() => createPreviewDocumentAdapter(broken).sync(state())).toThrow(/Invalid route meta export/);
  });

  it("evaluates typed shared meta progressively, including inherited parent metadata and an empty current meta", () => {
    const calls: string[][] = [];
    const shared: MetaFunction = ({ matches, error }) => {
      calls.push(matches.map(match => match.id));
      expect(error).toBeNull();
      expect(matches.at(-1)?.meta).toEqual([]);
      expect(matches.every(match => match.error === null)).toBe(true);
      return [...matches.flatMap(match => match.meta), { title: "Shared metadata" },
        { "script:ld+json": { "@type": "DiscussionForumPosting", headline: "Shared metadata" } }];
    };
    const current = modules();
    current.set("routes/topic", { meta: shared });
    current.set("root", { meta: (({ matches }) => {
      calls.push(matches.map(match => match.id));
      expect(matches[0]?.meta).toEqual([]);
      return [{ name: "parent", content: "inherited" }];
    }) satisfies MetaFunction });
    createPreviewDocumentAdapter(current).sync(state());
    expect(calls).toEqual([["root"], ["root", "routes/locale-boundary", "routes/topic"]]);
    expect(document.title).toBe("Shared metadata");
    expect(document.querySelector('meta[name="parent"]')?.getAttribute("content")).toBe("inherited");
    expect(JSON.parse(document.querySelector('script[type="application/ld+json"]')!.textContent!))
      .toEqual({ "@type": "DiscussionForumPosting", headline: "Shared metadata" });
  });

  it("limits meta and links to the error boundary and supplies the same error to its parents", () => {
    const current = modules();
    const error = new Error("Boundary failed");
    const snapshot = state();
    snapshot.errors = { "routes/locale-boundary": error };
    const rootMeta: MetaFunction = ({ matches, error: actual }) => {
      expect(actual).toBe(error);
      expect(matches.map(match => match.id)).toEqual(["root"]);
      expect(matches[0]?.error).toBe(error);
      return [{ title: "Error parent" }];
    };
    current.set("root", { meta: rootMeta });
    current.set("routes/locale-boundary", { meta: (({ matches, error: actual }) => {
      expect(actual).toBe(error);
      return [...matches.flatMap(match => match.meta), { name: "error", content: "boundary" }];
    }) satisfies MetaFunction });
    current.set("routes/topic", { meta: () => { throw new Error("Unrendered route meta ran"); },
      links: () => { throw new Error("Unrendered route links ran"); } });
    createPreviewDocumentAdapter(current).sync(snapshot);
    expect(document.title).toBe("Error parent");
    expect(document.querySelector('meta[name="error"]')?.getAttribute("content")).toBe("boundary");
  });

  it("accepts an undefined MetaFunction result as empty metadata", () => {
    const current = modules();
    current.set("routes/topic", { meta: (() => undefined) satisfies MetaFunction });
    createPreviewDocumentAdapter(current).sync(state());
    expect(document.title).toBe("Fallback document");
    expect(document.querySelector('meta[name="parent-only"]')).toBeNull();
  });
});
