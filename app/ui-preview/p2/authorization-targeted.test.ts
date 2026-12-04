import { describe, expect, it } from "vitest";
import { authorizationContext, authorizationForRequest } from "../../authorization/request-context";
import { PERMISSION_CATALOG, type PermissionKey } from "../../authorization/catalog";
import { authSessionForRequest } from "../../auth/request-context";
import { forumReaderContext, forumReaderForRequest } from "../../forum/request-context";
import { readProfilePrivilegedSections } from "../../profile/sections.server";
import { loader as profileLoader } from "../../routes/profile";
import { userMeasureContext, type UserMeasureCapability } from "../../measures/request-context";
import { ownerProfileContext } from "../../profile/request-context";
import type { ForumReader } from "../../../db/forum-repository";
import {
  AuthorizationNotFoundError, AuthorizationUnavailableError, InvalidAuthorizationInputError,
} from "../../../db/authorization-error";
import { BLOCK_MANAGE_PRIVILEGED_PERMISSION } from "../../../db/user-measure-authority";
import { UserMeasuresUnavailableError } from "../../../db/user-measures-error";
import { OwnerProfileUnavailableError } from "../../../db/owner-profile-errors";
import { createP2RawBaseline, type PreviewActor } from "./raw-baseline";
import { createP2AuthSessionFlow } from "./session-context";
import { createP2AuthorizationReadCapability } from "./authorization-read";

const origin = "https://vico.test";
const seed = () => createP2RawBaseline(new Date("2026-11-24T10:00:00Z"));
type Flow = ReturnType<typeof createP2AuthSessionFlow>;
const profileRequest = (id: string, headers?: HeadersInit) =>
  new Request(origin + "/en/users/" + encodeURIComponent(id), { headers });
async function contextFor(flow: Flow, id: string, headers?: HeadersInit) {
  return (await flow.createRequestContext(profileRequest(id, headers))).context;
}
const post = (path: string, body: object) => new Request(origin + "/api/auth/" + path, {
  method: "POST", headers: { Origin: origin, "Content-Type": "application/json" }, body: JSON.stringify(body),
});

