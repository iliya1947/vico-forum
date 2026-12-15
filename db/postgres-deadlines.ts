import { Client, Pool, type ClientConfig } from "pg";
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
  return new TrackedClient({
    connectionString,
    connectionTimeoutMillis: LOCALIZATION_DB_DEADLINES.connectionTimeoutMillis,
    query_timeout: LOCALIZATION_DB_DEADLINES.queryTimeoutMillis,
  });
}

export function createWebClient(connectionString: string): Client {
  return new TrackedClient({
    connectionString,
    connectionTimeoutMillis: WEB_DB_CALLER_DEADLINES.connectionTimeoutMillis,
    query_timeout: WEB_DB_CALLER_DEADLINES.queryTimeoutMillis,
  });
}

type ConnectCallback = ((error: Error) => void) | ((error: null, client: Client) => void);

class TrackedClient extends Client {
  private readonly teardownFailedConnection: () => void;
  private readonly terminal: Promise<void>;
  private readonly workerTransport: boolean;
  private workerClosed = false;
  private failureTeardown = false;

  constructor(config?: ClientConfig, track?: (completion: Promise<void>) => void) {
    super(config);
    const socket = this.connection.stream;
    let complete!: () => void;
    const completion = new Promise<void>((resolve) => { complete = resolve; });
    this.terminal = completion;
    this.workerTransport = "_cfSocket" in socket;
    track?.(completion);
    // pg rejects active queries separately. Keep the extra EventEmitter
    // notification handled even for a checked-out raw pg-pool client.
    this.on("error", () => {
      if (!track) console.warn("postgres_direct_client_transport_error");
    });
    this.once("end", () => {
      this.workerClosed = true;
      complete();
    });

    if ("_cfSocket" in socket) {
      // The pinned Worker shim may open a transport after an async import
      // and emits error, not end, if the underlying Socket.closed rejects.
      const worker = socket as typeof socket & {
        connect(...args: unknown[]): unknown;
        _addClosedHandler(): void;
        _cfSocket: { close(): Promise<void>; closed: Promise<void> } | null;
      };
      // eslint-disable-next-line @typescript-eslint/no-this-alias -- Socket overrides need their dynamic receiver and the enclosing pg client.
      const client = this;
      type WorkerSocket = NonNullable<typeof worker._cfSocket>;
      const closing = new WeakSet<WorkerSocket>();
      const closeSocket = (active: WorkerSocket) => {
        if (closing.has(active)) return;
        closing.add(active);
        try {
          void active.close().catch(() => undefined);
        } catch {
          // Keep awaiting the transport's terminal notification.
        }
      };
      let currentTransport: WorkerSocket | undefined;
      const addClosedHandler = worker._addClosedHandler;
      worker._addClosedHandler = function () {
        const active = this._cfSocket;
        addClosedHandler.call(this);
        if (!active) return;
        currentTransport = active;
        const observeTerminal = () => {
          // During TLS upgrade, the old socket is no longer ours to wait on.
          if (currentTransport !== active) return;
          client.workerClosed = true;
          complete();
        };
        void active.closed.then(observeTerminal, observeTerminal);
        // An import may finish after a driver timeout. Close immediately on
        // allocation; writer.ready (and thus connect()) may still be pending.
        if (client.failureTeardown) closeSocket(active);
      };
      const connect = worker.connect;
      const write = worker.write;
      worker.write = function (this: typeof worker, ...args: unknown[]) {
        // pg sends Terminate as write(buffer, callback). The pinned shim only
        // accepts the callback in slot three, otherwise its end is never called.
        if (typeof args[1] === "function" && args.length === 2) {
          return Reflect.apply(write, this, [args[0], "utf8", args[1]]);
        }
        return Reflect.apply(write, this, args);
      } as typeof write;
      const end = worker.end;
      worker.end = function (this: typeof worker, ...args: unknown[]) {
        // pg@8.23.0 invokes the socket's zero-argument end after writing any
        // Terminate message. The shim's own end dereferences a vanished socket
        // or discards the close promise; we share the tracked close instead.
        if (args.length) return Reflect.apply(end, this, args);
        if (this._cfSocket && !client.workerClosed) closeSocket(this._cfSocket);
        return this;
      } as typeof end;
      let opening: Promise<unknown> | undefined;
      worker.destroy = function (error?: Error) {
        if (this._cfSocket) {
          if (!client.workerClosed) {
            closeSocket(this._cfSocket);
            if (error) this.emit("error", error);
          }
          return this;
        }
        // A driver timeout can beat the Worker's asynchronous socket import.
        // Let pg deliver the failure; the opening promise handles late sockets.
        if (!client.workerClosed) this.emit("error", error ?? new Error("timeout expired"));
        return this;
      };
      worker.connect = function (...args) {
        const result = connect.apply(this, args);
        opening = Promise.resolve(result);
        return result;
      };
      const close = () => {
        const active = worker._cfSocket;
        if (!active) {
          complete();
          return;
        }
        if (!this.workerClosed) closeSocket(active);
      };
      this.teardownFailedConnection = () => {
        if (worker._cfSocket || !opening) close();
        else void opening.then(close, close);
      };
    } else {
      this.teardownFailedConnection = () => {
        // A TLS upgrade may replace the stream retained at construction.
        const active = this.connection.stream;
        active.once("close", complete);
        active.destroy();
      };
    }
  }

