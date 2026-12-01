import { describe, expect, it, vi } from "vitest";
import { authMailRuntimeContext } from "../../auth/auth-mail.server";
import { authSessionForRequest } from "../../auth/request-context";
import { requestAttemptCollectorContext } from "../../observability/attempt-collector.server";
import { ownerIntegrationsMonitoringContext } from "../../super-admin/request-context";
import { action as authAction, loader as authLoader } from "../../routes/auth-api";
import { loader as systemLoader } from "../../routes/super-admin-system";
import { createP2RawBaseline } from "./raw-baseline";
import { createP2AuthSessionFlow, type P2SessionReadContext } from "./session-context";
import type { P2MailScenario } from "./request-mail";

const origin = "https://vico.test";
const seed = () => createP2RawBaseline(new Date("2026-11-24T10:00:00Z"));
const operationId = "12345678-1234-4234-8234-123456789abc";
const email = "b15@preview.invalid";
const post = (path: string, body: object) => new Request(origin + "/api/auth/" + path, {
  method: "POST", headers: { Origin: origin, "Content-Type": "application/json", "CF-Connecting-IP": "192.0.2.1" },
  body: JSON.stringify(body),
});
const signup = () => post("sign-up/email", { name: "B15 preview", email, password: "Preview-B15-2026!", callbackURL: "/ru" });
const page = () => new Request(origin + "/en/super-admin/monitoring/system");

