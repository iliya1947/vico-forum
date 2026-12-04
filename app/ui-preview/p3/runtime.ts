import { createElement, Fragment } from "react";
import { readThemePreference, setThemePreference, subscribeThemePreference } from "../../theme";
import { validatePreviewVirtualPath } from "../p0/pages-address";
import { installProviderNavigation } from "../../auth/provider-navigation";
import { completeLocalProviderNavigation } from "./provider-navigation";
import { createRoot } from "react-dom/client";
import { createMemoryRouter, RouterContextProvider, RouterProvider, ScrollRestoration } from "react-router";
import { AttachmentUrlProvider } from "../../forum/attachment-url";
import { ResourceDownloadProvider } from "../../forum/resource-download-link";
import { createP3ResourceDownload } from "./resource-download";
import { importRoute, routeManifest } from "virtual:vico-ui-preview-routes";
import { createPreviewResourceRoutes, createPreviewScreenAdapter } from "../p0/route-adapter";
import { createPreviewDocumentAdapter } from "../p0/document";
import { installPagesLocationAdapter } from "../p0/pages-location";
import { createPreviewAttachmentUrls } from "../p0/attachment-urls";
import type { installPreviewResourceTransport } from "../p0/resource-transport";
import { createP2AuthSessionFlow } from "../p2/session-context";
import { createP2RawBaseline } from "../p2/raw-baseline";
import { attachP3RequestLifecycle } from "./request-lifecycle";
import { parseP3Bootstrap } from "./scenarios";
import { previewBuildKey } from "../build-key";
import { createPreviewRecoveryInbox } from "./preview-mail";

type Transport = ReturnType<typeof installPreviewResourceTransport>;
function ids(route: typeof routeManifest): string[] {
  return [route.id, ...(route.children ?? []).flatMap(ids)];
}

/** Browser runtime and resource dispatcher share one P2 controller and
 * one generated tree of original modules. */
