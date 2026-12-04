import { describe, expect, it } from "vitest";
import { loader as systemLoader } from "../../routes/super-admin-system";
import { ownerSystemMonitoringContext, ownerSa02MonitoringContext } from "../../super-admin/request-context";
import { createP2RawBaseline, type PreviewActor } from "./raw-baseline";
import { createP2AuthSessionFlow } from "./session-context";

const seed = () => createP2RawBaseline(new Date("2026-11-24T10:00:00Z"));
const request = () => new Request("https://vico.test/en/super-admin/monitoring/system");
async function setup(actor: PreviewActor) {
  const flow = createP2AuthSessionFlow(seed(), actor);
  const { context } = await flow.createRequestContext(request());
  return { flow, context, args: { context, params: { locale: "en" } } };
}
describe("P2 B14 Owner System and SA02 sources", () => {
  it("uses the real exact-Owner route guard and private response", async () => {
    for (const actor of ["guest", "inactive", "member", "admin"] as const) {
      const f = await setup(actor);
      await expect(systemLoader(f.args)).rejects.toMatchObject({ status: actor === "guest" || actor === "inactive" ? 401 : 403 });
    }
    const f = await setup("owner");
    const result = await systemLoader(f.args);
    expect(new Headers(result.init?.headers).get("Cache-Control")).toBe("private, no-store");
    expect(result.data.system.monitors).toHaveLength(3);
    expect(result.data.system.monitors.find(row => row.key === "system.dependencies")).toMatchObject({
      quality: "unavailable", values: { state: "unavailable", version: null },
    });
    expect(result.data.system.recording).toBe("unavailable");
  });
  it("retains only bounded local failure facts, with shared source identity and reset", async () => {
    const f = await setup("owner");
    const system = f.context.get(ownerSystemMonitoringContext);
    const sa02 = f.context.get(ownerSa02MonitoringContext);
    await system.recordRequestFailure(400, 20);
    await system.recordRequestFailure(503, 90000);
    await system.recordRequestFailure(500, 1);
    const first = await sa02.readSa02History({ area: "system", monitorKey: "system.requests", limit: 1 });
    expect(first.entries).toHaveLength(1);
    expect(first.next).not.toBeNull();
    const second = await sa02.readSa02History({ area: "system", monitorKey: "system.requests", limit: 1, before: first.next! });
    expect(second.entries).toHaveLength(1);
    expect(second.entries[0]?.id).not.toBe(first.entries[0]?.id);
    await expect(sa02.readSa02History({ area: "accounts", before: first.next! })).rejects.toThrow();
    const legacy = await system.readTimeline({ monitorKey: "system.requests" });
    expect(legacy.entries.map(row => row.id)).toEqual([first.entries[0]!.id, second.entries[0]!.id]);
    expect(second.entries[0]?.values.latencyMs).toBe(60000);
    const fresh = await f.flow.createRequestContext(request());
    expect((await fresh.context.get(ownerSystemMonitoringContext).readSystem()).monitors.find(row => row.key === "system.requests")?.values.count).toBe(2);
    expect((await (await setup("owner")).context.get(ownerSystemMonitoringContext).readTimeline({ monitorKey: "system.requests" })).entries).toEqual([]);
  });
  it("reads the synthetic registration and AccountState counts without inventing external observations", async () => {
    const f = await setup("owner");
    const state = await f.context.get(ownerSa02MonitoringContext).readSa02Current();
    expect(state.monitors).toHaveLength(7);
    expect(state.monitors.find(row => row.key === "accounts.users")?.values).toMatchObject({ total: "27", activeUsers: "26", deactivatedUsers: "1" });
    expect(state.monitors.find(row => row.key === "security.auth")?.coverageFrom).toBeNull();
    expect(state.recording).toBe("unavailable");
  });
});
