import { createInstance, type i18n } from "i18next";
import { restoreDocumentCatalogs, type DocumentTranslationSnapshot } from "./document-catalog-wire";

export function createTranslationRuntime(snapshot: DocumentTranslationSnapshot): i18n {
  const instance = createInstance();
  const resources = restoreDocumentCatalogs(snapshot);
  void instance.init({
    lng: snapshot.locale.translationLocale,
    fallbackLng: snapshot.fallbackLocales.length ? snapshot.fallbackLocales : false,
    load: "currentOnly",
    supportedLngs: false,
    resources,
    defaultNS: "common",
    ns: Object.keys(resources.en ?? {}),
    interpolation: { escapeValue: false },
    initAsync: false,
  });
  return instance;
}
