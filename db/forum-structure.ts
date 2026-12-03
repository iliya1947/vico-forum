import type { Pool, PoolClient } from "pg";
import type { AuthorizationCapability } from "./authorization-service";
import { isBoundOwner } from "../app/authorization/owner";
import { assertActiveAccountForMutation } from "./account-state";
import { assertNoActiveUserMeasureRestrictionPg } from "./user-measure-policy";
import {
  appendStructureHistory, historyLabel, type CategoryHistoryState,
  type SectionHistoryState, type StructureHistoryChange, type StructureHistoryVersion,
} from "./admin-history";
import { HELP_SOLUTIONS_CATEGORY_ID, HELP_SOLUTIONS_SERVICE_SECTION_ID } from "./forum-identifiers";

export const STRUCTURE_PERMISSION = "forum.structure.manage" as const;
const BIGINT_MAX = 9223372036854775807n;
export class StructureValidationError extends Error {}
export class StructureForbiddenError extends Error {}
export class StructureNotFoundError extends Error {}
export class StructureInvariantError extends Error {}
export class StructureConflictError extends Error {
  constructor(readonly reason: "stale" | "parent-changed" | "version-exhausted" | "position-exhausted" | "order-invariant" | "reserved-destination") {
    super("Forum structure changed or cannot be changed");
  }
}

/** Transport counters are canonical decimal strings, including beyond Number.MAX_SAFE_INTEGER. */
export function parseStructureCounter(value: unknown): bigint {
  if (typeof value !== "string" || !/^(0|[1-9][0-9]{0,18})$/.test(value)) {
    throw new StructureValidationError("Invalid structure counter");
  }
  const number = BigInt(value);
  if (number > BIGINT_MAX) throw new StructureValidationError("Invalid structure counter");
  return number;
}
export function validateStructureName(value: unknown): string {
  if (typeof value !== "string" || /[\p{Cc}\p{Cs}\p{Zl}\p{Zp}]/u.test(value)) {
    throw new StructureValidationError("Invalid structure name");
  }
  const name = value.trim();
  if (!name || Array.from(name).length > 200 || new TextEncoder().encode(name).byteLength > 800) {
    throw new StructureValidationError("Invalid structure name");
  }
  return name;
}
/** Freeze the same semantic name used by the native create/rename writer.
 * Identity and all non-name fields remain exact. */
export function normalizeStructureInspectionArguments(op: string, args: Record<string, unknown>): Record<string, unknown> {
  return op === "create_category" || op === "rename_category" || op === "create_section" || op === "rename_section"
    ? { ...args, name: validateStructureName(args.name) } : args;
}
function identity(value: unknown): string {
  if (typeof value !== "string" || !value || /[\p{Cc}\p{Cs}\p{Zl}\p{Zp}]/u.test(value)) {
    throw new StructureValidationError("Invalid structure identity");
  }
  return value;
}
function ordinaryCategory(id: string): void {
  if (id === HELP_SOLUTIONS_CATEGORY_ID) throw new StructureNotFoundError("Ordinary category not found");
}
function ordinarySection(row: SectionStructure): void {
  if (row.id === HELP_SOLUTIONS_SERVICE_SECTION_ID) throw new StructureNotFoundError("Ordinary section not found");
  ordinaryCategory(row.categoryId);
}
function nextCounter(current: bigint, reason: "version-exhausted" | "position-exhausted"): string {
  if (current === BIGINT_MAX) throw new StructureConflictError(reason);
  return (current + 1n).toString();
}
function storedCounter(value: unknown): string {
  try { return parseStructureCounter(value).toString(); }
  catch { throw new StructureInvariantError("Invalid persisted structure counter"); }
}

