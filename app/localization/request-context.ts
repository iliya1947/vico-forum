import { createContext, type RouterContextProvider } from "react-router";
import type { ResolvedLocaleContext } from "./locale";
import type { LoadedLocaleRegistry } from "./persistent-registry";
import type { UiTranslationStore } from "./persistent-sources";
import type { TranslationBundleReader } from "./bundles";
import type { ContentTranslationPresentationService } from "./content-translation-presentation";
import { ContentGenerationPlanningUnavailableError, type ContentGenerationActionCapability } from "./content-generation-action.server";
import type { ContentGenerationStatusReader } from "./content-generation-status";

export const localeContext = createContext<ResolvedLocaleContext>();
export const compactDocumentCatalogsContext = createContext<boolean>(false);
export const registryLoaderContext = createContext<() => Promise<LoadedLocaleRegistry>>();
export type RuntimeUiTranslationStore = UiTranslationStore & TranslationBundleReader;
// No configured machine policy means manual/local/fallback-only UI resources.
export const uiGenerationPolicyContext = createContext<string | null>(null);
export const uiTranslationStoreContext = createContext<RuntimeUiTranslationStore>();
export const contentTranslationPresentationContext = createContext<ContentTranslationPresentationService>();
export const contentGenerationStatusReaderContext = createContext<ContentGenerationStatusReader>();

export type ContentGenerationActionRuntime =
  | { readonly enabled: false }
  | { readonly enabled: true; readonly capability: ContentGenerationActionCapability };

export const DISABLED_CONTENT_GENERATION_ACTION_RUNTIME: ContentGenerationActionRuntime = Object.freeze({
  enabled: false,
});
export const contentGenerationActionContext = createContext<ContentGenerationActionRuntime>(
  DISABLED_CONTENT_GENERATION_ACTION_RUNTIME,
);

export interface ContentGenerationAdmission {
  assertAllowed(actorId: string): Promise<void>;
}

/** Missing admission must never enable generation when a runtime is switched on. */
export const contentGenerationAdmissionContext = createContext<ContentGenerationAdmission | null>(null);

export function contentGenerationAdmissionForRequest(context: RouterContextProvider): ContentGenerationAdmission {
  const admission = context.get(contentGenerationAdmissionContext);
  if (!admission) throw new ContentGenerationPlanningUnavailableError();
  return admission;
}

export class RegistryLoaderConfigurationError extends Error {
  constructor(options?: ErrorOptions) {
    super("registry loader is not configured", options);
    this.name = "RegistryLoaderConfigurationError";
  }
}


export class ContentTranslationPresentationConfigurationError extends Error {
  constructor(options?: ErrorOptions) {
    super("content translation presentation is not configured", options);
    this.name = "ContentTranslationPresentationConfigurationError";
  }
}

export class UiTranslationStoreConfigurationError extends Error {
  constructor(options?: ErrorOptions) {
    super("UI translation store is not configured", options);
    this.name = "UiTranslationStoreConfigurationError";
  }
}

export async function registryForRequest(context: RouterContextProvider) {
  let load: () => Promise<LoadedLocaleRegistry>;
  try {
    load = context.get(registryLoaderContext);
  } catch (error) {
    throw new RegistryLoaderConfigurationError({ cause: error });
  }
  return load();
}

export function uiTranslationStoreForRequest(context: RouterContextProvider): RuntimeUiTranslationStore {
  try {
    return context.get(uiTranslationStoreContext);
  } catch (error) {
    throw new UiTranslationStoreConfigurationError({ cause: error });
  }
}

export function contentTranslationPresentationForRequest(
  context: RouterContextProvider,
): ContentTranslationPresentationService {
  try {
    return context.get(contentTranslationPresentationContext);
  } catch (error) {
    throw new ContentTranslationPresentationConfigurationError({ cause: error });
  }
}


export function contentGenerationActionForRequest(
  context: RouterContextProvider,
): ContentGenerationActionRuntime {
  return context.get(contentGenerationActionContext);
}

export function contentGenerationStatusReaderForRequest(
  context: RouterContextProvider,
): ContentGenerationStatusReader {
  return context.get(contentGenerationStatusReaderContext);
}
