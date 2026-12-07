import type { Client } from "pg";
import { describe, expect, it, vi } from "vitest";
import { createHyperdriveUiTranslationStore } from "./hyperdrive-ui-translations";

describe("Hyperdrive UI translation request store", () => {
  it("is lazy, reuses one client, and memoizes identical reads", async () => {
    const query = vi.fn(async () => ({ rows: [], rowCount: 0 }));
    const connect = vi.fn(async () => undefined);
    const end = vi.fn(async () => undefined);
    const createClient = vi.fn(() => ({ connect, query, end }) as unknown as Client);
    const reportDegraded = vi.fn();
    const store = createHyperdriveUiTranslationStore(
      "postgres://runtime@hyperdrive/vico",
      createClient,
      reportDegraded,
    );

    expect(createClient).not.toHaveBeenCalled();
    const [first, second] = await Promise.all([
      store.readApproved("ru", ["common"]),
      store.readApproved("ru", ["common", "common"]),
    ]);

    expect(first).toEqual([]);
    expect(second).toBe(first);
    expect(createClient).toHaveBeenCalledOnce();
    expect(connect).toHaveBeenCalledOnce();
    expect(query).toHaveBeenCalledOnce();
    expect(end).toHaveBeenCalledOnce();
    expect(reportDegraded).not.toHaveBeenCalled();
  });

  it("does not connect for canonical English or an empty namespace request", async () => {
    const createClient = vi.fn(() => ({ connect: vi.fn(), query: vi.fn() }) as unknown as Client);
    const store = createHyperdriveUiTranslationStore("postgres://runtime@hyperdrive/vico", createClient);

    await expect(store.readApproved("en", ["common"])).resolves.toEqual([]);
    await expect(store.readApproved("ru", [])).resolves.toEqual([]);
    await expect(store.read("en", "common")).resolves.toBeUndefined();
    expect(createClient).not.toHaveBeenCalled();
  });

  it.each([
    [Object.assign(new Error("connection unavailable"), { code: "08006" }), "unavailable"],
    [new Error("Query read timeout"), "timeout"],
    [Object.assign(new Error("missing bundle table"), { code: "42P01" }), "schema-mismatch"],
  ] as const)("degrades a persisted bundle read for classified database failures", async (failure, reason) => {
    const query = vi.fn(async () => { throw failure; });
    const reportDegraded = vi.fn();
    const store = createHyperdriveUiTranslationStore(
      "postgres://runtime@hyperdrive/vico",
      () => ({ connect: vi.fn(async () => undefined), query, end: vi.fn() }) as unknown as Client,
      reportDegraded,
    );

    await expect(store.read("ru", "common")).resolves.toBeUndefined();
    await expect(store.readApproved("ru", ["common"])).resolves.toEqual([]);
    expect(query).toHaveBeenCalledOnce();
    expect(reportDegraded).toHaveBeenCalledOnce();
    expect(reportDegraded).toHaveBeenCalledWith(reason);
  });

  it("does not mask an unclassified bundle read failure", async () => {
    const failure = Object.assign(new Error("permission denied"), { code: "42501" });
    const store = createHyperdriveUiTranslationStore(
      "postgres://runtime@hyperdrive/vico",
      () => ({
        connect: vi.fn(async () => undefined),
        query: vi.fn(async () => { throw failure; }),
      }) as unknown as Client,
      vi.fn(),
    );

    try {
      await store.read("ru", "common");
      throw new Error("Expected the permission failure to remain visible");
    } catch (error) {
      expect((error as { cause?: unknown }).cause).toBe(failure);
    }
  });

  it("falls back to no persistent rows for a connection outage and reports once", async () => {
    const unavailable = Object.assign(new Error("connection unavailable"), { code: "08006" });
    const createClient = () => ({
      connect: vi.fn(async () => { throw unavailable; }),
      query: vi.fn(),
    }) as unknown as Client;
    const reportDegraded = vi.fn();
    const store = createHyperdriveUiTranslationStore(
      "postgres://runtime@hyperdrive/vico",
      createClient,
      reportDegraded,
    );

    await expect(store.readApproved("ru", ["common"])).resolves.toEqual([]);
    await expect(store.readApproved("he", ["common"])).resolves.toEqual([]);
    expect(reportDegraded).toHaveBeenCalledOnce();
    expect(reportDegraded).toHaveBeenCalledWith("unavailable");
  });

  it("opens a request-local circuit after a query timeout and discards the client", async () => {
    const timeout = new Error("Query read timeout");
    const query = vi.fn(async () => { throw timeout; });
    const end = vi.fn(async () => undefined);
    const reportDegraded = vi.fn();
    const store = createHyperdriveUiTranslationStore(
      "postgres://runtime@hyperdrive/vico",
      () => ({ connect: vi.fn(async () => undefined), query, end }) as unknown as Client,
      reportDegraded,
    );

    await expect(store.readApproved("ru", ["common"])).resolves.toEqual([]);
    await expect(store.readApproved("he", ["common"])).resolves.toEqual([]);

    expect(query).toHaveBeenCalledOnce();
    expect(end).toHaveBeenCalledOnce();
    expect(reportDegraded).toHaveBeenCalledOnce();
    expect(reportDegraded).toHaveBeenCalledWith("timeout");
  });

  it("treats node-postgres code-less connection termination as unavailable", async () => {
    const unavailable = new Error("Connection terminated unexpectedly");
    const reportDegraded = vi.fn();
    const store = createHyperdriveUiTranslationStore(
      "postgres://runtime@hyperdrive/vico",
      () => ({
        connect: vi.fn(async () => { throw unavailable; }),
        query: vi.fn(),
      }) as unknown as Client,
      reportDegraded,
    );

    await expect(store.readApproved("ru", ["common"])).resolves.toEqual([]);
    expect(reportDegraded).toHaveBeenCalledWith("unavailable");
  });

  it("falls back for a missing translation table without masking other SQL failures", async () => {
    const missingTable = Object.assign(new Error("missing table"), { code: "42P01" });
    const query = vi.fn(async () => { throw missingTable; });
    const createClient = () => ({ connect: vi.fn(async () => undefined), query }) as unknown as Client;
    const reportDegraded = vi.fn();
    const store = createHyperdriveUiTranslationStore(
      "postgres://runtime@hyperdrive/vico",
      createClient,
      reportDegraded,
    );

    await expect(store.readApproved("ru", ["common"])).resolves.toEqual([]);
    await expect(store.readApproved("he", ["common"])).resolves.toEqual([]);
    expect(reportDegraded).toHaveBeenCalledWith("schema-mismatch");
    expect(query).toHaveBeenCalledOnce();

    const authFailure = Object.assign(new Error("permission denied"), { code: "42501" });
    const authStore = createHyperdriveUiTranslationStore(
      "postgres://runtime@hyperdrive/vico",
      () => ({
        connect: vi.fn(async () => undefined),
        query: vi.fn(async () => { throw authFailure; }),
      }) as unknown as Client,
      vi.fn(),
    );

    try {
      await authStore.readApproved("ru", ["common"]);
      throw new Error("Expected the permission failure to remain visible");
    } catch (error) {
      expect((error as { cause?: unknown }).cause).toBe(authFailure);
    }
  });

  it.each([
    new TypeError("client programming error"),
    new Error("driver configuration failure"),
  ])("does not mask an unknown connect failure", async (failure) => {
    const reportDegraded = vi.fn();
    const store = createHyperdriveUiTranslationStore(
      "postgres://runtime@hyperdrive/vico",
      () => ({
        connect: vi.fn(async () => { throw failure; }),
        query: vi.fn(),
      }) as unknown as Client,
      reportDegraded,
    );

    await expect(store.readApproved("ru", ["common"])).rejects.toBe(failure);
    expect(reportDegraded).not.toHaveBeenCalled();
  });
});
