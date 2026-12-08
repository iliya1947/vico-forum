import { fromMarkdown, type Options as FromMarkdownOptions } from "mdast-util-from-markdown";
import {
  gfmStrikethroughFromMarkdown,
  gfmStrikethroughToMarkdown,
} from "mdast-util-gfm-strikethrough";
import { toMarkdown, type Options as ToMarkdownOptions } from "mdast-util-to-markdown";
import { gfmStrikethrough } from "micromark-extension-gfm-strikethrough";

const strikeSyntax = gfmStrikethrough({ singleTilde: false });
const strikeFromMarkdown = gfmStrikethroughFromMarkdown();
const strikeToMarkdown = gfmStrikethroughToMarkdown();

export const forumMarkdownFromOptions: FromMarkdownOptions = {
  extensions: [strikeSyntax],
  mdastExtensions: [strikeFromMarkdown],
};

export const forumMarkdownToOptions: ToMarkdownOptions = {
  extensions: [strikeToMarkdown],
};

interface RemarkParserData {
  micromarkExtensions?: NonNullable<FromMarkdownOptions["extensions"]>;
  fromMarkdownExtensions?: NonNullable<FromMarkdownOptions["mdastExtensions"]>;
}

/**
 * Add only the agreed GFM strikethrough syntax to react-markdown.
 * Full GFM is intentionally not enabled because it would also change links,
 * task lists, tables, and footnotes.
 */
export function remarkForumStrikethrough(this: unknown): undefined {
  const processor = this as { data(): RemarkParserData };
  const data = processor.data();
  const micromarkExtensions =
    data.micromarkExtensions ?? (data.micromarkExtensions = []);
  const fromMarkdownExtensions =
    data.fromMarkdownExtensions ?? (data.fromMarkdownExtensions = []);

  micromarkExtensions.push(strikeSyntax);
  fromMarkdownExtensions.push(strikeFromMarkdown);
  return undefined;
}


/**
 * Explicit per-block direction marker for authored Markdown:
 * "Example {:vico-dir=rtl}". The marker is ordinary source text, but only a
 * trailing, unescaped token on a paragraph/heading is interpreted. Parsed
 * source positions retain their original offsets for precise visual editing.
 */
interface ForumMdastNode {
  type: string;
  value?: string;
  children?: ForumMdastNode[];
  position?: { start: { offset?: number }; end: { offset?: number } };
  data?: { hProperties?: { dir?: string } };
}

function applyParagraphDirections(node: ForumMdastNode, source: string): void {
  const stack: { node: ForumMdastNode; child: number }[] = [{ node, child: 0 }];
  while (stack.length > 0) {
    const frame = stack.at(-1)!;
    const next = frame.node.children?.[frame.child++];
    if (next) {
      stack.push({ node: next, child: 0 });
    } else {
      stack.pop();
      applyNodeDirection(frame.node, source);
    }
  }
}

function applyNodeDirection(node: ForumMdastNode, source: string): void {
  if (node.type === "listItem" && node.children?.length === 1) {
    const direction = node.children[0]?.data?.hProperties?.dir;
    if (direction === "ltr" || direction === "rtl") {
      node.data ??= {};
      node.data.hProperties = { ...node.data.hProperties, dir: direction };
    }
  }
  if (node.type !== "paragraph" && node.type !== "heading") return;
  const last = node.children?.at(-1);
  if (last?.type !== "text" || !last.value) return;
  const start = last.position?.start.offset;
  const end = last.position?.end.offset;
  if (start === undefined || end === undefined) return;
  // The final text child's source ends before Setext underline / ATX closing hashes.
  // Use its exact raw span so escaped markers remain literal.
  const direction = source.endsWith("{:vico-dir=ltr}", end) ? "ltr" :
    source.endsWith("{:vico-dir=rtl}", end) ? "rtl" : null;
  if (!direction) return;
  const tokenStart = end - "{:vico-dir=ltr}".length;
  let markerStart = tokenStart;
  while (markerStart > start && (source[markerStart - 1] === " " || source[markerStart - 1] === "\t")) {
    markerStart--;
  }
  if (markerStart === tokenStart) return;
  const marker = source.slice(markerStart, end);
  if (!last.value.endsWith(marker)) return;
  last.value = last.value.slice(0, -marker.length);
  if (last.position?.end.offset !== undefined) {
    last.position.end.offset -= marker.length;
  }
  if (!last.value) node.children!.pop();
  node.data ??= {};
  node.data.hProperties = { ...node.data.hProperties, dir: direction };
}

/** Render only the two recognized direction values; never pass user HTML through. */
export function remarkForumParagraphDirection() {
  return (tree: ReturnType<typeof fromMarkdown>, file: { value: string | Uint8Array }): void =>
    applyParagraphDirections(tree, String(file.value));
}

export function parseForumMarkdown(value: string): ReturnType<typeof fromMarkdown> {
  const tree = fromMarkdown(value, forumMarkdownFromOptions);
  applyParagraphDirections(tree, value);
  return tree;
}

export function serializeForumMarkdown(tree: Parameters<typeof toMarkdown>[0]): string {
  return toMarkdown(tree, forumMarkdownToOptions);
}
