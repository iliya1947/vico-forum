// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { RouterContextProvider } from "react-router";
import { editorClientAction } from "../../forum/editor-action";
import { normalizePreviewEntryArgs, previewAction } from "./action-bridge";

function postRequest(origin?: string): Request {
  const body = new URLSearchParams({ intent: "reply", body: "live editor test" });
  return new Request("http://localhost/en/topics/test-topic", {
    method: "POST",
    body,
    ...(origin === undefined ? {} : { headers: { Origin: origin } }),
  });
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
    const originalServer = async ({ request, url, pattern, params }: Parameters<typeof editorClientAction>[0]) => {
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
    const action = previewAction("routes/topic", {
      action: originalServer, clientAction: originalClient,
    }, () => "https://preview.test");
    const result = await action({
      request: postRequest(), params: { topicId: "test-topic", locale: "en" },
      context: new RouterContextProvider(), url: new URL("http://localhost/en/topics/test-topic"),
      pattern: "/:locale/topics/:topicId",
    });
    expect(seen).toEqual(["client", "server"]);
    expect(result).toEqual({ accepted: true });
  });

  it("preserves explicit foreign Origin for the product guard", async () => {
    const action = previewAction("routes/topic", {
      action: async ({ request }: { request: Request }) => ({
        origin: request.headers.get("Origin"),
        target: new URL(request.url).origin,
      }),
      clientAction: editorClientAction,
    }, () => "https://preview.test");
    expect(await action({ request: postRequest("https://evil.test"), params: {},
      context: new RouterContextProvider(), url: new URL("http://localhost/en/topics/test-topic"),
      pattern: "/:locale/topics/:topicId",
    })).toEqual({
      origin: "https://evil.test",
      target: "https://preview.test",
    });
  });

  it("supports client-only handlers but rejects delegation to a missing server action", async () => {
    const args = { request:postRequest(),params:{},context:new RouterContextProvider(),
      url:new URL("http://localhost/en/topics/test-topic"),pattern:"/:locale/topics/:topicId" };
    const clientOnly = previewAction("routes/topic", {clientAction:()=>({local:true})},()=> "https://preview.test");
    expect(await clientOnly(args)).toEqual({local:true});
    const missing = previewAction("routes/topic", {
      clientAction: (args: Parameters<typeof editorClientAction>[0]) => args.serverAction(),
    },()=> "https://preview.test");
    await expect(missing({...args,request:postRequest()})).rejects.toThrow(/Missing original action/);
  });
});
