/**
 * React Router may generate an error response without preserving resource
 * headers. Protect private attachment reads (GET/HEAD) and all failed writes
 * without changing the public forum read-cache policy or normal error body.
 */
function isPrivateAttachmentPath(pathname: string): boolean {
  // React Router accepts case-insensitive static paths, percent-encoded static
  // segments and any number of trailing slashes. Match those resource paths, not
  // only the original encoded request pathname.
  const segments = pathname.split("/");
  while (segments.at(-1) === "") segments.pop();
  if (segments.length !== 3 && segments.length !== 5) return false;
  try {
    if (decodeURIComponent(segments[1]).toLowerCase() !== "api"
      || decodeURIComponent(segments[2]).toLowerCase() !== "attachments") return false;
    if (segments.length === 3) return true;
    return decodeURIComponent(segments[3]).toLowerCase() === "file" && segments[4].length > 0;
  } catch {
    // Malformed encoding must never cause the failure-response wrapper to fail.
    return false;
  }
}

/** Match the registered canonical resource and its accepted static/data aliases. */
export function isOwnerAccountLifecyclePath(pathname: string): boolean {
  const segments = pathname.split("/");
  while (segments.at(-1) === "") segments.pop();
  if (segments.length !== 6 || !segments[1] || !segments[3]) return false;
  try {
    const last = decodeURIComponent(segments[5]).toLowerCase();
    return decodeURIComponent(segments[2]).toLowerCase() === "users"
      && decodeURIComponent(segments[4]).toLowerCase() === "owner"
      && (last === "deactivate" || last === "deactivate.data");
  } catch { return false; }
}

export function protectFrameworkFailure(request: Request, response: Response): Response {
  const privateBoundary = isOwnerAccountLifecyclePath(new URL(request.url).pathname)
    || isOwnerMonitoringPath(new URL(request.url).pathname)
    || isPrivateForumReadPath(new URL(request.url).pathname)
    || isConsultantPath(new URL(request.url).pathname)
    || isSearchRelatedPath(new URL(request.url).pathname);
  if (!privateBoundary && (response.status < 500 || response.status > 599)) return response;
  const privateAttachmentRead = (request.method === "GET" || request.method === "HEAD")
    && isPrivateAttachmentPath(new URL(request.url).pathname);
  if (!privateBoundary && (request.method === "GET" || request.method === "HEAD") && !privateAttachmentRead) {
    return response;
  }
  const protectedResponse = new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers: new Headers(response.headers),
  });
  protectedResponse.headers.set("Cache-Control", "private, no-store");
  if (isConsultantPath(new URL(request.url).pathname) || isSearchRelatedPath(new URL(request.url).pathname)) {
    protectedResponse.headers.set("Referrer-Policy", "no-referrer");
    if (response.status >= 500) {
      // Preserve the real failure status and private headers; never let a
      // framework error document include query/context or raw exception details.
      protectedResponse.headers.delete("Content-Length");
      protectedResponse.headers.delete("Content-Encoding");
      protectedResponse.headers.set("Content-Type", "application/json; charset=utf-8");
      return new Response(request.method === "HEAD" ? null :
        JSON.stringify({ error: response.status === 503 ? "unavailable" : "unexpected" }),
        { status: response.status, headers: protectedResponse.headers });
    }
  }
  return protectedResponse;
}

/** All registered Owner pages share this private prefix, including static/data aliases. */
export function isOwnerMonitoringPath(pathname:string):boolean {
  const segments=pathname.split("/");
  if(!segments[1]||!segments[2])return false;
  try{return ["super-admin","super-admin.data"].includes(decodeURIComponent(segments[2]).toLowerCase());}
  catch{return false;}
}

/** Private Forum administration reads, including Router static/data aliases. */
export function isPrivateForumReadPath(pathname:string):boolean {
  const parts=pathname.split("/");while(parts.at(-1)==="")parts.pop();
  try {
    const p=parts.map(part=>decodeURIComponent(part).toLowerCase());
    if(!p[1]||p[2]!=="admin")return false;
    if(p.length===4)return p[3]==="forum"||p[3]==="forum.data";
    if(p[3]!=="forum")return false;
    if(p.length===5)return ["content","content.data","destinations","destinations.data"].includes(p[4]);
    if(p.length===6)return ["categories","sections","topics"].includes(p[4])&&!!p[5];
    return p.length===7&&p[4]==="topics"&&!!p[5]&&["move","move.data","inspect","inspect.data"].includes(p[6]);
  }catch{return false;}
}

/** Consultant is a private resource, including accepted static/data aliases. */
export function isConsultantPath(pathname: string): boolean {
  const parts = pathname.split("/");
  while (parts.at(-1) === "") parts.pop();
  try {
    return parts.length === 3 && !!parts[1] && ["consultant", "consultant.data"].includes(decodeURIComponent(parts[2]).toLowerCase());
  } catch { return false; }
}

/** The progressive related-search resource is private even on errors and aliases. */
export function isSearchRelatedPath(pathname: string): boolean {
  const parts = pathname.split("/");
  while (parts.at(-1) === "") parts.pop();
  try {
    return parts.length === 4 && !!parts[1] && decodeURIComponent(parts[2]).toLowerCase() === "search" &&
      ["related", "related.data"].includes(decodeURIComponent(parts[3]).toLowerCase());
  } catch { return false; }
}

/** Authenticated framework documents/data carry the session-bound locale
 * observation. Keep them out of shared and browser HTTP caches, including
 * action revalidation data. Native resources and anonymous policy are unchanged. */
export function protectAuthenticatedFrameworkData(request: Request, response: Response): Response {
  let routerData = false;
  try {
    routerData = decodeURIComponent(new URL(request.url).pathname).replace(/\/+$/u, "").toLowerCase().endsWith(".data");
  } catch { /* Malformed paths cannot bypass the document content-type check. */ }
  const contentType = response.headers.get("Content-Type")?.toLowerCase() ?? "";
  if (!routerData && !contentType.includes("text/html")) return response;
  const headers = new Headers(response.headers);
  headers.set("Cache-Control", "private, no-store");
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
}
