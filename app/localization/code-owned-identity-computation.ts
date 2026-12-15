import type { UiMessageDescriptor } from "./catalog";
import { sha256Text } from "./fingerprint-computation";
import type { TranslationPack } from "./sources";

export async function computeCodeOwnedBundleInputs(
  descriptors: readonly UiMessageDescriptor[],
  localMessages: TranslationPack[string],
  fingerprint: (descriptor: UiMessageDescriptor) => Promise<string>,
): Promise<string> {
  const canonical = await Promise.all(descriptors.map(async (descriptor) => [
    descriptor.key,
    await fingerprint(descriptor),
  ]));
  const local = Object.entries(localMessages)
    .sort(([left], [right]) => deterministicCompare(left, right))
    .map(([key, translation]) => [
      key,
      translation.sourceFingerprint,
      typeof translation.value === "string"
        ? translation.value
        : Object.fromEntries(Object.entries(translation.value).sort(([left], [right]) => deterministicCompare(left, right))),
    ]);
  return sha256Text(JSON.stringify({ format: "vico-ui-code-inputs-v1", canonical, local }));
}

export function deterministicCompare(left: string, right: string): number {
  const leftBytes = new TextEncoder().encode(left);
  const rightBytes = new TextEncoder().encode(right);
  for (let index = 0; index < Math.min(leftBytes.length, rightBytes.length); index++) {
    if (leftBytes[index] !== rightBytes[index]) return leftBytes[index]! - rightBytes[index]!;
  }
  return leftBytes.length - rightBytes.length;
}
