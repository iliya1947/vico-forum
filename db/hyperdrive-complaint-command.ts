import { createWebPool, bestEffortDiscardClient } from "./postgres-deadlines";
import { prepareComplaintCommand, type ComplaintWriteTool } from "./complaint-command";

export function createComplaintPreparation(connectionString: string, owner: string) {
  return async (actor: string, op: ComplaintWriteTool, args: Record<string, unknown>) => {
    const pool = createWebPool(connectionString);
    try {
      const client = await pool.connect();
      try {
        await client.query("begin transaction isolation level repeatable read read only");
        const result = await prepareComplaintCommand(client, actor, owner, op, args);
        await client.query("commit");
        return result;
      } catch (error) {
        try { await client.query("rollback"); } catch { /* preserve original failure */ }
        throw error;
      } finally { client.release(); }
    } finally { bestEffortDiscardClient(pool); }
  };
}
