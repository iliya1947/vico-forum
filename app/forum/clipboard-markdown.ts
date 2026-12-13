import { parseTableCellMarkdown } from "./table-code";
import { inlineCodeMarkdown, textareaMarkdown } from "./editor-document";
import { parseForumMarkdown } from "../markdown-syntax";
import { segmentTechnicalMarkdown, serializeTable } from "./technical-markdown";

const tick = String.fromCharCode(96);

function escapeText(value: string): string {
  return value.replace(/\\|`|\*|_|<|>|\[|\]|~|&/gu,
    (char) => char === "&" ? "&amp;" : "\\" + char);
}

function textAsMarkdown(value: string, rawCodeLines?: ReadonlySet<number>): string {
  return value.split("\n").map((line, index) => {
    // Raw tabs are code only when the whole Markdown document parses them so.
    if (/^ {0,3}\t/u.test(line) && (!rawCodeLines || rawCodeLines.has(index))) return line;
    // Markdown would parse four leading spaces as an indented code
    // block and display our literal-text escapes instead of decoding them.
    // One structural character reference preserves the whitespace as prose.
    const prefix = /^ {4}/u.test(line) ? "&#32;" : "";
    const escaped = prefix ? prefix + escapeText(line.slice(1)) : escapeText(line);
    // Vico parses spoilers and tables before CommonMark, and directions after
    // CommonMark. Protect their source syntax on the literal clipboard path.
    // A genuine indented-code line returned above remains byte-for-byte raw.
    const literal = escaped
      .replace(/\|/gu, "\\|")
      .replace(/\{:vico-dir=(?:ltr|rtl)\}/gu, "\\$&")
      .replace(/^:::spoiler(?=[ \t]|$)/u, "\\:::spoiler")
      .replace(/^:::[ \t]*$/u, "\\$&");
    // Neutralize marker punctuation, not the digits of an ordered marker.
    return literal.replace(/^([ \t]{0,3})(#{1,6}|[>+\-=]|\d+[.)])(?=\s|$)/u,
      (_, indent: string, marker: string) => indent + marker.slice(0, -1) + "\\" + marker.slice(-1))
      .replace(/^([ \t]{0,3})(-{2,}|={2,})(?=\s|$)/u,
        (_, indent: string, rule: string) => indent + "\\" + rule);
  }).join("\n");
}

// Clipboard prose uses compact paragraph spacing, but fenced code created from
// <pre> must retain its original blank lines. The generated fence is longer than
// every backtick run within the code, so it cannot close inside the code body.
function normalizeClipboardProse(source: string): string {
  const fence = /^(`{3,})\n[\s\S]*?^\1(?=\n|$)/gmu;
  const compact = (value: string) => value.replace(/\n{3,}/gu, "\n\n");
  let end = 0;
  let normalized = "";
  for (const match of source.matchAll(fence)) {
    const start = match.index;
    if (start === undefined) continue;
    normalized += compact(source.slice(end, start));
    normalized += match[0];
    end = start + match[0].length;
  }
  return (normalized + compact(source.slice(end))).trim();
}

/**
 * Converts only safe structural formatting; external styles, scripts and
 * executable content are never transferred. Unsupported structures return
 * null so the caller can use a labelled plain-text fallback.
 */
interface ClipboardHtmlFragment {
  markdown: string;
  explicitCode: boolean;
  hasPre: boolean;
  lists: number;
  breaks: number;
  captionAsText: boolean;
}

