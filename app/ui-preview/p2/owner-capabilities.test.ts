import { describe, expect, it } from "vitest";
import { createP2RawBaseline, type PreviewActor } from "./raw-baseline";
import { createP2AuthSessionFlow } from "./session-context";
import { loader as profileLoader } from "../../routes/profile";
import { action as deactivateAction } from "../../routes/owner-deactivate";
import { ownerSa02MonitoringContext, ownerOverviewMonitoringContext } from "../../super-admin/request-context";
import { contentGenerationActionContext, contentGenerationAdmissionContext } from "../../localization/request-context";
import { loader as load0 } from "../../routes/super-admin";
import { loader as load1 } from "../../routes/super-admin-monitoring";
import { loader as load2 } from "../../routes/super-admin-system";
import { loader as load3 } from "../../routes/super-admin-accounts";
import { loader as load4 } from "../../routes/super-admin-security";
import { loader as load5 } from "../../routes/super-admin-forum";
import { loader as load6 } from "../../routes/super-admin-administration";
import { loader as load7 } from "../../routes/super-admin-moderation";
import { loader as load8 } from "../../routes/super-admin-notifications";
import { loader as load9 } from "../../routes/super-admin-background";
import { loader as load10 } from "../../routes/super-admin-files";
import { loader as load11 } from "../../routes/super-admin-localization";
import { loader as load12 } from "../../routes/super-admin-integrations";
import { loader as load13 } from "../../routes/super-admin-data";
import { loader as load14 } from "../../routes/super-admin-infrastructure";
import { loader as load15 } from "../../routes/super-admin-events";
import { loader as load16 } from "../../routes/super-admin-monitor-history";
const loaders = [load0, load1, load2, load3, load4, load5, load6, load7, load8, load9, load10, load11, load12, load13, load14, load15, load16] as const;
const seed = () => createP2RawBaseline(new Date("2026-11-24T10:00:00Z"));
const origin = "https://vico.test";
const page = new Request(origin + "/en/super-admin");
const params = { locale: "en", area: "forum", monitorKey: "forum.content" };
describe("P2 B14 canonical Owner capabilities", () => {
  it("retains exact Owner admission on every original monitoring route", async () => {
    for (const actor of ["guest","inactive","member","moderator","admin"] as PreviewActor[]) {
      const flow = createP2AuthSessionFlow(seed(), actor);
      const {context} = await flow.createRequestContext(page);
      for (const loader of loaders) {
        const args = {request:page,params,context};
        await expect(Promise.resolve().then(() => loader(args))).rejects.toMatchObject({
          status: actor === "guest" || actor === "inactive" ? 401 : 403,
        });
      }
      const userId = seed().actorIds.member;
      const result = await profileLoader({request:new Request(origin+"/en/users/"+userId),params:{locale:"en",userId},context});
      expect(result.data.privileged.owner).toBeUndefined();
    }
  });
  it("executes original Owner loaders and reports local fixture and unavailable external sources", async () => {
    const flow = createP2AuthSessionFlow(seed(), "owner");
    const {context} = await flow.createRequestContext(page);
    const args = {request:page,params,context};
    for (const loader of loaders) {
      const result = await loader(args);
      expect(new Headers(result.init?.headers).get("Cache-Control")).toBe("private, no-store");
    }
    const overview = await context.get(ownerOverviewMonitoringContext).readCurrent();
    expect(overview.areas).toHaveLength(13);
    expect(overview.areas.find(row=>row.area==="infrastructure")?.status).toBe("placeholder");
    expect(overview.areas.find(row=>row.area==="integrations")?.status).toBe("partial");
    expect(overview.recording).toBe("unavailable");
    expect(overview.readStatements).toBe(0);
  }, 30000);
  it("deactivates through the real action, shares the state and event, and resets with the controller", async () => {
    const base = seed(), flow = createP2AuthSessionFlow(base,"owner");
    const userId = base.actorIds.moderator, actorId = base.ownerUserId;
    const profileRequest = new Request(origin+"/en/users/"+userId);
    const profile = async () => {
      const {context} = await flow.createRequestContext(profileRequest);
      return profileLoader({request:profileRequest,params:{locale:"en",userId},context});
    };
    const operationId = "12345678-1234-4234-8234-123456789abc";
    const deactivate = async (targetId=userId, expectedActorId=actorId, requestOrigin=origin) => {
      const request = new Request(origin+"/en/users/"+targetId+"/owner/deactivate", {
        method:"POST",headers:{Origin:requestOrigin},body:new URLSearchParams({
          intent:"deactivate",expectedActorId,targetUserId:targetId,operationId,
        }),
      });
      const {context} = await flow.createRequestContext(request);
      return deactivateAction({request,params:{userId:targetId},context});
    };
    expect((await profile()).data.privileged.owner?.account).toMatchObject({status:"ready",value:{lifecycle:{status:"active"}}});
    expect((await deactivate(actorId)).status).toBe(403);
    expect((await deactivate(userId,userId)).status).toBe(409);
    expect((await deactivate(userId,actorId,"https://foreign.test")).status).toBe(403);
    const response = await deactivate();
    expect(response.status).toBe(200);
    expect(response.headers.get("Cache-Control")).toBe("private, no-store");
    const changed: unknown = await response.json();
    if (!changed || typeof changed !== "object" || !("eventId" in changed) ||
        typeof changed.eventId !== "string" || !changed.eventId) {
      throw new Error("Deactivation response lacks a retained event identity");
    }
    const eventId = changed.eventId;
    expect(changed).toMatchObject({targetUserId:userId,state:"deactivated",changed:true});
    expect(await (await deactivate()).json()).toMatchObject({changed:false,eventId});
    const result = await profile();
    expect(result.data).toMatchObject({profile:{identityKind:"deleted"},privileged:{owner:{
      account:{status:"ready",value:{lifecycle:{status:"deactivated",deactivatedByUserId:actorId}}},
      history:{status:"ready",value:{entries:expect.arrayContaining([expect.objectContaining({id:eventId,kind:"account.deactivated"})])}},
    }}});
    const {context} = await flow.createRequestContext(page);
    const sa02 = context.get(ownerSa02MonitoringContext);
    expect((await sa02.readSa02Current()).monitors.find(row=>row.key==="accounts.users")?.values).toMatchObject({activeUsers:"25",deactivatedUsers:"2"});
    const history = await sa02.readSa02History({area:"accounts",monitorKey:"accounts.users",kind:"account.deactivated"});
    expect(history.entries.filter(row=>row.id===eventId)).toHaveLength(1);
    const original = base.users.find(row=>row.identity.id===userId)!;
    expect(original.state.status).toBe("active");
    const signIn = await flow.runtime.handle(new Request(origin+"/api/auth/sign-in/email",{
      method:"POST",headers:{Origin:origin,"Content-Type":"application/json"},
      body:JSON.stringify({email:original.identity.email,password:original.credentialPassword}),
    }));
    expect(signIn.status).toBe(401);
    const reset = createP2AuthSessionFlow(base,"owner");
    const fresh = await reset.createRequestContext(profileRequest);
    expect((await profileLoader({request:profileRequest,params:{locale:"en",userId},context:fresh.context})).data.privileged.owner?.account)
      .toMatchObject({status:"ready",value:{lifecycle:{status:"active"}}});
  });
  it.each(["baseline", "generation-disabled", "admission-unavailable"] as const)(
    "reports actual generation wiring in Integrations and Overview for %s", async scenario => {
      const flow = createP2AuthSessionFlow(seed(), "owner", "existing", undefined, scenario);
      const {context} = await flow.createRequestContext(page);
      const enabled = context.get(contentGenerationActionContext).enabled;
      const admissionWired = context.get(contentGenerationAdmissionContext) !== null;
      expect(enabled).toBe(scenario !== "generation-disabled");
      expect(admissionWired).toBe(true);
      const integration = await load12({request:page,params,context});
      const translation = integration.data.state.monitors.find(row => row.key === "integrations.translation");
      expect(translation?.values).toMatchObject({
        generationEnabled: enabled, generationAdmissionWired: admissionWired,
        providerWired: false, enqueuerWired: false, consumerWired: false,
      });
      expect(integration.data.state.translation.providerExecution).toBeNull();
      const overview = await load0({request:page,params,context});
      const figures = overview.data.state.areas.find(row => row.area === "integrations")?.figures;
      for (const [field, value] of [["generationEnabled", enabled], ["providerWired", false], ["consumerWired", false]] as const) {
        expect(figures?.find(row => row.monitorKey === "integrations.translation" && row.field === field)?.value).toBe(value);
      }
    }, 30000);
  it("isolates an unavailable localization source in Overview", async () => {
    const flow = createP2AuthSessionFlow(seed(),"owner","existing",undefined,"registry-unavailable");
    const {context} = await flow.createRequestContext(page);
    const overview = await context.get(ownerOverviewMonitoringContext).readCurrent();
    expect(overview.areas.find(row=>row.area==="localization")?.status).toBe("unavailable");
    expect(overview.areas.find(row=>row.area==="forum")?.status).toBe("measured");
  });
});
