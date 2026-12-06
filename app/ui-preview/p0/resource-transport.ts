import {
  createStaticHandler, isRouteErrorResponse, matchRoutes, type RouteObject, type RouterContextProvider,
} from "react-router";
import type { PreviewRouteDescriptor } from "../build/route-manifest";
import { installPreviewXhrTransport } from "./xhr-transport";
import { isResourceModule } from "./route-kind";
import { browserAddress } from "../../browser-address";

type ResourceModules = ReadonlyMap<string, Record<string, unknown>>;
type ContextFactory = () => RouterContextProvider;
type StaticHandler = ReturnType<typeof createStaticHandler>;

// P1 shares one host runtime across cached module imports and resets. Installing
// another wrapper would chain fetch/XHR through an instance later disposed.
const activeP1Hosts = new WeakSet<Window & typeof globalThis>();

function routePaths(route: PreviewRouteDescriptor): RouteObject {
  return {
    id: route.id,
    ...(route.path === undefined ? {} : { path: route.path }),
    ...(route.index === undefined ? {} : { index: route.index }),
    ...(route.caseSensitive === undefined ? {} : { caseSensitive: route.caseSensitive }),
    ...(route.children ? { children: route.children.map(routePaths) } : {}),
  } as RouteObject;
}

/** Preserve materialized Responses; bodyless statuses require a native Response.
 * React Router materializes its branded data(value, init) as JSON in queryRoute. */
export function resourceResponse(value: unknown): Response {
  if (value instanceof Response) return value;
  if (value && typeof value === "object" && "data" in value && "init" in value) {
    const typed = value as {
      data: unknown;
      init?: { status?: number; headers?: HeadersInit };
    };
    const init = typed.init;
    return Response.json(typed.data, init);
  }
  return Response.json(value);
}

function httpRouteError(error: unknown): Response {
  if (error instanceof Response) return error;
  if (isRouteErrorResponse(error)) {
    // Match the Framework's resource error HTTP contract without exposing
    // internal stacks or treating an ordinary exception as an HTTP result.
    return Response.json({ message: error.statusText || "Unexpected Server Error" },
      { status: error.status, statusText: error.statusText });
  }
  throw error;
}

function localRequest(request: Request, origin: string, suppliedOrigin: string | null): Request {
  const originalUrl = new URL(request.url);
  const target = new URL(originalUrl.pathname + originalUrl.search, origin);
  const headers = new Headers(request.headers);
  if (suppliedOrigin !== null) headers.set("Origin", suppliedOrigin);
  else if (!headers.has("Origin") && request.method !== "GET" && request.method !== "HEAD") {
    headers.set("Origin", origin);
  }
  const normalized = new Request(target, {
    method: request.method,
    headers,
    body: request.method === "GET" || request.method === "HEAD" ? null : request.body,
    signal: request.signal,
    duplex: "half",
  } as RequestInit);
  // Browser Request reconstruction strips a manually supplied Origin.
  // Preserve it for the in-process production guard, never bypass the guard itself.
  Object.defineProperty(normalized, "headers", { value: headers });
  return normalized;
}

function copyResponseAddress(response: Response, original: Response): Response {
  Object.defineProperties(response, {
    url: { value: original.url },
    type: { value: original.type },
    redirected: { value: original.redirected },
    clone: { value: () => copyResponseAddress(Response.prototype.clone.call(response), original) },
  });
  return response;
}

/** Keep the request alive after headers, without buffering the route's body. */
function ownResponseBody(response: Response, signal: AbortSignal, release: () => void): Response {
  const source = response.body;
  if (!source) return response;
  const reader = source.getReader();
  let finished = false;
  let abort: () => void;
  function finish() {
    if (finished) return;
    finished = true;
    signal.removeEventListener("abort", abort);
    reader.releaseLock();
    release();
  }
  function cancel(reason: unknown) {
    const cancelled = reader.cancel(reason);
    finish();
    return cancelled;
  }
  const body = new ReadableStream<Uint8Array>({
    start(output) {
      abort = () => {
        output.error(signal.reason);
        void cancel(signal.reason).catch(() => {});
      };
      if (signal.aborted) abort();
      else signal.addEventListener("abort", abort, { once: true });
    },
    async pull(output) {
      try {
        const chunk = await reader.read();
        if (finished) return;
        if (chunk.done) {
          output.close();
          finish();
        } else output.enqueue(chunk.value);
      } catch (error) {
        if (finished) return;
        output.error(error);
        finish();
      }
    },
    cancel,
  }, { highWaterMark: 0 });
  return copyResponseAddress(new Response(body, response), response);
}

