/** Disposable fixture process. Real repository, index and admission; mock inference only. */
import process from "node:process";
import readline from "node:readline";
import console from "node:console";
import { URL } from "node:url";
import crypto from "node:crypto";
import pg from "pg";
import { drizzle } from "drizzle-orm/node-postgres";
import { DrizzleForumRepository } from "../../../db/forum-repository.ts";
import { ForumService } from "../../../db/forum-service.ts";
import { DrizzleForumAttachments } from "../../../db/forum-attachments.ts";
import { ForumRetrievalIndex } from "../../../db/forum-retrieval-index.ts";
import { HELP_SOLUTIONS_SERVICE_SECTION_ID } from "../../../db/forum-identifiers.ts";
import { WorkersAiAdmissionStore } from "../../../db/workers-ai-admission.ts";
import { WorkersAiProvider } from "../../../app/consultant/workers-ai.server.ts";
import { createMockInference } from "./mock.ts";
import { policy, stableKey } from "./policy.ts";

const url = new URL(process.env.DATABASE_URL ?? "http://invalid");
if (process.env.CI !== "true" || !["localhost", "127.0.0.1"].includes(url.hostname) ||
    url.pathname !== "/vico_user_ai_u5_browser_test") throw new Error("Own disposable U5 database required");
const client = new pg.Client({ connectionString: url.toString() });
await client.connect();
try {
  const database = await client.query("select current_database() db,current_schema() schema");
  if (database.rows[0]?.db !== "vico_user_ai_u5_browser_test" || database.rows[0]?.schema !== "public") throw new Error("Wrong disposable database");
  await client.query(`
    create table u5_fixture_controls(case_id text primary key, mode text not null, released boolean not null default false);
    create table u5_fixture_inference(id integer generated always as identity primary key,
      case_id text not null references u5_fixture_controls(case_id), model text not null, payload jsonb not null,
      started_at timestamptz not null default clock_timestamp(), returned_at timestamptz);
    insert into u5_fixture_controls(case_id,mode) values ('default','valid'),('index','valid');
  `);
  const db = drizzle(client);
  const forum = new DrizzleForumRepository(db, { cooldownMs: 0, now: () => new Date() });
  const service = new ForumService(forum);
  async function createTopic(authorId, sectionId, title) {
    const id = crypto.randomUUID(), postId = crypto.randomUUID(), titleRevisionId = crypto.randomUUID(), bodyRevisionId = crypto.randomUUID();
    await forum.createTopicWithInitialPost({
      id, sectionId, authorId, tags: [{ key: "oauth", name: "OAuth" }],
      titleRevision: { id: titleRevisionId, originalContent: title, sourceLocale: "en" },
      initialPost: { id: postId, topicId: id, authorId,
        bodyRevision: { id: bodyRevisionId, originalContent: "OAuth redirect URI matching prevents callback errors.", sourceLocale: "en" } },
    });
    return { id, postId, titleRevisionId, bodyRevisionId, title };
  }
  console.log("READY");
  for await (const line of readline.createInterface({ input: process.stdin, crlfDelay: Infinity })) {
    try {
      const input = JSON.parse(line);
      let result;
      if (input.operation === "sql") result = (await client.query(input.sql, input.params ?? [])).rows;
      else if (input.operation === "seed") {
        await forum.createCategory({ id: input.prefix, name: "U5 acceptance category" });
        await forum.createSection({ id: input.prefix, categoryId: input.prefix, name: "U5 acceptance section" });
        const topics = {
          main: await createTopic(input.author, input.prefix, "VICOEXACTMARKER VICOTIMEOUTMARKER OAuth configuration"),
          hide: await createTopic(input.author, input.prefix, "Callback visibility race"),
          edit: await createTopic(input.author, input.prefix, "Callback revision race"),
          related: await createTopic(input.author, input.prefix, "Redirect URI matching"),
          help: await createTopic(input.author, HELP_SOLUTIONS_SERVICE_SECTION_ID, "Help callback configuration"),
        };
        // A real stored attachment reference; no R2/provider object is needed
        // to prove that attachment metadata never enters the public projection.
        const attachments = new DrizzleForumAttachments(db);
        const attachment = { id: crypto.randomUUID(), ownerId: input.author, contextKey: "topic:" + topics.main.id + ":reply",
          draftId: crypto.randomUUID(), objectKey: "private/" + crypto.randomUUID(), fileName: "PRIVATE_ATTACHMENT_CANARY.txt",
          declaredMime: "text/plain", detectedType: "text", responseMime: "text/plain; charset=utf-8",
          byteSize: 12, verificationStatus: "type-checked" };
        await attachments.createDraftAttachment(attachment);
        await client.query("insert into forum_post_attachments(post_id,attachment_id,created_at) values($1,$2,now())",
          [topics.main.postId, attachment.id]);
        result = { sectionId: input.prefix, topics, attachment: { id: attachment.id, objectKey: attachment.objectKey, fileName: attachment.fileName } };
      } else if (input.operation === "index") {
        const admission = new WorkersAiAdmissionStore(db, policy);
        const provider = new WorkersAiProvider(createMockInference(url.toString(), "index"), policy, stableKey, admission, null, async () => true);
        const index = new ForumRetrievalIndex(db, provider);
        await index.backfill(null, 16);
        for (let i = 0; i < 16; i++) if (await index.drainOne() === "idle") break;
        result = (await index.readCurrent(input.ids)).map(item => item.source.id);
      } else if (input.operation === "hide") {
        result = await service.setTopicVisibility({ topicId: input.topic.id, actorId: input.moderator, hidden: true,
          expectedVisibilityVersion: 0, expectedRevisionId: input.topic.titleRevisionId, reason: "U5 visibility race" });
      } else if (input.operation === "edit") {
        result = await forum.revisePostBody(input.topic.postId, input.topic.bodyRevisionId,
          { id: crypto.randomUUID(), originalContent: "Changed current public evidence.", sourceLocale: "en" }, input.author);
      } else throw new Error("Unknown fixture operation");
      console.log(JSON.stringify({ result: result ?? true }));
    } catch {
      // Never put session-bearing diagnostics or provider payloads in CI logs.
      console.log(JSON.stringify({ error: "U5 fixture operation failed" }));
    }
  }
} finally { await client.end(); }
