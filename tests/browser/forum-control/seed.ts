import { Client } from "pg";
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { hashPassword, symmetricEncrypt } from "better-auth/crypto";
import { config, databaseName, scopes } from "./config";
import { DrizzleForumRepository } from "../../../db/forum-repository";
import { HELP_SOLUTIONS_SERVICE_SECTION_ID } from "../../../db/forum-identifiers";
import { DrizzleComplaintsRepository } from "../../../db/complaints-repository";
import { ComplaintsService } from "../../../db/complaints-service";
import { PostgresAuthorizationRepository } from "../../../db/authorization-repository";
import { createAuthorizationCapability } from "../../../db/authorization-service";
import { ForumService } from "../../../db/forum-service";

const url = new URL(process.env.DATABASE_URL ?? "invalid:");
const secret = process.env.BETTER_AUTH_SECRET;
const clientSecret = process.env.FORUM_CONTROL_FIXTURE_CLIENT_SECRET;
const password = process.env.FORUM_CONTROL_FIXTURE_PASSWORD;
if (!["127.0.0.1", "localhost"].includes(url.hostname) || url.pathname !== "/" + databaseName ||
    !secret || !clientSecret || !password) throw new Error("Disposable browser fixture required");
const client = new Client({ connectionString: url.href });
await client.connect();
try {
  const db = await client.query("select current_database() db,current_schema() schema");
  if (db.rows[0]?.db !== databaseName || db.rows[0]?.schema !== "public") throw new Error("Wrong fixture database");
  await migrate(drizzle(client), { migrationsFolder: "./drizzle" });
  const hashed = await hashPassword(password);
  for (const id of [config.ownerUserId, "fixture-nonowner", "stage-g-web-target"]) {
    await client.query('insert into "user"(id,name,email,email_verified,created_at,updated_at) values($1,$1,$2,true,now(),now())',
      [id, id + "@example.test"]);
    await client.query("insert into account(id,account_id,provider_id,user_id,password,created_at,updated_at) values($1,$2,'credential',$2,$3,now(),now())",
      [crypto.randomUUID(), id, hashed]);
  }
  // Distinct private fixture marker, never included in GitHub transport.
  await client.query("insert into forum_categories(id,name,sort_position) values('stage-b-category','stage-b-private-marker',100)");
  await client.query("insert into forum_sections(id,category_id,name,sort_position) values('stage-b-section','stage-b-category','Stage B section',100)");
  let seedTime = Date.now() - 180000;
  const repository = new DrizzleForumRepository(drizzle(client), {
    cooldownMs: 5000, now: () => new Date(seedTime += 5001),
  }, undefined, undefined, config.ownerUserId);
  const forum = new ForumService(repository);
  for (const id of ["stage-d-topic", "stage-i-topic", "stage-i-scope-topic", "stage-i-ack-topic", "stage-e-topic-a", "stage-e-topic-b", "stage-e-topic-c", "stage-f-move-visible", "stage-f-move-hidden"]) {
    await forum.createTopicWithInitialPost({
      id, sectionId: "stage-b-section", authorId: "fixture-nonowner",
      titleRevision: { id: id + "-title", originalContent: id + "-private-title", sourceLocale: "en" },
      initialPost: { id: id + "-first", topicId: id, authorId: "fixture-nonowner",
        bodyRevision: { id: id + "-body", originalContent: id + "-private-body", sourceLocale: "en" } },
    });
  }
  await forum.createPost({
    id: "stage-e-topic-a-answer", topicId: "stage-e-topic-a", authorId: config.ownerUserId,
    bodyRevision: { id: "stage-e-topic-a-answer-revision", originalContent: "stage-f-private-answer", sourceLocale: "en" },
  });
  const help = "stage-f-help-moderation";
  await forum.createTopicWithInitialPost({
    id: help, sectionId: HELP_SOLUTIONS_SERVICE_SECTION_ID, authorId: "fixture-nonowner",
    titleRevision: { id: help + "-title", originalContent: "Help moderation fixture", sourceLocale: "en" },
    initialPost: { id: help + "-first", topicId: help, authorId: "fixture-nonowner",
      bodyRevision: { id: help + "-body", originalContent: "Help question", sourceLocale: "en" } },
  });
  await forum.createPost({ id: help + "-answer", topicId: help, authorId: config.ownerUserId,
    bodyRevision: { id: help + "-answer-revision", originalContent: "Help solution fixture", sourceLocale: "en" } });
  await forum.selectBestAnswer(help, help + "-answer", "fixture-nonowner", "own");
  await forum.markTopicSolved(help, "fixture-nonowner", "own");
  await forum.createHelpSignal({ kind: "needs-review", topicId: help, actorId: "fixture-nonowner", explanation: "stage-f-private-help-signal" });
  await forum.createHelpSignal({ kind: "solution-outdated", topicId: help, actorId: config.ownerUserId, explanation: "stage-f-private-outdated-signal" });
  for (const id of ["stage-f-help-duplicate", "stage-f-help-appeal-accepted", "stage-f-help-appeal-rejected", "stage-f-help-remove-appeal"]) {
    await forum.createTopicWithInitialPost({
      id, sectionId: HELP_SOLUTIONS_SERVICE_SECTION_ID, authorId: "fixture-nonowner",
      titleRevision: { id: id + "-title", originalContent: "Help duplicate fixture", sourceLocale: "en" },
      initialPost: { id: id + "-first", topicId: id, authorId: "fixture-nonowner",
        bodyRevision: { id: id + "-body", originalContent: "Help duplicate question", sourceLocale: "en" } },
    });
    if (id !== "stage-f-help-duplicate") {
      await forum.confirmHelpDuplicate(id, help, config.ownerUserId);
      const relationshipId = (await repository.readTopicPage(id))!.duplicateRelationshipId!;
      await forum.appealHelpDuplicate(id, "fixture-nonowner", "stage-f-private-duplicate-appeal", relationshipId);
    }
  }
  // Seed-only clock advances past the earlier database-owned signal timestamp;
  // the canonical writer still records its actual database statement time.
  seedTime = Date.now() + 6000;
  await forum.createHelpSignal({ kind: "duplicate", topicId: "stage-f-help-duplicate", actorId: "fixture-nonowner", proposedOriginalTopicId: help });
  // Separate fixtures avoid altering the exact effect sets of F3b1/F3b2.
  for (const id of ["stage-f-signal-details", "stage-f-signal-solution", "stage-f-signal-duplicate", "stage-f-signal-original", "stage-f-signal-reject", "stage-f-signal-retained"]) {
    await forum.createTopicWithInitialPost({
      id, sectionId: HELP_SOLUTIONS_SERVICE_SECTION_ID, authorId: "fixture-nonowner",
      titleRevision: { id: id + "-title", originalContent: "Help signal fixture", sourceLocale: "en" },
      initialPost: { id: id + "-first", topicId: id, authorId: "fixture-nonowner",
        bodyRevision: { id: id + "-body", originalContent: "Help review question", sourceLocale: "en" } },
    });
  }
  const solution = "stage-f-signal-solution";
  await forum.createPost({ id: solution + "-answer", topicId: solution, authorId: config.ownerUserId,
    bodyRevision: { id: solution + "-answer-revision", originalContent: "Help review answer", sourceLocale: "en" } });
  await forum.selectBestAnswer(solution, solution + "-answer", "fixture-nonowner", "own");
  await forum.markTopicSolved(solution, "fixture-nonowner", "own");
  for (const [kind, topicId, actorId, original] of [
    ["needs-details", "stage-f-signal-details", "fixture-nonowner", null],
    ["needs-details", "stage-f-signal-details", config.ownerUserId, null],
    ["needs-review", solution, "fixture-nonowner", null],
    ["solution-outdated", solution, config.ownerUserId, null],
    ["duplicate", "stage-f-signal-duplicate", "fixture-nonowner", "stage-f-signal-original"],
    ["needs-details", "stage-f-signal-reject", config.ownerUserId, null],
  ] as const) {
    seedTime = Math.max(seedTime, Date.now() + 6000);
    await forum.createHelpSignal({ kind, topicId, actorId, explanation: "stage-f-private-signal-review", proposedOriginalTopicId: original });
  }
  // A retained pending row at an already-applied label exercises the native
  // superseded branch; normal submission deliberately cannot create it.
  await client.query("update forum_topics set needs_details=true where id='stage-f-signal-retained'");
  await client.query("insert into forum_help_signals(id,kind,topic_id,submitted_by_user_id,explanation) values($1,'needs-details','stage-f-signal-retained','fixture-nonowner','stage-f-private-retained-signal')", [crypto.randomUUID()]);
  await forum.setTopicVisibility({topicId:"stage-f-move-hidden",actorId:config.ownerUserId,hidden:true,
    reason:"stage-f-private-move-reason",expectedVisibilityVersion:0,expectedRevisionId:"stage-f-move-hidden-title"});
  const complaints = new ComplaintsService(new DrizzleComplaintsRepository(drizzle(client)),
    createAuthorizationCapability(new PostgresAuthorizationRepository(null, config.ownerUserId, undefined, { client, admit: async () => {} })));
  for (const id of ["stage-h-case-a", "stage-h-case-b", "stage-h-web"]) {
    seedTime = Math.max(seedTime, Date.now() + 6000);
    await forum.createTopicWithInitialPost({ id, sectionId: "stage-b-section", authorId: "fixture-nonowner",
      titleRevision: { id: id + "-title", originalContent: id + "-private-title", sourceLocale: "en" },
      initialPost: { id: id + "-post", topicId: id, authorId: "fixture-nonowner",
        bodyRevision: { id: id + "-revision", originalContent: id + "-private-evidence", sourceLocale: "en" } } });
    if (id === "stage-h-case-a") {
      for (const asset of ["stage-h-evidence-a", "stage-h-foreign-evidence"]) await client.query(`insert into forum_attachments
        (id,owner_id,object_key,file_name,declared_mime,detected_type,response_mime,byte_size,verification_status,created_at)
        values($1,'fixture-nonowner',$2,'evidence.txt','text/plain','text','text/plain',4,'type-checked',now())`, [asset, "stage-h-private-key/" + asset]);
      await client.query("insert into forum_post_attachments(post_id,attachment_id,created_at) values('stage-h-case-a-post','stage-h-evidence-a',now())");
    }
    const target = { kind: "post" as const, topicId: id, postId: id + "-post", revisionId: id + "-revision" };
    await complaints.submit(config.ownerUserId, { target, reason: "spam", explanation: "stage-h-private-report", operationId: crypto.randomUUID() });
    if (id === "stage-h-case-a") await complaints.submit("fixture-nonowner", { target, reason: "spam", explanation: null, operationId: crypto.randomUUID() });
  }
  // M-04: a genuine native topic page whose long bodies exhaust the
  // descriptive text allowance well before the final post in that page.
  const budgetTopic = "final-projection-topic";
  const budgetBody = (i: number) => i < 3 ? "界".repeat(9000) : "Addressable post " + i;
  const budgetPost = (i: number) => budgetTopic + "-" + String(i).padStart(2, "0");
  await forum.createTopicWithInitialPost({ id: budgetTopic, sectionId: "stage-b-section", authorId: "fixture-nonowner",
    titleRevision: { id: budgetTopic + "-title", originalContent: "Projection budget fixture", sourceLocale: "en" },
    initialPost: { id: budgetPost(0), topicId: budgetTopic, authorId: "fixture-nonowner",
      bodyRevision: { id: budgetPost(0) + "-revision", originalContent: budgetBody(0), sourceLocale: "en" } } });
  for (let i = 1; i < 17; i++) {
    await forum.createPost({ id: budgetPost(i), topicId: budgetTopic, authorId: "fixture-nonowner",
      bodyRevision: { id: budgetPost(i) + "-revision", originalContent: budgetBody(i), sourceLocale: "en" } });
  }
  // M-04: genuine parent links, revisions and attached metadata whose
  // unshortenable IDs exceed the result budget at native size 15.
  // Keep paired indexed text keys comfortably below the PG17 index limit.
  const structuralTopic = "final-structural-topic";
  const structuralPost = (i: number) => "final-structural-post-" + String(i).padStart(2, "0") + "x".repeat(1176);
  const structuralAsset = (i: number) => "final-structural-asset-" + String(i).padStart(2, "0") + "y".repeat(1175);
  const structuralBody = (i: number) => ({ id: structuralPost(i) + "-revision", originalContent: "Structural post " + i, sourceLocale: "en" });
  await forum.createTopicWithInitialPost({ id: structuralTopic, sectionId: "stage-b-section", authorId: "fixture-nonowner",
    titleRevision: { id: structuralTopic + "-title", originalContent: "Structural budget fixture", sourceLocale: "en" },
    initialPost: { id: structuralPost(0), topicId: structuralTopic, authorId: "fixture-nonowner", bodyRevision: structuralBody(0) } });
  for (let i = 0; i < 17; i++) {
    if (i) await forum.createPost({ id: structuralPost(i), topicId: structuralTopic, authorId: "fixture-nonowner",
      parentPostId: structuralPost(0), bodyRevision: structuralBody(i) });
    await client.query(`insert into forum_attachments
      (id,owner_id,object_key,file_name,declared_mime,detected_type,response_mime,byte_size,verification_status,created_at)
      values($1,'fixture-nonowner',$2,'structural.txt','text/plain','text','text/plain',4,'type-checked',now())`,
      [structuralAsset(i), "final-structural-private-key-" + i]);
    await client.query("insert into forum_post_attachments(post_id,attachment_id,created_at) values($1,$2,now())",
      [structuralPost(i), structuralAsset(i)]);
  }
  // FC-F01: publish valid attachment selections through the actual native
  // writer. Only temporary uploaded metadata/refs are disposable fixtures;
  // finishPublishedDraft performs the real publication and closes the draft.
  const attachmentTopic = "fc-f01-topic";
  const attachmentCounts = [0, 1, 200, 401, 0];
  const attachmentId = (p: number, i: number) =>
    "fca00000-0000-4000-8000-" + (p * 1000 + i).toString(16).padStart(12, "0");
  const attachmentBody = (p: number) => ({ id: attachmentTopic + "-" + p + "-revision",
    originalContent: "Attachment paging post " + p, sourceLocale: "en" });
  await forum.createTopicWithInitialPost({ id: attachmentTopic, sectionId: "stage-b-section", authorId: "fixture-nonowner",
    titleRevision: { id: attachmentTopic + "-title", originalContent: "Attachment paging fixture", sourceLocale: "en" },
    initialPost: { id: attachmentTopic + "-0", topicId: attachmentTopic, authorId: "fixture-nonowner", bodyRevision: attachmentBody(0) } });
  for (let p = 1; p < attachmentCounts.length; p++) {
    const ids = Array.from({ length: attachmentCounts[p] }, (_, i) => attachmentId(p, i));
    const contextKey = "topic:" + attachmentTopic + ":reply", draftId = crypto.randomUUID();
    if (ids.length) {
      await client.query(`insert into forum_attachments
        (id,owner_id,object_key,file_name,declared_mime,detected_type,response_mime,byte_size,verification_status,created_at)
        select id,'fixture-nonowner','fc-f01-private-object-'||id,'file-'||ordinal||'.txt',
          'text/plain','text','text/plain',4,'type-checked',now()
        from unnest($1::text[]) with ordinality as asset(id,ordinal)`, [ids]);
      await client.query(`insert into forum_attachment_draft_refs(attachment_id,owner_id,context_key,draft_id,created_at)
        select id,'fixture-nonowner',$2,$3,now() from unnest($1::text[]) as asset(id)`, [ids, contextKey, draftId]);
    }
    await forum.createPost({ id: attachmentTopic + "-" + p, topicId: attachmentTopic, authorId: "fixture-nonowner",
      parentPostId: attachmentTopic + "-0", bodyRevision: attachmentBody(p),
      ...(ids.length ? { publishedDraft: { contextKey, draftId, attachmentIds: ids } } : {}) });
  }
  // The ordinary web reader still sees all native attachments in order.
  const publishedAttachmentTopic = await repository.readTopicPage(attachmentTopic);
  if (!publishedAttachmentTopic || publishedAttachmentTopic.posts.length !== attachmentCounts.length)
    throw new Error("FC-F01 native publication missing");
  for (const [p, post] of publishedAttachmentTopic.posts.entries()) {
    if (post.kind === "hidden" || post.id !== attachmentTopic + "-" + p ||
        JSON.stringify(post.attachments?.map(asset => asset.id)) !==
          JSON.stringify(Array.from({ length: attachmentCounts[p] }, (_, i) => attachmentId(p, i))))
      throw new Error("FC-F01 native attachment publication/order mismatch");
  }
  // M-05: more than the old 200-role projection ceiling. These slugs sort
  // after all existing Stage G roles so its ordinary first-page checks stay valid.
  await client.query(`insert into authz_roles(id,slug,display_name)
    select 'final-role-'||lpad(i::text,3,'0'), 'zz-final-role-'||lpad(i::text,3,'0'), 'Final role '||i
    from generate_series(0,200) i`);
  await client.query(`insert into authz_role_permissions(role_id,permission_key)
    select 'final-role-'||lpad(i::text,3,'0'), case when i%2=0 then 'forum.topic.pin' else 'forum.reply.create' end
    from generate_series(0,200) i`);
  // M-07: independent hidden-post and security-evidence fixtures.
  await forum.createTopicWithInitialPost({ id: "final-hidden-topic", sectionId: "stage-b-section", authorId: "fixture-nonowner",
    titleRevision: { id: "final-hidden-title", originalContent: "Hidden reader fixture", sourceLocale: "en" },
    initialPost: { id: "final-hidden-post", topicId: "final-hidden-topic", authorId: "fixture-nonowner",
      bodyRevision: { id: "final-hidden-revision", originalContent: "final-hidden-private-body", sourceLocale: "en" } } });
  await client.query(`insert into forum_attachments
    (id,owner_id,object_key,file_name,declared_mime,detected_type,response_mime,byte_size,verification_status,created_at)
    values('final-hidden-asset','fixture-nonowner','final-hidden-private-key','hidden.txt','text/plain','text','text/plain',4,'type-checked',now())`);
  await client.query("insert into forum_post_attachments(post_id,attachment_id,created_at) values('final-hidden-post','final-hidden-asset',now())");
  await forum.setPostVisibility({ topicId: "final-hidden-topic", postId: "final-hidden-post", actorId: config.ownerUserId,
    hidden: true, reason: "Final hidden reader fixture", expectedVisibilityVersion: 0, expectedRevisionId: "final-hidden-revision" });
  await client.query(`insert into forum_attachment_security_events
    (id,upload_id,uploaded_by_user_id,context_key,draft_id,file_name,declared_mime,detected_type,reason,declared_byte_size,created_at)
    values($1,$2,'fixture-nonowner','section:stage-b-section:new',$3,'final-blocked.exe','application/octet-stream','executable','blocked-executable',4,now())`,
    [crypto.randomUUID(), crypto.randomUUID(), crypto.randomUUID()]);
  // The Stage B overview shows the five newest events, not the full History.
  // Keep its independent marker newest after all Stage F seed mutations.
  await client.query("insert into admin_history(id,actor_id,actor_label,action,target_type,target_id,target_label,context) values($1,$2,$2,'category.created','category','stage-b-category','stage-b-private-marker',$3::jsonb)",
    [crypto.randomUUID(), config.ownerUserId, JSON.stringify({ previousVersion: "0", version: "1", after: { name: "stage-b-private-marker", sortPosition: "100" } })]);
  for (let i = 0; i < 26; i++) {
    const id = "stage-i-cost-" + String(i).padStart(2, "0");
    await client.query('insert into "user"(id,name,email) values($1,$1,$2)', [id, id + "@example.test"]);
  }
  // Mixed Attention used to page 50 topics, not their signals. Eight
  // topics with 26 independent pending submissions each exceed 200 cases.
  // Existing user fixtures keep the account catalog unchanged.
  for (let topicIndex = 0; topicIndex < 8; topicIndex++) {
    const id = "final-mixed-topic-" + topicIndex;
    await forum.createTopicWithInitialPost({ id, sectionId: HELP_SOLUTIONS_SERVICE_SECTION_ID, authorId: "fixture-nonowner",
      titleRevision: { id: id + "-title", originalContent: "Mixed paging fixture", sourceLocale: "en" },
      initialPost: { id: id + "-post", topicId: id, authorId: "fixture-nonowner",
        bodyRevision: { id: id + "-body", originalContent: "Mixed paging question", sourceLocale: "en" } } });
    for (let actorIndex = 0; actorIndex < 26; actorIndex++) {
      seedTime = Math.max(seedTime, Date.now() + 6000);
      await forum.createHelpSignal({ kind: "needs-details", topicId: id,
        actorId: "stage-i-cost-" + String(actorIndex).padStart(2, "0"),
        explanation: "final-mixed-" + topicIndex + "-" + actorIndex });
    }
  }
  const stored = await symmetricEncrypt({ key: secret, data: clientSecret });
  await client.query("insert into oauth_client(id,client_id,client_secret,disabled,skip_consent,subject_type,scopes,redirect_uris,token_endpoint_auth_method,application_type,grant_types,response_types,require_pkce) values($1,$2,$3,false,false,'public',$4,$5,'client_secret_post','web',$6,$7,true)",
    [crypto.randomUUID(), config.clientId, stored, scopes, [config.redirectUri], ["authorization_code", "refresh_token"], ["code"]]);
  await client.query("insert into oauth_resource(id,identifier,name,access_token_ttl,allowed_scopes,disabled) values($1,$2,'Local fixture',300,$3,false)",
    [crypto.randomUUID(), config.resource, scopes]);
  await client.query("insert into oauth_client_resource(id,client_id,resource_id) values($1,$2,$3)",
    [crypto.randomUUID(), config.clientId, config.resource]);
} finally { await client.end(); }
