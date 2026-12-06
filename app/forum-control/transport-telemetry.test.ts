import { describe, expect, it } from "vitest";
import { createTransportDiagnostics, transportHttpFailure, transportResultFailure,
  type TransportDiagnostic } from "./transport-telemetry.server";

const storedRef = "12345678-1234-4234-9234-123456789abc";

describe("Forum Control transport diagnostics", () => {
  it("correlates durable observations without emitting the stored reference", async () => {
    let now = 20;
    const events: TransportDiagnostic[] = [];
    const report = createTransportDiagnostics(event => { events.push(event); }, () => now);
    await report("request", "delivery-unconfirmed", 1, storedRef);
    now = 300_100;
    await report("status", "receipt-unavailable", 1, storedRef);
    const [request, status] = events;
    expect(Object.keys(request).sort()).toEqual(["code", "correlation", "durationMs", "phase"]);
    expect(request).toMatchObject({ phase: "request", code: "delivery-unconfirmed", durationMs: 19 });
    expect(request.correlation).toMatch(/^[0-9a-f]{32}$/);
    expect(status.correlation).toBe(request.correlation);
    expect(status.durationMs).toBe(300_000);
    expect(JSON.stringify(events)).not.toContain(storedRef);
  });

  it("bounds unlinked logging independently per phase and code", async () => {
    let now = 100;
    const events: TransportDiagnostic[] = [];
    const report = createTransportDiagnostics(event => { events.push(event); }, () => now);
    await report("webhook", "denied", 101);
    await report("webhook", "denied", 100);
    await report("webhook", "budget-refused", 100);
    await report("actions", "denied", 100);
    expect(events.map(event => [event.phase, event.code])).toEqual([
      ["webhook", "denied"], ["webhook", "budget-refused"], ["actions", "denied"],
    ]);
    expect(events[0].durationMs).toBe(0);
    expect(events[0].correlation).not.toBe(events[1].correlation);
    now += 60_000;
    await report("webhook", "denied", now);
    expect(events).toHaveLength(4);
  });

  it("contains sink failures and recognizes only fixed transport categories", async () => {
    const syncFailure = createTransportDiagnostics(() => { throw new Error("private marker"); });
    const asyncFailure = createTransportDiagnostics(async () => { throw new Error("private marker"); });
    await expect(syncFailure("status", "receipt-unavailable", 0, storedRef)).resolves.toBeUndefined();
    await expect(asyncFailure("status", "receipt-unavailable", 0, storedRef)).resolves.toBeUndefined();
    expect(transportHttpFailure(429)).toBe("budget-refused");
    expect(transportHttpFailure(503)).toBe("dependency-unavailable");
    expect(transportHttpFailure(200)).toBeUndefined();
    expect(transportResultFailure("registered")).toBeUndefined();
    expect(transportResultFailure("private marker")).toBeUndefined();
    expect(transportResultFailure("receipt-unverified")).toBe("receipt-unavailable");
  });
});
