import { staticCommonBundles } from "./generated/static-common";
import type { UiTranslationStore } from "./persistent-sources";
import type { PreparedTranslationBundle } from "./resource-loader";

/** Reuse a build-validated bundle only when the normal source chain has no runtime inputs. */
export async function readPreparedCommonBundle(
  store: UiTranslationStore,
  locale: string,
  namespace: string,
  generationPolicyVersion: string | null,
): Promise<PreparedTranslationBundle | undefined> {
  if (namespace !== "common" || generationPolicyVersion !== null || !Object.hasOwn(staticCommonBundles, locale)) {
    return undefined;
  }
  // Database sources never serve canonical English. For local packs, keep every
  // persisted-row case (including malformed and stale rows) on the regular path.
  if (locale !== "en" && (await store.readApproved(locale, [namespace])).length !== 0) {
    return undefined;
  }
  return staticCommonBundles[locale as keyof typeof staticCommonBundles];
}
