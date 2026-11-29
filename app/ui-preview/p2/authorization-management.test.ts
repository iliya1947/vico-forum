import { describe, expect, it } from "vitest";
import { authorizationContext, authorizationForRequest } from "../../authorization/request-context";
import { PERMISSION_CATALOG, INITIAL_ROLE_GRANTS, type PermissionKey } from "../../authorization/catalog";
import { authSessionForRequest } from "../../auth/request-context";
import { AuthorizationNotFoundError, AuthorizationUnavailableError } from "../../../db/authorization-error";
import { action, headers, loader } from "../../routes/authorization-admin";
import { createP2RawBaseline } from "./raw-baseline";
import { createP2AuthSessionFlow } from "./session-context";
import { createP2AuthorizationReadCapability, P2AuthorizationManagementNotConfiguredError } from "./authorization-read";
import { verificationAndSignIn } from "./registration-test-support";

const origin = "https://vico.test";
const seed = () => createP2RawBaseline(new Date("2026-11-24T10:00:00Z"));
type Flow = ReturnType<typeof createP2AuthSessionFlow>;
const page = (headers?: HeadersInit) => new Request(origin + "/en/admin/authorization", { headers });
async function contextFor(flow: Flow, extra?: HeadersInit) {
  return (await flow.createRequestContext(page(extra))).context;
}
async function read(flow: Flow, extra?: HeadersInit) {
  return loader({ params: { locale: "en" }, context: await contextFor(flow, extra) });
}
const post = (path: string, body: object) => new Request(origin + "/api/auth/" + path, {
  method: "POST", headers: { Origin: origin, "Content-Type": "application/json" }, body: JSON.stringify(body),
});
const write = () => new Request(page(), {
  method: "POST", headers: { Origin: origin, "Content-Type": "application/x-www-form-urlencoded" },
  body: "intent=createRole&slug=custom-role&displayName=Custom+role",
});

