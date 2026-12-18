import {Link,useLocation,useParams} from "react-router";
import { useCommonTranslation } from "../localization/common-translation-context";
import type {ForumDiscoveryWindow} from "../../db/forum-repository";

export const DISCOVERY_PAGE_SIZE = 50;
const MAX_DISCOVERY_PAGE = 200;

export function discoveryPage(request?: Request) {
  const query = request ? new URL(request.url).searchParams : new URLSearchParams();
  const raw = query.get("page");
  if (raw === null) return 0;
  if (query.getAll("page").length !== 1 || !/^(0|[1-9]\d{0,2})$/u.test(raw) || Number(raw)>MAX_DISCOVERY_PAGE) {
    throw new Response("Invalid page", {status:400, headers:{"Cache-Control":"private, no-store"}});
  }
  return Number(raw);
}
export function discoveryWindow(page:number): ForumDiscoveryWindow {
  return {offset: page * DISCOVERY_PAGE_SIZE, limit: DISCOVERY_PAGE_SIZE + 1};
}
export function DiscoveryPager({page,more}: {page:number;more:boolean}) {
  const {t}=useCommonTranslation();
  const {locale="en"}=useParams();
  return page || more ? <nav aria-label={t("forumDiscoveryPages")}>
    {page>0 && <Link to={page===1?"?":"?page="+(page-1)}>{t("attentionCasePrevious")}</Link>}
    {" "}
    {more && page < MAX_DISCOVERY_PAGE && <Link to={"?page="+(page+1)}>{t("attentionCaseNext")}</Link>}
    {more && page === MAX_DISCOVERY_PAGE && <p role="status">{t("forumDiscoveryCap", { limit: new Intl.NumberFormat(locale).format((MAX_DISCOVERY_PAGE + 1) * DISCOVERY_PAGE_SIZE) })}
      {" "}<Link to={`/${encodeURIComponent(locale)}/search`}>{t("forumDiscoverySearch")}</Link></p>}
  </nav>:null;
}


export function DiscoveryEmptyState({page, emptyCollection}: {page:number; emptyCollection:string}) {
  const { t } = useCommonTranslation();
  const { search } = useLocation();
  if (page === 0) return <p className="empty-state">{emptyCollection}</p>;
  const query = new URLSearchParams(search);
  query.delete("page");
  return <p className="empty-state">
    {t("forumDiscoveryEmptyPage")}{" "}
    <Link to={{ search: query.toString() }}>{t("forumDiscoveryFirstPage")}</Link>
  </p>;
}