export interface CategoryStructure { id: string; name: string; sortPosition: string }
export interface SectionStructure extends CategoryStructure { categoryId: string }
export interface StructureExpectation { expectedStructureVersion: string }
export interface StructureResult<T> { value: T; structureVersion: string; changed: boolean }
export type StructureDirection = "up" | "down";
export interface StructureWriter {
  createCategory(actorId: string, input: StructureExpectation & { name: string }): Promise<StructureResult<CategoryStructure>>;
  renameCategory(actorId: string, categoryId: string, input: StructureExpectation & { name: string }): Promise<StructureResult<CategoryStructure>>;
  reorderCategory(actorId: string, categoryId: string, input: StructureExpectation & { direction: StructureDirection }): Promise<StructureResult<CategoryStructure>>;
  createSection(actorId: string, categoryId: string, input: StructureExpectation & { name: string }): Promise<StructureResult<SectionStructure>>;
  renameSection(actorId: string, sectionId: string, input: StructureExpectation & { name: string }): Promise<StructureResult<SectionStructure>>;
  reorderSection(actorId: string, sectionId: string, input: StructureExpectation & { direction: StructureDirection }): Promise<StructureResult<SectionStructure>>;
  moveSection(actorId: string, sectionId: string, input: StructureExpectation & { expectedCategoryId: string; targetCategoryId: string }): Promise<StructureResult<SectionStructure>>;
}
type StructureConnection = Pick<PoolClient, "query">;
export const structureOperations = ["create_category", "rename_category", "reorder_category", "create_section",
  "rename_section", "reorder_section", "reparent_section"] as const;
export type StructureOperation = typeof structureOperations[number];
export function isStructureOperation(value: unknown): value is StructureOperation {
  return structureOperations.some(op => op === value);
}
export interface StructurePreparation {
  structureVersion: string;
  resourceId: string;
  beforeName: string | null;
  beforePosition: string | null;
  parentCategoryId: string | null;
  targetCategoryId: string | null;
  neighborId: string | null;
  neighborPosition: string | null;
  appendPosition: string | null;
  plannedChanged: boolean;
}
type StructureFacts = Omit<StructurePreparation, "structureVersion" | "plannedChanged">;
type Prepared<T> = { value: T; facts: StructureFacts; apply?: (versions: StructureHistoryVersion) => Promise<{ value: T; history: StructureHistoryChange }> };
export interface AppliedStructureResult<T = CategoryStructure | SectionStructure> extends StructureResult<T> {
  historyEventId: string | null;
  neighborId: string | null;
  neighborPosition: string | null;
}
function facts(resourceId: string, before?: CategoryStructure | SectionStructure, extra: Partial<StructureFacts> = {}): StructureFacts {
  return { resourceId, beforeName: before?.name ?? null, beforePosition: before?.sortPosition ?? null,
    parentCategoryId: before && "categoryId" in before ? before.categoryId : null, targetCategoryId: null,
    neighborId: null, neighborPosition: null, appendPosition: null, ...extra };
}
function snapshot<T>(prepared: Prepared<T>, structureVersion: string): StructurePreparation {
  return { structureVersion, ...prepared.facts, plannedChanged: !!prepared.apply };
}
type CategoryRow = { id: string; name: string; sort_position: string };
type SectionRow = CategoryRow & { category_id: string };
const category = (r: CategoryRow): CategoryStructure => ({ id: r.id, name: r.name, sortPosition: storedCounter(r.sort_position) });
const section = (r: SectionRow): SectionStructure => ({ ...category(r), categoryId: r.category_id });
const categoryState = (r: CategoryStructure): CategoryHistoryState => ({ name: historyLabel(r.name), sortPosition: r.sortPosition });
const sectionState = (r: SectionStructure): SectionHistoryState => ({ ...categoryState(r), categoryId: r.categoryId });