describe("P2-B8b1 canonical authorization-management bulk snapshot", () => {
  it("projects all raw roles, users and overrides through the original private loader", async () => {
    const base = seed();
    const before = JSON.stringify(base);
    const flow = createP2AuthSessionFlow(base, "admin");
    const state = await read(flow);
    expect(headers()).toEqual({ "Cache-Control": "private, no-store" });
    expect(state).toMatchObject({ locale: "en", canManageElevated: false, canMutateAuthorization: false,
      access: { actorId: base.actorIds.admin, canManageAuthorization: true } });
    expect(state.permissions).toEqual(PERMISSION_CATALOG);
    expect(state.roles.map(role => role.slug)).toEqual(["admin", "moderator", "user"]);
    expect(state.roles.map(role => role.id)).toEqual(["builtin-admin", "builtin-moderator", "builtin-user"]);
    for (const role of state.roles) {
      expect(role.isSystem).toBe(true);
      expect(role.grants).toEqual([...base.roles.find(raw => raw.id === role.slug)!.grants].sort());
    }
    expect(state.users.map(user => user.id)).toEqual([
      base.actorIds.inactive, base.actorIds.admin, "sample-author", base.actorIds.member,
      base.actorIds.moderator, base.ownerUserId,
    ]);
    const cap = authorizationForRequest(await contextFor(flow));
    for (const user of state.users) {
      expect(Object.keys(user).sort()).toEqual(["authorization", "email", "explicitAssignment", "id", "name", "role"]);
      expect(user.authorization).toEqual(await cap.forUser(user.id).resolve());
      expect(user.role).toEqual(user.authorization.role);
      expect(user.explicitAssignment).toBe(user.authorization.explicitAssignment);
      expect(user.authorization.grants).toEqual(state.roles.find(role => role.id === user.role.id)!.grants);
      expect(user.name).toBe(base.users.find(raw => raw.identity.id === user.id)!.identity.name);
      expect(user.email).toBe(base.users.find(raw => raw.identity.id === user.id)!.identity.email);
    }
    expect(state.users.find(user => user.id === base.actorIds.moderator)?.authorization.overrides)
      .toEqual({ "forum.complaint.reporterIdentity.read": "deny" });
    expect(state.users.find(user => user.id === base.actorIds.member)?.authorization.overrides).toEqual({});
    const owner = state.users.find(user => user.id === base.ownerUserId)!;
    expect(owner.role.slug).toBe("user");
    expect(owner.authorization).toMatchObject({ authoritySource: "owner", grants: [...INITIAL_ROLE_GRANTS.user].sort(),
      effectivePermissions: [...PERMISSION_CATALOG].sort() });
    expect(JSON.stringify(state)).not.toMatch(/credentialPassword|p2-internal-only|Preview-Member-2026!|preview-session-|emailVerified|googleAccountId/);
    expect(JSON.stringify(base)).toBe(before);
  });

  it("keeps raw denies and default role distinct from exact Owner authority", async () => {
    const base = seed();
    const modified = {
      ...base,
      assignments: base.assignments.filter(row => row.userId !== base.actorIds.member),
      overrides: [...base.overrides,
        { userId: base.ownerUserId, permission: "access.authorization.manage" as const, effect: "deny" as const },
        { userId: base.actorIds.member, permission: "forum.reply.create" as const, effect: "deny" as const },
        { userId: base.actorIds.member, permission: "forum.topic.move" as const, effect: "allow" as const },
      ],
    };
    const result = await read(createP2AuthSessionFlow(modified, "owner"));
    expect(result).toMatchObject({ canManageElevated: true, canMutateAuthorization: true,
      access: { actorId: base.ownerUserId, canManageAuthorization: true } });
    const owner = result.users.find(user => user.id === base.ownerUserId)!;
    expect(owner.authorization.overrides).toEqual({ "access.authorization.manage": "deny" });
    expect(owner.authorization.grants).not.toContain("access.authorization.manage");
    expect(owner.authorization.effectivePermissions).toEqual([...PERMISSION_CATALOG].sort());
    const member = result.users.find(user => user.id === base.actorIds.member)!;
    expect(member.explicitAssignment).toBe(false);
    expect(member.role.slug).toBe("user");
    expect(member.authorization.overrides).toEqual({
      "forum.reply.create": "deny", "forum.topic.move": "allow",
    });
    expect(member.authorization.effectivePermissions).not.toContain("forum.reply.create");
    expect(member.authorization.effectivePermissions).toContain("forum.topic.move");
    expect(member.authorization.authoritySource).toBeUndefined();
  });

  it("authorizes the exact permission freshly, not role names or claimed actor, before reading private data", async () => {
    const base = seed();
    for (const [actor, status] of [["guest", 401], ["inactive", 401], ["member", 403], ["moderator", 403]] as const) {
      const ctx = await contextFor(createP2AuthSessionFlow(base, actor), {
        "X-Preview-Actor": "owner", Cookie: "better-auth.session_token=preview-session-owner",
      });
      const cap = authorizationForRequest(ctx);
      let reads = 0;
      ctx.set(authorizationContext, new Proxy(cap, {
        get(target, key, receiver) {
          if (key === "readManagementState") return () => { reads++; return target.readManagementState(); };
          return Reflect.get(target, key, receiver);
        },
      }));
      try {
        await loader({ params: {}, context: ctx });
        throw new Error("Unexpected private loader success");
      } catch (error) {
        expect(error).toBeInstanceOf(Response);
        if (!(error instanceof Response)) throw error;
        expect(error.status).toBe(status);
        expect(error.headers.get("Cache-Control")).toBe("private, no-store");
      }
      expect(reads).toBe(0);
    }
    const granted = { ...base, overrides: [...base.overrides, {
      userId: base.actorIds.member, permission: "access.authorization.manage" as const, effect: "allow" as const,
    }] };
    const flow = createP2AuthSessionFlow(granted, "member");
    const first = await read(flow);
    expect(first).toMatchObject({ canMutateAuthorization: false, canManageElevated: false,
      access: { actorId: base.actorIds.member, canManageAuthorization: true } });
    expect(first.access.canReadUsers).toBeUndefined();
    const denial = await action({ request: write(), context: await contextFor(flow) });
    expect(denial).toBeInstanceOf(Response);
    if (!(denial instanceof Response)) throw new Error("Expected forbidden response");
    expect(denial.status).toBe(403);
    expect(denial.headers.get("Cache-Control")).toBe("private, no-store");
    (granted.overrides.at(-1)! as { effect: string }).effect = "deny";
    await expect(read(flow)).rejects.toMatchObject({ status: 403 });
    expect(first.canMutateAuthorization).toBe(false);
  });

  it("re-reads raw state without mutating or aliasing the earlier snapshot", async () => {
    const base = seed();
    const cap = createP2AuthorizationReadCapability(base);
    const first = await cap.readManagementState();
    const raw = base.roles.find(role => role.id === "user")!;
    (raw.grants as PermissionKey[]).push("forum.topic.move");
    const next = await cap.readManagementState();
    const firstRole = first.roles.find(role => role.slug === "user")!;
    const nextRole = next.roles.find(role => role.slug === "user")!;
    expect(firstRole.grants).not.toContain("forum.topic.move");
    expect(nextRole.grants).toContain("forum.topic.move");
    expect(next.users.find(user => user.id === base.actorIds.member)?.authorization.effectivePermissions)
      .toContain("forum.topic.move");
    nextRole.grants.length = 0;
    const nextMember = next.users.find(user => user.id === base.actorIds.member)!;
    nextMember.authorization.grants.length = 0;
    nextMember.role.displayName = "Changed";
    nextMember.authorization.overrides["forum.topic.pin"] = "allow";
    const last = await cap.readManagementState();
    expect(last.roles.find(role => role.slug === "user")?.grants).toEqual([...raw.grants].sort());
    expect(last.users.find(user => user.id === base.actorIds.member)?.role.displayName).toBe("User");
    expect(last.users.find(user => user.id === base.actorIds.member)?.authorization.overrides).toEqual({});
  });

  it("includes transient email and Google accounts even when they are not the current actor, only inside their flow", async () => {
    const base = seed();
    const flow = createP2AuthSessionFlow(base, "guest", "new-account");
    const email = "new-management@preview.invalid";
    const password = "Preview-Management-2026!";
    expect((await flow.runtime.handle(post("sign-up/email", { name: "New management", email, password }))).status).toBe(200);
    expect(authSessionForRequest(await contextFor(flow))).toBeNull();
    const signupOnly = await authorizationForRequest(await contextFor(flow)).readManagementState();
    expect(signupOnly.users.find(user => user.email === email)).toMatchObject({ explicitAssignment: false,
      role: { slug: "user" } });
    await verificationAndSignIn(flow, origin, email, password);
    expect((await flow.runtime.handle(post("sign-out", {}))).status).toBe(200);
    const social = await flow.runtime.handle(post("sign-in/social", { provider: "google", callbackURL: "/en", disableRedirect: true }));
    const { url } = await social.json() as { url: string };
    expect((await flow.runtime.handle(new Request(url))).status).toBe(302);
    expect(authSessionForRequest(await contextFor(flow))?.user.id).toBe("preview-google-registered");
    expect((await flow.runtime.handle(post("sign-out", {}))).status).toBe(200);
    const member = base.users.find(user => user.identity.id === base.actorIds.member)!;
    expect((await flow.runtime.handle(post("sign-in/email", { email: member.identity.email, password: member.credentialPassword }))).status).toBe(200);
    // An explicit raw override makes this actor an authorization reader only.
    const role = base.roles.find(role => role.id === "user")!;
    const override = base.overrides as { userId: string; permission: PermissionKey; effect: "allow" | "deny" | "inherit" }[];
    override.push({ userId: base.actorIds.member, permission: "access.authorization.manage", effect: "allow" });
    const state = await read(flow);
    for (const id of ["preview-registered-1", "preview-google-registered"]) {
      const user = state.users.find(user => user.id === id)!;
      expect(user.explicitAssignment).toBe(false);
      expect(user.role.slug).toBe("user");
      expect(user.authorization.grants).toEqual([...role.grants].sort());
      expect(user.authorization.effectivePermissions).not.toContain("access.authorization.manage");
      expect(user.authorization.authoritySource).toBeUndefined();
    }
    expect(state.users).toHaveLength(base.users.length + 2);
    expect(JSON.stringify(state)).not.toContain(password);
    const independent = await read(createP2AuthSessionFlow(base, "admin"));
    expect(independent.users).toHaveLength(base.users.length);
    expect(independent.users.some(user => user.email === email)).toBe(false);
  });

  it("keeps unavailable and invariant failures distinct and all management writes unconfigured", async () => {
    const base = seed();
    const ctx = await contextFor(createP2AuthSessionFlow(base, "owner"));
    const capability = authorizationForRequest(ctx);
    await expect(action({ request: write(), context: ctx })).rejects.toBeInstanceOf(P2AuthorizationManagementNotConfiguredError);
    ctx.set(authorizationContext, new Proxy(capability, {
      get(target, key, receiver) {
        if (key === "readManagementState") return async () => { throw new AuthorizationUnavailableError(); };
        return Reflect.get(target, key, receiver);
      },
    }));
    try {
      await loader({ params: {}, context: ctx });
      throw new Error("Unexpected private loader success");
    } catch (error) {
      expect(error).toBeInstanceOf(Response);
      if (!(error instanceof Response)) throw error;
      expect(error.status).toBe(503);
      expect(error.headers.get("Cache-Control")).toBe("private, no-store");
    }
    const malformed = { ...base, roles: base.roles.filter(role => role.id !== "moderator") };
    await expect(createP2AuthorizationReadCapability(malformed).readManagementState())
      .rejects.toBeInstanceOf(AuthorizationNotFoundError);
  });
});
