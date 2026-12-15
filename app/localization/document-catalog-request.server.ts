/** Observe the original Worker request, before Single Fetch URL normalization. */
export function shouldCompactDocumentCatalogs(request: Request): boolean {
  if (request.method !== "GET" ||
      !request.headers.get("accept")?.split(",").some(value => /^\s*text\/html(?:\s*;|\s*$)/i.test(value))) {
    return false;
  }
  // Only the measured public document routes. Data/resource requests and
  // navigation from an older tab keep the existing full snapshot contract.
  return /^\/(?:en|ru|he)(?:\/|\/(?:categories\/help-solutions|sign-in)\/?)?$/.test(new URL(request.url).pathname);
}
