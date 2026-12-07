import { expect, it } from "vitest";
import { drizzle } from "drizzle-orm/node-postgres";
import type { Client } from "pg";
import { DrizzleForumRepository } from "./forum-repository";

it("selects a bounded winner set for every period before hydrating Popular summaries", async () => {
  let queryText = "";
  const client = { async query(statement: { text: string }) {
    queryText = statement.text;
    return { rows: [] };
  } } as unknown as Client;
  const repository = new DrizzleForumRepository(drizzle(client));
  expect(await repository.readPopular(new Date("2025-01-01T00:00:00Z"), 5))
    .toEqual({ "24h": [], "7d": [], "30d": [] });
  expect(queryText.match(/\blimit \$\d+/gi)).toHaveLength(3);
  expect(queryText.match(/\bunion all\b/gi)).toHaveLength(2);
  expect(queryText.indexOf('from "period_winners"')).toBeGreaterThan(queryText.lastIndexOf("limit "));
});
