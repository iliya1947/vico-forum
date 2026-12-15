import assert from "node:assert/strict";
import { test } from "node:test";
import { RouterContextProvider } from "react-router";
import { authRuntimeContext, authSessionContext, type AuthRuntime } from "../app/auth/request-context";
import { initializeAuthContext, withAuthSessionCookies } from "../app/auth/session-context";

const guest = (path: string, init: RequestInit = {}) => new Request("https://fixture.example" + path, init);
const fakeRuntime = () => {
  let queries = 0;
  const cookies = new Headers({ "Set-Cookie": "session_cleanup=expired; Max-Age=0" });
  const runtime = { getSession: async () => { queries++; return { session: null, headers: cookies }; } } as AuthRuntime;
  return { runtime, get count() { return queries; } };
};

test("credentialless public documents and their matched data reads do not build auth runtime operations", async () => {
  const auth = fakeRuntime();
  for (const path of ["/", "/en", "/en/", "/ru", "/he", "/en/categories/help-solutions", "/ru/categories/help-solutions/",
    "/he/sign-in", "/en.data", "/en/_root.data", "/en/sign-in.data", "/en/categories/help-solutions.data"]) {
    for (const method of ["GET", "HEAD"]) {
      const context = new RouterContextProvider();
      const headers = await initializeAuthContext(context, guest(path, { method }), auth.runtime);
      assert.equal(context.get(authRuntimeContext), auth.runtime);
      assert.equal(context.get(authSessionContext), null);
      assert.deepEqual(headers.getSetCookie(), []);
    }
  }
  assert.equal(auth.count, 0);
});

test("credential headers, auth commands, protected routes, and unclassified aliases keep native lookup", async () => {
  const auth = fakeRuntime();
  const cases = [
    guest("/en", {headers:{Cookie:"better-auth.session_token=fixture"}}),
    guest("/en", {headers:{Cookie:""}}),
    guest("/en", {headers:{Authorization:"Bearer fixture"}}),
    guest("/en/categories/help-solutions", {method:"POST"}),
    guest("/api/auth/get-session"),
    guest("/api/auth/callback/google"),
    guest("/en/settings/account"),
    guest("/en/admin"),
    guest("/en/sign%2Din"),
    guest("/EN"),
  ];
  for (const request of cases) {
    const headers = await initializeAuthContext(new RouterContextProvider(), request, auth.runtime);
    const response = new Response("ok", { headers: { "Set-Cookie": "session_cleanup=endpoint" } });
    assert.deepEqual(withAuthSessionCookies(response, headers).headers.getSetCookie(),
      ["session_cleanup=expired; Max-Age=0", "session_cleanup=endpoint"]);
  }
  assert.equal(auth.count, cases.length);
});

test("existing guest email-verification aliases still ignore even ambient cookie credentials", async () => {
  const auth = fakeRuntime();
  const req = guest("/en/verify-email", { headers: { Cookie: "better-auth.session_token=fixture" } });
  const headers = await initializeAuthContext(new RouterContextProvider(), req, auth.runtime);
  assert.deepEqual(headers.getSetCookie(), []);
  assert.equal(auth.count, 0);
});
