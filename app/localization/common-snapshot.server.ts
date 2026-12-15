import type { RouterContextProvider } from "react-router";
import { manualTranslationPacks } from "./manual-packs";
import type { ResolvedLocaleContext } from "./locale";
import { uiGenerationPolicyContext, uiTranslationStoreForRequest } from "./request-context";
import { TranslationResourceLoader, type TranslationSnapshot } from "./resource-loader";
import { DatabaseMachineTranslationSource, DatabaseManualTranslationSource } from "./persistent-sources";
import { CanonicalEnglishSource, LocalTranslationSource } from "./sources";
import { readPreparedCommonBundle } from "./prepared-common.server";

const localSource = new LocalTranslationSource(manualTranslationPacks);
const canonicalEnglishSource = new CanonicalEnglishSource();
const requestSnapshots = new WeakMap<RouterContextProvider, WeakMap<ResolvedLocaleContext, Promise<TranslationSnapshot>>>();

/** Share the actual rendered common translations with request-local consumers. */
export function commonTranslationSnapshot(context: RouterContextProvider, locale: ResolvedLocaleContext) {
  let snapshots = requestSnapshots.get(context);
  if (!snapshots) {
    snapshots = new WeakMap();
    requestSnapshots.set(context, snapshots);
  }
  let snapshot = snapshots.get(locale);
  if (!snapshot) {
    const store = uiTranslationStoreForRequest(context);
    const policy = context.get(uiGenerationPolicyContext);
    snapshot = new TranslationResourceLoader([
      localSource,
      new DatabaseManualTranslationSource(store),
      ...(policy === null ? [] : [new DatabaseMachineTranslationSource(store, undefined, policy)]),
      canonicalEnglishSource,
    ], store, policy, (tag, namespace, policy) => readPreparedCommonBundle(store, tag, namespace, policy)).load(locale, ["common"]);
    snapshots.set(locale, snapshot);
  }
  return snapshot;
}