function decodeClipboardHtml(html: string): { fragment: ClipboardHtmlFragment | null; hasTableCaption: boolean } {
  // Preserve the existing filtering rules even when both clipboard formats are present.
  const declaresCaption = /<caption(?=[\s/>])/iu.test(html);
  if (html.length > 100_000 || typeof DOMParser === "undefined") return { fragment: null, hasTableCaption: declaresCaption };
  // DOMParser may relocate <script> into the document head before traversal.
  if (/<\s*\/?\s*(?:script|style|svg|iframe|object|embed|form|img)\b/iu.test(html)) {
    return { fragment: null, hasTableCaption: declaresCaption };
  }
  const doc = new DOMParser().parseFromString(html, "text/html");
  const hasTableCaption = !!doc.body.querySelector("table > caption");
  let valid = true;
  let captionAsText = false;
  let explicitCode = false;
  let hasPre = false;
  let lists = 0;
  let breaks = 0;
  function plain(element: Node): string {
    return element.textContent ?? "";
  }
  function children(node: Node): string {
    const parts: string[] = [];
    let literal = "";
    function flushText() {
      if (!literal) return;
      // Encode complete literal lines, never the Markdown emitted by elements.
      // One reference preserves a code-width indent as prose and also keeps
      // leading whitespace inside a real formatting delimiter representable.
      parts.push(literal.replace(/[\x21-\x2f\x3a-\x40\x5b-\x60\x7b-\x7e]/gu, "\\$&")
        .replace(/^(?: {4}| {0,3}\t)/gmu, indent => (indent[0] === "\t" ? "&#9;" : "&#32;") + indent.slice(1)));
      literal = "";
    }
    function append(child: Node) {
      if (child.nodeType === 3) { literal += child.nodeValue ?? ""; return; }
      if (child.nodeType !== 1) return;
      const element = child as Element;
      const name = element.tagName.toLowerCase();
      // These elements do not start a Markdown run. A literal indent may span
      // any number of their children or following sibling text nodes.
      if (["span", "li", "tbody", "thead"].includes(name)) {
        for (const nested of element.childNodes) append(nested);
        return;
      }
      flushText();
      parts.push(convert(element, name));
    }
    for (const child of node.childNodes) append(child);
    flushText();
    return parts.join("");
  }
  function listItems(element: Element, ordered: boolean): string {
    const items = [...element.children].filter((child): child is HTMLLIElement => child.tagName.toLowerCase() === "li");
    if (!items.length || items.length !== element.children.length) { valid = false; return ""; }
    const list = ordered ? element as HTMLOListElement : null;
    const start = list?.start ?? 1;
    // Ordinal resets, reversed direction and non-decimal markers cannot round-trip.
    if (list && (list.reversed || (list.hasAttribute("type") && list.type !== "1")
      || start < 0 || start + items.length - 1 > 999_999_999
      || items.some((item, index) => item.hasAttribute("value") && item.value !== start + index))) {
      valid = false;
      return "";
    }
    lists++;
    return "\n\n" + items.map((item, i) => {
      const marker = ordered ? String(start + i) + ". " : "- ";
      const indent = " ".repeat(marker.length);
      return marker + children(item).trim().replace(/\n/gu, "\n" + indent);
    }).join("\n") + "\n\n";
  }
  function table(element: Element): string {
    const rows = [...element.querySelectorAll("tr")];
    if (rows.length === 0 || rows.length > 200) { valid = false; return ""; }
    const values = rows.map((row) =>
      [...row.children].map((cell) => {
        if (cell.hasAttribute("rowspan") || cell.hasAttribute("colspan")
          || !["th", "td"].includes(cell.tagName.toLowerCase())
          || cell.querySelector("table, br, p, div, ul, ol, pre")) valid = false;
        return plain(cell);
      }));
    const width = values[0]?.length ?? 0;
    if (width < 2 || width > 40 || values.some((row) => row.length !== width || row.some((v) => v.includes("\n")))) {
      valid = false; return "";
    }
    const caption = [...element.children].find(child => child.tagName === "CAPTION");
    // The existing Markdown table model has no caption field. Keep the visible
    // caption and table together in one edit; the caller reports the change in representation.
    const captionSource = caption ? children(caption).trim() : "";
    if (captionSource) captionAsText = true;
    return "\n\n" + (captionSource ? captionSource + "\n\n" : "")
      + serializeTable(values[0]!, values.slice(1)) + "\n\n";
  }
  function convert(element: Element, name: string): string {
    if (["script", "style", "svg", "iframe", "object", "embed", "form", "img"].includes(name)) {
      valid = false;
      return "";
    }
    const inner = () => children(element);
    if (["b", "strong"].includes(name)) return "**" + inner() + "**";
    if (["em", "i"].includes(name)) return "_" + inner() + "_";
    if (name === "s" || name === "del") return "~~" + inner() + "~~";
    if (name === "code") {
      explicitCode = true;
      return inlineCodeMarkdown(plain(element));
    }
    if (name === "pre") {
      explicitCode = true;
      hasPre = true;
      const value = plain(element).replace(/\r\n/gu, "\n");
      return "\n\n" + tick.repeat(3 + Math.max(0, ...[...value.matchAll(/\x60+/gu)].map((m) => m[0].length - 2)))
        + "\n" + value + "\n" + tick.repeat(3 + Math.max(0, ...[...value.matchAll(/\x60+/gu)].map((m) => m[0].length - 2))) + "\n\n";
    }
    if (name === "a") {
      const href = element.getAttribute("href") ?? "";
      if (!/^https?:\/\//iu.test(href) || (/[\s()<>]/u.test(href) || [...href].some((character) => character.charCodeAt(0) < 32))) { valid = false; return plain(element); }
      return "[" + inner() + "](" + href + ")";
    }
    if (name === "br") { breaks++; return String.fromCharCode(92, 10); }
    if (["p", "div"].includes(name)) return "\n\n" + inner() + "\n\n";
    if (/^h[1-6]$/u.test(name)) return "\n\n" + "#".repeat(Number(name[1])) + " " + inner() + "\n\n";
    if (name === "blockquote") return "\n\n" + inner().trim().split("\n").map((line) => "> " + line).join("\n") + "\n\n";
    if (name === "ul") return listItems(element, false);
    if (name === "ol") return listItems(element, true);
    if (name === "table") return table(element);
    valid = false;
    return inner();
  }
  const source = normalizeClipboardProse(children(doc.body));
  return { fragment: valid ? { markdown: source, explicitCode, hasPre, lists, breaks, captionAsText } : null, hasTableCaption };
}

export type VisualClipboardPlan =
  | { kind: "ignore" }
  | { kind: "blocked" }
  | { kind: "plain"; text: string; fallback: boolean }
  | { kind: "spreadsheet"; text: string }
  | { kind: "rich"; source: string; captionAsText: boolean };

/** Compare only structures wholly owned by the insertion, not its neighbours. */
function clipboardStructure(markdown: string, start: number, end: number) {
  const ast = parseForumMarkdown(markdown);
  const lists: string[] = [];
  let breaks = 0;
  const stack: Array<{ node: typeof ast | (typeof ast.children)[number]; depth: number }> = [{ node: ast, depth: 0 }];
  while (stack.length) {
    const { node, depth } = stack.pop()!;
    const from = node.position?.start.offset, to = node.position?.end.offset;
    const within = from !== undefined && to !== undefined && from >= start && to <= end;
    if (within && node.type === "list") lists.push(JSON.stringify([depth, node.ordered, node.start, node.children.length]));
    if (within && node.type === "break") breaks++;
    if ("children" in node) {
      for (const child of [...node.children].reverse()) stack.push({
        node: child as (typeof ast.children)[number], depth: depth + Number(node.type === "list"),
      });
    }
  }
  return { lists, breaks, startsList: ast.children[0]?.type === "list", endsList: ast.children.at(-1)?.type === "list" };
}

function separateClipboardBlocks(source: string, before: string, after: string, startBlock: boolean, endBlock: boolean) {
  const eol = before.match(/\r?\n/u)?.[0] ?? after.match(/\r?\n/u)?.[0] ?? "\n";
  const preceding = before.match(/(?:\r?\n){1,2}$/u)?.[0].match(/\n/gu)?.length ?? 0;
  const following = after.match(/^(?:\r?\n){1,2}/u)?.[0].match(/\n/gu)?.length ?? 0;
  return (startBlock && before ? eol.repeat(2 - preceding) : "") + source
    + (endBlock && after ? eol.repeat(2 - following) : "");
}

// CommonMark separates adjacent lists by marker kind, not by blank-line count.
// Change only generated top-level markers, never surrounding source or list labels.
function alternateClipboardListMarkers(source: string): string {
  const markers: Array<{ index: number; value: string }> = [];
  for (const node of parseForumMarkdown(source).children) {
    if (node.type !== "list") continue;
    for (const item of node.children) {
      const at = item.position?.start.offset;
      if (at === undefined) continue;
      const marker = /^(\d{1,9})([.)])(?=\s)/u.exec(source.slice(at));
      if (node.ordered && marker) markers.push({ index: at + marker[1]!.length, value: marker[2] === "." ? ")" : "." });
      else if (!node.ordered && /^[-+*](?=\s)/u.test(source.slice(at))) {
        markers.push({ index: at, value: source[at] === "-" ? "+" : "-" });
      }
    }
  }
  return markers.reverse().reduce((value, marker) =>
    value.slice(0, marker.index) + marker.value + value.slice(marker.index + 1), source);
}

