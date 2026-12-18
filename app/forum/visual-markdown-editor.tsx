import { isEditorCompositionKey } from "./editor-keyboard";
import { createContext, useContext, useLayoutEffect, useMemo, useRef, type ReactNode } from "react";
import { parseForumMarkdown } from "../markdown-syntax";
import { useCommonTranslation } from "../localization/common-translation-context";
import { visibleProseBlocks, includeVisualWhitespace, inlineEditorContinuation, spoilerBlankLeaf, hasTrailingProseSeparator, type EditorSelection } from "./editor-document";
import { ForumMarkdown, ForumInlineImage } from "./markdown";
import { canAddTableDimension, segmentTechnicalMarkdown, type MarkdownTable } from "./technical-markdown";
import { VisualTableCell, type OpenCellSource } from "./visual-table-cell";
import { clipboardPlainToMarkdown, planVisualClipboard, quoteClipboardBlockMarker } from "./clipboard-markdown";

const visualSpellcheckContext = createContext(true);

interface VisualNode {
  /** Only an editor-generated input in a proven prose gap, never published Markdown. */
  sourceGap?: true;
  type: string;
  value?: string;
  depth?: number;
  ordered?: boolean;
  start?: number | null;
  url?: string;
  alt?: string;
  children?: VisualNode[];
  data?: { hProperties?: { dir?: "ltr" | "rtl" } };
  position?: { start: { offset?: number }; end: { offset?: number } };
}

interface VisualEditorProps {
  markdown: string;
  proseInput?: EditorSelection;
  disabled?: boolean;
  onTextEdit(
    range: EditorSelection,
    source: string,
    selectionAfter?: EditorSelection,
    restoreAfterProjection?: boolean,
  ): void;
  onSelection(selection: EditorSelection | null): void;
  onInsertParagraph(selection: EditorSelection | null): void;
  onJoinParagraph(selection: EditorSelection, direction: "backward" | "forward"): boolean;
  onEditTechnical(range?: EditorSelection): void;
  onReplaceRange(range: EditorSelection, source: string): void;
  onOpenCellSource: OpenCellSource;
  onTableDimension(table: MarkdownTable, dimension: "row" | "column"): void;
  onPasteTable(range: EditorSelection, table: string, historyBefore?: EditorSelection): void;
  onPastePlain(range: EditorSelection, plain: string, fallback?: boolean): void;
  onPasteRich(range: EditorSelection, source: string, captionAsText: boolean, inputOffset?: number, historyBefore?: EditorSelection): void;
  onPasteFallback(): void;
}

interface InlineTextEdges { leading: boolean; trailing: boolean }

function escapeVisualMarkdownText(value: string, edges?: InlineTextEdges): string {
  // A raw space next to an emphasis delimiter changes its flanking rules.
  // Standard character references retain these literal characters without
  // making them delimiter whitespace in the Markdown source.
  if (edges?.leading || edges?.trailing) {
    const leading = edges.leading ? value.match(/^[\p{Zs}\t]+/u)?.[0] ?? "" : "";
    const rest = value.slice(leading.length);
    const trailing = edges.trailing ? rest.match(/[\p{Zs}\t]+$/u)?.[0] ?? "" : "";
    if (leading || trailing) {
      const references = (text: string) => [...text].map(char => "&#" + char.charCodeAt(0) + ";").join("");
      return references(leading) + escapeVisualMarkdownText(rest.slice(0, rest.length - trailing.length)) + references(trailing);
    }
  }
  // Use the same literal-text escaping rule for visual typing and plain paste:
  // a leading #, >, list marker or rule must not silently become Markdown syntax.
  if (/^(?: {1,3}\t| {4}|\t)/u.test(value)) {
    // This leading-whitespace entity is structural and must not be escaped
    // again with the user's literal ampersands.
    const structuralPrefix = value[0] === "\t" ? "&#9;" : "&#32;";
    // Later tabs belong to the prose started by this structural entity;
    // don't reinterpret the suffix alone as a new indented code block.
    return structuralPrefix + clipboardPlainToMarkdown(value.slice(1), {
      markdown: structuralPrefix,
      selection: { start: structuralPrefix.length, end: structuralPrefix.length },
    });
  }
  return clipboardPlainToMarkdown(value);
}

/** Resolve DOM ranges relative to the whole visual leaf, not to one text node.
 * Browsers may split contentEditable text into several adjacent text nodes on paste.
 * Offsets use UTF-16 units, matching JavaScript/Markdown source span indices.
 */
function visualSelectionOffsets(element: HTMLElement,
  selection: Pick<Range, "startContainer" | "endContainer" | "startOffset" | "endOffset">,
  text: string,
): EditorSelection | null {
  if (element.textContent !== text || !element.contains(selection.startContainer)
    || !element.contains(selection.endContainer)) return null;
  const from = document.createRange();
  from.selectNodeContents(element);
  from.setEnd(selection.startContainer, selection.startOffset);
  const to = document.createRange();
  to.selectNodeContents(element);
  to.setEnd(selection.endContainer, selection.endOffset);
  return { start: from.toString().length, end: to.toString().length };
}

