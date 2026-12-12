export interface SourceSpan { start: number; end: number }
export interface TableCell { text: string; span: SourceSpan }
export interface MarkdownTable {
  kind: "table";
  span: SourceSpan;
  headers: TableCell[];
  align: ("left" | "center" | "right" | null)[];
  rows: TableCell[][];
}
export interface MarkdownSpoiler {
  kind: "spoiler";
  span: SourceSpan;
  title: string;
  body: string;
  bodyStart: number;
}
export interface MarkdownProtected {
  kind: "protected";
  span: SourceSpan;
  source: string;
}
export interface MarkdownProse {
  kind: "prose";
  span: SourceSpan;
  source: string;
}
export type TechnicalSegment = MarkdownTable | MarkdownSpoiler | MarkdownProse | MarkdownProtected;

const MAX_TABLE_COLUMNS = 40;
const MAX_TABLE_DATA_ROWS = 200;

interface Line { text: string; start: number; end: number }

function linesOf(source: string): Line[] {
  const result: Line[] = [];
  let start = 0;
  while (start < source.length) {
    const newline = source.indexOf("\n", start);
    const end = newline < 0 ? source.length : newline + 1;
    result.push({ text: source.slice(start, end).replace(/\r?\n$/u, ""), start, end });
    start = end;
  }
  return result;
}

// undefined ends a table (no delimiter); null protects a structural row
// whose shape is unsupported.
function splitCells(line: Line): TableCell[] | null | undefined {
  const source = line.text;
  if (!source.includes("|")) return undefined;
  const raw: SourceSpan[] = [];
  let start = 0;
  for (let i = 0; i < source.length; i++) {
    if (source[i] !== "|") continue;
    let escapes = 0;
    for (let k = i - 1; k >= 0 && source[k] === "\\"; k--) escapes++;
    if (escapes % 2) continue;
    raw.push({ start, end: i });
    start = i + 1;
  }
  if (start === 0) return undefined; // Escaped pipes alone are not table delimiters.
  raw.push({ start, end: source.length });
  if (source.trimStart().startsWith("|")) raw.shift();
  // Only a separator identified by the scanner can be the outer delimiter.
  if (start === source.trimEnd().length) raw.pop();
  if (raw.length < 1 || raw.length > MAX_TABLE_COLUMNS) return null;
  return raw.map((span) => {
    const part = source.slice(span.start, span.end);
    const before = part.length - part.trimStart().length;
    const after = part.length - part.trimEnd().length;
    const from = span.start + before;
    const to = Math.max(from, span.end - after);
    return {
      text: source.slice(from, to),
      span: { start: line.start + from, end: line.start + to },
    };
  });
}

function tableAt(lines: Line[], index: number): { table: MarkdownTable; next: number } | null {
  if (index + 1 >= lines.length) return null;
  // Markdown treats tab/four-space indentation as code, not a Vico table.
  if (/^(?: {4}| {0,3}\t)/u.test(lines[index]!.text)) return null;
  const header = splitCells(lines[index]!);
  const separator = splitCells(lines[index + 1]!);
  if (!header || !separator || header.length !== separator.length) return null;
  if (!separator.every((cell) => /^:?-{3,}:?$/u.test(cell.text))) return null;
  const align = separator.map((cell) => cell.text.startsWith(":")
    ? cell.text.endsWith(":") ? "center" as const : "left" as const
    : cell.text.endsWith(":") ? "right" as const : null);
  const rows: TableCell[][] = [];
  let next = index + 2;
  while (next < lines.length) {
    const candidate = lines[next]!;
    if (candidate.text.trim() === "" || /^\s*[:]{3}/u.test(candidate.text)) break;
    const cells = splitCells(candidate);
    if (cells === undefined) break;
    if (!cells || cells.length !== header.length) return null; // complex shape remains protected
    if (rows.length >= MAX_TABLE_DATA_ROWS) return null; // oversized ordinary table stays protected as one block
    rows.push(cells);
    next++;
  }
  return {
    table: {
      kind: "table",
      span: { start: lines[index]!.start, end: lines[next - 1]!.end },
      headers: header,
      align,
      rows,
    },
    next,
  };
}

