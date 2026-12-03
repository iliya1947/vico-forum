/** Disposable fixture/inspection process for connected U4 retrieval acceptance. */
import process from "node:process";
import readline from "node:readline";
import console from "node:console";
import { URL } from "node:url";
import crypto from "node:crypto";
import pg from "pg";
import { drizzle } from "drizzle-orm/node-postgres";
import { DrizzleForumRepository } from "../../../db/forum-repository.ts";
import { ForumRetrievalIndex } from "../../../db/forum-retrieval-index.ts";
import { HELP_SOLUTIONS_SERVICE_SECTION_ID } from "../../../db/forum-identifiers.ts";
import { browserDocumentFixture } from "./fixture.ts";

const url = new URL(process.env.DATABASE_URL ?? "http://invalid");
if (process.env.CI !== "true" || !["localhost", "127.0.0.1"].includes(url.hostname)
  || url.pathname !== "/vico_user_ai_u4_browser_test")
  throw new Error("Own disposable Consultant browser database required");
const client = new pg.Client({ connectionString: url.toString() });
await client.connect();
const database = await client.query("select current_database() db,current_schema() schema");
if (database.rows[0]?.db !== "vico_user_ai_u4_browser_test" || database.rows[0]?.schema !== "public") {
  await client.end();
  throw new Error("Wrong disposable Consultant database");
}
const forum = new DrizzleForumRepository(drizzle(client), { cooldownMs: 0, now: () => new Date() });

async function createTopic(authorId, sectionId, title, tags = []) {
  const id = crypto.randomUUID(), postId = crypto.randomUUID(), titleRevisionId = crypto.randomUUID();
  await forum.createTopicWithInitialPost({
    id, sectionId, authorId, tags,
    titleRevision: { id: titleRevisionId, originalContent: title, sourceLocale: "en" },
    initialPost: { id: postId, topicId: id, authorId,
      bodyRevision: { id: crypto.randomUUID(), originalContent: "Consultant public fixture body", sourceLocale: "en" } },
  });
  return { id, postId, title, titleRevisionId };
}

for (const [tag, direction, nativeName] of [
  ["ru", "ltr", "Русский"], ["he", "rtl", "עברית"],
]) {
  await client.query(
    "insert into locales(tag,translation_status,publication_status,direction,fallback_chain,aliases,match_tags,native_name,presentation_metadata) "
    + "values($1,'draft','active',$2,'{en}','{}','{}',$3,'{}') on conflict(tag) do nothing",
    [tag, direction, nativeName],
  );
}
console.log("READY");
try {
  for await (const line of readline.createInterface({ input: process.stdin, crlfDelay: Infinity })) {
    try {
      const input = JSON.parse(line);
      let result;
      if (input.operation === "sql") {
        result = (await client.query(input.sql, input.params ?? [])).rows;
      } else if (input.operation === "seed") {
        await forum.createCategory({ id: input.prefix, name: "U4 retrieval acceptance category" });
        await forum.createSection({ id: input.prefix, categoryId: input.prefix, name: "U4 retrieval acceptance section" });
        const topics = {};
        const tag = [{ key: "node", name: "Node" }, { key: "streams", name: "Streams" }];
        topics.exact = await createTopic(input.author, input.prefix, "EPIPE", tag);
        topics.related = await createTopic(input.author, input.prefix, "Broken stream transport", tag);
        topics.help = await createTopic(input.author, HELP_SOLUTIONS_SERVICE_SECTION_ID, "Broken pipe in Help", tag);
        topics.weak = await createTopic(input.author, input.prefix, "Unrelated graphics", []);
        const bestId = crypto.randomUUID();
        await forum.createPost({ id: bestId, topicId: topics.related.id, authorId: input.author,
          bodyRevision: { id: crypto.randomUUID(), originalContent: "A current selected public answer", sourceLocale: "en" } });
        await forum.selectBestAnswer(topics.related.id, bestId, input.author);
        const hidden = await createTopic(input.author, input.prefix, "Private hidden fixture", [{ key: "hidden_r3_only_tag", name: "Hidden R3 only tag" }]);
        await client.query("insert into authz_user_permission_overrides(user_id,permission_key,effect) values($1,'forum.content.visibility.manage','allow')", [input.author]);
        await forum.setTopicVisibility({ topicId: hidden.id, actorId: input.author, hidden: true,
          expectedVisibilityVersion: 0, expectedRevisionId: hidden.titleRevisionId, reason: "Disposable hidden-only tag fixture" });
        await client.query("delete from authz_user_permission_overrides where user_id=$1 and permission_key='forum.content.visibility.manage'", [input.author]);
        const categories = [];
        for (const [count, name] of [[0, "Storage Atlas Zero"], [1, "Storage Atlas One"], [2, "Storage Atlas Many"]]) {
          const id = input.prefix + "-category-" + count;
          await forum.createCategory({ id, name });
          for (let i = 0; i < count; i++) await forum.createSection({ id: id + "-child-" + i, categoryId: id, name: "Child " + i });
          categories.push({ id, name, count });
        }
        const index = new ForumRetrievalIndex(drizzle(client), browserDocumentFixture);
        await index.backfill(null, 16);
        for (let i = 0; i < 16; i++) {
          if (await index.drainOne() === "idle") break;
        }
        const ready = await index.readCurrent(Object.values(topics).map(topic => topic.id));
        if (ready.length !== 4) throw new Error("Expected four current synthetic index rows");
        result = { sectionId: input.prefix, topics, categories };
      } else throw new Error("Unknown fixture operation");
      console.log(JSON.stringify({ result }));
    } catch (error) {
      console.log(JSON.stringify({ error: String(error) }));
    }
  }
} finally {
  await client.end();
}
