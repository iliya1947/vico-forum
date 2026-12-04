import { createStaticHandler, data, redirect, type ActionFunctionArgs, type DataStrategyResult,
  type RouteObject, type StaticHandlerContext } from "react-router";
import { isDataValue, normalizePreviewEntryArgs, type PreviewServerResult } from "./action-bridge";

type Results = Record<string, DataStrategyResult>;
type ScreenServerResult = { results: Results; response: Response; context?: StaticHandlerContext };

function isRedirect(response: Response): boolean {
  return [301, 302, 303, 307, 308].includes(response.status) && response.headers.has("Location");
}

/** The StaticHandler already parsed Responses and data() and converted thrown
 * route errors. Delegate those values, not the raw Data Router transport
 * results. The final middleware response supplies the request-wide status. */
export async function readScreenServerResult(
  { response, context }: ScreenServerResult, id: string, method: string,
): Promise<PreviewServerResult> {
  const success = (result: unknown): PreviewServerResult => ({ status: response.status, result: { type: "data", result } });
  const failure = (result: unknown, status = response.status): PreviewServerResult =>
    ({ status, result: { type: "error", result } });

  if (isRedirect(response)) {
    // Single Fetch communicates redirects in a 202 response and unwraps them
    // into a thrown redirect. Keep the actual redirect status and routing flags.
    const headers = new Headers();
    if (response.headers.has("X-Remix-Revalidate") || response.headers.has("Set-Cookie")) headers.set("X-Remix-Revalidate", "yes");
    if (response.headers.has("X-Remix-Reload-Document")) headers.set("X-Remix-Reload-Document", "yes");
    if (response.headers.has("X-Remix-Replace")) headers.set("X-Remix-Replace", "yes");
    return failure(redirect(response.headers.get("Location")!, { status: response.status, headers }), 202);
  }

  const loading = method === "GET" || method === "HEAD";
  const missing = () => failure(new Error('No result found for routeId "' + id + '"'));
  if ([204, 205].includes(response.status)) return loading ? missing() : success(undefined);

  if (context) {
    if (context.errors && Object.keys(context.errors).length) {
      return failure(Object.hasOwn(context.errors, id) ? context.errors[id] : Object.values(context.errors)[0]);
    }
    const payloads = loading ? context.loaderData : context.actionData;
    return payloads && Object.hasOwn(payloads, id) ? success(payloads[id]) : missing();
  }

  // An independent HTTP response from middleware did not carry route data.
  // Framework treats a non-Single-Fetch HTTP error as a route error with its
  // text body; an unrelated successful body is not a valid route payload.
  if (response.status >= 400) {
    return { result: { type: "error", result: {
      status: response.status, statusText: response.statusText,
      data: await response.text(), internal: false,
    } } };
  }
  return { result: { type: "error", result: new Error("Unable to decode middleware response as route data") } };
}

/** A local screen request carries its native Data Router results out of band.
 * The real server middleware receives a Response with the actual status and
 * headers; JSON is a body projection, not a second Framework wire protocol. */
function middlewareResponse(context: StaticHandlerContext, results: Results): Response {
  const entries = Object.values(results);
  const single = entries.length === 1 ? entries[0] : undefined;
  if (single?.result instanceof Response) return single.result;
  const headers = new Headers();
  for (const source of [...Object.values(context.loaderHeaders), ...Object.values(context.actionHeaders)]) {
    source.forEach((value, key) => headers.set(key, value));
  }
  headers.delete("Content-Length");
  const status = context.statusCode;
  if ([204, 205, 304].includes(status)) return new Response(null, { status, headers });
  const value = single
    ? isDataValue(single.result) ? single.result.data : single.result
    : context.actionData ?? context.loaderData;
  // Native values need not be JSON-serializable. They remain in Results, even
  // when there is no JSON body projection for middleware to inspect.
  let body: string | undefined;
  try { body = JSON.stringify(value); } catch { /* Native data is not a JSON wire payload. */ }
  if (body !== undefined && !headers.has("Content-Type")) headers.set("Content-Type", "application/json");
  return new Response(body ?? null, { status, headers });
}