function protectedTableAt(lines: Line[], index: number, source: string):
  { block: MarkdownProtected; next: number } | null {
  const header = lines[index]?.text ?? "";
  const separator = lines[index + 1]?.text ?? "";
  if (!header.includes("|") || !separator.includes("|")
    || (!separator.includes("---") || /[^ |:\t-]/u.test(separator.trim()))) return null;
  let next = index + 2;
  while (next < lines.length && lines[next]!.text.trim() && lines[next]!.text.includes("|")) next++;
  return {
    block: { kind: "protected",
      span: { start: lines[index]!.start, end: lines[next - 1]!.end },
      source: source.slice(lines[index]!.start, lines[next - 1]!.end) },
    next,
  };
}

/** Read each possible fence line once, including its original terminator rules. */
function readFence(text: string): { char: string; width: number; closing: boolean } | null {
  let start = 0;
  while (start < 3 && text[start] === " ") start++;
  const char = text[start];
  if (char !== "\x60" && char !== "~") return null;
  let end = start + 1;
  while (text[end] === char) end++;
  const width = end - start;
  if (width < 3) return null;
  let closing = true;
  for (let index = end; index < text.length; index++) {
    const code = text.charCodeAt(index);
    if (code === 10 || code === 13 || code === 0x2028 || code === 0x2029) return null;
    if (code !== 32 && code !== 9) closing = false;
  }
  return { char, width, closing };
}

function readSpoilerTitle(text: string): string | null {
  const marker = ":::spoiler";
  if (!text.startsWith(marker)) return null;
  let start = marker.length;
  if (start === text.length) return "";
  if (text[start] !== " " && text[start] !== "\t") return null;
  while (text[start] === " " || text[start] === "\t") start++;
  let end = text.length;
  while (end > start && (text[end - 1] === " " || text[end - 1] === "\t")) end--;
  const title = text.slice(start, end);
  return /[\r\n]/u.test(title) ? null : title;
}

/** Each query starts outside a fence. Index fence exits once, then resolve the
 * next eligible spoiler closer backwards, rather than rescanning every suffix.
 * A monotone frontier answers "next closing fence at least this wide" in O(log n).
 */
function spoilerClosingLines(lines: Line[]): number[] {
  const frontiers = new Map<string, Array<{ width: number; index: number }>>();
  const result = Array<number>(lines.length + 1).fill(-1);
  for (let index = lines.length - 1; index >= 0; index--) {
    const text = lines[index]!.text;
    const fence = readFence(text);
    if (fence) {
      const { char, width } = fence;
      const frontier = frontiers.get(char) ?? [];
      let low = 0;
      let high = frontier.length;
      while (low < high) {
        const middle = (low + high) >>> 1;
        if (frontier[middle]!.width >= width) low = middle + 1;
        else high = middle;
      }
      const exit = low > 0 ? frontier[low - 1]!.index : -1;
      result[index] = exit < 0 ? -1 : result[exit + 1]!;
      if (fence.closing) {
        while (frontier.length && frontier.at(-1)!.width <= width) frontier.pop();
        frontier.push({ width, index });
        frontiers.set(char, frontier);
      }
    } else {
      result[index] = /^:::[ \t]*$/u.test(text) ? index : result[index + 1]!;
    }
  }
  return result;
}

