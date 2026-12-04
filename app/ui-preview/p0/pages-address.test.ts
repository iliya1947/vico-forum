// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { createMemoryRouter, Link, RouterProvider } from "react-router";
import { createElement } from "react";
import { createPagesAddressCodec } from "./pages-address";
import { parseP3Bootstrap } from "../p3/scenarios";
import { installPagesLocationAdapter } from "./pages-location";
import { browserAddress } from "../../browser-address";
import { takeCredentialProof } from "../../auth/credential-recovery-client";

const id = { actor: "p0-preview-user", scenario: "default", initialPath: "/en/topics/p0-preview-topic" };

beforeEach(() => {
  window.history.replaceState(null, "", "/preview-sandbox/");
});
afterEach(() => {
  window.history.replaceState(null, "", "/preview-sandbox/");
});

describe("shared Pages bootstrap URL codec", () => {
  it("derives arbitrary project base and round trips virtual query/hash and identity", () => {
    const codec = createPagesAddressCodec(new URL("https://pages.invalid/custom-project/"), id);
    const virtual = "/he/topics/topic-1?sort=new&filter=%2F#post-42";
    const href = codec.href(virtual);
    expect(href.startsWith("/custom-project/?embed=1&")).toBe(true);
    expect(codec.fromUrl(new URL(href, "https://pages.invalid"))).toBe(virtual);
    expect(codec.base).toBe("/custom-project/");
    const root = createPagesAddressCodec(new URL("https://pages.invalid/"), id);
    expect(root.base).toBe("/");
    expect(root.fromUrl(new URL("https://pages.invalid/"))).toBe("/en/topics/p0-preview-topic");
  });

  it("rejects foreign base, malformed/duplicate identity and protocol-relative paths", () => {
    const codec = createPagesAddressCodec(new URL("https://pages.invalid/preview/"), id);
    expect(() => codec.href("//outside.invalid/topic")).toThrow(/Invalid preview virtual path/);
    expect(() => codec.href("/topic\nmore")).toThrow(/Invalid preview virtual path/);
    expect(() => codec.fromUrl(new URL("https://pages.invalid/elsewhere/"))).toThrow(/outside hosted/);
    expect(() => codec.fromUrl(new URL("https://pages.invalid/preview/?embed=1&path=%2Ftopic&actor=not-user&scenario=default")))
      .toThrow(/Invalid preview bootstrap/);
    const dup = new URL(codec.href("/en/topics/p0-preview-topic"), "https://pages.invalid");
    dup.searchParams.append("path", "/elsewhere");
    expect(() => codec.fromUrl(dup)).toThrow(/fields/);
    expect(() => codec.fromUrl(new URL("https://pages.invalid/preview/?embed=1&path=%2F%2Fevil.test&actor=p0-preview-user&scenario=default")))
      .toThrow(/Invalid preview virtual path/);
  });

  it("carries the loaded bundle key through saved URLs and replaces an older key without changing route identity", () => {
    const base = new URL("https://pages.invalid/custom-project/");
    const path = "/he/topics/t?filter=%2F#post-42";
    const old = createPagesAddressCodec(base, id, "index-previous.js");
    const saved = new URL(old.href(path), base);
    const current = createPagesAddressCodec(saved, id, "index-current.js");
    expect(current.fromUrl(saved)).toBe(path);
    const next = new URL(current.href(current.fromUrl(saved)), base);
    expect(Object.fromEntries(next.searchParams)).toEqual({
      embed: "1", path, actor: id.actor, scenario: id.scenario, build: "index-current.js",
    });
    const inherited = createPagesAddressCodec(next, id);
    expect(new URL(inherited.href(path), base).searchParams.get("build")).toBe("index-current.js");
    saved.searchParams.delete("build");
    expect(current.fromUrl(saved)).toBe(path); // Existing build-less shared URLs remain readable.
    expect(new URL(current.href(current.fromUrl(saved)), base).searchParams.get("build")).toBe("index-current.js");
    saved.searchParams.append("build", "index-previous.js");
    saved.searchParams.append("build", "index-previous.js");
    expect(() => current.fromUrl(saved)).toThrow(/fields/);
    saved.searchParams.delete("build");
    saved.searchParams.set("extra", "unknown");
    expect(() => current.fromUrl(saved)).toThrow(/fields/);
  });

  it.each(["", "https://elsewhere.invalid/asset.js", "../entry.js", "entry/name.js", "bad\nkey", "שלום", "x".repeat(129)])(
    "rejects malformed cache keys even when the loaded bundle has its own valid key: %j", (key) => {
      const base = new URL("https://pages.invalid/project/");
      expect(() => createPagesAddressCodec(base, id, key)).toThrow(/build cache key/);
      const current = createPagesAddressCodec(base, id, "index-current.js");
      const input = new URL(current.href("/en"), base);
      input.searchParams.set("build", key);
      expect(() => current.fromUrl(input)).toThrow(/build cache key/);
    },
  );
});

