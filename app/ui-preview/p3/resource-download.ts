import type { ResourceDownload } from "../../forum/resource-download-link";

interface DownloadHost {
  readonly fetch: typeof fetch;
  readonly createObjectURL: typeof URL.createObjectURL;
  readonly revokeObjectURL: typeof URL.revokeObjectURL;
  readonly save: (url: string, fileName: string) => void;
}

/** Reuse the actual guarded resource handler's response. No direct storage
 * lookup, fabricated success, or preloading of private evidence at render. */
export function createP3ResourceDownload(origin: string, host: DownloadHost,
  currentSession: () => Promise<string | null>) {
  let disposed = false;
  const urls = new Set<string>();
  const download: ResourceDownload = async (path, fileName, signal) => {
    if (disposed || signal.aborted) return false;
    if (!path.startsWith("/") || path.startsWith("//") || path.includes("\\") || !fileName) return false;
    const url = new URL(path, origin);
    if (url.origin !== origin || url.hash || url.username || url.password) return false;
    const session = await currentSession();
    if (!session || disposed || signal.aborted) return false;
    const response = await host.fetch(url.href, { method: "GET", cache: "no-store", redirect: "error", signal });
    if (response.status !== 200
      || response.headers.get("Content-Type") !== "application/octet-stream"
      || !response.headers.get("Content-Disposition")?.startsWith("attachment;")) return false;
    const blob = await response.blob();
    if (!blob.size || disposed || signal.aborted || await currentSession() !== session
      || disposed || signal.aborted) return false;
    const objectUrl = host.createObjectURL(blob);
    urls.add(objectUrl);
    try { host.save(objectUrl, fileName); }
    catch (error) {
      urls.delete(objectUrl);
      host.revokeObjectURL(objectUrl);
      throw error;
    }
    return true;
  };
  return {
    download,
    dispose() {
      disposed = true;
      for (const url of urls) host.revokeObjectURL(url);
      urls.clear();
    },
  };
}
