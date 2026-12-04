/** The current document's Vite entry, independent of source SHA or incoming URLs.
 * Its hashed asset name changes the iframe HTML cache boundary on each build. */
export function previewBuildKey(document: Document = window.document): string {
  const script = document.querySelector<HTMLScriptElement>('script[type="module"][src]');
  if (!script) throw new Error("Preview entry module script is missing");
  return new URL(script.src, document.baseURI).pathname.split("/").at(-1)!;
}
