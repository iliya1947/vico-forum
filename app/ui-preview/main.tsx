import { RouterContextProvider } from "react-router";
import { routeManifest } from "virtual:vico-ui-preview-routes";
import { installPreviewResourceTransport } from "./p0/resource-transport";
import { parseP3Bootstrap } from "./p3/scenarios";
import { previewBuildKey } from "./build-key";
import { showPreviewBootFailure } from "./boot-status";

async function boot(mount: HTMLElement) {
  // Validate the unmodified URL before choosing either entry or loading product modules.
  const selection = parseP3Bootstrap(new URL(location.href), previewBuildKey());
  if (!selection.embedded) {
    const { mountController } = await import("./controller");
    mountController(mount, selection);
    return;
  }

  // Install before importing any product module that can capture fetch/XHR.
  const transport = installPreviewResourceTransport({
    manifest: routeManifest, createContext: () => new RouterContextProvider(),
    readVirtualAddress: () => new URL(selection.codec.fromUrl(new URL(location.href)), location.origin),
  });
  const abort = new AbortController();
  let disposeRuntime: (() => void) | undefined;
  const dispose = () => {
    abort.abort();
    disposeRuntime?.();
    transport.dispose();
    window.removeEventListener("pagehide", onPageHide);
  };
  // BFCache restores the same live document. A controller Reset dispatches a
  // plain pagehide event and must still dispose the old runtime synchronously.
  const onPageHide = (event: PageTransitionEvent) => {
    if (!event.persisted) dispose();
  };
  window.addEventListener("pagehide", onPageHide);
  try {
    const { mountP3Runtime } = await import("./p3/runtime");
    if (abort.signal.aborted) return;
    const runtime = await mountP3Runtime(mount, transport, abort.signal, () => {
      if (abort.signal.aborted) return;
      try { dispose(); } finally { showPreviewBootFailure(mount); }
    });
    disposeRuntime = runtime.dispose;
    if (abort.signal.aborted) dispose();
  } catch (error) {
    const cancelled = abort.signal.aborted;
    dispose();
    if (!cancelled) throw error;
  }
}

const mount = document.getElementById("root");
if (mount) void boot(mount).catch(() => showPreviewBootFailure(mount));
else showPreviewBootFailure(null);
