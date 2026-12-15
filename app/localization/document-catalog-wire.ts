import { staticCommonBundles } from "./generated/static-common";
import type { TranslationSnapshot } from "./resource-loader";

export type DocumentTranslationSnapshot = TranslationSnapshot & {
  /** Only same-build HTML documents may use these immutable references. */
  documentCatalogs?: Readonly<Record<string, string>>;
};

function prepared(locale: string, bundleVersion: string) {
  if (!Object.hasOwn(staticCommonBundles, locale)) return undefined;
  const bundle = staticCommonBundles[locale as keyof typeof staticCommonBundles];
  return bundle.bundleVersion === bundleVersion ? bundle : undefined;
}

/** Keep personalized navigation and dynamic catalogs untouched. */
export function compactDocumentCatalogs(snapshot: TranslationSnapshot): DocumentTranslationSnapshot {
  const references: Record<string, string> = {};
  // Build-matched static content is already available to SSR and to this
  // document's hashed client modules. Never infer equality from locale alone.
  for (const locale of Object.keys(snapshot.resourcesByLocale)) {
    const version = snapshot.bundleVersions[locale]?.common;
    if (snapshot.resourcesByLocale[locale]?.common && version && prepared(locale, version)) {
      references[locale] = version;
    }
  }
  if (Object.keys(references).length === 0) return snapshot;
  const resourcesByLocale = { ...snapshot.resourcesByLocale };
  for (const locale of Object.keys(references)) {
    const namespaces = { ...resourcesByLocale[locale] };
    delete namespaces.common;
    resourcesByLocale[locale] = namespaces;
  }
  return { ...snapshot, resourcesByLocale, documentCatalogs: references };
}

export function restoreDocumentCatalogs(snapshot: DocumentTranslationSnapshot): TranslationSnapshot["resourcesByLocale"] {
  if (!snapshot.documentCatalogs) return snapshot.resourcesByLocale;
  const resourcesByLocale = { ...snapshot.resourcesByLocale };
  for (const [locale, version] of Object.entries(snapshot.documentCatalogs)) {
    const bundle = prepared(locale, version);
    if (!bundle || snapshot.bundleVersions[locale]?.common !== version ||
        Object.hasOwn(resourcesByLocale[locale] ?? {}, "common")) {
      // Never render a differently versioned dictionary or drop translations
      // silently. Navigation responses still carry full resources.
      throw new Error("Document translation catalog identity mismatch");
    }
    resourcesByLocale[locale] = { ...resourcesByLocale[locale], common: { ...bundle.resources } };
  }
  return resourcesByLocale;
}
