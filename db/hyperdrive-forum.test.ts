import type { Client } from "pg";
import { describe, expect, it, vi } from "vitest";
import {
  createHyperdriveForumReader,
  createHyperdriveForumWriter,
  ForumStorageUnavailableError,
} from "./hyperdrive-forum";

function client(options: {
  connectError?: unknown;
  queryError?: unknown;
  cleanupError?: unknown;
  cleanupThrows?: boolean;
}) {
  return {
    connect: vi.fn(async () => {
      if (options.connectError) throw options.connectError;
    }),
    query: vi.fn(async () => {
      if (options.queryError) throw options.queryError;
      return { rows: [], rowCount: 0 };
    }),
    end: vi.fn(() => {
      if (options.cleanupThrows) throw options.cleanupError;
      if (options.cleanupError) return Promise.reject(options.cleanupError);
      return Promise.resolve();
    }),
  } as unknown as Client;
}

describe("Hyperdrive forum reader availability boundary", () => {

  it("sets a transaction-local DB deadline on exact rankings and does not convert timeouts into empty results", async () => {
    const first = client({});
    const next = client({});
    const timeout = Object.assign(new Error("canceling statement due to statement timeout"), { code: "57014" });
    vi.mocked(first.query).mockImplementation((async (statement: unknown) => {
      if (typeof statement === "object") throw timeout;
      return { rows: [], rowCount: 0 };
    }) as typeof first.query);
    const create = vi.fn<() => Client>().mockReturnValueOnce(first).mockReturnValueOnce(next);
    const reader = createHyperdriveForumReader("postgresql://example.invalid/db", create);

    await expect(reader.readPopular(new Date("2026-01-01"))).rejects.toBeInstanceOf(ForumStorageUnavailableError);
    expect(first.query).toHaveBeenNthCalledWith(1, "begin read only");
    expect(first.query).toHaveBeenNthCalledWith(2, "select set_config('statement_timeout', $1, true)", ["5s"]);
    expect(first.query).toHaveBeenLastCalledWith("rollback");
    expect(first.end).toHaveBeenCalledOnce();

    await expect(reader.search("forum")).resolves.toEqual([]);
    expect(next.query).toHaveBeenNthCalledWith(1, "begin read only");
    expect(next.query).toHaveBeenLastCalledWith("commit");
    expect(next.end).toHaveBeenCalledOnce();
  });

  it.each([
    ["synchronous cleanup throw", true],
    ["asynchronous cleanup rejection", false],
  ])("preserves classified operation failure across %s", async (_label, cleanupThrows) => {
    const operationFailure = Object.assign(new Error("connection unavailable"), { code: "08006" });
    const cleanupFailure = new Error("cleanup failed");
    const reader = createHyperdriveForumReader(
      "postgresql://example.invalid/db",
      () => client({
        connectError: operationFailure,
        cleanupError: cleanupFailure,
        cleanupThrows,
      }),
    );

    await expect(reader.readTopicPage("topic-1")).rejects.toMatchObject({
      name: "ForumStorageUnavailableError",
      cause: operationFailure,
    });
  });

  it.each([
    ["synchronous cleanup throw", true],
    ["asynchronous cleanup rejection", false],
  ])("preserves unexpected operation failure across %s", async (_label, cleanupThrows) => {
    const operationFailure = new TypeError("unexpected reader bug");
    const cleanupFailure = new Error("cleanup failed");
    const reader = createHyperdriveForumReader(
      "postgresql://example.invalid/db",
      () => client({
        connectError: operationFailure,
        cleanupError: cleanupFailure,
        cleanupThrows,
      }),
    );

    await expect(reader.readTopicPage("topic-1")).rejects.toBe(operationFailure);
  });

  it.each([
    ["synchronous cleanup throw", true],
    ["asynchronous cleanup rejection", false],
  ])("preserves successful read across %s", async (_label, cleanupThrows) => {
    const cleanupFailure = new Error("cleanup failed");
    const reader = createHyperdriveForumReader(
      "postgresql://example.invalid/db",
      () => client({
        cleanupError: cleanupFailure,
        cleanupThrows,
      }),
    );

    await expect(reader.listCategories()).resolves.toEqual([]);
  });

  it.each([
    Object.assign(new Error("connection unavailable"), { code: "08006" }),
    new Error("timeout expired"),
  ])("classifies established connection availability failures", async (failure) => {
    const reader = createHyperdriveForumReader(
      "postgresql://example.invalid/db",
      () => client({ connectError: failure }),
    );

    await expect(reader.readTopicPage("topic-1")).rejects.toMatchObject({
      name: "ForumStorageUnavailableError",
      cause: failure,
    });
  });

  it("classifies established query timeout failures through the Drizzle cause chain", async () => {
    const failure = new Error("Query read timeout");
    const reader = createHyperdriveForumReader(
      "postgresql://example.invalid/db",
      () => client({ queryError: failure }),
    );

    try {
      await reader.readTopicPage("topic-1");
      throw new Error("expected reader failure");
    } catch (error) {
      expect(error).toBeInstanceOf(ForumStorageUnavailableError);
      const drizzleError = (error as Error & { cause?: unknown }).cause as Error & { cause?: unknown };
      expect(drizzleError).toBeInstanceOf(Error);
      expect(drizzleError.cause).toBe(failure);
    }
  });

  it.each([
    Object.assign(new Error("relation does not exist"), { code: "42P01" }),
    new TypeError("unexpected repository bug"),
  ])("does not reclassify unexpected query failures", async (failure) => {
    const reader = createHyperdriveForumReader(
      "postgresql://example.invalid/db",
      () => client({ queryError: failure }),
    );

    try {
      await reader.readTopicPage("topic-1");
      throw new Error("expected reader failure");
    } catch (error) {
      expect(error).not.toBeInstanceOf(ForumStorageUnavailableError);
      expect((error as Error & { cause?: unknown }).cause).toBe(failure);
    }
  });

  it("uses the typed forum storage error for classified failures", async () => {
    const failure = Object.assign(new Error("connection refused"), { code: "ECONNREFUSED" });
    const reader = createHyperdriveForumReader(
      "postgresql://example.invalid/db",
      () => client({ connectError: failure }),
    );

    try {
      await reader.readTopicPage("topic-1");
      throw new Error("expected reader failure");
    } catch (error) {
      expect(error).toBeInstanceOf(ForumStorageUnavailableError);
      expect((error as Error & { cause?: unknown }).cause).toBe(failure);
    }
  });
});

 describe("Hyperdrive writer result and cleanup", () => {
  it.each([true, false])("preserves a domain failure when cleanup throws=%s", async (cleanupThrows) => {
    const { ForumEntityNotFoundError } = await import("./forum-repository");
    const dbClient = client({ cleanupThrows, cleanupError: new Error("cleanup") });
    const writer = createHyperdriveForumWriter("postgresql://example.invalid/db", () => dbClient);
    await expect(writer.markTopicSolved({ topicId: "missing", actorId: "user", scope: "any" }))
      .rejects.toBeInstanceOf(ForumEntityNotFoundError);
    expect(dbClient.end).toHaveBeenCalledOnce();
  });
  it("classifies an ordinary writer outage before the mutation boundary", async () => {
    const writer = createHyperdriveForumWriter("postgresql://example.invalid/db", () => client({
      connectError: Object.assign(new Error("refused"), { code: "ECONNREFUSED" }),
    }));
    await expect(writer.createReply({ topicId: "topic", authorId: "user", body: "body" }))
      .rejects.toBeInstanceOf(ForumStorageUnavailableError);
  });
});
