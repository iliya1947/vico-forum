import { describe, expect, it } from "vitest";
import { createP2CredentialLifecycle } from "./credential-lifecycle";
import { createP2RawBaseline } from "./raw-baseline";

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