/** Select a representation before replacing anything in the document. */
export function planVisualClipboard(
  plain: string, html: string, forcePlain: boolean, { markdown, selection }: ClipboardPasteContext,
): VisualClipboardPlan {
  if (forcePlain) return plain ? { kind: "plain", text: plain, fallback: false } : { kind: "blocked" };
  if (!plain && !html) return { kind: "ignore" };
  const decoded = html ? decodeClipboardHtml(html) : null;
  const rich = decoded?.fragment;
  const tabularPlain = plain.includes("\t");
  // Do not replace a captioned table with another clipboard flavor that may omit its caption.
  if (decoded?.hasTableCaption && !rich?.markdown) return { kind: "blocked" };
  if (rich?.markdown && (!tabularPlain || rich.explicitCode || rich.lists || rich.breaks || rich.captionAsText)) {
    const before = markdown.slice(0, selection.start);
    const after = markdown.slice(selection.end);
    const original = rich.lists || rich.breaks ? clipboardStructure(rich.markdown, 0, rich.markdown.length) : null;
    const startsCode = rich.hasPre && /^`{3,}\n/u.test(rich.markdown);
    const endsCode = rich.hasPre && /\n`{3,}$/u.test(rich.markdown);
    const place = (value: string) => separateClipboardBlocks(value, before, after,
      startsCode || !!original?.startsList || rich.captionAsText,
      endsCode || !!original?.endsList || rich.captionAsText);
    let source = place(rich.markdown);
    if (original) {
      const keepsStructure = (insert: string) => {
        const joined = clipboardStructure(before + insert + after, before.length, before.length + insert.length);
        return JSON.stringify(joined.lists) === JSON.stringify(original.lists) && joined.breaks === rich.breaks;
      };
      const fallback: VisualClipboardPlan = plain && !rich.captionAsText
        ? { kind: "plain", text: plain, fallback: true } : { kind: "blocked" };
      // A terminal HTML br has no CommonMark hard-break equivalent.
      if (original.lists.length !== rich.lists || original.breaks !== rich.breaks) return fallback;
      if (!keepsStructure(source)) {
        const alternative = original.lists.length ? place(alternateClipboardListMarkers(rich.markdown)) : source;
        if (alternative === source || !keepsStructure(alternative)) return fallback;
        source = alternative;
      }
    }
    return { kind: "rich", source, captionAsText: rich.captionAsText };
  }
  if (tabularPlain) return { kind: "spreadsheet", text: plain };
  return plain ? { kind: "plain", text: plain, fallback: !!html } : { kind: "blocked" };
}

