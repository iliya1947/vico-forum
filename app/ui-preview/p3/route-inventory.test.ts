import { beforeAll, describe, expect, it, vi } from "vitest";
import { resolve } from "node:path";
import { createMemoryRouter, createStaticHandler, matchRoutes, RouterContextProvider } from "react-router";
import routeConfig from "../../routes";
import { createPreviewRouteManifest, type PreviewRouteDescriptor } from "../build/route-manifest";
import { createPreviewResourceRoutes, createPreviewScreenAdapter } from "../p0/route-adapter";
import { isResourceModule } from "../p0/route-kind";
import { resourceResponse } from "../p0/resource-transport";
import { assertP2RawBaselineIntegrity, createP2RawBaseline } from "../p2/raw-baseline";
import { P0_TOPIC_ID } from "../p0/fixture";
import { P0_ATTACHMENT_ID } from "../p0/attachment-fixture";
import { createP2AuthSessionFlow } from "../p2/session-context";
import { P3_ROUTE_PROBES, P3_ACTION_INVENTORY } from "./route-inventory";
import { attachP3RequestLifecycle } from "./request-lifecycle";
import { authSessionForRequest } from "../../auth/request-context";
import { forumReaderForRequest } from "../../forum/request-context";
import { requestAttemptCollectorContext } from "../../observability/attempt-collector.server";
import { draftAttachmentReference, publishedAttachmentReference } from "../../forum/attachment-url";
import { createPreviewAttachmentUrls } from "../p0/attachment-urls";
import { createP3ResourceDownload } from "./resource-download";
import { previewScreenLinkHref } from "../p0/pages-location";
import { createPagesAddressCodec } from "../p0/pages-address";

const manifest = createPreviewRouteManifest(routeConfig, resolve(process.cwd(), "app"));
function flatten(route: PreviewRouteDescriptor): PreviewRouteDescriptor[] {
  return [route, ...(route.children ?? []).flatMap(flatten)];
}
const descriptors = flatten(manifest);
const imports = import.meta.glob<Record<string, unknown>>(["../../root.tsx", "../../routes/*.ts", "../../routes/*.tsx"]);
const modules = new Map<string, Record<string, unknown>>();
let routes: ReturnType<typeof createPreviewResourceRoutes>;
let screenAdapter: ReturnType<typeof createPreviewScreenAdapter>;
const origin = "https://vico.test";

beforeAll(async () => {
  for (const descriptor of descriptors) {
    const load = imports["../../" + descriptor.file];
    if (!load) throw new Error("P3 missing actual route import: " + descriptor.id);
    modules.set(descriptor.id, await load());
  }
  routes = createPreviewResourceRoutes(manifest, modules, true, () => origin);
  screenAdapter = createPreviewScreenAdapter(manifest, modules, true, () => origin);
}, 60_000);

