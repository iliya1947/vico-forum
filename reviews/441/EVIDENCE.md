# Локальные доказательства ревью #441

Документ служебной передачи; не продуктовые тесты и не восстановление архивных suites. Полный вывод и границы — в [REVIEW.md](REVIEW.md). Ниже сохранены исходники одноразовых локальных probes на dad0924ea9970c11285352e7cd38a1bf3685d852. Это фиксирует исполнявшиеся проверки вне временного scratch. Исправления ожиданий/селекторов тестового fixture не меняли продукт.

## Среда и воспроизведение

Все данные синтетические. PostgreSQL17 работал в отдельном одноразовом контейнере `review-441-db`, порт127.0.0.1:55441, database review441. Пароль в исходниках — только локальный фиктивный пароль этого удалённого после проверки контейнера. Никогда не направлять probes на реальные данные.

Пути сохранены для использованной Cloud-среды: /workspace/work/review-441 — exact head; /workspace/work/base-441 — b4cf6d6d879738c3e546bf09d8ad4be314fcf7e0; node_modules — существующие зависимости проекта. Для повторения в другой среде требуется адаптация этих путей и пути к Playwright/esbuild; это не поставляемый runner. Node24.19.0, Chromium151.0.7922.34, PostgreSQL17.

Порядок на свежем одноразовом PostgreSQL: setup441 → check441-db → check441-extra-db → check441-source-any; остальные probes используют подготовленную БД/fixtures. Файлы из разделов копируются в /workspace/work с указанными именами. JSON topic441-first/second создаёт check441-db. ZIP-fixture attachment441.zip — обычный ZIP_STORED с файлом notes.txt и содержимым `A normal note.\n`; создавался Python zipfile.

TypeScript probes вызывались установленным `tsx`; для route imports в Node загрузчики .webp и .css возвращали инертные значения. Браузерные probes вызываются Node с PLAYWRIGHT_BROWSERS_PATH=/workspace/work/pw, JSX bundling через esbuild; локальный HTTP-server закрывается в finally. Кнопки и формы настоящих React-компонентов; реальные route loader/action и Drizzle/PG читают/пишут локальную БД. Auth/permissions/registry и отсутствие внешнего переводчика заданы явными fixture capabilities. Browser fixture отключает загрузку вложений; fault сохранения моделирует временную недоступность writer.

## Наблюдённые результаты

Это сводка выполненных assertions, не полный сырой журнал каждого промежуточного запуска:

- Typegen/tsc, build, drizzle-kit check, git diff --check: успех. Lint: одна унаследованная no-this-alias.
- Base→head migration на125 posts и clean chain; exact production manifest, index validity, constraints/functions/triggers совпали.
- Topic first/after/before/at/replies, stable ordinals, hidden tombstone и point/header-only projections прошли.
- Read-state new/unread/read, скрытый marker и монотонность прошли.
- Discovery limit51/offset50, выдача UI50, поиск без tag fanout, Popular visible activity прошли.
- Counters совпали с SQL oracle после hide/restore/move/rollback/concurrent replies/cascade.
- Source locale own/any/noop/conflict/hidden denial, один history event, сохранение контента прошли.
- Real edit/replay/noop/cooldown/recovery, attachment admission20/21/window recovery, mentions32/33 прошли.
- Web role SELECT публичной summary, отказ приватной summary/user DELETE, trigger-owned write прошли.
-10 actual changed mutation functions отвергли слишком большую форму до записи;32KiB measure helper, service byte ceiling прошли.
- Mark-read/Attention/appeal account mismatch, current permission gates и DTO redaction прошли.
- UTF8 full stream/chunk boundaries, обычные text/ZIP, early preview refusal, object-size mismatch/cancel, upload429/replay201/cancel и range failure cleanup прошли.
- Ranking begin/statement/commit faults: rollback/close и unavailable прошли.
- Chromium: candidate#51→правильныйpostId/DB; dirty edit→pagination block→failed save draft→retry receipt; reply parent/draft across pages; legacy fragment; A→B→A/new snapshot; Admin numbering, hidden root/best in pinned topic; read marker50→100 без перескока через skipped page прошли.

## Исходники

### plan441.md

````markdown
# Independent review #441
Head dad0924ea9970c11285352e7cd38a1bf3685d852; base b4cf6d6d879738c3e546bf09d8ad4be314fcf7e0.
Full 56-file diff and common dependencies, ordinary local scenarios, no exploit tests/external services/archived CI/product edits/#446.
Properties mapped before functional checks:
1. Topic reads: route query -> facade -> repository readonly window -> public/admin projections -> TopicView/AdminTopicView permanent numbers and candidate IDs. First, after, before, at, best outside page, hidden/root slots, parent/reply list, legacy/canonical link; 404 and invalid cursor. Read-state only delivered contiguous range, correct account, recovery.
2. Discovery: route page cap -> reader limit51 offset -> UI50 and previous/next; category/section/tag/tags/unanswered/unread; search title/tag/body and popular visible activity. Hidden topic/post omission and public totals independent of page.
3. Account/permissions: all affected mutations through actual route functions; expected actor for mark-read, appeal resolution, Attention. Guest/denied/stale/success/unavailable and no private read/write on rejected boundary. Public/moderator/Owner projection rules, common #439/#440 guards preserved.
4. Authoring: bounded form and semantic publication limits -> service -> repository transaction; cooldown real edit/no-op/replay, exact receipt to close editor, conflict/failed save preservation, same-topic navigation guards/reply targets. Source-locale own/any/expected revision/visibility/noop/history.
5. Attachments: upload route permission/form/size -> admission before journal/R2; create/dedupe/cancel; R2 structural stream full UTF8, bounded range and cleanup on failure; download repeated visibility/range checks, terminal resource release. Local fake bucket only, real R2 Stage6.
6. Migrations0079–0083: upgrade populated accepted base + empty chain; constraints, snapshots/journal, index validity, manifest and runtime grants/security-definer trigger boundary. Visible counters backfill and normal insert/hide/restore/move/rollback/cascade; ordinary concurrent updates and aggregate oracle.
7. Technical: typegen/tsc, build, lint classified against baseline. Precise environment and local-vs-Stage6 gaps recorded. Review all paths including generated snapshots structurally.

````

### setup441.ts

````typescript
import {Client} from './review-441/node_modules/pg';
import {drizzle} from './review-441/node_modules/drizzle-orm/node-postgres';
import {migrate} from './review-441/node_modules/drizzle-orm/node-postgres/migrator';
const ids={actor:'aaaaaaaa-aaaa-4aaa-aaaa-aaaaaaaaaaaa',other:'bbbbbbbb-bbbb-4bbb-bbbb-bbbbbbbbbbbb',topic:'11111111-1111-4111-a111-111111111111',section:'22222222-2222-4222-a222-222222222222',category:'33333333-3333-4333-a333-333333333333'};
const postId=(n:number)=>'44444444-4444-4444-a444-'+String(n).padStart(12,'0');
async function main(){const c=new Client({connectionString:'postgres://postgres:review441-local@127.0.0.1:55441/review441'});await c.connect();try{
await migrate(drizzle(c),{migrationsFolder:'/workspace/work/base-441/drizzle'});console.log('PASS accepted base migrations');
await c.query('begin');await c.query(`insert into "user"(id,name,email)values($1,'Alice','alice@example.test'),($2,'Bob','bob@example.test')`,[ids.actor,ids.other]);
await c.query(`insert into forum_categories(id,name)values($1,'Review')`,[ids.category]);await c.query(`insert into forum_sections(id,category_id,name)values($1,$2,'Review')`,[ids.section,ids.category]);
await c.query(`insert into forum_topics(id,section_id,author_id,current_title_revision_id)values($1,$2,$3,'title441')`,[ids.topic,ids.section,ids.actor]);await c.query(`insert into forum_topic_title_revisions(id,topic_id,author_id,original_content,source_locale)values('title441',$1,$2,'A normal topic','en')`,[ids.topic,ids.actor]);
for(let n=1;n<=125;n++){await c.query(`insert into forum_posts(id,topic_id,author_id,current_revision_id,parent_post_id,created_at)values($1,$2,$3,$4,$5,$6)`,[postId(n),ids.topic,n%2?ids.actor:ids.other,'body441-'+n,n>1?postId(1):null,new Date(Date.UTC(2026,11,1,0,0,n))]);await c.query(`insert into forum_post_revisions(id,post_id,author_id,original_content,source_locale)values($1,$2,$3,$4,'en')`,['body441-'+n,postId(n),n%2?ids.actor:ids.other,'Normal post '+n]);}
await c.query(`update forum_posts set is_hidden=true,visibility_version=1,visibility_changed_at=now() where id=$1`,[postId(55)]);await c.query(`update forum_topics set best_answer_post_id=$1 where id=$2`,[postId(120),ids.topic]);await c.query('commit');
await migrate(drizzle(c),{migrationsFolder:'/workspace/work/review-441/drizzle'});console.log('PASS upgrade0079–0083 with125 posts/hidden post/best answer');
console.log((await c.query('select * from forum_section_visible_counts where section_id=$1',[ids.section])).rows);
}finally{await c.end();}}
main().catch(e=>{console.error(e);process.exitCode=1;});

