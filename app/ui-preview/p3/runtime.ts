import { createElement, Fragment, useLayoutEffect } from "react";
import { readThemePreference, setThemePreference, subscribeThemePreference } from "../../theme";
import { validatePreviewVirtualPath } from "../p0/pages-address";
import { installProviderNavigation } from "../../auth/provider-navigation";
import { completeLocalProviderNavigation } from "./provider-navigation";
import { createRoot } from "react-dom/client";
import { createMemoryRouter, isRouteErrorResponse, RouterContextProvider, RouterProvider, ScrollRestoration,
  useRouteError } from "react-router";
import { AttachmentUrlProvider } from "../../forum/attachment-url";
import { ResourceDownloadProvider } from "../../forum/resource-download-link";
import { createP3ResourceDownload } from "./resource-download";
import { importRoute, routeManifest } from "virtual:vico-ui-preview-routes";
import { createPreviewResourceRoutes, createPreviewScreenAdapter } from "../p0/route-adapter";
import { createPreviewDocumentAdapter } from "../p0/document";
import { installPagesLocationAdapter } from "../p0/pages-location";
import { continuePreviewReplaceNavigation } from "../p0/navigation-redirects";
import { createPreviewAttachmentUrls } from "../p0/attachment-urls";
import type { installPreviewResourceTransport } from "../p0/resource-transport";
import { createP2AuthSessionFlow } from "../p2/session-context";
import { createP2RawBaseline } from "../p2/raw-baseline";
import { attachP3RequestLifecycle } from "./request-lifecycle";
import { loadPreviewRouteModules } from "./load-route-modules";
import { PreviewBootCommit, waitForPreviewRouter } from "./boot-commit";
import { parseP3Bootstrap } from "./scenarios";
import { previewBuildKey } from "../build-key";
import { previewReady } from "../boot-status";
import { previewScrollStorageKey } from "../scroll-storage";
import { containsMailProof, createPreviewMailInbox } from "./preview-mail";

type Transport = ReturnType<typeof installPreviewResourceTransport>;
function ids(route: typeof routeManifest): string[] {
  return [route.id, ...(route.children ?? []).flatMap(ids)];
}

/** Browser runtime and resource dispatcher share one P2 controller and
 * one generated tree of original modules. */
