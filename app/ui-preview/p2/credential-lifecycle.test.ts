import { describe, expect, it } from "vitest";
import { createP2CredentialLifecycle } from "./credential-lifecycle";
import { createP2RawBaseline } from "./raw-baseline";
import { createP2AuthSessionFlow } from "./session-context";
import { action as authAction } from "../../routes/auth-api";
import { loader as accountLoader } from "../../routes/settings-account";

const base = createP2RawBaseline(new Date("2026-11-24T10:00:00Z"));
const member = base.users.find(row => row.identity.id === base.actorIds.member)!;
const origin = "https://preview.test";
const request = (endpoint: string, body: object) => new Request(origin + "/api/auth/" + endpoint, {
  method: "POST",
  headers: { Origin: origin, "Content-Type": "application/json" },
  body: JSON.stringify(body),
});

describe("local preview credential lifecycle", () => {
  it("keeps guest acknowledgement neutral and refuses own operations without session", async () => {
    const commits: string[] = [];
    const lifecycle = createP2CredentialLifecycle({
      current: () => null,
      byEmail: email => email === member.identity.email ? member : undefined,
      byId: id => id === member.identity.id ? member : undefined,
      verified: row => row.identity.emailVerified,
      fresh: () => false,
      commit: id => { commits.push(id); },
    });
    const known = await lifecycle.handle(request("request-password-reset", { email: member.identity.email, redirectTo: "/en" }));
    const absent = await lifecycle.handle(request("request-password-reset", { email: "missing@preview.invalid", redirectTo: "/en" }));
    expect(known?.status).toBe(200);
    expect(absent?.status).toBe(200);
    expect(await known?.json()).toEqual(await absent?.json());
    expect(await lifecycle.handle(request("request-password-create", { redirectTo: "/en" }))).toMatchObject({ status: 401 });
    expect(commits).toEqual([]);
  });
  it("keeps unknown and non-canonical paths out of the credential capability", async () => {
    const lifecycle = createP2CredentialLifecycle({
      current: () => null,
      byEmail: () => undefined,
      byId: () => undefined,
      verified: () => false,
      fresh: () => false,
      commit: () => { throw new Error("Unexpected fixture mutation"); },
    });
    expect(await lifecycle.handle(request("get-session", {}))).toBeNull();
    expect(await lifecycle.handle(new Request(origin + "/api/auth/reset-password/invalid"))).toMatchObject({status:404});
    expect(await lifecycle.handle(new Request(origin + "/api/auth/request-password-reset"))).toMatchObject({status:405});
    expect(await lifecycle.handle(request("request-password-reset", {email: "missing@preview.invalid", redirectTo: "https://foreign.test"}))).toMatchObject({status:400});
  });
});

it("commits a synthetic credential through the real Auth route and reads it in Settings", async () => {
  const flow = createP2AuthSessionFlow(base, "owner");
  const initial = (await flow.runtime.getSession(new Headers())).session!;
  const identityHeaders = {
    "x-vico-credential-user": initial.user.id,
    "x-vico-credential-session": initial.session.id,
  };
  const run = async (endpoint: string, body: object) => {
    const req = new Request(origin + "/api/auth/" + endpoint, {
      method: "POST", headers: { Origin: origin, "Content-Type": "application/json", ...identityHeaders },
      body: JSON.stringify(body),
    });
    return flow.runRequest(req, async ({context}) => authAction({request:req,context}));
  };
  expect((await run("request-password-create", {redirectTo:"/en"})).status).toBe(200);
  const proof = flow.runtime.credentialProofFor(initial.user.id, "password-create");
  expect(proof).toBeDefined();
  const value = "Synthetic-" + crypto.randomUUID();
  expect((await run("create-password", {token:proof,newPassword:value})).status).toBe(200);
  expect((await run("create-password", {token:proof,newPassword:value})).status).toBe(400);
  const req = new Request(origin + "/en/settings/account");
  const account = await flow.runRequest(req, async ({context}) =>
    accountLoader({request:req,params:{locale:"en"},context}));
  expect(account.data).toMatchObject({hasPassword:true,linkedMethods:["google","password"],sessionId:initial.session.id});
  expect(createP2AuthSessionFlow(base,"owner").runtime.previewAccounts().find(row => row.identity.id === initial.user.id)?.methods).toEqual(["google"]);
});
