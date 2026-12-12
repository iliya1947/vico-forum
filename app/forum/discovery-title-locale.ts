import { canonicalizeTranslationLocale } from "../localization/locale";
import type { LocaleRegistry } from "../localization/registry";

/** A valid content tag need not be a configured UI language. */
export function discoveryTitleLocale(stored: string, registry: LocaleRegistry | null) {
  const sourceLocale = canonicalizeTranslationLocale(stored) ?? "und";
  const titleDirection = sourceLocale === "und" ? "auto" : registry?.find(sourceLocale)?.locale.direction ?? "auto";
  return { sourceLocale, titleDirection } as const;
}
