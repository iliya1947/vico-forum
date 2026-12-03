import { sql } from "drizzle-orm";
import type { NodePgDatabase } from "drizzle-orm/node-postgres";
import { HELP_SOLUTIONS_SERVICE_SECTION_ID } from "./forum-identifiers";

export const RETRIEVAL_SOURCE_LIMIT = 16;
export const RETRIEVAL_PROJECTION_VERSION = 1;
export type RetrievalScope = "forum" | "help";

export interface RetrievalSourcePost {
  readonly id: string;
  readonly revisionId: string;
  readonly sourceLocale: string;
  readonly excerpt: string;
  readonly kind: "question" | "best-answer" | "reply";
}

export interface PublicRetrievalSource {
  readonly id: string;
  readonly titleRevisionId: string;
  readonly title: string;
  readonly sourceLocale: string;
  readonly tags: readonly string[];
  readonly posts: readonly RetrievalSourcePost[];
  readonly categoryId: string;
  readonly categoryName: string;
  readonly sectionName: string | null;
  readonly sectionId: string | null;
  readonly isSolved: boolean;
  readonly isClosed: boolean;
  readonly bestAnswerPostId: string | null;
}

/** Exact server-only output proof, including live metadata not present in the
 * vector identity. Ambiguous/missing/changed canonical evidence is discarded. */
export function matchingPublicRetrievalSources(expected: readonly PublicRetrievalSource[],
  current: readonly PublicRetrievalSource[]): ReadonlySet<string> {
  const signature = (source: PublicRetrievalSource) => JSON.stringify([
    source.id, source.titleRevisionId, source.title, source.sourceLocale,
    source.categoryId, source.sectionId, source.categoryName, source.sectionName, source.isClosed, source.isSolved,
    source.bestAnswerPostId, source.tags,
    source.posts.map(post => [post.id, post.revisionId, post.sourceLocale, post.excerpt, post.kind]),
  ]);
  return new Set(expected.filter(source => {
    const matches = current.filter(item => item.id === source.id);
    return matches.length === 1 && signature(matches[0]) === signature(source);
  }).map(source => source.id));
}

export function isRetrievalId(id: unknown): id is string {
  return typeof id === "string" && !!id.trim() && id.length <= 256 && !id.includes("\0");
}

export function validateRetrievalIds(ids: readonly string[]): string[] {
  if (!Array.isArray(ids) || ids.length > RETRIEVAL_SOURCE_LIMIT ||
    Array.from(ids).some((id) => !isRetrievalId(id))) {
    throw new RangeError("invalid retrieval topic batch");
  }
  return [...new Set(ids)];
}

type RetrievalRow = {
  id: string;
  title_revision_id: string;
  title: string;
  source_locale: string;
  tags: string[];
  posts: RetrievalSourcePost[];
  category_id: string;
  category_name: string;
  section_name: string;
  section_id: string;
  is_solved: boolean;
  is_closed: boolean;
  best_answer_post_id: string | null;
};

/**
 * Server-only bounded snapshot of current public source evidence. This is not
 * readTopicPage: no profiles, attachments, old revisions, private queues or
 * solution-moderation status/reasons are fetched. The Search/Help readers remain the
 * authoritative lexical paths.
 *
 * One SQL statement observes the topic, owner-matched current revisions,
 * current public location and selected visible posts in a single PG snapshot.
 * Root/best-answer selection never promotes a hidden post to public evidence.
 */
