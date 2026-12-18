import type { TranslationSnapshot } from "./resource-loader";

export type DocumentTranslationSnapshot = TranslationSnapshot & {
  /** Only same-build HTML documents may use these immutable references. */
  documentCatalogs?: Readonly<Record<string, string>>;
};

export const documentCatalogLocales = ["en", "ru", "he"] as const;
type DocumentCatalogLocale = typeof documentCatalogLocales[number];
type DocumentCatalogReference = readonly [DocumentCatalogLocale, string];
const documentCatalogVersion = /^[0-9a-f]{64}$/;

type ImmutableCatalog = {
  readonly locale: string;
  readonly bundleVersion: string;
  readonly resources: Readonly<Record<string, string>>;
};

// Code-owned assets only, with at most one catalog per supported locale per
// server isolate or browser document. No request data or database rows enter it.
const documentCatalogs = new Map<DocumentCatalogLocale, ImmutableCatalog>();

export function registerDocumentCatalog(locale: DocumentCatalogLocale, catalog: ImmutableCatalog): void {
  const existing = documentCatalogs.get(locale);
  if (catalog.locale !== locale || !documentCatalogVersion.test(catalog.bundleVersion) ||
      (existing && existing !== catalog)) {
    throw new Error("Invalid build-owned document catalog");
  }
  documentCatalogs.set(locale, catalog);
}

export function isDocumentCatalogLocale(value: string): value is DocumentCatalogLocale {
  return documentCatalogLocales.some(locale => locale === value);
}

function prepared(locale: string, bundleVersion: string) {
  if (!isDocumentCatalogLocale(locale)) return undefined;
  const bundle = documentCatalogs.get(locale);
  return bundle?.bundleVersion === bundleVersion ? bundle : undefined;
}

/** Only entirely build-owned Common documents may share a private server translator. */
export function immutableDocumentCatalogSignature(snapshot: DocumentTranslationSnapshot): string | null {
  const refs = snapshot.documentCatalogs;
  if (!refs || Object.values(snapshot.resourcesByLocale).some(namespaces => Object.keys(namespaces).length !== 0)) return null;
  const chain = [snapshot.locale.translationLocale, ...snapshot.fallbackLocales];
  if (new Set(chain).size !== chain.length || Object.keys(refs).length !== chain.length) return null;
  const identities: Array<readonly [string, string]> = [];
  for (const locale of chain) {
    if (!Object.hasOwn(refs, locale)) return null;
    const version = refs[locale];
    if (snapshot.bundleVersions[locale]?.common !== version || !prepared(locale, version)) return null;
    identities.push([locale, version]);
  }
  return JSON.stringify(identities);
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

export function documentCatalogMetaValue(value: unknown): string | undefined {
  if (!value || typeof value !== "object" || !("documentCatalogs" in value)) return undefined;
  const refs = value.documentCatalogs;
  if (!refs || typeof refs !== "object" || Array.isArray(refs)) return undefined;
  const entries = Object.entries(refs).sort(([a], [b]) => a.localeCompare(b));
  if (!entries.length || !entries.every(([locale, version]) => isDocumentCatalogLocale(locale) &&
      typeof version === "string" && documentCatalogVersion.test(version))) return undefined;
  return entries.map(([locale, version]) => `${locale}:${version}`).join(",");
}

/** Read the server's expected immutable references before starting React. */
export function parseDocumentCatalogMeta(value: string): DocumentCatalogReference[] {
  const references = value.split(",");
  const seen = new Set<DocumentCatalogLocale>();
  return references.map(reference => {
    const [locale, version, extra] = reference.split(":");
    if (extra !== undefined || !isDocumentCatalogLocale(locale) || seen.has(locale) ||
        !documentCatalogVersion.test(version ?? "")) {
      throw new Error("Invalid document catalog manifest");
    }
    seen.add(locale);
    return [locale, version];
  });
}