````

### check441-db.ts

````typescript
import assert from 'node:assert/strict';
import {writeFileSync,readFileSync} from 'node:fs';
import {randomUUID} from 'node:crypto';
import {Pool} from './review-441/node_modules/pg';
import {drizzle} from './review-441/node_modules/drizzle-orm/node-postgres';
import {DrizzleForumRepository,ForumStateConflictError,ForumAuthorizationError,ForumEntityNotFoundError} from './review-441/db/forum-repository';
import {ForumService,InvalidForumContentError} from './review-441/db/forum-service';
import {ForumWriteRateLimitError} from './review-441/db/forum-write-policy';
import {DrizzleForumAttachments,ForumAttachmentRateLimitError} from './review-441/db/forum-attachments';
import {loadProductionSchemaManifest,readProductionSchemaSnapshot,assertProductionSchemaManifest} from './review-441/.github/scripts/production-schema-manifest.mjs';
import {runtimeCapabilityContracts} from './review-441/.github/scripts/runtime-privileges.mjs';
const uri='postgres://postgres:review441-local@127.0.0.1:55441/review441',pool=new Pool({connectionString:uri}),db=drizzle(pool),repo=new DrizzleForumRepository(db),service=new ForumService(repo);
const A='aaaaaaaa-aaaa-4aaa-aaaa-aaaaaaaaaaaa',B='bbbbbbbb-bbbb-4bbb-bbbb-bbbbbbbbbbbb',T='11111111-1111-4111-a111-111111111111',S='22222222-2222-4222-a222-222222222222',C='33333333-3333-4333-a333-333333333333';
const p=(n:number)=>'44444444-4444-4444-a444-'+String(n).padStart(12,'0');
async function oracle(){const rows=(await pool.query(`select s.section_id,s.visible_topic_count::text topics,s.visible_post_count::text posts,(select count(*)::text from forum_topics t where t.section_id=s.section_id and not t.is_hidden) actual_topics,(select count(*)::text from forum_posts p join forum_topics t on t.id=p.topic_id where t.section_id=s.section_id and not t.is_hidden and not p.is_hidden) actual_posts from forum_section_visible_counts s`)).rows;for(const r of rows){assert.equal(r.topics,r.actual_topics);assert.equal(r.posts,r.actual_posts);}const topic=(await pool.query(`select c.topic_id,c.visible_post_count::text n,(select count(*)::text from forum_posts p where p.topic_id=c.topic_id and not p.is_hidden) actual from forum_topic_visible_counts c`)).rows;for(const r of topic)assert.equal(r.n,r.actual);}
async function main(){try{
const manifest=await loadProductionSchemaManifest('/workspace/work/review-441/.github/production-schema-manifest.json');assertProductionSchemaManifest(await readProductionSchemaSnapshot(pool),manifest);console.log('PASS full PostgreSQL schema/constraints/routines/index validity matches production manifest');
let first=(await repo.readTopicPage(T,{window:{direction:'first'}}))!;assert.equal(first.window!.pagePostIds.length,50);assert.equal(first.posts.length,51);assert.equal(first.window!.externalOrdinals[p(120)],120);assert.equal(first.window!.next,p(50));
const second=(await repo.readTopicPage(T,{window:{direction:'after',anchor:p(50)}}))!;assert.equal(second.window!.firstOrdinal,51);assert.deepEqual(second.window!.pagePostIds,Array.from({length:50},(_,i)=>p(i+51)));assert.deepEqual(second.posts.find(x=>x.id===p(55)),{kind:'hidden',id:p(55),topicId:T,parentPostId:p(1),createdAt:new Date('2026-12-01T00:00:55.000Z')});assert.equal(second.window!.externalOrdinals[p(120)],120);assert.equal(second.window!.externalOrdinals[p(1)],1);
const previous=(await repo.readTopicPage(T,{window:{direction:'before',anchor:p(51)}}))!;assert.deepEqual(previous.window!.pagePostIds,first.window!.pagePostIds);
const at=(await repo.readTopicPage(T,{window:{direction:'at',anchor:p(110)}}))!;assert.equal(at.window!.firstOrdinal,110);assert.equal(at.window!.pagePostIds.length,16);assert.equal(at.window!.next,null);assert.equal(await repo.readTopicPage(T,{window:{direction:'at',anchor:randomUUID()}}),undefined);
const replies=(await repo.readTopicPage(T,{window:{direction:'at',anchor:p(1),replyList:{after:null}}}))!;assert.equal(replies.window!.replyList!.ids.length,50);assert.equal(replies.window!.replyList!.next,p(51));assert.equal(replies.window!.externalOrdinals[p(51)],51);
assert.equal((await repo.readTopicPage(T,{postId:null}))!.posts.length,0);assert.equal((await repo.readTopicPage(T,{postId:p(100)}))!.posts.length,1);
writeFileSync('/workspace/work/topic441-first.json',JSON.stringify(first));writeFileSync('/workspace/work/topic441-second.json',JSON.stringify(second));console.log('PASS first/after/before/at/reply windows, stable ordinals, root/external best, hidden tombstone and point/header-only projections');
assert.equal((await repo.readTopicReadState(A,T))!.state,'new');await repo.advanceTopicReadState(A,T,p(50));assert.equal((await repo.readTopicReadState(A,T))!.firstUnreadPostId,p(51));await repo.advanceTopicReadState(A,T,p(55));assert.equal((await repo.readTopicReadState(A,T))!.firstUnreadPostId,p(56));await repo.advanceTopicReadState(A,T,p(2));assert.equal((await repo.readTopicReadState(A,T))!.lastReadPostId,p(55));await repo.advanceTopicReadState(A,T,p(125));assert.equal((await repo.readTopicReadState(A,T))!.state,'read');await pool.query('delete from forum_topic_read_states');console.log('PASS real read-state new/unread/read, hidden marker and monotonic advance');
// Discovery fixture: ordinary topics and independent tags, enough for two pages.
for(let i=1;i<=55;i++){const t='topic-list-'+String(i).padStart(3,'0');if((await pool.query('select id from forum_topics where id=$1',[t])).rows.length)continue;await service.createTopic({id:t,sectionId:S,authorId:A,titleRevision:{id:t+'-title',originalContent:'List topic '+i,sourceLocale:'en'},tags:[{key:'tag'+String(i).padStart(3,'0'),name:'Tag '+String(i).padStart(3,'0')},{key:'common',name:'Common'}]});await pool.query('begin');await pool.query(`insert into forum_posts(id,topic_id,author_id,current_revision_id,created_at)values($1,$2,$3,$4,$5)`,[t+'-root',t,A,t+'-body',new Date('2026-10-01T00:00:00Z')]);await pool.query(`insert into forum_post_revisions(id,post_id,author_id,original_content,source_locale)values($1,$2,$3,'Old root','en')`,[t+'-body',t+'-root',A]);await pool.query('commit');}
assert.equal((await repo.readSection(S))!.topics.length,51);assert.equal((await repo.readSection(S,{offset:50,limit:51}))!.topics.length,6);assert.equal((await repo.readSection(S))!.totalTopics,56);assert.equal((await repo.readTags()).length,51);assert.equal((await repo.readTags({offset:50,limit:51})).length,6);assert.equal((await repo.readTag('common'))!.topics.length,51);assert.equal((await repo.readUnanswered()).length,51);assert.equal((await repo.readUnreadForUser(A)).length,51);assert.equal((await repo.readUnreadForUser(A,undefined,[T])).length,1);assert.equal((await repo.readUnreadForUser(A,undefined,[])).length,0);
assert.equal((await repo.search('Normal post 100'))[0].id,T);const ranked=await repo.search('common',10);assert.equal(ranked.length,10);assert.ok(ranked.every(x=>x.postCount===1));const popular=await repo.readPopular(new Date('2026-12-08T00:00:00Z'));assert.equal(popular['30d'][0].id,T);assert.equal(popular['30d'][0].activityCount,124);assert.equal(popular['24h'].length,0);console.log('PASS real discovery windows, tag/title/body search without tag fanout, Popular visible activity');
await oracle();await pool.query(`insert into forum_sections(id,category_id,name)values('second-section',$1,'Other')`,[C]);
for(const query of [
 `update forum_posts set is_hidden=false,visibility_version=visibility_version+1,visibility_changed_at=now() where id='${p(55)}'`,
 `update forum_topics set is_hidden=true,visibility_version=visibility_version+1,visibility_changed_at=now() where id='${T}'`,
 `update forum_posts set is_hidden=true,visibility_version=visibility_version+1,visibility_changed_at=now() where id='${p(60)}'`,
 `update forum_topics set section_id='second-section' where id='${T}'`,
 `update forum_topics set is_hidden=false,visibility_version=visibility_version+1,visibility_changed_at=now() where id='${T}'`,
 `update forum_topics set section_id='${S}' where id='${T}'`
]){await pool.query(query);await oracle();}
const client=await pool.connect();try{await client.query('begin');await client.query(`update forum_topics set is_hidden=true,visibility_version=visibility_version+1,visibility_changed_at=now() where id=$1`,[T]);await client.query('rollback');}finally{client.release();}await oracle();
// Ordinary concurrent changes to different rows in one visible topic.
await Promise.all([repo.createPost({id:randomUUID(),topicId:T,authorId:A,bodyRevision:{id:randomUUID(),originalContent:'Concurrent reply A',sourceLocale:'en'}}),repo.createPost({id:randomUUID(),topicId:T,authorId:B,bodyRevision:{id:randomUUID(),originalContent:'Concurrent reply B',sourceLocale:'en'}})]);await oracle();
for(let i=0;i<51;i++)await pool.query(`insert into forum_sections(id,category_id,name,sort_position)values($1,$2,$3,$4)`,['extra-s'+i,C,'Extra '+i,i+1]);const category=(await repo.readCategory(C))!;assert.equal(category.sections.length,51);assert.equal(category.totals!.sections,53);const empty=(await repo.readCategory(C,10,{offset:500,limit:51}))!;assert.equal(empty.sections.length,0);assert.equal(empty.totals!.topics,56);console.log('PASS counters backfill/hide/restore/hidden-topic update/move/rollback/concurrent replies; category page-independent totals/empty later page');
// Source locale correction is atomic and author-scoped, preserves content.
let title=(await repo.readTopicPage(T,{postId:null}))!.title;const corrected=await service.correctTopicTitleSourceLocale({topicId:T,actorId:A,scope:'own',expectedRevisionId:title.id,sourceLocale:'fr'});assert.equal(corrected!.originalContent,title.originalContent);assert.equal(corrected!.sourceLocale,'fr');assert.equal(await service.correctTopicTitleSourceLocale({topicId:T,actorId:A,scope:'own',expectedRevisionId:corrected!.id,sourceLocale:'fr'}),undefined);await assert.rejects(()=>service.correctTopicTitleSourceLocale({topicId:T,actorId:B,scope:'own',expectedRevisionId:corrected!.id,sourceLocale:'de'}),ForumAuthorizationError);await assert.rejects(()=>service.correctTopicTitleSourceLocale({topicId:T,actorId:A,scope:'own',expectedRevisionId:title.id,sourceLocale:'de'}),ForumStateConflictError);
const body=await service.correctPostBodySourceLocale({topicId:T,postId:p(3),actorId:A,scope:'own',expectedRevisionId:'body441-3',sourceLocale:'de'});assert.equal(body!.originalContent,'Normal post 3');console.log('PASS source locale own correction/noop/stale revision/other-author denial with preserved bytes');
let clock=new Date('2026-12-08T12:00:00Z');const editing=new ForumService(new DrizzleForumRepository(db,{cooldownMs:5000,now:()=>clock}));const edit={topicId:T,postId:p(5),actorId:A,expectedRevisionId:'body441-5',body:'Changed post5',draftId:randomUUID(),attachmentIds:[]};await editing.editPublishedPost(edit);const before=(await pool.query('select current_revision_id from forum_posts where id=$1',[p(5)])).rows[0].current_revision_id;await editing.editPublishedPost(edit);assert.equal((await pool.query('select current_revision_id from forum_posts where id=$1',[p(5)])).rows[0].current_revision_id,before);await editing.editPublishedPost({...edit,expectedRevisionId:before,draftId:randomUUID()});await assert.rejects(()=>editing.editPublishedPost({...edit,expectedRevisionId:before,body:'Second real edit',draftId:randomUUID()}),ForumWriteRateLimitError);clock=new Date(clock.getTime()+5000);await editing.editPublishedPost({...edit,expectedRevisionId:before,body:'Second real edit',draftId:randomUUID()});console.log('PASS real edit receipt/replay/noop does not consume budget; cooldown rejects/recovery succeeds');
const uploads=new DrizzleForumAttachments(db);const draft=randomUUID(),uploadId=randomUUID(),context=`topic:${T}:reply`;for(let i=0;i<20;i++)assert.equal(await uploads.admitUpload(B,context,draft,uploadId),null);await assert.rejects(()=>uploads.admitUpload(B,context,draft,uploadId),ForumAttachmentRateLimitError);await pool.query(`update forum_attachment_admission set window_started_at=window_started_at-interval '1 minute' where actor_id=$1`,[B]);assert.equal(await uploads.admitUpload(B,context,draft,uploadId),null);assert.equal((await pool.query('select count from forum_attachment_admission where actor_id=$1',[B])).rows[0].count,1);console.log('PASS actual upload admission20/21/recovery per account');
// Enforce the changed web role contract locally, including trigger-owned tables.
await pool.query('create role review441_web');for(const [table,verbs] of Object.entries(runtimeCapabilityContracts.web.relations))await pool.query(`grant ${verbs.join(',')} on table public."${table}" to review441_web`);const role=await pool.connect();try{await role.query('set role review441_web');assert.equal((await role.query('select count(*) from forum_section_visible_counts')).rows.length,1);await assert.rejects(()=>role.query('select * from forum_topic_visible_counts'),(e:any)=>e.code==='42501');await assert.rejects(()=>role.query('delete from "user" where false'),(e:any)=>e.code==='42501');await role.query('begin');await role.query(`insert into forum_sections(id,category_id,name)values('role-section',$1,'Role section')`,[C]);await role.query('rollback');}finally{await role.query('reset role');role.release();}await oracle();console.log('PASS web grants: reads public summary, private summary/user DELETE denied, section trigger works without write grant');
const journal=JSON.parse(readFileSync('/workspace/work/review-441/drizzle/meta/_journal.json','utf8'));for(let i=79;i<=83;i++){const a=JSON.parse(readFileSync('/workspace/work/review-441/drizzle/meta/'+String(i).padStart(4,'0')+'_snapshot.json','utf8'));const b=JSON.parse(readFileSync('/workspace/work/review-441/drizzle/meta/'+String(i-1).padStart(4,'0')+'_snapshot.json','utf8'));assert.equal(a.prevId,b.id);assert.equal(journal.entries[i].idx,i);}console.log('PASS five generated snapshot links and journal order');
}finally{await pool.end();}}
main().catch(e=>{console.error(e);process.exitCode=1;});

