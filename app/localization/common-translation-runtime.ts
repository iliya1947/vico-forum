import type { CommonTranslation } from "./common-translation-context";
import { immutableDocumentCatalogSignature, type DocumentTranslationSnapshot } from "./document-catalog-wire";
import { createTranslationRuntime } from "./runtime";

const staticTranslationCache = new Map<string, CommonTranslation>();

export function createServerCommonTranslation(snapshot: DocumentTranslationSnapshot, isGuest: boolean): CommonTranslation {
  const signature = isGuest ? immutableDocumentCatalogSignature(snapshot) : null;
  if (signature) {
    const existing = staticTranslationCache.get(signature);
    if (existing) return existing;
  }
  const instance = createTranslationRuntime(snapshot);
  const translation = Object.freeze({
    t: Object.freeze(instance.getFixedT(instance.language, "common")),
    i18n: Object.freeze({
      language: instance.language,
      resolvedLanguage: instance.resolvedLanguage,
      dir: (locale?: string) => instance.dir(locale),
    }),
  });
  if (signature && staticTranslationCache.size < 24) staticTranslationCache.set(signature, translation);
  return translation;
}
