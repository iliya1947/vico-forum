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
function decodeClipboardHtml(html: string): { markdown: string; explicitCode: boolean; hasPre: boolean } | null {
  if (html.length > 100_000 || typeof DOMParser === "undefined") return null;
  // DOMParser may relocate <script> into the document head before traversal.
  if (/<\s*\/?\s*(?:script|style|svg|iframe|object|embed|form|img)\b/iu.test(html)) return null;
  const doc = new DOMParser().parseFromString(html, "text/html");
  let valid = true;
  let explicitCode = false;
  let hasPre = false;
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
    const items = [...element.children].filter((child) => child.tagName.toLowerCase() === "li");
    if (items.length !== element.children.length) { valid = false; return ""; }
    return "\n" + items.map((item, i) => {
      const marker = ordered ? String(i + 1) + ". " : "- ";
      return marker + children(item).trim().replace(/\n/gu, "\n  ");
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
    return "\n\n" + serializeTable(values[0]!, values.slice(1)) + "\n\n";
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
    if (name === "br") return "\n";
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
  return valid ? { markdown: source, explicitCode, hasPre } : null;
}

export type VisualClipboardPlan =
  | { kind: "ignore" }
  | { kind: "blocked" }
  | { kind: "plain"; text: string; fallback: boolean }
  | { kind: "spreadsheet"; text: string }
  | { kind: "rich"; source: string };

/** Select a representation before replacing anything in the document. */
export function planVisualClipboard(
  plain: string, html: string, forcePlain: boolean, { markdown, selection }: ClipboardPasteContext,
): VisualClipboardPlan {
  if (forcePlain) return plain ? { kind: "plain", text: plain, fallback: false } : { kind: "blocked" };
  if (!plain && !html) return { kind: "ignore" };
  const rich = html ? decodeClipboardHtml(html) : null;
  const tabularPlain = plain.includes("\t");
  // Real code structure wins over a heuristic based only on tabs.
  if (rich?.markdown && (!tabularPlain || rich.explicitCode)) {
    let source = rich.markdown;
    if (rich.hasPre) {
      // A generated fence at the splice must start and close on its own line.
      // This does not trim existing text or add anything to the code body.
      const before = markdown.slice(0, selection.start);
      const after = markdown.slice(selection.end);
      const leading = /^`{3,}\n/u.test(source) && before && !before.endsWith("\n")
        ? "\n\n" : "";
      const trailing = /\n`{3,}$/u.test(source) && after && !after.startsWith("\n") ? "\n\n" : "";
      source = leading + source + trailing;
    }
    return { kind: "rich", source };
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
