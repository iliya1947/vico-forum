import { expect, it } from "vitest";
import { action as authAction, loader as authLoader } from "../../routes/auth-api";
import { loader as accountLoader } from "../../routes/settings-account";
import { createP2AuthSessionFlow } from "./session-context";
import { createP2RawBaseline } from "./raw-baseline";

const origin = "https://vico.test";
const seed = () => createP2RawBaseline(new Date("2026-11-24T10:00:00Z"));
type Flow = ReturnType<typeof createP2AuthSessionFlow>;
async function selected(flow: Flow) {
  return (await flow.runtime.getSession(new Headers())).session!;
}
async function settings(flow: Flow) {
  const request = new Request(origin+"/en/settings/account");
  return (await flow.runRequest(request,async ({context}) =>
    accountLoader({request,context,params:{locale:"en"}}))).data;
}
async function command(flow: Flow, endpoint:string, body:object, extra:Record<string,string> = {}) {
  const session = await selected(flow);
  const request = new Request(origin+"/api/auth/"+endpoint, {
    method:"POST", headers:{Origin:origin,"Content-Type":"application/json",
      "x-vico-account-user":session.user.id,"x-vico-account-session":session.session.id,
      "x-vico-link-user":session.user.id,...extra},body:JSON.stringify(body),
  });
  return flow.runRequest(request,async ({context}) => authAction({request,context}));
}
async function callback(flow:Flow,response:Response) {
  const value = await response.json() as {url:string};
  const request = new Request(value.url);
  return flow.runRequest(request,async ({context}) => authLoader({request,context}));
}

it("updates a synthetic email only after both phases and retains the same identity",async()=>{
  const base=seed(),flow=createP2AuthSessionFlow(base,"member");
  const initial=await selected(flow);
  const email="changed@preview.invalid";
  expect((await command(flow,"change-email",{newEmail:email,callbackURL:"/en"})).status).toBe(200);
  expect((await settings(flow))).toMatchObject({email:initial.user.email,pendingEmailChange:{phase:"old-address"}});
  const first=flow.runtime.emailChangeProofFor(initial.user.id);
  expect(first).toBeDefined();
  expect((await command(flow,"confirm-email-change",{token:first,callbackURL:"/en"},{"x-vico-account-user":"foreign"})).status).toBe(409);
  expect((await command(flow,"confirm-email-change",{token:first,callbackURL:"/en"})).status).toBe(200);
  expect((await settings(flow))).toMatchObject({email:initial.user.email,pendingEmailChange:{phase:"new-address"}});
  const second=flow.runtime.emailChangeProofFor(initial.user.id);
  expect(second).not.toBe(first);
  expect((await command(flow,"confirm-email-change",{token:first,callbackURL:"/en"})).status).toBe(400);
  expect((await command(flow,"confirm-email-change",{token:second,callbackURL:"/en"})).status).toBe(200);
  expect((await settings(flow))).toMatchObject({email,emailVerified:true,sessionId:initial.session.id,pendingEmailChange:null});
  expect((await selected(flow)).user).toMatchObject({id:initial.user.id,email});
  expect(base.users.find(row=>row.identity.id===initial.user.id)?.identity.email).toBe(initial.user.email);
});

it("rejects unlink of the last usable method; explicit link and unlink keep the current member",async()=>{
  const owner=createP2AuthSessionFlow(seed(),"owner");
  const ownerSettings=await settings(owner);
  expect((await command(owner,"unlink-account",{accountId:ownerSettings.googleAccountId})).status).toBe(409);
  const member=createP2AuthSessionFlow(seed(),"member");
  const initial=await selected(member);
  const body={provider:"google",callbackURL:"/en/settings/account",errorCallbackURL:"/en/settings/account?linkError=1"};
  expect((await command(member,"link-social",body,{"x-vico-link-user":"foreign"})).status).toBe(409);
  const started=await command(member,"link-social",body);
  expect(started.status).toBe(200);
  const finished=await callback(member,started);
  expect(finished.status).toBe(302);
  expect(finished.headers.get("Location")).toBe(body.callbackURL);
  const linked=await settings(member);
  expect(linked.linkedMethods).toEqual(["password","google"]);
  expect((await selected(member)).session.id).toBe(initial.session.id);
  expect((await command(member,"unlink-account",{accountId:"foreign"})).status).toBe(409);
  expect((await command(member,"unlink-account",{accountId:linked.googleAccountId})).status).toBe(200);
  expect((await settings(member)).linkedMethods).toEqual(["password"]);
});

it("keeps the account unchanged when the simulated provider denies explicit linking",async()=>{
  const flow=createP2AuthSessionFlow(seed(),"member","provider-denied");
  const before=await selected(flow);
  const response=await command(flow,"link-social",{
    provider:"google",callbackURL:"/en/settings/account",errorCallbackURL:"/en/settings/account?linkError=1",
  });
  const finished=await callback(flow,response);
  expect(finished.status).toBe(302);
  expect(finished.headers.get("Location")).toContain("linkError=1");
  expect((await settings(flow)).linkedMethods).toEqual(["password"]);
  expect((await selected(flow)).session.id).toBe(before.session.id);
});