````

### check441-extra-db.ts

````typescript
import assert from 'node:assert/strict';import {Client,Pool} from './review-441/node_modules/pg';import {drizzle} from './review-441/node_modules/drizzle-orm/node-postgres';import {migrate} from './review-441/node_modules/drizzle-orm/node-postgres/migrator';import {randomUUID} from 'node:crypto';
import {DrizzleForumRepository,ForumPublicationContentLimitError,ForumEntityNotFoundError} from './review-441/db/forum-repository';import {ForumService,InvalidForumContentError} from './review-441/db/forum-service';import {FORUM_FORM_MAX_BYTES} from './review-441/app/forum/publication-limits';import {assertProductionSchemaManifest,loadProductionSchemaManifest,readProductionSchemaSnapshot} from './review-441/.github/scripts/production-schema-manifest.mjs';
const uri='postgres://postgres:review441-local@127.0.0.1:55441/review441';const pool=new Pool({connectionString:uri});const A='aaaaaaaa-aaaa-4aaa-aaaa-aaaaaaaaaaaa',T='11111111-1111-4111-a111-111111111111';
async function main(){try{await pool.query('create database review441_empty');const empty=new Client({connectionString:uri.replace('/review441','/review441_empty')});await empty.connect();try{await migrate(drizzle(empty),{migrationsFolder:'/workspace/work/review-441/drizzle'});assertProductionSchemaManifest(await readProductionSchemaSnapshot(empty),await loadProductionSchemaManifest('/workspace/work/review-441/.github/production-schema-manifest.json'));}finally{await empty.end();}console.log('PASS clean schema all84 migrations and exact manifest');
const db=drizzle(pool),repo=new DrizzleForumRepository(db,{cooldownMs:0,now:()=>new Date()}),svc=new ForumService(repo);const cat=randomUUID(),sec=randomUUID(),topic=randomUUID(),post=randomUUID();await repo.createCategory({id:cat,name:'Temporary'});await repo.createSection({id:sec,categoryId:cat,name:'Temporary'});await svc.createTopicWithInitialPost({id:topic,sectionId:sec,authorId:A,titleRevision:{id:randomUUID(),originalContent:'Temporary title',sourceLocale:'en'},initialPost:{id:post,topicId:topic,authorId:A,bodyRevision:{id:randomUUID(),originalContent:'Temporary root',sourceLocale:'en'}}});await pool.query('delete from forum_categories where id=$1',[cat]);assert.equal((await pool.query('select * from forum_section_visible_counts where section_id=$1',[sec])).rows.length,0);assert.equal((await pool.query('select * from forum_topic_visible_counts where topic_id=$1',[topic])).rows.length,0);console.log('PASS category→section→topic→post cascade removes summary state without negative counts');
const ids=Array.from({length:33},()=>randomUUID());for(const [i,id]of ids.entries())await pool.query('insert into "user"(id,name,email)values($1,$2,$3)',[id,'Recipient '+i,'recipient'+i+'@example.test']);const body=(n:number)=>ids.slice(0,n).map((id,i)=>`[User ${i}](/en/users/${id})`).join(' ');await svc.createPost({id:randomUUID(),topicId:T,authorId:A,bodyRevision:{id:randomUUID(),originalContent:body(32),sourceLocale:'en'}});const rejected=randomUUID();await assert.rejects(()=>svc.createPost({id:rejected,topicId:T,authorId:A,bodyRevision:{id:randomUUID(),originalContent:body(33),sourceLocale:'en'}}),ForumPublicationContentLimitError);assert.equal((await pool.query('select id from forum_posts where id=$1',[rejected])).rows.length,0);console.log('PASS distinct real mention recipients32 accepted/33 refused atomically');
assert.throws(()=>svc.editOwnTopicTitle({topicId:T,actorId:A,expectedRevisionId:'unused',title:'x'.repeat(FORUM_FORM_MAX_BYTES+1)}),InvalidForumContentError);assert.throws(()=>svc.createPost({id:randomUUID(),topicId:T,authorId:A,bodyRevision:{id:randomUUID(),sourceLocale:'en',originalContent:'א'.repeat(Math.floor(FORUM_FORM_MAX_BYTES/2)+1)}}),InvalidForumContentError);console.log('PASS non-HTTP publication byte ceiling for title and multibyte body before writing');
}finally{await pool.end();}}main().catch(e=>{console.error(e);process.exitCode=1;});

