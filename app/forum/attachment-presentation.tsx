import "./attachment-presentation.css";
import { useState } from "react";
import { useCommonTranslation } from "../localization/common-translation-context";

interface Attachment {
  id: string;
  fileName: string;
  byteSize: number;
  detectedType: string;
}

/** Only server-verified raster media can use the controlled inline route. */
export function ForumAttachmentDisplay({ attachment, url, deferImage = false, compact = false }: {
  attachment: Attachment;
  url: string;
  deferImage?: boolean;
  compact?: boolean;
}) {
  const { t, i18n } = useCommonTranslation();
  const [expanded, setExpanded] = useState(false);
  const raster = ["png", "jpeg", "gif", "webp"].includes(attachment.detectedType);
  const textPreview = attachment.detectedType === "text" && attachment.byteSize <= 1_000_000;
  const previewLabel = <>{t("editorModePreview")}: <bdi dir="auto">{attachment.fileName}</bdi></>;
  return (
    <div className="forum-attachment-display">
      {raster && (!deferImage || expanded) ? (
        <a href={url + "&view=inline"} target="_blank" rel="noopener noreferrer" aria-label={t("editorAttachmentOpenOriginal", { file: attachment.fileName })}>
          <img src={url + "&view=inline"} loading="lazy" decoding="async" alt={attachment.fileName} />
        </a>
      ) : null}
      <div className="forum-attachment-details">
        {compact ? (
          <a href={url} download={attachment.fileName} aria-label={t("editorAttachmentDownload", { file: attachment.fileName })}>↓</a>
        ) : <a href={url} download={attachment.fileName}>
          <bdi dir="auto">{attachment.fileName}</bdi>
        </a>}
        {!compact ? <span>{new Intl.NumberFormat(i18n.language).format(attachment.byteSize)} B</span> : null}
        {raster && deferImage && !expanded ? (
          <button type="button" onClick={() => setExpanded(true)}>{previewLabel}</button>
        ) : null}
        {textPreview ? (
          <a href={url + "&view=text"} target="_blank" rel="noopener noreferrer">{previewLabel}</a>
        ) : null}
      </div>
    </div>
  );
}