export async function mountP3Runtime(
  mount: HTMLElement, transport: Transport, signal?: AbortSignal, onBootError?: () => void,
) {
  signal?.throwIfAborted();
  const url = new URL(window.location.href);
  const { actor, options, codec, path: initialPath } = parseP3Bootstrap(url, previewBuildKey());
  const inbox = createPreviewMailInbox(url.origin);
  let disposed = false;
  let bootCommitted = false;
  let bootFailed = false;
  const publishInbox = () => {
    if (!disposed && window.parent !== window) {
      window.parent.postMessage({ type: "vico-preview-mail", messages: inbox.list() }, url.origin);
    }
  };
  const onCommit = () => {
    // Report after the entire initial commit, including layout effects.
    queueMicrotask(() => {
      if (bootCommitted || bootFailed || disposed || signal?.aborted) return;
      bootCommitted = true;
      mount.dataset.status = "router-mounted";
      if (window.parent !== window) {
        window.parent.postMessage({ type: previewReady }, url.origin);
        publishInbox();
      }
    });
  };
  const flow = createP2AuthSessionFlow(createP2RawBaseline(new Date()), actor,
    options.google, options.complaint, options.localization, { ...options.profile, deferGoogleRedirect:true },
    input => { if (!disposed && inbox.accept(input)) publishInbox(); });
  const modules = await loadPreviewRouteModules(ids(routeManifest), importRoute, signal);
  signal?.throwIfAborted();
  const screen = createPreviewScreenAdapter(routeManifest, modules, true, () => url.origin);
  const routes = attachP3RequestLifecycle(screen.routes, flow, url.origin);
  const attachmentUrls = createPreviewAttachmentUrls(flow.readAttachmentAsset);
  const stopAttachmentRetirement = flow.subscribePublishedRetirement(attachmentUrls.retirePublished);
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
  const onControl = (event: MessageEvent) => {
    if (event.origin !== url.origin || event.source !== window.parent || window.parent === window) return;
    if (event.data?.type === "vico-preview-theme") {
      const theme = event.data.theme;
      if (theme === "light" || theme === "dark" || theme === "system") setThemePreference(theme);
    } else if (event.data?.type === "vico-preview-navigate" && typeof event.data.path === "string") {
      let path: string;
      try { path = validatePreviewVirtualPath(event.data.path); } catch { return; }
      void router?.navigate(path);
    } else if (event.data?.type === "vico-preview-open-mail" && typeof event.data.id === "string") {
      const path = inbox.path(event.data.id);
      if (path && router) void router.navigate(path);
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
    stopAttachmentRetirement();
    attachmentUrls.dispose();
    resourceDownload.dispose();
    documentAdapter.dispose();
  };
  const onPageHide = (event: PageTransitionEvent) => { if (!event.persisted) dispose(); };
  const reportRuntimeFailure = () => {
    if (disposed || signal?.aborted) return;
    if (bootCommitted) {
      console.error("PREVIEW_RUNTIME_FAILURE");
      return;
    }
    if (bootFailed) return;
    bootFailed = true;
    // Unmount only after React has left the current commit.
    queueMicrotask(() => {
      if (disposed || signal?.aborted) return;
      try { dispose(); } finally { onBootError?.(); }
    });
  };
  try {
    const rootRoute = routes[0]!;
    const RootComponent = rootRoute.Component;
    if (!RootComponent) throw new Error("Preview root component is missing");
    // Use React Router's public Data Mode restoration after committed DOM,
    // with the Pages adapter's real browser-history entry identity.
    const getScrollKey = (location: { key: string; state?: unknown }) => pages?.scrollKey(location) ?? location.key;
    rootRoute.Component = () => createElement(Fragment, null,
      createElement(RootComponent), createElement(ScrollRestoration, {
        getKey: getScrollKey, storageKey: previewScrollStorageKey,
      }));
    // Leave authored route boundaries alone. Where no root boundary is
    // supplied, avoid React Router's diagnostic fallback showing raw errors.
    rootRoute.ErrorBoundary ??= function PreviewRootBoundary() {
      const problem = useRouteError();
      useLayoutEffect(() => {
        if (!isRouteErrorResponse(problem) && !bootCommitted) reportRuntimeFailure();
      }, [problem]);
      return createElement("main", { role: "alert" },
        isRouteErrorResponse(problem) && problem.status === 404 ? "Page not found." : "Unable to display this page.");
    };
    const resourceRoutes = attachP3RequestLifecycle(
      createPreviewResourceRoutes(routeManifest, modules, true, () => url.origin), flow, url.origin);
    signal?.throwIfAborted();
    transport.configure(resourceRoutes, modules);
    signal?.throwIfAborted();
    router = createMemoryRouter(routes, {
      dataStrategy: continuePreviewReplaceNavigation(screen.dataStrategy, () => router?.state.navigation),
      initialEntries: [initialPath],
      getContext: () => new RouterContextProvider(),
    });
    await waitForPreviewRouter(router, signal);
    // Initial loader errors may already have reached a pre-render subscriber
    // before RouterProvider installs its onError hook. Treat only unexpected
    // errors as a boot failure, not modeled route responses such as 404.
    if (Object.values(router.state.errors ?? {}).some(error => !isRouteErrorResponse(error))) {
      throw new Error("PREVIEW_INITIAL_ROUTE_FAILURE");
    }
    const activeRouter = router;
    // Shared browserAddress.replace() can scrub a fragment without changing
    // the Data Router location or causing a navigation/revalidation.
    const syncController = () => {
      const state = activeRouter.state;
      if (disposed || window.parent === window || !state.initialized || state.navigation.state !== "idle") return;
      const path = codec.fromUrl(new URL(window.location.href));
      // The original credential consumers scrub both query and fragment
      // proofs. Never publish a proof-bearing location, even on history POP.
      if (containsMailProof(path, url.origin)) return;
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
    }
    const sync = () => {
      documentAdapter.sync(activeRouter.state);
      syncController();
    };
    unsubscribe = router.subscribe(sync);
    sync();
    signal?.throwIfAborted();
    root = createRoot(mount, {
      onUncaughtError: reportRuntimeFailure,
      // RouterProvider's onError below reports handled route failures safely.
      onCaughtError() {},
    });
    root.render(createElement(AttachmentUrlProvider, { resolve: attachmentUrls.resolveIfAvailable, drafts: attachmentUrls.drafts, published: attachmentUrls.published },
      createElement(ResourceDownloadProvider, { download: resourceDownload.download },
        createElement(Fragment, null,
          createElement(RouterProvider, { router, onError(error) {
            if (!isRouteErrorResponse(error)) reportRuntimeFailure();
          } }), createElement(PreviewBootCommit, { onCommit })))));
    window.addEventListener("pagehide", onPageHide);
    return { router, dispose };
  } catch (error) {
    dispose();
    throw error;
  }
}