````

### check441-source-any.ts

````typescript
import assert from 'node:assert/strict';import {Pool} from './review-441/node_modules/pg';import {drizzle} from './review-441/node_modules/drizzle-orm/node-postgres';import {ForumService} from './review-441/db/forum-service';import {DrizzleForumRepository,ForumEntityNotFoundError} from './review-441/db/forum-repository';
const pool=new Pool({connectionString:'postgres://postgres:review441-local@127.0.0.1:55441/review441'}),svc=new ForumService(new DrizzleForumRepository(drizzle(pool)));const B='bbbbbbbb-bbbb-4bbb-bbbb-bbbbbbbbbbbb',T='11111111-1111-4111-a111-111111111111',p=(n:number)=>'44444444-4444-4444-a444-'+String(n).padStart(12,'0');
async function main(){try{const before=(await pool.query('select current_revision_id from forum_posts where id=$1',[p(7)])).rows[0].current_revision_id;const corrected=await svc.correctPostBodySourceLocale({topicId:T,postId:p(7),actorId:B,scope:'any',expectedRevisionId:before,sourceLocale:'fr'});assert.equal(corrected!.originalContent,'Normal post 7');const rows=()=>pool.query("select * from admin_history where target_id=$1 and action='post.sourceLocaleCorrected'",[p(7)]);assert.equal((await rows()).rows.length,1);await svc.correctPostBodySourceLocale({topicId:T,postId:p(7),actorId:B,scope:'any',expectedRevisionId:corrected!.id,sourceLocale:'fr'});assert.equal((await rows()).rows.length,1);await assert.rejects(()=>svc.correctPostBodySourceLocale({topicId:T,postId:p(60),actorId:B,scope:'any',expectedRevisionId:'body441-60',sourceLocale:'fr'}),ForumEntityNotFoundError);console.log('PASS source-locale Any correction preserves bytes, writes one history event, noop adds none, hidden body404');}finally{await pool.end();}}main().catch(e=>{console.error(e);process.exitCode=1;});

````

### check441-routes.ts

````typescript
import assert from 'node:assert/strict';
import {context,A,B,T} from './server441';
import {authSessionContext} from './review-441/app/auth/request-context';
import {authorizationContext} from './review-441/app/authorization/request-context';
import {forumReaderContext,forumWriterContext} from './review-441/app/forum/request-context';
import {topicAction,sectionAction,helpSolutionsCategoryAction} from './review-441/app/forum/actions.server';
import {action as attention} from './review-441/app/routes/attention';
import {action as appeal} from './review-441/app/routes/complaint-appeal-review';
import {complaintAppealContext} from './review-441/app/complaints/appeal-context';
import {presentReviewTopic} from './review-441/app/complaints/review.server';
import {projectAdminTopic} from './review-441/app/admin/topic-model';
import {loader as publicTopic} from './review-441/app/routes/topic';
import {loader as section} from './review-441/app/routes/section';
import {loader as category} from './review-441/app/routes/category';
import {loader as unanswered} from './review-441/app/routes/unanswered';
import {loader as unread} from './review-441/app/routes/unread';
import {loader as tags} from './review-441/app/routes/tags';
import {loader as search} from './review-441/app/routes/search';
import {action as presence} from './review-441/app/routes/presence';
import {action as profile} from './review-441/app/routes/profile';
import {action as settings} from './review-441/app/routes/settings-forum';
import {createCategoryAction,adminCategoryAction,adminSectionAction} from './review-441/app/admin/structure-actions.server';
import {readMeasureForm} from './review-441/app/measures/routes.server';
import {InvalidUserMeasureInputError} from './review-441/db/user-measures';
import {FORUM_FORM_MAX_BYTES} from './review-441/app/forum/publication-limits';
import {ForumStorageUnavailableError} from './review-441/db/hyperdrive-forum';
import {HELP_SOLUTIONS_CATEGORY_ID} from './review-441/db/forum-identifiers';
import {readFileSync} from 'node:fs';
const id='44444444-4444-4444-a444-000000000001',S='22222222-2222-4222-a222-222222222222',C='33333333-3333-4333-a333-333333333333';let writes=0,reads=0;
const req=(fields:any,url='http://forum.test/en/topics/'+T)=>new Request(url,{method:'POST',headers:{origin:'http://forum.test'},body:new URLSearchParams(fields)});
const status=(x:any)=>x instanceof Response?x.status:x.init?.status??200;
const safe=async(f:()=>Promise<any>)=>f().catch(e=>{if(e instanceof Response)return e;throw e;});
function ctx(){const c=context();c.set(forumWriterContext,new Proxy({},{get:()=>async()=>{writes++;return{};}}) as any);return c;}
async function main(){
for(const actor of [undefined,B,A]){writes=0;const r=await topicAction({request:req({intent:'markTopicRead',postId:id,...(actor?{editorActorId:actor}:{})}),params:{locale:'en',topicId:T},context:ctx()});assert.equal(status(r),actor===A?200:actor?409:400);assert.equal(writes,actor===A?1:0);}console.log('PASS actual mark-read action missing/stale/current account400/409/200 and no rejected write');
for(const actor of [undefined,B,A])for(const allow of [false,true]){writes=0;reads=0;const c=ctx();c.set(authorizationContext,{forUser:()=>({has:async()=>allow})} as any);c.set(forumReaderContext,{readHelpSignal:async()=>{reads++;return {topicId:T,kind:'needs-details'};}} as any);const result=await attention({request:req({intent:'acceptHelpSignal',topicId:T,caseId:id,...(actor?{editorActorId:actor}:{})}),context:c});assert.equal(status(result),!actor?400:actor!==A?409:allow?302:403);assert.equal(writes,actor===A&&allow?1:0);assert.equal(reads,actor===A&&allow?1:0);}console.log('PASS actual Attention account/current permission gates before private reads and writes');
for(const actor of [undefined,B,A]){writes=0;const c=ctx();c.set(complaintAppealContext,{resolve:async()=>{writes++;}} as any);const r=await appeal({request:req({intent:'resolve',operationId:id,outcome:'upheld',reasoning:'Reviewed',...(actor?{expectedUserId:actor}:{})}),params:{caseId:id,appealId:id},context:c});assert.equal(status(r),actor===A?200:actor?409:400);assert.equal(writes,actor===A?1:0);}console.log('PASS actual appeal resolution missing/stale/current account400/409/200');
const original={topic:{bestAnswer:{id,solutionModerationStatus:'needs-review'},duplicateRelationshipId:'private-relation',pendingHelpDuplicateAppeal:{id:'private-appeal'}},permissions:{solutionModeration:false,duplicate:false}};const presented=presentReviewTopic(original as any);assert.equal(presented.bestAnswer!.solutionModerationStatus,null);assert.equal(presented.duplicateRelationshipId,null);assert.equal(presented.pendingHelpDuplicateAppeal,null);assert.equal(original.topic.bestAnswer.solutionModerationStatus,'needs-review');const raw=JSON.parse(readFileSync('/workspace/work/topic441-second.json','utf8'));raw.posts.find((p:any)=>p.kind!=='hidden').solutionModerationStatus='needs-review';raw.duplicateRelationshipId='private-relation';const admin=projectAdminTopic(raw,{canManageHelpDuplicate:false,canModerateHelpSolution:false});assert.equal(admin.duplicateRelationshipId,null);assert.ok(admin.posts.every((p:any)=>p.kind==='hidden'||p.solutionModerationStatus!=='needs-review'));
const guest=context();guest.set(authSessionContext,null);guest.set(forumReaderContext,{readTopicPage:async()=>raw} as any);const dto=await publicTopic({request:new Request('http://forum.test/en/topics/'+T),params:{locale:'en',topicId:T},context:guest});assert.equal(dto.data.topic.duplicateRelationshipId,null);assert.equal(dto.data.topic.duplicateDisputed,false);assert.ok(dto.data.topic.posts.every((p:any)=>p.kind==='hidden'||p.solutionModerationStatus!=='needs-review'));console.log('PASS public/admin/complaint projections redact private workflow details without mutating source');
for(const route of [section,category,unanswered,unread,tags]){const result=await route({request:new Request('http://forum.test/en/list?page=1'),params:{locale:'en',sectionId:S,categoryId:C},context:context()} as any);assert.equal(result.data.routePage,1);const output=result.data as any;assert.ok((output.section?.topics??output.category?.sections??output.topics??output.tags).length<=50);}
for(const route of [section,category,unanswered,unread,tags]){const invalid=await safe(()=>route({request:new Request('http://forum.test/en/list?page=201'),params:{locale:'en',sectionId:S,categoryId:C},context:context()} as any));assert.equal(status(invalid),400);}
const c=context();c.set(forumReaderContext,{search:async()=>{throw new ForumStorageUnavailableError();}} as any);assert.equal(status(await safe(()=>search({request:new Request('http://forum.test/en/search?q=normal'),params:{locale:'en'},context:c}))),503);console.log('PASS actual discovery routes page1 trim50/page201 reject; ranked read unavailable503');
const tooLarge={intent:'normal',extra:'a'.repeat(FORUM_FORM_MAX_BYTES)};for(const route of [sectionAction,helpSolutionsCategoryAction,topicAction,attention,presence,profile,settings,createCategoryAction,adminCategoryAction,adminSectionAction]){writes=0;const result=await safe(()=>route({request:req(tooLarge),params:{locale:'en',topicId:T,sectionId:S,categoryId:route===helpSolutionsCategoryAction?HELP_SOLUTIONS_CATEGORY_ID:C,userId:A},context:ctx()} as any));assert.equal(status(result),400,route.name);assert.equal(writes,0);}
await assert.rejects(()=>readMeasureForm(req({intent:'normal',extra:'a'.repeat(32769)}),['intent','extra']),InvalidUserMeasureInputError);console.log('PASS bounded form admission at10 actual changed mutation functions and32KiB measure helper');
}
main().catch(e=>{console.error(e);process.exitCode=1;});

