import process from "node:process";
import console from "node:console";
import { readFile } from "node:fs/promises";
import readline from "node:readline";
import { URL } from "node:url";
import { randomUUID } from "node:crypto";
import { Buffer } from "node:buffer";
import pg from "pg";
import { drizzle } from "drizzle-orm/node-postgres";
import { DrizzleForumRepository } from "../../../db/forum-repository.ts";
import { ForumRetrievalIndex } from "../../../db/forum-retrieval-index.ts";
import { WorkersAiProvider } from "../../../app/consultant/workers-ai.server.ts";
import { WorkersAiAdmissionStore } from "../../../db/workers-ai-admission.ts";
import { ForumService } from "../../../db/forum-service.ts";
import { fixtureBinding, policy, stableKey } from "./fixture.ts";

const url = new URL(process.env.DATABASE_URL ?? "http://invalid");
if (process.env.CI !== "true" || !["127.0.0.1", "localhost"].includes(url.hostname) || url.pathname !== "/vico_user_ai_u6_browser_test") throw new Error("Own disposable U6 database required");
const c = new pg.Client({ connectionString: url.toString() });
await c.connect();
try {
  const actual = (await c.query("select current_database() db,current_schema() schema")).rows[0];
  if (actual.db !== "vico_user_ai_u6_browser_test" || actual.schema !== "public") throw new Error("Wrong database");
  await c.query(`create table u6_inference(id integer generated always as identity primary key,
    model text not null,payload jsonb not null,mode text not null,returned_at timestamptz)`);
  for (const [tag, direction, name] of [["ru", "ltr", "Русский"], ["he", "rtl", "עברית"]]) {
    await c.query("insert into locales(tag,translation_status,publication_status,direction,fallback_chain,aliases,match_tags,native_name,presentation_metadata) values($1,'draft','active',$2,'{en}','{}','{}',$3,'{}') on conflict(tag) do nothing", [tag, direction, name]);
  }
  const corpus = JSON.parse(await readFile(new URL("./corpus.json", import.meta.url), "utf8"));
  const db = drizzle(c), forum = new DrizzleForumRepository(db, { cooldownMs: 0, now: () => new Date() });
  const topics = {};
  const index = () => new ForumRetrievalIndex(db, new WorkersAiProvider(fixtureBinding(url.toString()), policy, stableKey, new WorkersAiAdmissionStore(db, policy), null, async () => true));
  let phase = "ready";
  console.log("READY");
  for await (const line of readline.createInterface({ input: process.stdin, crlfDelay: Infinity })) {
    try {
      const input = JSON.parse(line); let result;
      phase = input.operation;
      if (input.operation === "sql") result = (await c.query(input.sql, input.params ?? [])).rows;
      else if (input.operation === "seed") {
        const section = randomUUID();
        await forum.createCategory({ id: section, name: "U6 synthetic corpus" });
        await forum.createSection({ id: section, categoryId: section, name: "U6 synthetic section" });
        for (const topic of corpus.topics) {
          phase = "seed-topic-" + topic.key;
          const id = randomUUID(), postId = randomUUID(), titleRevisionId = randomUUID(), bodyRevisionId = randomUUID();
          await forum.createTopicWithInitialPost({ id, sectionId: section, authorId: input.author, tags: [],
            titleRevision: { id: titleRevisionId, originalContent: topic.title, sourceLocale: topic.locale },
            initialPost: { id: postId, topicId: id, authorId: input.author,
              bodyRevision: { id: bodyRevisionId, originalContent: topic.body, sourceLocale: topic.locale } } });
          topics[topic.key] = { id, postId, titleRevisionId, bodyRevisionId };
        }
        phase = "seed-posts";
        for (const key of ["oauth", "react"]) {
          const id = randomUUID();
          await forum.createPost({ id, topicId: topics[key].id, authorId: input.author,
            bodyRevision: { id: randomUUID(), originalContent: key === "oauth" ? "Match the OAuth redirect URI exactly." : "REPLY_U6_TOKEN identifies a visible reply.", sourceLocale: "en" } });
          if (key === "oauth") {
            await new ForumService(forum).selectBestAnswer(topics[key].id, id, input.author);
            await new ForumService(forum).markTopicSolved(topics[key].id, input.author);
          }
        }
        phase = "seed-index";
        const i = index(); await i.backfill(null, 16);
        for (let n = 0; n < 32; n++) if (await i.drainOne() === "idle") break;
        if ((await i.readCurrent(Object.values(topics).map(t => t.id))).length !== corpus.topics.length) throw new Error("Index seed incomplete");
        if (!(await forum.search("HIDDEN_U6_ONLY")).length || !(await forum.search("OBSOLETE_U6_MARKER")).length) throw new Error("Negative controls not initially visible");
        phase = "seed-hide";
        const moderator = randomUUID();
        await c.query('insert into "user"(id,name,email) values($1,$2,$3)', [moderator, "U6 moderator", moderator + "@u6.test.invalid"]);
        await c.query("insert into authz_user_roles(user_id,role_id) values($1,'builtin-moderator')", [moderator]);
        await new ForumService(forum).setTopicVisibility({ topicId: topics.hidden.id, actorId: moderator,
          hidden: true, expectedVisibilityVersion: 0, expectedRevisionId: topics.hidden.titleRevisionId, reason: "Synthetic U6 visibility control" });
        phase = "seed-edit";
        await forum.revisePostBody(topics.stale.postId, topics.stale.bodyRevisionId,
          { id: randomUUID(), originalContent: "Unrelated graphics shader", sourceLocale: "en" }, input.author);
        if ((await i.readCurrent([topics.hidden.id, topics.stale.id])).length) throw new Error("Stale or hidden vector survived invalidation");
        result = topics;
      } else if (input.operation === "lexical") {
        const hits = await forum.search(input.term, 50);
        result = hits.map(hit => Object.keys(topics).find(key => topics[key].id === hit.id)).filter(Boolean);
      } else if (input.operation === "drop-index") {
        await c.query("delete from forum_retrieval_index"); result = true;
      } else if (input.operation === "maintenance") {
        // Age only disposable derived cache metadata to reach the documented
        // retention boundary. Canonical revisions/visibility stay untouched.
        await c.query("update forum_retrieval_index set updated_at=clock_timestamp()-interval '2 days' where topic_id=$1", [topics.stale.id]);
        const i = index(), cleaned = await i.cleanup(16);
        if (cleaned.cleared !== 1) throw new Error("Expected retained stale vector cleanup");
        const before = Number((await c.query("select count(*) n from u6_inference")).rows[0].n);
        await i.backfill(null, 16);
        for (let n = 0; n < 16; n++) if (await i.drainOne() === "idle") break;
        const current = await i.readCurrent([topics.stale.id, topics.hidden.id]);
        const after = Number((await c.query("select count(*) n from u6_inference")).rows[0].n);
        if (current.length !== 1 || current[0].source.id !== topics.stale.id || after !== before + 1) throw new Error("Maintenance source/admission boundary failed");
        result = { cleared: cleaned.cleared, reindexed: current.length, physical_calls: after - before, hidden_indexed: false };
      } else if (input.operation === "measure") {
        result = (await c.query(`select (select count(*)::int from forum_retrieval_index) as documents,
          pg_relation_size('forum_retrieval_index')::int as table_bytes,pg_total_relation_size('forum_retrieval_index')::int as total_bytes,
          (select count(*)::int from u6_inference) as inference,(select coalesce(sum(reserved),0)::text from workers_ai_budget) as reserved_micro_neurons,
          (select coalesce(sum(pg_column_size(embedding)),0)::int from forum_retrieval_index) as vector_bytes,
          (select count(*)::int from workers_ai_attempts where completed_at is null) as unresolved`)).rows[0];
        result.envelopes = { query: 0, document: 0, generation: 0, output: 0 };
        for (const { payload } of (await c.query("select payload from u6_inference")).rows) {
          if (payload.input) {
            const kind = payload.input[0].startsWith("title: ") ? "document" : "query";
            result.envelopes[kind] = Math.max(result.envelopes[kind], Buffer.byteLength(payload.input[0]) + policy.framingTokens);
          } else if (payload.messages) {
            result.envelopes.generation = Math.max(result.envelopes.generation, Buffer.byteLength(JSON.stringify(payload.messages)) + policy.framingTokens);
            result.envelopes.output = Math.max(result.envelopes.output, payload.max_completion_tokens);
          }
        }
      } else throw new Error("Unknown U6 operation");
      console.log(JSON.stringify({ result }));
    } catch (error) {
      const code = error?.code ?? error?.cause?.code;
      console.error("U6_FIXTURE_PHASE " + phase + " " + (/^[A-Z0-9]{5}$/.test(code ?? "") ? code : "unclassified"));
      console.log(JSON.stringify({ error: "U6 fixture operation failed" }));
    }
  }
} finally { await c.end(); }
