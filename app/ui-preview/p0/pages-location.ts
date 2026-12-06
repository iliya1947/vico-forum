import { createPath, matchRoutes, type createMemoryRouter, type RouteObject, type To } from "react-router";
import { installBrowserAddress } from "../../browser-address";
import { isPagesArtifactPath, type createPagesAddressCodec } from "./pages-address";

type DataRouter = ReturnType<typeof createMemoryRouter>;
type Host = Window & typeof globalThis;
type PagesCodec = ReturnType<typeof createPagesAddressCodec>;

/** Resolve authored URLs against the virtual document, then use the real route tree. */
export function previewScreenLinkHref(href: string, address: URL, routes: RouteObject[], toHref: (path: string) => string, artifactBase?: URL) {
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
  const notFoundDocument = leaf?.id === "routes/not-found";
  if (!concreteMatch && artifactBase && isPagesArtifactPath(new URL(href, artifactBase), artifactBase)) return href;
  if (!concreteMatch && !notFoundDocument && /\/[^/]+\.[^/.]+$/u.test(target.pathname)) return href;
  // Loader-only navigation aliases declare their document intent in the shared
  // module handle. Neither an absent component nor an ErrorBoundary identifies
  // a file/resource route reliably; do not infer intent from a URL or handler.
  const handle: unknown = leaf?.handle;
  const documentNavigation = !!handle && typeof handle === "object"
    && "documentNavigation" in handle && handle.documentNavigation === true;
  // The locale catch-all intentionally renders the forum error document by
  // throwing a 404 from its loader, without a success component. Resource
  // routes can have ErrorBoundaries too, so admit only this document route.
  if (target.pathname !== "/" && !leaf?.Component && leaf?.element == null
    && !documentNavigation && !notFoundDocument) return href;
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
  const artifactBase = new URL(host.document.baseURI);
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
    linkHref: href => previewScreenLinkHref(href, readAddress(), router.routes, codec.href, artifactBase),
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
  type ScrollLocation = { key: string; state?: unknown };
  let pendingPop: { token: object; scrollKey: string } | undefined;
  const matchingPop = (location: ScrollLocation) => pendingPop && location.state === pendingPop.token
    ? pendingPop
    : undefined;
  const scrollKey = (location: ScrollLocation) => {
    let key = scrollKeys.get(location.key);
    if (!key) {
      key = matchingPop(location)?.scrollKey ?? host.crypto.randomUUID();
      scrollKeys.set(location.key, key);
    }
    return key;
  };
  const scrollState = (key: string) => ({ ...host.history.state, [scrollField]: key });
  let lastVirtualPath = createPath(router.state.location);
  let lastRouterKey = router.state.location.key;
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
    const restored = matchingPop(state.location);
    const key = scrollKey(state.location);
    // A POP may already have displaced the browser address even though the
    // router is still on the previous route. Use its last published address
    // for a same-path ordinary commit, without reviving any scrubbed proof.
    const destination = changedPath ? current : createPath(visible);
    const displaced = !restored && !changedPath && createPath(readAddress()) !== destination;
    lastVirtualPath = current;
    lastRouterKey = state.location.key;
    pendingPop = undefined;
    if (!changedPath && !displaced) {
      host.history.replaceState(scrollState(key), "");
      if (restored) notifyAddressChange();
      return;
    }
    const nextUrl = codec.href(destination);
    if (!restored && state.historyAction === "PUSH") {
      host.history.pushState({ [scrollField]: key }, "", nextUrl);
    } else {
      host.history.replaceState(scrollState(key), "", nextUrl);
    }
    notifyAddressChange();
    // Navigation diagnostics never include authored locations or caught errors.
    console.info("P0_PAGES_HISTORY", state.historyAction);
  });

  const onPop = () => {
    let target: string;
    try {
      const publicUrl = new URL(host.location.href);
      target = codec.fromUrl(publicUrl);
      if (publicUrl.hash) host.history.replaceState(host.history.state, "", codec.href(target));
    } catch {
      console.error("P0_PAGES_INVALID_HISTORY");
      return;
    }
    const targetScrollKey = historyScrollKey();
    if (target === lastVirtualPath && !pendingPop
      && targetScrollKey === scrollKeys.get(lastRouterKey)) {
      notifyAddressChange();
      return;
    }
    // Router location state carries an opaque token. A fast ordinary commit
    // may arrive before the canceled POP promise settles, but cannot own it.
    const pop = { token: {}, scrollKey: targetScrollKey };
    pendingPop = pop;
    void router.navigate(target, { replace: true, state: pop.token }).finally(() => {
      if (disposed || pendingPop !== pop) return;
      pendingPop = undefined;
      console.info("P0_PAGES_POP");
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
      pendingPop = undefined;
      unsubscribe();
      host.removeEventListener("popstate", onPop);
      host.removeEventListener("hashchange", onNativeHash);
      hashListeners.clear();
      restoreBrowserAddress();
      if (router.createHref !== originalCreateHref) router.createHref = originalCreateHref;
    },
  };
}