export async function mountP3Runtime(mount: HTMLElement, transport: Transport, signal?: AbortSignal) {
  const url = new URL(window.location.href);
  const { actor, options, codec, path: initialPath } = parseP3Bootstrap(url, previewBuildKey());
  const inbox = createPreviewRecoveryInbox(url.origin);
  let disposed = false;
  const publishInbox = () => {
    if (!disposed && window.parent !== window) {
      window.parent.postMessage({ type: "vico-preview-recovery-mail", messages: inbox.list() }, url.origin);
    }
  };
  const flow = createP2AuthSessionFlow(createP2RawBaseline(new Date()), actor,
    options.google, options.complaint, options.localization, { ...options.profile, deferGoogleRedirect:true },
    input => { if (!disposed && inbox.accept(input)) publishInbox(); });
  const modules = new Map<string, Record<string, unknown>>();
  for (const id of ids(routeManifest)) modules.set(id, await importRoute(id));
  signal?.throwIfAborted();
  const screen = createPreviewScreenAdapter(routeManifest, modules, true, () => url.origin);
  const routes = attachP3RequestLifecycle(screen.routes, flow, url.origin);
  const attachmentUrls = createPreviewAttachmentUrls(flow.readAttachmentAsset);
  const resourceDownload = createP3ResourceDownload(url.origin, {
    fetch: (input,init) => window.fetch(input,init),
    createObjectURL: blob => URL.createObjectURL(blob),
    revokeObjectURL: value => URL.revokeObjectURL(value),
    save(value,fileName) {
      const link = document.createElement("a");
      link.href = value;
      link.download = fileName;
      document.body.appendChild(link);
      try { link.click(); } finally { link.remove(); }
    },
  }, async () => {
    const {session} = await flow.runtime.getSession(new Headers());
    return session ? () => flow.runtime.isCurrentAuthorizationSession(session) : null;
  });
  const documentAdapter = createPreviewDocumentAdapter(modules);
  let router: ReturnType<typeof createMemoryRouter> | undefined;
  let pages: ReturnType<typeof installPagesLocationAdapter> | undefined;
  let root: ReturnType<typeof createRoot> | undefined;
  let unsubscribe: (() => void) | undefined;
  let restoreProviderNavigation: (() => void) | undefined;
  let unsubscribeTheme: (() => void) | undefined;
  let recoveryPath: string | undefined;
  const onControl = (event: MessageEvent) => {
    if (event.origin !== url.origin || event.source !== window.parent || window.parent === window) return;
    if (event.data?.type === "vico-preview-theme") {
      const theme = event.data.theme;
      if (theme === "light" || theme === "dark" || theme === "system") setThemePreference(theme);
    } else if (event.data?.type === "vico-preview-navigate" && typeof event.data.path === "string") {
      let path: string;
      try { path = validatePreviewVirtualPath(event.data.path); } catch { return; }
      void router?.navigate(path);
    } else if (event.data?.type === "vico-preview-open-recovery" && typeof event.data.id === "string") {
      const path = inbox.path(event.data.id);
      if (path && router) {
        recoveryPath = path;
        void router.navigate(path);
      }
    }
  };

  const dispose = () => {
    if (disposed) return;
    disposed = true;
    inbox.clear();
    window.removeEventListener("pagehide", onPageHide);
    window.removeEventListener("message", onControl);
    unsubscribe?.();
    unsubscribeTheme?.();
    restoreProviderNavigation?.();
    pages?.dispose();
    router?.dispose();
    root?.unmount();
    transport.dispose();
    attachmentUrls.dispose();
    resourceDownload.dispose();
    documentAdapter.dispose();
  };
  const onPageHide = (event: PageTransitionEvent) => { if (!event.persisted) dispose(); };
  try {
    const rootRoute = routes[0]!;
    const RootComponent = rootRoute.Component;
    if (!RootComponent) throw new Error("Preview root component is missing");
    // Use React Router's public Data Mode restoration after committed DOM,
    // with the Pages adapter's real browser-history entry identity.
    const getScrollKey = (location: { key: string }) => pages?.scrollKey(location) ?? location.key;
    rootRoute.Component = () => createElement(Fragment, null,
      createElement(RootComponent), createElement(ScrollRestoration, {
        getKey: getScrollKey, storageKey: "vico-preview-scroll-positions",
      }));
    const resourceRoutes = attachP3RequestLifecycle(
      createPreviewResourceRoutes(routeManifest, modules, true, () => url.origin), flow, url.origin);
    transport.configure(resourceRoutes, modules);
    router = createMemoryRouter(routes, {
      dataStrategy: screen.dataStrategy,
      initialEntries: [initialPath],
      getContext: () => new RouterContextProvider(),
    });
    const activeRouter = router;
    // Shared browserAddress.replace() can scrub a fragment without changing
    // the Data Router location or causing a navigation/revalidation.
    const syncController = () => {
      const state = activeRouter.state;
      if (disposed || window.parent === window || !state.initialized || state.navigation.state !== "idle") return;
      const path = codec.fromUrl(new URL(window.location.href));
      // Let the actual reset page capture and scrub its fragment before
      // reflecting the mail navigation in controller/share state.
      if (path === recoveryPath) return;
      recoveryPath = undefined;
      const locale = state.loaderData["routes/locale-boundary"] as
        { activeLocales?: readonly { tag: string; nativeName: string; direction: string }[] } | undefined;
      window.parent.postMessage({ type: "vico-preview-path", path,
        activeLocales: locale?.activeLocales ?? [] }, url.origin);
    };
    pages = installPagesLocationAdapter(router, { codec, onAddressChange: syncController });
    restoreProviderNavigation = installProviderNavigation(target => completeLocalProviderNavigation(target,url.origin,
      (input,init) => window.fetch(input,init), async path => {
        if (disposed) throw new DOMException("Preview disposed","AbortError");
        await activeRouter.navigate(path,{replace:true});
        if (!disposed) activeRouter.revalidate();
      }));
    window.addEventListener("message", onControl);
    if (window.parent !== window) {
      unsubscribeTheme = subscribeThemePreference(() => window.parent.postMessage({
        type: "vico-preview-theme-changed", theme: readThemePreference(),
      }, url.origin));
      window.parent.postMessage({ type: "vico-preview-ready" }, url.origin);
      publishInbox();
    }
    const sync = () => {
      documentAdapter.sync(activeRouter.state);
      syncController();
    };
    unsubscribe = router.subscribe(sync);
    sync();
    root = createRoot(mount);
    root.render(createElement(AttachmentUrlProvider, { resolve: attachmentUrls.resolveIfAvailable, drafts: attachmentUrls.drafts },
      createElement(ResourceDownloadProvider, { download: resourceDownload.download },
        createElement(RouterProvider, { router }))));
    window.addEventListener("pagehide", onPageHide);
    mount.dataset.status = "router-mounted";
    return { router, dispose };
  } catch (error) {
    dispose();
    throw error;
  }
}
