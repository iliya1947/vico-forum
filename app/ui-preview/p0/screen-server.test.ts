// @vitest-environment node
import { describe, expect, it, vi } from "vitest";
import { createMemoryRouter, data, isRouteErrorResponse, redirect, type ClientLoaderFunctionArgs, type ClientActionFunctionArgs } from "react-router";
import type { PreviewRouteDescriptor } from "../build/route-manifest";
import { createPreviewScreenAdapter } from "./route-adapter";

const manifest: PreviewRouteDescriptor = { id: "root", file: "root.tsx", children: [
  { id: "start", file: "start.tsx", path: "start" },
  { id: "demo", file: "demo.tsx", path: "demo" },
] };

describe.each([false, true])("screen server middleware (client delegation: %s)", delegated => {
  it.each([204, 205])("preserves an early bodyless action's %s revalidation status", async status => {
    const action = vi.fn(() => "unreached");
    const shouldRevalidate = vi.fn(() => false);
    const modules = new Map<string, Record<string, unknown>>([
      ["root", { default: () => null }], ["start", { default: () => null }],
      ["demo", { default: () => null, loader: () => "loaded", action, shouldRevalidate,
        middleware: [({ request }: { request: Request }, next: () => Promise<Response>) =>
          request.method === "POST" ? new Response(null, { status }) : next()],
        ...(delegated ? { clientAction: (args: ClientActionFunctionArgs) => args.serverAction() } : {}),
      }],
    ]);
    const { routes, dataStrategy } = createPreviewScreenAdapter(manifest, modules, true, () => "https://preview.test");
    const router = createMemoryRouter(routes, { dataStrategy, initialEntries: ["/start"] });
    try {
      await router.navigate("/demo");
      await router.navigate("/demo", { formMethod: "post", formData: new FormData() });
      expect(router.state.errors).toBeNull();
      expect(shouldRevalidate).toHaveBeenCalledWith(expect.objectContaining({ actionStatus: status }));
      expect(action).not.toHaveBeenCalled();
    } finally { router.dispose(); }
  });

  it("rejects an independent successful middleware body without a route payload", async () => {
    const handler = vi.fn(() => "unreached");
    const modules = new Map<string, Record<string, unknown>>([
      ["root", { default: () => null }], ["start", { default: () => null }],
      ["demo", { default: () => null, ErrorBoundary: () => null, loader: handler,
        middleware: [() => new Response("Not a route payload", { status: 200 })],
        ...(delegated ? { clientLoader: (args: ClientLoaderFunctionArgs) => args.serverLoader() } : {}),
      }],
    ]);
    const { routes, dataStrategy } = createPreviewScreenAdapter(manifest, modules, true, () => "https://preview.test");
    const router = createMemoryRouter(routes, { dataStrategy, initialEntries: ["/start"] });
    try {
      await router.navigate("/demo");
      expect(router.state.errors?.demo).toBeInstanceOf(Error);
      expect((router.state.errors?.demo as Error).message).toMatch(/Unable to decode/);
      expect(router.state.loaderData.demo).toBeUndefined();
      expect(handler).not.toHaveBeenCalled();
    } finally { router.dispose(); }
  });

  it.each(["GET", "POST"])("delivers an early 503 to the %s route error boundary", async method => {
    const handler = vi.fn(() => ({ stale: true }));
    const modules = new Map<string, Record<string, unknown>>([
      ["root", { default: () => null }],
      ["start", { default: () => null }],
      ["demo", {
        default: () => null, ErrorBoundary: () => null, loader: handler, action: handler,
        middleware: [() => new Response("Scheduled maintenance", { status: 503, statusText: "Service Unavailable" })],
        ...(delegated ? {
          clientLoader: (args: ClientLoaderFunctionArgs) => args.serverLoader(),
          clientAction: (args: ClientActionFunctionArgs) => args.serverAction(),
        } : {}),
      }],
    ]);
    const { routes, dataStrategy } = createPreviewScreenAdapter(manifest, modules, true, () => "https://preview.test");
    const router = createMemoryRouter(routes, { dataStrategy, initialEntries: ["/start"] });
    try {
      await router.navigate("/demo", method === "POST" ? { formMethod: "post", formData: new FormData() } : {});
      const error = router.state.errors?.demo;
      expect(isRouteErrorResponse(error)).toBe(true);
      expect(error).toMatchObject({ status: 503, statusText: "Service Unavailable", data: "Scheduled maintenance", internal: false });
      expect(router.state.loaderData.demo).toBeUndefined();
      expect(router.state.actionData).toBeNull();
      expect(handler).not.toHaveBeenCalled();
    } finally { router.dispose(); }
  });

  it.each(["GET", "POST"])("preserves redirects and ordinary typed %s handler data", async method => {
    let shortCircuit = true;
    const handler = vi.fn(() => data({ accepted: true }, { status: 422 }));
    const modules = new Map<string, Record<string, unknown>>([
      ["root", { default: () => null }], ["start", { default: () => null }],
      ["demo", {
        default: () => null, loader: handler, action: handler,
        middleware: [(_args: unknown, next: () => Promise<Response>) => shortCircuit ? redirect("/start") : next()],
        ...(delegated ? {
          clientLoader: (args: ClientLoaderFunctionArgs) => args.serverLoader(),
          clientAction: (args: ClientActionFunctionArgs) => args.serverAction(),
        } : {}),
      }],
    ]);
    const { routes, dataStrategy } = createPreviewScreenAdapter(manifest, modules, true, () => "https://preview.test");
    const router = createMemoryRouter(routes, { dataStrategy, initialEntries: ["/start"] });
    const submit = method === "POST" ? { formMethod: "post" as const, formData: new FormData() } : undefined;
    try {
      await router.navigate("/demo", submit);
      expect(router.state.location.pathname).toBe("/start");
      expect(router.state.errors).toBeNull();
      expect(handler).not.toHaveBeenCalled();
      shortCircuit = false;
      await router.navigate("/demo", submit);
      expect(router.state.errors).toBeNull();
      expect(method === "POST" ? router.state.actionData?.demo : router.state.loaderData.demo).toEqual({ accepted: true });
      expect(handler).toHaveBeenCalledTimes(method === "POST" ? 2 : 1); // POST revalidates the loader.
    } finally { router.dispose(); }
  });
});
