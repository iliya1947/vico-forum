// @vitest-environment node
import { describe, expect, it, vi } from "vitest";
import { resolve } from "node:path";
import { createMemoryRouter, createStaticHandler, data, isRouteErrorResponse, redirect, RouterContextProvider, type RouteObject, type LoaderFunctionArgs, type ClientLoaderFunctionArgs, type ClientActionFunctionArgs, type ShouldRevalidateFunctionArgs } from "react-router";
import routes from "../../routes";
import { createPreviewRouteManifest } from "../build/route-manifest";
import { createPreviewResourceRoutes, createPreviewScreenAdapter } from "./route-adapter";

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
  it.each(["action", "loader"] as const)("preserves the native %s request across client consumption and server delegation", async (kind) => {
    const origin = "https://preview.example";
    const controller = new AbortController();
    const url = origin + "/en/topics/item?q=1";
    const request = new Request(url, {
      method: kind === "action" ? "POST" : "GET",
      headers: { Origin: origin, "Content-Type": "text/plain", "X-Request": "original" },
      ...(kind === "action" ? { body: "independent client and server body" } : {}),
      signal: controller.signal, redirect: "manual", credentials: "include",
      cache: "no-store", mode: "same-origin", referrer: origin + "/from",
      referrerPolicy: "same-origin", keepalive: true,
    });
    const context = new RouterContextProvider();
    let delegatedRequest: Request | undefined;
    const server = vi.fn(async (args: LoaderFunctionArgs) => {
      delegatedRequest = args.request;
      expect(args.request).toBeInstanceOf(Request);
      expect(args.request).not.toBe(request);
      expect(args.request.headers).not.toBe(request.headers);
      expect(args.request.url).toBe(url);
      expect(args.request.method).toBe(request.method);
      expect(args.request.headers.get("Origin")).toBe(origin);
      expect(args.request.headers.get("Content-Type")).toBe("text/plain");
      expect(args.request.headers.get("X-Request")).toBe("original");
      for (const key of ["redirect", "credentials", "cache", "mode", "referrer", "referrerPolicy", "keepalive"] as const) {
        expect(args.request[key]).toBe(request[key]);
      }
      expect(args.request.signal.aborted).toBe(false);
      expect(args.context).toBe(context);
      expect(args.params).toMatchObject({ locale: "en", topicId: "item" });
      expect(args.pattern).toBe("/:locale/topics/:topicId");
      expect(args.url.href).toBe(url + "#post-42");
      expect(await args.request.text()).toBe(kind === "action" ? "independent client and server body" : "");
      return data({ accepted: kind }, { status: 202 });
    });
    const runClient = async (args: LoaderFunctionArgs, delegate: () => Promise<unknown>) => {
      expect(args.request).toBe(request);
      // Reading the client body and changing its headers must leave the
      // already-cloned server request independent, including keepalive POSTs.
      expect(await args.request.text()).toBe(kind === "action" ? "independent client and server body" : "");
      args.request.headers.set("X-Request", "client changed");
      const result = await delegate();
      expect(await delegate()).toBe(result);
      return result;
    };
    const descriptor = { id: "root", file: "root.tsx", path: "/", children: [
      { id: "routes/topic", file: "routes/topic.tsx", path: ":locale/topics/:topicId" },
    ] };
    const module = kind === "action" ? {
      default: dummy, action: server,
      clientAction: (args: ClientActionFunctionArgs) => runClient(args, args.serverAction),
    } : {
      default: dummy, loader: server,
      clientLoader: (args: ClientLoaderFunctionArgs) => runClient(args, args.serverLoader),
    };
    const { routes: adapted } = createPreviewScreenAdapter(descriptor, new Map<string, Record<string, unknown>>([
      ["root", { default: dummy }], ["routes/topic", module],
    ]), true, () => origin);
    const handler = adapted[0]!.children?.[0]?.[kind];
    if (typeof handler !== "function") throw new Error("Missing adapted " + kind);
    const result = await handler({ request, context, params: { locale: "en", topicId: "item" },
      pattern: "/:locale/topics/:topicId", url: new URL(url + "#post-42") });
    expect(result).toEqual(kind === "action" ? data({ accepted: kind }, { status: 202 }) : { accepted: kind });
    expect(server).toHaveBeenCalledTimes(1);
    const reason = new DOMException("caller aborted", "AbortError");
    controller.abort(reason);
    expect(delegatedRequest?.signal.aborted).toBe(true);
    expect(delegatedRequest?.signal.reason).toBe(reason);
  });

  it("retains Framework route IDs, paths, real handlers and ancestor middleware", () => {
    const root = createPreviewScreenAdapter(manifest, fixtures(), false).routes[0]!;
    expect(root.id).toBe("root");
    const locale = (root as RouteObject & { children: RouteObject[] }).children[0]!;
    expect(locale.id).toBe("routes/locale-boundary");
    expect(locale.path).toBe(":locale");
    expect(locale.loader).toBe(fakeLoader);
    expect(locale.middleware).toBeUndefined();
    const serverRoot = createPreviewResourceRoutes(manifest, fixtures(), false)[0]!;
    expect((serverRoot as RouteObject & { children: RouteObject[] }).children[0]!.middleware).toEqual([nextMiddleware]);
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

  it("executes only delegated server middleware inside the clientLoader and preserves hosted arguments", async () => {
    const modules = fixtures();
    const seen: string[] = [];
    const context = new RouterContextProvider();
    const origin = "https://preview.example";
    const check = (args: LoaderFunctionArgs) => {
      expect(args.request.url).toBe(origin + "/en/topics/item?q=1");
      expect(args.url.href).toBe(origin + "/en/topics/item?q=1");
      expect(args.pattern).toBe(":locale/topics/:topicId");
      expect(args.params).toMatchObject({locale:"en",topicId:"item"});
      expect(args.context).toBe(context);
    };
    // No direct ancestor loader: this isolates the client delegation request.
    modules.set("routes/locale-boundary", {
      default: dummy,
      middleware: [async (args: LoaderFunctionArgs, next: () => Promise<Response>) => {
        seen.push("ancestor server before"); check(args);
        const response = await next();
        expect(response).toBeInstanceOf(Response);
        seen.push("ancestor server after");
        return response;
      }],
    });
    modules.set("routes/topic", {
      default: dummy,
      middleware: [async (args: LoaderFunctionArgs, next: () => Promise<Response>) => {
        seen.push("server middleware before"); check(args);
        const response = await next();
        expect(response.status).toBe(202);
        expect(response.headers.get("X-Server")).toBe("yes");
        seen.push("server middleware after");
        return response;
      }],
      clientMiddleware: [async (args: LoaderFunctionArgs, next: () => Promise<unknown>) => {
        seen.push("client middleware before"); check(args);
        const result = await next();
        expect(result).not.toBeInstanceOf(Response);
        seen.push("client middleware after");
        return result;
      }],
      loader: (args: LoaderFunctionArgs) => {
        seen.push("server loader"); check(args);
        return data("server", { status: 202, headers: { "X-Server": "yes" } });
      },
      clientLoader: async (args: ClientLoaderFunctionArgs) => {
        seen.push("client loader"); check(args);
        const result = await args.serverLoader();
        expect(await args.serverLoader()).toBe(result);
        expect(result).toBe("server");
        return "client:" + result;
      },
    });
    const { routes, dataStrategy } = createPreviewScreenAdapter(manifest, modules, true, () => origin);
    const router = createMemoryRouter(routes, {
      initialEntries: ["/en/topics/item?q=1"], getContext: () => context, dataStrategy,
    });
    try {
      await vi.waitFor(() => expect(router.state.initialized).toBe(true));
      expect(router.state.errors).toBeNull();
      expect(router.state.loaderData["routes/topic"]).toBe("client:server");
      expect(seen).toEqual(["client middleware before", "client loader", "ancestor server before",
        "server middleware before", "server loader", "server middleware after", "ancestor server after",
        "client middleware after"]);
      seen.length = 0;
      const resource = createStaticHandler(createPreviewResourceRoutes(manifest, modules, true, () => origin));
      const request = new Request(origin + "/en/topics/item?q=1");
      const value = await resource.queryRoute(request, {
        routeId: "routes/topic", requestContext: context,
        generateMiddlewareResponse: query => query(request),
      });
      expect(value).toBeInstanceOf(Response);
      expect((value as Response).status).toBe(202);
      expect(await (value as Response).json()).toBe("server");
      expect(seen).toEqual(["ancestor server before", "server middleware before", "server loader",
        "server middleware after", "ancestor server after"]);
    } finally { router.dispose(); }
  });

  it("runs no server middleware or server handler for client-only loader and action", async () => {
    const modules = fixtures();
    const server = vi.fn(() => "unexpected server");
    const serverMiddleware = vi.fn(nextMiddleware);
    const clientLoader = vi.fn(() => "client loader");
    const clientAction = vi.fn(() => ({ accepted: "client only" }));
    modules.set("routes/locale-boundary", { default: dummy, middleware: [serverMiddleware] });
    modules.set("routes/topic", {
      default: dummy, middleware: [serverMiddleware], loader: server, action: server,
      clientLoader, clientAction,
    });
    const { routes, dataStrategy } = createPreviewScreenAdapter(manifest, modules, true, () => "https://preview.example");
    const router = createMemoryRouter(routes, { initialEntries: ["/en/topics/item"], dataStrategy });
    try {
      await vi.waitFor(() => expect(router.state.initialized).toBe(true));
      expect(router.state.loaderData["routes/topic"]).toBe("client loader");
      await router.navigate("/en/topics/item", { formMethod: "post", formData: new FormData() });
      expect(router.state.errors).toBeNull();
      expect(router.state.actionData?.["routes/topic"]).toEqual({ accepted: "client only" });
      expect(clientLoader).toHaveBeenCalled();
      expect(clientAction).toHaveBeenCalledTimes(1);
      expect(serverMiddleware).not.toHaveBeenCalled();
      expect(server).not.toHaveBeenCalled();
    } finally { router.dispose(); }
  });

  it("delegates clientAction once, exposes only the payload and forwards 422 after transforming it", async () => {
    const modules = fixtures();
    const seen: string[] = [];
    const statuses: Array<number | undefined> = [];
    const clientLoader = vi.fn(() => "client");
    modules.set("routes/locale-boundary", { default: dummy });
    modules.set("routes/topic", {
      default: dummy,
      middleware: [async (args: LoaderFunctionArgs, next: () => Promise<Response>) => {
        seen.push("server middleware");
        expect(args.request.method).toBe("POST");
        const response = await next();
        expect(response.status).toBe(422);
        expect(await response.clone().json()).toEqual({ accepted: "reply" });
        expect(response.headers.get("X-Server")).toBe("yes");
        response.headers.set("X-Middleware", "yes");
        return response;
      }],
      clientLoader,
      shouldRevalidate: ({ actionStatus, defaultShouldRevalidate }: ShouldRevalidateFunctionArgs) => {
        statuses.push(actionStatus);
        return defaultShouldRevalidate;
      },
      action: async (args: LoaderFunctionArgs) => {
        seen.push("server action");
        expect(args.request.headers.get("Origin")).toBe("https://preview.example");
        expect((await args.request.formData()).get("message")).toBe("reply");
        return data({ accepted: "reply" }, { status: 422, headers: { "X-Server": "yes" } });
      },
      clientAction: async (args: ClientActionFunctionArgs) => {
        seen.push("client action");
        expect((await args.request.formData()).get("message")).toBe("reply");
        const result = await args.serverAction() as { accepted: string };
        expect(await args.serverAction()).toBe(result);
        expect(result).toEqual({ accepted: "reply" });
        return { message: result.accepted.toUpperCase() };
      },
    });
    const { routes, dataStrategy } = createPreviewScreenAdapter(manifest, modules, true, () => "https://preview.example");
    const router = createMemoryRouter(routes, { initialEntries: ["/en/topics/item"], dataStrategy });
    try {
      await vi.waitFor(() => expect(router.state.initialized).toBe(true));
      const form = new FormData();
      form.set("message", "reply");
      await router.navigate("/en/topics/item", { formMethod: "post", formData: form });
      expect(router.state.errors).toBeNull();
      expect(router.state.actionData?.["routes/topic"]).toEqual({ message: "REPLY" });
      expect([...new Set(statuses)]).toEqual([422]);
      expect(clientLoader).toHaveBeenCalledTimes(1);
      expect(seen).toEqual(["client action", "server middleware", "server action"]);
    } finally { router.dispose(); }
  });

  it("decodes a returned JSON Response for the clientLoader without leaking its transport metadata", async () => {
    const modules = fixtures();
    modules.set("routes/locale-boundary", { default: dummy });
    const payload = { data: "an application field", item: 3 };
    modules.set("routes/topic", {
      default: dummy,
      loader: () => Response.json(payload, { status: 201 }),
      clientLoader: async (args: ClientLoaderFunctionArgs) => {
        const result = await args.serverLoader();
        expect(result).toEqual(payload);
        expect(await args.serverLoader()).toBe(result);
        return result;
      },
    });
    const { routes, dataStrategy } = createPreviewScreenAdapter(manifest, modules, true, () => "https://preview.example");
    const router = createMemoryRouter(routes, { initialEntries: ["/en/topics/item"], dataStrategy });
    try {
      await vi.waitFor(() => expect(router.state.initialized).toBe(true));
      expect(router.state.errors).toBeNull();
      expect(router.state.loaderData["routes/topic"]).toEqual(payload);
    } finally { router.dispose(); }
  });

  it.each([
    { name: "returned text Response", server: () => new Response("accepted", { status: 201 }),
      payload: "accepted", status: 201 },
    { name: "returned JSON error-status Response", server: () => Response.json({ reason: "conflict" }, { status: 409 }),
      payload: { reason: "conflict" }, status: 409 },
    { name: "bodyless action", server: () => new Response(null, { status: 204 }),
      payload: undefined, status: 204 },
  ])("exposes $name as action payload and preserves its status", async ({ server, payload, status }) => {
    const modules = fixtures();
    modules.set("routes/locale-boundary", { default: dummy });
    const action = vi.fn(server);
    const observed: Array<number | undefined> = [];
    modules.set("routes/topic", {
      default: dummy, loader: () => "loaded", action,
      shouldRevalidate: ({ actionStatus }: ShouldRevalidateFunctionArgs) => { observed.push(actionStatus); return false; },
      clientAction: async (args: ClientActionFunctionArgs) => {
        const value = await args.serverAction();
        expect(value).toEqual(payload);
        expect(await args.serverAction()).toBe(value);
        return { transformed: true };
      },
    });
    const { routes, dataStrategy } = createPreviewScreenAdapter(manifest, modules, true, () => "https://preview.example");
    const router = createMemoryRouter(routes, { initialEntries: ["/en/topics/item"], dataStrategy });
    try {
      await vi.waitFor(() => expect(router.state.initialized).toBe(true));
      await router.navigate("/en/topics/item", { formMethod: "post", formData: new FormData() });
      expect(router.state.errors).toBeNull();
      expect(router.state.actionData?.["routes/topic"]).toEqual({ transformed: true });
      expect([...new Set(observed)]).toEqual([status]);
      expect(action).toHaveBeenCalledTimes(1);
    } finally { router.dispose(); }
  });

  it.each([
    { name: "thrown Response", server: () => { throw Response.json({ reason: "denied" }, { status: 403, statusText: "Forbidden" }); },
      status: 403, payload: { reason: "denied" } },
    { name: "thrown data()", server: () => { throw data({ reason: "missing" }, { status: 404 }); },
      status: 404, payload: { reason: "missing" } },
  ])("exposes $name as a Framework route error to both client handlers", async ({ server, status, payload }) => {
    const modules = fixtures();
    const caught: unknown[] = [];
    const check = (error: unknown) => {
      expect(isRouteErrorResponse(error)).toBe(true);
      expect(error).toMatchObject({ status, data: payload });
      caught.push(error);
    };
    modules.set("routes/locale-boundary", { default: dummy });
    const statuses: Array<number | undefined> = [];
    modules.set("routes/topic", {
      default: dummy, loader: server, action: server,
      clientLoader: async (args: ClientLoaderFunctionArgs) => {
        try { await args.serverLoader(); } catch (error) { check(error); return "recovered loader"; }
        throw new Error("Expected server loader error");
      },
      clientAction: async (args: ClientActionFunctionArgs) => {
        try { await args.serverAction(); } catch (error) { check(error); return "recovered action"; }
        throw new Error("Expected server action error");
      },
      shouldRevalidate: ({ actionStatus }: ShouldRevalidateFunctionArgs) => { statuses.push(actionStatus); return false; },
    });
    const { routes, dataStrategy } = createPreviewScreenAdapter(manifest, modules, true, () => "https://preview.example");
    const router = createMemoryRouter(routes, { initialEntries: ["/en/topics/item"], dataStrategy });
    try {
      await vi.waitFor(() => expect(router.state.initialized).toBe(true));
      expect(router.state.errors).toBeNull();
      expect(router.state.loaderData["routes/topic"]).toBe("recovered loader");
      await router.navigate("/en/topics/item", { formMethod: "post", formData: new FormData() });
      expect(router.state.errors).toBeNull();
      expect(router.state.actionData?.["routes/topic"]).toBe("recovered action");
      expect([...new Set(statuses)]).toEqual([status]);
      expect(caught).toHaveLength(2);
    } finally { router.dispose(); }
  });

  it("preserves a clientAction's explicit response status instead of overwriting it with the server status", async () => {
    const modules = fixtures();
    const statuses: Array<number | undefined> = [];
    modules.set("routes/locale-boundary", { default: dummy });
    modules.set("routes/topic", {
      default: dummy, loader: () => "loaded", action: () => data("server", 422),
      clientAction: async (args: ClientActionFunctionArgs) => {
        expect(await args.serverAction()).toBe("server");
        return data("client", 201);
      },
      shouldRevalidate: ({ actionStatus }: ShouldRevalidateFunctionArgs) => { statuses.push(actionStatus); return false; },
    });
    const { routes, dataStrategy } = createPreviewScreenAdapter(manifest, modules, true, () => "https://preview.example");
    const router = createMemoryRouter(routes, { initialEntries: ["/en/topics/item"], dataStrategy });
    try {
      await vi.waitFor(() => expect(router.state.initialized).toBe(true));
      await router.navigate("/en/topics/item", { formMethod: "post", formData: new FormData() });
      expect(router.state.errors).toBeNull();
      expect(router.state.actionData?.["routes/topic"]).toBe("client");
      expect([...new Set(statuses)]).toEqual([201]);
    } finally { router.dispose(); }
  });

  it("uses one server middleware chain for direct ancestor and child loaders and for a direct action", async () => {
    const modules = fixtures();
    const calls: string[] = [];
    const middleware = (label: string) => async (args: LoaderFunctionArgs, next: () => Promise<Response>) => {
      calls.push(label + ":" + args.request.method + ":before");
      const response = await next();
      expect(response).toBeInstanceOf(Response);
      if (args.request.method === "POST") expect(response.status).toBe(201);
      calls.push(label + ":" + args.request.method + ":after");
      return response;
    };
    modules.set("routes/locale-boundary", {
      default: dummy, middleware: [middleware("ancestor")],
      loader: () => { calls.push("ancestor loader"); return "ancestor"; },
    });
    modules.set("routes/topic", {
      default: dummy, middleware: [middleware("topic")],
      loader: () => { calls.push("topic loader"); return "topic"; },
      action: () => { calls.push("topic action"); return data("saved", { status: 201 }); },
    });
    const { routes, dataStrategy } = createPreviewScreenAdapter(manifest, modules, true, () => "https://preview.example");
    const router = createMemoryRouter(routes, { initialEntries: ["/en/topics/item"], dataStrategy });
    try {
      await vi.waitFor(() => expect(router.state.initialized).toBe(true));
      expect(router.state.errors).toBeNull();
      expect(router.state.loaderData).toMatchObject({ "routes/locale-boundary": "ancestor", "routes/topic": "topic" });
      expect(calls.slice(0, 2)).toEqual(["ancestor:GET:before", "topic:GET:before"]);
      expect(calls.slice(2, 4).sort()).toEqual(["ancestor loader", "topic loader"]);
      expect(calls.slice(4)).toEqual(["topic:GET:after", "ancestor:GET:after"]);
      calls.length = 0;
      await router.navigate("/en/topics/item", { formMethod: "post", formData: new FormData() });
      expect(router.state.errors).toBeNull();
      expect(router.state.actionData?.["routes/topic"]).toBe("saved");
      expect(calls.filter(call => call.includes(":POST:") || call === "topic action")).toEqual([
        "ancestor:POST:before", "topic:POST:before", "topic action", "topic:POST:after", "ancestor:POST:after",
      ]);
    } finally { router.dispose(); }
  });

  it("preserves a thrown server redirect and a middleware short-circuit instead of calling the handler", async () => {
    const modules = fixtures();
    const action = vi.fn(() => { throw redirect("/en/topics/redirected"); });
    const caught: unknown[] = [];
    let shortCircuit = false;
    modules.set("routes/locale-boundary", { default: dummy });
    modules.set("routes/topic", {
      default: dummy,
      middleware: [async ({request}: LoaderFunctionArgs, next: () => Promise<Response>) => {
        if (shortCircuit && request.method === "POST") throw redirect("/en/topics/blocked");
        return next();
      }],
      clientLoader: () => "client",
      action,
      clientAction: async (args: ClientActionFunctionArgs) => {
        try { return await args.serverAction(); }
        catch (error) { caught.push(error); throw error; }
      },
    });
    const { routes, dataStrategy } = createPreviewScreenAdapter(manifest, modules, true, () => "https://preview.example");
    const router = createMemoryRouter(routes, { initialEntries: ["/en/topics/item"], dataStrategy });
    try {
      await vi.waitFor(() => expect(router.state.initialized).toBe(true));
      await router.navigate("/en/topics/item", { formMethod: "post", formData: new FormData() });
      expect(router.state.location.pathname).toBe("/en/topics/redirected");
      expect(caught[0]).toBeInstanceOf(Response);
      expect((caught[0] as Response).headers.get("Location")).toBe("/en/topics/redirected");
      shortCircuit = true;
      await router.navigate("/en/topics/item", { formMethod: "post", formData: new FormData() });
      expect(router.state.location.pathname).toBe("/en/topics/blocked");
      expect(caught[1]).toBeInstanceOf(Response);
      expect(action).toHaveBeenCalledTimes(1);
    } finally { router.dispose(); }
  });

  it("does not preserve a direct action success when ancestor server middleware fails after next", async () => {
    const modules = fixtures();
    const failure = new Error("server middleware failure after action");
    const action = vi.fn(() => ({ saved: true }));
    modules.set("routes/locale-boundary", {
      default: dummy,
      middleware: [async (args: LoaderFunctionArgs, next: () => Promise<Response>) => {
        const response = await next();
        if (args.request.method === "POST") throw failure;
        return response;
      }],
    });
    modules.set("routes/topic", { default: dummy, loader: () => "topic", action });
    const { routes, dataStrategy } = createPreviewScreenAdapter(manifest, modules, true, () => "https://preview.example");
    const router = createMemoryRouter(routes, { initialEntries: ["/en/topics/item"], dataStrategy });
    try {
      await vi.waitFor(() => expect(router.state.initialized).toBe(true));
      await router.navigate("/en/topics/item", { formMethod: "post", formData: new FormData() });
      expect(action).toHaveBeenCalledTimes(1);
      expect(Object.values(router.state.errors ?? {})).toContain(failure);
      expect(router.state.actionData).toBeNull();
    } finally { router.dispose(); }
  });

  it("preserves a delegated index action target and the router-normalized entry URL", async () => {
    const modules = fixtures();
    const parentAction = vi.fn(() => "wrong target");
    const action = vi.fn((args: LoaderFunctionArgs) => {
      expect(new URL(args.request.url).searchParams.has("index")).toBe(true);
      expect(args.url.searchParams.has("index")).toBe(false);
      expect(args.url.searchParams.get("mode")).toBe("edit");
      return { saved: "index" };
    });
    modules.set("routes/locale-boundary", { default: dummy, action: parentAction });
    modules.set("routes/home", {
      default: dummy, loader: () => "home", action,
      clientAction: (args: ClientActionFunctionArgs) => args.serverAction(),
    });
    const { routes, dataStrategy } = createPreviewScreenAdapter(manifest, modules, true, () => "https://preview.example");
    const router = createMemoryRouter(routes, { initialEntries: ["/en"], dataStrategy });
    try {
      await vi.waitFor(() => expect(router.state.initialized).toBe(true));
      await router.navigate("/en?index&mode=edit", { formMethod: "post", formData: new FormData() });
      expect(router.state.errors).toBeNull();
      expect(router.state.actionData?.["routes/home"]).toEqual({ saved: "index" });
      expect(action).toHaveBeenCalledTimes(1);
      expect(parentAction).not.toHaveBeenCalled();
    } finally { router.dispose(); }
  });

  it("does not silently replace missing ancestor routes or foreign modules", () => {
    const modules = fixtures();
    modules.delete("routes/locale-boundary");
    expect(() => createPreviewScreenAdapter(manifest, modules)).toThrow(/cannot omit ancestor/);
    const rogue = fixtures();
    rogue.set("no-such-route", { default: dummy });
    expect(() => createPreviewScreenAdapter(manifest, rogue)).toThrow(/not present/);
  });
});
