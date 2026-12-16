import { staticCommonBundles } from "./generated/static-common";
import { compactDocumentCatalogs, documentCatalogLocales, registerDocumentCatalog } from "./document-catalog-wire";
import type { TranslationSnapshot } from "./resource-loader";

export function prepareDocumentCatalogs(snapshot: TranslationSnapshot) {
  for (const locale of documentCatalogLocales) {
    registerDocumentCatalog(locale, staticCommonBundles[locale]);
  }
  return compactDocumentCatalogs(snapshot);
}
