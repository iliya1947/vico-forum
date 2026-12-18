import assert from "node:assert/strict";
import { EventEmitter } from "node:events";
import { test } from "node:test";
import type { Client } from "pg";
import { createLocalizationReadTransport } from "../db/localization-read-transport";

class ControlledClient extends EventEmitter {
  connections = 0;
  closed = 0;

  async connect() {
    this.connections++;
  }
}

function controlled() {
  const clients: ControlledClient[] = [];
  const controller = new AbortController();
  const lane = createLocalizationReadTransport("fixture", controller.signal, () => {
    const client = new ControlledClient();
    clients.push(client);
    return client as unknown as Client;
  }, async (client) => { (client as unknown as ControlledClient).closed++; });
  return { lane, clients, controller };
}

test("request-local healthy lane connects once and closes once", async () => {
  const { lane, clients } = controlled();
  const first = await lane.run(async client => client);
  assert.equal(first, await lane.run(async client => client));
  assert.equal(clients.length, 1);
  assert.equal(clients[0]?.connections, 1);
  await Promise.all([lane.close(), lane.close()]);
  assert.equal(clients[0]?.closed, 1);
  await assert.rejects(lane.run(async () => 1), /closed or busy/);
});

for (const [phase, failure] of [
  ["connect", new Error("connect failed")],
  ["query", new Error("Connection terminated unexpectedly")],
  ["schema", Object.assign(new Error("schema mismatch"), { code: "42P01" })],
  ["timeout", new Error("Query read timeout")],
  ["invalid-bundle", new Error("invalid bundle")],
] as const) {
  test(`throws the same ${phase} failure, discards, and never retries the operation`, async () => {
    const { lane, clients } = controlled();
    let reads = 0;
    const operation = lane.run(async () => {
      reads++;
      throw failure;
    }, phase === "connect" ? async () => { throw failure; } : undefined);
    await assert.rejects(operation, error => error === failure);
    assert.equal(reads, phase === "connect" ? 0 : 1);
    assert.deepEqual(clients.map(client => client.closed), [1]);
    const next = await lane.run(async client => client);
    assert.equal(next as unknown, clients[1]);
    await lane.close();
    assert.deepEqual(clients.map(client => client.closed), [1, 1]);
  });
}

test("abort during connection closes after transport allocation and never reads", async () => {
  const { lane, controller, clients } = controlled();
  const connection = Promise.withResolvers<void>();
  let reads = 0;
  const pending = lane.run(async () => { reads++; }, () => connection.promise);
  const rejection = assert.rejects(pending, { name: "AbortError" });
  controller.abort();
  await rejection;
  assert.equal(clients[0]?.closed, 0);
  connection.resolve();
  await lane.close();
  assert.equal(reads, 0);
  assert.deepEqual(clients.map(client => client.closed), [1]);
});

test("abort during query prevents further reads and closes only once", async () => {
  const { lane, controller, clients } = controlled();
  const started = Promise.withResolvers<void>();
  const query = Promise.withResolvers<void>();
  const pending = lane.run(async () => { started.resolve(); return query.promise; });
  await started.promise;
  controller.abort();
  await assert.rejects(pending, { name: "AbortError" });
  await assert.rejects(lane.run(async () => assert.fail("read after abort")), { name: "AbortError" });
  query.reject(new Error("query noticed socket closure"));
  await lane.close();
  assert.deepEqual(clients.map(client => client.closed), [1]);
});

test("idle socket failure retires the lane client and simultaneous requests stay separate", async () => {
  const a = controlled();
  const b = controlled();
  const gate = Promise.withResolvers<void>();
  const result = a.lane.run(async client => { await gate.promise; return client; });
  await assert.rejects(a.lane.run(async () => assert.fail("overlap")), /closed or busy/);
  const second = await b.lane.run(async client => client);
  gate.resolve();
  assert.notEqual(await result, second);
  a.clients[0]!.emit("error", new Error("idle transport"));
  assert.equal(await a.lane.run(async client => client) as unknown, a.clients[1]);
  await Promise.all([a.lane.close(), b.lane.close()]);
  assert.deepEqual(a.clients.map(client => client.closed), [1, 1]);
  assert.deepEqual(b.clients.map(client => client.closed), [1]);
});
