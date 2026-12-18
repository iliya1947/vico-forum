import { createContext } from "react-router";
import { parseDocumentCatalogMeta } from "./document-catalog-wire";
import { staticCommonBundles } from "./generated/static-common";

export const dataCatalogVersionsContext = createContext<ReadonlyMap<string, string> | null>(null);

export function isCatalogDataRequest(request: Request): boolean {
  return request.method === "GET" &&
    /^\/(?:en|ru|he)(?:\/(?:categories\/help-solutions|sign-in))?(?:\/_)?\.data$/.test(new URL(request.url).pathname);
}

export function readDataCatalogVersions(value: string | null): ReadonlyMap<string, string> | null {
  // Up to three entries: a two-letter tag, a colon and a 64-character ID.
  if (!value || value.length > 203) return null;
  try {
    const refs = parseDocumentCatalogMeta(value);
    if (refs.some(([locale, version]) => staticCommonBundles[locale].bundleVersion !== version)) return null;
    return new Map(refs);
  } catch {
    return null;
  }
}

/**
 * The compact wire is an opt-in optimization, not content negotiation.
 * Only unambiguous acceptance of ordinary HTML may opt into it.
 */
function explicitlyAcceptsHtml(accept: string | null): boolean {
  // Quoted parameters can contain commas. Do not infer a separate HTML
  // range from inside one; leave such requests on the full wire.
  if (!accept || accept.includes('"')) return false;
  let accepts = false;
  for (const range of accept.split(",")) {
    if (!/^\s*text\/html(?:\s*;|\s*$)/i.test(range)) continue;
    const explicit = /^\s*text\/html\s*(?:;\s*q\s*=\s*(0(?:\.\d{0,3})?|1(?:\.0{0,3})?)\s*)?$/i.exec(range);
    // Reject zero and ambiguous/unsupported parameters rather than choosing
    // between conflicting matching ranges. A wildcard cannot override q=0.
    if (!explicit || (explicit[1] !== undefined && Number(explicit[1]) === 0)) return false;
    accepts = true;
  }
  return accepts;
}

/** Observe the original Worker request, before Single Fetch URL normalization. */
export function shouldCompactDocumentCatalogs(request: Request): boolean {
  if (request.method !== "GET" || !explicitlyAcceptsHtml(request.headers.get("accept"))) {
    return false;
  }
  // Only the measured public document routes. Data/resource requests and
  // navigation from an older tab keep the existing full snapshot contract.
  return /^\/(?:en|ru|he)(?:\/|\/(?:categories\/help-solutions|sign-in)\/?)?$/.test(new URL(request.url).pathname);
}