/**
 * Install before importing route modules, so a module-level client can never
 * capture the unwrapped fetch. Route matching is generated, never path-mapped.
 * P0 bundles a bounded set of resource module IDs; P1 expands coverage.
 */
export function installPreviewResourceTransport({
  manifest, resourceIds, createContext, host = window,
  readVirtualAddress = () => browserAddress().read(),
}: {
  manifest: PreviewRouteDescriptor;
  resourceIds?: readonly string[];
  createContext: ContextFactory;
  host?: Window & typeof globalThis;
  readVirtualAddress?: () => URL;
}) {
  if (resourceIds === undefined) {
    if (activeP1Hosts.has(host)) {
      throw new Error("P1 resource transport already installed");
    }
    activeP1Hosts.add(host);
  }
  const originalFetch = host.fetch;
  const originalXhr = host.XMLHttpRequest;
  const originalBoundFetch = originalFetch.bind(host);
  const paths = [routePaths(manifest)];
  const ids = new Set(resourceIds ?? []);
  if (resourceIds && ids.size !== resourceIds.length) throw new Error("Duplicate P0 resource route ID");

  let handler: StaticHandler | null = null;
  let modules: ResourceModules | null = null;
  let currentContext = createContext;
  let generation = 0;
  let closed = false;
  const activeRequests = new Set<AbortController>();
  let ready: () => void = () => {};
  const initialized = new Promise<void>((resolve) => { ready = resolve; });

  const hasConcreteMatch = (url: URL) =>
    matchRoutes(paths, url.pathname)?.some(({ route }) =>
      route.path?.split("/").some((part) => part !== "" && part !== "*"
        && !part.startsWith(":"))) ?? false;
  // Vite emits static files beneath the physical artifact directory; do not
  // treat an arbitrary file-shaped virtual path as part of that artifact.
  const assetRoot = new URL("assets/", host.document.baseURI).pathname;
  const sourcePath = new URL("source.json", host.document.baseURI).pathname;
  const nativeAsset = (url: URL, method: string) =>
    resourceIds === undefined && url.origin === host.location.origin
    && !hasConcreteMatch(url) && (method === "GET" || method === "HEAD")
    && (url.pathname === sourcePath || (url.pathname.startsWith(assetRoot)
      && /^[A-Za-z0-9_-][A-Za-z0-9_.-]*\.[A-Za-z0-9]+$/u.test(url.pathname.slice(assetRoot.length))));

  async function fetchNativeAsset(request: Request): Promise<Response> {
    // No artifact file needs redirects. Do not let the browser follow one
    // outside the independently classified resource boundary.
    const response = await originalBoundFetch(request, { redirect: "error" });
    if (response.ok && /^text\/html(?:\s*;|$)/iu.test(response.headers.get("Content-Type") ?? "")) {
      void response.body?.cancel().catch(() => {});
      throw new TypeError("Preview static resource returned a document");
    }
    return response;
  }

  function resolveAddress(input: string, method: string): URL {
    const physical = new URL(input, host.document.baseURI);
    const virtual = new URL(input, readVirtualAddress());
    // Concrete application routes win, including file-shaped API paths.
    // Only the existing native asset boundary retains physical resolution.
    return !hasConcreteMatch(virtual) && nativeAsset(physical, method) ? physical : virtual;
  }

  async function execute(
    request: Request, id: string, suppliedOrigin: string | null, requestGeneration: number,
  ) {
    await initialized;
    if (closed || !handler || !modules) throw new Error("P0 resource transport disposed");
    // A request queued before reset cannot start inside a replacement generation.
    if (resourceIds === undefined && (requestGeneration !== generation || request.signal.aborted)) {
      throw new DOMException("P1 resource request generation expired", "AbortError");
    }
    const method = request.method;
    const normalized = localRequest(request, host.location.origin, suppliedOrigin);
    let result: Response;
    try {
      const value: unknown = await handler.queryRoute(normalized, {
        routeId: id,
        requestContext: currentContext(),
        async generateMiddlewareResponse(queryRoute) {
          try {
            return resourceResponse(await queryRoute(normalized));
          } catch (error) {
            normalized.signal.throwIfAborted();
            return httpRouteError(error);
          }
        },
      });
      result = resourceResponse(value);
    } catch (error) {
      normalized.signal.throwIfAborted();
      result = httpRouteError(error);
    }
    if (method === "HEAD" && result.body !== null) {
      void result.body.cancel().catch(() => {});
      result = new Response(null, {
        status: result.status, statusText: result.statusText, headers: result.headers,
      });
    }
    console.info("P0_RESOURCE_RESULT", id, method, result.status);
    return result;
  }

  // The in-process queryRoute Response does not apply native fetch redirect modes.
  // Re-dispatch follow-up requests locally, never to Pages or an external backend.
  async function dispatch(
    request: Request,
    suppliedOrigin: string | null,
    redirectCount: number,
    nativeFetch: () => Promise<Response>,
    requestGeneration: number,
  ): Promise<Response> {
    if (closed) throw new Error("P1 resource transport disposed");
    if (resourceIds === undefined && requestGeneration !== generation) {
      throw new DOMException("P1 resource request generation expired", "AbortError");
    }
    const url = new URL(request.url);
    // No external service may be called from the synthetic preview.
    if (url.origin !== host.location.origin) {
      throw new Error("P0 external fetch denied: " + url.origin);
    }
    const matches = matchRoutes(paths, url.pathname);
    const id = matches?.at(-1)?.route.id;
    const concreteMatch = hasConcreteMatch(url);
    if (nativeAsset(url, request.method)) {
      return fetchNativeAsset(request);
    }
    if (!handler && resourceIds === undefined && concreteMatch) {
      throw new Error("P1 application fetch before resource transport configured");
    }
    if (!id || !ids.has(id)) {
      if (resourceIds === undefined) {
        throw new Error("P1 application fetch is not a resource route");
      }
      // Preview APIs that are not yet bundled must not fall through to
      // Pages or an actual server. Keep a loud boundary until their real
      // handler/capability is connected in a later P0/P1 slice.
      if (url.pathname === "/api" || url.pathname.startsWith("/api/")) {
        console.info("P0_UNBUNDLED_API_BLOCKED");
        throw new Error("P0 application API route is not bundled");
      }
      return nativeFetch();
    }
    // Preserve P0's original response contract; P1 adds fetch redirect modes.
    const replay = resourceIds === undefined && request.redirect === "follow"
      && request.body !== null ? request.clone() : null;
    const result = await execute(request, id, suppliedOrigin, requestGeneration);
    if (resourceIds === undefined && (request.signal.aborted || requestGeneration !== generation)) {
      const reason = request.signal.aborted ? request.signal.reason
        : new DOMException("P1 resource request generation expired", "AbortError");
      void result.body?.cancel(reason).catch(() => {});
      throw reason;
    }
    const location = result.headers.get("Location");
    if (resourceIds !== undefined || !location
      || ![301, 302, 303, 307, 308].includes(result.status)) return result;
    if (request.redirect === "manual") return result;
    void result.body?.cancel().catch(() => {});
    if (request.redirect === "error") throw new TypeError("P1 resource fetch redirect denied");
    if (redirectCount >= 20) throw new TypeError("P1 resource fetch redirect limit exceeded");

    const target = new URL(location, request.url);
    if (target.origin !== host.location.origin) {
      throw new Error("P0 external fetch denied: " + target.origin);
    }
    const toGet = (result.status === 303 && request.method !== "HEAD")
      || ([301, 302].includes(result.status) && request.method === "POST");
    const headers = new Headers(request.headers);
    if (toGet) {
      headers.delete("Content-Type");
      headers.delete("Content-Length");
    }
    const next = new Request(target, {
      method: toGet ? "GET" : request.method,
      headers,
      body: toGet || request.method === "GET" || request.method === "HEAD" ? null : replay?.body,
      signal: request.signal,
      redirect: request.redirect,
      duplex: "half",
    } as RequestInit);
    return dispatch(next, suppliedOrigin, redirectCount + 1, () => originalBoundFetch(next),
      requestGeneration);
  }

  const wrapped: typeof fetch = async (input, init) => {
    if (closed) {
      // Module-level clients can retain this function across P1 remounts.
      // A disposed preview must never fall through to real Pages/backend fetch.
      if (resourceIds === undefined) throw new Error("P1 resource transport disposed");
      return originalBoundFetch(input, init);
    }
    const request = new Request(typeof input === "string"
      ? resolveAddress(input, (init?.method ?? "GET").toUpperCase()) : input, init);
    const suppliedOrigin = init?.headers ? new Headers(init.headers).get("Origin")
      : input instanceof Request ? input.headers.get("Origin") : null;
    if (resourceIds !== undefined) {
      return dispatch(request, suppliedOrigin, 0, () => originalBoundFetch(input, init),
        generation);
    }

    // Each P1 request has an abortable lifetime owned by the transport.
    // A handler that ignores the signal must not resolve an already-aborted fetch.
    const controller = new AbortController();
    const abort = () => controller.abort(request.signal.reason);
    if (request.signal.aborted) abort();
    else request.signal.addEventListener("abort", abort, { once: true });
    activeRequests.add(controller);
    let rejectOnAbort: () => void = () => {};
    const cancelled = new Promise<never>((_, reject) => {
      rejectOnAbort = () => reject(controller.signal.reason
        ?? new DOMException("Request aborted", "AbortError"));
      if (controller.signal.aborted) rejectOnAbort();
      else controller.signal.addEventListener("abort", rejectOnAbort, { once: true });
    });
    const release = () => {
      request.signal.removeEventListener("abort", abort);
      controller.signal.removeEventListener("abort", rejectOnAbort);
      activeRequests.delete(controller);
    };
    let bodyOwnsRequest = false;
    try {
      const activeRequest = new Request(request, { signal: controller.signal });
      const dispatched = dispatch(activeRequest, suppliedOrigin, 0, () => originalBoundFetch(activeRequest),
        generation).then(response => {
        if (controller.signal.aborted) {
          // An ignored handler signal may still produce a late body after the
          // caller's promise has rejected. Do not leave its reader unowned.
          void response.body?.cancel(controller.signal.reason).catch(() => {});
          controller.signal.throwIfAborted();
        }
        return response;
      });
      const response = await Promise.race([dispatched, cancelled]);
      if (!response.body) return response;
      const owned = ownResponseBody(response, controller.signal, release);
      controller.signal.removeEventListener("abort", rejectOnAbort);
      bodyOwnsRequest = true;
      return owned;
    } finally {
      if (!bodyOwnsRequest) release();
    }
  };
  host.fetch = wrapped;
  let xhr: ReturnType<typeof installPreviewXhrTransport> | null;
  try {
    xhr = resourceIds === undefined
      ? installPreviewXhrTransport({ host, originalXhr, nativeAsset, resolveAddress })
      : null;
  } catch (error) {
    if (host.fetch === wrapped) host.fetch = originalFetch;
    activeP1Hosts.delete(host);
    throw error;
  }

  return {
    configure(routes: RouteObject[], loaded: ResourceModules) {
      if (closed || handler) throw new Error("P0 resource transport already initialized or disposed");
      // P0 may select a bounded proof subset; the full P1 registry derives all
      // resource modules from the same original exports used by the Data Router.
      if (resourceIds === undefined) {
        for (const [id, module] of loaded) {
          if (isResourceModule(module)) {
            ids.add(id);
          }
        }
      }
      for (const id of ids) {
        const module = loaded.get(id);
        if (!module || !isResourceModule(module)) {
          throw new Error("P0 resource module is missing real handler: " + id);
        }
      }
      modules = loaded;
      handler = createStaticHandler(routes);
      ready();
    },
    reset(routes: RouteObject[], loaded: ResourceModules, nextContext: ContextFactory) {
      if (resourceIds !== undefined || closed || !handler || !modules) {
        throw new Error("P1 resource transport reset unavailable");
      }
      // Validate replacement before interrupting the working generation.
      const nextIds = new Set<string>();
      for (const [id, module] of loaded) {
        if (isResourceModule(module)) {
          nextIds.add(id);
        }
      }
      for (const id of nextIds) {
        const module = loaded.get(id);
        if (!module || !isResourceModule(module)) {
          throw new Error("P1 resource module is missing real handler: " + id);
        }
      }
      const nextHandler = createStaticHandler(routes);
      generation++;
      // Preserve the same fetch/XHR function identities captured by imported
      // modules; no nested transport is installed during an embedded reset.
      xhr?.reset();
      for (const controller of activeRequests) {
        controller.abort(new DOMException("P1 preview reset", "AbortError"));
      }
      activeRequests.clear();
      ids.clear();
      for (const id of nextIds) ids.add(id);
      modules = loaded;
      handler = nextHandler;
      currentContext = nextContext;
    },
    dispose() {
      if (closed) return;
      closed = true;
      for (const controller of activeRequests) {
        controller.abort(new DOMException("P1 resource transport disposed", "AbortError"));
      }
      activeRequests.clear();
      ready();
      try { xhr?.dispose(); }
      finally {
        if (host.fetch === wrapped) host.fetch = originalFetch;
        if (resourceIds === undefined) activeP1Hosts.delete(host);
      }
    },
  };
}
