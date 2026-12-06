// @vitest-environment node
import { describe, expect, it } from "vitest";
import { forumControlOAuthFormByteLimit, preparseForumControlOAuthForm } from "./oauth-form.server";

const encoder = new TextEncoder();
const url = "https://vico.example.test/auth/oauth2/";
const contentType = "application/x-www-form-urlencoded";
const authorization = "Basic Zml4dHVyZQ==";

function streamForm(body: string, declaredLength?: number): Request {
  const bytes = encoder.encode(body);
  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      controller.enqueue(bytes.subarray(0, 13));
      controller.enqueue(bytes.subarray(13));
      controller.close();
    },
  });
  return new Request(url + "introspect", {
    method: "POST", body: stream, duplex: "half",
    headers: { "Content-Type": contentType, ...(declaredLength === undefined ? {} : { "Content-Length": String(declaredLength) }) },
  } as RequestInit);
}

describe("optional OAuth form body preparse", () => {
  it.each([
    ["token", "grant_type=authorization_code&code=fixture%2Bcode&code_verifier=fixture&resource=https%3A%2F%2Fvico.example.test", "code", "fixture+code"],
    ["token", "grant_type=refresh_token&refresh_token=fixture&scope=mcp%3Aread", "grant_type", "refresh_token"],
    ["introspect", "token=fixture&client_id=fixture&token_type_hint=access_token", "token", "fixture"],
  ])("preserves the provider request for %s", async (endpoint, body, field, value) => {
    const controller = new AbortController();
    const original = new Request(url + endpoint + "?fixture=1", {
      method: "POST", body, signal: controller.signal,
      headers: { "Content-Type": contentType, Authorization: authorization, "CF-Connecting-IP": "192.0.2.1" },
    });
    const { form, replay } = await preparseForumControlOAuthForm(original);
    expect(form.get(field)).toBe(value);
    expect(replay.url).toBe(original.url);
    expect(replay.method).toBe("POST");
    expect(replay.headers.get("Authorization")).toBe(authorization);
    expect(replay.headers.get("CF-Connecting-IP")).toBe("192.0.2.1");
    expect(replay.headers.get("Content-Type")).toBe(contentType);
    expect(replay.headers.get("Content-Length")).toBeNull();
    expect(new Uint8Array(await replay.arrayBuffer())).toEqual(encoder.encode(body));
    controller.abort();
    expect(replay.signal.aborted).toBe(true);
  });

  it("preserves repeated fields for unchanged caller validation", async () => {
    const { form, replay } = await preparseForumControlOAuthForm(streamForm("token=first&token=second"));
    expect(form.getAll("token")).toEqual(["first", "second"]);
    expect((await replay.formData()).getAll("token")).toEqual(["first", "second"]);
  });

  it("bounds the actual streamed bytes without requiring Content-Length", async () => {
    const body = "token=" + "a".repeat(forumControlOAuthFormByteLimit - "token=".length);
    const { form, replay } = await preparseForumControlOAuthForm(streamForm(body));
    expect(form.get("token")).toBe(body.slice("token=".length));
    expect(replay.headers.get("Content-Length")).toBeNull();
    await expect(preparseForumControlOAuthForm(streamForm(body + "a"))).rejects.toThrow("Invalid forum control transport input");
  });

  it("honors a declared over-limit length and normalizes a present length to replay bytes", async () => {
    const body = "token=fixture";
    await expect(preparseForumControlOAuthForm(streamForm(body, forumControlOAuthFormByteLimit + 1)))
      .rejects.toThrow("Invalid forum control transport input");
    const { replay } = await preparseForumControlOAuthForm(streamForm(body, body.length - 1));
    expect(replay.headers.get("Content-Length")).toBe(String(encoder.encode(body).byteLength));
  });
});