````

### check441-attachments.ts

````typescript
import assert from 'node:assert/strict';
import {createAttachmentStructuralValidator} from './review-441/app/forum/attachment-structural-validation';
import {storePrivateAttachmentStream,AttachmentStorageError} from './review-441/app/forum/attachment-r2';
import {RouterContextProvider} from 'react-router';
import {privateAttachmentBucketContext,forumAttachmentStoreContext} from './review-441/app/forum/attachment-request-context';
import {deliverAttachment} from './review-441/app/routes/attachment-download';
import {action as upload} from './review-441/app/routes/attachment-upload';
import {authSessionContext} from './review-441/app/auth/request-context';
import {authorizationContext} from './review-441/app/authorization/request-context';
import {forumReaderContext} from './review-441/app/forum/request-context';
import {ForumAttachmentRateLimitError} from './review-441/db/forum-attachments';
const A='aaaaaaaa-aaaa-4aaa-aaaa-aaaaaaaaaaaa',T='11111111-1111-4111-a111-111111111111',id='44444444-4444-4444-a444-000000000001',draft='55555555-5555-4555-a555-555555555555';
const bytes=new TextEncoder().encode('Hello שלום Привет 😀\n'.repeat(3000));
const stream=(data:Uint8Array,chunk=999)=>new ReadableStream<Uint8Array>({start(c){for(let i=0;i<data.length;i+=chunk)c.enqueue(data.slice(i,i+chunk));c.close();}});
let put=0,deleted=0,reserved=0,got=0;
const bucket={reserve:async()=>{reserved++;return{etag:'local-etag'};},put:async(_key:any,body:any)=>{put++;const size=(await new Response(body).arrayBuffer()).byteLength;return{size};},get:async()=>{got++;return{size:bytes.length,body:stream(bytes)};},delete:async()=>{deleted++;},listReservations:async()=>({keys:[]})};
async function main(){for(const chunk of [1,7,16384]){const v=createAttachmentStructuralValidator('text',bytes.length)!;for(let i=0;i<bytes.length;i+=chunk)v.push(bytes.subarray(i,i+chunk));assert.equal(v.finish(),true);}
for(const data of [new Uint8Array([0xc3]),new Uint8Array([65,0,66]),new Uint8Array([0xff])]){const v=createAttachmentStructuralValidator('text',data.length)!;v.push(data);assert.equal(v.finish(),false);}const short=createAttachmentStructuralValidator('text',4)!;short.push(new Uint8Array([65]));assert.equal(short.finish(),false);console.log('PASS full text validator UTF8 split chunks, incomplete encoding/control/size rejection');
const accepted=await storePrivateAttachmentStream(bucket,{fileName:'notes.txt',declaredMime:'text/plain',size:bytes.length,body:stream(bytes)});assert.equal(accepted.outcome,'stored');assert.equal(put,1);assert.equal(reserved,1);
const context=new RouterContextProvider();context.set(privateAttachmentBucketContext,bucket);const metadata={id,ownerId:A,objectKey:'private/fenced-v1/'+id,fileName:'notes.txt',byteSize:bytes.length,detectedType:'text',declaredMime:'text/plain',createdAt:new Date()} as any;
assert.equal((await deliverAttachment(context,metadata,'inline')).status,404);assert.equal(got,0);const response=await deliverAttachment(context,metadata,'text');assert.equal(response.status,200);assert.equal(response.headers.get('x-content-type-options'),'nosniff');assert.ok(response.headers.get('content-type')!.startsWith('text/plain'));assert.equal((await response.arrayBuffer()).byteLength,bytes.length);
let cancelled=0;context.set(privateAttachmentBucketContext,{...bucket,get:async()=>({size:bytes.length+1,body:new ReadableStream({cancel(){cancelled++;}})})});assert.equal((await deliverAttachment(context,metadata,'text')).status,503);await Promise.resolve();assert.equal(cancelled,1);console.log('PASS ordinary text upload/preview; unsupported preview skips object read; wrong object size503 cancels stream');
// Actual upload action early refusal/replay must release the incoming body.
for(const kind of ['limited','replay'] as const){let cancels=0;const ctx=new RouterContextProvider();ctx.set(authSessionContext,{user:{id:A},session:{id:'s'}} as any);ctx.set(authorizationContext,{forUser:()=>({has:async()=>true})} as any);ctx.set(forumReaderContext,{readTopicPage:async()=>({id:T})} as any);ctx.set(forumAttachmentStoreContext,{admitUpload:async()=>{if(kind==='limited')throw new ForumAttachmentRateLimitError(20);return metadata;}} as any);const req=new Request(`http://forum.test/en/attachments/upload?context=topic%3A${T}%3Areply&operation=${draft}`,{method:'POST',headers:{origin:'http://forum.test','X-Vico-Editor-Context':encodeURIComponent('topic:'+T+':reply'),'X-Vico-Operation-Id':draft,'X-Vico-Attachment-Id':id,'X-Vico-Attachment-Name':'notes.txt','X-Vico-Attachment-Size':'100','content-type':'text/plain'},body:new ReadableStream({cancel(){cancels++;}}),duplex:'half'} as any);const result=await upload({request:req,context:ctx});assert.equal(result.status,kind==='limited'?429:201);if(kind==='limited')assert.equal(result.headers.get('retry-after'),'20');await Promise.resolve();assert.equal(cancels,1,kind);}
console.log('PASS actual upload action429/Retry-After and committed replay201 cancel request stream before bucket work');}
main().catch(e=>{console.error(e);process.exitCode=1;});

````

### check441-zip.ts

````typescript
import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import {storePrivateAttachmentStream,AttachmentStorageError} from './review-441/app/forum/attachment-r2';
const zip=new Uint8Array(readFileSync('/workspace/work/attachment441.zip'));const objects=new Map<string,Uint8Array>();let reads=0,deletes=0;
const bucket={reserve:async()=>({etag:'e'}),put:async(k:string,s:ReadableStream)=>{const b=new Uint8Array(await new Response(s).arrayBuffer());objects.set(k,b);return{size:b.length};},get:async(k:string,{range}:{range:{offset:number,length:number}})=>{reads++;const b=objects.get(k)!;return{size:b.length,body:new Blob([b.slice(range.offset,range.offset+range.length)]).stream()};},delete:async(k:string)=>{objects.delete(k);deletes++;},listReservations:async()=>({keys:[]})};
async function main(){const result=await storePrivateAttachmentStream(bucket,{fileName:'notes.zip',declaredMime:'application/zip',size:zip.length,body:new Blob([zip]).stream()});assert.equal(result.outcome,'stored');assert.ok(reads>0);await assert.rejects(()=>storePrivateAttachmentStream({...bucket,get:async()=>{throw Error('storage temporarily unavailable');}},{fileName:'notes.zip',declaredMime:'application/zip',size:zip.length,body:new Blob([zip]).stream()}),AttachmentStorageError);assert.equal(deletes,1);console.log('PASS ordinary ZIP through bounded private range reader; unavailable range read revokes object and preserves storage error');}main().catch(e=>{console.error(e);process.exitCode=1;});