type Flow = ReturnType<typeof createP2AuthSessionFlow>;
async function dispatch(flow: Flow, request: Request, routeId: string): Promise<Response> {
  const handler = createStaticHandler(attachP3RequestLifecycle(routes, flow, origin));
  try {
    const value: unknown = await handler.queryRoute(request, {
      routeId,
      requestContext: new RouterContextProvider(),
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
}

function post(path: string, fields: Record<string, string>): Request {
  return new Request(new URL(path, origin), {
    method: "POST", headers: { Origin: origin, "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams(fields),
  });
}

describe("P3 source-driven route-entry inventory", () => {
  it.each(["/en/posts/preview-review-post/edit", "/en/admin/users/p0-preview-user"])(
    "presents the real guarded navigation alias as a Pages-safe link: %s", path => {
      const codec = createPagesAddressCodec(new URL(origin + "/project/"), {
        actor: "p0-preview-user", scenario: "default", initialPath: "/en",
      });
      const href = previewScreenLinkHref(path, new URL(origin + "/en"), screenAdapter.routes, codec.href);
      expect(new URL(href, origin).pathname).toBe("/project/");
      expect(codec.fromUrl(new URL(href, origin))).toBe(path);
      const file = "/api/attachments/file/" + P0_ATTACHMENT_ID + "?post=p0-first-post";
      expect(previewScreenLinkHref(file, new URL(origin + "/en"), screenAdapter.routes, codec.href)).toBe(file);
    },
  );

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

  it("inventories every actual action and clientAction export exactly once", () => {
    const actionIds = descriptors.filter(row => typeof modules.get(row.id)?.action === "function").map(row => row.id);
    const clientActionIds = descriptors.filter(row => typeof modules.get(row.id)?.clientAction === "function").map(row => row.id);
    expect(P3_ACTION_INVENTORY.map(row => row.id).sort()).toEqual(actionIds.sort());
    expect(P3_ACTION_INVENTORY.filter(row => row.clientAction).map(row => row.id).sort()).toEqual(clientActionIds.sort());
    for (const row of P3_ACTION_INVENTORY) {
      expect(row.commands.length, row.id).toBeGreaterThan(0);
      expect(new Set(row.commands).size, row.id).toBe(row.commands.length);
      expect(row.evidence.trim(), row.id).not.toBe("");
    }
  });

  it("normalizes every actual action-only route at the opted-in Data Router boundary", () => {
    const actionOnly = descriptors.filter(row => {
      const module = modules.get(row.id);
      return module !== undefined && typeof module.action === "function" && isResourceModule(module);
    }).map(row => row.id).sort();
    expect(actionOnly).toEqual([
      "routes/api", "routes/attachment-upload", "routes/auth-api",
      "routes/complaint-activity", "routes/complaint-submit",
      "routes/owner-deactivate", "routes/presence",
    ]);
    for (const id of actionOnly) {
      const probe = P3_ROUTE_PROBES.find(row => row.id === id)!;
      const match = matchRoutes(routes, new URL(probe.path, origin).pathname)?.find(row => row.route.id === id);
      expect(match?.route.Component, id).toBeUndefined();
      expect(match?.route.action, id).toBeTypeOf("function");
      expect(match?.route.action, id).not.toBe(modules.get(id)?.action);
    }
  });

  it("refuses an unknown API mutation in the original catch-all action", async () => {
    const flow = createP2AuthSessionFlow(createP2RawBaseline(new Date()), "member");
    const result = await dispatch(flow, post("/api/p3-unknown", { intent: "unknown" }), "routes/api");
    expect(result.status).toBe(404);
  });

  it.each(P3_ROUTE_PROBES)("$id — $actor $path → $expectedStatus", async probe => {
    const flow = createP2AuthSessionFlow(createP2RawBaseline(new Date()), probe.actor);
    const request = new Request(new URL(probe.path, origin), {
      headers: { "Accept-Language": "en", ...probe.headers },
    });
    const result = await dispatch(flow, request, probe.target ?? probe.id);
    expect(result.status, probe.id).toBe(probe.expectedStatus);
    if (probe.location) expect(result.headers.get("Location")).toBe(probe.location);
    if (probe.mime) expect(result.headers.get("Content-Type")).toBe(probe.mime);
    if (probe.mime) expect((await result.arrayBuffer()).byteLength).toBeGreaterThan(0);
  });

  it("uses the same resource routes for a successful complaint, activity heartbeat and presence heartbeat", async () => {
    const baseline = createP2RawBaseline(new Date());
    const member = createP2AuthSessionFlow(baseline, "member");
    const operationId = crypto.randomUUID();
    const complaintPath = "/en/topics/" + P0_TOPIC_ID + "/complaints";
    const fields = {
      kind: "topic-title", revisionId: "p0-topic-title-revision", reason: "spam",
      explanation: "Representative preview complaint", operationId,
    };
    const request = (suppliedOrigin?: string) => new Request("http://localhost" + complaintPath, {
      method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded",
        ...(suppliedOrigin === undefined ? {} : { Origin: suppliedOrigin }) },
      body: new URLSearchParams(fields),
    });
    // The Data Router's local origin is not authoritative, but an explicitly
    // foreign Origin must still fail the real handler's unchanged guard.
    const foreign = await dispatch(member, request("https://foreign.test"), "routes/complaint-submit");
    expect(foreign.status).toBe(403);
    expect(await foreign.json()).toEqual({ error: "forbidden" });
    const submitted = await dispatch(member, request(), "routes/complaint-submit");
    expect(submitted.status).toBe(200);
    expect(await submitted.json()).toMatchObject({ ok: true, operationId });
    const owner = createP2AuthSessionFlow(baseline, "owner");
    const activity = await dispatch(owner, post("/en/attention/complaints/preview-case-open/activity", {
      active: "true",
    }), "routes/complaint-activity");
    expect(activity.status).toBe(204);
    expect(await activity.text()).toBe("");
    const presence = await dispatch(member, post("/en/presence", {
      intent: "heartbeat", expectedUserId: baseline.actorIds.member,
    }), "routes/presence");
    expect(presence.status).toBe(204);
  });

  it("uses canonical Owner deactivation and rereads the resulting account state", async () => {
    const baseline = createP2RawBaseline(new Date());
    const flow = createP2AuthSessionFlow(baseline, "owner");
    const targetUserId = baseline.actorIds.member;
    const response = await dispatch(flow, post("/en/users/" + targetUserId + "/owner/deactivate", {
      intent: "deactivate", expectedActorId: baseline.ownerUserId, targetUserId,
      operationId: crypto.randomUUID(),
    }), "routes/owner-deactivate");
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ targetUserId, state: "deactivated", changed: true });
    expect(flow.runtime.previewAccounts().find(row => row.identity.id === targetUserId)?.state.status).toBe("deactivated");
    const profile = await dispatch(flow, new Request(origin + "/en/users/" + targetUserId), "routes/profile");
    expect(profile.status).toBe(200);
    expect(await profile.json()).toMatchObject({ profile: { id: targetUserId, identityKind: "deleted" } });
  });

  it("can open an active user's own measure instead of just proving the foreign denial", async () => {
    const baseline = createP2RawBaseline(new Date());
    const own = { ...baseline.domains.measures[0]!, id: "ba0869ee-a2a4-4f6a-b133-197e5ae62f3b",
      targetUserId: baseline.actorIds.member };
    const scenario = { ...baseline, domains: { ...baseline.domains, measures: [...baseline.domains.measures, own] } };
    assertP2RawBaselineIntegrity(scenario);
    const flow = createP2AuthSessionFlow(scenario, "member");
    const result = await dispatch(flow, new Request(origin + "/en/account/measures/" + own.id), "routes/account-measure");
    expect(result.status).toBe(200);
    expect(await result.json()).toMatchObject({ measure: { id: own.id } });
  });

  it("uses canonical visibility POST to open the private hidden-attachment resource", async () => {
    const baseline = createP2RawBaseline(new Date());
    const topicPath = "/en/topics/" + P0_TOPIC_ID;
    const fields = {
      intent: "setTopicVisibility", editorActorId: baseline.ownerUserId,
      hidden: "true", expectedVisibilityVersion: "0", expectedRevisionId: "p0-topic-title-revision",
      reason: "Representative hidden content inspection",
    };
    // Direct HTTP/resource dispatch runs only the real server action. The
    // screen's clientAction owns the subsequent navigation to inspection.
    const serverOnly = await dispatch(createP2AuthSessionFlow(baseline, "owner"),
      post(topicPath + "?visibilityAction=1", fields), "routes/topic");
    expect(serverOnly.status).toBe(200);
    expect(serverOnly.headers.get("Location")).toBeNull();
    expect(await serverOnly.json()).toMatchObject({
      operation: "contentVisibility", ok: true, target: "topic", topicId: P0_TOPIC_ID, hidden: true,
    });

    const flow = createP2AuthSessionFlow(baseline, "owner");
    const router = createMemoryRouter(attachP3RequestLifecycle(screenAdapter.routes, flow, origin), {
      dataStrategy: screenAdapter.dataStrategy, initialEntries: [topicPath],
      getContext: () => new RouterContextProvider(),
    });
    try {
      await vi.waitFor(() => {
        expect(router.state.initialized).toBe(true);
        expect(router.state.errors).toBeNull();
      }, { timeout: 10_000 });
      const formData = new FormData();
      for (const [key, value] of Object.entries(fields)) formData.set(key, value);
      await router.navigate(topicPath + "?visibilityAction=1", { formMethod: "post", formData });
      expect(router.state.navigation.state).toBe("idle");
      expect(router.state.errors).toBeNull();
      expect(router.state.location.pathname).toBe("/en/admin/forum/topics/" + P0_TOPIC_ID + "/inspect");
      expect(router.state.historyAction).toBe("REPLACE");
      const privatePath = "/en/admin/forum/topics/" + P0_TOPIC_ID + "/posts/p0-first-post/attachments/" + P0_ATTACHMENT_ID;
      const resource = await dispatch(flow, new Request(origin + privatePath), "routes/admin-forum-hidden-attachment");
      expect(resource.status).toBe(200);
      expect((await resource.arrayBuffer()).byteLength).toBe(baseline.attachments[0]!.byteSize);
      const publicResource = await dispatch(flow,
        new Request(origin + "/api/attachments/file/" + P0_ATTACHMENT_ID + "?post=p0-first-post"), "routes/attachment-download");
      expect(publicResource.status).toBe(404);
    } finally { router.dispose(); }
  }, 30_000);

  it("shares one P2 controller across screen navigation, HTTP sign-out and fresh protected revalidation", async () => {
    const flow = createP2AuthSessionFlow(createP2RawBaseline(new Date()), "member");
    const contexts: RouterContextProvider[] = [];
    const scopes: Awaited<ReturnType<Flow["createRequestContext"]>>[] = [];
    const original = flow.createRequestContext;
    const initialize = vi.spyOn(flow, "createRequestContext").mockImplementation(async (request, supplied) => {
      const scope = await original(request, supplied);
      expect(scope.context).toBe(supplied);
      contexts.push(scope.context);
      scopes.push(scope);
      vi.spyOn(scope, "finalize");
      return scope;
    });
    const router = createMemoryRouter(attachP3RequestLifecycle(screenAdapter.routes, flow, origin), {
      dataStrategy: screenAdapter.dataStrategy,
      initialEntries: ["/en"],
      getContext: () => new RouterContextProvider(),
    });
    try {
      await vi.waitFor(() => expect(router.state.initialized).toBe(true), { timeout: 10_000 });
      await router.navigate("/en/settings");
      expect(router.state.errors).toBeNull();
      expect(authSessionForRequest(contexts.at(-1)!)?.user.id).toBe("p0-preview-user");
      const response = await dispatch(flow, new Request(origin + "/api/auth/sign-out", {
        method: "POST", headers: { Origin: origin, "Content-Type": "application/json" }, body: "{}",
      }), "routes/auth-api");
      expect(response.status).toBe(200);
      await router.navigate("/en/notifications");
      expect(router.state.errors).not.toBeNull();
      expect(authSessionForRequest(contexts.at(-1)!)).toBeNull();
      expect(contexts.length).toBeGreaterThanOrEqual(4);
      for (const scope of scopes) {
        expect(scope.finalize).toHaveBeenCalledTimes(1);
      }
      const collectors = scopes.map(scope => scope.context.get(requestAttemptCollectorContext));
      expect(new Set(collectors).size).toBe(collectors.length);
    } finally { router.dispose(); initialize.mockRestore(); }
  }, 30_000);

  it("uses current admitted draft and published bytes for Blob presentation, not a frozen P0 list", async () => {
    const baseline = createP2RawBaseline(new Date());
    const flow = createP2AuthSessionFlow(baseline, "member");
    const created: Blob[] = [];
    const revokeObjectURL = vi.fn();
    const urls = createPreviewAttachmentUrls(flow.readAttachmentAsset, {
      createObjectURL: blob => {
        if (!("size" in blob)) throw new Error("Expected a Blob, not a MediaSource");
        created.push(blob); return "blob:preview/" + created.length;
      },
      revokeObjectURL,
    });
    const published = publishedAttachmentReference("p0-first-post", P0_ATTACHMENT_ID);
    const publicBytes = flow.readAttachmentAsset(published);
    expect(publicBytes?.bytes.length).toBe(baseline.attachments[0]!.byteSize);
    const image = urls.resolve(published, "inline");
    expect(image).toBe(urls.resolve(published, "inline"));
    expect(created[0]?.type).toBe("image/png");
    const operationId = crypto.randomUUID(), attachmentId = crypto.randomUUID();
    const contextKey = "topic:" + P0_TOPIC_ID + ":reply";
    const headers = {
      Origin: origin, "Content-Type": "text/plain",
      "X-Vico-Editor-Context": encodeURIComponent(contextKey),
      "X-Vico-Operation-Id": operationId,
      "X-Vico-Attachment-Id": attachmentId,
      "X-Vico-Attachment-Name": "p3-notes.txt", "X-Vico-Attachment-Size": "5",
    };
    const draft = draftAttachmentReference(operationId, contextKey, attachmentId);
    expect(urls.resolveIfAvailable(draft, "text")).toBeNull();
    const upload = await dispatch(flow, new Request(origin + "/api/attachments", {
      method: "POST", headers, body: "hello",
    }), "routes/attachment-upload");
    expect(upload.status).toBe(201);
    expect(new TextDecoder().decode(flow.readAttachmentAsset(draft)?.bytes)).toBe("hello");
    const text = urls.resolve(draft, "text");
    expect(text).not.toBe(image);
    expect(created[1]?.type).toBe("text/plain; charset=utf-8");
    const assetDelete = await dispatch(flow, new Request(origin + "/api/attachments", {
      method: "DELETE", headers,
    }), "routes/attachment-upload");
    expect(assetDelete.status).toBe(405);
    expect(urls.resolveIfAvailable(draft, "text")).toBe(text);
    const cancellation = await dispatch(flow, new Request(origin + "/api/attachments", {
      method: "DELETE", headers: { Origin: origin, "X-Vico-Editor-Context": encodeURIComponent(contextKey),
        "X-Vico-Operation-Id": operationId },
    }), "routes/attachment-upload");
    expect(cancellation.status).toBe(200);
    expect(urls.resolveIfAvailable(draft, "text")).toBeNull();
    const fresh = createP2AuthSessionFlow(baseline, "member");
    expect(fresh.readAttachmentAsset(draft)).toBeNull();
    expect(fresh.readAttachmentAsset(published)?.bytes).toEqual(publicBytes?.bytes);
    urls.dispose();
    expect(revokeObjectURL).toHaveBeenCalledTimes(2);
  });

  it.each(["bucket-unavailable", "storage-unavailable"] as const)("does not fabricate native bytes in %s", async attachments => {
    const flow = createP2AuthSessionFlow(createP2RawBaseline(new Date()), "member", "existing", undefined, "baseline", { attachments });
    const reference = publishedAttachmentReference("p0-first-post", P0_ATTACHMENT_ID);
    expect(flow.readAttachmentAsset(reference)).toBeNull();
    const result = await dispatch(flow, new Request(origin + "/api/attachments/file/" + P0_ATTACHMENT_ID + "?post=p0-first-post"), "routes/attachment-download");
    expect(result.status).toBe(503);
  });

  it.each([
    { path: "/en/attention/complaints/preview-case-resolved/evidence/" + P0_ATTACHMENT_ID,
      routeId: "routes/complaint-review-evidence" },
    { path: "/en/attention/complaints/preview-case-resolved/appeals/preview-case-appeal/evidence/" + P0_ATTACHMENT_ID,
      routeId: "routes/complaint-appeal-evidence" },
  ])("downloads the actual guarded bytes, refusing guest/member/unavailable resource $routeId", async ({path,routeId}) => {
    const baseline = createP2RawBaseline(new Date());
    const asset = baseline.attachments.find(row => row.id === P0_ATTACHMENT_ID)!;
    const payload = baseline.domains.attachmentPayloads.find(row => row.attachmentId === asset.id)!;
    for (const actor of ["owner","member","guest"] as const) {
      const flow = createP2AuthSessionFlow(baseline,actor);
      const blobs: Blob[] = [];
      const save = vi.fn(), revokeObjectURL = vi.fn();
      const download = createP3ResourceDownload(origin,{
        fetch: (input,init) => dispatch(flow,new Request(input,init),routeId),
        createObjectURL: blob => {
          if (!("size" in blob)) throw new Error("Expected a Blob, not a MediaSource");
          blobs.push(blob);return "blob:fixture";
        },
        revokeObjectURL,save,
      },async () => {
        const {session} = await flow.runtime.getSession(new Headers());
        return session ? () => flow.runtime.isCurrentAuthorizationSession(session) : null;
      });
      try {
        const admitted = await dispatch(flow,new Request(origin+path),routeId);
        expect(admitted.status).toBe(actor==="owner"?200:actor==="member"?403:401);
        if (actor==="owner") await admitted.arrayBuffer();
        const success = await download.download(path,asset.fileName,new AbortController().signal);
        expect(success).toBe(actor==="owner");
        if(actor==="owner") {
          expect(save).toHaveBeenCalledExactlyOnceWith("blob:fixture",asset.fileName);
          expect(blobs[0]?.type).toBe("application/octet-stream");
          expect(new Uint8Array(await blobs[0]!.arrayBuffer()))
            .toEqual(Uint8Array.from(atob(payload.bytesBase64),ch=>ch.charCodeAt(0)));
        } else {
          expect(save).not.toHaveBeenCalled();
          expect(blobs).toEqual([]);
        }
      } finally { download.dispose(); }
      expect(revokeObjectURL).toHaveBeenCalledTimes(actor==="owner"?1:0);
    }
    const fault = createP2AuthSessionFlow(baseline,"owner","existing",undefined,"baseline",{attachments:"bucket-unavailable"});
    const unavailable = await dispatch(fault,new Request(origin+path),routeId);
    expect(unavailable.status).toBe(503);
  });

  it("discards an admitted binary response when the initiating preview session has changed", async () => {
    let generation = {};
    const originalGeneration = generation;
    const save = vi.fn(), createObjectURL = vi.fn(()=> "blob:fixture");
    const download = createP3ResourceDownload(origin,{
      fetch: async () => {
        generation = {};
        return new Response(new Uint8Array([1,2,3]),{headers:{
          "Content-Type":"application/octet-stream","Content-Disposition":'attachment; filename="fixture.txt"',
        }});
      },
      createObjectURL, revokeObjectURL: vi.fn(),save,
    },async()=>()=>generation===originalGeneration);
    try {
      expect(await download.download("/en/fixture","fixture.txt",new AbortController().signal)).toBe(false);
      expect(save).not.toHaveBeenCalled();
      expect(createObjectURL).not.toHaveBeenCalled();
    } finally {download.dispose();}
  });

  it("exercises the direct topic rejection branches independently of the Attention queue forms", async () => {
    const baseline = createP2RawBaseline(new Date());
    const flow = createP2AuthSessionFlow(baseline, "moderator");
    const member = baseline.users.find(row => row.identity.id === baseline.actorIds.member)!;
    const moderator = baseline.users.find(row => row.identity.id === baseline.actorIds.moderator)!;
    const path = "/en/topics/preview-help-open";
    async function switchTo(user: typeof member) {
      const auth = (endpoint: string, body: object) => dispatch(flow, new Request(origin + "/api/auth/" + endpoint, {
        method: "POST", headers: { Origin: origin, "Content-Type": "application/json" }, body: JSON.stringify(body),
      }), "routes/auth-api");
      expect((await auth("sign-out", {})).status).toBe(200);
      expect((await auth("sign-in/email", {email: user.identity.email, password: user.credentialPassword})).status).toBe(200);
      expect((await flow.runtime.getSession(new Headers())).session?.user.id).toBe(user.identity.id);
    }
    const submit = (actor: string, intent: string, fields: Record<string,string> = {}) =>
      dispatch(flow, post(path, {intent, editorActorId:actor, inlineQuickAction:"1", ...fields}), "routes/topic");
    const reader = async <T>(read: (reader: ReturnType<typeof forumReaderForRequest>) => Promise<T>) =>
      flow.runRequest(new Request(origin + path), async ({context}) => read(forumReaderForRequest(context)));
    await switchTo(member);
    const signalResponse = await submit(member.identity.id, "submitHelpSignal", {kind:"needs-details",explanation:"P3 direct rejection"});
    expect(signalResponse.status).toBe(200);
    const signal = (await reader(r => r.readHelpAttentionCases("needs-details", {signalKinds:["needs-details"],appeals:false}))).cases[0]!;
    expect(signal.topicId).toBe("preview-help-open");
    await switchTo(moderator);
    expect((await submit(moderator.identity.id,"rejectHelpSignal",{signalId:signal.id})).status).toBe(200);
    expect((await reader(r => r.readHelpSignal(signal.id)))?.status).toBe("rejected");
    expect((await submit(moderator.identity.id,"rejectHelpSignal",{signalId:signal.id})).status).toBe(409);
    expect((await submit(moderator.identity.id,"confirmHelpDuplicate",{originalTopicId:"preview-help-solved"})).status).toBe(200);
    const relationship = (await reader(r => r.readTopicPage("preview-help-open")))!.duplicateRelationshipId!;
    await switchTo(member);
    expect((await submit(member.identity.id,"appealHelpDuplicate",{expectedRelationshipId:relationship,explanation:"P3 distinct question"})).status).toBe(200);
    const appeal = (await reader(r => r.readPendingHelpDuplicateAppeal("preview-help-open")))!;
    await switchTo(moderator);
    expect((await submit(moderator.identity.id,"rejectHelpDuplicateAppeal",{expectedAppealId:appeal.id})).status).toBe(200);
    expect(await reader(r => r.readPendingHelpDuplicateAppeal("preview-help-open"))).toBeUndefined();
    expect((await reader(r => r.readTopicPage("preview-help-open")))?.duplicateOf?.id).toBe("preview-help-solved");
  });
});