async function admitStructure(client: StructureConnection, actorId: string, ownerUserId?: string): Promise<void> {
  await assertActiveAccountForMutation(client, actorId);
  await assertNoActiveUserMeasureRestrictionPg(client, actorId, "admin.forum", ownerUserId);
  if (isBoundOwner(actorId, ownerUserId)) return;
  // Recheck real RBAC after any domain/actor wait; request hints never grant a write.
  const result = await client.query<{ allowed: boolean }>(`select case
    when o.effect='deny' then false when o.effect='allow' then true
    when rp.permission_key is not null then true else false end as allowed
    from "user" u
    left join authz_user_permission_overrides o on o.user_id=u.id and o.permission_key=$2
    left join authz_user_roles ur on ur.user_id=u.id
    join authz_roles r on r.id=coalesce(ur.role_id,(select id from authz_roles where slug='user'))
    left join authz_role_permissions rp on rp.role_id=r.id and rp.permission_key=$2
    where u.id=$1`, [actorId, STRUCTURE_PERMISSION]);
  if (result.rows[0]?.allowed !== true) throw new StructureForbiddenError("Structure permission required");
}

async function currentStructureVersion(client: StructureConnection, lock: boolean): Promise<string> {
  const state = await client.query<{ version: string }>("select version::text from forum_structure_state where id=1" + (lock ? " for update" : ""));
  if (state.rowCount !== 1) throw new StructureInvariantError("Structure singleton is missing");
  return storedCounter(state.rows[0].version);
}
async function applyStructure<T>(client: StructureConnection, actorId: string, current: string,
  prepared: Prepared<T>): Promise<AppliedStructureResult<T>> {
  if (!prepared.apply) return { value: prepared.value, structureVersion: current, changed: false,
    historyEventId: null, neighborId: null, neighborPosition: null };
  const version = nextCounter(BigInt(current), "version-exhausted");
  const effect = await prepared.apply({ previousVersion: current, version });
  const saved = await client.query("update forum_structure_state set version=$1::bigint where id=1 and version=$2::bigint returning id", [version, current]);
  if (saved.rowCount !== 1) throw new StructureInvariantError("Structure CAS failed under mutex");
  const historyEventId = await appendStructureHistory(client, actorId, effect.history);
  return { value: effect.value, structureVersion: version, changed: true, historyEventId,
    neighborId: prepared.facts.neighborId,
    neighborPosition: prepared.facts.neighborId ? prepared.facts.beforePosition : null };
}

/** Shared native preparation: inspection uses the same predicates without
 * taking locks or executing the prepared closure. Writers retain all locks. */
abstract class StructureCommands implements StructureWriter {
  protected lockRows = true;
  protected abstract run<T extends CategoryStructure | SectionStructure>(actorId: string, expected: string, prepare: (client: StructureConnection) => Promise<Prepared<T>>): Promise<StructureResult<T>>;

  private async categories(client: StructureConnection, ids: string[]): Promise<Map<string, CategoryStructure>> {
    for (const id of ids) ordinaryCategory(id);
    const result = await client.query<CategoryRow>(`select id,name,sort_position::text from forum_categories
      where id=any($1::text[]) order by id collate "C"${this.lockRows ? " for no key update" : ""}`, [[...new Set(ids)]]);
    const rows = new Map(result.rows.map(r => [r.id, category(r)]));
    if (ids.some(id => !rows.has(id))) throw new StructureNotFoundError("Ordinary category not found");
    return rows;
  }
  private async findSection(client: StructureConnection, id: string): Promise<SectionStructure> {
    const result = await client.query<SectionRow>("select id,name,category_id,sort_position::text from forum_sections where id=$1", [id]);
    if (!result.rows[0]) throw new StructureNotFoundError("Ordinary section not found");
    const row = section(result.rows[0]); ordinarySection(row); return row;
  }
  private async sections(client: StructureConnection, initial: SectionStructure, neighbor?: SectionStructure): Promise<SectionStructure[]> {
    const result = await client.query<SectionRow>(`select id,name,category_id,sort_position::text from forum_sections
      where id=any($1::text[]) order by id collate "C"${this.lockRows ? " for no key update" : ""}`, [[initial.id, ...(neighbor ? [neighbor.id] : [])]]);
    const map = new Map(result.rows.map(r => [r.id, section(r)]));
    return [initial, ...(neighbor ? [neighbor] : [])].map(before => {
      const row = map.get(before.id);
      if (!row) throw new StructureNotFoundError("Ordinary section not found");
      ordinarySection(row);
      if (row.categoryId !== before.categoryId || row.sortPosition !== before.sortPosition) throw new StructureConflictError("parent-changed");
      return row;
    });
  }
  private async appendPosition(client: StructureConnection, categoryId?: string): Promise<string> {
    const result = categoryId === undefined
      ? await client.query<{ position: string | null }>("select max(sort_position)::text position from forum_categories where id<>$1", [HELP_SOLUTIONS_CATEGORY_ID])
      : await client.query<{ position: string | null }>("select max(sort_position)::text position from forum_sections where category_id=$1", [categoryId]);
    const max = result.rows[0].position;
    return max === null ? "0" : nextCounter(BigInt(storedCounter(max)), "position-exhausted");
  }

