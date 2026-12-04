import { createRoot } from "react-dom/client";
import { createElement } from "react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { importRoute, routeManifest } from "virtual:vico-ui-preview-routes";
import { createPreviewResourceRoutes, createPreviewScreenAdapter } from "./route-adapter";
import { createPreviewDocumentAdapter } from "./document";
import { createP0Context, P0_ACTOR_ID, P0_TOPIC_ID } from "./fixture";
import { createPagesAddressCodec } from "./pages-address";
import { installPagesLocationAdapter } from "./pages-location";
import { AttachmentUrlProvider, publishedAttachmentReference } from "../../forum/attachment-url";
import { createPreviewAttachmentUrls } from "./attachment-urls";
import { P0_ATTACHMENT_ID, P0_ATTACHMENT_NAME, P0_ATTACHMENT_PNG_BASE64 } from "./attachment-fixture";
import { installPreviewResourceTransport } from "./resource-transport";

/** P0-only browser proof. This never replaces the published Pages preview. */
const attachmentUrls = createPreviewAttachmentUrls([{
  reference: publishedAttachmentReference("p0-first-post", P0_ATTACHMENT_ID),
  fileName: P0_ATTACHMENT_NAME, detectedType: "png",
  bytes: Uint8Array.from(atob(P0_ATTACHMENT_PNG_BASE64), (char) => char.charCodeAt(0)),
}]);

const mount = document.getElementById("root");
if (!mount) throw new Error("P0 candidate mount is missing");

const codec = createPagesAddressCodec(new URL(window.location.href), {
  actor: P0_ACTOR_ID, scenario: "default", initialPath: "/en/topics/" + P0_TOPIC_ID,
});

// A single transport is installed before dynamically importing product modules.
const resourceRouteIds = ["routes/presence", "routes/mentions"] as const;
const transport = installPreviewResourceTransport({
  manifest: routeManifest, resourceIds: resourceRouteIds, createContext: createP0Context,
  readVirtualAddress: () => new URL(codec.fromUrl(new URL(window.location.href)), window.location.origin),
});

async function boot() {
  const modules = new Map<string, Record<string, unknown>>();
  for (const id of ["root", "routes/locale-boundary", "routes/topic", ...resourceRouteIds]) {
    const module = await importRoute(id);
    modules.set(id, module);
    console.info("P0_DIAGNOSTIC_IMPORTED", id);
  }

  const { routes, dataStrategy } = createPreviewScreenAdapter(routeManifest, modules);
  transport.configure(createPreviewResourceRoutes(routeManifest, modules), modules);
  const initialEntry = codec.fromUrl(new URL(window.location.href));
  const router = createMemoryRouter(routes, {
    dataStrategy,
    initialEntries: [initialEntry],
    getContext: createP0Context,
  });
  installPagesLocationAdapter(router, { codec });
  const documentAdapter = createPreviewDocumentAdapter(modules);
  const refreshDocument = () => {
    try {
      documentAdapter.sync(router.state);
    } catch (error) {
      mount!.dataset.status = "document-error";
      console.error("P0_DOCUMENT_FAILURE", error);
      throw error;
    }
  };
  router.subscribe((state) => {
    if (state.errors && Object.keys(state.errors).length) {
      mount!.dataset.status = "route-error";
      console.error("P0_ROUTE_ERRORS", state.errors);
    }
    if (state.navigation.state === "idle" && state.location.hash) {
      console.info("P0_ROUTER_REDIRECTED", state.location.hash);
    }
    refreshDocument();
  });
  refreshDocument();
  createRoot(mount!).render(createElement(AttachmentUrlProvider, { resolve: attachmentUrls.resolve },
    createElement(RouterProvider, { router })));
  mount!.dataset.status = "router-mounted";
}

void boot().catch((error: unknown) => {
  transport.dispose();
  attachmentUrls.dispose();
  mount!.dataset.status = "boot-failed";
  mount!.textContent = error instanceof Error ? error.stack ?? error.message : String(error);
  console.error("P0_BOOT_FAILURE", error);
});
