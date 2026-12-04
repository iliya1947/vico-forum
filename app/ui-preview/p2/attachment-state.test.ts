import { expect, it } from "vitest";
import { authSessionForRequest } from "../../auth/request-context";
import { forumAttachmentStoreContext, privateAttachmentBucketContext } from "../../forum/attachment-request-context";
import { action as upload, loader as list } from "../../routes/attachment-upload";
import { loader as download } from "../../routes/attachment-download";
import { AccountMissingError, AccountInactiveError } from "../../../db/account-state-errors";
import { ForumStateConflictError } from "../../../db/forum-errors";
import { ForumAttachmentDraftConflictError } from "../../../db/forum-attachment-errors";
import { P0_ATTACHMENT_ID, P0_ATTACHMENT_BYTE_SIZE } from "../p0/attachment-fixture";
import { P0_TOPIC_ID } from "../p0/fixture";
import { createP2RawBaseline, type PreviewActor } from "./raw-baseline";
import { createP2AuthSessionFlow } from "./session-context";
import { createP2AttachmentState } from "./attachment-state";

const origin = "https://vico.test";
const operation = "11111111-1111-4111-8111-111111111111";
const asset = "22222222-2222-4222-8222-222222222222";
const other = "33333333-3333-4333-8333-333333333333";
const contextKey = "topic:" + P0_TOPIC_ID + ":reply";
const postId = "preview-new-post";
function seed() { return createP2RawBaseline(new Date("2026-11-24T10:00:00Z")); }
function request(method = "POST", id = asset, op = operation, body = "hello preview", name = "notes.txt") {
  return new Request(origin + "/api/attachments", {
    method, headers: {
      Origin: origin,
      "X-Vico-Editor-Context": encodeURIComponent(contextKey),
      "X-Vico-Operation-Id": op,
      ...(method === "POST" ? {
        "X-Vico-Attachment-Id": id, "X-Vico-Attachment-Name": encodeURIComponent(name),
        "X-Vico-Attachment-Size": String(new TextEncoder().encode(body).length),
        "Content-Type": "text/plain",
      } : {}),
    },
    ...(method === "POST" ? { body } : {}),
  });
}

async function listedAttachmentIds(response: Response): Promise<string[]> {
  expect(response.status).toBe(200);
  const payload: unknown = await response.json();
  if (!payload || typeof payload !== "object" || !("attachments" in payload) || !Array.isArray(payload.attachments)) {
    throw new Error("Expected attachment list response");
  }
  return payload.attachments.map((item: unknown) => {
    if (!item || typeof item !== "object" || !("id" in item) || typeof item.id !== "string") {
      throw new Error("Expected attachment with string ID");
    }
    return item.id;
  });
}

it("shares original upload, list and download handlers with publication refs and reset-isolated bytes", async () => {
  const baseline = seed();
  const before = JSON.stringify(baseline);
  const visible = new Set(baseline.posts.map(post => post.id));
  const state = createP2AttachmentState(baseline, id => visible.has(id));
  const flows = new Map<PreviewActor, ReturnType<typeof createP2AuthSessionFlow>>();
  async function args(actor: PreviewActor, req: Request) {
    const flow = flows.get(actor) ?? createP2AuthSessionFlow(baseline, actor);
    flows.set(actor, flow);
    const { context } = await flow.createRequestContext(req);
    const session = authSessionForRequest(context);
    const cap = state.forRequest(() => session && flow.runtime.isCurrentAuthorizationSession(session) ? session.user.id : null,
      id => {
        const user = baseline.users.find(row => row.identity.id === id);
        if (!user) throw new AccountMissingError();
        if (user.state.status !== "active") throw new AccountInactiveError();
      });
    context.set(forumAttachmentStoreContext, cap.store);
    context.set(privateAttachmentBucketContext, cap.bucket);
    return { request: req, context };
  }
  const read = async (actor: PreviewActor, id: string, query: string) =>
    download({ ...await args(actor, new Request(origin + "/api/attachments/file/" + id + "?" + query)),
      params: { attachmentId: id } });
  const owner = baseline.actorIds.member;
  const first = await upload(await args("member", request()));
  expect(first.status).toBe(201);
  const replay = await upload(await args("member", request()));
  expect(await replay.json()).toEqual(await first.json());
  expect((await upload(await args("member", request("POST", other)))).status).toBe(201);
  const pool = await list(await args("member", request("GET")));
  expect((await listedAttachmentIds(pool)).sort()).toEqual([asset, other]);
  const privateQuery = "operation=" + operation + "&context=" + encodeURIComponent(contextKey);
  expect(await (await read("member", asset, privateQuery + "&view=text")).text()).toBe("hello preview");
  expect((await read("moderator", asset, privateQuery)).status).toBe(404);
  expect((await read("guest", asset, privateQuery)).status).toBe(401);
  expect((await read("guest", asset, "post=" + postId)).status).toBe(404);

  expect(() => state.publish({ actorId: owner, contextKey, draftId: operation, postId,
    attachmentIds: ["44444444-4444-4444-8444-444444444444"] })).toThrow(ForumStateConflictError);
  state.publish({ actorId: owner, contextKey, draftId: operation, postId, attachmentIds: [asset] });
  visible.add(postId);
  expect(state.publishedAttachments(postId).map(row => row.id)).toEqual([asset]);
  expect(await (await read("guest", asset, "post=" + postId)).text()).toBe("hello preview");
  expect((await read("guest", other, "post=" + postId)).status).toBe(404);
  expect((await read("member", asset, privateQuery)).status).toBe(404);
  expect((await upload(await args("member", request()))).status).toBe(410);
  visible.delete(postId);
  expect((await read("guest", asset, "post=" + postId)).status).toBe(404);
  visible.add(postId);
  state.publish({ actorId: owner, contextKey: "post:" + postId + ":edit", postId, retainedAttachmentIds: [] });
  expect((await read("guest", asset, "post=" + postId)).status).toBe(404);
  const fixture = await read("guest", P0_ATTACHMENT_ID, "post=p0-first-post&view=inline");
  expect(fixture.status).toBe(200);
  expect(fixture.headers.get("Content-Type")).toBe("image/png");
  expect((await fixture.arrayBuffer()).byteLength).toBe(P0_ATTACHMENT_BYTE_SIZE);
  expect(JSON.stringify(baseline)).toBe(before);
  const reset = createP2AttachmentState(baseline, id => visible.has(id));
  expect(reset.publishedAttachments(postId)).toEqual([]);
  expect(reset.publishedAttachments("p0-first-post").map(row => row.id)).toEqual([P0_ATTACHMENT_ID]);
});