const ASCII_PUNCTUATION = new Set([..."!\"#$%&'()*+,-./:;<=>?@[\\]^_`{|}~"]);

function decodedReference(source: string): string | null {
  if (!source.startsWith("&") || !source.endsWith(";") || typeof document === "undefined") return null;
  const textarea = document.createElement("textarea");
  textarea.innerHTML = source;
  const decoded = textarea.value;
  return decoded !== source ? decoded : null;
}

function sourceVisualBoundaries(raw: string, text: string): Array<number | null> | null {
  const boundaries: Array<number | null> = Array(text.length + 1).fill(null);
  boundaries[0] = 0;
  let source = 0;
  let visual = 0;

  while (source < raw.length && visual < text.length) {
    if (raw[source] === "\r" && text[visual] === "\n") {
      source += raw[source + 1] === "\n" ? 2 : 1;
      visual += 1;
      boundaries[visual] = source;
      continue;
    }

    if (raw[source] === "\\" && source + 1 < raw.length
      && ASCII_PUNCTUATION.has(raw[source + 1]!)
      && text[visual] === raw[source + 1]) {
      source += 2;
      visual += 1;
      boundaries[visual] = source;
      continue;
    }

    if (raw[source] === "&") {
      const semicolon = raw.indexOf(";", source + 1);
      if (semicolon > source && semicolon - source <= 32) {
        const encoded = raw.slice(source, semicolon + 1);
        const decoded = decodedReference(encoded);
        if (decoded && text.startsWith(decoded, visual)) {
          source = semicolon + 1;
          visual += decoded.length;
          boundaries[visual] = source;
          continue;
        }
      }
    }

    if (raw[source] !== text[visual]) return null;
    source += 1;
    visual += 1;
    boundaries[visual] = source;
  }

  return source === raw.length && visual === text.length ? boundaries : null;
}

export function visualOffsetToSourceOffset(raw: string, text: string, visualOffset: number): number | null {
  if (!Number.isSafeInteger(visualOffset) || visualOffset < 0 || visualOffset > text.length) return null;
  if (raw === text) return visualOffset;
  return sourceVisualBoundaries(raw, text)?.[visualOffset] ?? null;
}

export function sourceOffsetToVisualOffset(raw: string, text: string, sourceOffset: number): number | null {
  if (!Number.isSafeInteger(sourceOffset) || sourceOffset < 0 || sourceOffset > raw.length) return null;
  if (raw === text) return sourceOffset;
  const boundaries = sourceVisualBoundaries(raw, text);
  if (!boundaries) return null;
  const visual = boundaries.findIndex((offset) => offset === sourceOffset);
  return visual >= 0 ? visual : null;
}

/** A visual leaf may contain existing Markdown soft line endings. Escape
 * only the actual native edit, not the untouched line endings or references. */
function preserveMultilineLeafEdit(raw: string, previous: string, native: string, edges?: InlineTextEdges,
  touched?: EditorSelection | null,
) {
  if (!/[\r\n]/u.test(raw) || !/[\r\n]/u.test(previous)) return null;
  const boundaries = sourceVisualBoundaries(raw, previous);
  if (!boundaries) return null;
  let prefix = 0, suffix = 0;
  // Some native edits project an untouched soft break as a DOM space.
  // Never use that equivalence inside the browser's actual edit range.
  const same = (old: string, updated: string) => old === updated
    || (!!touched && /[\r\n]/u.test(old) && /^[ \u00a0]$/u.test(updated));
  const leftLimit = touched?.start ?? previous.length;
  const rightLimit = previous.length - (touched?.end ?? 0);
  while (prefix < leftLimit && prefix < previous.length && prefix < native.length
    && same(previous[prefix]!, native[prefix]!)) prefix++;
  while (suffix < rightLimit && suffix < previous.length - prefix && suffix < native.length - prefix
    && same(previous[previous.length - 1 - suffix]!, native[native.length - 1 - suffix]!)) suffix++;
  while (prefix > 0 && boundaries[prefix] === null) prefix--;
  while (suffix > 0 && boundaries[previous.length - suffix] === null) suffix--;
  const start = boundaries[prefix], end = boundaries[previous.length - suffix];
  if (start == null || end == null) return null;
  const inserted = native.slice(prefix, native.length - suffix).replace(/[\r\n]+/gu, " ");
  // CommonMark omits indentation at the start of a soft line. Encode
  // only newly typed leading whitespace so it still owns a visual offset.
  const lineStartSpace = start > 0 && /[\r\n]/u.test(raw[start - 1]!)
    ? inserted.match(/^[ \t]+/u)?.[0] ?? "" : "";
  const projectedSpace = lineStartSpace.replace(/ /gu, "\u00a0");
  const escaped = [...projectedSpace].map(char => "&#" + char.charCodeAt(0) + ";").join("")
    + escapeVisualMarkdownText(inserted.slice(lineStartSpace.length), {
      leading: !!edges?.leading && start === 0,
      trailing: !!edges?.trailing && end === raw.length,
    });
  let source = raw.slice(0, start) + escaped + raw.slice(end);
  const lineStart = Math.max(source.lastIndexOf("\r", start - 1), source.lastIndexOf("\n", start - 1)) + 1;
  if (lineStart > 0) {
    // Removing the first character of a soft line must not uncover a
    // Markdown heading, quote or list marker in previously literal prose.
    const line = /^[^\r\n]*/u.exec(source.slice(lineStart))?.[0] ?? "";
    source = source.slice(0, lineStart) + quoteClipboardBlockMarker(line) + source.slice(lineStart + line.length);
  }
  return {
    text: previous.slice(0, prefix) + projectedSpace + inserted.slice(lineStartSpace.length)
      + previous.slice(previous.length - suffix),
    source,
  };
}

