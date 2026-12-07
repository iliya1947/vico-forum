import { canonicalEnglishCatalog } from "./catalog";
import type { TranslationSnapshot } from "./resource-loader";
import { createTranslationRuntime } from "./runtime";

export interface RouteTitleMetaArgs {
  matches: readonly ({ id: string; loaderData?: unknown } | undefined | null)[];
}

type RouteTitleKey = "helpSolutionsNeedsAttentionMode" | "bookmarksHeading" | "personalFiltersHeading" | "notifications" | "popularHeading" | "profileHeading" | "searchHeading" | "settingsAccount" | "settingsPrivacy" | "superAdminTitle" | "tagsHeading" | "unansweredHeading" | "unreadHeading" | "tagTopicsHeading";

export function localizedRouteTitle(
  matches: RouteTitleMetaArgs["matches"],
  key: RouteTitleKey,
  options?: { tag: string },
) {
  const snapshot = matches.find(match => match?.id === "routes/locale-boundary")?.loaderData as
    TranslationSnapshot | undefined;
  const runtime = snapshot ? createTranslationRuntime(snapshot) : undefined;
  const source = canonicalEnglishCatalog.common[key].source;
  const heading = runtime?.exists(key)
    ? runtime.t(key, options)
    : options ? source.replace("{{tag}}", () => options.tag) : source;
  return [{ title: `${heading} · ${canonicalEnglishCatalog.common.productName.source}` }];
}