  async createCategory(actorId: string, input: StructureExpectation & { name: string }) {
    const name = validateStructureName(input.name);
    return this.run<CategoryStructure>(actorId, input.expectedStructureVersion, async client => {
      const value = { id: crypto.randomUUID(), name, sortPosition: await this.appendPosition(client) };
      return { value, facts: facts("ordinary-categories", undefined, { appendPosition: value.sortPosition }), apply: async versions => {
        await client.query("insert into forum_categories(id,name,sort_position) values($1,$2,$3::bigint)", [value.id, name, value.sortPosition]);
        return { value, history: { action: "category.created", targetType: "category", targetId: value.id, targetLabel: name,
          context: { ...versions, before: null, after: categoryState(value) } } };
      } };
    });
  }
  async renameCategory(actorId: string, categoryId: string, input: StructureExpectation & { name: string }) {
    const id = identity(categoryId), name = validateStructureName(input.name);
    return this.run<CategoryStructure>(actorId, input.expectedStructureVersion, async client => {
      const before = (await this.categories(client, [id])).get(id)!;
      return { value: before, facts: facts(id, before), ...(before.name === name ? {} : { apply: async (versions: StructureHistoryVersion) => {
        await client.query("update forum_categories set name=$2 where id=$1", [id, name]);
        const value = { ...before, name };
        return { value, history: { action: "category.renamed" as const, targetType: "category" as const, targetId: id, targetLabel: name,
          context: { ...versions, before: categoryState(before), after: categoryState(value) } } };
      } }) };
    });
  }
  async createSection(actorId: string, categoryId: string, input: StructureExpectation & { name: string }) {
    const parent = identity(categoryId), name = validateStructureName(input.name);
    return this.run<SectionStructure>(actorId, input.expectedStructureVersion, async client => {
      await this.categories(client, [parent]);
      const value = { id: crypto.randomUUID(), categoryId: parent, name, sortPosition: await this.appendPosition(client, parent) };
      return { value, facts: facts(parent, undefined, { targetCategoryId: parent, appendPosition: value.sortPosition }), apply: async versions => {
        await client.query("insert into forum_sections(id,category_id,name,sort_position) values($1,$2,$3,$4::bigint)", [value.id, parent, name, value.sortPosition]);
        return { value, history: { action: "section.created", targetType: "section", targetId: value.id, targetLabel: name,
          context: { ...versions, before: null, after: sectionState(value) } } };
      } };
    });
  }
  async renameSection(actorId: string, sectionId: string, input: StructureExpectation & { name: string }) {
    const id = identity(sectionId), name = validateStructureName(input.name);
    return this.run<SectionStructure>(actorId, input.expectedStructureVersion, async client => {
      const initial = await this.findSection(client, id);
      await this.categories(client, [initial.categoryId]);
      const [before] = await this.sections(client, initial);
      return { value: before, facts: facts(id, before), ...(before.name === name ? {} : { apply: async (versions: StructureHistoryVersion) => {
        await client.query("update forum_sections set name=$2 where id=$1", [id, name]);
        const value = { ...before, name };
        return { value, history: { action: "section.renamed" as const, targetType: "section" as const, targetId: id, targetLabel: name,
          context: { ...versions, before: sectionState(before), after: sectionState(value) } } };
      } }) };
    });
  }
  async moveSection(actorId: string, sectionId: string, input: StructureExpectation & { expectedCategoryId: string; targetCategoryId: string }) {
    const id = identity(sectionId), expected = identity(input.expectedCategoryId), target = identity(input.targetCategoryId);
    return this.run<SectionStructure>(actorId, input.expectedStructureVersion, async client => {
      const initial = await this.findSection(client, id);
      // Classify the Help destination only after validating the ordinary source.
      if (target === HELP_SOLUTIONS_CATEGORY_ID) throw new StructureConflictError("reserved-destination");
      await this.categories(client, [initial.categoryId, target]);
      const [before] = await this.sections(client, initial);
      if (before.categoryId !== expected) throw new StructureConflictError("parent-changed");
      if (before.categoryId === target) return { value: before, facts: facts(id, before, { targetCategoryId: target }) };
      const sortPosition = await this.appendPosition(client, target);
      return { value: before, facts: facts(id, before, { targetCategoryId: target, appendPosition: sortPosition }), apply: async versions => {
        const value = { ...before, categoryId: target, sortPosition };
        const moved = await client.query("update forum_sections set category_id=$2,sort_position=$3::bigint where id=$1 and category_id=$4 returning id", [id, target, sortPosition, expected]);
        if (moved.rowCount !== 1) throw new StructureConflictError("parent-changed");
        return { value, history: { action: "section.moved", targetType: "section", targetId: id, targetLabel: value.name,
          context: { ...versions, before: sectionState(before), after: sectionState(value) } } };
      } };
    });
  }
  async reorderCategory(actorId: string, categoryId: string, input: StructureExpectation & { direction: StructureDirection }) {
    const id = identity(categoryId); const direction = this.direction(input.direction);
    return this.run<CategoryStructure>(actorId, input.expectedStructureVersion, async client => {
      ordinaryCategory(id);
      const found = await client.query<CategoryRow>("select id,name,sort_position::text from forum_categories where id=$1", [id]);
      if (!found.rows[0]) throw new StructureNotFoundError("Ordinary category not found");
      const initial = category(found.rows[0]);
      const neighbor = await client.query<CategoryRow>(`select id,name,sort_position::text from forum_categories
        where id<>$1 and (sort_position,id collate "C") ${direction.comparison} ($2::bigint,$3::text collate "C")
        order by sort_position ${direction.order},id collate "C" ${direction.order} limit 1`, [HELP_SOLUTIONS_CATEGORY_ID, initial.sortPosition, id]);
      const other = neighbor.rows[0] ? category(neighbor.rows[0]) : undefined;
      const locked = await this.categories(client, [id, ...(other ? [other.id] : [])]);
      const before = locked.get(id)!;
      if (before.sortPosition !== initial.sortPosition || (other && locked.get(other.id)!.sortPosition !== other.sortPosition)) throw new StructureConflictError("order-invariant");
      if (!other) return { value: before, facts: facts(id, before) };
      if (other.sortPosition === before.sortPosition) throw new StructureConflictError("order-invariant");
      return { value: before, facts: facts(id, before, { neighborId: other.id, neighborPosition: other.sortPosition }), apply: async versions => {
        await this.swap(client, "forum_categories", before, other);
        const value = { ...before, sortPosition: other.sortPosition };
        return { value, history: { action: "category.reordered", targetType: "category", targetId: id, targetLabel: value.name,
          context: { ...versions, before: categoryState(before), after: categoryState(value), neighborId: other.id,
            neighborBeforePosition: other.sortPosition, neighborAfterPosition: before.sortPosition } } };
      } };
    });
  }
  async reorderSection(actorId: string, sectionId: string, input: StructureExpectation & { direction: StructureDirection }) {
    const id = identity(sectionId); const direction = this.direction(input.direction);
    return this.run<SectionStructure>(actorId, input.expectedStructureVersion, async client => {
      const initial = await this.findSection(client, id);
      await this.categories(client, [initial.categoryId]);
      const neighbor = await client.query<SectionRow>(`select id,name,category_id,sort_position::text from forum_sections
        where category_id=$1 and id<>$2 and (sort_position,id collate "C") ${direction.comparison} ($3::bigint,$4::text collate "C")
        order by sort_position ${direction.order},id collate "C" ${direction.order} limit 1`, [initial.categoryId, HELP_SOLUTIONS_SERVICE_SECTION_ID, initial.sortPosition, id]);
      const other = neighbor.rows[0] ? section(neighbor.rows[0]) : undefined;
      const [before, lockedOther] = await this.sections(client, initial, other);
      if (!lockedOther) return { value: before, facts: facts(id, before) };
      if (lockedOther.sortPosition === before.sortPosition) throw new StructureConflictError("order-invariant");
      return { value: before, facts: facts(id, before, { neighborId: lockedOther.id, neighborPosition: lockedOther.sortPosition }), apply: async versions => {
        await this.swap(client, "forum_sections", before, lockedOther);
        const value = { ...before, sortPosition: lockedOther.sortPosition };
        return { value, history: { action: "section.reordered", targetType: "section", targetId: id, targetLabel: value.name,
          context: { ...versions, before: sectionState(before), after: sectionState(value), neighborId: lockedOther.id,
            neighborBeforePosition: lockedOther.sortPosition, neighborAfterPosition: before.sortPosition } } };
      } };
    });
  }
  private direction(direction: StructureDirection) {
    if (direction !== "up" && direction !== "down") throw new StructureValidationError("Invalid reorder direction");
    return direction === "up" ? { comparison: "<", order: "desc" } : { comparison: ">", order: "asc" };
  }
  private async swap(client: StructureConnection, table: "forum_categories" | "forum_sections", before: CategoryStructure, other: CategoryStructure) {
    const result = await client.query(`update ${table} set sort_position=case when id=$1 then $3::bigint else $4::bigint end
      where id=any($2::text[]) returning id`, [before.id, [before.id, other.id], other.sortPosition, before.sortPosition]);
    if (result.rowCount !== 2) throw new StructureInvariantError("Reorder targets missing under lock");
  }
}

