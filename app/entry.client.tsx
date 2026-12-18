import { startTransition, StrictMode } from "react";
import { hydrateRoot } from "react-dom/client";
import { HydratedRouter } from "react-router/dom";
import { parseDocumentCatalogMeta, registerDocumentCatalog } from "./localization/document-catalog-wire";

const loaders = {
  en: () => import("./localization/generated/document-catalog-en"),
  ru: () => import("./localization/generated/document-catalog-ru"),
  he: () => import("./localization/generated/document-catalog-he"),
};

async function prepareDocumentCatalogs(): Promise<string | undefined> {
  const marker = document.querySelector<HTMLMetaElement>('meta[name="vico-document-catalogs"]');
  if (!marker) return;
  const references = parseDocumentCatalogMeta(marker.content);
  await Promise.all(references.map(async ([locale, version]) => {
    const { documentCatalog } = await loaders[locale]();
    if (documentCatalog.bundleVersion !== version) {
      throw new Error("Document translation catalog identity mismatch");
    }
    registerDocumentCatalog(locale, documentCatalog);
  }));
  return marker.content;
}

void prepareDocumentCatalogs().then(catalogs => startTransition(() => {
  hydrateRoot(
    document,
    <StrictMode>
      <HydratedRouter unstable_vicoCommonCatalogs={() => catalogs} />
    </StrictMode>,
  );
})).catch(() => {
  // Preserve the rendered document and normal HTML links/forms when a
  // build asset could not be loaded; do not hydrate with mismatched data.
  console.error("Vico Forum could not load its document translation assets.");
});