function leafForDomPoint(root: HTMLElement, node: Node): HTMLElement | null {
  const element = node instanceof HTMLElement ? node : node.parentElement;
  const leaf = element?.closest<HTMLElement>('[data-visual-text="true"]') ?? null;
  return leaf && root.contains(leaf) ? leaf : null;
}

function domOffsetWithinLeaf(leaf: HTMLElement, node: Node, offset: number): number | null {
  if (!leaf.contains(node) && leaf !== node) return null;
  const range = document.createRange();
  range.selectNodeContents(leaf);
  try {
    range.setEnd(node, offset);
  } catch {
    return null;
  }
  return range.toString().length;
}

function sourcePointForDomPoint(
  root: HTMLElement,
  markdown: string,
  sourceBase: number,
  node: Node,
  offset: number,
): number | null {
  const leaf = leafForDomPoint(root, node);
  if (!leaf) return null;
  const start = Number(leaf.dataset.sourceStart);
  const end = Number(leaf.dataset.sourceEnd);
  if (!Number.isSafeInteger(start) || !Number.isSafeInteger(end) || end < start) return null;
  const localStart = start - sourceBase;
  const localEnd = end - sourceBase;
  if (localStart < 0 || localEnd > markdown.length) return null;
  const raw = markdown.slice(localStart, localEnd);
  const text = leaf.textContent ?? "";
  const visualOffset = domOffsetWithinLeaf(leaf, node, offset);
  if (visualOffset === null) return null;
  const relative = visualOffsetToSourceOffset(raw, text, visualOffset);
  return relative === null ? null : start + relative;
}

export function visualDomSelection(
  root: HTMLElement,
  markdown: string,
  sourceBase = 0,
): EditorSelection | null {
  const selection = window.getSelection();
  if (!selection || selection.rangeCount === 0) return null;
  const range = selection.getRangeAt(0);
  if (!root.contains(range.startContainer) || !root.contains(range.endContainer)) return null;
  const fragment = range.cloneContents();
  if (fragment.querySelector?.('[data-visual-protected]')) return null;
  let start = sourcePointForDomPoint(root, markdown, sourceBase, range.startContainer, range.startOffset);
  let end = sourcePointForDomPoint(root, markdown, sourceBase, range.endContainer, range.endOffset);
  if (start === null || end === null) return null;

  for (const inline of root.querySelectorAll<HTMLElement>("[data-source-inline=true]")) {
    const sourceStart = Number(inline.dataset.sourceStart);
    const sourceEnd = Number(inline.dataset.sourceEnd);
    if (!Number.isSafeInteger(sourceStart) || !Number.isSafeInteger(sourceEnd)) continue;
    const leaves = [...inline.querySelectorAll<HTMLElement>('[data-visual-text="true"]')];
    const visibleStarts = leaves.map((leaf) => Number(leaf.dataset.sourceStart)).filter(Number.isSafeInteger);
    const visibleEnds = leaves.map((leaf) => Number(leaf.dataset.sourceEnd)).filter(Number.isSafeInteger);
    if (visibleStarts.length === 0 || visibleEnds.length === 0) continue;
    const visibleStart = Math.min(...visibleStarts);
    const visibleEnd = Math.max(...visibleEnds);
    if (start <= visibleStart && end >= visibleEnd) {
      start = Math.min(start, sourceStart);
      end = Math.max(end, sourceEnd);
    }
  }
  const backward = !range.collapsed && selection.anchorNode === range.endContainer
    && selection.anchorOffset === range.endOffset;
  return { start, end, ...(start < end && backward ? { direction: "backward" as const } : {}) };
}

function domPointAtTextOffset(leaf: HTMLElement, target: number): { node: Node; offset: number } | null {
  const walker = document.createTreeWalker(leaf, NodeFilter.SHOW_TEXT);
  let remaining = target;
  let node = walker.nextNode();
  while (node) {
    const length = node.textContent?.length ?? 0;
    if (remaining <= length) return { node, offset: remaining };
    remaining -= length;
    node = walker.nextNode();
  }
  return target === 0 ? { node: leaf, offset: 0 } : null;
}

function leafForSourceOffset(root: HTMLElement, offset: number, preferEnd: boolean): HTMLElement | null {
  const leaves = [...root.querySelectorAll<HTMLElement>('[data-visual-text="true"]')];
  const candidates = leaves.filter((leaf) => {
    const start = Number(leaf.dataset.sourceStart);
    const end = Number(leaf.dataset.sourceEnd);
    return Number.isSafeInteger(start) && Number.isSafeInteger(end) && start <= offset && offset <= end;
  });
  if (candidates.length === 0) return null;
  return preferEnd ? candidates[candidates.length - 1]! : candidates[0]!;
}