/** The web capability owns its transaction, with unchanged web DTOs. */
export class PostgresStructureWriter extends StructureCommands {
  constructor(private readonly pool: Pick<Pool, "connect">, private readonly authorization: AuthorizationCapability,
    private readonly ownerUserId?: string) { super(); }
  protected async run<T extends CategoryStructure | SectionStructure>(actorId: string, expected: string, prepare: (client: StructureConnection) => Promise<Prepared<T>>): Promise<StructureResult<T>> {
    identity(actorId);
    const expectation = parseStructureCounter(expected).toString();
    if (!await this.authorization.forUser(actorId).has(STRUCTURE_PERMISSION)) throw new StructureForbiddenError("Structure permission required");
    const client = await this.pool.connect();
    try {
      await client.query("begin isolation level read committed");
      const current = await currentStructureVersion(client, true);
      if (current !== expectation) throw new StructureConflictError("stale");
      const prepared = await prepare(client);
      await admitStructure(client, actorId, this.ownerUserId);
      const result = await applyStructure(client, actorId, current, prepared);
      await client.query("commit");
      return { value: result.value, structureVersion: result.structureVersion, changed: result.changed };
    } catch (error) {
      try { await client.query("rollback"); } catch { /* Preserve original failure. */ }
      throw error;
    } finally { client.release(); }
  }
}