it("rejects stale/forged attachment mutations and preserves terminal cancellation and exact reservation bytes", async () => {
  const baseline = seed();
  const state = createP2AttachmentState(baseline, () => true);
  const owner = baseline.actorIds.member;
  let current: string | null = owner;
  const cap = state.forRequest(() => current, () => {});
  const key = "private/fenced-v1/44444444-4444-4444-8444-444444444444";
  await expect(cap.store.recordUploadObject(baseline.actorIds.moderator, key)).rejects.toBeInstanceOf(AccountMissingError);
  await cap.store.recordUploadObject(owner, key);
  const reservation = await cap.bucket.reserve(key);
  expect(reservation).not.toBeNull();
  expect(await cap.bucket.listReservations({ limit: 1 })).toEqual({ keys: [key] });
  await cap.store.activateUploadObject(owner, key, reservation!.etag);
  let stream!: ReadableStreamDefaultController<Uint8Array>;
  const body = new ReadableStream<Uint8Array>({ start(controller) { stream = controller; } });
  const pending = cap.bucket.put(key, body, { byteLength: 3, httpMetadata: { contentType: "text/plain" }, reservationEtag: reservation!.etag });
  current = null;
  stream.enqueue(new Uint8Array([1, 2, 3]));
  stream.close();
  expect(await pending).toBeNull();
  expect(await cap.bucket.get(key, { range: { offset: 0, length: 3 } })).toBeNull();
  await expect(cap.store.cancelOperation(owner, contextKey, operation)).rejects.toBeInstanceOf(AccountMissingError);
  current = owner;
  await cap.store.cancelOperation(owner, contextKey, operation);
  await cap.store.cancelOperation(owner, contextKey, operation);
  await expect(cap.store.admitUpload(owner, contextKey, operation, asset)).rejects.toBeInstanceOf(ForumAttachmentDraftConflictError);
  await cap.bucket.delete(key);
  expect(await cap.bucket.listReservations({ limit: 1 })).toEqual({ keys: [] });
  expect(await cap.bucket.reserve(key)).toBeNull();
});

it("binds both attachment capabilities to the actual controller session flow", async () => {
  const baseline = seed();
  const flow = createP2AuthSessionFlow(baseline, "member");
  const args = async (req: Request) => ({ request: req, context: (await flow.createRequestContext(req)).context });
  const first = await upload(await args(request()));
  expect(first.status).toBe(201);
  const pool = await list(await args(request("GET")));
  expect(await listedAttachmentIds(pool)).toEqual([asset]);
  const privateUrl = origin + "/api/attachments/file/" + asset + "?operation=" + operation + "&context=" + encodeURIComponent(contextKey);
  const result = await download({ ...await args(new Request(privateUrl)), params: { attachmentId: asset } });
  expect(result.status).toBe(200);
  expect(await result.text()).toBe("hello preview");
  const fresh = createP2AuthSessionFlow(baseline, "member");
  const resetRequest = new Request(privateUrl);
  expect((await download({ request: resetRequest, params: { attachmentId: asset },
    context: (await fresh.createRequestContext(resetRequest)).context })).status).toBe(404);
  const cancelled = await upload(await args(request("DELETE")));
  expect(cancelled.status).toBe(200);
  expect((await upload(await args(request()))).status).toBe(410);
  const guest = createP2AuthSessionFlow(baseline, "guest");
  const fixtureRequest = new Request(origin + "/api/attachments/file/" + P0_ATTACHMENT_ID + "?post=p0-first-post&view=inline");
  const fixture = await download({ request: fixtureRequest, params: { attachmentId: P0_ATTACHMENT_ID },
    context: (await guest.createRequestContext(fixtureRequest)).context });
  expect(fixture.status).toBe(200);
  expect((await fixture.arrayBuffer()).byteLength).toBe(P0_ATTACHMENT_BYTE_SIZE);
});
