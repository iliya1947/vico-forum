import { createPath, matchRoutes, type createMemoryRouter, type RouteObject, type To } from "react-router";
import { installBrowserAddress } from "../../browser-address";
import type { createPagesAddressCodec } from "./pages-address";

type DataRouter = ReturnType<typeof createMemoryRouter>;
type Host = Window & typeof globalThis;
type PagesCodec = ReturnType<typeof createPagesAddressCodec>;

/** Resolve authored URLs against the virtual document, then use the real route tree. */
export function previewScreenLinkHref(href: string, address: URL, routes: RouteObject[], toHref: (path: string) => string) {
  if (!href || href.startsWith("//") || href.includes("\\")
    || [...href].some(char => char.charCodeAt(0) < 32 || char.charCodeAt(0) === 127)) return href;
  let target: URL;
  try { target = new URL(href, address); } catch { return href; }
  if (target.origin !== address.origin || !["http:", "https:"].includes(target.protocol)) return href;
  const matches = matchRoutes(routes, target.pathname);
  const leaf = matches?.at(-1)?.route;
  // A bare filename can match the generic locale + home index. Preserve
  // native file URLs unless a literal application route segment matched.
  const concreteMatch = matches?.some(({ route }) => route.path?.split("/").some(part =>
    part !== "" && part !== "*" && !part.startsWith(":")));
  if (!concreteMatch && /\/[^/]+\.[^/.]+$/u.test(target.pathname)) return href;
  // Loader-only navigation aliases declare their document intent in the shared
  // module handle. Neither an absent component nor an ErrorBoundary identifies
  // a file/resource route reliably; do not infer intent from a URL or handler.
  const handle: unknown = leaf?.handle;
  const documentNavigation = !!handle && typeof handle === "object"
    && "documentNavigation" in handle && handle.documentNavigation === true;
  if (target.pathname !== "/" && !leaf?.Component && leaf?.element == null
    && !documentNavigation) return href;
  return toHref(target.pathname + target.search + target.hash);
}

/**
 * Keep Data Router actions, loaders, matching and navigation on virtual URLs.
 * Only public Link href + outer browser history use the Pages bootstrap codec.
 */
