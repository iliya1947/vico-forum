import { startTransition, StrictMode } from "react";
import { hydrateRoot } from "react-dom/client";
import { HydratedRouter } from "react-router/dom";
import { isDocumentCatalogLocale, registerDocumentCatalog } from "./localization/document-catalog-wire";

const loaders = {
  en: () => import("./localization/generated/document-catalog-en"),
  ru: () => import("./localization/generated/document-catalog-ru"),
  he: () => import("./localization/generated/document-catalog-he"),
};

async function prepareDocumentCatalogs(): Promise<void> {
  const value = document.querySelector<HTMLMetaElement>('meta[name="vico-document-catalogs"]')?.content;
  if (!value) return;
  const locales = value.split(",");
  if (locales.length > 3 || new Set(locales).size !== locales.length || !locales.every(isDocumentCatalogLocale)) {
    throw new Error("Invalid document catalog manifest");
  }
  await Promise.all(locales.map(async locale => {
    const { documentCatalog } = await loaders[locale]();
    registerDocumentCatalog(locale, documentCatalog);
  }));
}

void prepareDocumentCatalogs().then(() => startTransition(() => {
  hydrateRoot(
    document,
    <StrictMode>
      <HydratedRouter />
    </StrictMode>,
  );
})).catch(() => {
  // Preserve the rendered document and normal HTML links/forms when a
  // build asset could not be loaded; do not hydrate with mismatched data.
  console.error("Vico Forum could not load its document translation assets.");
});
