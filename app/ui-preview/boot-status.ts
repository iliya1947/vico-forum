export const previewReady = "vico-preview-ready";
export const previewBootFailed = "vico-preview-boot-failed";

/** Keep boot diagnostics out of user-visible text, the parent channel and logs. */
export function showPreviewBootFailure(mount: HTMLElement | null, host: Window = window) {
  if (mount) {
    mount.dataset.status = "boot-failed";
    const message = host.document.createElement("p");
    message.setAttribute("role", "alert");
    message.textContent = "Cannot open UI preview. Retry from the preview controls.";
    mount.replaceChildren(message);
  }
  if (host.parent !== host) host.parent.postMessage({ type: previewBootFailed }, host.location.origin);
  console.error("PREVIEW_BOOT_FAILURE");
}
