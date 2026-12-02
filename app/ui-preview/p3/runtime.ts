import { createElement } from "react";
import { installProviderNavigation } from "../../auth/provider-navigation";
import { completeLocalProviderNavigation } from "./provider-navigation";
import { createRoot } from "react-dom/client";
import { createMemoryRouter, RouterContextProvider, RouterProvider } from "react-router";
import { AttachmentUrlProvider } from "../../forum/attachment-url";
import { ResourceDownloadProvider } from "../../forum/resource-download-link";
import { createP3ResourceDownload } from "./resource-download";
import { importRoute, routeManifest } from "virtual:vico-ui-preview-routes";
import { createPreviewDataRoutes } from "../p0/route-adapter";
import { createPreviewDocumentAdapter } from "../p0/document";
import { createPagesAddressCodec } from "../p0/pages-address";
import { installPagesLocationAdapter } from "../p0/pages-location";
import { createPreviewAttachmentUrls } from "../p0/attachment-urls";
import type { installPreviewResourceTransport } from "../p0/resource-transport";
import { createP2AuthSessionFlow } from "../p2/session-context";
import { createP2RawBaseline } from "../p2/raw-baseline";
import { attachP3RequestLifecycle } from "./request-lifecycle";
import { p3Identity } from "./scenarios";

type Transport = ReturnType<typeof installPreviewResourceTransport>;
function ids(route: typeof routeManifest): string[] {
  return [route.id, ...(route.children ?? []).flatMap(ids)];
}

/** Unpublished P3 candidate. The P5 entry/cutover remains untouched.
 * Browser runtime and resource dispatcher share one P2 controller and
 * one generated tree of original modules. */
export async function mountP3Runtime(mount: HTMLElement, transport: Transport) {
  const url = new URL(window.location.href);
  const { actor, scenario, options } = p3Identity(url);
  const codec = createPagesAddressCodec(url, { actor, scenario, initialPath: "/en" });
  const initialPath = codec.fromUrl(url);
  const flow = createP2AuthSessionFlow(createP2RawBaseline(new Date()), actor,
    options.google, options.complaint, options.localization, { ...options.profile, deferGoogleRedirect:true });
  const modules = new Map<string, Record<string, unknown>>();
  for (const id of ids(routeManifest)) modules.set(id, await importRoute(id));
  const routes = attachP3RequestLifecycle(
    createPreviewDataRoutes(routeManifest, modules, true), flow, url.origin);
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
  let disposed = false;

  const dispose = () => {
    if (disposed) return;
    disposed = true;
    window.removeEventListener("pagehide", dispose);
    unsubscribe?.();
    restoreProviderNavigation?.();
    pages?.dispose();
    router?.dispose();
    root?.unmount();
    transport.dispose();
    attachmentUrls.dispose();
    resourceDownload.dispose();
    documentAdapter.dispose();
  };
  try {
    transport.configure(routes, modules);
    router = createMemoryRouter(routes, {
      initialEntries: [initialPath],
      getContext: () => new RouterContextProvider(),
    });
    pages = installPagesLocationAdapter(router, { codec });
    const activeRouter = router;
    restoreProviderNavigation = installProviderNavigation(target => completeLocalProviderNavigation(target,url.origin,
      (input,init) => window.fetch(input,init), async path => {
        if (disposed) throw new DOMException("Preview disposed","AbortError");
        await activeRouter.navigate(path,{replace:true});
        if (!disposed) activeRouter.revalidate();
      }));
    const sync = () => documentAdapter.sync(activeRouter.state);
    unsubscribe = router.subscribe(sync);
    sync();
    root = createRoot(mount);
    root.render(createElement(AttachmentUrlProvider, { resolve: attachmentUrls.resolveIfAvailable },
      createElement(ResourceDownloadProvider, { download: resourceDownload.download },
        createElement(RouterProvider, { router }))));
    window.addEventListener("pagehide", dispose);
    mount.dataset.status = "router-mounted";
    return { router, dispose };
  } catch (error) {
    dispose();
    throw error;
  }
}