export interface ClipboardPasteContext {
  markdown: string;
  selection: { start: number; end: number };
}

export function clipboardPlainToMarkdown(text: string, context?: ClipboardPasteContext): string {
  // Share one physical-line view for escaping and contextual raw-code indices.
  // Existing Markdown source and the dedicated Advanced code path stay raw.
  text = textareaMarkdown(text);
  const initial = textAsMarkdown(text);
  if (!context || !/^ {0,3}\t/mu.test(text)) return initial;
  const { markdown, selection } = context;
  if (!Number.isSafeInteger(selection.start) || !Number.isSafeInteger(selection.end)
    || selection.start < 0 || selection.end < selection.start || selection.end > markdown.length) {
    return textAsMarkdown(text, new Set());
  }

  // Judge code versus prose using the actual source surrounding the selection.
  const candidate = markdown.slice(0, selection.start) + initial + markdown.slice(selection.end);
  const codes: Array<{ start: number; end: number }> = [];
  type MarkdownNode = {
    type: string;
    position?: { start: { offset?: number }; end: { offset?: number } };
    children?: readonly unknown[];
  };
  // Like the public renderer, treat spoiler bodies and table cells as their
  // own Markdown documents rather than parsing custom markers as root prose.
  function collectRendered(source: string, base = 0) {
    for (const segment of segmentTechnicalMarkdown(source)) {
      if (segment.kind === "prose") {
        collectWithOffset(parseForumMarkdown(segment.source), base + segment.span.start);
      } else if (segment.kind === "spoiler") {
        collectRendered(segment.body, base + segment.bodyStart);
      } else if (segment.kind === "protected") {
        collectWithOffset(parseForumMarkdown(segment.source), base + segment.span.start);
      } else if (segment.kind === "table") {
        for (const row of [segment.headers, ...segment.rows]) {
          for (const cell of row) collectWithOffset(parseTableCellMarkdown(cell.text), base + cell.span.start);
        }
      }
    }
  }
  function collectWithOffset(node: MarkdownNode, base: number) {
    const start = node.position?.start.offset, end = node.position?.end.offset;
    if (node.type === "code" && start !== undefined && end !== undefined) {
      codes.push({ start: base + start, end: base + end });
    }
    for (const child of node.children ?? []) {
      if (child && typeof child === "object" && "type" in child) collectWithOffset(child as typeof node, base);
    }
  }
  collectRendered(candidate);
  const codeLines = new Set<number>();
  let offset = selection.start;
  initial.split("\n").forEach((line, index) => {
    if (/^ {0,3}\t/u.test(line) && codes.some((code) => code.start <= offset && offset < code.end)) {
      codeLines.add(index);
    }
    offset += line.length + 1;
  });
  return textAsMarkdown(text, codeLines);
}
