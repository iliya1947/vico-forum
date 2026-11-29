import { describe, expect, it } from "vitest";
import { authorizationForRequest } from "../../authorization/request-context";
import { PERMISSION_CATALOG } from "../../authorization/catalog";
import { action, loader } from "../../routes/authorization-admin";
import {
  AuthorizationForbiddenError, AuthorizationNotFoundError, InvalidAuthorizationInputError,
} from "../../../db/authorization-error";
import { BLOCK_MANAGE_PRIVILEGED_PERMISSION } from "../../../db/user-measure-authority";
import { createP2RawBaseline } from "./raw-baseline";
import { createP2AuthSessionFlow } from "./session-context";
import { P2AuthorizationManagementNotConfiguredError } from "./authorization-read";

const origin = "https://vico.test";
const url = origin + "/en/admin/authorization";
const seed = () => createP2RawBaseline(new Date("2026-11-24T10:00:00Z"));
type Flow = ReturnType<typeof createP2AuthSessionFlow>;
async function contextFor(flow: Flow, request = new Request(url)) {
  return (await flow.createRequestContext(request)).context;
}
async function capability(flow: Flow) {
  return authorizationForRequest(await contextFor(flow));
}
async function page(flow: Flow) {
  return loader({ params: { locale: "en" }, context: await contextFor(flow) });
}
async function submit(flow: Flow, fields: Record<string, string | string[]>, from: string | null = origin) {
  const form = new URLSearchParams();
  for (const [key, value] of Object.entries(fields)) {
    for (const item of Array.isArray(value) ? value : [value]) form.append(key, item);
  }
  const headers = new Headers({ "X-Preview-Actor": "owner" });
  if (from !== null) headers.set("Origin", from);
  const request = new Request(url, { method: "POST", headers, body: form });
  return action({ request, context: await contextFor(flow, request) });
}
async function success(flow: Flow, fields: Record<string, string | string[]>) {
  expect(await submit(flow, fields)).toEqual({ ok: true });
}
async function failure(flow: Flow, fields: Record<string, string | string[]>, status: number,
  error: string, from: string | null = origin) {
  const result = await submit(flow, fields, from);
  expect(result).toBeInstanceOf(Response);
  if (!(result instanceof Response)) throw new Error("expected failure response");
  expect(result.status).toBe(status);
  expect(await result.json()).toEqual({ error });
}
const postAuth = (path: string, body: object) => new Request(origin + "/api/auth/" + path, {
  method: "POST", headers: { Origin: origin, "Content-Type": "application/json" }, body: JSON.stringify(body),
});

