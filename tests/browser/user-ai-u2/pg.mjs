/** Disposable fixture/inspection process for connected Consultant acceptance. */
import process from "node:process";
import readline from "node:readline";
import console from "node:console";
import { URL } from "node:url";
import crypto from "node:crypto";
import pg from "pg";
import { drizzle } from "drizzle-orm/node-postgres";
import { DrizzleForumRepository } from "../../../db/forum-repository.ts";

const url = new URL(process.env.DATABASE_URL ?? "http://invalid");
if (process.env.CI !== "true" || !["localhost", "127.0.0.1"].includes(url.hostname)
  || url.pathname !== "/vico_consultant_browser_test")
  throw new Error("Own disposable Consultant browser database required");
const client = new pg.Client({ connectionString: url.toString() });
await client.connect();
const database = await client.query("select current_database() db,current_schema() schema");
if (database.rows[0]?.db !== "vico_consultant_browser_test" || database.rows[0]?.schema !== "public") {
  await client.end();
  throw new Error("Wrong disposable Consultant database");
}
const forum = new DrizzleForumRepository(drizzle(client), { cooldownMs: 0, now: () => new Date() });

async function createTopic(authorId, sectionId, title) {
  const id = crypto.randomUUID(), postId = crypto.randomUUID();
  await forum.createTopicWithInitialPost({
    id, sectionId, authorId,
    titleRevision: { id: crypto.randomUUID(), originalContent: title, sourceLocale: "en" },
    initialPost: { id: postId, topicId: id, authorId,
      bodyRevision: { id: crypto.randomUUID(), originalContent: "Consultant public fixture body", sourceLocale: "en" } },
  });
  return { id, postId, title };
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
        for (const [tag, direction, nativeName] of [
          ["ru", "ltr", "Русский"], ["he", "rtl", "עברית"],
        ]) {
          await client.query(
            "insert into locales(tag,translation_status,publication_status,direction,fallback_chain,aliases,match_tags,native_name,presentation_metadata) "
            + "values($1,'draft','active',$2,'{en}','{}','{}',$3,'{}') on conflict(tag) do nothing",
            [tag, direction, nativeName],
          );
        }
        await forum.createCategory({ id: input.prefix, name: "Consultant acceptance category" });
        await forum.createSection({ id: input.prefix, categoryId: input.prefix, name: "Consultant acceptance section" });
        result = { sectionId: input.prefix, topic: await createTopic(input.author, input.prefix, "Consultant browser fixture topic") };
      } else throw new Error("Unknown fixture operation");
      console.log(JSON.stringify({ result }));
    } catch (error) {
      console.log(JSON.stringify({ error: String(error) }));
    }
  }
} finally {
  await client.end();
}