function spoilerAt(lines: Line[], index: number, source: string, closers: number[]):
  { spoiler: MarkdownSpoiler; next: number } | null {
  const title = readSpoilerTitle(lines[index]!.text);
  if (title === null) return null;
  const next = closers[index + 1]!;
  if (next < 0) return null; // unclosed marker remains literal Markdown
  return {
    spoiler: {
      kind: "spoiler",
      span: { start: lines[index]!.start, end: lines[next]!.end },
      title,
      bodyStart: lines[index]!.end,
      body: source.slice(lines[index]!.end, lines[next]!.start),
    },
    next: next + 1,
  };
}

/**
 * Only top-level, safely recognized blocks are intercepted. Source spans refer
 * to the original UTF-16 string; unrecognized / complex syntax stays untouched.
 */
export function segmentTechnicalMarkdown(source: string): TechnicalSegment[] {
  const lines = linesOf(source);
  const closers = spoilerClosingLines(lines);
  const result: TechnicalSegment[] = [];
  let proseStart = 0;
  let fenceChar: string | null = null;
  let fenceWidth = 0;
  function emitProse(until: number) {
    if (until > proseStart) result.push({
      kind: "prose",
      span: { start: proseStart, end: until },
      source: source.slice(proseStart, until),
    });
    proseStart = until;
  }
  for (let i = 0; i < lines.length;) {
    const line = lines[i]!;
    if (fenceChar) {
      const close = readFence(line.text);
      if (close?.closing && close.char === fenceChar && close.width >= fenceWidth) {
        fenceChar = null;
      }
      i++;
      continue;
    }
    const open = readFence(line.text);
    if (open) {
      fenceChar = open.char;
      fenceWidth = open.width;
      i++;
      continue;
    }
    const spoiler = spoilerAt(lines, i, source, closers);
    const table = spoiler ? null : tableAt(lines, i);
    const protectedTable = spoiler || table ? null : protectedTableAt(lines, i, source);
    const found = spoiler?.spoiler ?? table?.table ?? protectedTable?.block;
    if (!found) { i++; continue; }
    emitProse(line.start);
    result.push(found);
    i = spoiler?.next ?? table?.next ?? protectedTable!.next;
    proseStart = found.span.end;
  }
  emitProse(source.length);
  return result.length ? result : [{ kind: "prose", span: { start: 0, end: source.length }, source }];
}

export interface TableCellAddress {
  tableStart: number; row: number; column: number; range: SourceSpan;
}

/** Follow the same ordinary-table/spoiler segmentation used by the editor.
 * The closing boundaries matter too: a fence introduced into a header must
 * not capture a later spoiler closer, even if the table still looks valid.
 */
function locateTable(source: string, start: number) {
  let base = 0;
  const closers: number[] = [];
  while (true) {
    const part = segmentTechnicalMarkdown(source).find(({ span }) => span.start + base <= start && start < span.end + base);
    if (part?.kind === "table" && part.span.start + base === start) return { table: part, base, closers };
    if (part?.kind !== "spoiler" || part.bodyStart + base > start) return null;
    closers.push(part.span.end + base);
    base += part.bodyStart;
    source = part.body;
  }
}

/** Author only the trimmed cell's original source range, never serialize a
 * decoded table. Re-lex on explicit Apply, not on every draft keystroke. */
export function validTableCellSourceEdit(source: string, address: TableCellAddress, draft: string): boolean {
  if (/[\r\n]/u.test(draft)) return false;
  const { tableStart, row, column, range } = address;
  const before = locateTable(source, tableStart);
  if (!before) return false;
  const original = (row === 0 ? before.table.headers : before.table.rows[row - 1])?.[column];
  if (!original || original.span.start + before.base !== range.start || original.span.end + before.base !== range.end) return false;
  const next = source.slice(0, range.start) + draft + source.slice(range.end);
  const after = locateTable(next, tableStart);
  const delta = draft.length - original.text.length;
  if (!after || before.base !== after.base || before.closers.length !== after.closers.length
    || !before.closers.every((end, i) => after.closers[i] === end + delta)
    || after.table.span.end !== before.table.span.end + delta
    || before.table.rows.length !== after.table.rows.length || before.table.headers.length !== after.table.headers.length) return false;
  const changed = (row === 0 ? after.table.headers : after.table.rows[row - 1])?.[column];
  // An unescaped divider or a swallowed neighboring divider isn't cell text.
  // Padding may be newly typed; the user's exact bytes, not trim(), are saved.
  return !!changed && changed.text === draft.trim() && (!changed.text
    || changed.span.start + after.base === range.start + draft.length - draft.trimStart().length);
}

