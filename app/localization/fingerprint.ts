import { canonicalEnglishCatalog, type UiMessageDescriptor } from "./catalog";
import { reviewedCommonFingerprints } from "./manual-fingerprints";
import { computeSourceFingerprint } from "./fingerprint-computation";
import { codeOwnedTranslationIdentities } from "./generated/code-owned-identities";

export { sha256Text } from "./fingerprint-computation";

export async function sourceFingerprint(descriptor: UiMessageDescriptor): Promise<string> {
  const { namespace, key } = descriptor;
  if (Object.hasOwn(canonicalEnglishCatalog, namespace)) {
    const catalog = canonicalEnglishCatalog[namespace as keyof typeof canonicalEnglishCatalog] as Readonly<Record<string, UiMessageDescriptor>>;
    const table = codeOwnedTranslationIdentities.fingerprints[namespace];
    // The precomputed value belongs to the code-owned object, not an arbitrary
    // descriptor with the same locale, namespace, or key.
    if (Object.hasOwn(catalog, key) && catalog[key] === descriptor) {
      if (table && Object.hasOwn(table, key)) return table[key]!;
      // The build emits overrides for every common key whose canonical digest
      // differs from the reviewed literal, including newly added canonical keys.
      const reviewed = reviewedCommonFingerprints as Readonly<Record<string, string>>;
      if (namespace === "common" && Object.hasOwn(reviewed, key)) return reviewed[key]!;
    }
  }
  return computeSourceFingerprint(descriptor);
}
