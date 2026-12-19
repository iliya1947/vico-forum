import { Link } from "react-router";
import { useTranslation } from "react-i18next";
import { MAX_ATTENTION_PAGE } from "./attention-page-limit";

export function AttentionNextPage({ page, hasMore, link }: {
  page: number;
  hasMore: boolean;
  link(next: number): string;
}) {
  const { t } = useTranslation("common");
  if (!hasMore) return null;
  return page < MAX_ATTENTION_PAGE
    ? <Link to={link(page + 1)}>{t("attentionCaseNext")}</Link>
    : <span>{t("attentionCasePageLimit")}</span>;
}
