import { RouterContextProvider, type RouteObject } from "react-router";
import type { createP2AuthSessionFlow } from "../p2/session-context";
import { normalizePreviewActionRequest } from "../p0/action-bridge";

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
        // The same normalized request is used by downstream middleware and
        // handlers. Context construction inspects headers/identity, not body.
        const requestIdentity = normalizePreviewActionRequest(request, origin);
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
