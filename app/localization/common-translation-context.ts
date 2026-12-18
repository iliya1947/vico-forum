import { createContext, useContext } from "react";
import type { i18n, TFunction } from "i18next";
import { useTranslation } from "react-i18next";

export type CommonTranslation = {
  readonly t: TFunction<"common">;
  readonly i18n: Pick<i18n, "language" | "resolvedLanguage" | "dir">;
};

export const commonTranslationContext = createContext<CommonTranslation | null>(null);

function useServerCommonTranslation(): CommonTranslation {
  const translation = useContext(commonTranslationContext);
  if (!translation) throw new Error("Missing request-scoped common translation provider");
  return translation;
}

function useBrowserCommonTranslation(): CommonTranslation {
  return useTranslation("common");
}

export const useCommonTranslation = import.meta.env.SSR
  ? useServerCommonTranslation
  : useBrowserCommonTranslation;
