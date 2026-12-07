import { Client, Pool } from "pg";
import { AsyncLocalStorage } from "node:async_hooks";

type CleanupScheduler = (completion: Promise<void>) => void;
const cleanupScheduler = new AsyncLocalStorage<CleanupScheduler | undefined>();
const poolCompletions = new WeakMap<object, Set<Promise<void>>>();

/** Bind background cleanup to this invocation, never a global/current request. */
export function withPostgresCleanup<T>(schedule: CleanupScheduler | undefined, operation: () => T): T {
  return cleanupScheduler.run(schedule, operation);
}

/** Initial values; keep the server deadlines below the caller deadline and calibrate in staging. */
export const LOCALIZATION_DB_DEADLINES = {
  connectionTimeoutMillis: 1_000,
  queryTimeoutMillis: 2_000,
  lockTimeoutMillis: 500,
  statementTimeoutMillis: 1_500,
} as const;

export const WEB_DB_CALLER_DEADLINES = {
  connectionTimeoutMillis: 3_000,
  queryTimeoutMillis: 7_000,
} as const;

export function createLocalizationClient(connectionString: string): Client {
  return new Client({
    connectionString,
    connectionTimeoutMillis: LOCALIZATION_DB_DEADLINES.connectionTimeoutMillis,
    query_timeout: LOCALIZATION_DB_DEADLINES.queryTimeoutMillis,
  });
}

export function createWebClient(connectionString: string): Client {
  return new Client({
    connectionString,
    connectionTimeoutMillis: WEB_DB_CALLER_DEADLINES.connectionTimeoutMillis,
    query_timeout: WEB_DB_CALLER_DEADLINES.queryTimeoutMillis,
  });
}

export function createWebPool(connectionString: string): Pool {
  const pool = new Pool({
    connectionString,
    max: 1,
    connectionTimeoutMillis: WEB_DB_CALLER_DEADLINES.connectionTimeoutMillis,
    query_timeout: WEB_DB_CALLER_DEADLINES.queryTimeoutMillis,
  });
  // pg-pool resolves end() before its removed sockets emit end. Track each
  // connected client's public end event so waitUntil covers actual teardown.
  const completions = new Set<Promise<void>>();
  poolCompletions.set(pool, completions);
  pool.on("connect", (client) => {
    const completion = new Promise<void>((resolve) => { client.once("end", resolve); });
    completions.add(completion);
    void completion.then(() => { completions.delete(completion); });
  });
  return pool;
}

export function isPostgresConnectionTimeout(error: unknown): boolean {
  return findError(error, ({ code, message }) => code === undefined && message === "timeout expired");
}

export function isPostgresQueryTimeout(error: unknown): boolean {
  return findError(error, ({ code, message }) =>
    message === "Query read timeout" ||
    isStatementTimeoutShape(code, message) ||
    (code === "55P03" && message === "canceling statement due to lock timeout")
  );
}

export function isPostgresStatementTimeout(error: unknown): boolean {
  return findError(error, ({ code, message }) => isStatementTimeoutShape(code, message));
}

/** Keep cleanup alive without delaying a Worker response or replacing its outcome. */
export async function bestEffortDiscardClient(client: Pick<Client, "end"> | Pick<Pool, "end">): Promise<void> {
  const completions = [...(poolCompletions.get(client) ?? [])];
  const close = (async () => {
    try {
      await client.end();
      await Promise.all(completions);
    } catch {
      // Cleanup must not replace the classified database failure.
    }
  })();
  const schedule = cleanupScheduler.getStore();
  if (schedule) {
    try {
      schedule(close);
      return;
    } catch {
      // Without a usable invocation lifetime, local callers await completion.
    }
  }
  await close;
}

function findError(
  error: unknown,
  predicate: (error: { code?: string; message?: string }) => boolean,
): boolean {
  const seen = new Set<unknown>();
  let current = error;
  while (current && (typeof current === "object" || typeof current === "function") && !seen.has(current)) {
    seen.add(current);
    const candidate = current as { cause?: unknown; code?: unknown; message?: unknown };
    if (predicate({
      code: typeof candidate.code === "string" ? candidate.code : undefined,
      message: typeof candidate.message === "string" ? candidate.message : undefined,
    })) return true;
    current = candidate.cause;
  }
  return false;
}

function isStatementTimeoutShape(code: string | undefined, message: string | undefined): boolean {
  return code === "57014" && message === "canceling statement due to statement timeout";
}
