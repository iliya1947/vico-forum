import type { ResourceDownload } from "../../forum/resource-download-link";

// A successful click hands the URL off to the browser, not a completion
// signal. Keep a grace period instead of revoking it in the click task.
const DOWNLOAD_HANDOFF_MS = 60_000;

interface DownloadHost {
  readonly fetch: typeof fetch;
  readonly createObjectURL: typeof URL.createObjectURL;
  readonly revokeObjectURL: typeof URL.revokeObjectURL;
  readonly save: (url: string, fileName: string) => void;
}

/** Reuse the actual guarded resource handler's response. No direct storage
 * lookup, fabricated success, or preloading of private evidence at render. */
export function createP3ResourceDownload(origin: string, host: DownloadHost,
  captureSession: () => Promise<(() => boolean) | null>) {
  let disposed = false;
  const urls = new Map<string, ReturnType<typeof setTimeout> | undefined>();
  function retire(url: string) {
    if (!urls.has(url)) return;
    const timer = urls.get(url);
    urls.delete(url);
    if (timer !== undefined) clearTimeout(timer);
    host.revokeObjectURL(url);
  }
  const download: ResourceDownload = async (path, fileName, signal) => {
    if (disposed || signal.aborted) return false;
    if (!path.startsWith("/") || path.startsWith("//") || path.includes("\\") || !fileName) return false;
    const url = new URL(path, origin);
    if (url.origin !== origin || url.hash || url.username || url.password) return false;
    const stillCurrent = await captureSession();
    if (!stillCurrent || !stillCurrent() || disposed || signal.aborted) return false;
    const response = await host.fetch(url.href, { method: "GET", cache: "no-store", redirect: "error", signal });
    if (response.status !== 200
      || response.headers.get("Content-Type") !== "application/octet-stream"
      || !response.headers.get("Content-Disposition")?.startsWith("attachment;")) return false;
    const blob = await response.blob();
    if (!blob.size || disposed || signal.aborted || !stillCurrent()) return false;
    const objectUrl = host.createObjectURL(blob);
    urls.set(objectUrl, undefined);
    try {
      host.save(objectUrl, fileName);
      if (urls.has(objectUrl)) urls.set(objectUrl, setTimeout(() => retire(objectUrl), DOWNLOAD_HANDOFF_MS));
    } catch (error) {
      retire(objectUrl);
      throw error;
    }
    return true;
  };
  return {
    download,
    dispose() {
      disposed = true;
      for (const url of urls.keys()) retire(url);
    },
  };
}
