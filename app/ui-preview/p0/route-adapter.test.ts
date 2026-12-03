// @vitest-environment node
import { describe, expect, it } from "vitest";
import { resolve } from "node:path";
import { createMemoryRouter, createStaticHandler, RouterContextProvider, type RouteObject, type LoaderFunctionArgs, type ClientLoaderFunctionArgs } from "react-router";
import routes from "../../routes";
import { createPreviewRouteManifest } from "../build/route-manifest";
import { createPreviewDataRoutes } from "./route-adapter";

const manifest = createPreviewRouteManifest(routes, resolve(process.cwd(), "app"));
const dummy = () => null;
const fakeLoader = async () => ({ ok: true });
const nextMiddleware = async (_args: unknown, next: () => Promise<unknown>) => next();

function fixtures() {
  return new Map<string, Record<string, unknown>>([
    ["root", { default: dummy }],
    ["routes/locale-boundary", { default: dummy, loader: fakeLoader, middleware: [nextMiddleware] }],
    ["routes/topic", { default: dummy, loader: fakeLoader, action: fakeLoader }],
    ["routes/presence", { action: fakeLoader, loader: fakeLoader }],
  ]);
}

describe("P0 generated Data Router adaptation", () => {
  it("retains Framework route IDs, paths, real handlers and ancestor middleware", () => {
    const root = createPreviewDataRoutes(manifest, fixtures(), false)[0]!;
    expect(root.id).toBe("root");
    const locale = (root as RouteObject & { children: RouteObject[] }).children[0]!;
    expect(locale.id).toBe("routes/locale-boundary");
    expect(locale.path).toBe(":locale");
    expect(locale.loader).toBe(fakeLoader);
    expect(locale.middleware).toEqual([nextMiddleware]);
    const topic = (locale as RouteObject & { children: RouteObject[] }).children[0]!;
    expect(topic.id).toBe("routes/topic");
    expect(topic.path).toBe("topics/:topicId");
    expect(topic.loader).toBe(fakeLoader);
    expect(topic.action).toBe(fakeLoader);
    const presence = (locale as RouteObject & { children: RouteObject[] }).children[1]!;
    expect(presence.id).toBe("routes/presence");
    expect(presence.path).toBe("presence");
    expect(presence.action).toBe(fakeLoader);
    expect(presence.loader).toBe(fakeLoader);
    expect(presence.Component).toBeUndefined();
    expect((locale as RouteObject & { children: RouteObject[] }).children).toHaveLength(2);
  });

  it("executes clientLoader and both middleware chains once with hosted URL and actual pattern", async () => {
    const modules = fixtures();
    const seen: string[] = [];
    const context = new RouterContextProvider();
    const origin = "https://preview.example";
    const check = (args: LoaderFunctionArgs) => {
      expect(args.request.url).toBe(origin + "/en/topics/item?q=1");
      expect(args.url.href).toBe(origin + "/en/topics/item?q=1");
      expect(args.pattern).toBe("/:locale/topics/:topicId");
      expect(args.params).toMatchObject({locale:"en",topicId:"item"});
      expect(args.context).toBe(context);
    };
    modules.set("routes/topic", {
      default: dummy,
      middleware: [async (args: LoaderFunctionArgs, next: () => Promise<unknown>) => {
        seen.push("server middleware");check(args);return next();
      }],
      clientMiddleware: [async (args: LoaderFunctionArgs, next: () => Promise<unknown>) => {
        seen.push("client middleware");check(args);return next();
      }],
      loader: (args: LoaderFunctionArgs) => { seen.push("server loader");check(args);return "server"; },
      clientLoader: async (args: ClientLoaderFunctionArgs) => {
        seen.push("client loader");check(args);
        const result = await args.serverLoader();
        expect(await args.serverLoader()).toBe(result);
        return "client:" + result;
      },
    });
    const routes = createPreviewDataRoutes(manifest, modules, true, () => origin);
    const router = createMemoryRouter(routes, {
      initialEntries:["/en/topics/item?q=1"],getContext:()=>context,
    });
    try {
      await new Promise<void>(resolve => {
        if (router.state.initialized) return resolve();
        const stop = router.subscribe(state => {
          if (state.initialized) { stop();resolve(); }
        });
      });
      expect(router.state.errors).toBeNull();
      expect(router.state.loaderData["routes/topic"]).toBe("client:server");
      expect(seen).toEqual(["client middleware","server middleware","client loader","server loader"]);
      seen.length = 0;
      const resource = createStaticHandler(createPreviewDataRoutes(manifest, modules, true, () => origin, "resource"));
      const value = await resource.queryRoute(new Request(origin + "/en/topics/item?q=1"), {
        routeId:"routes/topic",requestContext:context,
        generateMiddlewareResponse: async query => Response.json(await query(new Request(origin + "/en/topics/item?q=1"))),
      });
      expect(value).toBeInstanceOf(Response);
      expect(await (value as Response).json()).toBe("server");
      expect(seen).toEqual(["server middleware","server loader"]);
    } finally { router.dispose(); }
  });

  it("does not silently replace missing ancestor routes or foreign modules", () => {
    const modules = fixtures();
    modules.delete("routes/locale-boundary");
    expect(() => createPreviewDataRoutes(manifest, modules)).toThrow(/cannot omit ancestor/);
    const rogue = fixtures();
    rogue.set("no-such-route", { default: dummy });
    expect(() => createPreviewDataRoutes(manifest, rogue)).toThrow(/not present/);
  });
});