function visibleInlineBoundary(
  root: HTMLElement, sourceOffset: number, side: "start" | "end",
): { leaf: HTMLElement; offset: number } | null {
  const key = side === "start" ? "sourceStart" : "sourceEnd";
  for (const inline of root.querySelectorAll<HTMLElement>('[data-source-inline="true"]')) {
    if (Number(inline.dataset[key]) !== sourceOffset) continue;
    // A complete visual selection owns the Markdown delimiters, but its DOM
    // boundaries must still point to the text inside those delimiters.
    const leaves = inline.querySelectorAll<HTMLElement>('[data-visual-text="true"]');
    const leaf = leaves[side === "start" ? 0 : leaves.length - 1];
    if (!leaf) continue;
    const offset = Number(leaf.dataset[key]);
    if (Number.isSafeInteger(offset)) return { leaf, offset };
  }
  return null;
}

export function restoreVisualDomSelection(
  root: HTMLElement,
  markdown: string,
  selection: EditorSelection,
): boolean {
  const crossesText = selection.start !== selection.end;
  const startInline = crossesText ? visibleInlineBoundary(root, selection.start, "start") : null;
  const endInline = crossesText ? visibleInlineBoundary(root, selection.end, "end") : null;
  const startLeaf = startInline?.leaf ?? leafForSourceOffset(root, selection.start, false);
  const endLeaf = endInline?.leaf ?? leafForSourceOffset(root, selection.end, true);
  if (!startLeaf || !endLeaf) return false;

  const point = (leaf: HTMLElement, sourceOffset: number) => {
    const start = Number(leaf.dataset.sourceStart);
    const end = Number(leaf.dataset.sourceEnd);
    if (!Number.isSafeInteger(start) || !Number.isSafeInteger(end)) return null;
    const raw = markdown.slice(start, end);
    const text = leaf.textContent ?? "";
    const visual = sourceOffsetToVisualOffset(raw, text, sourceOffset - start);
    return visual === null ? null : domPointAtTextOffset(leaf, visual);
  };
  const start = point(startLeaf, startInline?.offset ?? selection.start);
  const end = point(endLeaf, endInline?.offset ?? selection.end);
  if (!start || !end) return false;

  const domRange = document.createRange();
  domRange.setStart(start.node, start.offset);
  domRange.setEnd(end.node, end.offset);
  if (domRange.cloneContents().querySelector("[data-visual-protected]")) return false;

  startLeaf.focus();
  const domSelection = window.getSelection();
  if (!domSelection
    || typeof domSelection.removeAllRanges !== "function"
    || typeof domSelection.addRange !== "function") {
    return document.activeElement === startLeaf;
  }
  if (selection.direction === "backward" && !domRange.collapsed) {
    if (typeof domSelection.setBaseAndExtent === "function") {
      domSelection.setBaseAndExtent(end.node, end.offset, start.node, start.offset);
      return true;
    }
    if (typeof domSelection.collapse === "function" && typeof domSelection.extend === "function") {
      domSelection.collapse(end.node, end.offset);
      domSelection.extend(start.node, start.offset);
      return true;
    }
  }
  domSelection.removeAllRanges();
  domSelection.addRange(domRange);
  return true;
}

function sourceRange(node: VisualNode): EditorSelection | null {
  const start = node.position?.start.offset;
  const end = node.position?.end.offset;
  return Number.isSafeInteger(start) && Number.isSafeInteger(end) && start! <= end!
    ? { start: start!, end: end! }
    : null;
}

