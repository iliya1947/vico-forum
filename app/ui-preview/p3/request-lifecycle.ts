import { RouterContextProvider, type RouteObject } from "react-router";
import type { createP2AuthSessionFlow } from "../p2/session-context";

/** One composition root for the real screen Data Router and local HTTP
 * dispatcher. React Router creates the provider; P2 fills that SAME instance
 * using the actual request before the original locale middleware runs.
 * Action revalidation receives freshly resolved identity/capabilities. */
export function attachP3RequestLifecycle(
  routes: RouteObject[],
  flow: ReturnType<typeof createP2AuthSessionFlow>,
  origin: string,
): RouteObject[] {
  const root = routes[0];
  if (routes.length !== 1 || root?.id !== "root") throw new Error("P3 requires the generated root route");
  const wrapped: RouteObject = {
    ...root,
    middleware: [
      async ({ request, context }, next) => {
        request.signal.throwIfAborted();
        if (!(context instanceof RouterContextProvider)) throw new Error("P3 requires a RouterContextProvider");
        // Memory Router can use an internal URL origin. Context construction
        // needs the hosted origin, but must not consume/lock the real form body.
        const url = new URL(request.url);
        const requestIdentity = new Request(new URL(url.pathname + url.search, origin), {
          method: request.method, headers: request.headers, signal: request.signal,
        });
        const scope = await flow.createRequestContext(requestIdentity, context);
        try {
          request.signal.throwIfAborted();
          return await next();
        } finally {
          await scope.finalize();
        }
      },
      ...(root.middleware ?? []),
    ],
  };
  return [wrapped];
}
