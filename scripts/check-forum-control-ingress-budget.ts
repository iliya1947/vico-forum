import assert from "node:assert/strict";
import type { Client } from "pg";
import {
  createForumControlIngressBudget, guardForumControlIngress,
} from "../db/forum-control-ingress-budget";

type Connection = Pick<Client, "query">;
type Mode = "normal" | "uncertain" | "malformed";
type Route = "request" | "status" | "webhook";

async function main(): Promise<void> {
  const calls: Route[] = [], events: string[] = [], counts = new Map<string, number>();
  let day = "2030-01-01", opens = 0, mode: Mode = "normal";
  let tail: Promise<void> = Promise.resolve();

  async function withDedicatedConnection<T>(work: (client: Connection) => Promise<T>): Promise<T> {
    opens++;
    const connectionMode = mode;
    let held: readonly [string, number] | undefined, unlock: (() => void) | undefined;
    const query = (async (sql: string, args?: [number]) => {
      events.push(sql.startsWith("\n  insert") ? "debit" : sql);
      if (sql === "BEGIN") return { command: "BEGIN" };
      if (sql.startsWith("SET LOCAL")) return { command: "SET" };
      if (sql === "COMMIT") {
        if (held) counts.set(...held);
        if (connectionMode === "uncertain") throw new Error("synthetic lost commit acknowledgement");
        return { command: "COMMIT" };
      }
      if (sql === "ROLLBACK") return { command: "ROLLBACK" };
      assert.match(sql, /statement_timestamp\(\) at time zone 'UTC'\)::date/);
      assert.match(sql, /on conflict \(window_day\) do update set used = budget\.used \+ 1/);
      assert.match(sql, /least\(\$1::integer, 10000\)/);
      assert.equal(args?.length, 1);
      const previous = tail;
      tail = new Promise<void>(resolve => { unlock = resolve; });
      await previous;
      if (connectionMode === "malformed") return { command: "UPDATE", rowCount: 1, rows: [{ used: 1 }] };
      const used = (counts.get(day) ?? 0) + 1;
      if (used > args![0]) return { command: "INSERT", rowCount: 0, rows: [] };
      held = [day, used];
      return { command: "INSERT", rowCount: 1, rows: [{ used }] };
    }) as Connection["query"];
    try { return await work({ query }); }
    finally { unlock?.(); events.push("dispose"); }
  }

  const handler = async (route: Route): Promise<Response> => {
    calls.push(route);
    // A reservation connection has already been completed and disposed.
    assert.ok(events.filter(event => event === "dispose").length >= calls.length);
    return new Response(null, { status: 204 });
  };
  const defaultGate = guardForumControlIngress(createForumControlIngressBudget({ withDedicatedConnection }), handler);
  for (const route of ["request", "status", "webhook"] as const) assert.equal((await defaultGate(route)).status, 429);
  assert.equal(opens, 0);
  assert.equal(calls.length, 0);
  for (const dailyLimit of [-1, 1.5, 10001, Number.POSITIVE_INFINITY, Number.NaN]) {
    assert.throws(() => createForumControlIngressBudget({ dailyLimit, withDedicatedConnection }), TypeError);
  }
  const activeGate = guardForumControlIngress(createForumControlIngressBudget({ dailyLimit: 2, withDedicatedConnection }), handler);
  const responses = await Promise.all((["request", "status", "webhook"] as const).map(activeGate));
  assert.equal(responses.filter(value => value.status === 204).length, 2);
  assert.equal(responses.find(value => value.status === 429)?.headers.get("cache-control"), "private, no-store");
  assert.equal(counts.get(day), 2);
  assert.equal(calls.length, 2);
  day = "2030-01-02";
  assert.equal((await activeGate("webhook")).status, 204);
  assert.equal(counts.get(day), 1);

  mode = "uncertain";
  let since = events.length;
  assert.equal((await activeGate("status")).status, 503);
  assert.equal(events.slice(since).filter(value => value === "debit").length, 1);
  assert.equal(events.slice(since).includes("ROLLBACK"), false);
  assert.equal(counts.get(day), 2);
  assert.equal(calls.length, 3);
  mode = "normal";
  assert.equal((await activeGate("request")).status, 429);
  mode = "malformed";
  since = events.length;
  assert.equal((await activeGate("request")).status, 503);
  assert.ok(events.slice(since).includes("ROLLBACK"));
  assert.equal(events.slice(since).includes("COMMIT"), false);
  assert.equal(calls.length, 3);
  console.log("Ingress budget verified with synthetic PostgreSQL and native transaction ownership.");
}

void main().catch(error => { console.error(error); process.exitCode = 1; });
