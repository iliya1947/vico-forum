// The only nonstandard Markdown URL is an opaque attachment reference, not a
// network URL. Actual bytes resolve solely through an authorized attachment ref.
const inlineImageId = /^vico-attachment:([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/iu;

export function inlineAttachmentId(url: string | undefined): string | undefined {
  return url === undefined ? undefined : inlineImageId.exec(url)?.[1];
}