describe("P2-B8b2 targeted authorization management read", () => {
  it("returns only the target authorization, role choices and raw elevated-role IDs, consistent with bulk and resolver reads", async () => {
    const base = seed();
    const before = JSON.stringify(base);
    const capability = createP2AuthorizationReadCapability(base);
    const bulk = await capability.readManagementState();
    for (const raw of base.users) {
      const id = raw.identity.id;
      const target = await capability.readUserManagementState(id);
      expect(Object.keys(target).sort()).toEqual(["authorization", "elevatedRoleIds", "roles", "userId"]);
      expect(target.userId).toBe(id);
      expect(target.authorization).toEqual(await capability.forUser(id).resolve());
      expect(target.authorization).toEqual(bulk.users.find(user => user.id === id)!.authorization);
      expect(target.roles).toEqual(bulk.roles.map(({ id, slug, displayName, isSystem }) => ({ id, slug, displayName, isSystem })));
      for (const role of target.roles) {
        expect(Object.keys(role).sort()).toEqual(["displayName", "id", "isSystem", "slug"]);
      }
      expect(target.elevatedRoleIds).toEqual([]);
      expect(JSON.stringify(target)).not.toMatch(/"email"|"users"|"credentialPassword"|"session"|@preview\.invalid|p2-internal-only/);
    }
    expect(JSON.stringify(base)).toBe(before);
  });

  it("keeps default assignment, raw overrides and exact Owner projection separate from elevated role choices", async () => {
    const base = seed();
    const modified = {
      ...base,
      assignments: base.assignments.filter(row => row.userId !== base.actorIds.member),
      roles: base.roles.map(role => role.id === "moderator"
        ? { ...role, grants: [...role.grants, BLOCK_MANAGE_PRIVILEGED_PERMISSION] } : role),
      overrides: [...base.overrides,
        { userId: base.actorIds.member, permission: BLOCK_MANAGE_PRIVILEGED_PERMISSION, effect: "allow" as const },
        { userId: base.actorIds.member, permission: "forum.reply.create" as const, effect: "deny" as const },
        { userId: base.actorIds.moderator, permission: BLOCK_MANAGE_PRIVILEGED_PERMISSION, effect: "deny" as const },
        { userId: base.ownerUserId, permission: "access.authorization.manage" as const, effect: "deny" as const },
      ],
    };
    const cap = createP2AuthorizationReadCapability(modified);
    const member = await cap.readUserManagementState(base.actorIds.member);
    expect(member.authorization).toMatchObject({
      explicitAssignment: false, role: { slug: "user" },
      overrides: { [BLOCK_MANAGE_PRIVILEGED_PERMISSION]: "allow", "forum.reply.create": "deny" },
    });
    expect(member.authorization.effectivePermissions).toContain(BLOCK_MANAGE_PRIVILEGED_PERMISSION);
    expect(member.authorization.effectivePermissions).not.toContain("forum.reply.create");
    expect(member.elevatedRoleIds).toEqual(["builtin-moderator"]);
    const moderator = await cap.readUserManagementState(base.actorIds.moderator);
    expect(moderator.authorization.effectivePermissions).not.toContain(BLOCK_MANAGE_PRIVILEGED_PERMISSION);
    expect(moderator.elevatedRoleIds).toEqual(["builtin-moderator"]);
    const owner = await cap.readUserManagementState(base.ownerUserId);
    expect(owner.authorization).toMatchObject({
      role: { slug: "user" }, authoritySource: "owner", overrides: { "access.authorization.manage": "deny" },
      effectivePermissions: [...PERMISSION_CATALOG].sort(),
    });
    expect(owner.authorization.grants).not.toContain("access.authorization.manage");
    expect(owner.elevatedRoleIds).toEqual(["builtin-moderator"]);
  });

  it("returns typed errors for blank, invalid, unknown and missing-role targets instead of empty snapshots", async () => {
    const base = seed();
    const cap = createP2AuthorizationReadCapability(base);
    for (const invalid of ["", " \t ", null as unknown as string, 42 as unknown as string]) {
      await expect(cap.readUserManagementState(invalid)).rejects.toBeInstanceOf(InvalidAuthorizationInputError);
    }
    for (const missing of ["not-registered", " " + base.ownerUserId]) {
      await expect(cap.readUserManagementState(missing)).rejects.toBeInstanceOf(AuthorizationNotFoundError);
    }
    const malformed = { ...base, roles: base.roles.filter(role => role.id !== "moderator") };
    await expect(createP2AuthorizationReadCapability(malformed).readUserManagementState(base.actorIds.moderator))
      .rejects.toBeInstanceOf(AuthorizationNotFoundError);
  });

  it("takes fresh independent snapshots of choices, grants, overrides and elevated IDs", async () => {
    const base = seed();
    const cap = createP2AuthorizationReadCapability(base);
    const first = await cap.readUserManagementState(base.actorIds.member);
    const userRole = base.roles.find(role => role.id === "user")!;
    (userRole.grants as PermissionKey[]).push(BLOCK_MANAGE_PRIVILEGED_PERMISSION);
    const second = await cap.readUserManagementState(base.actorIds.member);
    expect(first.elevatedRoleIds).toEqual([]);
    expect(first.authorization.grants).not.toContain(BLOCK_MANAGE_PRIVILEGED_PERMISSION);
    expect(second.elevatedRoleIds).toEqual(["builtin-user"]);
    expect(second.authorization.grants).toContain(BLOCK_MANAGE_PRIVILEGED_PERMISSION);
    second.roles[0]!.displayName = "Changed";
    second.authorization.role.displayName = "Changed target";
    second.authorization.grants.length = 0;
    second.authorization.effectivePermissions.length = 0;
    second.authorization.overrides["forum.topic.pin"] = "allow";
    second.elevatedRoleIds!.length = 0;
    const third = await cap.readUserManagementState(base.actorIds.member);
    expect(third.roles[0]?.displayName).toBe("Administrator");
    expect(third.authorization.role.displayName).toBe("User");
    expect(third.authorization.grants).toEqual([...userRole.grants].sort());
    expect(third.authorization.effectivePermissions).toContain(BLOCK_MANAGE_PRIVILEGED_PERMISSION);
    expect(third.authorization.overrides).toEqual({});
    expect(third.elevatedRoleIds).toEqual(["builtin-user"]);
  });

  it("resolves email and Google transient targets after sign-out only in their owning controller", async () => {
    const base = seed();
    const flow = createP2AuthSessionFlow(base, "guest", "new-account");
    expect((await flow.runtime.handle(post("sign-up/email", {
      name: "Target newcomer", email: "target-new@preview.invalid", password: "Preview-Target-2026!",
    }))).status).toBe(200);
    expect(authSessionForRequest(await contextFor(flow, "preview-registered-1"))).toBeNull();
    const social = await flow.runtime.handle(post("sign-in/social", {
      provider: "google", callbackURL: "/en", disableRedirect: true,
    }));
    const { url } = await social.json() as { url: string };
    expect((await flow.runtime.handle(new Request(url))).status).toBe(302);
    expect((await flow.runtime.handle(post("sign-out", {}))).status).toBe(200);
    const current = await contextFor(flow, base.actorIds.member);
    expect(authSessionForRequest(current)).toBeNull();
    const cap = authorizationForRequest(current);
    const other = authorizationForRequest(await contextFor(createP2AuthSessionFlow(base, "admin"), base.actorIds.member));
    const bulk = await cap.readManagementState();
    for (const id of ["preview-registered-1", "preview-google-registered"]) {
      const target = await cap.readUserManagementState(id);
      expect(target.authorization).toEqual(bulk.users.find(user => user.id === id)!.authorization);
      expect(target.authorization).toEqual(await cap.forUser(id).resolve());
      expect(target.authorization.role.slug).toBe("user");
      expect(target.authorization.explicitAssignment).toBe(false);
      expect(target.authorization.authoritySource).toBeUndefined();
      expect(target.authorization.effectivePermissions).not.toContain(BLOCK_MANAGE_PRIVILEGED_PERMISSION);
      expect(target.elevatedRoleIds).toEqual([]);
      expect(JSON.stringify(target)).not.toMatch(/@preview\.invalid|Preview-Target-2026!/);
      await expect(other.readUserManagementState(id)).rejects.toBeInstanceOf(AuthorizationNotFoundError);
    }
  });

  it("uses the original profile section admission and hides the read entirely from unauthorized actors", async () => {
    const base = seed();
    const id = "sample-author";
    for (const actor of ["guest", "inactive", "member", "moderator", "admin"] as const satisfies readonly PreviewActor[]) {
      const ctx = await contextFor(createP2AuthSessionFlow(base, actor), id, {
        Cookie: "better-auth.session_token=preview-session-owner", "X-Preview-Actor": "owner",
      });
      const cap = authorizationForRequest(ctx);
      let reads = 0;
      ctx.set(authorizationContext, new Proxy(cap, {
        get(target, key, receiver) {
          if (key === "readUserManagementState") return (targetId: string) => {
            reads++;
            expect(targetId).toBe(id);
            return target.readUserManagementState(targetId);
          };
          return Reflect.get(target, key, receiver);
        },
      }));
      const sections = await readProfilePrivilegedSections(profileRequest(id), ctx, id);
      if (actor === "admin") {
        expect(sections).toEqual({
          viewerId: base.actorIds.admin,
          authorization: { status: "ready", value: {
            actorId: base.actorIds.admin, management: await cap.readUserManagementState(id),
            permissions: PERMISSION_CATALOG, canManageElevated: false, canMutateAuthorization: false,
          } },
        });
        expect(reads).toBe(1);
      } else {
        expect(sections).toEqual({});
        expect(reads).toBe(0);
      }
    }
  });

  it("exercises the canonical profile loader with the real P2 authorization reader and isolated public-read prerequisites", async () => {
    const base = seed();
    const id = "sample-author";
    const raw = base.users.find(user => user.identity.id === id)!;
    const modified = { ...base, overrides: [...base.overrides, {
      userId: base.actorIds.member, permission: "access.authorization.manage" as const, effect: "allow" as const,
    }] };
    const flow = createP2AuthSessionFlow(modified, "member");
    const request = profileRequest(id);
    const ctx = await contextFor(flow, id);
    const cap = authorizationForRequest(ctx);
    // Test-only inputs for the two public reader methods outside B8b2.
    // The production loader, private section admission and target capability are real.
    const publicRead: Pick<ForumReader, "readProfile" | "readUserBlock"> = {
      async readProfile(targetId) {
        return targetId === id ? {
          id, name: raw.identity.name, image: null, joinedAt: raw.identity.createdAt,
          bio: "", githubUrl: null, websiteUrl: null,
          role: { slug: "user", displayName: "User", isSystem: true },
          messageCount: base.posts.filter(post => post.authorId === id).length, bestAnswerCount: 0,
        } : undefined;
      },
      async readUserBlock(actorId, targetId) {
        return base.blocks.some(block => block.userId === actorId && block.blockedUserId === targetId);
      },
    };
    const reader = forumReaderForRequest(ctx);
    ctx.set(forumReaderContext, new Proxy(reader, {
      get(target, key, receiver) {
        if (key === "readProfile" || key === "readUserBlock") return publicRead[key];
        return Reflect.get(target, key, receiver);
      },
    }));
    const args = { request, context: ctx, params: { locale: "en", userId: id } };
    const page = await profileLoader(args);
    expect(page.init?.headers).toMatchObject({ "Cache-Control": "private, no-store" });
    expect(page.data.privileged).toEqual({
      viewerId: base.actorIds.member,
      authorization: { status: "ready", value: {
        actorId: base.actorIds.member, management: await cap.readUserManagementState(id),
        permissions: PERMISSION_CATALOG, canManageElevated: false, canMutateAuthorization: false,
      } },
    });
    expect(JSON.stringify(page.data)).not.toMatch(/@preview\.invalid|p2-internal-only|credentialPassword/);
    (modified.overrides.at(-1)! as { effect: string }).effect = "deny";
    expect((await profileLoader(args)).data.privileged).toEqual({});
    await expect(profileLoader({ ...args, params: { locale: "en", userId: "missing" } }))
      .rejects.toMatchObject({ status: 404 });
  });

  it("keeps Owner write affordance and independent unavailable sections without enabling their capabilities", async () => {
    const base = seed();
    const id = base.actorIds.member;
    const ctx = await contextFor(createP2AuthSessionFlow(base, "owner"), id);
    // Test-only unavailable neighbors; these capabilities are not implemented by B8b2.
    const measures: Pick<UserMeasureCapability, "adminTarget"> = {
      async adminTarget() { throw new UserMeasuresUnavailableError(); },
    };
    ctx.set(userMeasureContext, measures as UserMeasureCapability);
    ctx.set(ownerProfileContext, {
      async readTarget() { throw new OwnerProfileUnavailableError(); },
      async readHistory() { throw new OwnerProfileUnavailableError(); },
    });
    const sections = await readProfilePrivilegedSections(profileRequest(id), ctx, id);
    expect(sections).toMatchObject({
      viewerId: base.ownerUserId,
      authorization: { status: "ready", value: {
        actorId: base.ownerUserId, canManageElevated: true, canMutateAuthorization: true,
        management: { userId: id },
      } },
      measures: { status: "unavailable" },
      owner: { viewerId: base.ownerUserId, account: { status: "unavailable" }, history: { status: "unavailable" } },
    });
  });

  it("preserves the original section's typed failure handling without suppressing programming errors", async () => {
    const base = seed();
    const ctx = await contextFor(createP2AuthSessionFlow(base, "admin"), base.actorIds.member);
    const missing = await readProfilePrivilegedSections(profileRequest("missing"), ctx, "missing");
    expect(missing).toEqual({ viewerId: base.actorIds.admin, authorization: { status: "unavailable" } });
    const cap = authorizationForRequest(ctx);
    for (const error of [new AuthorizationUnavailableError(), new Error("unexpected")]) {
      ctx.set(authorizationContext, new Proxy(cap, {
        get(target, key, receiver) {
          if (key === "readUserManagementState") return async () => { throw error; };
          return Reflect.get(target, key, receiver);
        },
      }));
      const result = readProfilePrivilegedSections(profileRequest(base.actorIds.member), ctx, base.actorIds.member);
      if (error instanceof AuthorizationUnavailableError) {
        expect(await result).toEqual({ viewerId: base.actorIds.admin, authorization: { status: "unavailable" } });
      } else await expect(result).rejects.toBe(error);
    }
  });
});
