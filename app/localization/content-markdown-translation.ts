import { parseRenderedForumMarkdown, serializeRenderedForumMarkdown } from "../forum/semantic-markdown";
import { collectAttributedMarkdownQuoteHeaders } from "../forum/quote-markdown";

export const CONTENT_MARKDOWN_PROTECTION_POLICY_VERSION = "cnt06-table-code-direction-v4";
export const BASE_TRANSLATED_MARKDOWN_SEGMENT_CHARACTER_LIMIT = 20_000;

export type MarkdownTranslationValidationCode =
  | "invalid-segment-set"
  | "invalid-segment-value"
  | "protected-token-mismatch"
  | "protected-structure-mismatch";

export class MarkdownTranslationValidationError extends Error {
  readonly disposition = "original-fallback" as const;

  constructor(readonly code: MarkdownTranslationValidationCode, message: string) {
    super(message);
    this.name = "MarkdownTranslationValidationError";
  }
}

export interface MarkdownTranslationSegment {
  readonly id: string;
  readonly text: string;
}

export interface MarkdownSegmentTranslation {
  readonly id: string;
  readonly value: string;
}

interface MarkdownNode {
  type: string;
  children?: MarkdownNode[];
  value?: string;
  [key: string]: unknown;
}

interface ProtectedToken {
  readonly marker: string;
  readonly value: string;
}

interface SegmentRecord {
  readonly id: string;
  readonly marker: string;
  readonly protectedTokens: readonly ProtectedToken[];
  readonly maxTranslatedCharacters: number;
  readonly canonicalPath: string;
}

interface TechnicalSpan {
  readonly start: number;
  readonly end: number;
}

const HUMAN_LANGUAGE_LETTER = /\p{L}/u;

const CLI_OPTION_PATTERN = /--?[A-Za-z][A-Za-z0-9-]*/gu;

