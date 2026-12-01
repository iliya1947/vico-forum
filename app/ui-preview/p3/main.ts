import { RouterContextProvider } from "react-router";
import { routeManifest } from "virtual:vico-ui-preview-routes";
import { installPreviewResourceTransport } from "../p0/resource-transport";

const mount = document.getElementById("root");
if (!mount) throw new Error("P3 mount is missing");

// Install before any product or P2 module can capture fetch/XHR.
// Both dispatchers get fresh providers; root middleware fills them.
const transport = installPreviewResourceTransport({
  manifest: routeManifest, createContext: () => new RouterContextProvider(),
});
void import("./runtime").then(({ mountP3Runtime }) => mountP3Runtime(mount, transport)).catch((error: unknown) => {
  transport.dispose();
  mount.dataset.status = "boot-failed";
  mount.textContent = error instanceof Error ? error.message : String(error);
  console.error("P3_BOOT_FAILURE", error);
});
