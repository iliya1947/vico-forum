/** Controlled semantic inputs for testing ranking, not evidence of model quality.
 * This vocabulary never reads a case ID, expected result or corpus answer key.
 */
import type { WorkersAiBinding } from "../../../app/consultant/workers-ai.server";
import { USER_AI_EMBEDDING_MODEL, USER_AI_GENERATION_MODEL } from "../../../app/consultant/provider-policy.server";
import { createWebClient } from "../../../db/postgres-deadlines";
import { policy as lowerPolicy } from "../user-ai-u5/policy";
export { approval, stableKey } from "../user-ai-u5/policy";

export const policy = { ...lowerPolicy, account: "synthetic-u6-browser", dailyCalls: 2000,
  translationReserveCalls: 200, perUserDailyCalls: 1000 };
const concepts = [
  /oauth|callback|redirect_uri|обратн|כתובת חזרה/iu,
  /epipe|broken pipe|stream|обрыв|сломанн|צינור/iu,
  /postgresql|hyperdrive|pooled database|пул соединений|מאגר חיבורים/iu,
  /react|hydration|гидратац/iu,
  /i18next|fallbacklng/iu,
  /pgvector|cosine|hnsw|косинус|קוסינוס/iu,
  /better auth|session cookie/iu,
  /cloudflare|worker cpu/iu,
  /shader|graphics/iu,
];
export function fixtureVector(text: string): number[] {
  const match = concepts.findIndex(pattern => pattern.test(text.normalize("NFKC")));
  return Array.from({ length: 256 }, (_, index) => index === (match < 0 ? 9 : match) ? 1 : 0);
}
export function fixtureBinding(connection: string, mode = "valid"): WorkersAiBinding {
  return { async run(model, payload) {
    const c = createWebClient(connection);
    try {
      await c.connect();
      if ((await c.query("select current_database() db")).rows[0]?.db !== "vico_user_ai_u6_browser_test") throw new Error("Own U6 database required");
      const id = (await c.query("insert into u6_inference(model,payload,mode) values($1,$2,$3) returning id", [model, JSON.stringify(payload), mode])).rows[0].id;
      if (mode === "timeout") await new Promise(resolve => setTimeout(resolve, 1800));
      await c.query("update u6_inference set returned_at=clock_timestamp() where id=$1", [id]);
      if (mode === "outage") throw new Error("Synthetic U6 outage");
      if (model === USER_AI_EMBEDDING_MODEL) return { data: [{ embedding: fixtureVector((payload.input as string[])[0]) }] };
      if (model !== USER_AI_GENERATION_MODEL) throw new Error("Unexpected model");
      const input = JSON.parse((payload.messages as { content: string }[])[1].content);
      const prefix = ({ en: "Topic:", ru: "Тема:", he: "נושא:" } as Record<string, string>)[input.locale];
      return { choices: [{ message: { content: JSON.stringify({ text: prefix + " " + input.evidence[0].text,
        evidenceIds: ["e0", "e1"] }) }, finish_reason: "stop" }] };
    } finally { await c.end(); }
  } };
}
