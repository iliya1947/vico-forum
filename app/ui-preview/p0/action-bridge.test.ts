// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { RouterContextProvider, type ActionFunctionArgs } from "react-router";
import { editorClientAction } from "../../forum/editor-action";
import { normalizePreviewEntryArgs } from "./action-bridge";
import { createPreviewScreenAdapter } from "./route-adapter";
import type { PreviewRouteDescriptor } from "../build/route-manifest";

function postRequest(origin?: string): Request {
  const body = new URLSearchParams({ intent: "reply", body: "live editor test" });
  return new Request("http://localhost/en/topics/test-topic", {
    method: "POST",
    body,
    ...(origin === undefined ? {} : { headers: { Origin: origin } }),
  });
}

// Exercise the actual adapter, including the public StaticHandler pipeline,
// rather than keeping a test-only raw-server fallback in the bridge.
function actionFor(module: Record<string, unknown>) {
  const manifest: PreviewRouteDescriptor = {
    id: "root", file: "root.tsx", path: "/", children: [
      { id: "routes/topic", file: "routes/topic.tsx", path: ":locale/topics/:topicId" },
    ],
  };
  const modules = new Map<string, Record<string, unknown>>([
    ["root", { default: () => null }],
    ["routes/topic", { default: () => null, ...module }],
  ]);
  const { routes } = createPreviewScreenAdapter(manifest, modules, true, () => "https://preview.test");
  const action = routes[0]!.children?.[0]?.action;
  if (typeof action !== "function") throw new Error("Missing adapted client action");
  return action;
}

describe("embedded Framework clientAction serverAction bridge", () => {
  it("preserves the router-normalized search and virtual fragment independently of Request.url", () => {
    const context = new RouterContextProvider();
    const request = new Request("http://localhost/en/topics/test-topic?index&mode=edit");
    const args = {request, context, params:{locale:"en",topicId:"test-topic"},
      pattern:":locale/topics/:topicId",url:new URL("http://localhost/en/topics/test-topic?mode=edit#post-42")};
    const normalized = normalizePreviewEntryArgs(args,"https://preview.test");
    expect(normalized.request.url).toBe("https://preview.test/en/topics/test-topic?index&mode=edit");
    expect(normalized.url.href).toBe("https://preview.test/en/topics/test-topic?mode=edit#post-42");
    expect(normalized.context).toBe(context);
    expect(normalized.params).toBe(args.params);
    expect(normalized.pattern).toBe(args.pattern);
  });

  it("invokes the real clientAction before the server handler with a local URL and missing Origin filled", async () => {
    const seen: string[] = [];
    const originalServer = async ({ request, url, pattern, params }: ActionFunctionArgs) => {
      expect(url.href).toBe("https://preview.test/en/topics/test-topic");
      expect(pattern).toBe("/:locale/topics/:topicId");
      expect(params).toEqual({topicId:"test-topic",locale:"en"});
      seen.push("server");
      expect(new URL(request.url).origin).toBe("https://preview.test");
      expect(request.headers.get("Origin")).toBe("https://preview.test");
      expect((await request.formData()).get("body")).toBe("live editor test");
      return { accepted: true };
    };
    const originalClient = async (args: Parameters<typeof editorClientAction>[0]) => {
      seen.push("client");
      expect(args.url.href).toBe("https://preview.test/en/topics/test-topic");
      expect(args.pattern).toBe("/:locale/topics/:topicId");
      return editorClientAction(args);
    };
    const action = actionFor({
      action: originalServer, clientAction: originalClient,
    });
    const result = await action({
      request: postRequest(), params: { topicId: "test-topic", locale: "en" },
      context: new RouterContextProvider(), url: new URL("http://localhost/en/topics/test-topic"),
      pattern: "/:locale/topics/:topicId",
    });
    expect(seen).toEqual(["client", "server"]);
    expect(result).toMatchObject({ data: { accepted: true }, init: { status: 200 } });
  });

  it("preserves explicit foreign Origin for the product guard", async () => {
    const action = actionFor({
      action: async ({ request }: { request: Request }) => ({
        origin: request.headers.get("Origin"),
        target: new URL(request.url).origin,
      }),
      clientAction: editorClientAction,
    });
    expect(await action({ request: postRequest("https://evil.test"), params: {},
      context: new RouterContextProvider(), url: new URL("http://localhost/en/topics/test-topic"),
      pattern: "/:locale/topics/:topicId",
    })).toMatchObject({ data: {
      origin: "https://evil.test",
      target: "https://preview.test",
    }, init: { status: 200 } });
  });

  it("supports client-only handlers but rejects delegation to a missing server action", async () => {
    const args = { request:postRequest(),params:{},context:new RouterContextProvider(),
      url:new URL("http://localhost/en/topics/test-topic"),pattern:"/:locale/topics/:topicId" };
    const clientOnly = actionFor({clientAction:()=>({local:true})});
    expect(await clientOnly(args)).toEqual({local:true});
    const missing = actionFor({
      clientAction: (args: Parameters<typeof editorClientAction>[0]) => args.serverAction(),
    });
    await expect(missing({...args,request:postRequest()})).rejects.toThrow(/Missing original action/);
  });
});
