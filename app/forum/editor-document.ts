import { fromMarkdown, type Handle } from "mdast-util-from-markdown";
import { forumMarkdownFromOptions, parseForumMarkdown } from "../markdown-syntax";
import { parseTableCellMarkdown } from "./table-code";
import { inlineAttachmentId } from "./inline-attachment-id";
import { segmentTechnicalMarkdown } from "./technical-markdown";

/**
 * The exact Markdown string is authoritative. Parsed nodes are only a read-only
 * guide for visual edits; serializing the tree would normalize untouched input.
 */
export interface EditorSelection {
  start: number;
  end: number;
  /** Start and end remain ordered source offsets; an absent direction is forward. */
  direction?: "backward";
}

export { longestBacktickRun, inlineCodeAffixes, inlineCodeMarkdown } from "./inline-code";
export { pastePlainTextIntoExistingCode } from "./code-plain-paste";

export interface EditorSnapshot {
  markdown: string;
  selection: EditorSelection;
  excludedAttachments?: readonly string[];
  /** Last supported prose input ending in horizontal text; never includes an untouched source tail. */
  proseInput?: EditorSelection;
}

export interface EditorHistory {
  current: EditorSnapshot;
  past: EditorSnapshot[];
  future: EditorSnapshot[];
}

const MAX_UNDO_STEPS = 100;

type PositionedNode = {
  type: string;
  url?: string;
  identifier?: string;
  alt?: string | null;
  title?: string | null;
  data?: { hProperties?: Record<string, unknown> };
  position?: { start: { offset?: number }; end: { offset?: number } };
  children?: PositionedNode[];
};

/** Preview parses each of these scopes independently; definitions do not cross their boundaries. */
function visitAttachmentScopes(source: string, visit: (source: string, offset: number, cell: boolean) => void, offset = 0) {
  for (const segment of segmentTechnicalMarkdown(source)) {
    if (segment.kind === "spoiler") visitAttachmentScopes(segment.body, visit, offset + segment.bodyStart);
    else if (segment.kind === "table") {
      for (const cell of [...segment.headers, ...segment.rows.flat()]) visit(cell.text, offset + cell.span.start, true);
    } else visit(segment.source, offset + segment.span.start, false);
  }
}

export function removeAttachmentImages(markdown: string, attachmentId: string): string {
  const ranges: EditorSelection[] = [];
  function collect(root: PositionedNode, offset: number) {
    const definitions = new Map<string, string | undefined>();
    const images: PositionedNode[] = [];
    function visit(node: PositionedNode) {
      if (node.type === "definition" && node.identifier && !definitions.has(node.identifier)) {
        definitions.set(node.identifier, node.url);
      }
      if (node.type === "image" || node.type === "imageReference") images.push(node);
      node.children?.forEach(visit);
    }
    visit(root);
    for (const node of images) {
      const actual = node.type === "image" ? node.url : definitions.get(node.identifier ?? "");
      const start = node.position?.start.offset, end = node.position?.end.offset;
      if (inlineAttachmentId(actual) === attachmentId && start !== undefined && end !== undefined) {
        ranges.push({ start: start + offset, end: end + offset });
      }
    }
  }
  visitAttachmentScopes(markdown, (source, offset, cell) => {
    collect(cell ? parseTableCellMarkdown(source) : parseForumMarkdown(source), offset);
  });
  for (const { start, end } of ranges.sort((a, b) => b.start - a.start)) {
    markdown = markdown.slice(0, start) + markdown.slice(end);
  }
  return markdown;
}


type RetryEdit = EditorSelection & { text: string };

function applyRetryEdits(source: string, edits: RetryEdit[]): string {
  const parts: string[] = [];
  let from = 0;
  for (const { start, end, text } of edits) {
    parts.push(source.slice(from, start), text);
    from = end;
  }
  return parts.join("") + source.slice(from);
}

/** Only an explicit Retry uses this plan. Do not mutate a shared definition: its ordinary
 * links must continue resolving to their authored destination. Keep each image's raw label. */
