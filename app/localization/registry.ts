import { parseLocaleCandidate, type LocaleDefinition } from "./locale";

export const RESERVED_TOP_LEVEL_SEGMENTS = Object.freeze(["api", "assets"] as const);
const reservedTopLevelSegments = new Set<string>(RESERVED_TOP_LEVEL_SEGMENTS);

export const BOOTSTRAP_ENGLISH: LocaleDefinition = Object.freeze({
  tag: "en",
  translationStatus: "ready",
  publicationStatus: "active",
  direction: "ltr",
  fallbackChain: [],
  nativeName: "English",
});

export interface LocaleMatch {
  readonly locale: LocaleDefinition;
  readonly kind: "canonical" | "alias";
}

export interface LocaleRegistry {
  readonly bootstrap: LocaleDefinition;
  find(tag: string): LocaleMatch | undefined;
  activeLocales(): readonly LocaleDefinition[];
}

export class LocaleRegistryValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "LocaleRegistryValidationError";
  }
}

function canonicalTag(value: string, field: string): string {
  const parsed = parseLocaleCandidate(value);
  if (!parsed || parsed.canonicalInput !== parsed.translationTag) {
    throw new LocaleRegistryValidationError(`${field} must be a BCP-47 translation locale without extensions: ${value}`);
  }
  return parsed.translationTag;
}

function assertNotReserved(tag: string, field: string): void {
  if (reservedTopLevelSegments.has(tag)) {
    throw new LocaleRegistryValidationError(`${field} conflicts with reserved top-level segment: ${tag}`);
  }
}

function localeSnapshot(input: LocaleDefinition, tag: string, fallbackChain: readonly string[]): LocaleDefinition {
  const aliases = input.aliases ? Object.freeze([...input.aliases]) : undefined;
  const matchTags = input.matchTags ? Object.freeze([...input.matchTags]) : undefined;
  const presentationMetadata = Object.freeze({ ...input.presentationMetadata });
  return Object.freeze({
    ...input,
    tag,
    fallbackChain: Object.freeze([...fallbackChain]),
    aliases,
    matchTags,
    presentationMetadata,
  });
}

export class InMemoryLocaleRegistry implements LocaleRegistry {
  readonly bootstrap: LocaleDefinition;
  readonly #locales = new Map<string, LocaleDefinition>();
  readonly #matches = new Map<string, LocaleMatch>();

  constructor(configuredLocales: readonly LocaleDefinition[] = []) {
    const definitions = [BOOTSTRAP_ENGLISH, ...configuredLocales];

    for (const input of definitions) {
      const tag = canonicalTag(input.tag, "Locale tag");
      assertNotReserved(tag, "Locale tag");
      if (tag === "und") throw new LocaleRegistryValidationError("Unknown content language cannot be a UI locale");
      if (this.#locales.has(tag)) throw new LocaleRegistryValidationError(`Duplicate locale: ${tag}`);

      const fallbackChain = input.fallbackChain.map((fallback) => canonicalTag(fallback, "Fallback"));
      if (new Set(fallbackChain).size !== fallbackChain.length) {
        throw new LocaleRegistryValidationError(`Duplicate fallback in locale: ${tag}`);
      }
      const bootstrapIndex = fallbackChain.indexOf(BOOTSTRAP_ENGLISH.tag);
      if (bootstrapIndex !== -1 && bootstrapIndex !== fallbackChain.length - 1) {
        throw new LocaleRegistryValidationError(`Bootstrap English must be the last fallback in locale: ${tag}`);
      }
      if (fallbackChain.includes(tag)) throw new LocaleRegistryValidationError(`Locale cannot fall back to itself: ${tag}`);

      this.#locales.set(tag, localeSnapshot(input, tag, fallbackChain));
    }

    this.bootstrap = this.#locales.get("en")!;
    if (this.bootstrap.publicationStatus !== "active") {
      throw new LocaleRegistryValidationError("Bootstrap English must remain active");
    }

    for (const locale of this.#locales.values()) {
      this.#addMatch(locale.tag, locale, "canonical");
      for (const alias of [...(locale.aliases ?? []), ...(locale.matchTags ?? [])]) {
        const parsed = parseLocaleCandidate(alias);
        if (!parsed) throw new LocaleRegistryValidationError(`Invalid locale alias: ${alias}`);
        assertNotReserved(parsed.translationTag, "Locale alias");
        this.#addMatch(parsed.translationTag, locale, "alias");
      }
      for (const fallback of locale.fallbackChain) {
        if (!this.#locales.has(fallback)) throw new LocaleRegistryValidationError(`Unknown fallback ${fallback} for ${locale.tag}`);
      }
    }

    for (const locale of this.#locales.values()) this.#validateFallbackCycle(locale.tag, []);
  }

  #addMatch(tag: string, locale: LocaleDefinition, kind: LocaleMatch["kind"]) {
    const existing = this.#matches.get(tag);
    if (existing && existing.locale.tag !== locale.tag) {
      throw new LocaleRegistryValidationError(`Ambiguous locale alias: ${tag}`);
    }
    if (existing && kind === "alias") return;
    this.#matches.set(tag, Object.freeze({ locale, kind }));
  }

  #validateFallbackCycle(tag: string, path: string[]) {
    if (path.includes(tag)) throw new LocaleRegistryValidationError(`Locale fallback cycle: ${[...path, tag].join(" -> ")}`);
    const locale = this.#locales.get(tag)!;
    for (const fallback of locale.fallbackChain) {
      this.#validateFallbackCycle(fallback, [...path, tag]);
    }
  }

  find(tag: string): LocaleMatch | undefined {
    return this.#matches.get(tag);
  }

  activeLocales(): readonly LocaleDefinition[] {
    return [...this.#locales.values()].filter((locale) => locale.publicationStatus === "active");
  }
}

export const localeRegistry: LocaleRegistry = new InMemoryLocaleRegistry([
  {
    tag: "ru",
    translationStatus: "draft",
    publicationStatus: "active",
    direction: "ltr",
    fallbackChain: ["en"],
    nativeName: "Русский",
  },
  {
    tag: "he",
    translationStatus: "draft",
    publicationStatus: "active",
    direction: "rtl",
    fallbackChain: ["en"],
    aliases: ["iw"],
    nativeName: "עברית",
  },
  {
    tag: "ka",
    translationStatus: "draft",
    publicationStatus: "inactive",
    direction: "ltr",
    fallbackChain: ["en"],
    nativeName: "ქართული",
  },
]);
