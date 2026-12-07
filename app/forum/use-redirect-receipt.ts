import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigation, useNavigationType } from "react-router";

/** The redirect marker confirms the outcome, not the ownership of the attempt. */
export function useRedirectReceipt(intent: string, hasMarker: boolean): boolean {
  const location = useLocation();
  const navigation = useNavigation();
  const navigationType = useNavigationType();
  const submittedFrom = useRef<string | null>(null);
  const [receiptKey, setReceiptKey] = useState<string | null>(null);

  useEffect(() => {
    if (navigation.state !== "idle") {
      if (navigation.formMethod?.toUpperCase() === "POST" && navigation.formData?.get("intent") === intent) {
        submittedFrom.current ??= location.key;
      } else {
        submittedFrom.current = null;
      }
      setReceiptKey(null);
      return;
    }

    const origin = submittedFrom.current;
    submittedFrom.current = null;
    if (origin !== null && origin !== location.key && hasMarker && navigationType !== "POP") {
      setReceiptKey(location.key);
    }
  }, [hasMarker, intent, location.key, navigation.formData, navigation.formMethod, navigation.state, navigationType]);

  return hasMarker && navigationType !== "POP" && navigation.state === "idle" && receiptKey === location.key;
}
