import { useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useCommonTranslation } from "../localization/common-translation-context";
import { ForumTableCellMarkdown } from "./markdown";
import { parseTableCellMarkdown } from "./table-code";
import {
  decodeTableCell, encodeTableCell, type SourceSpan, type TableCell, type TableCellAddress, type MarkdownTable,
} from "./technical-markdown";

export type OpenCellSource = (address: TableCellAddress, origin: HTMLTableCellElement) => void;

function literalValue(source: string) {
  if (!source) return "";
  const value = decodeTableCell(source);
  const { children } = parseTableCellMarkdown(source);
  const paragraph = children.length === 1 ? children[0] : null;
  if (paragraph?.type !== "paragraph" || paragraph.data?.hProperties || paragraph.children.length !== 1) return null;
  const leaf = paragraph.children[0];
  return leaf?.type === "text" && leaf.value === value ? value : null;
}

export function VisualTableCell({ cell, offset, tableStart, row, column, align, disabled, spellCheck, onReplaceRange, onOpen }: {
  cell: TableCell; offset: number; tableStart: number; row: number; column: number; align: MarkdownTable["align"][number]; disabled: boolean; spellCheck: boolean;
  onReplaceRange: (range: SourceSpan, replacement: string) => void; onOpen: OpenCellSource;
}) {
  const { t } = useCommonTranslation();
  const value = useMemo(() => literalValue(cell.text), [cell.text]);
  const range = { start: offset + cell.span.start, end: offset + cell.span.end };
  const Tag = row === 0 ? "th" : "td";
  return <Tag scope={row === 0 ? "col" : undefined} style={{ textAlign: align ?? undefined }}>
    {value !== null ? <input form="" aria-label={t(row === 0 ? "editorTableHeader" : "editorTableCell")}
      dir="auto" disabled={disabled} spellCheck={spellCheck} value={value}
      onChange={(event) => onReplaceRange(range, encodeTableCell(event.currentTarget.value))} />
      : <div data-visual-protected="table-cell">
        <ForumTableCellMarkdown source={cell.text} />
        <button data-edit-cell="" type="button" disabled={disabled} aria-haspopup="dialog"
          onClick={(event) => {
            const origin = event.currentTarget.closest("th,td");
            if (origin instanceof HTMLTableCellElement) onOpen({ tableStart, row, column, range }, origin);
          }}>{t("editorCellSource")}</button>
      </div>}
  </Tag>;
}

type CellEditError = "editorCellSourceInvalid" | "editorCellSourceStale";
export function TableCellSourceDialog({ original, disabled, spellCheck, onApply, onDismiss }: {
  original: string; disabled: boolean; spellCheck: boolean;
  onApply: (draft: string) => CellEditError | null; onDismiss: () => void;
}) {
  const { t } = useCommonTranslation();
  const id = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLTextAreaElement>(null);
  const composing = useRef(false);
  const [draft, setDraft] = useState(original);
  const [error, setError] = useState<CellEditError | null>(null);
  useLayoutEffect(() => {
    const node = dialog.current!;
    node.showModal();
    input.current?.focus();
    return () => node.close();
  }, []);
  return <dialog className="markdown-editor-cell-dialog" ref={dialog} aria-labelledby={id} onCancel={(event) => {
    event.preventDefault();
    if (!composing.current) onDismiss();
  }}>
    <label id={id} htmlFor={id + "-source"}>{t("editorCellSource")}</label>
    <textarea ref={input} id={id + "-source"} form="" rows={3} dir="auto"
      readOnly={disabled} spellCheck={spellCheck} aria-invalid={!!error} aria-describedby={error ? id + "-error" : undefined}
      value={draft} onChange={(event) => { setDraft(event.currentTarget.value); setError(null); }}
      onCompositionStart={() => { composing.current = true; }}
      onCompositionEnd={() => { composing.current = false; }} />
    {error ? <p role="alert" id={id + "-error"}>{t(error)}</p> : null}
    <div>
      <button type="button" disabled={disabled} onClick={() => {
        if (composing.current) return;
        const failure = onApply(draft);
        if (failure) { setError(failure); input.current?.focus(); }
        else onDismiss();
      }}>{t("editorApplyCellSource")}</button>
      <button type="button" onClick={onDismiss}>{t("profileCancel")}</button>
    </div>
  </dialog>;
}