function VisualTextLeaf({
  text, range, raw, sourceGap, disabled, inlineEdges, onTextEdit, onSelection, onInsertParagraph, onJoinParagraph,
  resolveSurfaceSelection,
}: {
  text: string;
  sourceGap?: true;
  range: EditorSelection;
  raw: string;
  disabled: boolean;
  inlineEdges: InlineTextEdges;
  onTextEdit: VisualEditorProps["onTextEdit"];
  onSelection: VisualEditorProps["onSelection"];
  onInsertParagraph: VisualEditorProps["onInsertParagraph"];
  onJoinParagraph: VisualEditorProps["onJoinParagraph"];
  resolveSurfaceSelection(): EditorSelection | null;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const pendingInputRange = useRef<EditorSelection | null>(null);
  useLayoutEffect(() => {
    const element = ref.current;
    if (!element || !/[\r\n]/u.test(raw)) return;
    const beforeNativeInput = (event: InputEvent) => {
      const selection = window.getSelection();
      const target = event.getTargetRanges?.()[0];
      const currentText = element.textContent ?? "";
      const exact = target ? visualSelectionOffsets(element, target, currentText) : null;
      if (exact && (exact.start !== exact.end || !event.inputType.startsWith("delete"))) {
        pendingInputRange.current = exact;
        return;
      }
      const selected = selection?.rangeCount ? visualSelectionOffsets(element, selection.getRangeAt(0), currentText) : null;
      if (selected && selected.start === selected.end) {
        if (event.inputType.endsWith("Backward")) selected.start = Math.max(0, selected.start - 1);
        if (event.inputType.endsWith("Forward")) selected.end = Math.min(currentText.length, selected.end + 1);
      }
      pendingInputRange.current = selected;
    };
    element.addEventListener("beforeinput", beforeNativeInput);
    return () => {
      pendingInputRange.current = null;
      element.removeEventListener("beforeinput", beforeNativeInput);
    };
  }, [raw]);
  const { t } = useCommonTranslation();
  const spellCheck = useContext(visualSpellcheckContext);
  useLayoutEffect(() => {
    const element = ref.current;
    // Native input already has this text, so its echo is a no-op. A programmatic
    // source edit must update the active leaf too, before selection restoration.
    if (element && element.textContent !== text) {
      element.textContent = text;
    }
  }, [text]);

  const reportSelection = () => {
    const element = ref.current;
    const selection = window.getSelection();
    if (!element || !selection || selection.rangeCount === 0) {
      onSelection(null);
      return;
    }
    const offsets = visualSelectionOffsets(element, selection.getRangeAt(0), element.textContent ?? "");
    if (!offsets) {
      onSelection(null);
      return;
    }
    const currentText = element.textContent ?? "";
    const start = visualOffsetToSourceOffset(raw, currentText, offsets.start);
    const end = visualOffsetToSourceOffset(raw, currentText, offsets.end);
    onSelection(start === null || end === null ? null : {
      start: range.start + start,
      end: range.start + end,
    });
  };

  return (
    <span
      ref={ref}
      contentEditable={!disabled}
      role="textbox"
      aria-label={t("editorVisualSurface")}
      aria-multiline="false"
      suppressContentEditableWarning
      spellCheck={spellCheck}
      data-visual-text="true"
      data-visual-blank={text === "" || undefined}
      data-visual-gap={sourceGap}
      data-source-start={range.start}
      data-source-end={range.end}
      onBeforeInput={reportSelection}
      onInput={(event) => {
        const native = event.currentTarget.textContent ?? "";
        const touched = pendingInputRange.current;
        pendingInputRange.current = null;
        const inputEvent = event.nativeEvent as InputEvent;
        const multiline = preserveMultilineLeafEdit(raw, text, native, inlineEdges, touched);
        const next = multiline?.text ?? native.replace(/[\r\n]+/gu, " ");
        const selection = window.getSelection();
        const domRange = selection?.rangeCount ? selection.getRangeAt(0) : null;
        const offsets = domRange ? visualSelectionOffsets(event.currentTarget, domRange, native) : null;
        const escaped = multiline?.source ?? escapeVisualMarkdownText(next, inlineEdges);
        const afterStart = offsets ? visualOffsetToSourceOffset(escaped, next, offsets.start) : null;
        const afterEnd = offsets ? visualOffsetToSourceOffset(escaped, next, offsets.end) : null;
        onTextEdit(range, escaped, afterStart === null || afterEnd === null ? undefined : {
          start: range.start + afterStart,
          end: range.start + afterEnd,
        }, !!multiline && next !== native && !inputEvent.isComposing);
      }}
      onSelect={reportSelection}
      onKeyUp={reportSelection}
      onMouseUp={reportSelection}
      onFocus={reportSelection}
      onKeyDown={(event) => {
        if ((event.key !== "Enter" && event.key !== "Backspace" && event.key !== "Delete")
          || event.shiftKey || event.ctrlKey || event.metaKey || event.altKey || isEditorCompositionKey(event.nativeEvent)) return;
        const selection = window.getSelection();
        const active = selection?.rangeCount ? selection.getRangeAt(0) : null;
        const currentText = event.currentTarget.textContent ?? "";
        const offsets = active ? visualSelectionOffsets(event.currentTarget, active, currentText) : null;
        const sourceStart = offsets ? visualOffsetToSourceOffset(raw, currentText, offsets.start) : null;
        const sourceEnd = offsets ? visualOffsetToSourceOffset(raw, currentText, offsets.end) : null;
        const surfaceSelection = resolveSurfaceSelection();
        const selected = surfaceSelection ?? (sourceStart === null || sourceEnd === null
          ? null : { start: range.start + sourceStart, end: range.start + sourceEnd });
        if (event.key === "Enter") {
          event.preventDefault();
          onInsertParagraph(selected);
        } else if (selected && offsets && offsets.start === offsets.end && selected.start === selected.end) {
          const backward = event.key === "Backspace";
          if (offsets.start === (backward ? 0 : currentText.length)
            && onJoinParagraph(selected, backward ? "backward" : "forward")) event.preventDefault();
        }
      }}
    />
  );
}

function VisualNodeView({
  node, markdown, disabled, baseOffset, inlineContent = [], ...actions
}: { node: VisualNode; markdown: string; disabled: boolean; baseOffset: number; inlineContent?: EditorSelection[] } & Pick<
VisualEditorProps, "proseInput" | "onTextEdit" | "onSelection" | "onInsertParagraph" | "onJoinParagraph" | "onEditTechnical" | "onReplaceRange" | "onTableDimension" | "onPasteTable" | "onPasteFallback"
> & { resolveSurfaceSelection(): EditorSelection | null }): ReactNode {
  const { t } = useCommonTranslation();
  const first = node.children?.[0], last = node.children?.at(-1);
  const firstRange = first && sourceRange(first), lastRange = last && sourceRange(last);
  const childInline = firstRange && lastRange && ["strong", "emphasis", "delete"].includes(node.type)
    ? [...inlineContent, { start: firstRange.start, end: lastRange.end }] : inlineContent;
  const ordinary = node.type === "paragraph" || node.type === "heading";
  const children = node.children?.flatMap((child, index) => {
    const previous = ordinary ? node.children?.[index - 1] : undefined;
    const codeBoundaryKey = "after-code-" + (index - 1);
    // An empty seam and the first plain text created there occupy the same
    // component position, so typing/composition does not lose focus.
    const key = previous?.type === "inlineCode" && child.type === "text"
      && previous.position?.end.offset === child.position?.start.offset ? codeBoundaryKey : index;
    const rendered = <VisualNodeView key={key} node={child} markdown={markdown} disabled={disabled} baseOffset={baseOffset}
      inlineContent={childInline} {...actions} />;
    const offset = inlineEditorContinuation(previous, child);
    if (offset === undefined) return [rendered];
    const seam: VisualNode = { type: "text", value: "",
      position: { start: { offset }, end: { offset } } };
    return [<VisualNodeView key={codeBoundaryKey} node={seam} markdown={markdown}
      disabled={disabled} baseOffset={baseOffset} inlineContent={childInline} {...actions} />, rendered];
  });
  switch (node.type) {
    case "root": return <>{children}</>;
    case "paragraph": return <p dir={node.data?.hProperties?.dir ?? "auto"}>{children}</p>;
    case "heading": {
      const level = node.depth === 1 ? "h1" : node.depth === 3 ? "h3" : node.depth === 4 ? "h4" : node.depth === 5 ? "h5" : node.depth === 6 ? "h6" : "h2";
      if (level === "h1") return <h1 dir={node.data?.hProperties?.dir ?? "auto"}>{children}</h1>;
      if (level === "h3") return <h3 dir={node.data?.hProperties?.dir ?? "auto"}>{children}</h3>;
      if (level === "h4") return <h4 dir={node.data?.hProperties?.dir ?? "auto"}>{children}</h4>;
      if (level === "h5") return <h5 dir={node.data?.hProperties?.dir ?? "auto"}>{children}</h5>;
      if (level === "h6") return <h6 dir={node.data?.hProperties?.dir ?? "auto"}>{children}</h6>;
      return <h2 dir={node.data?.hProperties?.dir ?? "auto"}>{children}</h2>;
    }
    case "strong": {
      const range = sourceRange(node);
      return <strong
        data-source-inline="true"
        data-source-start={range ? range.start + baseOffset : undefined}
        data-source-end={range ? range.end + baseOffset : undefined}
      >{children}</strong>;
    }
    case "emphasis": {
      const range = sourceRange(node);
      return <em
        data-source-inline="true"
        data-source-start={range ? range.start + baseOffset : undefined}
        data-source-end={range ? range.end + baseOffset : undefined}
      >{children}</em>;
    }
    case "delete": {
      const range = sourceRange(node);
      return <del
        data-source-inline="true"
        data-source-start={range ? range.start + baseOffset : undefined}
        data-source-end={range ? range.end + baseOffset : undefined}
      >{children}</del>;
    }
    case "blockquote": return <blockquote>{children}</blockquote>;
    case "list": return node.ordered ? <ol start={node.start ?? undefined}>{children}</ol> : <ul>{children}</ul>;
    case "listItem": return <li dir={node.data?.hProperties?.dir ?? "auto"}>{children}</li>;
    case "thematicBreak": return <hr />;
    case "break": return <br />;
    case "link": {
      const range = sourceRange(node);
      if (range && markdown[range.start] === "[") return (
        <span className="markdown-editor-protected" data-visual-protected="link-target">
          <span className="markdown-editor-visual-link">{children}</span>
          <button type="button" disabled={disabled} onClick={() => actions.onEditTechnical()}>
            {t("editorEditInMarkdown")}
          </button>
        </span>
      );
      return <span className="markdown-editor-protected" data-visual-protected="link">
        <code>{node.children?.map((child) => child.value ?? "").join("") ?? ""}</code>
        <button type="button" disabled={disabled} onClick={() => actions.onEditTechnical()}>{t("editorEditInMarkdown")}</button>
      </span>;
    }
    case "text": {
      const parsedRange = sourceRange(node);
      if (!parsedRange) return node.value ?? "";
      const range = includeVisualWhitespace(markdown, parsedRange, actions.proseInput, baseOffset);
      const prefix = markdown.slice(range.start, parsedRange.start);
      const suffix = markdown.slice(parsedRange.end, range.end);
      return <VisualTextLeaf
        text={(prefix + (node.value ?? "") + suffix).replace(/\r\n?/gu, "\n")}
        raw={markdown.slice(range.start, range.end)} sourceGap={node.sourceGap}
        range={{ start: range.start + baseOffset, end: range.end + baseOffset }} disabled={disabled}
        inlineEdges={{
          leading: inlineContent.some(bounds => bounds.start === parsedRange.start),
          trailing: inlineContent.some(bounds => bounds.end === parsedRange.end),
        }} {...actions}
      />;
    }
    default: {
      if (node.type === "image" && node.url?.startsWith("vico-attachment:")) {
        const imageRange = sourceRange(node);
        return <span className="markdown-editor-protected" data-visual-protected="image">
          <ForumInlineImage src={node.url} />
          <button type="button" disabled={disabled}
            onClick={() => actions.onEditTechnical(
              imageRange ? {
                start: imageRange.start + baseOffset,
                end: imageRange.end + baseOffset,
              } : undefined,
            )}>{t("editorEditInMarkdown")}</button>
        </span>;
      }
      const range = sourceRange(node);
      const source = range ? markdown.slice(range.start, range.end) : node.value ?? "";
      const label = node.type === "link" || node.type === "linkReference"
        ? (node.children ?? []).map((item) => item.value ?? "").join("") || source
        : node.type === "image" ? node.alt ?? source
        : node.type === "inlineCode" ? node.value ?? source : source;
      if (node.type === "code") return (
        <div className="markdown-editor-protected" data-visual-protected={node.type}>
          <ForumMarkdown>{source}</ForumMarkdown>
          <button
            type="button"
            disabled={disabled}
            onClick={() => actions.onEditTechnical(
              range
                ? { start: range.start + baseOffset, end: range.end + baseOffset }
                : undefined,
            )}
          >
            {t("editorEditInMarkdown")}
          </button>
        </div>
      );
      return (
        <span className="markdown-editor-protected" data-visual-protected={node.type}>
          <code dir={node.type === "inlineCode" ? "ltr" : undefined}>{label}</code>
          <button type="button" disabled={disabled} onClick={() => actions.onEditTechnical()}>
            {t("editorEditInMarkdown")}
          </button>
        </span>
      );
    }
  }
}

function VisualTable({
  table, offset, disabled, onReplaceRange, onTableDimension, onOpenCellSource,
}: Pick<VisualEditorProps, "onReplaceRange" | "onTableDimension" | "onOpenCellSource"> & {
  table: MarkdownTable; offset: number; disabled: boolean;
}) {
  const { t } = useCommonTranslation();
  const spellCheck = useContext(visualSpellcheckContext);
  const cells = (row: MarkdownTable["headers"], rowIndex: number) => row.map((cell, column) => (
    <VisualTableCell key={column} cell={cell} offset={offset} tableStart={table.span.start + offset}
      row={rowIndex} column={column} align={table.align[column]!} disabled={disabled} spellCheck={spellCheck}
      onReplaceRange={onReplaceRange} onOpen={onOpenCellSource} />
  ));
  return <div className="markdown-editor-visual-table">
    <div className="forum-markdown-table-scroll" tabIndex={0}>
      <table className="forum-markdown-table">
        <thead><tr>{cells(table.headers, 0)}</tr></thead>
        <tbody>{table.rows.map((row, index) => <tr key={index}>
          {cells(row, index + 1)}
        </tr>)}</tbody>
      </table>
    </div>
    <div className="markdown-editor-table-actions">
      <button type="button" disabled={disabled || !canAddTableDimension(table, "row")} onClick={() => onTableDimension({
        ...table, span: { start: table.span.start + offset, end: table.span.end + offset },
      }, "row")}>{t("editorAddTableRow")}</button>
      <button type="button" disabled={disabled || !canAddTableDimension(table, "column")} onClick={() => onTableDimension({
        ...table, span: { start: table.span.start + offset, end: table.span.end + offset },
      }, "column")}>{t("editorAddTableColumn")}</button>
    </div>
  </div>;
}

export function VisualMarkdownEditor(props: VisualEditorProps & { sourceBase?: number; spellCheck?: boolean; spoilerBody?: boolean }) {
  const { markdown, disabled = false, sourceBase = 0, spellCheck, spoilerBody = false, ...actions } = props;
  const { t } = useCommonTranslation();
  const inheritedSpellCheck = useContext(visualSpellcheckContext);
  const forcePlainPasteRef = useRef(false);
  const surfaceRef = useRef<HTMLElement>(null);
  const segments = useMemo(() => segmentTechnicalMarkdown(markdown), [markdown]);
  const resolveSurfaceSelection = () => surfaceRef.current
    ? visualDomSelection(surfaceRef.current, markdown, sourceBase)
    : null;
  const reportSurfaceSelection = (root: HTMLElement) => {
    actions.onSelection(visualDomSelection(root, markdown, sourceBase));
  };
  return (
    <visualSpellcheckContext.Provider value={spellCheck ?? inheritedSpellCheck}>
    <section ref={surfaceRef} className="markdown-editor-visual post-body" aria-label={t("editorVisualSurface")} data-authoring="simple"
      onKeyDownCapture={(event) => {
        if (!(event.target instanceof Element)
          || event.target.closest(".markdown-editor-visual") !== event.currentTarget
          || isEditorCompositionKey(event.nativeEvent)) return;
        if (event.key.toLowerCase() === "v" && (event.ctrlKey || event.metaKey) && event.shiftKey) {
          forcePlainPasteRef.current = true;
        }
      }}
      onKeyUpCapture={(event) => {
        if (event.key.toLowerCase() === "v") forcePlainPasteRef.current = false;
      }}
      onPaste={(event) => {
        if (disabled) { forcePlainPasteRef.current = false; return; }
        if (event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement) return;
        const plain = event.clipboardData.getData("text/plain");
        const html = event.clipboardData.getData("text/html");
        const forcePlain = forcePlainPasteRef.current;
        forcePlainPasteRef.current = false;
        // The native plain-text shortcut can omit the HTML flavor before it
        // dispatches paste. Still cancel its default action when text is absent.
        if (!plain && !html && !forcePlain) return;
        const selected = visualDomSelection(event.currentTarget, markdown, sourceBase);
        event.preventDefault();
        event.stopPropagation();
        if (!selected) {
          actions.onPasteFallback();
          return;
        }
        const plan = planVisualClipboard(plain, html, forcePlain, {
          markdown, selection: { start: selected.start - sourceBase, end: selected.end - sourceBase },
        });
        const sourceRange = (local: EditorSelection): EditorSelection => ({
          start: local.start + sourceBase, end: local.end + sourceBase,
        });
        switch (plan.kind) {
          case "ignore": return;
          case "blocked": actions.onPasteFallback(); return;
          case "plain": actions.onPastePlain(selected, plan.text, plan.fallback); return;
          case "spreadsheet": actions.onPasteTable(sourceRange(plan.target), plan.table, selected); return;
          case "rich": actions.onPasteRich(sourceRange(plan.target), plan.source, plan.captionAsText, plan.inputOffset, selected); return;
        }
      }}
      onSelect={(event) => reportSurfaceSelection(event.currentTarget)}
      onMouseUp={(event) => reportSurfaceSelection(event.currentTarget)}
      onKeyUp={(event) => reportSurfaceSelection(event.currentTarget)}
      onFocusCapture={(event) => reportSurfaceSelection(event.currentTarget)}>
      {segments.map((segment, index) => {
        if (segment.kind === "table") return <VisualTable key={index} table={segment}
          offset={sourceBase} disabled={disabled} onReplaceRange={actions.onReplaceRange}
          onTableDimension={actions.onTableDimension} onOpenCellSource={actions.onOpenCellSource} />;
        if (segment.kind === "spoiler") return (
          <details className="forum-markdown-spoiler" key={index}>
            <summary>{segment.title || t("editorSpoiler")}</summary>
            <VisualMarkdownEditor markdown={segment.body} disabled={disabled} spoilerBody
              sourceBase={sourceBase + segment.bodyStart} {...actions} />
          </details>
        );
        if (segment.kind === "protected") return (
          <div key={index} className="markdown-editor-protected" data-visual-protected="table">
            <pre dir="ltr">{segment.source}</pre>
            <button type="button" disabled={disabled} onClick={() => actions.onEditTechnical()}>
              {t("editorEditInMarkdown")}
            </button>
          </div>
        );
        const root = parseForumMarkdown(segment.source) as VisualNode;
        // Empty and typed paragraphs must occupy the same React tree position.
        // A separate trailing placeholder remounted on the first native input,
        // dropping focus (and an in-progress composition) onto document.body.
        const emptyParagraph = !spoilerBody && index === segments.length - 1
          && (!markdown || hasTrailingProseSeparator(markdown));
        const offset = segment.source.length;
        const emptySource = !(root.children?.length);
        // A blank prose segment starts with a zero-width slot. After typing,
        // only its authored prefix is editable; its original tail and EOL stay put.
        const slot = spoilerBody && emptySource ? spoilerBlankLeaf(segment.source,
          sourceBase + segment.span.start, actions.proseInput) : null;
        const blankEnd = slot ? slot.end - slot.start : offset;
        const blankParagraph = (start: number, end: number, sourceGap?: true): VisualNode => ({
          type: "paragraph", children: [{ type: "text", sourceGap, value: segment.source.slice(start, end),
            position: { start: { offset: start }, end: { offset: end } } }],
        });
        const documentEnd = !spoilerBody && index === segments.length - 1;
        const blocks = visibleProseBlocks(segment.source, root.children ?? [], documentEnd,
          segments[index - 1]?.kind === "table");
        const children = blocks.map(block => "slot" in block
          ? blankParagraph(block.slot.start, block.slot.end, true) : block.node);
        if (emptySource && !children.length) children.push(blankParagraph(0, blankEnd));
        if (emptyParagraph && children.at(-1) === root.children?.at(-1)) children.push(blankParagraph(offset, offset));
        const renderedRoot = { ...root, children };
        return <VisualNodeView key={index} node={renderedRoot} markdown={segment.source}
          baseOffset={sourceBase + segment.span.start} disabled={disabled}
          resolveSurfaceSelection={resolveSurfaceSelection} {...actions} />;
      })}
    </section>
    </visualSpellcheckContext.Provider>
  );
}
