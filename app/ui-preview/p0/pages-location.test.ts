// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createMemoryRouter, createPath, redirect } from "react-router";
import { createPagesAddressCodec } from "./pages-address";
import { installPagesLocationAdapter, previewScreenLinkHref } from "./pages-location";

const identity = { actor: "p0-preview-user", scenario: "default", initialPath: "/a#first" };
beforeEach(() => window.history.replaceState(null, "", "/preview-sandbox/"));

describe("Pages application entries and concurrent browser history", () => {
  it("encodes guarded loader-only navigation entries and preserves native resources", () => {
    const codec = createPagesAddressCodec(new URL(window.location.href), identity);
    const router = createMemoryRouter([
      { path: "/a", Component: () => null },
      { path: "/alias/:id", loader: () => redirect("/a"), handle: { documentNavigation: true } },
      { path: "/files/:id", loader: () => new Response("bytes"), ErrorBoundary: () => null },
    ], { initialEntries: ["/a"] });
    try {
      const address = new URL("/a", window.location.origin);
      const path = "/alias/item?edit=1#post-item";
      const href = previewScreenLinkHref(path, address, router.routes, codec.href);
      expect(new URL(href, address).pathname).toBe("/preview-sandbox/");
      expect(codec.fromUrl(new URL(href, address))).toBe(path);
      for (const native of ["/files/item", "/asset.txt", "https://external.test/alias/item", "mailto:user@example.org"]) {
        expect(previewScreenLinkHref(native, address, router.routes, codec.href)).toBe(native);
      }
    } finally { router.dispose(); }
  });

  it.each(["back", "forward"] as const)("honors the latest %s while a previous browser POP is loading", async direction => {
    const codec = createPagesAddressCodec(new URL(window.location.href), identity);
    let release!: (value: string) => void;
    const pending = new Promise<string>(resolve => { release = resolve; });
    const entered = vi.fn();
    let delayed = false;
    const router = createMemoryRouter([
      { path: "/a", loader: () => "a" },
      { path: "/b", loader: () => { if (!delayed) return "b"; entered(); return pending; } },
      { path: "/c", loader: () => "c" },
    ], { initialEntries: ["/a#first"] });
    await vi.waitFor(() => expect(router.state.initialized).toBe(true));
    const pages = installPagesLocationAdapter(router, { codec });
    try {
      const firstKey = pages.scrollKey(router.state.location);
      await router.navigate("/b?view=second#middle");
      const middleKey = pages.scrollKey(router.state.location);
      await router.navigate("/c#last");
      const lastKey = pages.scrollKey(router.state.location);
      const entries = window.history.length;
      delayed = true;
      window.history.back();
      await vi.waitFor(() => expect(entered).toHaveBeenCalledOnce());
      window.history[direction]();
      const expected = direction === "back" ? "/a#first" : "/c#last";
      await vi.waitFor(() => expect(codec.fromUrl(new URL(window.location.href))).toBe(expected));
      release("b");
      await vi.waitFor(() => expect(router.state.navigation.state).toBe("idle"));
      expect(createPath(router.state.location)).toBe(expected);
      expect(codec.fromUrl(new URL(window.location.href))).toBe(expected);
      expect(pages.scrollKey(router.state.location)).toBe(direction === "back" ? firstKey : lastKey);
      expect(window.history.length).toBe(entries);

      // The pending transition must not corrupt either neighboring entry.
      delayed = false;
      window.history[direction === "back" ? "forward" : "back"]();
      await vi.waitFor(() => expect(createPath(router.state.location)).toBe("/b?view=second#middle"));
      expect(codec.fromUrl(new URL(window.location.href))).toBe("/b?view=second#middle");
      expect(pages.scrollKey(router.state.location)).toBe(middleKey);
    } finally { release("b"); pages.dispose(); router.dispose(); }
  });
});