  override end(): Promise<void>;
  override end(callback: (error: Error) => void): void;
  override end(callback?: (error: Error) => void): Promise<void> | void {
    if (!this.workerTransport && !this.failureTeardown) {
      if (callback) return super.end(callback);
      return super.end();
    }

    // pg-pool's remove callback must also settle if Socket.closed rejects:
    // waiting only for pg's native end callback can stall the pool drain.
    const close = async () => {
      if (this.workerClosed) return;
      if (this.failureTeardown) return this.terminal;
      const driverDone = super.end();
      await Promise.race([driverDone, this.terminal]);
    };
    const completion = close();
    if (!callback) return completion;
    void completion.then(
      () => (callback as (error?: Error) => void)(),
      (error: Error) => callback(error),
    );
  }

  override connect(): Promise<Client>;
  override connect(callback: ConnectCallback): void;
  override connect(callback?: ConnectCallback): Promise<Client> | void {
    if (!callback) {
      return new Promise<Client>((resolve, reject) => {
        this.connect(((error: Error | null, client?: Client) => {
          if (error) reject(error);
          else resolve(client!);
        }) as ConnectCallback);
      });
    }
    let notified = false;
    const notify = (error: Error | null) => {
      if (notified) return;
      notified = true;
      if (error) {
        // pg-pool drops failed candidates without calling Client.end().
        // Preserve its classification and run teardown in the background.
        this.failureTeardown = true;
        void Promise.resolve().then(this.teardownFailedConnection).catch(() => undefined);
        (callback as (error: Error) => void)(error);
      } else {
        (callback as (error: null, client: Client) => void)(null, this);
      }
    };
    try {
      super.connect(notify);
    } catch (error) {
      if (notified || !(error instanceof Error)) throw error;
      notify(error);
    }
  }
}

export function createWebPool(connectionString: string): Pool {
  const completions = new Set<Promise<void>>();
  class PooledClient extends TrackedClient {
    constructor(config?: ClientConfig) {
      super(config, (completion) => {
        completions.add(completion);
        void completion.then(() => { completions.delete(completion); });
      });
    }
  }
  const pool = new Pool({
    connectionString,
    max: 1,
    Client: PooledClient,
    connectionTimeoutMillis: WEB_DB_CALLER_DEADLINES.connectionTimeoutMillis,
    query_timeout: WEB_DB_CALLER_DEADLINES.queryTimeoutMillis,
  });
  // No active query owns late errors on idle pool clients. pg-pool has
  // already evicted that client; keep error details out of request output/logs.
  pool.on("error", () => { console.warn("postgres_idle_pool_client_closed_with_error"); });
  poolCompletions.set(pool, completions);
  return pool;
}

export function isPostgresConnectionTimeout(error: unknown): boolean {
  return findError(error, ({ code, message }) => code === undefined && (
    message === "timeout expired" ||
    message === "Connection terminated due to connection timeout" ||
    message === "timeout exceeded when trying to connect"
  ));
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
  const close = (async () => {
    try {
      await client.end();
    } catch {
      // Cleanup must not replace the classified database failure.
    }
    await Promise.all(poolCompletions.get(client) ?? []);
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
