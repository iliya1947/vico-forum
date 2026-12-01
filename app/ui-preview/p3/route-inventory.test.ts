import { beforeAll, describe, expect, it } from "vitest";
import { resolve } from "node:path";
import { createStaticHandler, matchRoutes } from "react-router";
import routeConfig from "../../routes";
import { createPreviewRouteManifest, type PreviewRouteDescriptor } from "../build/route-manifest";
import { createPreviewDataRoutes } from "../p0/route-adapter";
import { resourceResponse } from "../p0/resource-transport";
import { createP2RawBaseline } from "../p2/raw-baseline";
import { createP2AuthSessionFlow } from "../p2/session-context";
import { P3_ROUTE_PROBES } from "./route-inventory";

const manifest = createPreviewRouteManifest(routeConfig, resolve(process.cwd(), "app"));
function flatten(route: PreviewRouteDescriptor): PreviewRouteDescriptor[] {
  return [route, ...(route.children ?? []).flatMap(flatten)];
}
const descriptors = flatten(manifest);
const imports = import.meta.glob<Record<string, unknown>>(["../../root.tsx", "../../routes/*.ts", "../../routes/*.tsx"]);
const modules = new Map<string, Record<string, unknown>>();
let handler: ReturnType<typeof createStaticHandler>;
let routes: ReturnType<typeof createPreviewDataRoutes>;
const origin = "https://vico.test";

beforeAll(async () => {
  for (const descriptor of descriptors) {
    const load = imports["../../" + descriptor.file];
    if (!load) throw new Error("P3 missing actual route import: " + descriptor.id);
    modules.set(descriptor.id, await load());
  }
  routes = createPreviewDataRoutes(manifest, modules);
  handler = createStaticHandler(routes);
}, 60_000);

describe("P3 source-driven route-entry inventory", () => {
  it("has exactly one representative probe for every generated route ID", () => {
    expect(P3_ROUTE_PROBES.map(row => row.id).sort()).toEqual(descriptors.map(row => row.id).sort());
    expect(new Set(P3_ROUTE_PROBES.map(row => row.id)).size).toBe(P3_ROUTE_PROBES.length);
    for (const probe of P3_ROUTE_PROBES) {
      const matches = matchRoutes(routes, new URL(probe.path, origin).pathname);
      expect(matches?.some(match => match.route.id === probe.id), probe.id).toBe(true);
      const target = probe.target ?? probe.id;
      expect(matches?.some(match => match.route.id === target), target).toBe(true);
      expect(modules.get(target)?.loader, target).toBeTypeOf("function");
    }
  });

  it.each(P3_ROUTE_PROBES)("$id — $actor $path → $expectedStatus", async probe => {
    const flow = createP2AuthSessionFlow(createP2RawBaseline(new Date()), probe.actor);
    const request = new Request(new URL(probe.path, origin), {
      headers: { "Accept-Language": "en", ...probe.headers },
    });
    const result = await flow.runRequest(request, async ({ context }) => {
      try {
        const value: unknown = await handler.queryRoute(request, {
          routeId: probe.target ?? probe.id,
          requestContext: context,
          async generateMiddlewareResponse(queryRoute) {
            try { return resourceResponse(await queryRoute(request)); }
            catch (error) {
              if (error instanceof Response) return error;
              throw error;
            }
          },
        });
        return resourceResponse(value);
      } catch (error) {
        if (error instanceof Response) return error;
        throw error;
      }
    });
    expect(result.status, probe.id).toBe(probe.expectedStatus);
    if (probe.location) expect(result.headers.get("Location")).toBe(probe.location);
    if (probe.mime) expect(result.headers.get("Content-Type")).toBe(probe.mime);
    if (probe.mime) expect((await result.arrayBuffer()).byteLength).toBeGreaterThan(0);
  });
});
