import type { AuthorizationCapability } from "./authorization-service";
import { isPostgresAvailabilityFailure } from "../app/localization/persistent-registry";
import { createWebPool, bestEffortDiscardClient, isPostgresConnectionTimeout, isPostgresQueryTimeout } from "./postgres-deadlines";
import { PostgresForumStructureReader, type ForumStructureReader } from "./forum-structure-reader";
import { readStructurePreparation, STRUCTURE_PERMISSION, StructureForbiddenError, type StructureOperation } from "./forum-structure";
export class StructureReadUnavailableError extends Error {}
export function createHyperdriveForumStructureReader(connectionString:string,authorization:AuthorizationCapability,ownerUserId?:string):ForumStructureReader & Pick<PostgresForumStructureReader,"prepareMove"> {
  async function read<T>(operation:(reader:PostgresForumStructureReader)=>Promise<T>) {
    const pool=createWebPool(connectionString);
    try { return await operation(new PostgresForumStructureReader(pool,authorization,ownerUserId)); }
    catch(error) {
      if(isPostgresAvailabilityFailure(error)||isPostgresConnectionTimeout(error)||isPostgresQueryTimeout(error))
        throw new StructureReadUnavailableError("Structure read unavailable",{cause:error});
      throw error;
    } finally { bestEffortDiscardClient(pool); }
  }
  return {readMoveContext:(actor,id)=>read(r=>r.readMoveContext(actor,id)),prepareMove:(actor,id,target)=>read(r=>r.prepareMove(actor,id,target)),listDestinations:(actor,query)=>read(r=>r.listDestinations(actor,query))};
}

/** Separate exact structure-write preflight, not the Move-only reader. */
export function createHyperdriveStructurePreparation(connectionString: string, authorization: AuthorizationCapability) {
  return async (actor: string, op: StructureOperation, args: Record<string, unknown>) => {
    if (!await authorization.forUser(actor).has(STRUCTURE_PERMISSION)) throw new StructureForbiddenError("Structure permission required");
    const pool = createWebPool(connectionString);
    try {
      const client = await pool.connect();
      try {
        await client.query("begin isolation level repeatable read read only");
        const state = await readStructurePreparation(client, actor, op, args);
        await client.query("commit");
        return state;
      } catch (error) {
        try { await client.query("rollback"); } catch { /* preserve original error */ }
        throw error;
      } finally { client.release(); }
    } catch (error) {
      if (isPostgresAvailabilityFailure(error) || isPostgresConnectionTimeout(error) || isPostgresQueryTimeout(error))
        throw new StructureReadUnavailableError("Structure read unavailable", { cause: error });
      throw error;
    } finally { bestEffortDiscardClient(pool); }
  };
}
