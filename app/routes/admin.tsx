import { PrivateDocument } from "../auth/private-document-view";
import { presentationOwner } from "../auth/private-document.server";
import { data, useLoaderData, type RouterContextProvider } from "react-router";
import { requireAdminAccess } from "../admin/access.server";
import { AdminOverview } from "../admin/overview";
import { ForumRouteError } from "../forum/ui";
import { forumReaderForRequest } from "../forum/request-context";
import { ForumStorageUnavailableError } from "../../db/hyperdrive-forum";
import { historyForRequest, presentAdminHistoryPage } from "../admin/history.server";
import { AdminHistoryUnavailableError } from "../../db/hyperdrive-admin-history";
import type { AdminHistoryPage } from "../../db/admin-history";
import type { ForumAdminOverviewCounts } from "../../db/forum-repository";
import { canonicalEnglishCatalog } from "../localization/catalog";
import { createTranslationRuntime } from "../localization/runtime";
import type { Route } from "./+types/admin";

export function headers() { return {"Cache-Control":"private, no-store"}; }
export function meta({ matches }: Pick<Route.MetaArgs, "matches">) {
  const localeMatch = matches.find(
    (match): match is Route.MetaArgs["matches"][1] => match?.id === "routes/locale-boundary",
  );
  const snapshot = localeMatch?.loaderData;
  const runtime = snapshot ? createTranslationRuntime(snapshot) : undefined;
  const title = runtime?.t("adminPanelTitle") ?? canonicalEnglishCatalog.common.adminPanelTitle.source;
  const product = runtime?.t("productName") ?? canonicalEnglishCatalog.common.productName.source;
  return [{ title: `${title} · ${product}` }];
}
export async function loader({params,context}: {params: {locale?: string}; context: RouterContextProvider}) {
  const access=await requireAdminAccess(context);
  const readsCounts = !(access.canManageMeasures && !access.canReadForum && !access.canManageAuthorization &&
    !access.canReadUsers && !access.canReadHistory);
  let counts: ForumAdminOverviewCounts | null | undefined;
  if (readsCounts) {
    try { counts = await forumReaderForRequest(context).readAdminOverviewCounts(); }
    catch (error) {
      if (!(error instanceof ForumStorageUnavailableError)) throw error;
      counts = null;
    }
  }
  let recent: AdminHistoryPage | null = null;
  if (access.canReadHistory) {
    try { recent = presentAdminHistoryPage(await historyForRequest(context).read(undefined, 5)); }
    catch (error) { if (!(error instanceof AdminHistoryUnavailableError)) throw error; }
  }
  return data({owner:await presentationOwner(context,access.actorId,"admin",params),locale:params.locale ?? "en",access,...(counts === undefined ? {} : {counts}),...(access.canReadHistory ? {recent} : {})},{headers:{"Cache-Control":"private, no-store"}});
}
export default function AdminRoute() {
  return <PrivateDocument kind="admin"><AdminRouteContent/></PrivateDocument>;
}
function AdminRouteContent() { return <AdminOverview {...useLoaderData<typeof loader>()} />; }
export const ErrorBoundary=ForumRouteError;