describe("React Router public createHref seam", () => {
  it("renders a real relative Link as a Pages href and leaves router matching virtual", async () => {
    const codec = createPagesAddressCodec(new URL(window.location.href), id, "index-current.js");
    const router = createMemoryRouter([{
      path: "/en/topics/:topicId",
      Component: () => createElement(Link, { to: "." }, "same topic"),
    }], {
      initialEntries: ["/en/topics/p0-preview-topic?state=x"],
    });
    const adapter = installPagesLocationAdapter(router, { codec });
    try {
      render(createElement(RouterProvider, { router }));
      const link = await screen.findByRole("link", { name: "same topic" });
      const url = new URL(link.getAttribute("href")!, window.location.origin);
      expect(url.pathname).toBe("/preview-sandbox/");
      expect(url.searchParams.get("path")).toBe("/en/topics/p0-preview-topic");
      expect(url.searchParams.get("actor")).toBe("p0-preview-user");
      expect(url.searchParams.get("build")).toBe("index-current.js");
      expect(router.state.location.pathname).toBe("/en/topics/p0-preview-topic");
      expect(window.location.pathname).toBe("/preview-sandbox/");
    } finally {
      adapter.dispose();
      router.dispose();
    }
  });
});

describe("shared native browser address port", () => {
  it("decodes a native anchor without losing bootstrap identity", () => {
    const codec = createPagesAddressCodec(new URL("https://pages.invalid/project/"), id, "index-current.js");
    const outer = new URL(codec.href("/en/topics/t?sort=new#old"), "https://pages.invalid");
    outer.hash = "#post-42";
    expect(codec.fromUrl(outer)).toBe("/en/topics/t?sort=new#post-42");
    const canonical = new URL(codec.href(codec.fromUrl(outer)), outer.origin);
    expect(canonical.hash).toBe("");
    expect(canonical.searchParams.get("actor")).toBe(id.actor);
    expect(canonical.searchParams.get("build")).toBe("index-current.js");
    expect(canonical.searchParams.get("path")).toBe("/en/topics/t?sort=new#post-42");
  });

  it("captures and scrubs synthetic proof fragments without revalidation, observes later same-route changes, and restores production defaults", async () => {
    const codec = createPagesAddressCodec(new URL(window.location.href), id, "index-current.js");
    const initial = "/en/reset-password?returnTo=%2Fen#token=synthetic-one";
    const router = createMemoryRouter([{ path: "/en/reset-password" }], { initialEntries: [initial] });
    const reported: string[] = [];
    const adapter = installPagesLocationAdapter(router, { codec,
      onAddressChange: () => reported.push(codec.fromUrl(new URL(window.location.href))),
    });
    const port = browserAddress();
    let changes = 0;
    const stop = port.observeHashChange(() => { changes += 1; });
    try {
      expect(port.read().hash).toBe("#token=synthetic-one");
      expect(takeCredentialProof()).toBe("synthetic-one");
      expect(port.read().hash).toBe("");
      expect(new URL(window.location.href).searchParams.get("build")).toBe("index-current.js");
      expect(port.read().searchParams.has("build")).toBe(false);
      expect(router.state.location.hash).toBe("#token=synthetic-one");
      expect(reported).toEqual(["/en/reset-password?returnTo=%2Fen"]);
      // Subsequent router publications must read the canonical public URL,
      // not the stale location hash kept for native replaceState semantics.
      await router.navigate(initial, { replace: true });
      expect(codec.fromUrl(new URL(window.location.href))).toBe("/en/reset-password?returnTo=%2Fen");
      expect(takeCredentialProof()).toBeNull();
      expect(changes).toBe(0);
      expect(codec.fromUrl(new URL(port.href("/en/sign-in?returnTo=%2Fen"), window.location.origin)))
        .toBe("/en/sign-in?returnTo=%2Fen");
      await router.navigate("/en/reset-password?returnTo=%2Fen#token=synthetic-two");
      expect(changes).toBe(1);
      expect(takeCredentialProof()).toBe("synthetic-two");
      expect(port.read().hash).toBe("");
      expect(changes).toBe(1);
      expect(reported).toContain("/en/reset-password?returnTo=%2Fen#token=synthetic-two");
      expect(reported.at(-1)).toBe("/en/reset-password?returnTo=%2Fen");
      stop();
      await router.navigate("/en/reset-password?returnTo=%2Fen#token=synthetic-three");
      expect(changes).toBe(1);
    } finally {
      stop();
      adapter.dispose();
      router.dispose();
    }
    expect(browserAddress().href("/en/sign-in")).toBe("/en/sign-in");
    expect(browserAddress().read().href).toBe(window.location.href);
  });
});