export async function readPublicRetrievalSources(
  database: Pick<NodePgDatabase, "execute">,
  ids: readonly string[],
  scope: RetrievalScope = "forum",
): Promise<PublicRetrievalSource[]> {
  const uniqueIds = validateRetrievalIds(ids);
  if (scope !== "forum" && scope !== "help") throw new RangeError("invalid retrieval scope");
  if (!uniqueIds.length) return [];
  const idList = sql.join(uniqueIds.map((id) => sql`${id}`), sql`, `);
  const helpOnly = scope === "help"
    ? sql`AND t.section_id = ${HELP_SOLUTIONS_SERVICE_SECTION_ID}`
    : sql``;
  const result = await database.execute<RetrievalRow>(sql`
    SELECT t.id, title.id AS title_revision_id, left(title.original_content, 320) AS title,
      title.source_locale, s.id AS section_id, c.id AS category_id,
      left(s.name, 200) AS section_name, left(c.name, 200) AS category_name,
      t.is_solved, t.is_closed,
      CASE WHEN best.id IS NOT NULL AND best_revision.id IS NOT NULL THEN best.id ELSE NULL END AS best_answer_post_id,
      tags.items AS tags, selected.items AS posts
    FROM forum_topics t
    INNER JOIN forum_topic_title_revisions title
      ON title.topic_id = t.id AND title.id = t.current_title_revision_id
    INNER JOIN forum_sections s ON s.id = t.section_id
    INNER JOIN forum_categories c ON c.id = s.category_id
    LEFT JOIN LATERAL (
      SELECT p.id FROM forum_posts p
      WHERE p.topic_id = t.id
      ORDER BY p.created_at, p.id LIMIT 1
    ) root ON true
    LEFT JOIN forum_posts best
      ON best.topic_id = t.id AND best.id = t.best_answer_post_id AND NOT best.is_hidden
    LEFT JOIN forum_post_revisions best_revision
      ON best_revision.post_id = best.id AND best_revision.id = best.current_revision_id
    CROSS JOIN LATERAL (
      SELECT coalesce(jsonb_agg(tag.key ORDER BY tag.key), '[]'::jsonb) AS items
      FROM (
        SELECT left(ft.tag_key, 65) AS key
        FROM forum_topic_tags ft INNER JOIN forum_tags f ON f.key = ft.tag_key
        WHERE ft.topic_id = t.id ORDER BY ft.tag_key LIMIT 11
      ) tag
    ) tags
    CROSS JOIN LATERAL (
      SELECT coalesce(jsonb_agg(jsonb_build_object(
        'id', p.id, 'revisionId', revision.id, 'sourceLocale', revision.source_locale,
        'excerpt', left(revision.original_content, CASE WHEN choice.priority < 2 THEN 640 ELSE 320 END),
        'kind', CASE choice.priority WHEN 0 THEN 'question' WHEN 1 THEN 'best-answer' ELSE 'reply' END
      ) ORDER BY choice.priority, p.created_at, p.id), '[]'::jsonb) AS items
      FROM (
        SELECT root.id, 0 AS priority WHERE root.id IS NOT NULL
        UNION ALL
        SELECT best.id, 1 AS priority WHERE best.id IS NOT NULL AND best.id IS DISTINCT FROM root.id
        UNION ALL
        (SELECT other.id, 2 AS priority FROM forum_posts other
         WHERE other.topic_id = t.id AND NOT other.is_hidden
           AND other.id IS DISTINCT FROM root.id AND other.id IS DISTINCT FROM best.id
         ORDER BY other.created_at, other.id LIMIT 4)
      ) choice
      INNER JOIN forum_posts p ON p.id = choice.id AND p.topic_id = t.id AND NOT p.is_hidden
      INNER JOIN forum_post_revisions revision
        ON revision.post_id = p.id AND revision.id = p.current_revision_id
    ) selected
    WHERE t.id IN (${idList}) AND NOT t.is_hidden ${helpOnly}
  `);
  const byId = new Map(result.rows.map((row): [string, PublicRetrievalSource] => [row.id, {
    id: row.id,
    titleRevisionId: row.title_revision_id,
    title: row.title,
    sourceLocale: row.source_locale,
    tags: row.tags,
    // Explicitly allow only ordinary-public post evidence at the nested
    // boundary as well as in the SQL projection. Never forward a raw row.
    posts: row.posts.map(post => ({
      id: post.id,
      revisionId: post.revisionId,
      sourceLocale: post.sourceLocale,
      excerpt: post.excerpt,
      kind: post.kind,
    })),
    categoryId: row.category_id,
    categoryName: row.category_name,
    sectionName: row.section_id === HELP_SOLUTIONS_SERVICE_SECTION_ID ? null : row.section_name,
    sectionId: row.section_id === HELP_SOLUTIONS_SERVICE_SECTION_ID ? null : row.section_id,
    isSolved: row.is_solved,
    isClosed: row.is_closed,
    bestAnswerPostId: row.best_answer_post_id,
  }]));
  return uniqueIds.flatMap((id) => {
    const source = byId.get(id);
    return source ? [source] : [];
  });
}

/** Current public structure is read-side ranking evidence, never vector identity.
 * Ordinary Search/Help lexical predicates are unchanged. The service section's
 * implementation name must not create public candidates or ranking evidence. */
export async function readStructureRetrievalIds(database: Pick<NodePgDatabase, "execute">,
  query: string, scope: RetrievalScope): Promise<string[]> {
  const term = query.normalize("NFKC").trim().toLowerCase().replace(/\s+/gu, " ");
  if (scope !== "forum" || term.length < 3 || term.length > 200) return [];
  const result = await database.execute<{ id: string }>(sql`
    SELECT t.id FROM forum_topics t
    INNER JOIN forum_sections s ON s.id=t.section_id
    INNER JOIN forum_categories c ON c.id=s.category_id
    WHERE NOT t.is_hidden AND s.id <> ${HELP_SOLUTIONS_SERVICE_SECTION_ID}
      AND (strpos(lower(regexp_replace(normalize(s.name,NFKC), '[[:space:]]+', ' ', 'g')), ${term}) > 0
        OR strpos(lower(regexp_replace(normalize(c.name,NFKC), '[[:space:]]+', ' ', 'g')), ${term}) > 0)
    ORDER BY t.id LIMIT ${RETRIEVAL_SOURCE_LIMIT}
  `);
  return result.rows.map(row => row.id);
}
