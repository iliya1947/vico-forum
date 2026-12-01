import { beforeAll, describe, expect, it } from "vitest";
import { resolve } from "node:path";
import { createStaticHandler, matchRoutes } from "react-router";
import routeConfig from "../../routes";
import { createPreviewRouteManifest, type PreviewRouteDescriptor } from "../build/route-manifest";
import { createPreviewDataRoutes } from "../p0/route-adapter";
import { resourceResponse } from "../p0/resource-transport";
import { assertP2RawBaselineIntegrity, createP2RawBaseline } from "../p2/raw-baseline";
import { P0_TOPIC_ID } from "../p0/fixture";
import { P0_ATTACHMENT_ID } from "../p0/attachment-fixture";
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

type Flow = ReturnType<typeof createP2AuthSessionFlow>;
async function dispatch(flow: Flow, request: Request, routeId: string): Promise<Response> {
  return flow.runRequest(request, async ({ context }) => {
    try {
      const value: unknown = await handler.queryRoute(request, {
        routeId,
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
}
function post(path: string, fields: Record<string, string>): Request {
  return new Request(new URL(path, origin), {
    method: "POST", headers: { Origin: origin, "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams(fields),
  });
}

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
    const submitted = await dispatch(member, post("/en/topics/" + P0_TOPIC_ID + "/complaints", {
      kind: "topic-title", revisionId: "p0-topic-title-revision", reason: "spam",
      explanation: "Representative preview complaint", operationId,
    }), "routes/complaint-submit");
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
    const flow = createP2AuthSessionFlow(baseline, "owner");
    const hidden = await dispatch(flow, post("/en/topics/" + P0_TOPIC_ID + "?visibilityAction=1", {
      intent: "setTopicVisibility", editorActorId: baseline.ownerUserId,
      hidden: "true", expectedVisibilityVersion: "0", expectedRevisionId: "p0-topic-title-revision",
      reason: "Representative hidden content inspection",
    }), "routes/topic");
    expect(hidden.status).toBe(200);
    expect(await hidden.json()).toMatchObject({ operation: "contentVisibility", ok: true, hidden: true });
    const privatePath = "/en/admin/forum/topics/" + P0_TOPIC_ID + "/posts/p0-first-post/attachments/" + P0_ATTACHMENT_ID;
    const resource = await dispatch(flow, new Request(origin + privatePath), "routes/admin-forum-hidden-attachment");
    expect(resource.status).toBe(200);
    expect((await resource.arrayBuffer()).byteLength).toBe(baseline.attachments[0]!.byteSize);
    const publicResource = await dispatch(flow,
      new Request(origin + "/api/attachments/file/" + P0_ATTACHMENT_ID + "?post=p0-first-post"), "routes/attachment-download");
    expect(publicResource.status).toBe(404);
  });
});
