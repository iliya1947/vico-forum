type ForumControlRoute = "request" | "status" | "webhook";
type Defer = (task: Promise<unknown>) => void;

/**
 * A boundary for composition by the forum Worker, not authorization.
 * Implementations must keep native access, execution and auditing on the forum.
 * The default Worker does not provide an implementation.
 */
export type ForumControlBoundary<Bindings> = (
  route: ForumControlRoute,
  request: Request,
  env: Bindings,
  defer?: Defer,
) => Response | Promise<Response>;

const namespace = "/api/forum-control";
const routeForPath = (path: string): ForumControlRoute | undefined => {
  switch (path) {
    case namespace + "/request": return "request";
    case namespace + "/status": return "status";
    case namespace + "/webhook": return "webhook";
    default: return undefined;
  }
};

function privateHeaders(headers?: Headers): Headers {
  const result = new Headers(headers);
  result.set("Cache-Control", "private, no-store");
  result.set("Referrer-Policy", "no-referrer");
  return result;
}

/** Undefined means normal forum routing; no reserved path can reach Router. */
export async function dispatchForumControl<Bindings>(
  request: Request,
  env: Bindings,
  boundary?: ForumControlBoundary<Bindings>,
  defer?: Defer,
): Promise<Response | undefined> {
  const { pathname, search } = new URL(request.url);
  if (pathname !== namespace && !pathname.startsWith(namespace + "/")) return undefined;

  const route = routeForPath(pathname);
  if (!boundary || !route || request.method !== "POST" || search) {
    return new Response(null, { status: 404, headers: privateHeaders() });
  }
  try {
    const response = await boundary(route, request, env, defer);
    return new Response(response.body, { status: response.status, statusText: response.statusText,
      headers: privateHeaders(response.headers) });
  } catch {
    return new Response(null, { status: 503, headers: privateHeaders() });
  }
}