// Spreadsheet and visual table cells are literal input, not authored Markdown.
// CommonMark permits backslash escaping any ASCII punctuation character.
const tableLiteralPunctuation = /[!"#$%&'()*+,\-./:;<=>?@[\\\]^_`{|}~]/gu;
const escapedTableLiteralPunctuation = /\\([!"#$%&'()*+,\-./:;<=>?@[\\\]^_`{|}~])/gu;

export function encodeTableCell(text: string): string {
  return text.replace(/\r?\n/gu, " ").replace(tableLiteralPunctuation, "\\$&");
}

export function decodeTableCell(text: string): string {
  return text.replace(escapedTableLiteralPunctuation, "$1");
}

export function serializeTable(
  headers: readonly string[], rows: readonly (readonly string[])[],
  align: readonly ("left" | "center" | "right" | null)[] = [],
): string {
  const row = (cells: readonly string[]) => "| " + cells.map(encodeTableCell).join(" | ") + " |";
  const rules = headers.map((_, i) => align[i] === "center" ? ":---:"
    : align[i] === "left" ? ":---" : align[i] === "right" ? "---:" : "---");
  // Separator markers are generated Markdown structure, not literal cell content.
  return [row(headers), "| " + rules.join(" | ") + " |", ...rows.map(row)].join("\n");
}

export function canAddTableDimension(table: MarkdownTable, dimension: "row" | "column"): boolean {
  return dimension === "row"
    ? table.rows.length < MAX_TABLE_DATA_ROWS
    : table.headers.length < MAX_TABLE_COLUMNS;
}

export function addTableDimension(
  source: string, table: MarkdownTable, dimension: "row" | "column",
): string {
  if (!canAddTableDimension(table, dimension)) return source;
  const headers = table.headers.map((cell) => cell.text);
  const rows = table.rows.map((cells) => cells.map((cell) => cell.text));
  let align = [...table.align];
  if (dimension === "column") {
    headers.push("");
    align = [...align, null];
    rows.forEach((row) => row.push(""));
  } else {
    rows.push(headers.map(() => ""));
  }
  // Preserve existing cell escapes verbatim when only the structure changes.
  const rawRow = (cells: string[]) => "| " + cells.join(" | ") + " |";
  const rule = align.map((value) => value === "center" ? ":---:" : value === "left" ? ":---" : value === "right" ? "---:" : "---");
  const normalized = [rawRow(headers), rawRow(rule), ...rows.map(rawRow)].join("\n");
  const hasEol = source.slice(table.span.start, table.span.end).endsWith("\n");
  return source.slice(0, table.span.start) + normalized + (hasEol ? "\n" : "") + source.slice(table.span.end);
}

/**
 * Spreadsheet TSV is accepted only when rectangular and representable as an
 * ordinary Markdown table. Ambiguous quoted/multiline cells are not discarded.
 */
export function spreadsheetToMarkdown(text: string): string | null {
  const clean = text.replace(/\r\n/gu, "\n").replace(/\n$/u, "");
  if (!clean.includes("\t") || clean.includes('"') || clean.length > 30_000) return null;
  const rows = clean.split("\n").map((row) => row.split("\t"));
  const columns = rows[0]?.length ?? 0;
  if (rows.length < 1 || rows.length > 200 || columns < 2 || columns > 40
    || rows.some((row) => row.length !== columns)) return null;
  return serializeTable(rows[0]!, rows.slice(1));
}
