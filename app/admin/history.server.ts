import { createContext, type RouterContextProvider } from "react-router";
import type { AdminHistoryPage, AdminHistoryReader, HistoryCursor } from "../../db/admin-history";
export const adminHistoryContext = createContext<AdminHistoryReader>();
export function historyForRequest(context: RouterContextProvider) { return context.get(adminHistoryContext); }
export function parseHistoryCursor(url: string): HistoryCursor | undefined {
  const params = new URL(url).searchParams;
  const position = params.get("before");
  if (position === null && !params.has("id")) return;
  if (!position || !/^[1-9][0-9]{0,18}$/.test(position)
    || BigInt(position) > 9223372036854775807n
    || params.getAll("before").length !== 1 || params.has("id")) {
    throw new Response("Invalid cursor", { status: 400, headers: { "Cache-Control": "private, no-store" } });
  }
  return { position };
}

/** Project ordinary History and Overview before data leaves their loaders. */
export function presentAdminHistoryPage(stored: AdminHistoryPage): AdminHistoryPage {
  return { ...stored, events: stored.events.map(event => {
    const change = event.change;
    if (change.targetType !== "user-measure") return event;
    const { targetUserId, before, after, appealId, outcome, remedy } = change.context;
    return { ...event, change: { ...change, context: { targetUserId, before, after, appealId, outcome, remedy } } };
  }) };
}