````

### check441-limits.ts

````typescript
import assert from 'node:assert/strict';import {ForumService,InvalidForumContentError} from './review-441/db/forum-service';import {FORUM_FORM_MAX_BYTES} from './review-441/app/forum/publication-limits';let calls=0;const svc=new ForumService(new Proxy({},{get:()=>()=>{calls++;}}) as any);assert.throws(()=>svc.editOwnTopicTitle({topicId:'topic',actorId:'actor',expectedRevisionId:'r',title:'x'.repeat(FORUM_FORM_MAX_BYTES+1)}),InvalidForumContentError);assert.throws(()=>svc.createPost({id:'post',topicId:'topic',authorId:'actor',bodyRevision:{id:'r',sourceLocale:'en',originalContent:'א'.repeat(Math.floor(FORUM_FORM_MAX_BYTES/2)+1)}}),InvalidForumContentError);assert.equal(calls,0);console.log('PASS byte ceiling at non-HTTP service title/body entrypoints before repository call');

````

### check441-failures.ts

````typescript
import assert from 'node:assert/strict';import {createHyperdriveForumReader,ForumStorageUnavailableError} from './review-441/db/hyperdrive-forum';
async function main(){for(const stage of ['begin','statement','commit']){const calls:string[]=[];const original=Object.assign(new Error(stage==='statement'?'canceling statement due to statement timeout':'ordinary controlled failure'),{code:stage==='statement'?'57014':'08006'});let closed=0;const fake={connect:async()=>{},end:async()=>{closed++;},query:async(q:any)=>{const text=typeof q==='string'?q:q.text;calls.push(text);if(stage==='begin'&&text==='begin read only'||stage==='commit'&&text==='commit'||stage==='statement'&&text.startsWith('select ')&&!text.includes('set_config'))throw original;return{rows:[]};}};const reader=createHyperdriveForumReader('local',()=>fake as any);await assert.rejects(()=>reader.search('normal'),ForumStorageUnavailableError);assert.equal(closed,1);assert.equal(calls.includes('rollback'),stage!=='begin');}console.log('PASS ranking begin/statement/commit failures close client, rollback admitted transactions and map unavailable');}
main().catch(e=>{console.error(e);process.exitCode=1;});

````

### server441.ts

````typescript
import {Client} from './review-441/node_modules/pg';
import {RouterContextProvider} from 'react-router';
import {authSessionContext} from './review-441/app/auth/request-context';
import {authorizationContext,authorizationOwnerContext} from './review-441/app/authorization/request-context';
import {forumReaderContext,forumWriterContext} from './review-441/app/forum/request-context';
import {userMeasureContext} from './review-441/app/measures/request-context';
import {localeContext,registryLoaderContext,contentTranslationPresentationContext} from './review-441/app/localization/request-context';
import {ContentTranslationPresentationService} from './review-441/app/localization/content-translation-presentation';
import {createHyperdriveForumReader,createHyperdriveForumWriter,ForumStorageUnavailableError} from './review-441/db/hyperdrive-forum';
import {loader as adminLoader} from './review-441/app/routes/admin-topic';
import {loader} from './review-441/app/routes/topic';
import {topicAction} from './review-441/app/forum/actions.server';
const uri='postgres://postgres:review441-local@127.0.0.1:55441/review441';
export const A='aaaaaaaa-aaaa-4aaa-aaaa-aaaaaaaaaaaa',B='bbbbbbbb-bbbb-4bbb-bbbb-bbbbbbbbbbbb',T='11111111-1111-4111-a111-111111111111';
export let state={actor:A,editFailure:false};export const operations:any[]=[];
export function context(){const c=new RouterContextProvider();c.set(authSessionContext,{user:{id:state.actor,name:'Alice',locale:'en'},session:{id:'local-session'}} as any);c.set(authorizationOwnerContext,A);c.set(authorizationContext,{forUser:()=>({has:async(p:string)=>!['forum.translation.generate','forum.solution.manageOwn'].includes(p)})} as any);c.set(userMeasureContext,{activeRestrictions:async()=>[]} as any);c.set(localeContext,{translationLocale:'en',direction:'ltr'} as any);c.set(registryLoaderContext,async()=>({health:{status:'healthy'},registry:{find:()=>({locale:{direction:'ltr'}}),activeLocales:()=>[{tag:'en',nativeName:'English',direction:'ltr'}]}}) as any);c.set(contentTranslationPresentationContext,new ContentTranslationPresentationService({readBatch:async()=>({translations:[]})}));c.set(forumReaderContext,createHyperdriveForumReader(uri,()=>new Client({connectionString:uri})));const writer=createHyperdriveForumWriter(uri,()=>new Client({connectionString:uri}),{cooldownMs:0,now:()=>new Date()});c.set(forumWriterContext,new Proxy(writer,{get(target,key){if(key==='editPublishedPost'&&state.editFailure)return async()=>{throw new ForumStorageUnavailableError();};return (target as any)[key];}}));return c;}
export async function read(url:string){return loader({request:new Request(url),params:{locale:'en',topicId:T},context:context()});}
export async function act(url:string,form:URLSearchParams){operations.push(Object.fromEntries(form));return topicAction({request:new Request(url,{method:'POST',headers:{origin:new URL(url).origin},body:form}),params:{locale:'en',topicId:T},context:context()});}

export async function readAdmin(url:string){return adminLoader({request:new Request(url),params:{locale:'en',topicId:T},context:context()});}

````

### check441-browser.tsx

````tsx
import React,{useState} from 'react';
import {createRoot} from 'react-dom/client';
import {createMemoryRouter,RouterProvider,useLoaderData,useActionData,redirect} from 'react-router';
import {HeaderAuthProvider} from './review-441/app/auth/auth-controls';
import {AdminTopicView} from './review-441/app/admin/topic';
import {TopicView} from './review-441/app/forum/views';
import {I18nextProvider} from 'react-i18next';
import i18next from 'i18next';
const win=window as any;
const revive=(k:string,v:any)=>typeof v==='string'&&k.endsWith('At')&&/^\d{4}-\d\d-/.test(v)?new Date(v):v;
async function load({request}:any){const res=await fetch((new URL(request.url).pathname.includes('/admin/')?'/api/admin':'/api/read')+new URL(request.url).search);const value=JSON.parse(await res.text(),revive);if(!res.ok)throw new Response(value.error,{status:res.status});return {...value,admin:new URL(request.url).pathname.includes('/admin/'),canUploadAttachments:false};}
async function action({request}:any){const form=await request.formData();const res=await fetch('/api/action'+new URL(request.url).search,{method:'POST',body:new URLSearchParams([...form.entries()] as any)});const body=JSON.parse(await res.text(),revive);if(body.location)return redirect(body.location);return body;}
function View(){const data=useLoaderData() as any;const actionData=useActionData() as any;const [actor,setActor]=useState(data.watchActorId??data.actorId);win.header=setActor;return <HeaderAuthProvider initialUser={{id:actor,name:'Alice'}}>{data.admin?<AdminTopicView {...data}/>:<TopicView {...data} actionData={actionData}/>}</HeaderAuthProvider>;}
const params=new URLSearchParams(location.search);const initial=params.get('initial')||'/en/topics/11111111-1111-4111-a111-111111111111?after=44444444-4444-4444-a444-000000000050';
const router=createMemoryRouter([{path:'/en/topics/:topicId',loader:load,action,Component:View},{path:'/en/admin/topics/:topicId',loader:load,action,Component:View}],{initialEntries:[initial]});win.router=router;win.refresh=()=>router.revalidate();win.go=(path:string)=>router.navigate(path);win.loc=()=>router.state.location;
const strings={postNumber:'Message #{{number}}',selectBestAnswer:'Select best answer',postEditHeading:'Edit post',postEditSave:'Save',postEditCancel:'Cancel',postEdit:'Edit',replySubmit:'Send reply',reply:'Reply',attentionCasePrevious:'Previous',attentionCaseNext:'Next'};
i18next.init({lng:'en',defaultNS:'common',resources:{en:{common:strings}}}).then(()=>createRoot(document.getElementById('root')!).render(<I18nextProvider i18n={i18next}><RouterProvider router={router}/></I18nextProvider>));

````

### run441-browser.cjs