function executeStructureOperation(writer: StructureWriter, actor: string, op: StructureOperation,
  args: Record<string, unknown>, expectedStructureVersion: string, expectedCategoryId: string | null) {
  const name = args.name as string, direction = args.direction as StructureDirection;
  const base = { expectedStructureVersion };
  switch (op) {
    case "create_category": return writer.createCategory(actor, { ...base, name });
    case "rename_category": return writer.renameCategory(actor, args.categoryId as string, { ...base, name });
    case "reorder_category": return writer.reorderCategory(actor, args.categoryId as string, { ...base, direction });
    case "create_section": return writer.createSection(actor, args.categoryId as string, { ...base, name });
    case "rename_section": return writer.renameSection(actor, args.sectionId as string, { ...base, name });
    case "reorder_section": return writer.reorderSection(actor, args.sectionId as string, { ...base, direction });
    case "reparent_section": return writer.moveSection(actor, args.sectionId as string,
      { ...base, expectedCategoryId: expectedCategoryId!, targetCategoryId: args.targetCategoryId as string });
  }
}

export async function readStructurePreparation(client: StructureConnection, actor: string, op: StructureOperation,
  args: Record<string, unknown>): Promise<StructurePreparation> {
  const version = await currentStructureVersion(client, false);
  let parent: string | null = null;
  if (op === "reparent_section") {
    const result = await client.query<{ category_id: string }>("select category_id from forum_sections where id=$1", [identity(args.sectionId)]);
    if (!result.rows[0]) throw new StructureNotFoundError("Ordinary section not found");
    parent = result.rows[0].category_id;
  }
  let captured: StructurePreparation | undefined;
  class Inspection extends StructureCommands {
    protected override lockRows = false;
    protected async run<T extends CategoryStructure | SectionStructure>(_actor: string, _expected: string, prepare: (client: StructureConnection) => Promise<Prepared<T>>) {
      const prepared = await prepare(client);
      if (prepared.apply) nextCounter(BigInt(version), "version-exhausted");
      captured = snapshot(prepared, version);
      return { value: prepared.value, structureVersion: version, changed: !!prepared.apply };
    }
  }
  await executeStructureOperation(new Inspection(), actor, op, args, version, parent);
  if (!captured) throw new StructureInvariantError("Missing structure preparation");
  return captured;
}

