import { randomUUID } from "node:crypto";
import { readFile, readdir } from "node:fs/promises";
import { Client, Pool } from "pg";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { PostgresUserMeasureReader } from "../../db/user-measure-read";
import { PostgresUserMeasuresRepository, UserMeasuresService, UserMeasureNotFoundError, UserMeasureConflictError } from "../../db/user-measures";
import { UserMeasureConfigurationUnavailableError, UserMeasureForbiddenError } from "../../db/user-measure-authority";
import { PostgresAuthorizationRepository } from "../../db/authorization-repository";

const url=process.env.DATABASE_URL;
if (!url || !["localhost","127.0.0.1"].includes(new URL(url).hostname) ||
    !new URL(url).pathname.endsWith("_test")) throw new Error("Disposable loopback *_test DB required");
const schema="ap10_reader_privacy_test";
const client=new Client({connectionString:url,options:"-c search_path="+schema});
const pool=new Pool({connectionString:url,options:"-c search_path="+schema,max:3});
const writer=new UserMeasuresService(new PostgresUserMeasuresRepository(pool,"owner"));
const reader=new PostgresUserMeasureReader(pool,"owner");
const ownReader=new PostgresUserMeasureReader(pool,undefined);
const manager="moderator";
const owner="owner";
const subject="subject";
const other="other";
const reason="Conduct notice";
const uuid=()=>randomUUID();
async function create(targetUserId=subject) {
  return writer.create({id:uuid(),actorId:manager,targetUserId,
    reason,restrictions:["replies.create"],expiresAt:null});
}
beforeAll(async()=>{
  await client.connect();
  await client.query("drop schema if exists "+schema+" cascade; create schema "+schema);
  for (const file of (await readdir("drizzle")).filter(name=>/^\d{4}_.+\.sql$/.test(name)).sort()) {
    await client.query((await readFile("drizzle/"+file,"utf8")).replaceAll('"public".','"'+schema+'".'));
  }
  await client.query(`insert into "user"(id,name,email) values
    ('owner','Owner confidential','owner-secret@example.invalid'),
    ('moderator','Reviewer confidential','reviewer-secret@example.invalid'),
    ('subject','Subject public','subject-secret@example.invalid'),
    ('other','Other','other-secret@example.invalid')`);
  await client.query(`insert into authz_user_permission_overrides(user_id,permission_key,effect) values
    ('moderator','admin.users.blocks.manage','allow'),
    ('owner','admin.users.blocks.manage','allow')`);
});
beforeEach(async()=>{
  await client.query("delete from user_measure_appeals");
  await client.query("delete from user_measure_restrictions");
  await client.query("delete from user_measures");
  await client.query("delete from admin_history where target_type='user-measure'");
  await client.query(`insert into authz_user_permission_overrides(user_id,permission_key,effect)
    values('moderator','admin.users.blocks.manage','allow')
    on conflict(user_id,permission_key) do update set effect='allow'`);
});
afterAll(async()=>{
  await pool.end();
  await client.query("drop schema if exists "+schema+" cascade");
  await client.end();
});

