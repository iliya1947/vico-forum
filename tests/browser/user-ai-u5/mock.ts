/** Only external inference is substituted. No request/auth/admission seam.
 * Control and captured inputs exist only in this disposable test database.
 */
import { createWebClient } from "../../../db/postgres-deadlines";
import { USER_AI_EMBEDDING_MODEL, USER_AI_GENERATION_MODEL } from "../../../app/consultant/provider-policy.server";
import type { WorkersAiBinding } from "../../../app/consultant/workers-ai.server";
import { answerText, vector } from "./policy";

export function createMockInference(connection: string, caseId: string): WorkersAiBinding {
  return { async run(model, payload) {
    console.info("U5_PHASE mock-enter");
    const client = createWebClient(connection);
    try {
      await client.connect();
      console.info("U5_PHASE mock-connected");
      const database = (await client.query<{ db: string; schema: string }>("select current_database() db,current_schema() schema")).rows[0];
      if (database?.db !== "vico_user_ai_u5_browser_test" || database.schema !== "public") throw new Error("Not disposable U5 database");
      const control = (await client.query<{ mode: string; released: boolean }>(
        "select mode,released from u5_fixture_controls where case_id=$1", [caseId])).rows[0];
      if (!control) throw new Error("Missing mock inference control");
      const logId = (await client.query<{ id: number }>(
        "insert into u5_fixture_inference(case_id,model,payload) values($1,$2,$3) returning id",
        [caseId, model, JSON.stringify(payload)])).rows[0].id;
      console.info("U5_PHASE mock-recorded");
      // No open transaction while the synthetic physical inference is paused.
      if (control.mode === "pause") {
        const deadline = Date.now() + 25_000;
        let released = control.released;
        while (!released && Date.now() < deadline) {
          await new Promise(resolve => setTimeout(resolve, 20));
          released = (await client.query<{ released: boolean }>(
            "select released from u5_fixture_controls where case_id=$1", [caseId])).rows[0]?.released === true;
        }
        if (!released) throw new Error("Mock control not released");
      }
      await client.query("update u5_fixture_inference set returned_at=clock_timestamp() where id=$1", [logId]);
      if (control.mode === "throw") throw new Error("Synthetic inference unavailable");
      console.info("U5_PHASE mock-return");
      if (model === USER_AI_EMBEDDING_MODEL) return { data: [{ embedding: vector }] };
      if (model !== USER_AI_GENERATION_MODEL) throw new Error("Unexpected model");
      const value = control.mode === "bad-source" ? { text: answerText, evidenceIds: ["e99"] }
        : control.mode === "bad-url" ? { text: "Read https://untrusted.invalid", evidenceIds: ["e0"] }
        : { text: answerText, evidenceIds: ["e0", "e1"] };
      return { choices: [{ message: { content: control.mode === "malformed" ? "{broken" : JSON.stringify(value) }, finish_reason: "stop" }] };
    } catch (error) {
      console.info("U5_PHASE mock-error");
      throw error;
    } finally { await client.end().catch(() => undefined); }
  } };
}
