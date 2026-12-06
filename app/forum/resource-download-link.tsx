import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";

export type ResourceDownload = (path: string, fileName: string, signal: AbortSignal) => Promise<boolean>;
const DownloadContext = createContext<ResourceDownload | null>(null);

/** Native downloads stay native in production. A virtual browser host may
 * instead dispatch the same resource GET and deliver its admitted bytes. */
export function ResourceDownloadProvider({ download, children }: {
  download: ResourceDownload; children?: ReactNode;
}) {
  return <DownloadContext.Provider value={download}>{children}</DownloadContext.Provider>;
}

export function ResourceDownloadLink({ href, fileName }: { href: string; fileName: string }) {
  const download = useContext(DownloadContext);
  return download ? <LocalDownload key={href} href={href} fileName={fileName} download={download}/>
    : <a href={href}>{fileName}</a>;
}

function LocalDownload({ href, fileName, download }: {
  href: string; fileName: string; download: ResourceDownload;
}) {
  const { t } = useTranslation("common");
  const active = useRef<AbortController | null>(null);
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState(false);
  useEffect(() => () => { active.current?.abort(); }, [download]);
  async function run() {
    if (active.current) return;
    const controller = new AbortController();
    active.current = controller;
    setPending(true);
    setFailed(false);
    try {
      const ok = await download(href, fileName, controller.signal);
      if (!controller.signal.aborted) setFailed(!ok);
    } catch {
      if (!controller.signal.aborted) setFailed(true);
    } finally {
      if (active.current === controller) active.current = null;
      if (!controller.signal.aborted) setPending(false);
    }
  }
  // Unlike a document URL, this operation belongs to the current transient
  // session. Do not expose an outer Pages navigation to a protected resource.
  return <>
    <button className="virtual-resource-download" type="button" disabled={pending} aria-busy={pending || undefined} onClick={() => void run()}>
      {fileName}
    </button>
    {failed ? <span role="alert"> {t("editorAttachmentErrorUnavailable")}</span> : null}
  </>;
}
