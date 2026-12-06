import type { createMemoryRouter, MetaFunction } from "react-router";
import { rootDocumentLocale } from "../../root-document";

type RouterState = ReturnType<typeof createMemoryRouter>["state"];
type RouteModule = Record<string, unknown>;
type HeadTag = "meta" | "link" | "script";
const HEAD_OWNER = "data-vico-preview-document";

/**
 * The Framework Layout owns html/head/body. Embedded Vite already has those
 * nodes: apply shared root locale data and actual route meta/links exports here,
 * without mounting a second document or running Framework Scripts/hydration.
 */
export function createPreviewDocumentAdapter(
  modules: ReadonlyMap<string, RouteModule>,
  doc: Document = document,
) {
  const initialTitle = doc.title;
  const html = doc.documentElement;
  const snapshot = () => {
    const titleNode = doc.head.querySelector("title");
    return { lang: html.getAttribute("lang"), dir: html.getAttribute("dir"),
      titleNode, titleText: titleNode?.textContent ?? "" };
  };
  type Snapshot = ReturnType<typeof snapshot>;
  let original: Snapshot | undefined;
  let owned: Element[] = [];
  let appliedTitle: HTMLTitleElement | null = null;
  let disposed = false;

  function restore(previous: Snapshot, titleNode: HTMLTitleElement | null) {
    for (const attribute of ["lang", "dir"] as const) {
      const value = previous[attribute];
      if (value === null) html.removeAttribute(attribute);
      else html.setAttribute(attribute, value);
    }
    if (previous.titleNode && previous.titleNode === titleNode) titleNode.textContent = previous.titleText;
    else if (!previous.titleNode) titleNode?.remove();
  }

  function makeHeadElement(tag: HeadTag, descriptor: Record<string, unknown>) {
    const node = doc.createElement(tag);
    node.setAttribute(HEAD_OWNER, "");
    for (const [key, value] of Object.entries(descriptor)) {
      if (key === "tagName" || key === "title" || key === "script:ld+json") continue;
      if (value === undefined || value === null) continue;
      if (typeof value !== "string" && typeof value !== "number" && typeof value !== "boolean") {
        throw new TypeError("Unsupported route document attribute: " + key);
      }
      node.setAttribute(key === "charSet" ? "charset" : key, String(value));
    }
    return node;
  }

  function descriptors(raw: unknown, exportName: string): Record<string, unknown>[] {
    if (!Array.isArray(raw) || raw.some((item) => !item || typeof item !== "object" || Array.isArray(item))) {
      throw new TypeError("Invalid route " + exportName + " export");
    }
    return raw as Record<string, unknown>[];
  }

  function sync(state: RouterState) {
    // Initial loaders may be asynchronous. Framework meta belongs to the
    // committed route data/error snapshot, not the initial empty loaderData.
    if (disposed || !state.initialized) return;
    const matches = state.matches.map((match) => ({
      loaderData: state.loaderData[match.route.id],
    }));
    const locale = rootDocumentLocale(matches);
    // Framework Meta/Links stop at the rendered error boundary. Every meta
    // function sees processed parents and its own initially empty meta field.
    const errors = state.errors;
    const activeMatches = errors
      ? state.matches.slice(0, state.matches.findIndex(match => errors[match.route.id] !== undefined) + 1)
      : state.matches;
    const error = errors?.[activeMatches.at(-1)?.route.id ?? ""] ?? null;
    const metaMatches: Parameters<MetaFunction>[0]["matches"] = [];
    let meta: Record<string, unknown>[] = [];
    const links: Record<string, unknown>[] = [];
    for (const match of activeMatches) {
      const module = modules.get(match.route.id);
      if (!module) throw new Error("Document adapter missing matched module: " + match.route.id);
      if (module.links !== undefined) {
        if (typeof module.links !== "function") throw new TypeError("Invalid route links export");
        links.push(...descriptors(module.links(), "links"));
      }
      const metaMatch: (typeof metaMatches)[number] = {
        id: match.route.id, pathname: match.pathname, params: match.params,
        loaderData: state.loaderData[match.route.id], handle: match.route.handle, error, meta: [],
      };
      metaMatches.push(metaMatch);
      let routeMeta = [...meta];
      if (module.meta !== undefined) {
        if (typeof module.meta !== "function") throw new TypeError("Invalid route meta export");
        routeMeta = descriptors(module.meta({
          loaderData: state.loaderData[match.route.id],
          params: match.params,
          location: state.location,
          matches: metaMatches,
          error,
        }) ?? [], "meta");
      }
      metaMatch.meta = routeMeta;
      meta = [...routeMeta];
    }

    const created: Element[] = [];
    let title = initialTitle;
    for (const descriptor of meta) {
      if (Object.hasOwn(descriptor, "title")) {
        if (typeof descriptor.title !== "string") throw new TypeError("Invalid route title");
        title = descriptor.title;
      } else if (Object.hasOwn(descriptor, "script:ld+json")) {
        const script = makeHeadElement("script", { type: "application/ld+json" });
        script.textContent = JSON.stringify(descriptor["script:ld+json"]);
        created.push(script);
      } else {
        const tag = descriptor.tagName === "link" ? "link" : "meta";
        created.push(makeHeadElement(tag, descriptor));
      }
    }
    for (const descriptor of links) {
      created.push(makeHeadElement("link", descriptor));
    }

    // Stage metadata off-document; keep the last applied head until the
    // new locale, title and nodes have all been committed.
    const previous = snapshot();
    const fragment = doc.createDocumentFragment();
    fragment.append(...created);
    try {
      doc.head.appendChild(fragment);
      html.setAttribute("lang", locale.lang);
      html.setAttribute("dir", locale.dir);
      doc.title = title;
    } catch (error) {
      for (const node of created) node.remove();
      restore(previous, doc.head.querySelector("title"));
      throw error;
    }

    for (const node of owned) node.remove();
    owned = created;
    appliedTitle = doc.head.querySelector("title");
    original ??= previous;
  }

  function dispose() {
    if (disposed) return;
    disposed = true;
    for (const node of owned) node.remove();
    owned = [];
    if (original) restore(original, appliedTitle);
  }

  return { sync, dispose };
}
