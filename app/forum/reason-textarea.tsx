import { useCallback, useLayoutEffect, useRef, type ComponentPropsWithoutRef } from "react";
import { useCommonTranslation } from "../localization/common-translation-context";

const REASON_CODE_POINT_LIMIT = 2_000;

export function ReasonTextarea({ countMode, onInput, ...props }: Omit<ComponentPropsWithoutRef<"textarea">, "maxLength"> & {
  countMode: "raw" | "trimmed";
}) {
  const fieldRef = useRef<HTMLTextAreaElement>(null);
  const { t, i18n } = useCommonTranslation();
  const limit = new Intl.NumberFormat(i18n.resolvedLanguage ?? i18n.language ?? "en").format(REASON_CODE_POINT_LIMIT);
  const limitMessage = t("reasonCodePointLimit", { limit });
  const validate = useCallback((field: HTMLTextAreaElement) => {
    const value = countMode === "trimmed" ? field.value.trim() : field.value;
    field.setCustomValidity(Array.from(value).length > REASON_CODE_POINT_LIMIT ? limitMessage : "");
  }, [countMode, limitMessage]);

  // A user may have typed into the server-rendered field before hydration.
  useLayoutEffect(() => {
    const field = fieldRef.current;
    if (!field) return;
    validate(field);
  }, [validate]);

  return <textarea {...props} ref={fieldRef} onInput={event => {
    validate(event.currentTarget);
    onInput?.(event);
  }} />;
}
