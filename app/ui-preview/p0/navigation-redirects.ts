import { replace, type DataStrategyFunction, type Navigation } from "react-router";

function internalRedirect(response: Response, request: Request): string | undefined {
  if (![301, 302, 303, 307, 308].includes(response.status) || response.headers.has("X-Remix-Reload-Document")) return;
  const location = response.headers.get("Location");
  if (!location) return;
  try {
    const target = new URL(location, request.url);
    if ((target.protocol === "http:" || target.protocol === "https:")
      && target.origin === new URL(request.url).origin && !target.username && !target.password) return location;
  } catch { /* Leave invalid redirect handling to the router. */ }
}

/** Keep a replacement navigation a replacement across local GET redirects.
 * The pinned Data Router does not carry its replace option to the next loader.
 * This policy never attaches a POP token or an old scroll key to a redirect. */
export function continuePreviewReplaceNavigation(
  run: DataStrategyFunction,
  activeNavigation: () => Navigation | undefined,
): DataStrategyFunction {
  return async args => {
    // Capture the actual foreground navigation at the start of its strategy call.
    // Background fetches and ordinary PUSH navigations do not own this policy.
    const navigation = activeNavigation();
    const replaceLoad = args.fetcherKey === null && args.request.method === "GET"
      && navigation?.state === "loading" && navigation.historyAction === "REPLACE"
      && (!navigation.formMethod || navigation.formMethod === "GET");
    const results = await run(args);
    if (!replaceLoad || args.request.signal.aborted || activeNavigation() !== navigation) return results;
    return Object.fromEntries(Object.entries(results).map(([id, entry]) => {
      const response = entry.result;
      const location = response instanceof Response && internalRedirect(response, args.request);
      return location && response instanceof Response ? [id, {
        ...entry, result: replace(location, { status: response.status, headers: response.headers }),
      }] : [id, entry];
    }));
  };
}
