import { drizzle } from "drizzle-orm/node-postgres";
import { Client } from "pg";
import {
  isPostgresAvailabilityFailure,
} from "../app/localization/persistent-registry";
import type {
  PersistentUiTranslationRow,
  UiTranslationStore,
} from "../app/localization/persistent-sources";
import type { CompiledNamespaceBundle, TranslationBundleReader } from "../app/localization/bundles";
import {
  DrizzleUiTranslationBundleStore,
  PersistentBundleIntegrityError,
} from "./ui-translation-bundle-store";
import { DrizzleUiTranslationStore } from "./ui-translation-store";
import {
  bestEffortDiscardClient,
  createLocalizationClient,
  isPostgresConnectionTimeout,
  isPostgresQueryTimeout,
} from "./postgres-deadlines";

export type UiTranslationStoreDegradedReason = "unavailable" | "schema-mismatch" | "timeout" | "invalid-bundle";

type UiTranslationStoreDegradedReporter = (reason: UiTranslationStoreDegradedReason) => void;

interface PostgreSqlClientFactory {
  (connectionString: string): Client;
}

class UiTranslationConnectionUnavailableError extends Error {
  constructor(options?: ErrorOptions) {
    super("persistent UI translation connection unavailable", options);
    this.name = "UiTranslationConnectionUnavailableError";
  }
}

const schemaMismatchCodes = new Set(["42P01", "42703", "42804"]);
const defaultClientFactory: PostgreSqlClientFactory = createLocalizationClient;
const defaultDegradedReporter: UiTranslationStoreDegradedReporter = (reason) => {
  console.warn(JSON.stringify({ event: "ui_translation_store_degraded", reason }));
};

/** Creates one lazy read-only persistent UI translation store for a Worker request. */
export function createHyperdriveUiTranslationStore(
  connectionString: string,
  createClient: PostgreSqlClientFactory = defaultClientFactory,
  reportDegraded: UiTranslationStoreDegradedReporter = defaultDegradedReporter,
): UiTranslationStore & TranslationBundleReader {
  type Connection = { client: Client; store: ReturnType<typeof connectStore> };
  let connection: Connection | undefined;
  let rawUnavailable = false;
  let bundlesUnavailable = false;
  let databaseUnavailable = false;
  let reportedDegraded = false;
  const reads = new Map<string, Promise<readonly PersistentUiTranslationRow[]>>();
  const bundleReads = new Map<string, Promise<CompiledNamespaceBundle | undefined>>();

  const loadStore = () => {
    if (!connection) {
      const client = createClient(connectionString);
      connection = { client, store: connectStore(client) };
    }
    return connection;
  };
  const handleReadFailure = (reason: UiTranslationStoreDegradedReason, failed?: Connection) => {
    if (reason === "unavailable") databaseUnavailable = true;
    // A schema error in one relation does not invalidate a connected client.
    // A timed-out client may still have an in-flight query; the other source
    // gets one fresh connection, never another query on the discarded one.
    if (reason !== "schema-mismatch" && failed && connection === failed) {
      connection = undefined;
      bestEffortDiscardClient(failed.client);
    }
    reportOnce(reason);
  };
  const reportOnce = (reason: UiTranslationStoreDegradedReason) => {
    if (reportedDegraded) return;
    reportedDegraded = true;
    reportDegraded(reason);
  };

  const read = async (
    locale: string,
    namespaces: readonly string[],
  ): Promise<readonly PersistentUiTranslationRow[]> => {
    if (locale === "en" || namespaces.length === 0) return [];
    if (rawUnavailable || databaseUnavailable) return [];
    let current: Connection | undefined;
    try {
      current = loadStore();
      const store = await current.store;
      if (connection !== current || rawUnavailable || databaseUnavailable) return [];
      return await store.raw.readApproved(locale, namespaces);
    } catch (error) {
      const reason = classifyReadFailure(error);
      if (!reason) throw error;
      rawUnavailable = true;
      handleReadFailure(reason, current);
      return [];
    }
  };

  return {
    readApproved(locale, namespaces) {
      const normalizedNamespaces = [...new Set(namespaces)].sort();
      const key = JSON.stringify([locale, normalizedNamespaces]);
      let pending = reads.get(key);
      if (!pending) {
        pending = read(locale, normalizedNamespaces);
        reads.set(key, pending);
      }
      return pending;
    },
    read(locale, namespace, generationPolicyVersion = null) {
      if (locale === "en") return Promise.resolve(undefined);
      const key = JSON.stringify([locale, namespace, generationPolicyVersion]);
      let pending = bundleReads.get(key);
      if (!pending) {
        pending = (async () => {
          if (bundlesUnavailable || databaseUnavailable) return undefined;
          let current: Connection | undefined;
          try {
            current = loadStore();
            const store = await current.store;
            if (connection !== current || bundlesUnavailable || databaseUnavailable) return undefined;
            return await store.bundles.read(locale, namespace, generationPolicyVersion);
          } catch (error) {
            if (error instanceof PersistentBundleIntegrityError) {
              reportOnce("invalid-bundle");
              return undefined;
            }
            const reason = classifyReadFailure(error);
            if (!reason) throw error;
            bundlesUnavailable = true;
            handleReadFailure(reason, current);
            return undefined;
          }
        })();
        bundleReads.set(key, pending);
      }
      return pending;
    },
  };
}

async function connectStore(client: Client) {
  try {
    await client.connect();
  } catch (error) {
    if (!isPostgresAvailabilityFailure(error) && !isPostgresConnectionTimeout(error)) throw error;
    throw new UiTranslationConnectionUnavailableError({ cause: error });
  }
  const database = drizzle(client);
  return {
    raw: new DrizzleUiTranslationStore(database),
    bundles: new DrizzleUiTranslationBundleStore(database),
  };
}

function classifyReadFailure(error: unknown): UiTranslationStoreDegradedReason | undefined {
  const seen = new Set<unknown>();
  let current = error;

  while (current && (typeof current === "object" || typeof current === "function") && !seen.has(current)) {
    seen.add(current);
    if (current instanceof UiTranslationConnectionUnavailableError) return "unavailable";

    const candidate = current as { cause?: unknown; code?: unknown };
    const code = typeof candidate.code === "string" ? candidate.code : undefined;
    if (isPostgresQueryTimeout(current)) return "timeout";
    if (code && schemaMismatchCodes.has(code)) return "schema-mismatch";
    if (isPostgresAvailabilityFailure(current)) return "unavailable";
    current = candidate.cause;
  }

  return undefined;
}
