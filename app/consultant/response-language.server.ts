import type { LocaleRegistry } from "../localization/registry";

// Grammatical suffixes in the existing EN/RU/HE intent vocabulary. Registered
// tags, native names and localized display names work for every active locale.
const inflectedNames: Readonly<Record<string, readonly string[]>> = {
  en: ["английском", "английском языке"],
  ru: ["русском", "русском языке"],
  he: ["иврите"],
};
const normalize = (value: string) => value.normalize("NFKC").trim().toLowerCase();

/** Exact one-language match only. The request's healthy canonical registry is
 * authoritative; no fuzzy language guesses or fixed three-language ceiling. */
export function supportedResponseLocale(language: string, registry: LocaleRegistry): string | undefined {
  if (!language.trim() || language.length > 80) return undefined;
  const requested = normalize(language);
  const displays = ["en", "ru", "he"].map(locale => new Intl.DisplayNames([locale], { type: "language", fallback: "none" }));
  const matches = registry.activeLocales().filter(locale => [locale.tag, locale.nativeName,
    ...(locale.aliases ?? []), ...(locale.matchTags ?? []), ...(inflectedNames[locale.tag] ?? []),
    ...displays.map(display => display.of(locale.tag)),
  ].some(name => name !== undefined && normalize(name) === requested));
  return matches.length === 1 ? matches[0].tag : undefined;
}
