// @vitest-environment node
import { describe, expect, it } from "vitest";
import { assertPreviewRouteExports } from "./route-exports";

describe("preview Framework export boundary", () => {
  it("rejects new runtime behavior instead of silently dropping it", () => {
    for (const name of ["clientLoader", "clientMiddleware", "HydrateFallback", "futureRuntimeExport"]) {
      expect(() => assertPreviewRouteExports("root", "root.tsx", "export function " + name + "() {}"))
        .toThrow("cannot adapt route export " + name + ": root");
    }
  });

  it("permits existing route helpers only on their own module", () => {
    expect(() => assertPreviewRouteExports("routes/attachment-download", "route.ts", "export function deliverAttachment() {}"))
      .not.toThrow();
    expect(() => assertPreviewRouteExports("routes/new-route", "route.ts", "export function deliverAttachment() {}"))
      .toThrow("cannot adapt route export");
    expect(() => assertPreviewRouteExports("root", "root.tsx", "export function Layout() {}" )).not.toThrow();
    expect(() => assertPreviewRouteExports("routes/new-route", "route.tsx", "export function Layout() {}" )).toThrow();
  });

  it("checks aliases, skips type-only exports, and fails closed on wildcard exports", () => {
    expect(() => assertPreviewRouteExports("root", "root.tsx", 'export { action as clientLoader } from "./other";'))
      .toThrow("cannot adapt route export clientLoader");
    expect(() => assertPreviewRouteExports("root", "root.tsx", 'export type { Unknown } from "./other"; export interface Props {}'))
      .not.toThrow();
    expect(() => assertPreviewRouteExports("root", "root.tsx", 'export * from "./other";')).toThrow("wildcard");
  });
});
