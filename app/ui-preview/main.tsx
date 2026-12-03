import { RouterContextProvider } from "react-router";
import { routeManifest } from "virtual:vico-ui-preview-routes";
import { installPreviewResourceTransport } from "./p0/resource-transport";

const mount = document.getElementById("root");
if (!mount) throw new Error("UI preview root element is missing");

if (new URL(location.href).searchParams.get("embed") === "1") {
  // Install before importing any product module that can capture fetch/XHR.
  const transport = installPreviewResourceTransport({
    manifest: routeManifest, createContext: () => new RouterContextProvider(),
  });
  const abort = new AbortController();
  let disposeRuntime: (() => void) | undefined;
  const dispose = () => {
    abort.abort();
    disposeRuntime?.();
    transport.dispose();
    window.removeEventListener("pagehide", dispose);
  };
  window.addEventListener("pagehide", dispose);
  void import("./p3/runtime").then(async ({ mountP3Runtime }) => {
    if (abort.signal.aborted) return;
    const runtime = await mountP3Runtime(mount, transport, abort.signal);
    disposeRuntime = runtime.dispose;
    if (abort.signal.aborted) dispose();
  }).catch((error: unknown) => {
    const cancelled = abort.signal.aborted;
    dispose();
    if (cancelled) return;
    mount.dataset.status = "boot-failed";
    mount.textContent = error instanceof Error ? error.message : String(error);
    console.error("PREVIEW_BOOT_FAILURE", error);
  });
} else {
  void import("./controller").then(({ mountController }) => mountController(mount));
}
