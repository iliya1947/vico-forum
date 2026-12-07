// The browser authenticates via the signed HttpOnly cookie. Internal API callers
// (including Settings' id-to-token resolution) keep the native session objects.
export async function projectPublicSessionResponse(request: Request, response: Response): Promise<Response> {
  const normalized = new URL(request.url).pathname.split("/").map(part => {
    try { return decodeURIComponent(part).toLowerCase(); } catch { return part; }
  }).join("/").replace(/\/+$/, "");
  // Native callback failures, including local validation errors, carry only a
  // status code to the presentation layer. Do not forward diagnostic prose.
  if (response.status >= 300 && response.status < 400 && /\/callback\/[^/]+$/.test(normalized)) {
    const location = response.headers.get("Location");
    if (location) {
      const target = new URL(location, request.url);
      if (target.searchParams.has("error_description")) {
        target.searchParams.delete("error_description");
        const headers = new Headers(response.headers);
        headers.set("Location", target.href);
        return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
      }
    }
  }
  if (!response.ok || !response.headers.get("Content-Type")?.toLowerCase().includes("application/json")) return response;
  const path = normalized.split("/").pop();
  const sessionRead = path === "get-session" || path === "list-sessions" || path === "update-session";
  const tokenResult = ["email", "social", "change-password"].includes(path ?? "");
  if (!sessionRead && !tokenResult) return response;
  const value: unknown = await response.json();
  function isRecord(v: unknown): v is Record<string, unknown> {
    return typeof v === "object" && v !== null && !Array.isArray(v);
  }
  function safeSession(s: unknown) {
    if (!isRecord(s)) return null;
    return { id: s.id, userId: s.userId, createdAt: s.createdAt, updatedAt: s.updatedAt, expiresAt: s.expiresAt };
  }
  let output: unknown = value;
  if (path === "list-sessions") output = Array.isArray(value) ? value.map(safeSession) : [];
  else if (sessionRead && isRecord(value)) {
    output = "session" in value ? { user: value.user, session: safeSession(value.session) } : safeSession(value);
  } else if (isRecord(value) && typeof value.token === "string") {
    const safe = { ...value };
    delete safe.token;
    output = safe;
  }
  const headers = new Headers(response.headers);
  headers.delete("Content-Length");
  return Response.json(output, { status: response.status, statusText: response.statusText, headers });
}
