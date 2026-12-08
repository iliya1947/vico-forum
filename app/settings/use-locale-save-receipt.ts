import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useLocation, useNavigation, useNavigationType } from "react-router";

type Receipt = { token: string; key: string; accountId: string };

/** A URL marker is evidence only for a matching in-memory submission. */
export function useLocaleSaveReceipt(marker: string | null, accountId: string | null) {
  const location = useLocation();
  const navigation = useNavigation();
  const navigationType = useNavigationType();
  const pending = useRef<Receipt | null>(null);
  const [receipt, setReceipt] = useState<Receipt | null>(null);

  useLayoutEffect(() => {
    if (pending.current?.accountId !== accountId) pending.current = null;
    setReceipt(current => current?.accountId === accountId ? current : null);
  }, [accountId]);

  useEffect(() => {
    if (navigation.state !== "idle") return;
    const origin = pending.current;
    pending.current = null;
    if (origin && origin.accountId === accountId && origin.key !== location.key
      && marker === origin.token && navigationType !== "POP") {
      setReceipt({ ...origin, key: location.key });
    }
  }, [accountId, location.key, marker, navigation.state, navigationType]);

  useEffect(() => {
    function clearRestoredReceipt(event: PageTransitionEvent) {
      if (!event.persisted) return;
      pending.current = null;
      setReceipt(null);
    }
    window.addEventListener("pageshow", clearRestoredReceipt);
    return () => window.removeEventListener("pageshow", clearRestoredReceipt);
  }, []);

  function begin(token: string) {
    pending.current = accountId && token ? { token, key: location.key, accountId } : null;
    setReceipt(null);
  }

  const confirmed = marker !== null && receipt?.token === marker && navigationType !== "POP"
    && navigation.state === "idle" && receipt.accountId === accountId && receipt.key === location.key;
  return { begin, confirmed };
}