describe("P2-B8c authorization management writers through the canonical action", () => {
  it("crosses Promise boundaries as a non-thenable capability while unknown methods fail closed", async () => {
    const base = seed();
    const flow = createP2AuthSessionFlow(base, "owner");
    const direct = authorizationForRequest(await contextFor(flow));
    expect(Reflect.get(direct, "then")).toBeUndefined();
    expect((await Promise.resolve(direct)) === direct).toBe(true);
    const returnCapability = async () => direct;
    expect((await returnCapability()) === direct).toBe(true);
    const cap = await capability(flow);
    expect(await cap.forUser(base.ownerUserId).has("access.authorization.manage")).toBe(true);
    expect(typeof cap.createCustomRole).toBe("function");
    for (const method of ["listRoles", "readRole", "listUsers", "resolveUser", "unknownMethod"]) {
      expect(() => Reflect.get(cap, method)).toThrow(P2AuthorizationManagementNotConfiguredError);
    }
  });

  it("executes all six intents with coherent fresh reads and cached resolver semantics, without changing baseline", async () => {
    const base = seed();
    const before = JSON.stringify(base);
    const flow = createP2AuthSessionFlow(base, "owner");
    const original = await page(flow);
    const memberId = base.actorIds.member;
    const oldCap = await capability(flow);
    const oldHandle = oldCap.forUser(memberId);
    const originalMember = await oldHandle.resolve();
    await success(flow, { intent: "createRole", slug: "preview-reviewer", displayName: "Preview reviewer" });
    const created = (await page(flow)).roles.find(role => role.slug === "preview-reviewer")!;
    expect(created).toMatchObject({ displayName: "Preview reviewer", isSystem: false, grants: [] });
    await success(flow, { intent: "renameRole", roleId: created.id, displayName: "Reviewed role" });
    await success(flow, { intent: "roleGrants", roleId: created.id,
      permission: ["forum.topic.pin", BLOCK_MANAGE_PRIVILEGED_PERMISSION, "forum.topic.pin"] });
    const grants = [BLOCK_MANAGE_PRIVILEGED_PERMISSION, "forum.topic.pin"].sort();
    expect((await page(flow)).roles.find(role => role.id === created.id))
      .toMatchObject({ displayName: "Reviewed role", grants });
    await success(flow, { intent: "assignRole", roleId: created.id, userId: memberId });
    const cap = await capability(flow);
    const assigned = await cap.readUserManagementState(memberId);
    expect(assigned.authorization).toMatchObject({
      explicitAssignment: true, role: { id: created.id, displayName: "Reviewed role" }, grants, effectivePermissions: grants,
    });
    expect(assigned.elevatedRoleIds).toEqual([created.id]);
    expect(assigned.roles.find(role => role.id === created.id)).toEqual({
      id: created.id, slug: "preview-reviewer", displayName: "Reviewed role", isSystem: false,
    });
    expect(await oldHandle.has("forum.topic.pin")).toBe(true);
    expect(await oldHandle.resolve()).toBe(originalMember);
    expect(originalMember.effectivePermissions).not.toContain("forum.topic.pin");
    expect(await cap.forUser(memberId).resolve()).toEqual(assigned.authorization);
    expect((await page(flow)).users.find(user => user.id === memberId)?.authorization).toEqual(assigned.authorization);
    await success(flow, { intent: "override", userId: memberId, permission: "forum.topic.pin", effect: "deny" });
    await success(flow, { intent: "override", userId: memberId, permission: "forum.reply.create", effect: "allow" });
    const changed = await (await capability(flow)).readUserManagementState(memberId);
    expect(changed.authorization.effectivePermissions).toEqual([BLOCK_MANAGE_PRIVILEGED_PERMISSION, "forum.reply.create"].sort());
    expect(await oldHandle.has("forum.topic.pin")).toBe(false);
    await success(flow, { intent: "override", userId: memberId, permission: "forum.topic.pin", effect: "inherit" });
    expect(await oldHandle.has("forum.topic.pin")).toBe(true);
    expect((await (await capability(flow)).readUserManagementState(memberId)).authorization.overrides)
      .toEqual({ "forum.reply.create": "allow" });
    await failure(flow, { intent: "deleteRole", roleId: created.id }, 409, "conflict");
    expect((await page(flow)).roles.some(role => role.id === created.id)).toBe(true);
    await success(flow, { intent: "roleGrants", roleId: created.id, permission: ["forum.topic.pin"] });
    expect(await oldHandle.has(BLOCK_MANAGE_PRIVILEGED_PERMISSION)).toBe(false);
    expect((await (await capability(flow)).readUserManagementState(memberId)).elevatedRoleIds).toEqual([]);
    await success(flow, { intent: "roleGrants", roleId: created.id, permission: grants });
    expect(await oldHandle.has(BLOCK_MANAGE_PRIVILEGED_PERMISSION)).toBe(true);
    await success(flow, { intent: "assignRole", roleId: "builtin-user", userId: memberId });
    await success(flow, { intent: "deleteRole", roleId: created.id });
    const last = await page(flow);
    expect(last.roles.some(role => role.id === created.id)).toBe(false);
    expect(last.users.find(user => user.id === memberId)?.role.id).toBe("builtin-user");
    expect((await (await capability(flow)).readUserManagementState(memberId)).elevatedRoleIds).toEqual([]);
    expect(original.roles.some(role => role.id === created.id)).toBe(false);
    expect(JSON.stringify(base)).toBe(before);
    expect(await page(createP2AuthSessionFlow(base, "owner"))).toEqual(original);
  });

  it("preserves exact Owner effective authority after raw denies, role changes and clearing built-in grants", async () => {
    const base = seed();
    const flow = createP2AuthSessionFlow(base, "owner");
    await success(flow, { intent: "roleGrants", roleId: "builtin-user", permission: [] });
    await success(flow, { intent: "override", userId: base.ownerUserId,
      permission: "access.authorization.manage", effect: "deny" });
    await success(flow, { intent: "override", userId: base.ownerUserId,
      permission: BLOCK_MANAGE_PRIVILEGED_PERMISSION, effect: "deny" });
    await success(flow, { intent: "assignRole", userId: base.ownerUserId, roleId: "builtin-moderator" });
    await success(flow, { intent: "assignRole", userId: base.ownerUserId, roleId: "builtin-user" });
    const result = await page(flow);
    const owner = result.users.find(user => user.id === base.ownerUserId)!;
    expect(result.canMutateAuthorization).toBe(true);
    expect(owner.authorization).toMatchObject({
      role: { slug: "user" }, grants: [], authoritySource: "owner",
      overrides: { "access.authorization.manage": "deny", [BLOCK_MANAGE_PRIVILEGED_PERMISSION]: "deny" },
      effectivePermissions: [...PERMISSION_CATALOG].sort(),
    });
    const cap = await capability(flow);
    expect(await cap.forUser(base.ownerUserId).has("access.authorization.manage")).toBe(true);
    expect(await cap.forUser(base.actorIds.member).has("forum.reply.create")).toBe(false);
    expect((await cap.readUserManagementState(base.ownerUserId)).authorization).toEqual(owner.authorization);
    expect(base.roles.find(role => role.id === "user")!.grants).not.toHaveLength(0);
  });

  it("rejects all six writer families for non-Owner, forged actors, guest and stale sessions including no-ops", async () => {
    const base = seed();
    const ownerId = base.ownerUserId;
    const adminId = base.actorIds.admin;
    const flow = createP2AuthSessionFlow(base, "admin");
    const first = await page(flow);
    expect(first.canMutateAuthorization).toBe(false);
    const cap = await capability(flow);
    const requests: Record<string, string | string[]>[] = [
      { intent: "createRole", slug: "forbidden-role", displayName: "Forbidden" },
      { intent: "renameRole", roleId: "builtin-admin", displayName: "Administrator" },
      { intent: "roleGrants", roleId: "builtin-admin", permission: [BLOCK_MANAGE_PRIVILEGED_PERMISSION] },
      { intent: "deleteRole", roleId: "missing" },
      { intent: "assignRole", userId: adminId, roleId: "builtin-admin" },
      { intent: "override", userId: adminId, permission: BLOCK_MANAGE_PRIVILEGED_PERMISSION, effect: "inherit" },
    ];
    for (const request of requests) await failure(flow, request, 403, "forbidden");
    for (const actor of [adminId, ownerId]) {
      const attempts = [
        () => cap.createCustomRole(actor, { slug: "forged-role", displayName: "Forged" }),
        () => cap.renameCustomRole(actor, "builtin-admin", { displayName: "Administrator" }),
        () => cap.replaceRoleGrants(actor, "builtin-admin", [BLOCK_MANAGE_PRIVILEGED_PERMISSION]),
        () => cap.deleteCustomRole(actor, "missing"),
        () => cap.assignUserRole(actor, adminId, "builtin-admin"),
        () => cap.setUserOverride(actor, adminId, BLOCK_MANAGE_PRIVILEGED_PERMISSION, null),
      ];
      for (const attempt of attempts) await expect(attempt()).rejects.toBeInstanceOf(AuthorizationForbiddenError);
    }
    expect(await page(flow)).toEqual(first);
    for (const actor of ["guest", "inactive"] as const) {
      const unauthenticated = createP2AuthSessionFlow(base, actor);
      await expect(submit(unauthenticated, requests[0]!)).rejects.toMatchObject({ status: 401 });
      await expect((await capability(unauthenticated)).createCustomRole(ownerId,
        { slug: "forged-role", displayName: "Forged" })).rejects.toBeInstanceOf(AuthorizationForbiddenError);
    }
    await expect(submit(createP2AuthSessionFlow(base, "member"), requests[0]!)).rejects.toMatchObject({ status: 403 });
    const owner = createP2AuthSessionFlow(base, "owner");
    const stale = await capability(owner);
    const original = await stale.readManagementState();
    expect((await owner.runtime.handle(postAuth("sign-out", {}))).status).toBe(200);
    await expect(stale.createCustomRole(ownerId, { slug: "stale-role", displayName: "Stale" }))
      .rejects.toBeInstanceOf(AuthorizationForbiddenError);
    expect(await stale.readManagementState()).toEqual(original);
    const guestProofContext = await contextFor(createP2AuthSessionFlow(base, "owner"),
      new Request(origin + "/en/verify-email"));
    await expect(authorizationForRequest(guestProofContext).createCustomRole(ownerId,
      { slug: "forged-role", displayName: "Forged" })).rejects.toBeInstanceOf(AuthorizationForbiddenError);
  });

  it("maps validation, conflict and missing errors with no partial state changes and enforces Origin", async () => {
    const base = seed();
    const flow = createP2AuthSessionFlow(base, "owner");
    const cap = await capability(flow);
    const initial = await page(flow);
    const create = { intent: "createRole", slug: "valid-role", displayName: "Valid" };
    await failure(flow, create, 403, "forbidden", "https://foreign.invalid");
    await failure(flow, create, 403, "forbidden", null);
    await failure(flow, { ...create, slug: "User" }, 400, "invalid");
    await failure(flow, { ...create, slug: "user" }, 400, "invalid");
    await failure(flow, { ...create, displayName: " " }, 400, "invalid");
    await failure(flow, { intent: "renameRole", roleId: "builtin-user", displayName: "User" }, 404, "notFound");
    await failure(flow, { intent: "deleteRole", roleId: "builtin-user" }, 404, "notFound");
    await failure(flow, { intent: "renameRole", roleId: "missing", displayName: "Missing" }, 404, "notFound");
    await failure(flow, { intent: "deleteRole", roleId: "missing" }, 404, "notFound");
    await failure(flow, { intent: "roleGrants", roleId: "missing", permission: ["forum.topic.pin"] }, 404, "notFound");
    await failure(flow, { intent: "roleGrants", roleId: "builtin-user",
      permission: ["forum.topic.pin", "unknown.permission"] }, 400, "invalid");
    await failure(flow, { intent: "assignRole", userId: "missing", roleId: "builtin-user" }, 404, "notFound");
    await failure(flow, { intent: "assignRole", userId: base.actorIds.member, roleId: "missing" }, 404, "notFound");
    await failure(flow, { intent: "override", userId: "missing", permission: "forum.topic.pin", effect: "allow" }, 404, "notFound");
    await failure(flow, { intent: "override", userId: base.actorIds.member, permission: "unknown.permission", effect: "allow" }, 400, "invalid");
    await failure(flow, { intent: "override", userId: base.actorIds.member, permission: "forum.topic.pin", effect: "unknown" }, 400, "invalid");
    await failure(flow, { intent: "not-configured" }, 400, "invalid");
    await expect(cap.replaceRoleGrants(base.ownerUserId, "builtin-user", "forum.topic.pin"))
      .rejects.toBeInstanceOf(InvalidAuthorizationInputError);
    await expect(cap.replaceRoleGrants(base.ownerUserId, "builtin-user", new Array(1)))
      .rejects.toBeInstanceOf(InvalidAuthorizationInputError);
    await expect(cap.setUserOverride(base.ownerUserId, base.actorIds.member, "forum.topic.pin", "inherit"))
      .rejects.toBeInstanceOf(InvalidAuthorizationInputError);
    await expect(cap.assignUserRole(base.ownerUserId, " ", "builtin-user"))
      .rejects.toBeInstanceOf(InvalidAuthorizationInputError);
    await expect(cap.deleteCustomRole(base.ownerUserId, "missing"))
      .rejects.toBeInstanceOf(AuthorizationNotFoundError);
    expect(await page(flow)).toEqual(initial);
    await success(flow, create);
    const created = await page(flow);
    await failure(flow, create, 400, "invalid");
    expect(await page(flow)).toEqual(created);
    for (const method of ["listRoles", "readRole", "listUsers", "resolveUser"]) {
      expect(() => Reflect.get(cap, method)).toThrow(P2AuthorizationManagementNotConfiguredError);
    }
  });

  it("keeps mutations scoped to the controller including transient registration targets and default assignments", async () => {
    const base = seed();
    const flow = createP2AuthSessionFlow(base, "owner");
    const independent = createP2AuthSessionFlow(base, "owner");
    const before = await page(independent);
    const email = "managed-new@preview.invalid";
    expect((await flow.runtime.handle(postAuth("sign-up/email", {
      name: "Managed newcomer", email, password: "Preview-Managed-2026!",
    }))).status).toBe(200);
    const id = (await page(flow)).users.find(user => user.email === email)!.id;
    expect((await (await capability(flow)).readUserManagementState(id)).authorization.explicitAssignment).toBe(false);
    await success(flow, { intent: "assignRole", userId: id, roleId: "builtin-user" });
    expect((await (await capability(flow)).readUserManagementState(id)).authorization.explicitAssignment).toBe(true);
    await success(flow, { intent: "assignRole", userId: id, roleId: "builtin-moderator" });
    await success(flow, { intent: "override", userId: id, permission: BLOCK_MANAGE_PRIVILEGED_PERMISSION, effect: "allow" });
    expect(await (await capability(flow)).forUser(id).has(BLOCK_MANAGE_PRIVILEGED_PERMISSION)).toBe(true);
    await failure(independent, { intent: "assignRole", userId: id, roleId: "builtin-moderator" }, 404, "notFound");
    await failure(independent, { intent: "override", userId: id, permission: BLOCK_MANAGE_PRIVILEGED_PERMISSION, effect: "allow" }, 404, "notFound");
    expect(await page(independent)).toEqual(before);
    expect(await page(createP2AuthSessionFlow(base, "owner"))).toEqual(before);
  });
});