````javascript
const assert=require('node:assert/strict'),fs=require('node:fs'),http=require('node:http');
require.extensions['.css']=(m)=>m.exports={};require.extensions['.webp']=(m)=>m.exports='local-logo';require('tsx/cjs');const api=require('/workspace/work/server441.ts');
const {build}=require('/workspace/vico-forum/node_modules/.pnpm/esbuild@0.28.1/node_modules/esbuild');const {chromium}=require('/opt/codex/runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
async function main(){const {Client}=require('pg');const seed=new Client({connectionString:'postgres://postgres:review441-local@127.0.0.1:55441/review441'});await seed.connect();await seed.query('update forum_topics set best_answer_post_id=$1 where id=$2',['44444444-4444-4444-a444-000000000120',api.T]);await seed.query('delete from forum_edit_admission where actor_id=$1',[api.A]);await seed.end();await build({entryPoints:['/workspace/work/check441-browser.tsx'],outfile:'/workspace/work/browser441.js',bundle:true,platform:'browser',format:'iife',jsx:'automatic',loader:{'.webp':'dataurl'},logLevel:'silent'});const server=http.createServer(async(q,r)=>{try{const url=new URL(q.url,'http://127.0.0.1:'+server.address().port);if(url.pathname==='/api/read'||url.pathname==='/api/action'){let result;if(q.method==='POST'){const chunks=[];for await(const chunk of q)chunks.push(chunk);result=await api.act(url.href,new URLSearchParams(Buffer.concat(chunks).toString()));}else result=await api.read(url.href);r.setHeader('content-type','application/json');if(result instanceof Response){r.statusCode=result.status;if(result.headers.get('location')){r.statusCode=200;r.end(JSON.stringify({location:result.headers.get('location')}));}else r.end(await result.text());}else{r.statusCode=result.init?.status||200;r.end(JSON.stringify(result.data));}}else if(url.pathname==='/app.js'){r.setHeader('content-type','application/javascript');r.end(fs.readFileSync('/workspace/work/browser441.js'));}else if(url.pathname==='/style.css'){r.setHeader('content-type','text/css');r.end(fs.readFileSync('/workspace/work/review-441/app/styles.css'));}else{r.setHeader('content-type','text/html');r.end('<!doctype html><html><head><link rel="stylesheet" href="/style.css"></head><body><div id="root"></div><script src="/app.js"></script></body></html>');}}catch(e){r.statusCode=e instanceof Response?e.status:500;r.setHeader('content-type','application/json');r.end(JSON.stringify({error:String(e)}));console.error('API',e);}}).listen(0,'127.0.0.1');await new Promise(r=>server.once('listening',r));const browser=await chromium.launch({headless:true,args:['--no-sandbox']});try{const page=await browser.newPage({viewport:{width:1500,height:1000}});page.setDefaultTimeout(8000);const errors=[];page.on('pageerror',e=>errors.push(e.message));await page.goto('http://127.0.0.1:'+server.address().port);await page.locator('.topic-message-list').waitFor();const editBody='Browser edit '+Date.now();const p=n=>'44444444-4444-4444-a444-'+String(n).padStart(12,'0');const base='/en/topics/'+api.T;
const candidate=id=>page.locator('.topic-admin-form').filter({has:page.locator('input[name=intent][value=selectBestAnswer]')}).filter({has:page.locator('input[name=postId][value="'+id+'"]')});
await page.locator('.topic-admin-tools > summary').click();assert.ok((await candidate(p(51)).innerText()).includes('#51'));assert.equal(await candidate(p(60)).count(),0);assert.ok((await page.locator('[id="post-'+p(120)+'"] .topic-message-author-number').innerText()).includes('#120'));
await candidate(p(51)).locator('button').click();await page.waitForFunction(id=>window.router.state.loaderData['0'].topic.bestAnswerPostId===id,p(51));assert.equal(api.operations.filter(x=>x.intent==='selectBestAnswer').at(-1).postId,p(51));console.log('PASS browser→actual action→PostgreSQL best candidate#51 maps to exact ID; external best#120 and hidden#60 numbering');
await page.evaluate(path=>window.go(path),base);await page.waitForFunction(()=>window.router.state.navigation.state==='idle');if(await page.locator('.topic-admin-tools').evaluate(e=>e.open))await page.locator('.topic-admin-tools > summary').click();const post=page.locator('[id="post-'+p(3)+'"]');await post.getByRole('button',{name:'Edit',exact:true}).last().click();const edit=page.locator('.topic-post-edit-form');await edit.waitFor();if(await edit.locator('[data-authoring=simple]').count())await edit.getByRole('button',{name:'editorAdvanced',exact:true}).click();const field=edit.locator('textarea');await field.fill(editBody);await page.evaluate(path=>window.go(path),base+'?after='+p(50));await edit.getByRole('status').waitFor();assert.equal(await field.inputValue(),editBody);assert.equal(await page.evaluate(()=>window.loc().search),'');
api.state.editFailure=true;await edit.getByRole('button',{name:'Save',exact:true}).click();await page.waitForFunction(()=>window.router.state.navigation.state==='idle');await page.waitForTimeout(100);assert.equal(await field.inputValue(),editBody);assert.equal(await edit.count(),1);api.state.editFailure=false;await edit.getByRole('button',{name:'Save',exact:true}).click();await page.waitForFunction(()=>!document.querySelector('.topic-post-edit-form')).catch(async e=>{console.log('SAVE DIAG',await page.evaluate(()=>({data:window.router.state.actionData,errors:window.router.state.errors})));throw e;});await page.waitForFunction(()=>window.router.state.navigation.state==='idle');assert.ok((await page.locator('[id="post-'+p(3)+'"]').innerText()).includes(editBody));console.log('PASS dirty edit blocks pagination, failed save preserves draft, retry receipt saves and closes exact editor');
await page.evaluate(path=>window.go(path),base+'?after='+p(50));await page.waitForFunction(()=>window.router.state.navigation.state==='idle');await page.locator('[id="post-'+p(53)+'"]').getByRole('button',{name:'replyToMessage',exact:true}).last().click();const reply=page.locator('form').filter({has:page.locator('input[name=intent][value=reply]')});if(await reply.locator('[data-authoring=simple]').count())await reply.getByRole('button',{name:'editorAdvanced',exact:true}).click();await reply.locator('textarea').fill('Cross-page reply draft');await page.evaluate(path=>window.go(path),base+'?after='+p(100));await page.waitForFunction(()=>window.router.state.navigation.state==='idle');assert.equal(await reply.locator('textarea').inputValue(),'Cross-page reply draft');assert.equal(await reply.locator('input[name=parentPostId]').inputValue(),p(53));await reply.getByRole('button',{name:'Send reply',exact:true}).click();await page.waitForFunction(()=>window.router.state.navigation.state==='idle');await page.waitForFunction(()=>document.querySelector('#reply-body')?.value==='');assert.equal(api.operations.filter(x=>x.intent==='reply').at(-1).parentPostId,p(53));console.log('PASS reply draft/parent survives page switch; ordinary published receipt clears draft');
await page.evaluate(path=>window.go(path),base+'#post-'+p(100));await page.waitForFunction(id=>window.loc().search.includes(encodeURIComponent(id)),p(100));await page.waitForFunction(()=>window.router.state.navigation.state==='idle');await page.locator('[id="post-'+p(100)+'"]').waitFor();console.log('PASS legacy fragment is rewritten to server-visible target window');
await page.waitForFunction(()=>!!document.querySelector('.topic-admin-tools'));await page.evaluate(id=>window.header(id),api.B);await page.waitForFunction(()=>!document.querySelector('.topic-admin-tools'));await page.evaluate(id=>window.header(id),api.A);await page.waitForTimeout(80);assert.equal(await page.locator('.topic-admin-tools').count(),0);await page.evaluate(()=>window.refresh());await page.waitForSelector('.topic-admin-tools');console.log('PASS topic private controls A→B→A stay hidden until new loader snapshot');
assert.deepEqual(errors,[]);
}finally{await browser.close();server.close();}}
main().catch(e=>{console.error(e);process.exitCode=1;});

````

### run441-browser-extra.cjs

````javascript
const assert=require('node:assert/strict'),fs=require('node:fs'),http=require('node:http');
require.extensions['.css']=(m)=>m.exports={};require.extensions['.webp']=(m)=>m.exports='local-logo';require('tsx/cjs');const api=require('/workspace/work/server441.ts');
const {build}=require('/workspace/vico-forum/node_modules/.pnpm/esbuild@0.28.1/node_modules/esbuild');const {chromium}=require('/opt/codex/runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
async function main(){const {Client}=require('pg');const seed=new Client({connectionString:'postgres://postgres:review441-local@127.0.0.1:55441/review441'});await seed.connect();await seed.query('update forum_topics set best_answer_post_id=$1 where id=$2',['44444444-4444-4444-a444-000000000120',api.T]);await seed.query('delete from forum_edit_admission where actor_id=$1',[api.A]);await seed.end();await build({entryPoints:['/workspace/work/check441-browser.tsx'],outfile:'/workspace/work/browser441.js',bundle:true,platform:'browser',format:'iife',jsx:'automatic',loader:{'.webp':'dataurl'},logLevel:'silent'});const server=http.createServer(async(q,r)=>{try{const url=new URL(q.url,'http://127.0.0.1:'+server.address().port);if(url.pathname==='/api/read'||url.pathname==='/api/action'||url.pathname==='/api/admin'){let result;if(q.method==='POST'){const chunks=[];for await(const chunk of q)chunks.push(chunk);result=await api.act(url.href,new URLSearchParams(Buffer.concat(chunks).toString()));}else result=await(url.pathname==='/api/admin'?api.readAdmin(url.href):api.read(url.href));r.setHeader('content-type','application/json');if(result instanceof Response){r.statusCode=result.status;if(result.headers.get('location')){r.statusCode=200;r.end(JSON.stringify({location:result.headers.get('location')}));}else r.end(await result.text());}else{r.statusCode=result.init?.status||200;r.end(JSON.stringify(result.data));}}else if(url.pathname==='/app.js'){r.setHeader('content-type','application/javascript');r.end(fs.readFileSync('/workspace/work/browser441.js'));}else if(url.pathname==='/style.css'){r.setHeader('content-type','text/css');r.end(fs.readFileSync('/workspace/work/review-441/app/styles.css'));}else{r.setHeader('content-type','text/html');r.end('<!doctype html><html><head><link rel="stylesheet" href="/style.css"></head><body><div id="root"></div><script src="/app.js"></script></body></html>');}}catch(e){r.statusCode=e instanceof Response?e.status:500;r.setHeader('content-type','application/json');r.end(JSON.stringify({error:String(e)}));console.error('API',e);}}).listen(0,'127.0.0.1');await new Promise(r=>server.once('listening',r));const browser=await chromium.launch({headless:true,args:['--no-sandbox']});try{const page=await browser.newPage({viewport:{width:1500,height:1000}});page.setDefaultTimeout(8000);const errors=[];page.on('pageerror',e=>errors.push(e.message));await page.goto('http://127.0.0.1:'+server.address().port);await page.locator('.topic-message-list').waitFor();const p=n=>'44444444-4444-4444-a444-'+String(n).padStart(12,'0');const base='/en/topics/'+api.T;
await page.evaluate(path=>window.go(path),'/en/admin/topics/'+api.T+'?after='+p(50));await page.waitForFunction(()=>window.router.state.navigation.state==='idle');await page.locator('.topic-admin-tools > summary').click();const forms=page.locator('.topic-admin-form').filter({has:page.locator('input[name=intent][value=selectBestAnswer]')});const candidate=forms.filter({has:page.locator('input[name=postId][value="'+p(51)+'"]')});assert.ok((await candidate.innerText()).includes('#51'));assert.equal(await forms.filter({has:page.locator('input[name=postId][value="'+p(60)+'"]')}).count(),0);assert.ok((await page.locator('[id="post-'+p(120)+'"] .topic-message-anchor').innerText()).includes('#120'));console.log('PASS actual Admin loader/view second-page candidate#51, external best#120, hidden candidate omission');
const changes=new (require('pg').Client)({connectionString:'postgres://postgres:review441-local@127.0.0.1:55441/review441'});await changes.connect();try{await changes.query('insert into forum_topic_pins(topic_id,pinned_by_user_id)values($1,$2) on conflict do nothing',[api.T,api.A]);await changes.query('update forum_topics set best_answer_post_id=$1 where id=$2',[p(60),api.T]);await changes.query('update forum_posts set is_hidden=true,visibility_version=visibility_version+1,visibility_changed_at=now() where id=$1',[p(1)]);await page.evaluate(path=>window.go(path),base);await page.locator('[id="post-'+p(60)+'"][data-moderation-hidden-post]').waitFor();await page.locator('[id="post-'+p(1)+'"][data-moderation-hidden-post]').waitFor();assert.equal(await page.locator('[id="post-'+p(60)+'"] .topic-message-author-number').innerText(),'Message #60');assert.ok(!(await page.locator('[id="post-'+p(60)+'"]').innerText()).includes('Normal post 60'));assert.ok(!(await page.locator('[id="post-'+p(1)+'"]').innerText()).includes('Normal post 1'));console.log('PASS pinned topic with hidden root and off-page hidden best keeps#1/#60 and sanitizes content');}finally{await changes.query('update forum_posts set is_hidden=false,visibility_version=visibility_version+1,visibility_changed_at=now() where id=$1',[p(1)]);await changes.query('update forum_topics set best_answer_post_id=$1 where id=$2',[p(120),api.T]);await changes.end();}
assert.deepEqual(errors,[]);
}finally{await browser.close();server.close();}}
main().catch(e=>{console.error(e);process.exitCode=1;});

````

### run441-browser-read.cjs

````javascript
const assert=require('node:assert/strict'),fs=require('node:fs'),http=require('node:http');
require.extensions['.css']=(m)=>m.exports={};require.extensions['.webp']=(m)=>m.exports='local-logo';require('tsx/cjs');const api=require('/workspace/work/server441.ts');
const {build}=require('/workspace/vico-forum/node_modules/.pnpm/esbuild@0.28.1/node_modules/esbuild');const {chromium}=require('/opt/codex/runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
async function main(){const {Client}=require('pg');const seed=new Client({connectionString:'postgres://postgres:review441-local@127.0.0.1:55441/review441'});await seed.connect();await seed.query('update forum_topics set best_answer_post_id=$1 where id=$2',['44444444-4444-4444-a444-000000000120',api.T]);await seed.query('delete from forum_edit_admission where actor_id=$1',[api.A]);await seed.query('delete from forum_topic_read_states where user_id=$1',[api.A]);await seed.end();await build({entryPoints:['/workspace/work/check441-browser.tsx'],outfile:'/workspace/work/browser441.js',bundle:true,platform:'browser',format:'iife',jsx:'automatic',loader:{'.webp':'dataurl'},logLevel:'silent'});const server=http.createServer(async(q,r)=>{try{const url=new URL(q.url,'http://127.0.0.1:'+server.address().port);if(url.pathname==='/api/read'||url.pathname==='/api/action'||url.pathname==='/api/admin'){let result;if(q.method==='POST'){const chunks=[];for await(const chunk of q)chunks.push(chunk);result=await api.act(url.href,new URLSearchParams(Buffer.concat(chunks).toString()));}else result=await(url.pathname==='/api/admin'?api.readAdmin(url.href):api.read(url.href));r.setHeader('content-type','application/json');if(result instanceof Response){r.statusCode=result.status;if(result.headers.get('location')){r.statusCode=200;r.end(JSON.stringify({location:result.headers.get('location')}));}else r.end(await result.text());}else{r.statusCode=result.init?.status||200;r.end(JSON.stringify(result.data));}}else if(url.pathname==='/app.js'){r.setHeader('content-type','application/javascript');r.end(fs.readFileSync('/workspace/work/browser441.js'));}else if(url.pathname==='/style.css'){r.setHeader('content-type','text/css');r.end(fs.readFileSync('/workspace/work/review-441/app/styles.css'));}else{r.setHeader('content-type','text/html');r.end('<!doctype html><html><head><link rel="stylesheet" href="/style.css"></head><body><div id="root"></div><script src="/app.js"></script></body></html>');}}catch(e){r.statusCode=e instanceof Response?e.status:500;r.setHeader('content-type','application/json');r.end(JSON.stringify({error:String(e)}));console.error('API',e);}}).listen(0,'127.0.0.1');await new Promise(r=>server.once('listening',r));const browser=await chromium.launch({headless:true,args:['--no-sandbox']});try{const page=await browser.newPage({viewport:{width:1500,height:1000}});page.setDefaultTimeout(8000);const errors=[];page.on('pageerror',e=>errors.push(e.message));await page.goto('http://127.0.0.1:'+server.address().port);await page.locator('.topic-message-list').waitFor();const p=n=>'44444444-4444-4444-a444-'+String(n).padStart(12,'0');const base='/en/topics/'+api.T;
await page.waitForTimeout(100);assert.equal(api.operations.filter(x=>x.intent==='markTopicRead').length,0);await page.evaluate(path=>window.go(path),base);await page.waitForFunction(()=>window.router.state.loaderData['0'].topicReadState.lastReadPostId==='44444444-4444-4444-a444-000000000050');let marks=api.operations.filter(x=>x.intent==='markTopicRead');assert.equal(marks.at(-1).postId,p(50));assert.equal(marks.at(-1).editorActorId,api.A);
await page.evaluate(path=>window.go(path),base+'?after='+p(100));await page.waitForTimeout(150);assert.equal(api.operations.filter(x=>x.intent==='markTopicRead').length,marks.length);
await page.evaluate(path=>window.go(path),base+'?after='+p(50));await page.waitForFunction(()=>window.router.state.loaderData['0'].topicReadState.lastReadPostId==='44444444-4444-4444-a444-000000000100');assert.equal(api.operations.filter(x=>x.intent==='markTopicRead').at(-1).postId,p(100));console.log('PASS live browser read marker advances50→100 only through delivered contiguous unread page; external best and skipped page never advance marker; actor bound');
assert.deepEqual(errors,[]);
}finally{await browser.close();server.close();}}
main().catch(e=>{console.error(e);process.exitCode=1;});

````