describe("AP-10 purpose-limited own/admin measure read (PostgreSQL 17)",()=>{
  it("pages the exact target's measures in UUID order and rechecks authority for the next page", async () => {
    await client.query(`
      insert into user_measures
        (id, target_user_id, issuer_user_id, issuer_authority_floor, create_fingerprint, initial_reason, created_at)
      select ('00000000-0000-4000-8000-' || lpad(n::text, 12, '0'))::uuid,
        'subject', 'moderator', 1, repeat('a', 64), 'Paged measure', '2026-10-03 00:00:00+00'::timestamptz
      from generate_series(1, 23) as ids(n)
    `);
    const first = await reader.adminTargetMeasuresPage(manager, subject);
    expect(first.target.measures).toHaveLength(20);
    expect(first.next?.id).toBe("00000000-0000-4000-8000-000000000004");
    const second = await reader.adminTargetMeasuresPage(manager, subject, first.next!);
    expect(second.next).toBeNull();
    expect([...first.target.measures, ...second.target.measures])
      .toEqual((await reader.adminTarget(manager, subject)).measures);
    await client.query("delete from authz_user_permission_overrides where user_id=$1", [manager]);
    await expect(reader.adminTargetMeasuresPage(manager, subject, first.next!)).rejects.toBeInstanceOf(UserMeasureForbiddenError);
  });

  it("reads an exact measure with one restriction lookup and a bounded native timeline despite unrelated measures", async()=>{
    const selected=await create();
    const initial=await reader.adminDetailExcerpt(manager,selected.id);
    expect(initial.partial).toBe(false);
    expect(initial.detail.timeline).toHaveLength(1);
    await client.query(`insert into user_measures
      (id,target_user_id,issuer_user_id,issuer_authority_floor,create_fingerprint,initial_reason)
      select gen_random_uuid(),'subject','moderator',1,repeat('a',64),'Unrelated measure'
      from generate_series(1,30)`);
    await client.query(`insert into admin_history(id,actor_id,actor_label,action,target_type,target_id,target_label,context,reason)
      select gen_random_uuid(),h.actor_id,h.actor_label,'measure.changed',h.target_type,h.target_id,h.target_label,
        h.context,'Synthetic timeline boundary'
      from admin_history h cross join generate_series(1,199)
      where h.target_type='user-measure' and h.target_id=$1 and h.action='measure.created'`,[selected.id]);
    expect((await reader.adminDetailExcerpt(manager,selected.id)).partial).toBe(false);
    await client.query(`insert into admin_history(id,actor_id,actor_label,action,target_type,target_id,target_label,context,reason)
      select gen_random_uuid(),actor_id,actor_label,'measure.changed',target_type,target_id,target_label,context,'Overflow sentinel'
      from admin_history where target_type='user-measure' and target_id=$1 and action='measure.created'`,[selected.id]);
    const query=vi.spyOn(Client.prototype,"query");
    try {
      const excerpt=await reader.adminDetailExcerpt(manager,selected.id);
      expect(excerpt.partial).toBe(true);
      expect(excerpt.detail.timeline).toHaveLength(200);
      expect(excerpt.detail.id).toBe(selected.id);
      expect(excerpt.detail.restrictions).toEqual(initial.detail.restrictions);
      const sql=query.mock.calls.map(call=>String(call[0]));
      expect(sql.filter(statement=>statement.includes("from user_measure_restrictions where measure_id=$1"))).toHaveLength(1);
      expect(sql.some(statement=>statement.includes("from user_measures m where m.id=$1"))).toBe(true);
      expect(sql.some(statement=>statement.includes("where m.target_user_id=$1"))).toBe(false);
      expect(sql.some(statement=>statement.includes("order by position limit $2::integer"))).toBe(true);
    }finally{query.mockRestore();}
    const full=await reader.adminDetail(manager,selected.id);
    expect(full.timeline).toHaveLength(201);
    expect((await reader.adminDetailExcerpt(manager,selected.id)).detail.timeline).toEqual(full.timeline.slice(0,200));
    await expect(reader.adminDetailExcerpt(manager,uuid())).rejects.toBeInstanceOf(UserMeasureNotFoundError);
  });

  it("requires exact subject identity and serializes no actor, reviewer, email, rank or raw History context", async()=>{
    const first=await create();
    await writer.submitAppeal({id:uuid(),measureId:first.id,actorId:subject,body:"Please reconsider"});
    const appeal=await reader.ownDetail(subject,first.id);
    await writer.resolveAppeal({measureId:first.id,appealId:appeal.appeals[0].id,operationId:uuid(),
      actorId:manager,expectedVersion:1,outcome:"rejected",remedy:null,explanation:"Review complete",
      restrictions:null,expiresAt:null});
    const own=await reader.ownDetail(subject,first.id);
    expect(own.appeals[0]).toMatchObject({ordinal:1,status:"rejected",explanation:"Review complete"});
    expect(own.timeline.map(event=>event.action))
      .toEqual(["measure.created","measure.appealResolved"]);
    expect(own.timeline[1].outcome).toBe("rejected");
    const serialized=JSON.stringify({own,all:await reader.ownList(subject)});
    for(const secret of ["Reviewer confidential","Owner confidential","reviewer-secret@example.invalid",
      "owner-secret@example.invalid", '"actorId"', '"actor_id"', '"actorLabel"',
      '"reviewerUserId"', '"reviewer_user_id"', '"issuerUserId"', '"issuer_authority_floor"',
      '"targetUserId"', '"context"']) {
      expect(serialized).not.toContain(secret);
    }
    await expect(reader.ownDetail(other,first.id)).rejects.toBeInstanceOf(UserMeasureNotFoundError);
    expect(await reader.ownList(other)).toEqual([]);
    expect((await ownReader.ownDetail(subject,first.id)).id).toBe(first.id);
  });

  it("admits explicit blocks.manage for exact target but grants no directory role or owner shortcut",async()=>{
    const grant=new PostgresAuthorizationRepository(pool,"owner");
    expect((await grant.resolveUser(manager)).effectivePermissions)
      .not.toContain("admin.users.read");
    const first=await create();
    const target=await reader.adminTarget(manager,subject);
    expect(target).toMatchObject({id:subject,name:"Subject public"});
    expect(target.measures.map(m=>m.id)).toEqual([first.id]);
    expect((await reader.adminDetail(manager,first.id)).targetUserId).toBe(subject);
    await expect(reader.adminTarget(manager,owner)).rejects.toBeInstanceOf(UserMeasureForbiddenError);
    await expect(reader.adminTarget(manager,manager)).rejects.toBeInstanceOf(UserMeasureForbiddenError);
    await expect(ownReader.adminTarget(manager,subject))
      .rejects.toBeInstanceOf(UserMeasureConfigurationUnavailableError);
    await client.query(`delete from authz_user_permission_overrides
      where user_id='moderator' and permission_key='admin.users.blocks.manage'`);
    await expect(reader.adminTarget(manager,subject)).rejects.toBeInstanceOf(UserMeasureForbiddenError);
    await expect(reader.adminDetail(manager,first.id)).rejects.toBeInstanceOf(UserMeasureForbiddenError);
    expect((await reader.ownDetail(subject,first.id)).status).toBe("active");
  });

  it("projects exact-measure mutation authority below and at issuer floor without weakening direct writes",async()=>{
    // A level-2 issuer may sanction a level-0 target. A level-1 manager may
    // still read that target but must not change this particular measure.
    await client.query(`insert into authz_user_permission_overrides(user_id,permission_key,effect)
      values ('other','admin.users.blocks.manage','allow'),
        ('other','admin.users.blocks.managePrivileged','allow')`);
    try {
      const measure=await writer.create({
        id:uuid(),actorId:other,targetUserId:subject,
        reason:"Privileged issuer restriction",restrictions:["replies.create"],expiresAt:null,
      });
      const appeal=await writer.submitAppeal({
        id:uuid(),measureId:measure.id,actorId:subject,body:"Please review this",
      });
      const admin=await reader.adminDetail(manager,measure.id);
      expect(admin).toMatchObject({
        id:measure.id,targetUserId:subject,status:"active",canMutate:false,
      });
      expect(admin.appeals).toMatchObject([{id:appeal.id,status:"pending"}]);
      expect((await reader.adminTarget(manager,subject)).measures.map(item=>item.id))
        .toContain(measure.id);
      expect((await reader.ownDetail(subject,measure.id))).not.toHaveProperty("canMutate");
      const historyCount=async()=>(await client.query<{count:number}>(
        "select count(*)::int as count from admin_history where target_id=$1",
        [measure.id])).rows[0]!.count;
      const before=await historyCount();
      const change={
        measureId:measure.id,operationId:uuid(),actorId:manager,expectedVersion:1,
        reason:"Unauthorized change",restrictions:["topics.create" as const],expiresAt:null,
      };
      await expect(writer.change(change)).rejects.toBeInstanceOf(UserMeasureForbiddenError);
      await expect(writer.lift({measureId:measure.id,operationId:uuid(),
        actorId:manager,expectedVersion:1,reason:"Unauthorized lift"}))
        .rejects.toBeInstanceOf(UserMeasureForbiddenError);
      await expect(writer.resolveAppeal({measureId:measure.id,appealId:appeal.id,
        operationId:uuid(),actorId:manager,expectedVersion:1,
        outcome:"rejected",explanation:"Unauthorized review",remedy:null,
        restrictions:null,expiresAt:null})).rejects.toBeInstanceOf(UserMeasureForbiddenError);
      expect(await historyCount()).toBe(before);
      expect((await reader.adminDetail(manager,measure.id))).toMatchObject({
        version:1,canMutate:false,appeals:[{status:"pending"}],
      });
      expect((await reader.adminPendingAppeals(manager)).appeals.map(item=>item.measureId))
        .not.toContain(measure.id);

      // A fresh raw authority grant reaches the issuer's floor without changing the measure.
      await client.query(`insert into authz_user_permission_overrides(user_id,permission_key,effect)
        values ('moderator','admin.users.blocks.managePrivileged','allow')`);
      expect((await reader.adminDetail(manager,measure.id)).canMutate).toBe(true);
      expect((await reader.adminPendingAppeals(manager)).appeals.map(item=>item.measureId))
        .toContain(measure.id);
      // Revocation takes effect on the next admin read, while the exact target stays visible.
      await client.query(`update authz_user_permission_overrides set effect='deny'
        where user_id='moderator' and permission_key='admin.users.blocks.managePrivileged'`);
      expect((await reader.adminDetail(manager,measure.id)).canMutate).toBe(false);
      expect((await reader.adminTarget(manager,subject)).measures.map(item=>item.id))
        .toContain(measure.id);
      expect((await reader.adminPendingAppeals(manager)).appeals.map(item=>item.measureId))
        .not.toContain(measure.id);
      expect(await historyCount()).toBe(before);
    } finally {
      await client.query(`delete from authz_user_permission_overrides
        where (user_id='other' and permission_key in
          ('admin.users.blocks.manage','admin.users.blocks.managePrivileged'))
          or (user_id='moderator' and permission_key='admin.users.blocks.managePrivileged')`);
    }
  });

  it("discovers only live pending appeals within raw target and issuer-floor authority",async()=>{
    const ordinary=await create(subject);
    const second=await create(other);
    const ownerIssued=await writer.create({
      id:uuid(),actorId:owner,targetUserId:subject,
      reason:"Owner-only review",restrictions:["replies.create"],expiresAt:null,
    });
    const privileged=await writer.create({
      id:uuid(),actorId:owner,targetUserId:manager,
      reason:"Privileged target",restrictions:["replies.create"],expiresAt:null,
    });
    const ids=[ordinary.id,second.id,ownerIssued.id,privileged.id];
    for(const [index,id] of ids.entries()) {
      await writer.submitAppeal({id:uuid(),measureId:id,
        actorId:index===1?other:index===3?manager:subject,body:"Review request"});
    }
    const normal=await reader.adminPendingAppeals(manager);
    expect(normal.appeals).toHaveLength(2);
    expect(new Set(normal.appeals.map(appeal=>appeal.measureId)))
      .toEqual(new Set([ordinary.id,second.id]));
    expect(normal.appeals.every(appeal=>
      appeal.targetUserId!=="moderator" && appeal.targetName!=="Reviewer confidential")).toBe(true);
    expect(JSON.stringify(normal)).not.toContain("Owner confidential");
    expect(JSON.stringify(normal)).not.toContain("Owner-only review");
    expect(normal.nextPage).toBeNull();
    const ownerQueue=await reader.adminPendingAppeals(owner);
    expect(new Set(ownerQueue.appeals.map(appeal=>appeal.measureId))).toEqual(new Set(ids));
    expect(await reader.adminPendingAppeals(manager,1)).toMatchObject({appeals:[],nextPage:null});
    await expect(reader.adminPendingAppeals(manager,-1)).rejects.toBeInstanceOf(UserMeasureConflictError);
    await client.query(`update user_measures set expires_at=clock_timestamp()-interval '1 second'
      where id=$1`,[ordinary.id]);
    expect((await reader.adminPendingAppeals(manager)).appeals.map(item=>item.measureId))
      .toEqual([second.id]);
    await client.query(`delete from authz_user_permission_overrides
      where user_id='moderator' and permission_key='admin.users.blocks.manage'`);
    await expect(reader.adminPendingAppeals(manager)).rejects.toBeInstanceOf(UserMeasureForbiddenError);
    expect((await reader.ownDetail(subject,ordinary.id)).pendingAppeal).toBe(false);
  });

  it("projects only enabled active child keys for an exact subject, without private measure data",async()=>{
    const first=await create(subject);
    const second=await create(subject);
    const otherMeasure=await create(other);
    const initial=await reader.activeRestrictions(subject);
    expect(initial).toEqual(["replies.create"]);
    const serialized=JSON.stringify(initial);
    expect(serialized).not.toContain("Conduct notice");
    expect(serialized).not.toContain(manager);
    await client.query("update user_measure_restrictions set enabled=false where measure_id=$1",[first.id]);
    expect(await reader.activeRestrictions(subject)).toEqual(["replies.create"]);
    await client.query("update user_measures set expires_at=clock_timestamp()-interval '1 second' where id=$1",[second.id]);
    expect(await reader.activeRestrictions(subject)).toEqual([]);
    expect(await reader.activeRestrictions(other)).toEqual(["replies.create"]);
    await client.query("update user_measures set lifted_at=clock_timestamp(), lifted_by_user_id=$2, lift_reason=$3 where id=$1",[otherMeasure.id,manager,"Completed"]);
    expect(await reader.activeRestrictions(other)).toEqual([]);
    expect(await reader.activeRestrictions(owner)).toEqual([]);
  });

  it("derives effective pending=moot on expiry without a write or History event",async()=>{
    const first=await create();
    await writer.submitAppeal({id:uuid(),measureId:first.id,actorId:subject,body:"Please review"});
    const previous=(await client.query(`select count(*)::int as c from admin_history
      where target_id=$1`,[first.id])).rows[0].c;
    await client.query(`update user_measures set expires_at=clock_timestamp()-interval '1 second'
      where id=$1`,[first.id]);
    const result=await reader.ownDetail(subject,first.id);
    expect(result.status).toBe("expired");
    expect(result.pendingAppeal).toBe(false);
    expect(result.appeals[0].status).toBe("moot");
    expect((await client.query("select status from user_measure_appeals where measure_id=$1",[first.id])).rows)
      .toEqual([{status:"pending"}]);
    expect((await client.query(`select count(*)::int as c from admin_history
      where target_id=$1`,[first.id])).rows[0].c).toBe(previous);
  });
});
