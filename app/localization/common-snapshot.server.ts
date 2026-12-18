import type { RouterContextProvider } from "react-router";
import { manualTranslationPacks } from "./manual-packs";
import type { ResolvedLocaleContext } from "./locale";
import { uiGenerationPolicyContext, uiTranslationStoreForRequest } from "./request-context";
import { TranslationResourceLoader, type TranslationSnapshot } from "./resource-loader";
import { DatabaseMachineTranslationSource, DatabaseManualTranslationSource } from "./persistent-sources";
import { CanonicalEnglishSource, LocalTranslationSource } from "./sources";
import { readPreparedCommonBundle } from "./prepared-common.server";
import { prepareDocumentCatalogs } from "./document-catalog-prepare.server";
import { staticCommonBundles } from "./generated/static-common";
import { documentCatalogLocales, immutableDocumentCatalogSignature, isDocumentCatalogLocale } from "./document-catalog-wire";

const localSource = new LocalTranslationSource(manualTranslationPacks);
const canonicalEnglishSource = new CanonicalEnglishSource();
interface RequestSnapshots {
  /** May contain build-owned references. Never expose outside this module. */
  readonly source: Promise<TranslationSnapshot>;
  full?: Promise<TranslationSnapshot>;
}
const requestSnapshots = new WeakMap<RouterContextProvider, WeakMap<ResolvedLocaleContext, RequestSnapshots>>();

function requestCommonSnapshots(context: RouterContextProvider, locale: ResolvedLocaleContext): RequestSnapshots {
  let snapshots = requestSnapshots.get(context);
  if (!snapshots) {
    snapshots = new WeakMap();
    requestSnapshots.set(context, snapshots);
  }
  let snapshot = snapshots.get(locale);
  if (!snapshot) {
    const store = uiTranslationStoreForRequest(context);
    const policy = context.get(uiGenerationPolicyContext);
    const source = new TranslationResourceLoader([
      localSource,
      new DatabaseManualTranslationSource(store),
      ...(policy === null ? [] : [new DatabaseMachineTranslationSource(store, undefined, policy)]),
      canonicalEnglishSource,
    ], store, policy, (tag, namespace, policy) => readPreparedCommonBundle(store, tag, namespace, policy),
    (bundle) => bundle.resources).load(locale, ["common"]);
    snapshot = { source };
    snapshots.set(locale, snapshot);
  }
  return snapshot;
}


// Re-own only the provably build-owned objects that survive into an output.
// A compact document drops those objects before this step. Dynamic/persisted
// values still come from the ordinary loader and keep their original scope.
function ownPreparedNamespaces<T extends TranslationSnapshot>(snapshot: T): T {
  let resourcesByLocale = snapshot.resourcesByLocale;
  for (const locale of documentCatalogLocales) {
    const namespaces = resourcesByLocale[locale];
    if (namespaces?.common !== staticCommonBundles[locale].resources) continue;
    if (resourcesByLocale === snapshot.resourcesByLocale) resourcesByLocale = { ...resourcesByLocale };
    resourcesByLocale[locale] = { ...namespaces, common: { ...namespaces.common } };
  }
  return resourcesByLocale === snapshot.resourcesByLocale ? snapshot : { ...snapshot, resourcesByLocale };
}

/** Share one independently owned full snapshot with ordinary request consumers. */
export function commonTranslationSnapshot(context: RouterContextProvider, locale: ResolvedLocaleContext) {
  const state = requestCommonSnapshots(context, locale);
  return state.full ??= state.source.then(ownPreparedNamespaces);
}

/** Compact before owning build catalogs; SSR/hydration still own their restored copies. */
export function commonTranslationDocumentSnapshot(context: RouterContextProvider, locale: ResolvedLocaleContext) {
  return requestCommonSnapshots(context, locale).source.then(prepareDocumentCatalogs).then(ownPreparedNamespaces);
}

export async function commonTranslationDataSnapshot(
  context: RouterContextProvider, locale: ResolvedLocaleContext, versions: ReadonlyMap<string, string>,
) {
  const state = requestCommonSnapshots(context, locale);
  const snapshot = await state.source;
  // Identity is stricter than equal content: persisted and runtime catalogs stay inline.
  const chain = [locale.translationLocale, ...snapshot.fallbackLocales];
  if (chain.every(tag => isDocumentCatalogLocale(tag) &&
    snapshot.resourcesByLocale[tag]?.common === staticCommonBundles[tag].resources &&
    snapshot.bundleVersions[tag]?.common === versions.get(tag))) {
    const compact = prepareDocumentCatalogs(snapshot);
    if (immutableDocumentCatalogSignature(compact)) return compact;
  }
  return state.full ??= state.source.then(ownPreparedNamespaces);
}