/** Caller owns the native transaction and durable receipt. No nested BEGIN.
 * Structure mutex and container locks precede actor/grant/request locks. */
export async function applyPreparedStructure(client: StructureConnection, actor: string, op: StructureOperation,
  args: Record<string, unknown>, expected: StructurePreparation, ownerUserId: string | undefined,
  admit: () => Promise<StructurePreparation>): Promise<AppliedStructureResult> {
  let result: AppliedStructureResult | undefined;
  class Connected extends StructureCommands {
    protected async run<T extends CategoryStructure | SectionStructure>(_actor: string, _expected: string, prepare: (client: StructureConnection) => Promise<Prepared<T>>) {
      const version = await currentStructureVersion(client, true);
      const prepared = await prepare(client);
      await admitStructure(client, actor, ownerUserId);
      const admitted = await admit();
      const current = snapshot(prepared, version);
      if (Object.keys(current).some(key => Reflect.get(current, key) !== Reflect.get(admitted, key)))
        throw new StructureConflictError("stale");
      const applied = await applyStructure(client, actor, version, prepared);
      result = applied;
      return applied;
    }
  }
  await executeStructureOperation(new Connected(), actor, op, args, expected.structureVersion, expected.parentCategoryId);
  if (!result) throw new StructureInvariantError("Missing applied structure result");
  return result;
}