function applyMiddlewareResponse(
  result: DataStrategyResult, before: Headers, originalStatus: number, response: Response, single: boolean,
): DataStrategyResult {
  const after = response.headers;
  if (result.result === response) return result;
  const removed: string[] = [];
  const changed: [string, string][] = [];
  before.forEach((_value, key) => { if (!after.has(key)) removed.push(key); });
  after.forEach((value, key) => { if (before.get(key) !== value) changed.push([key, value]); });
  const statusChanged = single && originalStatus !== response.status;
  if (!removed.length && !changed.length && !statusChanged) return result;
  const value = result.result;
  if (result.type === "error" && !(value instanceof Response) && !isDataValue(value)) return result;
  const headers = new Headers(value instanceof Response ? value.headers : isDataValue(value) ? value.init?.headers : undefined);
  for (const key of removed) headers.delete(key);
  for (const [key, header] of changed) headers.set(key, header);
  return { ...result, result: value instanceof Response
    ? new Response(value.body, {
      status: statusChanged ? response.status : value.status,
      statusText: statusChanged ? response.statusText : value.statusText, headers,
    })
    : isDataValue(value) ? data(value.data, { ...value.init, headers, ...(statusChanged ? { status: response.status } : {}) })
    : data(value, { headers, ...(statusChanged ? { status: response.status } : {}) }) };
}

/** Execute the original server handlers under React Router's public server
 * middleware pipeline. One request groups the selected direct loaders; each
 * client delegation makes its own targeted request. No client middleware is
 * present in this tree. */
export function createScreenServerPipeline(
  routes: RouteObject[], normalizeEntries: boolean, origin: () => string,
) {
  const handler = createStaticHandler(routes);
  return async (incoming: ActionFunctionArgs, ids: readonly string[]): Promise<ScreenServerResult> => {
    const args = normalizeEntries ? normalizePreviewEntryArgs(incoming, origin()) : incoming;
    args.request.signal.throwIfAborted();
    const selected = new Set(ids);
    const raw: Results = {};
    let generated: { response: Response; results: Results; headers: Headers; context?: StaticHandlerContext } | undefined;
    const response = await handler.query(args.request, {
      requestContext: args.context,
      // Keep the raw index marker for the action target and the virtual hash
      // for entry arguments; React Router normalizes its own data URL.
      normalizePath: request => ({
        pathname: args.url.pathname, search: new URL(request.url).search, hash: args.url.hash,
      }),
      filterMatchesToLoad: match => selected.has(match.route.id),
      skipLoaderErrorBubbling: true,
      skipRevalidation: true,
      async dataStrategy({ matches }) {
        const requested = matches.filter(match => selected.has(match.route.id) && match.shouldCallHandler());
        const pairs = await Promise.all(requested.map(async match =>
          [match.route.id, await match.resolve()] as const));
        for (const [id, result] of pairs) raw[id] = result;
        // StaticHandler may parse/consume a returned Response. Preserve the
        // original for direct Data Router handlers. Delegates use parsed context.
        return Object.fromEntries(pairs.map(([id, result]) => [id, result.result instanceof Response
          ? { ...result, result: result.result.clone() } : result]));
      },
      async generateMiddlewareResponse(query) {
        const value = await query(args.request);
        const results = { ...raw };
        if (!(value instanceof Response)) {
          const errors = Object.entries(value.errors ?? {});
          // After a server middleware error, a completed mutation cannot be
          // reported as successful merely because its original action ran.
          if (generated && errors.length && args.request.method !== "GET" && args.request.method !== "HEAD") {
            for (const id of ids) delete results[id];
          }
          for (const [id, error] of errors) {
            // A second render is a server middleware error, not another
            // invocation of the original loaders/actions.
            if (generated || !(id in raw)) results[id] = { type: "error", result: error };
          }
        }
        const next = value instanceof Response ? value : middlewareResponse(value, results);
        generated = { response: next, results, headers: new Headers(next.headers),
          ...(value instanceof Response ? {} : { context: value }) };
        return next;
      },
    });
    args.request.signal.throwIfAborted();
    if (!(response instanceof Response)) throw new Error("Preview server middleware did not return a Response");
    const redirected = isRedirect(response);
    if (generated && (generated.response === response
      || (!redirected && response.body !== null && response.body === generated.response.body))) {
      if (!Object.keys(generated.results).length) throw new Error("Preview server query returned no handler result");
      const snapshot = generated;
      const entries = Object.entries(snapshot.results);
      const results = Object.fromEntries(entries.map(([id, result]) => [id,
        applyMiddlewareResponse(result, snapshot.headers, snapshot.response.status, response, entries.length === 1)]));
      return { results, response, context: snapshot.context };
    }
    // A server middleware short-circuited or replaced the response. Do not
    // return stale handler data. Redirects must also escape a client delegate.
    // Use the same Framework HTTP interpretation as client delegation. A
    // middleware body has no route payload/context, including a 200 body that
    // cannot be decoded as route data. Keep response readable for delegates.
    const parsed = await readScreenServerResult({ results: {}, response: response.clone() }, ids[0]!, args.request.method);
    const result: DataStrategyResult = parsed.result.type === "data" && parsed.status !== undefined
      ? { type: "data", result: data(parsed.result.result, parsed.status) } : parsed.result;
    const results = Object.fromEntries(ids.map(id => [id, result]));
    return { results, response };
  };
}
