import type { ActionFunctionArgs, ClientActionFunctionArgs, ClientLoaderFunctionArgs, LoaderFunctionArgs } from "react-router";

// A middleware chain and its handlers receive the same normalized Request.
// Cache by request and origin, not by context (which may outlive an action).
const normalizedRequests = new WeakMap<Request, { origin: string; request: Request }>();

/** Normalize the local Data Router request without weakening production Origin checks. */
export function normalizePreviewActionRequest(request: Request, origin: string): Request {
  const cached = normalizedRequests.get(request);
  if (cached?.origin === origin) return cached.request;
  const pageOrigin = origin;
  const incoming = new URL(request.url);
  const local = new URL(incoming.pathname + incoming.search, pageOrigin);
  const headers = new Headers(request.headers);
  // Memory Data Router supplies a localhost URL without the browser Origin.
  // Never overwrite an explicitly supplied Origin: the real origin guard must run.
  if (!headers.has("Origin") && request.method !== "GET" && request.method !== "HEAD") headers.set("Origin", pageOrigin);
  if (incoming.href === local.href && request.headers.get("Origin") === headers.get("Origin")) {
    normalizedRequests.set(request, { origin, request });
    return request;
  }
  const localRequest = new Request(local, {
    method: request.method,
    headers,
    body: request.method === "GET" || request.method === "HEAD" ? null : request.body,
    signal: request.signal,
    // Request body can be a stream for FormData submissions in Data Router.
    duplex: "half",
  } as RequestInit);
  // Native browser Request strips forbidden Origin when reconstructed in JS.
  // The local in-process server still requires a trustworthy Origin header;
  // preserve the verified request headers on the local Request object itself.
  Object.defineProperty(localRequest, "headers", { value: headers });
  normalizedRequests.set(request, { origin, request: localRequest });
  normalizedRequests.set(localRequest, { origin, request: localRequest });
  return localRequest;
}

export function normalizePreviewEntryArgs<T extends { request: Request; url: URL }>(args: T, origin: string): T {
  const request = normalizePreviewActionRequest(args.request, origin);
  // React Router's entry URL includes the virtual fragment and its own
  // normalized search (e.g. a naked ?index is removed). Only replace origin.
  const url = new URL(args.url.pathname + args.url.search + args.url.hash, origin);
  return { ...args, request, url };
}

function cloneRequest(request: Request) {
  const clone = request.clone();
  Object.defineProperty(clone, "headers", { value: new Headers(request.headers) });
  return clone;
}

export type PreviewServerDelegate = (id: string, args: ActionFunctionArgs) => Promise<unknown>;

/**
 * Generic Framework clientAction bridge for the embedded Data Router.
 * The original clientAction decides when to invoke the original server action.
 * No production handler is duplicated or replaced with preview-specific logic.
 */
export function previewAction(
  id: string,
  routeModule: Readonly<Record<string, unknown>>,
  origin: () => string = () => window.location.origin,
  delegate?: PreviewServerDelegate,
): (args: ActionFunctionArgs) => Promise<unknown> {
  const server = routeModule.action;
  const client = routeModule.clientAction;
  if (typeof client !== "function") throw new Error("Expected original clientAction on route: " + id);
  return async (incoming: ActionFunctionArgs) => {
    const local = normalizePreviewEntryArgs(incoming, origin());
    // Clone before the client can read its body; a server delegate is a
    // separate Framework request with the same URL/pattern/context.
    const serverRequest = typeof server === "function" ? cloneRequest(local.request) : null;
    let response: Promise<unknown> | undefined;
    console.info("P0_ACTION_CHAIN_CLIENT", id);
    const args = {
      ...local,
      serverAction: () => response ??= (async () => {
        if (typeof server !== "function" || !serverRequest) throw new Error("Missing original action on route: " + id);
        local.request.signal.throwIfAborted();
        console.info("P0_ACTION_CHAIN_SERVER", id);
        const serverArgs = { ...local, request: serverRequest };
        const result: unknown = await (delegate ? delegate(id, serverArgs) : server(serverArgs));
        const status = result instanceof Response ? result.status
          : result && typeof result === "object" && "init" in result
            && result.init && typeof result.init === "object" && "status" in result.init
            ? result.init.status : 200;
        const payload = result && typeof result === "object" && "data" in result ? result.data : null;
        const error = payload && typeof payload === "object" && "error" in payload ? payload.error : null;
        console.info("P0_ACTION_SERVER_RESULT", id, status, error);
        return result;
      })(),
    } as ClientActionFunctionArgs;
    return await client(args);
  };
}

/** Invoke the real client loader, with one original server-loader delegation. */
export function previewLoader(
  id: string,
  routeModule: Readonly<Record<string, unknown>>,
  origin: () => string = () => window.location.origin,
  delegate?: PreviewServerDelegate,
): (args: LoaderFunctionArgs) => Promise<unknown> {
  const server = routeModule.loader;
  const client = routeModule.clientLoader;
  if (typeof client !== "function") throw new Error("Expected original clientLoader on route: " + id);
  return async (incoming) => {
    const local = normalizePreviewEntryArgs(incoming, origin());
    const serverRequest = typeof server === "function" ? cloneRequest(local.request) : null;
    let response: Promise<unknown> | undefined;
    return client({
      ...local,
      serverLoader: () => response ??= (async () => {
        if (typeof server !== "function" || !serverRequest) throw new Error("Missing original loader on route: " + id);
        local.request.signal.throwIfAborted();
        const serverArgs = { ...local, request: serverRequest };
        return delegate ? delegate(id, serverArgs) : server(serverArgs);
      })(),
    } as ClientLoaderFunctionArgs);
  };
}