// Remaining expressions either have a literal prefix and consume their
// nonempty run, or can start at most once per lexical run. The recognizers
// with overlapping start positions use explicit scans below.
const TECHNICAL_PATTERNS = [
  /https?:\/\/[^\s<>"'`]+/gu,
  /mailto:[^\s<>"'`]+/gu,
  /@[A-Za-z0-9._-]+\/[A-Za-z0-9._-]+/gu,
  /\b[A-Za-z]:\\(?:[^\\\s]+\\)*[^\\\s]+/gu,
  /(?:\.{1,2}\/|\/)[A-Za-z0-9._~!$&'()*+,;=:@%/-]+/gu,
  /\b[A-Za-z][A-Za-z0-9]*(?:\+\+|#)(?=\s|$|[.,;:!?])/gu,
] as const;

export class ProtectedMarkdownTranslationDocument {
  readonly protectedMarkdown: string;
  readonly segments: readonly MarkdownTranslationSegment[];

  private constructor(
    protectedMarkdown: string,
    segments: readonly MarkdownTranslationSegment[],
    private readonly records: readonly SegmentRecord[],
    private readonly expectedStructure: string,
    private readonly segmentMarkerNamespace: string,
    private readonly tokenMarkerNamespace: string,
  ) {
    this.protectedMarkdown = protectedMarkdown;
    this.segments = segments;
  }

  static create(sourceMarkdown: string): ProtectedMarkdownTranslationDocument {
    if (typeof sourceMarkdown !== "string") {
      throw new TypeError("Markdown source must be a string");
    }

    const namespaceSalt = chooseNamespaceSalt(sourceMarkdown);
    const segmentMarkerNamespace = `VICOSEGMENT${namespaceSalt}X`;
    const tokenMarkerNamespace = `⟦VICOPROTECTED${namespaceSalt}X`;
    const tree = parseMarkdown(sourceMarkdown);
    const attributedTextNodes = quoteLabelNodes(tree);
    const recordsWithoutPaths: Array<Omit<SegmentRecord, "canonicalPath">> = [];
    const segments: MarkdownTranslationSegment[] = [];

    walk(tree, "root", (node, path) => {
      const candidate = eligibleTranslationText(node, attributedTextNodes);
      if (!candidate) return;

      const protectedResult = protectTechnicalFragments(
        candidate.value,
        candidate.spans,
        tokenMarkerNamespace,
        recordsWithoutPaths.length,
      );

      const id = `segment:${path}`;
      const marker = `${segmentMarkerNamespace}${recordsWithoutPaths.length}END`;
      segments.push({ id, text: protectedResult.text });
      recordsWithoutPaths.push({
        id,
        marker,
        protectedTokens: protectedResult.tokens,
        maxTranslatedCharacters: Math.max(
          BASE_TRANSLATED_MARKDOWN_SEGMENT_CHARACTER_LIMIT,
          protectedResult.text.length,
        ),
      });
      node.value = marker;
    });

    const protectedMarkdown = serializeMarkdown(tree);
    const canonicalTree = parseMarkdown(protectedMarkdown);
    if (directionSignature(tree) !== directionSignature(canonicalTree)) {
      throw new MarkdownTranslationValidationError(
        "protected-structure-mismatch", "Protected Markdown serialization changed authored direction",
      );
    }
    const markerPaths = locateSegmentMarkers(
      canonicalTree,
      recordsWithoutPaths.map((record) => record.marker),
    );

    const records: SegmentRecord[] = recordsWithoutPaths.map((record) => {
      const canonicalPath = markerPaths.get(record.marker);
      if (!canonicalPath) {
        throw new MarkdownTranslationValidationError(
          "protected-structure-mismatch",
          "Protected Markdown serialization lost a translation segment marker",
        );
      }
      return { ...record, canonicalPath };
    });

    const segmentPaths = new Set(records.map((record) => record.canonicalPath));
    const expectedStructure = structureSignature(canonicalTree, segmentPaths);

    return new ProtectedMarkdownTranslationDocument(
      protectedMarkdown,
      Object.freeze(segments.map((segment) => Object.freeze({ ...segment }))),
      Object.freeze(records.map((record) => Object.freeze({
        ...record,
        protectedTokens: Object.freeze(record.protectedTokens.map((token) => Object.freeze({ ...token }))),
      }))),
      expectedStructure,
      segmentMarkerNamespace,
      tokenMarkerNamespace,
    );
  }

  restore(translations: readonly MarkdownSegmentTranslation[]): string {
    const values = validateTranslationSet(
      this.records,
      translations,
      this.segmentMarkerNamespace,
      this.tokenMarkerNamespace,
    );
    const tree = parseMarkdown(this.protectedMarkdown);
    const byMarker = new Map(this.records.map((record) => [record.marker, record]));
    const restoredMarkers = new Set<string>();

    walk(tree, "root", (node) => {
      if (node.type !== "text" || typeof node.value !== "string") return;
      const record = byMarker.get(node.value);
      if (!record) return;

      const translated = values.get(record.id);
      if (translated === undefined) {
        throw new MarkdownTranslationValidationError(
          "invalid-segment-set",
          `Missing translation for ${record.id}`,
        );
      }
      node.value = restoreProtectedTokens(record, translated, this.tokenMarkerNamespace);
      restoredMarkers.add(record.marker);
    });

    if (restoredMarkers.size !== this.records.length) {
      throw new MarkdownTranslationValidationError(
        "protected-structure-mismatch",
        "Protected Markdown document no longer contains the expected segment markers",
      );
    }

    const restoredMarkdown = serializeMarkdown(tree);
    const reparsed = parseMarkdown(restoredMarkdown);
    const segmentPaths = new Set(this.records.map((record) => record.canonicalPath));
    if (structureSignature(reparsed, segmentPaths) !== this.expectedStructure) {
      throw new MarkdownTranslationValidationError(
        "protected-structure-mismatch",
        "Translated text changed protected Markdown structure",
      );
    }

    return restoredMarkdown;
  }
}

export function protectMarkdownForTranslation(
  sourceMarkdown: string,
): ProtectedMarkdownTranslationDocument {
  return ProtectedMarkdownTranslationDocument.create(sourceMarkdown);
}

// Monitoring needs the existence of a segment, not markers, translated records,
// or a serialize/reparse cycle. Use the same node eligibility rule as creation.
export function hasMarkdownTranslationSegments(sourceMarkdown: string): boolean {
  const tree = parseMarkdown(sourceMarkdown);
  const labels = quoteLabelNodes(tree);
  const pending = [tree];
  while (pending.length > 0) {
    const node = pending.pop()!;
    if (eligibleTranslationText(node, labels)) return true;
    const children = node.children;
    if (children) {
      for (let i = children.length - 1; i >= 0; i--) pending.push(children[i]);
    }
  }
  return false;
}

function quoteLabelNodes(tree: MarkdownNode): ReadonlySet<object> {
  return new Set(collectAttributedMarkdownQuoteHeaders(tree).map(header => header.labelTextNode));
}

function eligibleTranslationText(node: MarkdownNode, labels: ReadonlySet<object>) {
  if (node.type !== "text" || typeof node.value !== "string" || labels.has(node)) return undefined;
  const spans = technicalSpans(node.value);
  return HUMAN_LANGUAGE_LETTER.test(humanTextOutsideTechnicalSpans(node.value, spans))
    ? { value: node.value, spans }
    : undefined;
}

export function countMarkdownTranslationSemanticCharacters(sourceMarkdown: string): number {
  const protectedDocument = protectMarkdownForTranslation(sourceMarkdown);
  let semanticCharacters = 0;
  for (const segment of protectedDocument.segments) {
    semanticCharacters += segment.text.length;
    if (!Number.isSafeInteger(semanticCharacters)) {
      throw new TypeError("post-body semantic character count is invalid");
    }
  }
  return semanticCharacters;
}

export function extractPlainSemanticTextForSourceLocaleDetection(value: string): string {
  if (typeof value !== "string") {
    throw new TypeError("Plain source-locale detection text must be a string");
  }
  return normalizeSourceLocaleDetectionText(humanTextOutsideTechnicalSpans(
    value,
    technicalSpans(value),
  ));
}

export function extractMarkdownSemanticTextForSourceLocaleDetection(
  sourceMarkdown: string,
): string {
  if (typeof sourceMarkdown !== "string") {
    throw new TypeError("Markdown source-locale detection text must be a string");
  }

  const tree = parseMarkdown(sourceMarkdown);
  const semanticParts: string[] = [];
  walk(tree, "root", (node) => {
    if (node.type !== "text" || typeof node.value !== "string") return;
    const humanText = humanTextOutsideTechnicalSpans(
      node.value,
      technicalSpans(node.value),
    );
    if (HUMAN_LANGUAGE_LETTER.test(humanText)) semanticParts.push(humanText);
  });

  return normalizeSourceLocaleDetectionText(semanticParts.join(" "));
}

function validateTranslationSet(
  records: readonly SegmentRecord[],
  translations: readonly MarkdownSegmentTranslation[],
  segmentMarkerNamespace: string,
  tokenMarkerNamespace: string,
): ReadonlyMap<string, string> {
  if (!Array.isArray(translations)) {
    throw new MarkdownTranslationValidationError(
      "invalid-segment-set",
      "Markdown segment translations must be an array",
    );
  }

  const recordsById = new Map(records.map((record) => [record.id, record]));
  const values = new Map<string, string>();

  for (const translation of translations) {
    if (
      !translation
      || typeof translation.id !== "string"
      || typeof translation.value !== "string"
      || values.has(translation.id)
      || !recordsById.has(translation.id)
    ) {
      throw new MarkdownTranslationValidationError(
        "invalid-segment-set",
        "Markdown segment translation IDs must exactly match the protected document",
      );
    }
    const record = recordsById.get(translation.id);
    if (!record) {
      throw new MarkdownTranslationValidationError(
        "invalid-segment-set",
        "Markdown segment translation IDs must exactly match the protected document",
      );
    }
    if (
      !translation.value.trim()
      || translation.value.length > record.maxTranslatedCharacters
      || hasForbiddenControlCharacters(translation.value)
      || translation.value.includes(segmentMarkerNamespace)
    ) {
      throw new MarkdownTranslationValidationError(
        "invalid-segment-value",
        `Translation value for ${translation.id} is not a bounded plain string`,
      );
    }
    if (
      translation.value.includes(tokenMarkerNamespace)
      && !tokenSequenceMatches(record, translation.value, tokenMarkerNamespace)
    ) {
      throw new MarkdownTranslationValidationError(
        "protected-token-mismatch",
        `Translation value for ${translation.id} changed protected technical tokens`,
      );
    }
    values.set(translation.id, translation.value);
  }

  if (values.size !== records.length) {
    throw new MarkdownTranslationValidationError(
      "invalid-segment-set",
      "Markdown segment translation IDs must exactly match the protected document",
    );
  }

  return values;
}

function restoreProtectedTokens(
  record: SegmentRecord,
  translated: string,
  tokenMarkerNamespace: string,
): string {
  if (!tokenSequenceMatches(record, translated, tokenMarkerNamespace)) {
    throw new MarkdownTranslationValidationError(
      "protected-token-mismatch",
      `Translation value for ${record.id} changed protected technical tokens`,
    );
  }

  let index = 0;
  // The exact marker sequence has already been validated. A callback returns
  // author text literally and does not reinterpret replacement metacharacters.
  return translated.replace(markerPattern(tokenMarkerNamespace),
    () => record.protectedTokens[index++]!.value);
}

function tokenSequenceMatches(
  record: SegmentRecord,
  translated: string,
  tokenMarkerNamespace: string,
): boolean {
  let index = 0;
  let cursor = 0;
  for (const match of translated.matchAll(markerPattern(tokenMarkerNamespace))) {
    if (translated.slice(cursor, match.index).includes(tokenMarkerNamespace)
      || match[0] !== record.protectedTokens[index++]?.marker) return false;
    cursor = match.index + match[0].length;
  }
  return index === record.protectedTokens.length
    && !translated.slice(cursor).includes(tokenMarkerNamespace);
}

function markerPattern(namespace: string): RegExp {
  return new RegExp(`${escapeRegExp(namespace)}\\d+X\\d+⟧`, "gu");
}

function hasForbiddenControlCharacters(value: string): boolean {
  for (let index = 0; index < value.length; index++) {
    const code = value.charCodeAt(index);
    if (
      code <= 0x08
      || code === 0x0b
      || code === 0x0c
      || (code >= 0x0e && code <= 0x1f)
      || code === 0x7f
    ) {
      return true;
    }
  }
  return false;
}

function protectTechnicalFragments(
  value: string,
  spans: readonly TechnicalSpan[],
  tokenMarkerNamespace: string,
  segmentIndex: number,
): {
  readonly text: string;
  readonly tokens: readonly ProtectedToken[];
} {
  if (spans.length === 0) {
    return { text: value, tokens: [] };
  }

  const tokens: ProtectedToken[] = [];
  const pieces: string[] = [];
  let cursor = 0;

  spans.forEach((span, tokenIndex) => {
    const marker = `${tokenMarkerNamespace}${segmentIndex}X${tokenIndex}⟧`;
    pieces.push(value.slice(cursor, span.start), marker);
    tokens.push({ marker, value: value.slice(span.start, span.end) });
    cursor = span.end;
  });
  pieces.push(value.slice(cursor));

  return {
    text: pieces.join(""),
    tokens,
  };
}

function humanTextOutsideTechnicalSpans(
  value: string,
  spans: readonly TechnicalSpan[],
): string {
  if (spans.length === 0) return value;

  const pieces: string[] = [];
  let cursor = 0;
  for (const span of spans) {
    pieces.push(value.slice(cursor, span.start), " ");
    cursor = span.end;
  }
  pieces.push(value.slice(cursor));
  return pieces.join("");
}

function normalizeSourceLocaleDetectionText(value: string): string {
  return value.replace(/\s+/gu, " ").trim();
}

function technicalSpans(value: string): readonly TechnicalSpan[] {
  // The old sorted candidate selection chose the longest span at each start,
  // then discarded overlaps. A start-index table gives the identical result
  // without an input-sized sort or retaining every overlapping candidate.
  const ends = new Uint32Array(value.length + 1);
  const add = (start: number, end: number) => {
    if (end > ends[start]!) ends[start] = end;
  };

  for (const pattern of TECHNICAL_PATTERNS) {
    pattern.lastIndex = 0;
    for (const match of value.matchAll(pattern)) {
      if (match.index === undefined || !match[0]) continue;
      const start = match.index;
      let end = start + match[0].length;
      if (match[0].startsWith("https://") || match[0].startsWith("http://") || match[0].startsWith("mailto:")) {
        while (end > start && ".,;:!?".includes(value[end - 1]!)) end--;
      }
      if (end > start) add(start, end);
    }
  }

  collectEmailSpans(value, add);
  collectIdentifierSpans(value, add);
  collectQualifiedAndCallSpans(value, add);

  CLI_OPTION_PATTERN.lastIndex = 0;
  for (const match of value.matchAll(CLI_OPTION_PATTERN)) {
    if (match.index !== undefined && match[0] && hasCliOptionBoundary(value, match.index)) {
      add(match.index, match.index + match[0].length);
    }
  }

  const selected: TechnicalSpan[] = [];
  for (let start = 0; start < value.length;) {
    const end = ends[start]!;
    if (end > start) {
      selected.push({ start, end });
      start = end;
    } else start++;
  }
  return selected;
}

function isAsciiLetter(code: number): boolean {
  return code >= 65 && code <= 90 || code >= 97 && code <= 122;
}
function isAsciiDigit(code: number): boolean { return code >= 48 && code <= 57; }
function isAsciiWord(code: number): boolean {
  return isAsciiLetter(code) || isAsciiDigit(code) || code === 95;
}
function isWordBoundary(value: string, index: number): boolean {
  // JavaScript's case-sensitive \b is ASCII-based, including in Unicode mode.
  return isAsciiWord(value.charCodeAt(index - 1)) !== isAsciiWord(value.charCodeAt(index));
}
function isEmailLocal(code: number): boolean {
  return isAsciiWord(code) || code === 46 || code === 37 || code === 43 || code === 45;
}
function isEmailDomain(code: number): boolean {
  return isAsciiLetter(code) || isAsciiDigit(code) || code === 46 || code === 45;
}

/** Same leftmost/greedy email grammar, with each local/domain run scanned once. */
function collectEmailSpans(value: string, add: (start: number, end: number) => void): void {
  for (let cursor = 0; cursor < value.length;) {
    if (!isEmailLocal(value.charCodeAt(cursor))) { cursor++; continue; }
    let localEnd = cursor;
    while (isEmailLocal(value.charCodeAt(localEnd))) localEnd++;
    let start = cursor;
    while (start < localEnd && !isWordBoundary(value, start)) start++;
    let end = -1;
    if (start < localEnd && value.charCodeAt(localEnd) === 64) {
      const domainStart = localEnd + 1;
      let domainEnd = domainStart;
      while (isEmailDomain(value.charCodeAt(domainEnd))) domainEnd++;
      for (let position = domainStart + 1; position < domainEnd; position++) {
        if (value.charCodeAt(position) !== 46) continue;
        let lettersEnd = position + 1;
        while (isAsciiLetter(value.charCodeAt(lettersEnd))) lettersEnd++;
        if (lettersEnd - position > 2 && isWordBoundary(value, lettersEnd)) end = lettersEnd;
        // Alphabetic suffixes after distinct dots never overlap.
        position = Math.max(position, lettersEnd - 1);
      }
    }
    if (end >= 0) {
      add(start, end);
      cursor = end; // Preserve matchAll's non-overlap within this grammar.
    } else cursor = localEnd;
  }
}

const VERSION_PATTERN = /v?\d+(?:\.\d+){1,3}(?:-[A-Za-z0-9.-]+)?\b/uy;

/** Linear recognition of the original camel/snake/acronym/version alternatives. */
function collectIdentifierSpans(value: string, add: (start: number, end: number) => void): void {
  const candidates: TechnicalSpan[] = [];
  for (let cursor = 0; cursor < value.length;) {
    const code = value.charCodeAt(cursor);
    if (!isAsciiWord(code) && code !== 36) { cursor++; continue; }
    const runStart = cursor;
    while (isAsciiWord(value.charCodeAt(cursor)) || value.charCodeAt(cursor) === 36) cursor++;
    const runEnd = cursor;
    let greedyEnd = runEnd;
    while (greedyEnd > runStart && value.charCodeAt(greedyEnd - 1) === 36) greedyEnd--;
    let suffixUpper = false, suffixLowerBeforeUpper = false;
    let lowerCamel = false, snake = false, wordEnd = runEnd, acronymEnd = runEnd;
    const runCandidates: TechnicalSpan[] = [];
    for (let index = runEnd - 1; index >= runStart; index--) {
      const current = value.charCodeAt(index), next = value.charCodeAt(index + 1);
      const lower = current >= 97 && current <= 122;
      const upper = current >= 65 && current <= 90;
      const alphanumeric = isAsciiLetter(current) || isAsciiDigit(current);
      if (current === 36) wordEnd = index;
      else if (index + 1 === runEnd || next === 36) wordEnd = index + 1;
      lowerCamel = lower && (next >= 65 && next <= 90 || next >= 97 && next <= 122 && lowerCamel);
      snake = alphanumeric && (next === 95 ? index + 2 < wordEnd :
        (isAsciiLetter(next) || isAsciiDigit(next)) && snake);
      if (!(upper || isAsciiDigit(current) || current === 95)) acronymEnd = index;
      else if (index + 1 === runEnd || !(
        next >= 65 && next <= 90 || isAsciiDigit(next) || next === 95
      )) acronymEnd = index + 1;
      if (isWordBoundary(value, index)) {
        // Alternative order matches the original combined expression.
        const end = lowerCamel || upper && suffixLowerBeforeUpper ? greedyEnd :
          snake ? wordEnd : upper && acronymEnd - index >= 3 && isWordBoundary(value, acronymEnd) ? acronymEnd : -1;
        if (end > index) runCandidates.push({ start: index, end });
      }
      if (lower && suffixUpper) suffixLowerBeforeUpper = true;
      if (upper) suffixUpper = true;
    }
    for (let index = runCandidates.length - 1; index >= 0; index--) candidates.push(runCandidates[index]!);
  }

  let candidateIndex = 0;
  for (let cursor = 0; cursor < value.length;) {
    while (candidateIndex < candidates.length && candidates[candidateIndex]!.start < cursor) candidateIndex++;
    const candidate = candidates[candidateIndex];
    if (candidate?.start === cursor) {
      add(cursor, candidate.end);
      cursor = candidate.end;
      continue;
    }
    if (isWordBoundary(value, cursor) && (value[cursor] === "v" || isAsciiDigit(value.charCodeAt(cursor)))) {
      // The numeric components are bounded (at most three); the optional
      // suffix is one disjoint run. Failed attempts cannot retry inside a
      // digit run because there is no word boundary there.
      VERSION_PATTERN.lastIndex = cursor;
      const version = VERSION_PATTERN.exec(value);
      if (version) {
        add(cursor, cursor + version[0].length);
        cursor += version[0].length;
        continue;
      }
    }
    cursor++;
  }
}

function isIdentifierUnit(code: number): boolean { return isAsciiWord(code) || code === 36; }
function isIdentifierStart(code: number): boolean {
  return isAsciiLetter(code) || code === 95 || code === 36;
}
function isQualifiedSeparator(code: number): boolean {
  return code === 46 || code === 58 || code === 47 || code === 92;
}
function isQualifiedUnit(code: number): boolean {
  return isIdentifierUnit(code) || code === 64 || code === 37 || code === 43 ||
    code === 126 || code === 35 || code === 45;
}

/** Match the qualified-name and call grammars without revisiting failed suffixes. */
function collectQualifiedAndCallSpans(value: string, add: (start: number, end: number) => void): void {
  // For a separator before a nonempty group, pick the furthest usable
  // word boundary in that group or any following qualified group.
  const qualifiedEnds = new Uint32Array(value.length);
  let runEnd = value.length, lastBoundary = 0;
  for (let index = value.length - 1; index >= 0; index--) {
    const code = value.charCodeAt(index);
    const next = value.charCodeAt(index + 1);
    if (isQualifiedUnit(code)) {
      if (!isQualifiedUnit(next)) {
        runEnd = index + 1;
        lastBoundary = 0;
      }
      if (!lastBoundary && isWordBoundary(value, index + 1)) lastBoundary = index + 1;
    } else if (isQualifiedSeparator(code) && isQualifiedUnit(next)) {
      qualifiedEnds[index] = qualifiedEnds[runEnd] || lastBoundary;
    }
  }

  let afterQualified = 0, afterCall = 0;
  for (let cursor = 0; cursor < value.length;) {
    if (!isIdentifierUnit(value.charCodeAt(cursor))) { cursor++; continue; }
    const start = cursor;
    while (isIdentifierUnit(value.charCodeAt(cursor))) cursor++;
    const qualifiedEnd = qualifiedEnds[cursor] ?? 0;
    const callEnd = value.startsWith("()", cursor) ? cursor + 2 : 0;
    if (qualifiedEnd === 0 && callEnd === 0) continue;
    for (let index = start; index < cursor; index++) {
      if (!isIdentifierStart(value.charCodeAt(index)) || !isWordBoundary(value, index)) continue;
      // The old patterns each had their own global match cursor.
      if (qualifiedEnd > index && index >= afterQualified) {
        add(index, qualifiedEnd);
        afterQualified = qualifiedEnd;
      }
      if (callEnd > index && index >= afterCall) {
        add(index, callEnd);
        afterCall = callEnd;
      }
      if (afterQualified >= cursor && afterCall >= cursor) break;
    }
  }
}

function hasCliOptionBoundary(value: string, optionStart: number): boolean {
  if (optionStart === 0) return true;
  const tail = value.charCodeAt(optionStart - 1);
  const head = value.charCodeAt(optionStart - 2);
  const width = tail >= 0xdc00 && tail <= 0xdfff && head >= 0xd800 && head <= 0xdbff ? 2 : 1;
  const previous = value.slice(optionStart - width, optionStart);
  return !/[\p{L}\p{N}\p{M}_-]/u.test(previous);
}

function chooseNamespaceSalt(sourceMarkdown: string): number {
  // Only canonical decimal spellings can collide with an emitted salt.
  const occupied = new Set<string>();
  for (const match of sourceMarkdown.matchAll(/(?:VICOSEGMENT|⟦VICOPROTECTED)(0|[1-9][0-9]*)X/gu)) {
    occupied.add(match[1]!);
  }
  for (let salt = 0; salt <= occupied.size; salt++) {
    if (!occupied.has(String(salt))) return salt;
  }
  throw new MarkdownTranslationValidationError(
    "protected-structure-mismatch",
    "Unable to allocate a collision-free Markdown protection namespace",
  );
}

function locateSegmentMarkers(
  tree: MarkdownNode,
  markers: readonly string[],
): ReadonlyMap<string, string> {
  const expected = new Set(markers);
  const located = new Map<string, string>();

  walk(tree, "root", (node, path) => {
    if (node.type !== "text" || typeof node.value !== "string" || !expected.has(node.value)) return;
    if (located.has(node.value)) {
      throw new MarkdownTranslationValidationError(
        "protected-structure-mismatch",
        "Protected Markdown serialization duplicated a translation segment marker",
      );
    }
    located.set(node.value, path);
  });

  if (located.size !== markers.length) {
    throw new MarkdownTranslationValidationError(
      "protected-structure-mismatch",
      "Protected Markdown serialization changed translation segment markers",
    );
  }
  return located;
}

function structureSignature(tree: MarkdownNode, translatedPaths: ReadonlySet<string>): string {
  function normalize(node: MarkdownNode, path: string): unknown {
    const metadata: Record<string, unknown> = {};
    for (const key of Object.keys(node).sort()) {
      if (key === "children" || key === "position") continue;
      if (key === "value" && node.type === "text" && translatedPaths.has(path)) {
        metadata.value = "<translated-text>";
        continue;
      }
      metadata[key] = node[key];
    }

    return {
      metadata,
      children: (node.children ?? []).map((child, index) =>
        normalize(child, childPath(path, child.type, index))
      ),
    };
  }

  return JSON.stringify(normalize(tree, "root"));
}

function walk(
  node: MarkdownNode,
  path: string,
  visitor: (node: MarkdownNode, path: string) => void,
): void {
  visitor(node, path);
  for (const [index, child] of (node.children ?? []).entries()) {
    walk(child, childPath(path, child.type, index), visitor);
  }
}

function childPath(parentPath: string, type: string, index: number): string {
  return `${parentPath}/${type}[${index}]`;
}

function parseMarkdown(value: string): MarkdownNode {
  return parseRenderedForumMarkdown(value);
}

function serializeMarkdown(tree: MarkdownNode): string {
  return serializeRenderedForumMarkdown(tree);
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/gu, "\\$&");
}

function directionSignature(tree: MarkdownNode): string {
  const directions: Array<[string, unknown]> = [];
  walk(tree, "root", (node, path) => {
    if (node.type !== "paragraph" && node.type !== "heading") return;
    const dir = (node.data as { hProperties?: { dir?: unknown } } | undefined)?.hProperties?.dir;
    if (dir === "ltr" || dir === "rtl") directions.push([path, dir]);
  });
  return JSON.stringify(directions);
}