export function installPagesLocationAdapter(
  router: DataRouter,
  options: { codec: PagesCodec; host?: Host; onAddressChange?: () => void },
) {
  const host = options.host ?? window;
  const codec = options.codec;
  codec.fromUrl(new URL(host.location.href));
  const originalCreateHref = router.createHref;
  const readAddress = () => new URL(codec.fromUrl(new URL(host.location.href)), host.location.origin);
  const hashListeners = new Set<() => void>();
  let visible = readAddress();
  const notifyAddressChange = () => {
    const next = readAddress();
    const previous = visible;
    visible = next;
    // A different route mounts its own component, which reads the new URL.
    // A hash change on the same route must reach its existing native listener.
    if (previous.pathname === next.pathname && previous.hash !== next.hash) {
      for (const listener of [...hashListeners]) listener();
    }
    if (previous.href !== next.href) options.onAddressChange?.();
  };
  const restoreBrowserAddress = installBrowserAddress({
    read: readAddress,
    href: (path) => codec.href(path),
    linkHref: href => previewScreenLinkHref(href, readAddress(), router.routes, codec.href),
    replace(path) {
      host.history.replaceState(host.history.state, "", codec.href(path));
      // As with native replaceState, scrubbing a proof is not a hash event.
      visible = readAddress();
      options.onAddressChange?.();
    },
    observeHashChange(listener) {
      hashListeners.add(listener);
      return () => { hashListeners.delete(listener); };
    },
  });

  // The Data Router has its own location keys, but browser POP is translated
  // into a virtual replace navigation. Map those keys to the actual public
  // history entries so React Router can restore their independent positions.
  const scrollField = "vicoPreviewScrollEntry";
  const historyScrollKey = () => {
    const value: unknown = host.history.state?.[scrollField];
    return typeof value === "string" ? value : host.crypto.randomUUID();
  };
  const scrollKeys = new Map<string, string>();
  const initialScrollKey = router.state.location.hash ? host.crypto.randomUUID() : historyScrollKey();
  scrollKeys.set(router.state.location.key, initialScrollKey);
  let browserScrollKey: string | undefined;
  const scrollKey = (location: { key: string }) => {
    let key = scrollKeys.get(location.key);
    if (!key) {
      key = browserScrollKey ?? host.crypto.randomUUID();
      scrollKeys.set(location.key, key);
    }
    return key;
  };
  const scrollState = (key: string) => ({ ...host.history.state, [scrollField]: key });
  let lastVirtualPath = createPath(router.state.location);
  let lastRouterKey = router.state.location.key;
  let restoringFromBrowser = false;
  let browserNavigation = 0;
  let disposed = false;

  try {
    host.history.replaceState(scrollState(initialScrollKey), "", codec.href(lastVirtualPath));
    visible = readAddress();
  } catch (error) {
    restoreBrowserAddress();
    throw error;
  }
  // Link (including relative Link) gets a shareable Pages href, while to/navigate
  // remain the original virtual targets that React Router resolves internally.
  router.createHref = (to: To) => codec.href(to);

  const unsubscribe = router.subscribe((state) => {
    if (disposed || !state.initialized || state.navigation.state !== "idle") return;
    const current = createPath(state.location);
    if (current === lastVirtualPath && state.location.key === lastRouterKey) return;
    const changedPath = current !== lastVirtualPath;
    lastVirtualPath = current;
    lastRouterKey = state.location.key;
    const key = scrollKey(state.location);
    if (!changedPath) {
      // Do not reintroduce a scrubbed credential proof when a same-path
      // navigation changes only the Data Router location key.
      host.history.replaceState(scrollState(key), "");
      return;
    }
    const nextUrl = codec.href(current);
    if (restoringFromBrowser) {
      host.history.replaceState(scrollState(key), "", nextUrl);
      notifyAddressChange();
      return;
    }
    if (state.historyAction === "PUSH" && changedPath) {
      host.history.pushState({ [scrollField]: key }, "", nextUrl);
    } else {
      host.history.replaceState(scrollState(key), "", nextUrl);
    }
    notifyAddressChange();
    console.info("P0_PAGES_HISTORY", state.historyAction, current);
  });

  const onPop = () => {
    let target: string;
    try {
      const publicUrl = new URL(host.location.href);
      target = codec.fromUrl(publicUrl);
      if (publicUrl.hash) host.history.replaceState(host.history.state, "", codec.href(target));
    } catch (error) {
      console.error("P0_PAGES_INVALID_HISTORY", error);
      return;
    }
    if (target === lastVirtualPath && !restoringFromBrowser) {
      notifyAddressChange();
      return;
    }
    restoringFromBrowser = true;
    const navigation = ++browserNavigation;
    browserScrollKey = historyScrollKey();
    void router.navigate(target, { replace: true }).finally(() => {
      if (disposed || navigation !== browserNavigation) return;
      restoringFromBrowser = false;
      browserScrollKey = undefined;
      console.info("P0_PAGES_POP", target);
    });
  };
  const onNativeHash = () => {
    if (host.location.hash) onPop();
  };
  host.addEventListener("popstate", onPop);
  host.addEventListener("hashchange", onNativeHash);

  return {
    codec,
    scrollKey,
    dispose() {
      if (disposed) return;
      disposed = true;
      unsubscribe();
      host.removeEventListener("popstate", onPop);
      host.removeEventListener("hashchange", onNativeHash);
      hashListeners.clear();
      restoreBrowserAddress();
      if (router.createHref !== originalCreateHref) router.createHref = originalCreateHref;
    },
  };
}