function attachmentRetryPlan(markdown: string, oldId: string, newId: string) {
  const edits: RetryEdit[] = [];
  let valid = true;
  visitAttachmentScopes(markdown, (source, offset) => {
    if (!valid) return;
    const destinations = new WeakMap<object, EditorSelection>();
    const labelEnds = new WeakMap<object, number>();
    const capture: Handle = function (token) {
      const node = this.stack.at(-1);
      if (node?.type === "image") {
        if (token.type === "label") labelEnds.set(node, token.end.offset);
        else destinations.set(node, { start: token.start.offset, end: token.end.offset });
      }
      return this.buffer(); // preserve the parser's native label/destination decoding
    };
    const root = fromMarkdown(source, { ...forumMarkdownFromOptions,
      mdastExtensions: [...(forumMarkdownFromOptions.mdastExtensions ?? []), {
        enter: { resourceDestinationString: capture, label: capture },
      }],
    });
    const definitions = new Map<string, PositionedNode>();
    const images: PositionedNode[] = [];
    function visit(node: PositionedNode) {
      if (node.type === "definition" && node.identifier && !definitions.has(node.identifier)) definitions.set(node.identifier, node);
      if (node.type === "image" || node.type === "imageReference") images.push(node);
      node.children?.forEach(visit);
    }
    visit(root);
    const local: RetryEdit[] = [];
    const expected = new Map<PositionedNode, PositionedNode>();
    for (const image of images) {
      const target = image.type === "image" ? image : definitions.get(image.identifier ?? "");
      if (!target?.url || inlineAttachmentId(target.url) !== oldId) continue;
      let url = "vico-attachment:" + newId;
      if (image.type === "image") {
        const span = destinations.get(image);
        if (!span) { valid = false; return; }
        // Preserve authored scheme/escapes when the UUID itself is literal.
        if (source.slice(span.start, span.end).endsWith(oldId)) {
          local.push({ start: span.end - oldId.length, end: span.end, text: newId });
          url = target.url.slice(0, -oldId.length) + newId;
        } else local.push({ ...span, text: url });
      } else {
        const start = labelEnds.get(image), end = image.position?.end.offset;
        if (start === undefined || end === undefined || start > end
          || /[\r\n|]/u.test(source.slice(start, end))) {
          // Never erase authored line/container or table separators inside a reference suffix.
          valid = false; return;
        }
        const title = target.title == null ? "" : ' "' + target.title.replace(/[&"\\|\r\n]/gu,
          c => "&#" + c.charCodeAt(0) + ";") + '"';
        local.push({ start, end, text: "(" + url + title + ")" });
      }
      expected.set(image, { type: "image", url, alt: image.alt, title: target.title ?? null });
    }
    if (!local.length) return;
    // Compare the whole affected parse (ignoring only positions). Besides the expected
    // image destinations/representation, labels, titles, links and adjacent nodes must match.
    const semantics = (tree: PositionedNode, replacements?: Map<PositionedNode, PositionedNode>) =>
      JSON.stringify(tree, (key, value) => {
        if (key === "position") return undefined;
        const node = replacements?.get(value) ?? value;
        return node?.type === "image" ? { type: "image", url: node.url, alt: node.alt, title: node.title ?? null } : node;
      });
    const next = applyRetryEdits(source, local);
    if (semantics(root, expected) !== semantics(fromMarkdown(next, forumMarkdownFromOptions))) { valid = false; return; }
    for (const edit of local) edits.push({ ...edit, start: edit.start + offset, end: edit.end + offset });
  });
  if (!valid) return null;
  const position = (at: number) => {
    let delta = 0;
    for (const {start, end, text} of edits) {
      if (at < start) break;
      if (at >= end) delta += text.length - (end - start);
      else return start + delta + Math.min(at - start, text.length);
    }
    return at + delta;
  };
  return { markdown: applyRetryEdits(markdown, edits), position };
}

/** Re-key text, caret and exclusions together, or leave the entire history untouched. */
export function replaceEditorAttachmentId(history: EditorHistory, oldId: string, newId: string): EditorHistory | null {
  if (inlineAttachmentId("vico-attachment:" + oldId) !== oldId || inlineAttachmentId("vico-attachment:" + newId) !== newId) return null;
  const plans = new Map<string, NonNullable<ReturnType<typeof attachmentRetryPlan>>>();
  for (const { markdown } of [history.current, ...history.past, ...history.future]) {
    if (plans.has(markdown)) continue;
    const plan = attachmentRetryPlan(markdown, oldId, newId);
    if (!plan) return null;
    plans.set(markdown, plan);
  }
  const rewrite = (snapshot: EditorSnapshot): EditorSnapshot => {
    const plan = plans.get(snapshot.markdown)!;
    const excluded = snapshot.excludedAttachments;
    const input = snapshot.proseInput;
    return { markdown: plan.markdown,
      ...(input ? { proseInput: { start: plan.position(input.start), end: plan.position(input.end) } } : {}),
      selection: { start: plan.position(snapshot.selection.start), end: plan.position(snapshot.selection.end) },
      excludedAttachments: excluded?.includes(oldId) ? excluded.map(id => id === oldId ? newId : id) : excluded };
  };
  return { current: rewrite(history.current), past: history.past.map(rewrite), future: history.future.map(rewrite) };
}

export type ParagraphDirection = "auto" | "ltr" | "rtl";

/**
 * Change only the selected prose block's direction marker. The visible source
 * text and all other Markdown spans remain byte-for-byte unchanged.
 */
type SpoilerEditScope = { start: number; source: string; eol: string };
/** Follow the visual renderer's segment and absolute offsets. Only a whole range
 * owned by one prose surface in a recognized spoiler may be edited here. */
function spoilerEditScope(markdown: string, selection: EditorSelection): SpoilerEditScope | false | null {
  let source = markdown, base = 0, eol = "";
  for (;;) {
    const segments = segmentTechnicalMarkdown(source);
    const start = selection.start - base, end = selection.end - base;
    const spoiler = segments.find(s => s.kind === "spoiler" && end >= s.span.start
      && (start < s.span.end || (start === s.span.end && start === source.length && !source.endsWith("\n"))));
    if (spoiler?.kind === "spoiler") {
      if (start < spoiler.bodyStart || end > spoiler.bodyStart + spoiler.body.length) return false;
      eol = source.slice(spoiler.span.start, spoiler.bodyStart).endsWith("\r\n") ? "\r\n" : "\n";
      base += spoiler.bodyStart;
      source = spoiler.body;
      continue;
    }
    if (!eol) return null; // Truly outside a recognized spoiler: retain the ordinary editor contract.
    const part = segments.find(s => s.span.start <= start && (start < s.span.end || !source.length));
    if (part?.kind !== "prose" || end > part.span.end) return false;
    return { start: base + part.span.start, source: part.source, eol };
  }
}

/** Rendering and native input must agree on precisely the same replaceable bytes. */
export function spoilerBlankLeaf(source: string, base: number, owned?: EditorSelection): EditorSelection | null {
  if (!/^[\t \r\n]*$/u.test(source)) return null;
  const end = owned?.start === base && owned.end >= base && owned.end <= base + source.length
    && /^[\t ]*$/u.test(source.slice(0, owned.end - base)) ? owned.end : base;
  return { start: base, end };
}

export function setParagraphDirection(
  markdown: string,
  selection: EditorSelection,
  direction: ParagraphDirection,
  proseInput?: EditorSelection,
): EditorSnapshot | null {
  const bounded = validSelection(selection, markdown.length);
  const scope = spoilerEditScope(markdown, bounded);
  if (scope === false) return null;
  if (!scope) return setProseParagraphDirection(markdown, bounded, direction);
  const changed = setProseParagraphDirection(scope.source, {
    start: bounded.start - scope.start, end: bounded.end - scope.start,
  }, direction, { base: scope.start, input: proseInput });
  if (!changed) return null;
  return { ...changed, markdown: markdown.slice(0, scope.start) + changed.markdown + markdown.slice(scope.start + scope.source.length),
    selection: { start: scope.start + changed.selection.start, end: scope.start + changed.selection.end } };
}

function selectedProseBlock(root: PositionedNode, bounded: EditorSelection) {
  const candidates: PositionedNode[] = [];
  function visit(node: PositionedNode) {
    const start = node.position?.start.offset;
    const end = node.position?.end.offset;
    if ((node.type === "paragraph" || node.type === "heading")
      && start !== undefined && end !== undefined
      && start <= bounded.start && bounded.end <= end) {
      candidates.push(node);
    }
    node.children?.forEach(visit);
  }
  visit(root);
  return candidates.at(-1);
}

function setProseParagraphDirection(
  markdown: string, bounded: EditorSelection, direction: ParagraphDirection,
  spoiler?: { base: number; input?: EditorSelection },
): EditorSnapshot | null {
  const target = selectedProseBlock(parseForumMarkdown(markdown) as PositionedNode, bounded);
  if (!target?.position) return null;
  if (spoiler) {
    const current = target.data?.hProperties?.dir;
    const hasMarker = current === "ltr" || current === "rtl";
    if (!hasMarker && direction === "auto") return { markdown, selection: bounded };
    // The renderer alone decides whether a token is active. It shortens/removes
    // that text node, so recover its original end from the identical raw parse.
    const rawBlock = hasMarker
      ? selectedProseBlock(fromMarkdown(markdown, forumMarkdownFromOptions) as PositionedNode, bounded) : target;
    const rawEnd = rawBlock?.children?.at(-1)?.position?.end.offset;
    if (rawEnd === undefined) return null;
    // The Simple leaf may own native trailing spaces which CommonMark omits.
    // Keep them on the visible side of the marker, separate from its one
    // separator and from pre-existing untouched whitespace after it.
    const last = target.children?.at(-1);
    const start = last?.position?.start.offset, end = last?.position?.end.offset;
    const input = spoiler.input;
    const leaf = input && last?.type === "text" && start !== undefined && end !== undefined
      ? includeVisualWhitespace(markdown, { start, end }, input, spoiler.base) : null;
    const authored = input && leaf && leaf.start + spoiler.base === input.start
      && leaf.end + spoiler.base === input.end ? input : undefined;
    const to = !hasMarker && authored ? Math.max(rawEnd, authored.end - spoiler.base) : rawEnd;
    const oldToken = "{:vico-dir=" + current + "}";
    const tokenStart = hasMarker ? to - oldToken.length : to;
    if (hasMarker && (!markdown.endsWith(oldToken, to) || !/[ \t]/u.test(markdown.charAt(tokenStart - 1)))) return null;
    // A new token goes before the original horizontal tail/closing syntax.
    // Replace only an active token, or clear it with exactly one separator.
    const from = tokenStart - (hasMarker && direction === "auto" ? 1 : 0);
    const token = direction === "auto" ? "" : (hasMarker ? "" : " ") + "{:vico-dir=" + direction + "}";
    const map = (at: number) => at <= from ? at : at >= to ? at + token.length - (to - from)
      : from + Math.min(at - from, token.length);
    return { markdown: markdown.slice(0, from) + token + markdown.slice(to),
      ...(authored ? { proseInput: authored } : {}),
      selection: { start: map(bounded.start), end: map(bounded.end) } };
  }
  const start = target.position.start.offset!;
  const end = target.position.end.offset!;
  // A heading's source end can include Setext underline or closing ATX hashes.
  // Insert at the end of its final visible child, before either delimiter.
  const headingContentEnd = target.type === "heading"
    ? target.children?.at(-1)?.position?.end.offset
    : undefined;
  if (target.type === "heading" && headingContentEnd === undefined) return null;
  const insertion = headingContentEnd ?? end;
  const existing = target.type === "heading"
    ? /^[ \t]+\{:vico-dir=(?:ltr|rtl)\}/u.exec(markdown.slice(insertion, end))
    : /[ \t]+\{:vico-dir=(?:ltr|rtl)\}$/u.exec(markdown.slice(start, end));
  const beforeMarker = target.type === "heading" ? insertion : existing ? end - existing[0].length : end;
  const afterMarker = beforeMarker + (existing?.[0].length ?? 0);
  const replacement = direction === "auto" ? "" : " {:vico-dir=" + direction + "}";
  if (!existing && !replacement) return { markdown, selection: bounded };
  const next = markdown.slice(0, beforeMarker) + replacement + markdown.slice(afterMarker);
  const unchangedEnd = Math.min(bounded.end, beforeMarker);
  const unchangedStart = Math.min(bounded.start, beforeMarker);
  return { markdown: next, selection: { start: unchangedStart, end: unchangedEnd } };
}

function validSelection(selection: EditorSelection, length: number): EditorSelection {
  const start = Math.min(Math.max(Math.trunc(selection.start), 0), length);
  const end = Math.min(Math.max(Math.trunc(selection.end), start), length);
  return { start, end, ...(start < end && selection.direction === "backward" ? { direction: selection.direction } : {}) };
}

export function textareaMarkdown(markdown: string): string {
  return markdown.replace(/\r\n?|\n/gu, "\n");
}

export function textareaOffsetToSourceOffset(markdown: string, offset: number): number {
  const target = Math.min(Math.max(Math.trunc(offset), 0), textareaMarkdown(markdown).length);
  let source = 0;
  let visible = 0;
  while (source < markdown.length && visible < target) {
    if (markdown[source] === "\r" && markdown[source + 1] === "\n") source += 2;
    else source += 1;
    visible += 1;
  }
  return source;
}

export function sourceOffsetToTextareaOffset(markdown: string, offset: number): number {
  const target = Math.min(Math.max(Math.trunc(offset), 0), markdown.length);
  let source = 0;
  let visible = 0;
  while (source < target) {
    if (markdown[source] === "\r" && markdown[source + 1] === "\n") {
      if (source + 1 >= target) break;
      source += 2;
    } else {
      source += 1;
    }
    visible += 1;
  }
  return visible;
}

/**
 * Textarea DOM values normalize line endings to LF. Apply only the edited
 * normalized span back to the exact source so untouched CRLF/CR fragments stay byte-identical.
 */
export function applyTextareaEdit(markdown: string, nextTextareaValue: string): string {
  const previous = textareaMarkdown(markdown);
  if (previous === nextTextareaValue) return markdown;

  let prefix = 0;
  while (
    prefix < previous.length
    && prefix < nextTextareaValue.length
    && previous[prefix] === nextTextareaValue[prefix]
  ) prefix += 1;

  let suffix = 0;
  while (
    suffix < previous.length - prefix
    && suffix < nextTextareaValue.length - prefix
    && previous[previous.length - 1 - suffix] === nextTextareaValue[nextTextareaValue.length - 1 - suffix]
  ) suffix += 1;

  const sourceStart = textareaOffsetToSourceOffset(markdown, prefix);
  const sourceEnd = textareaOffsetToSourceOffset(markdown, previous.length - suffix);
  const inserted = nextTextareaValue.slice(prefix, nextTextareaValue.length - suffix);
  return markdown.slice(0, sourceStart) + inserted + markdown.slice(sourceEnd);
}

export function createEditorHistory(markdown = ""): EditorHistory {
  return { current: { markdown, selection: { start: 0, end: 0 } }, past: [], future: [] };
}

export function rememberEditorSelection(
  history: EditorHistory,
  selection: EditorSelection,
): EditorHistory {
  return {
    ...history,
    current: { ...history.current, selection: validSelection(selection, history.current.markdown.length) },
  };
}

/** Only an explicit edit records a change; changing editor/view modes does not. */
export function recordEditorEdit(
  history: EditorHistory,
  markdown: string,
  before: EditorSelection,
  after: EditorSelection,
  excludedAttachments = history.current.excludedAttachments,
  proseInput?: EditorSelection,
): EditorHistory {
  const previous = {
    ...history.current,
    selection: validSelection(before, history.current.markdown.length),
  };
  if (markdown === previous.markdown && excludedAttachments === previous.excludedAttachments) {
    return rememberEditorSelection(history, after);
  }
  return {
    current: { markdown, selection: validSelection(after, markdown.length), excludedAttachments,
      ...(proseInput ? { proseInput } : {}) },
    past: [...history.past.slice(-(MAX_UNDO_STEPS - 1)), previous],
    future: [],
  };
}

export function undoEditorEdit(history: EditorHistory): EditorHistory {
  if (history.past.length === 0) return history;
  const previous = history.past[history.past.length - 1]!;
  return {
    current: previous,
    past: history.past.slice(0, -1),
    future: [...history.future, history.current],
  };
}

export function redoEditorEdit(history: EditorHistory): EditorHistory {
  if (history.future.length === 0) return history;
  const next = history.future[history.future.length - 1]!;
  return {
    current: next,
    past: [...history.past.slice(-(MAX_UNDO_STEPS - 1)), history.current],
    future: history.future.slice(0, -1),
  };
}

function codeNodeContentRange(markdown: string, node: PositionedNode): EditorSelection | null {
  const start = node.position?.start.offset;
  const end = node.position?.end.offset;
  if (!Number.isSafeInteger(start) || !Number.isSafeInteger(end) || start! >= end!) return null;

  const raw = markdown.slice(start!, end!);
  const openingBreak = raw.search(/[\r\n]/u);
  if (openingBreak < 0) return { start: start!, end: end! };

  const openingLine = raw.slice(0, openingBreak);
  const openingFence = /^ {0,3}(`{3,}|~{3,})/u.exec(openingLine);
  if (!openingFence) return { start: start!, end: end! };

  const breakLength = raw[openingBreak] === "\r" && raw[openingBreak + 1] === "\n" ? 2 : 1;
  const contentStart = start! + openingBreak + breakLength;

  let effectiveEnd = raw.length;
  while (effectiveEnd > 0 && (raw[effectiveEnd - 1] === "\n" || raw[effectiveEnd - 1] === "\r")) {
    effectiveEnd -= 1;
  }
  const lastLf = raw.lastIndexOf("\n", effectiveEnd - 1);
  const lastCr = raw.lastIndexOf("\r", effectiveEnd - 1);
  const closingStart = Math.max(lastLf, lastCr) + 1;
  const closingLine = raw.slice(closingStart, effectiveEnd);
  const fence = openingFence[1]!;
  const fenceMarker = fence[0]!;
  const closingFence = new RegExp(
    "^ {0,3}" + fenceMarker + "{" + fence.length + ",}[\\t ]*$",
    "u",
  );
  const contentEnd = closingFence.test(closingLine) ? start! + closingStart : end!;

  return contentStart <= contentEnd ? { start: contentStart, end: contentEnd } : null;
}

/**
 * Return source ranges where code-only keyboard editing is allowed.
 * Fenced opening/info and closing fence lines are deliberately excluded.
 */
export function editableCodeRanges(markdown: string): EditorSelection[] {
  const root = parseForumMarkdown(markdown) as PositionedNode;
  const ranges: EditorSelection[] = [];

  function visit(node: PositionedNode): void {
    if (node.type === "code") {
      const range = codeNodeContentRange(markdown, node);
      if (range) ranges.push(range);
      return;
    }
    for (const child of node.children ?? []) visit(child);
  }

  visit(root);
  return ranges;
}

interface FormattingDelimiter {
  depth: number;
  open: { start: number; end: number; text: string };
  close: { start: number; end: number; text: string };
}

interface MarkdownFormattingClearResult {
  markdown: string;
  selection: EditorSelection;
}

const CLEARABLE_INLINE_NODE_TYPES = new Set(["strong", "emphasis", "delete", "link"]);

/** Resolve coordinates in the same prose segment that Simple actually renders. */
function* proseSurfaces(source: string, start = 0): Generator<{ source: string; start: number; afterTable: boolean }> {
  const segments = segmentTechnicalMarkdown(source);
  for (const [index, segment] of segments.entries()) {
    if (segment.kind === "spoiler") yield* proseSurfaces(segment.body, start + segment.bodyStart);
    else if (segment.kind === "prose") yield { source: segment.source, start: start + segment.span.start, afterTable: segments[index - 1]?.kind === "table" };
  }
}

type ProseSlot = EditorSelection & { leading: EditorSelection[]; collapse: EditorSelection[] };

// mdast omits empty paragraphs. Read complete lines in this one prose gap:
// each pair of separators can expose one Auto input, provided enough EOLs
// remain to keep the following prose (two) or technical boundary (one) intact.
function proseGap(source: string, node: PositionedNode, documentEnd: boolean) {
  const range = nodeRange(node);
  if (!range) return null;
  const closedFence = node.type === "code" && (codeNodeContentRange(source, node)?.end ?? range.end) < range.end;
  if (node.type !== "paragraph" && node.type !== "blockquote" && node.type !== "list" && node.type !== "heading" && !closedFence) return null;
  return proseGapFrom(source, range.end, documentEnd);
}

function proseGapFrom(source: string, from: number, documentEnd: boolean, afterTable = false) {
  // A table's segment already owns its first EOL. Count it for placement,
  // but do not address or remove any of the preceding table's source.
  const rows: Array<EditorSelection & { eol: string }> = afterTable ? [{ start: 0, end: 0, eol: "" }] : [];
  const line = /[ \t]*(\r?\n|$)/uy;
  line.lastIndex = from;
  let terminal = false;
  for (;;) {
    const start = line.lastIndex;
    const match = line.exec(source);
    if (!match) break; // indentation of following content is not ours
    const eol = match[1]!;
    rows.push({ start, end: line.lastIndex - eol.length, eol });
    if (!eol) { terminal = true; break; }
  }
  if (!rows.length) return null;
  const count = rows.length - Number(terminal);
  const reserve = terminal ? (documentEnd ? 0 : 1) : 2;
  const leaves: ProseSlot[] = [];
  const lineEnding = (row: typeof rows[number]): EditorSelection => ({ start: row.end, end: row.end + row.eol.length });
  for (let index = 2; index <= count - reserve; index += 2) {
    const row = rows[index]!, prior = rows[index - 1]!;
    const leading = [lineEnding(rows[index - 2]!), lineEnding(prior)];
    // Exactly these complete lines made the slot visible. Reversing one
    // boundary must remove one slot, even with an odd last EOL at EOF.
    // Keep authored whitespace on a blank line rather than indenting a
    // populated neighbour, and never consume a reserved technical EOL.
    const collapse = row.eol && (rows[index + 1]?.eol || (terminal && documentEnd))
      ? [leading[1]!, lineEnding(row)]
      : row.start !== row.end || prior.start !== prior.end ? [leading[1]!] : leading;
    leaves.push({ start: row.start, end: row.end, leading, collapse });
  }
  // If the first slot is not present yet, reuse its existing whole EOLs.
  const left = Math.min(count, 2);
  const insertAt = left ? rows[left - 1]!.end + rows[left - 1]!.eol.length : rows[0]!.end;
  return { leaves, insertAt, missing: Math.max(0, 2 + reserve - count), eol: rows[0]!.eol };
}

// Parsed blocks and extra input rows form one ordered surface. Keep every
// parsed block (even a noneditable one), so edits cannot cross a boundary.
type ProseBlock<T extends PositionedNode> =
  | { node: T; gap: ReturnType<typeof proseGap> }
  | { slot: ProseSlot };

export function visibleProseBlocks<T extends PositionedNode>(source: string, nodes: readonly T[], documentEnd: boolean,
  afterTable = false) {
  const blocks: ProseBlock<T>[] = [];
  if (afterTable) {
    for (const slot of proseGapFrom(source, 0, documentEnd, true)?.leaves ?? []) blocks.push({ slot });
  }
  for (const node of nodes) {
    const gap = proseGap(source, node, documentEnd);
    blocks.push({ node, gap });
    for (const slot of gap?.leaves ?? []) blocks.push({ slot });
  }
  return blocks;
}

// Simple exposes the label of an explicit inline link, never its target
// or the text of an autolink. A gap may meet that existing editable leaf.
function hasEditableLinkLabel(source: string, node: PositionedNode): boolean {
  const start = node.position?.start.offset;
  return node.type === "link" && start !== undefined && source[start] === "[";
}

function paragraphTextEdge(source: string, node: PositionedNode, side: "start" | "end",
  owned: EditorSelection | undefined, base: number, includeLinkLabel = false): number | undefined {
  if (node.type !== "paragraph") return;
  let leaf = side === "start" ? node.children?.[0] : node.children?.at(-1);
  while (leaf && (["strong", "emphasis", "delete"].includes(leaf.type)
    || (includeLinkLabel && hasEditableLinkLabel(source, leaf)))) {
    leaf = side === "start" ? leaf.children?.[0] : leaf.children?.at(-1);
  }
  const range = leaf?.type === "text" ? nodeRange(leaf) : null;
  return range ? includeVisualWhitespace(source, range, owned, base)[side] : undefined;
}

/** Whole blocks cannot be written inside an inline wrapper. At the
 * visible start/end of a paragraph move the insertion outside its
 * delimiters. Other partial markup selections are deliberately refused. */
export function visualClipboardBlockRange(markdown: string, selection: EditorSelection): EditorSelection | null {
  const prose = segmentTechnicalMarkdown(markdown).find(part => part.kind === "prose"
    && selection.start >= part.span.start && selection.end <= part.span.end);
  if (!prose || prose.kind !== "prose") return null;
  const base = prose.span.start;
  const start = selection.start - base;
  const end = selection.end - base;
  const root = parseForumMarkdown(prose.source) as PositionedNode;
  const point = (offset: number): EditorSelection => ({ start: base + offset, end: base + offset });
  const crossingTypes = new Set(["strong", "emphasis", "delete", "link", "inlineCode", "image"]);
  for (const block of root.children ?? []) {
    const range = nodeRange(block);
    if (!range || end <= range.start || start >= range.end) continue;
    if (block.type !== "paragraph") {
      if (start > range.start || end < range.end) return null;
      continue;
    }
    const direction = block.data?.hProperties?.dir;
    if (start === end) {
      if (start === paragraphTextEdge(prose.source, block, "end", undefined, base, true)) return point(range.end);
      if (start === paragraphTextEdge(prose.source, block, "start", undefined, base, true)) return point(range.start);
    }
    if (direction && (start > range.start || end < range.end)) return null;
    const splitsInline = (node: PositionedNode): boolean => {
      const wrapper = nodeRange(node);
      return !!(crossingTypes.has(node.type) && wrapper
        && ((start > wrapper.start && start < wrapper.end) || (end > wrapper.start && end < wrapper.end)))
        || (node.children ?? []).some(splitsInline);
    };
    if ((block.children ?? []).some(splitsInline)) return null;
  }
  return selection;
}

/**
 * Insert an attributed blockquote without splicing a block into a Markdown
 * delimiter, link, fence, table, etc. Keep all unselected source bytes and
 * keep Undo's original selection; the caller records a single history edit.
 */
export function insertEditorQuote(markdown: string, selection: EditorSelection, quote: string) {
  // Replacing a fraction of link/fence markup can silently destroy the
  // neighbouring block. In that case insert alongside it, keeping the draft.
  const protectedSelection = selection.start !== selection.end && !visualClipboardBlockRange(markdown, selection);
  const draft = protectedSelection ? markdown : markdown.slice(0, selection.start) + markdown.slice(selection.end);
  const point = { start: selection.start, end: selection.start };
  const ordinary = protectedSelection ? null : visualClipboardBlockRange(draft, point);
  function enclosingBlockStart() {
    const segment = segmentTechnicalMarkdown(draft).find(part => part.span.start <= point.start && point.start <= part.span.end);
    if (!segment) return 0;
    let offset = segment.span.start;
    if (segment.kind === "prose") {
      const node = parseForumMarkdown(segment.source).children.find(child =>
        (child.position?.start.offset ?? Infinity) <= point.start - offset
          && point.start - offset <= (child.position?.end.offset ?? -1));
      offset += node?.position?.start.offset ?? 0;
    }
    // mdast positions may start after the block's source indentation.
    return offset ? Math.max(draft.lastIndexOf("\n", offset - 1), draft.lastIndexOf("\r", offset - 1)) + 1 : 0;
  }
  function insert(at: number) {
    const before = draft.slice(0, at);
    const eol = draft.match(/\r\n|\r|\n/u)?.[0] ?? "\n";
    const lastBreak = /(?:\r\n|[\r\n])$/u.exec(before);
    const gap = !before || (lastBreak && /[\r\n][ \t]*$/u.test(before.slice(0, lastBreak.index))) ? ""
      : lastBreak ? eol : eol + eol;
    const body = quote.replace(/\n/gu, eol);
    const start = before.length + gap.length;
    const suffix = draft.slice(at);
    // Leave a writable paragraph before following markup. Otherwise the first
    // keystroke after Quote can turn the next fence/list/blockquote into prose.
    const emptyAfter = suffix.match(/^(?:(?:\r\n|\r(?!\n)|\n)){0,2}/u)?.[0] ?? "";
    const lines = emptyAfter.match(/\r\n|[\r\n]/gu)?.length ?? 0;
    const reserve = !suffix ? 0 : emptyAfter === suffix ? 1 : 2;
    const tail = eol.repeat(Math.max(0, reserve - lines));
    return { markdown: before + gap + body + tail + suffix, start, caret: start + body.length };
  }
  // Even an apparent top-level boundary at EOF can still be inside an
  // unterminated fence or HTML block. Check where the renderer will parse '>'.
  const planned = insert(ordinary?.start ?? enclosingBlockStart());
  function parsedAsQuote(candidate: typeof planned) {
    const surface = segmentTechnicalMarkdown(candidate.markdown).find(segment =>
      segment.span.start <= candidate.start && candidate.start < segment.span.end);
    return surface?.kind === "prose" && parseForumMarkdown(surface.source).children.some(node =>
      node.type === "blockquote" && node.position?.start.offset === candidate.start - surface.span.start);
  }
  if (parsedAsQuote(planned)) return planned;
  if (ordinary) {
    const at = enclosingBlockStart();
    if (at && at < planned.start) {
      const fallback = insert(at);
      if (parsedAsQuote(fallback)) return fallback;
    }
  }
  // At the very beginning no pre-existing construct can absorb the quote.
  return insert(0);
}

/** The end of a rich prose fragment may be inside Markdown closers. */
export function clipboardProseEndInput(source: string): number | undefined {
  let block = (parseForumMarkdown(source) as PositionedNode).children?.at(-1);
  while (block && ["list", "listItem", "blockquote"].includes(block.type)) block = block.children?.at(-1);
  if (block?.type === "heading") block = { ...block, type: "paragraph" };
  return block ? paragraphTextEdge(source, block, "end", undefined, 0, true) : undefined;
}

/** Give a collapsed caret a source-owned seam after protected inline
 * code, without typing into the next formatted label or its delimiters. */
export function inlineEditorContinuation(left: PositionedNode | undefined, right: PositionedNode): number | undefined {
  if (left?.type !== "inlineCode" || !["strong", "emphasis", "delete", "link"].includes(right.type)) return;
  const leftEnd = left.position?.end.offset, rightStart = right.position?.start.offset;
  return leftEnd !== undefined && leftEnd === rightStart ? leftEnd : undefined;
}

function ordinaryProseInput(markdown: string, { start, end }: EditorSelection, owned?: EditorSelection): boolean {
  for (const surface of proseSurfaces(markdown)) {
    const base = surface.start, documentEnd = base + surface.source.length === markdown.length;
    if (start < base || end > base + surface.source.length) continue;
    const root = parseForumMarkdown(surface.source) as PositionedNode;
    for (const block of visibleProseBlocks(surface.source, root.children ?? [], documentEnd, surface.afterTable)) {
      if ("slot" in block) {
        if (start === base + block.slot.start && end === base + block.slot.end) return true;
      } else if (block.node.type === "paragraph" || block.node.type === "heading") {
        const children = block.node.children ?? [];
        if (start === end && children.some((child, i) => (
          inlineEditorContinuation(children[i - 1], child) === start - base
        ))) return true;
        if (block.node.type === "paragraph" && visualTextNodeRanges(surface.source, block.node, owned, base)
          .some(leaf => start >= base + leaf.start && end <= base + leaf.end)) return true;
      }
    }
  }
  return false;
}

// Undefined delegates an ordinary mid-paragraph split to the inline editor.
// Null keeps the existing Advanced fallback for an ambiguous directed split.
function planGapEnter(markdown: string, selection: EditorSelection, owned?: EditorSelection): EditorSnapshot | null | undefined {
  for (const surface of proseSurfaces(markdown)) {
    const base = surface.start, local = selection.start - base, end = selection.end - base;
    if (end < 0 || local > surface.source.length) continue;
    const root = parseForumMarkdown(surface.source) as PositionedNode;
    const documentEnd = base + surface.source.length === markdown.length;
    const blocks = visibleProseBlocks(surface.source, root.children ?? [], documentEnd, surface.afterTable);
    const collapsed = local === end;
    for (const block of blocks) {
      let at: number, count: number, caret: number, eol: string;
      if ("slot" in block) {
        if (local > block.slot.end || end < block.slot.start) continue;
        if (!collapsed) return null;
        at = local;
        eol = surface.source.slice(0, at).match(/(\r?\n)[^\n]*$/u)?.[1]
          ?? surface.source.match(/\r?\n/u)?.[0] ?? "\n";
        count = 2;
        caret = at + count * eol.length;
      } else {
        const { node, gap } = block;
        // Keep ordinary Markdown splitting byte-for-byte when this action does
        // not involve a directed paragraph or an already-visible Auto slot.
        if (!collapsed || !gap || (!node.data?.hProperties?.dir && !gap.leaves.length)
          || local !== paragraphTextEdge(surface.source, node, "end", owned, base, true)) {
          if (intersectsDirected(node)) return null;
          continue;
        }
        // Existing EOLs can complete an unrepresented separator. An already
        // visible slot, including its whitespace, must move after the new one.
        at = gap.insertAt;
        count = gap.leaves.length ? 2 : gap.missing;
        eol = gap.eol || markdown.slice(0, base + at).match(/(\r?\n)[^\n]*$/u)?.[1] || "\n";
        const updated = surface.source.slice(0, at) + eol.repeat(count) + surface.source.slice(at);
        const first = proseGap(updated, node, documentEnd)?.leaves[0];
        if (!first) return null;
        caret = first.start;
      }
      const offset = base + at, insert = eol.repeat(count);
      const proseInput = owned && (owned.end <= offset ? owned : owned.start >= offset
        ? { start: owned.start + insert.length, end: owned.end + insert.length } : undefined);
      return { markdown: markdown.slice(0, offset) + insert + markdown.slice(offset),
        selection: { start: base + caret, end: base + caret }, proseInput };
    }
    function intersectsDirected(node: PositionedNode): boolean {
      const range = nodeRange(node);
      if (!range || end < range.start || local > range.end) return false;
      return !!node.data?.hProperties?.dir || !!node.children?.some(intersectsDirected);
    }
  }
}

/** Split active inline wrappers before inserting a block boundary. Only the
 * selected source and its crossing delimiters change; no document serialization.
 */
export function insertVisualParagraph(markdown: string, selection: EditorSelection, owned?: EditorSelection): EditorSnapshot | null {
  const gap = planGapEnter(markdown, selection, owned);
  if (gap !== undefined) return gap;
  const target = validSelection(selection, markdown.length);
  const deletions: EditorSelection[] = [];
  const closings: Array<{ at: number; text: string; depth: number }> = [];
  const openings: Array<{ at: number; text: string; depth: number }> = [];
  function visit(node: PositionedNode, depth: number): void {
    // Child delimiter removals must be known before resolving the parent's
    // surviving boundary. Raw child markers can hide whitespace or empty spans.
    for (const child of node.children ?? []) visit(child, depth + 1);
    const delimiter = inlineFormattingDelimiter(markdown, node, depth);
    if (!delimiter) return;
    const trim = node.type !== "link";
    if (target.start >= delimiter.open.end && target.start <= delimiter.close.start) {
      const before = remainingSourceBoundary(markdown,
        { start: delimiter.open.end, end: target.start }, deletions, trim, closings);
      if (before.empty) deletions.push(delimiter.open);
      else closings.push({ at: before.end, text: delimiter.close.text, depth });
    }
    if (target.end >= delimiter.open.end && target.end <= delimiter.close.start) {
      const after = remainingSourceBoundary(markdown,
        { start: target.end, end: delimiter.close.start }, deletions, trim, openings);
      if (after.empty) deletions.push(delimiter.close);
      else openings.push({ at: after.start, text: delimiter.open.text, depth });
    }
  }
  visit(parseForumMarkdown(markdown) as PositionedNode, 0);
  const insertions = new Map<number, string>();
  for (const item of closings.sort((a, b) => b.depth - a.depth)) {
    insertions.set(item.at, (insertions.get(item.at) ?? "") + item.text);
  }
  insertions.set(target.start, (insertions.get(target.start) ?? "") + "\n\n");
  for (const item of openings.sort((a, b) => a.depth - b.depth)) {
    insertions.set(item.at, (insertions.get(item.at) ?? "") + item.text);
  }
  deletions.push(target);
  const result = applySourceEditPlan(markdown, deletions, insertions);
  let afterStart = target.end;
  while (afterStart < markdown.length) {
    const deleted = deletions.find((range) => range.start <= afterStart && afterStart < range.end);
    if (deleted) afterStart = deleted.end;
    else if (/[ \t]/u.test(markdown[afterStart]!)) afterStart++;
    else break;
  }
  const caret = result.mapOffset(Math.max(afterStart, ...openings.map((item) => item.at)), true);
  return { markdown: result.markdown, selection: { start: caret, end: caret } };
}

/** At a source-backed empty field, both keys act on the adjacent visible
 * boundary. Only Backspace also joins two populated paragraphs. */
export function joinVisualParagraph(markdown: string, selection: EditorSelection,
  direction: "backward" | "forward" = "backward", owned?: EditorSelection): EditorSnapshot | null {
  if (selection.start !== selection.end) return null;
  for (const segment of proseSurfaces(markdown)) {
    const base = segment.start, local = selection.start - base;
    if (local < 0 || local > segment.source.length) continue;
    const root = parseForumMarkdown(segment.source) as PositionedNode;
    const blocks = visibleProseBlocks(segment.source, root.children ?? [], base + segment.source.length === markdown.length, segment.afterTable);
    for (let index = 1; index < blocks.length; index++) {
      const rightBlock = blocks[index]!, leftBlock = blocks[index - 1]!;
      if ("slot" in leftBlock || "slot" in rightBlock) {
        let leftNode = "slot" in leftBlock ? undefined : leftBlock.node;
        // A gap after a quote belongs to the surrounding document, not its
        // quoted contents. Only use the final editable quoted paragraph as a
        // caret target; never join through the quote's source marker.
        while (leftNode?.type === "blockquote" && "slot" in rightBlock) leftNode = leftNode.children?.at(-1);
        const leftEnd = "slot" in leftBlock ? leftBlock.slot.end : leftNode
          ? paragraphTextEdge(segment.source, leftNode, "end", owned, base, true) : undefined;
        const rightStart = "slot" in rightBlock ? rightBlock.slot.start : paragraphTextEdge(segment.source, rightBlock.node, "start", owned, base, true);
        if (leftEnd === undefined || rightStart === undefined || local !== (direction === "backward" ? rightStart : leftEnd)) continue;
        // Between two slots, combine their input on one still-editable row.
        // Otherwise use the same slot boundary computed by the renderer.
        const ranges = "slot" in rightBlock ? ("slot" in leftBlock ? rightBlock.slot.leading : rightBlock.slot.collapse)
          : "slot" in leftBlock ? leftBlock.slot.collapse : [];
        const removals = ranges.map(({ start, end }) => ({ start: base + start, end: base + end }));
        const result = applySourceEditPlan(markdown, removals, new Map());
        const seam = "slot" in leftBlock && !("slot" in rightBlock) ? rightStart : leftEnd;
        const caret = result.mapOffset(base + seam, false);
        return { markdown: result.markdown, selection: { start: caret, end: caret },
          proseInput: owned && { start: result.mapOffset(owned.start, false), end: result.mapOffset(owned.end, false) } };
      }
      if (direction === "forward") continue;
      const current = rightBlock.node, previous = leftBlock.node;
      if (current.type !== "paragraph" || previous.type !== "paragraph") continue;
      let first = current;
      while (first.children?.length) first = first.children[0]!;
      const firstRange = nodeRange(first);
      const visibleStart = firstRange ? includeVisualWhitespace(segment.source, firstRange).start : undefined;
      const currentRange = nodeRange(current);
      const previousRange = nodeRange(previous);
      if (first.type !== "text" || visibleStart === undefined || !currentRange || !previousRange
        || selection.start !== base + visibleStart) continue;
      const start = base + previousRange.end;
      const currentStart = includeVisualWhitespace(segment.source, currentRange).start;
      const end = base + currentStart;
      const gap = markdown.slice(start, end);
      if (!/^[ \t\r\n]*\n[ \t\r\n]*$/u.test(gap)) continue;
      // Keep spaces belonging to either paragraph; delete only their separator.
      const leading = gap.match(/^[ \t]*/u)?.[0] ?? "";
      const removals = [{ start: start + leading.length, end }];
      const insertions = new Map<number, string>();
      const previousDirection = paragraphDirectionSuffix(segment.source, previous);
      if (previousDirection) {
        // A join retains the preceding paragraph and its explicit block style.
        // Move its marker to the new terminal position, replacing a right-side
        // marker so neither becomes literal text inside the merged paragraph.
        removals.push({ start: base + previousDirection.start,
          end: base + previousDirection.end });
        const currentDirection = paragraphDirectionSuffix(segment.source, current);
        if (currentDirection) removals.push({ start: base + currentDirection.start,
          end: base + currentDirection.end });
        insertions.set(base + currentRange.end, previousDirection.source);
      }
      const rewrites = new Map<number, string>();
      // Underscores cannot delimit emphasis inside a word after joining. Keep
      // the same style using asterisks, changing only the affected wrappers.
      for (const [boundary, side] of [[previous, "left"], [current, "right"]] as const) {
        let node = side === "left" ? boundary.children?.at(-1) : boundary.children?.[0];
        while (node) {
          const delimiter = inlineFormattingDelimiter(segment.source, node, 0);
          if (!delimiter) break;
          if (/^_{1,2}$/u.test(delimiter.open.text)) {
            for (const range of [delimiter.open, delimiter.close]) {
              for (let at = range.start; at < range.end; at++) rewrites.set(base + at, "*");
            }
          }
          node = side === "left" ? node.children?.at(-1) : node.children?.[0];
        }
      }
      let left = previous.children?.at(-1);
      let right = current.children?.[0];
      let leftEnd = previousDirection?.start ?? previousRange.end;
      let rightStart = currentStart;
      // Adjacent equal wrappers must coalesce: **a****b** would expose the
      // middle delimiter run as text instead of joining the two bold words.
      while (!leading && left && right && left.type === right.type) {
        const leftDelimiter = inlineFormattingDelimiter(segment.source, left, 0);
        const rightDelimiter = inlineFormattingDelimiter(segment.source, right, 0);
        if (!leftDelimiter || !rightDelimiter || leftDelimiter.close.end !== leftEnd
          || rightDelimiter.open.start !== rightStart
          || canonicalEmphasisDelimiter(leftDelimiter.open.text) !== canonicalEmphasisDelimiter(rightDelimiter.open.text)
          || canonicalEmphasisDelimiter(leftDelimiter.close.text) !== canonicalEmphasisDelimiter(rightDelimiter.close.text)) break;
        removals.push({ start: base + leftDelimiter.close.start,
          end: base + leftDelimiter.close.end });
        removals.push({ start: base + rightDelimiter.open.start,
          end: base + rightDelimiter.open.end });
        leftEnd = leftDelimiter.close.start;
        rightStart = rightDelimiter.open.end;
        left = left.children?.at(-1);
        right = right.children?.[0];
      }
      const result = applySourceEditPlan(markdown, removals, insertions, rewrites);
      const caret = result.mapOffset(selection.start, false);
      return { markdown: result.markdown, selection: { start: caret, end: caret } };
    }
  }
  return null;
}

function nodeRange(node: PositionedNode): EditorSelection | null {
  const start = node.position?.start.offset;
  const end = node.position?.end.offset;
  return Number.isSafeInteger(start) && Number.isSafeInteger(end) && start! <= end!
    ? { start: start!, end: end! }
    : null;
}

function inlineFormattingDelimiter(
  markdown: string,
  node: PositionedNode,
  depth: number,
): FormattingDelimiter | null {
  if (!CLEARABLE_INLINE_NODE_TYPES.has(node.type)) return null;
  const range = nodeRange(node);
  const children = (node.children ?? [])
    .map(nodeRange)
    .filter((item): item is EditorSelection => item !== null);
  if (!range || children.length === 0) return null;

  const contentStart = Math.min(...children.map((item) => item.start));
  const contentEnd = Math.max(...children.map((item) => item.end));
  if (contentStart <= range.start || contentEnd >= range.end) return null;

  const open = {
    start: range.start,
    end: contentStart,
    text: markdown.slice(range.start, contentStart),
  };
  const close = {
    start: contentEnd,
    end: range.end,
    text: markdown.slice(contentEnd, range.end),
  };
  if (!open.text || !close.text) return null;
  if (node.type === "link" && (open.text !== "[" || !close.text.startsWith("]("))) return null;
  return { depth, open, close };
}

function paragraphDirectionSuffix(markdown: string, node: PositionedNode):
  (EditorSelection & { source: string }) | null {
  const direction = node.data?.hProperties?.dir;
  if (direction !== "ltr" && direction !== "rtl") return null;
  const range = nodeRange(node);
  if (!range) return null;
  const match = /[ \t]+\{:vico-dir=(ltr|rtl)\}$/u.exec(markdown.slice(range.start, range.end));
  return match ? { start: range.end - match[0].length, end: range.end, source: match[0] } : null;
}

function canonicalEmphasisDelimiter(text: string): string {
  return /^_{1,2}$/u.test(text) ? "*".repeat(text.length) : text;
}

function mergeDeletionRanges(ranges: EditorSelection[]): EditorSelection[] {
  const sorted = [...ranges].sort((left, right) => left.start - right.start || left.end - right.end);
  const merged: EditorSelection[] = [];
  for (const range of sorted) {
    const previous = merged[merged.length - 1];
    if (!previous || range.start > previous.end) {
      merged.push({ ...range });
      continue;
    }
    previous.end = Math.max(previous.end, range.end);
  }
  return merged;
}

/** Resolve a boundary after child delimiter deletions, without serializing any
 * surviving source. Links keep their boundary spaces; emphasis cannot wrap them.
 */
function remainingSourceBoundary(
  markdown: string, range: EditorSelection, deletions: EditorSelection[], trimWhitespace: boolean,
  childInsertions: ReadonlyArray<{ at: number; text: string }>,
): EditorSelection & { empty: boolean } {
  let { start, end } = range;
  while (start < end) {
    const deleted = deletions.find((item) => item.start <= start && start < item.end);
    if (deleted) start = Math.min(end, deleted.end);
    else if (trimWhitespace && /\s/u.test(markdown[start]!)) start++;
    else break;
  }
  while (start < end) {
    const deleted = deletions.find((item) => item.start < end && end <= item.end);
    if (deleted) end = Math.max(start, deleted.start);
    else if (trimWhitespace && /\s/u.test(markdown[end - 1]!)) end--;
    else break;
  }
  // A child's inserted wrapper is also part of the surviving raw boundary.
  // In particular, [ space text ] can stay within outer emphasis because the
  // link brackets/target, rather than its label spaces, meet that delimiter.
  const anchors = childInsertions.filter((item) => item.at >= range.start && item.at <= range.end);
  const empty = start === end && anchors.length === 0;
  for (const item of anchors) {
    start = Math.min(start, item.at);
    end = Math.max(end, item.at);
  }
  return { start, end, empty };
}

function applySourceEditPlan(
  markdown: string, deletions: EditorSelection[], insertions: Map<number, string>,
  rewrites = new Map<number, string>(),
) {
  const mergedDeletions = mergeDeletionRanges(deletions);
  let next = "";
  let deletionIndex = 0;
  for (let index = 0; index <= markdown.length; index += 1) {
    next += insertions.get(index) ?? "";
    if (index === markdown.length) break;
    while (
      deletionIndex < mergedDeletions.length
      && mergedDeletions[deletionIndex]!.end <= index
    ) {
      deletionIndex += 1;
    }
    const deletion = mergedDeletions[deletionIndex];
    if (deletion && deletion.start <= index && index < deletion.end) continue;
    next += rewrites.get(index) ?? markdown[index]!;
  }

  function mapOffset(offset: number, includeInsertionAtBoundary: boolean): number {
    const bounded = Math.min(Math.max(Math.trunc(offset), 0), markdown.length);
    let mapped = bounded;
    for (const deletion of mergedDeletions) {
      if (deletion.end <= bounded) mapped -= deletion.end - deletion.start;
      else if (deletion.start < bounded) mapped -= bounded - deletion.start;
    }
    for (const [position, text] of insertions) {
      if (position < bounded || (includeInsertionAtBoundary && position === bounded)) {
        mapped += text.length;
      }
    }
    for (const [position, text] of rewrites) {
      if (position < bounded && !mergedDeletions.some((range) => range.start <= position && position < range.end)) {
        mapped += text.length - 1;
      }
    }
    return mapped;
  }

  return { markdown: next, mapOffset };
}

/** Rebuilt inline delimiters next to punctuation sometimes need a
 * literal character reference on the selected side (as mdast serialization does).
 * This changes no displayed character and leaves unselected source untouched.
 */
function protectSelectedInlineBoundaries(
  markdown: string, target: EditorSelection, insertions: Map<number, string>,
  deletions: EditorSelection[], rewrites: Map<number, string>,
): void {
  // Use the actual reopened-link anchor: deleted child delimiters can move it
  // past target.end. A literal selected ! must not turn that link into an image.
  function previousSourceOffset(at: number): number {
    let previous = at - 1;
    while (previous >= 0) {
      const deleted = deletions.find((range) => range.start <= previous && previous < range.end);
      if (!deleted) break;
      previous = deleted.start - 1;
    }
    return previous;
  }
  for (const [at, text] of insertions) {
    if (!text.startsWith("[")) continue;
    const previous = previousSourceOffset(at);
    if (previous < target.start || previous >= target.end || markdown[previous] !== "!") continue;
    let escapes = 0;
    for (let offset = previousSourceOffset(previous); offset >= 0 && markdown[offset] === "\\"; offset = previousSourceOffset(offset)) escapes++;
    if (escapes % 2 === 0) rewrites.set(previous, "&#33;");
  }
  const punctuation = /[\p{P}\p{S}]/u;
  // Inspect the neighbor of the outer delimiter family, not of the entire
  // mixed run: in ~~** the stars determine whether ~~ can open; **~~ is the
  // symmetric closing case. Homogeneous *** still belongs to one family.
  const openingAttention = /^([*_~])\1*/u;
  const closingAttention = /([*_~])\1*$/u;
  function encode(at: number, value: string): void {
    if (!value || /\s/u.test(value) || punctuation.test(value)) return;
    rewrites.set(at, `&#${value.codePointAt(0)!};`);
    if (value.length > 1) deletions.push({ start: at + 1, end: at + value.length });
  }
  const opening = insertions.get(target.end);
  if (opening && /^[*_~]/u.test(opening)) {
    const next = opening.replace(openingAttention, "")[0] ?? markdown[target.end] ?? "";
    const previous = Array.from(markdown.slice(target.start, target.end)).at(-1) ?? "";
    if (punctuation.test(next)) encode(target.end - previous.length, previous);
  }
  const closing = insertions.get(target.start);
  if (closing && /[*_~]$/u.test(closing)) {
    const previous = Array.from(closing.replace(closingAttention, "")).at(-1)
      ?? Array.from(markdown.slice(0, target.start)).at(-1) ?? "";
    const next = Array.from(markdown.slice(target.start, target.end))[0] ?? "";
    if (punctuation.test(previous)) encode(target.start, next);
  }
}

/**
 * Remove supported inline text formatting from exactly the requested source range.
 * Structural Markdown and protected technical content stay intact. Formatting which
 * crosses a selection boundary is split so unselected text keeps its original style.
 */
export function clearInlineMarkdownFormatting(
  markdown: string,
  targetSelection: EditorSelection,
  selectionAfter: EditorSelection = targetSelection,
): MarkdownFormattingClearResult {
  const target = validSelection(targetSelection, markdown.length);
  const preserved = validSelection(selectionAfter, markdown.length);
  if (target.start === target.end || markdown.length === 0) {
    return { markdown, selection: preserved };
  }

  const root = parseForumMarkdown(markdown) as PositionedNode;
  const deletions: EditorSelection[] = [];
  const rewrites = new Map<number, string>();
  const closeAtStart: Array<{ depth: number; text: string; at: number }> = [];
  const openAtEnd: Array<{ depth: number; text: string; at: number }> = [];

  // Strike is idempotent. At a rebuilt seam, keeping another strike inside
  // the active one can turn ~~**~~( into an early closing pair. Remove only
  // redundant wrappers crossed by Clear or exposed at its new boundary; keep
  // the source text and all other wrappers in the existing source-edit plan.
  const redundantStrike = new Set<PositionedNode>();
  function findRedundantStrike(
    node: PositionedNode, ancestors: Array<{ type: string; delimiter: FormattingDelimiter }> = [],
  ): void {
    const delimiter = inlineFormattingDelimiter(markdown, node, ancestors.length);
    if (delimiter && node.type === "delete") {
      const redundant = ancestors.some((ancestor, index) => {
        const outer = ancestor.delimiter;
        if (ancestor.type !== "delete" || target.start >= outer.close.start || target.end <= outer.open.end) return false;
        if (target.start < delimiter.close.end && target.end > delimiter.open.start) return true;
        const gap = target.end <= delimiter.open.start
          ? { start: target.end, end: delimiter.open.start }
          : { start: delimiter.close.end, end: target.start };
        const intervening = ancestors.slice(index + 1)
          .flatMap((item) => [item.delimiter.open, item.delimiter.close]);
        return remainingSourceBoundary(markdown, gap, intervening, true, []).empty;
      });
      if (redundant) {
        redundantStrike.add(node);
        deletions.push(delimiter.open, delimiter.close);
      }
    }
    const next = delimiter ? [...ancestors, { type: node.type, delimiter }] : ancestors;
    for (const child of node.children ?? []) findRedundantStrike(child, next);
  }
  findRedundantStrike(root);

  function visit(node: PositionedNode, depth: number): void {
    for (const child of node.children ?? []) visit(child, depth + 1);
    const delimiter = redundantStrike.has(node) ? null : inlineFormattingDelimiter(markdown, node, depth);
    if (delimiter) {
      const contentStart = delimiter.open.end;
      const contentEnd = delimiter.close.start;
      if (target.start < contentEnd && target.end > contentStart) {
        if ((target.start > contentStart || target.end < contentEnd) && /^_{1,2}$/u.test(delimiter.open.text)) {
          for (const range of [delimiter.open, delimiter.close]) {
            for (let at = range.start; at < range.end; at++) rewrites.set(at, "*");
            range.text = canonicalEmphasisDelimiter(range.text);
          }
        }
        if (target.start <= contentStart) {
          deletions.push({ start: delimiter.open.start, end: delimiter.open.end });
        } else {
          const before = remainingSourceBoundary(markdown,
            { start: contentStart, end: target.start }, deletions, node.type !== "link", closeAtStart);
          if (before.empty) deletions.push(delimiter.open);
          else closeAtStart.push({ depth, text: delimiter.close.text, at: before.end });
        }

        if (target.end >= contentEnd) {
          deletions.push({ start: delimiter.close.start, end: delimiter.close.end });
        } else {
          const after = remainingSourceBoundary(markdown,
            { start: target.end, end: contentEnd }, deletions, node.type !== "link", openAtEnd);
          if (after.empty) deletions.push(delimiter.close);
          else openAtEnd.push({ depth, text: delimiter.open.text, at: after.start });
        }
      }
    }
  }
  visit(root, 0);

  const insertions = new Map<number, string>();
  for (const item of closeAtStart.sort((left, right) => right.depth - left.depth)) {
    insertions.set(item.at, (insertions.get(item.at) ?? "") + item.text);
  }
  for (const item of openAtEnd.sort((left, right) => left.depth - right.depth)) {
    insertions.set(item.at, (insertions.get(item.at) ?? "") + item.text);
  }

  protectSelectedInlineBoundaries(markdown, target, insertions, deletions, rewrites);
  const { markdown: next, mapOffset } = applySourceEditPlan(markdown, deletions, insertions, rewrites);

  if (preserved.start === preserved.end) {
    const caret = mapOffset(preserved.start, true);
    return { markdown: next, selection: { start: caret, end: caret } };
  }
  return {
    markdown: next,
    selection: {
      start: mapOffset(preserved.start, true),
      end: mapOffset(preserved.end, false),
    },
  };
}

/**
 * Return only leaf text spans which a future WYSIWYG surface can edit safely.
 * All Markdown punctuation, links, code, HTML, tables and unknown nodes remain
 * untouched. Unrecognized syntax is never reserialized or silently discarded.
 */
export function editableVisualTextRanges(markdown: string, owned?: EditorSelection, base = 0): EditorSelection[] {
  // Markdown parsers omit whitespace-only paragraphs. The visual surface still
  // exposes this range so native typing can continue after an initial space.
  if (/^[\t ]+$/u.test(markdown)) return [{ start: 0, end: markdown.length }];
  return visualTextNodeRanges(markdown, parseForumMarkdown(markdown) as PositionedNode, owned, base);
}

function visualTextNodeRanges(markdown: string, root: PositionedNode, owned: EditorSelection | undefined, base: number) {
  const ranges: EditorSelection[] = [];
  function visit(node: PositionedNode): void {
    if (node.type === "text") {
      const start = node.position?.start.offset;
      const end = node.position?.end.offset;
      if (start !== undefined && end !== undefined && start < end) {
        ranges.push(includeVisualWhitespace(markdown, { start, end }, owned, base));
      }
      return;
    }
    // Link labels are editable only for explicit [label](target) links.
    if (node.type === "link") {
      if (hasEditableLinkLabel(markdown, node)) {
        for (const child of node.children ?? []) visit(child);
      }
      return;
    }
    // Only containers explicitly known to be plain/ordinary Markdown may be traversed.
    if (!new Set([
      "root", "paragraph", "heading", "emphasis", "strong", "delete", "blockquote",
      "list", "listItem",
    ]).has(node.type)) return;
    for (const child of node.children ?? []) visit(child);
  }
  visit(root);
  return ranges;
}

/** Leading prose indentation is omitted by Markdown's text-node positions. Keep
 * it in the editable leaf, so a native-input echo never strips it and moves caret. */
export function includeVisualWhitespace(markdown: string, range: EditorSelection,
  owned?: EditorSelection, base = 0): EditorSelection {
  const lineStart = markdown.lastIndexOf("\n", range.start - 1) + 1;
  const start = /^[\t ]+$/u.test(markdown.slice(lineStart, range.start)) ? lineStart : range.start;
  // Ordinary end-of-source whitespace retains the existing visual editor contract.
  let end = /^[\t ]+$/u.test(markdown.slice(range.end)) ? markdown.length : range.end;
  // CommonMark omits horizontal suffixes before EOL. A native input echo owns
  // exactly its recorded suffix on the same parsed leaf, not the old paragraph tail.
  if (owned?.start === base + start && owned.end > base + end && owned.end <= base + markdown.length
    && /^[\t ]+$/u.test(markdown.slice(end, owned.end - base))) end = owned.end - base;
  return { start, end };
}

export function hasTrailingProseSeparator(markdown: string): boolean {
  return /(?:\r?\n){2}$/u.test(markdown);
}

/**
 * A visual text edit is permitted only inside a single parsed text leaf.
 * null means the visual surface must offer switching to Markdown mode instead.
 */
export function editVisualText(
  history: EditorHistory,
  range: EditorSelection,
  replacement: string,
  selectionAfter?: EditorSelection,
): EditorHistory | null {
  const markdown = history.current.markdown;
  const { start, end } = range;
  if (!Number.isSafeInteger(start) || !Number.isSafeInteger(end) ||
    start < 0 || end < start || end > markdown.length) return null;
  const scope = spoilerEditScope(markdown, range);
  if (scope === false) return null;
  const ordinary = ordinaryProseInput(markdown, range, history.current.proseInput);
  let separator = "";
  if (scope) {
    if (!ordinary) {
      const slot = spoilerBlankLeaf(scope.source, scope.start, history.current.proseInput);
      if (slot ? start !== slot.start || end !== slot.end
        : !editableVisualTextRanges(scope.source, history.current.proseInput, scope.start)
          .some(span => start >= scope.start + span.start && end <= scope.start + span.end)) return null;
    }
    // Never consume the blank source tail or the line ending before the closer.
    if (end === scope.start + scope.source.length && replacement && !replacement.endsWith("\n")) separator = scope.eol;
  } else if (!ordinary && markdown.length !== 0 && !(start === markdown.length && end === start && hasTrailingProseSeparator(markdown)) && !editableVisualTextRanges(markdown)
    .some((span) => start >= span.start && end <= span.end)) return null;
  const proseInput = (scope || ordinary) && /[\t ]$/u.test(replacement)
    ? { start, end: start + replacement.length } : undefined;
  const next = markdown.slice(0, start) + replacement + separator + markdown.slice(end);
  const cursor = start + replacement.length;
  const before = history.current.selection.start >= start && history.current.selection.end <= end
    ? history.current.selection
    : range;
  return recordEditorEdit(history, next, before, selectionAfter ?? { start: cursor, end: cursor },
    history.current.excludedAttachments, proseInput);
}