describe("P2 B15 mail and request observation", () => {
  it.each(["disabled", "accepted", "rejected", "unavailable", "uncertain"] satisfies P2MailScenario[])(
    "uses canonical mail validation and a neutral signup result in %s", async scenario => {
      const flow = createP2AuthSessionFlow(seed(), "guest", "existing", undefined, "baseline", { mail: scenario });
      const fetchSpy = vi.spyOn(globalThis, "fetch").mockRejectedValue(new Error("Unexpected provider egress"));
      try {
        const request = signup();
        await flow.runRequest(request, async ({context}) => {
          const mail = context.get(authMailRuntimeContext);
          const send = vi.spyOn(mail, "sendAuthMail");
          const response = await authAction({request, context});
          expect(response.status).toBe(200);
          expect(await response.json()).toEqual({status:true,token:null});
          expect(authSessionForRequest(context)).toBeNull();
          const token = flow.runtime.verificationProofFor(email);
          expect(token).toBeTruthy();
          expect(send).toHaveBeenCalledTimes(1);
          const issued = send.mock.calls[0]?.[0];
          expect(issued).toMatchObject({purpose:"email-verification",recipient:email,locale:"ru"});
          const actionURL = new URL(issued!.actionURL);
          expect(actionURL.origin).toBe(origin);
          expect(actionURL.pathname).toBe("/ru/verify-email");
          expect(actionURL.searchParams.get("token")).toBe(token);
          expect(actionURL.searchParams.get("returnTo")).toBe("/ru");
          await expect(send.mock.results[0]!.value).resolves.toEqual({status:scenario});
          await expect(mail.buildActionURL({purpose:"email-verification",locale:"ru",token:"preview-test",returnTo:"https://foreign.test"})).rejects.toThrow();
          if (scenario !== "disabled") {
            expect(await mail.sendAuthMail({purpose:"email-verification",recipient:email,locale:"ru",
              operationId,actionURL:"https://foreign.test/ru/verify-email?token=proof"})).toEqual({status:"rejected"});
          }
          const state = await context.get(ownerIntegrationsMonitoringContext).readCurrent();
          expect(state.monitors.find(row=>row.key==="integrations.authentication")?.values).toMatchObject({
            mailModeRequested:scenario==="disabled"?"disabled":"fake",mailProviderParametersPresent:false,
          });
        });
        const resend = post("send-verification-email",{email,callbackURL:"/ru"});
        const before = flow.runtime.verificationProofFor(email);
        await flow.runRequest(resend, async ({context}) => {
          const send = vi.spyOn(context.get(authMailRuntimeContext),"sendAuthMail");
          const response = await authAction({request:resend,context});
          expect(await response.json()).toEqual({status:true});
          expect(send).toHaveBeenCalledTimes(1);
        });
        expect(flow.runtime.verificationProofFor(email)).not.toBe(before);
        expect(createP2AuthSessionFlow(seed(),"guest").runtime.verificationProofFor(email)).toBeUndefined();
        expect(fetchSpy).not.toHaveBeenCalled();
      } finally { fetchSpy.mockRestore(); }
    });
  it.each(["guest","inactive","member","admin"] as const)(
    "observes the original Owner refusal and finalizes even when the route throws (%s)", async actor => {
      const base=seed(),flow=createP2AuthSessionFlow(base,actor);
      const captured: { scope?: P2SessionReadContext } = {};
      const status=actor==="guest"||actor==="inactive"?401:403;
      await expect(flow.runRequest(page(), async scope=>{
        captured.scope=scope;
        return systemLoader({params:{locale:"en"},context:scope.context});
      })).rejects.toMatchObject({status});
      expect(captured.scope?.attempts()).toMatchObject({records:[{
        surface:"access",operation:"owner-guard",outcome:"denied",httpStatus:status,
        actorUserId:actor==="guest"||actor==="inactive"?null:base.actorIds[actor],networkIp:null,networkQuality:"unknown",
      }],gaps:{auth:0,access:0}});
      const collector=captured.scope?.context.get(requestAttemptCollectorContext);
      collector?.recordOwnerGuardDenied(403);
      await captured.scope?.finalize();
      expect(captured.scope?.attempts().records).toHaveLength(1);
      await flow.runRequest(page(),async fresh=>{
        expect(fresh.context.get(requestAttemptCollectorContext)).not.toBe(collector);
        expect(fresh.attempts().records).toEqual([]);
      });
    });
  it("retains canonical guest attribution, auth errors, bounded overflow gaps and one flush", async ()=>{
    const base=seed(),flow=createP2AuthSessionFlow(base,"owner");
    const verification=post("verify-email",{token:"invalid"});
    const scope=await flow.createRequestContext(verification);
    expect(authSessionForRequest(scope.context)).toBeNull();
    expect((await authAction({request:verification,context:scope.context})).status).toBe(400);
    const collector=scope.context.get(requestAttemptCollectorContext);
    if(!collector)throw new Error("Missing request collector");
    for(let n=0;n<5;n++)collector.recordHttpFailure("sign-in",401);
    collector.recordGap("access",2);
    await scope.finalize();
    expect(scope.attempts().records).toHaveLength(4);
    expect(scope.attempts().records[0]).toMatchObject({operation:"email-verification",actorUserId:null,networkIp:null});
    expect(scope.attempts().gaps).toEqual({auth:2,access:2});
    const before=scope.attempts();
    await scope.finalize();
    expect(scope.attempts()).toEqual(before);
    const wrong=post("sign-in/email",{email:"unknown@preview.invalid",password:"Wrong-password"});
    const member=createP2AuthSessionFlow(base,"member");
    const active=await member.createRequestContext(wrong);
    expect((await authAction({request:wrong,context:active.context})).status).toBe(401);
    await active.finalize();
    expect(active.attempts().records[0]).toMatchObject({operation:"sign-in",actorUserId:base.actorIds.member,networkIp:null});
  });
  it("keeps the registration-policy refusal as one canonical observation",async()=>{
    const base=seed();
    const closed={...base,domains:{...base.domains,registrationSettings:{...base.domains.registrationSettings,emailRegistrationEnabled:false}}};
    const flow=createP2AuthSessionFlow(closed,"guest");
    const request=signup(),scope=await flow.createRequestContext(request);
    expect((await authAction({request,context:scope.context})).status).toBe(403);
    await scope.finalize();
    expect(scope.attempts().records).toMatchObject([{operation:"registration-admission",actorUserId:null,directCode:"forbidden"}]);
    expect(flow.runtime.verificationProofFor(email)).toBeUndefined();
  });
  it("observes the local Google registration denial without counting the redirect as a second failure",async()=>{
    const base=seed();
    const closed={...base,domains:{...base.domains,registrationSettings:{...base.domains.registrationSettings,googleRegistrationEnabled:false}}};
    const flow=createP2AuthSessionFlow(closed,"guest","new-account");
    const start=post("sign-in/social",{provider:"google",callbackURL:"/en",errorCallbackURL:"/en/sign-up"});
    const response=await flow.runRequest(start,async({context})=>authAction({request:start,context}));
    expect(response.status).toBe(200);
    const location=response.headers.get("Location");
    if(!location)throw new Error("Missing local callback");
    const callback=new Request(location);
    const scope=await flow.createRequestContext(callback);
    const denied=await authLoader({request:callback,context:scope.context});
    expect(denied.status).toBe(302);
    expect(denied.headers.get("Location")).toContain("vico_google_registration_closed");
    await scope.finalize();
    expect(scope.attempts().records).toMatchObject([{operation:"registration-admission",actorUserId:null,directCode:"forbidden"}]);
    expect((await flow.runtime.getSession(new Headers())).session).toBeNull();
  });
});
