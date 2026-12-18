import type { Client } from "pg";
import { bestEffortDiscardClient, createLocalizationClient } from "./postgres-deadlines";

/** One sequential, read-only lane; the caller owns the HTTP request lifetime. */
export function createLocalizationReadTransport(
  connectionString: string,
  signal: AbortSignal,
  createClient = createLocalizationClient,
  discard = bestEffortDiscardClient,
) {
  let current: Client | undefined;
  let busy = false;
  let connecting: Promise<unknown> | undefined;
  let cleanup: Promise<void> = Promise.resolve();
  let finished = false;
  let unhealthy = false;
  let rejectActive: ((error: DOMException) => void) | undefined;
  const abortError = () => new DOMException("Localization request aborted", "AbortError");

  function retire() {
    const client = current;
    if (!client) return Promise.resolve();
    const pendingConnect = connecting;
    current = undefined;
    client.off("error", markUnhealthy);
    client.off("end", markUnhealthy);
    // The Workers pg shim may allocate the socket after connect() starts.
    // Let the bounded connect settle before requesting end on that client.
    const closing = pendingConnect
      ? pendingConnect.then(() => discard(client), () => discard(client))
      : discard(client);
    cleanup = Promise.all([cleanup, closing]).then(() => undefined);
    return closing;
  }

  function markUnhealthy() {
    unhealthy = true;
    if (!busy) void retire();
  }

  function abort() {
    rejectActive?.(abortError());
    void retire();
  }

  signal.addEventListener("abort", abort, { once: true });

  return {
    async run<T>(
      read: (client: Client) => Promise<T>,
      connect: (client: Client) => Promise<unknown> = client => client.connect(),
    ): Promise<T> {
      if (signal.aborted) throw abortError();
      if (finished || busy) throw new Error("Localization read lane is closed or busy");

      busy = true;
      const aborted = new Promise<never>((_, reject) => { rejectActive = reject; });
      try {
        const work = async () => {
          if (!current) {
            const client = createClient(connectionString);
            current = client;
            unhealthy = false;
            client.on("error", markUnhealthy);
            client.on("end", markUnhealthy);
            connecting = connect(client);
            try {
              await connecting;
            } finally {
              connecting = undefined;
            }
            if (signal.aborted) throw abortError();
            if (current !== client || unhealthy) {
              throw new Error("Connection terminated unexpectedly");
            }
            return read(client);
          }
          return read(current);
        };
        return await Promise.race([aborted, work()]);
      } catch (error) {
        await retire();
        throw error;
      } finally {
        rejectActive = undefined;
        busy = false;
        if (unhealthy) await retire();
      }
    },

    async close() {
      finished = true;
      signal.removeEventListener("abort", abort);
      await retire();
      await cleanup;
    },
  };
}

export type LocalizationReadTransport = ReturnType<typeof createLocalizationReadTransport>;