describe("canonical entry bootstrap and authored links", () => {
  it("validates share and embedded input before normalizing any fields", () => {
    const base = "https://pages.invalid/project/";
    const path = "/ru?view=list#forum-content";
    const url = new URL(base + "?" + new URLSearchParams({path, actor:"member", scenario:"baseline", build:"old.js"}));
    const share = parseP3Bootstrap(url,"current.js");
    expect(share.embedded).toBe(false);
    expect(share.path).toBe(path);
    expect(share.codec.buildKey).toBe("current.js");
    url.searchParams.delete("build");
    expect(parseP3Bootstrap(url,"current.js").path).toBe(path);
    url.searchParams.append("embed","0");
    url.searchParams.append("embed","1");
    expect(() => parseP3Bootstrap(url,"current.js")).toThrow(/fields/);
    url.searchParams.delete("embed");
    url.searchParams.set("embed","1");
    expect(parseP3Bootstrap(url,"current.js").embedded).toBe(true);
    url.searchParams.append("build","old.js");
    url.searchParams.append("build","old.js");
    expect(() => parseP3Bootstrap(url,"current.js")).toThrow(/fields/);
  });

  it("maps only actual screen routes, leaving assets and resource/download links alone", () => {
    const codec = createPagesAddressCodec(new URL(window.location.href), id);
    const router = createMemoryRouter([
      { path:":locale", Component:() => null, children:[
        { index:true, Component:() => null },
        { path:"topics/:id", Component:() => null },
        { path:"search", Component:() => null },
        { path:"download/:id", loader:() => new Response("bytes") },
        { path:"*", loader:() => new Response(null,{status:404}) },
      ] },
    ], { initialEntries:["/en/topics/t"] });
    const pages = installPagesLocationAdapter(router,{codec});
    try {
      const port = browserAddress();
      const path = "/en/search?q=retry#forum-content";
      expect(codec.fromUrl(new URL(port.linkHref(path),window.location.origin))).toBe(path);
      expect(codec.fromUrl(new URL(port.linkHref("../search?q=retry"),window.location.origin))).toBe("/en/search?q=retry");
      expect(port.linkHref("/en/download/a")).toBe("/en/download/a");
      expect(port.linkHref("/asset.txt")).toBe("/asset.txt");
      expect(port.linkHref("https://example.org/en/search")).toBe("https://example.org/en/search");
      expect(port.linkHref("mailto:example@example.org")).toBe("mailto:example@example.org");
    } finally { pages.dispose();router.dispose(); }
  });
});
