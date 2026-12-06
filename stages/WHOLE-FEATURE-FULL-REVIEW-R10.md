# R10 — Public forum, personal surfaces, Help, editor and localization

Implementation PR: **#373**  
Exact implementation head: **`9206ffe586479c1149f4409e4222490507a78136`**  
Current main baseline: **`a990bff7d1f41933733c8d6cbcee2d66f7286b6d`**

## Verdict

**R10 COMPLETE / HOLD — one consolidated current-task finding: R10-F01.**

This block was checked fresh from current `main`, exact #373 source, current product contracts and the current service PLAN. Previous B/R records were not used as evidence.

No implementation correction was made. Coordinator CI/Chromium was **not executed**; existing tests/harnesses were inspected only as source.

## R10-F01 — shipped preview has an incomplete Forum negative-state fault profile

### Classification

**Current-task defect in #373.**

This is not a request to reproduce PostgreSQL outages, real authorization infrastructure, production cooldown storage or deployed failures.

PLAN §10.1 explicitly includes storage-unavailable and other fault profiles; §11 requires real UI → real route/helper → typed adapter → typed error/result → real UI; P3 requires each current route/visible action to have a reviewable result/error and infrastructure-selected success/pending/error outcomes.

A bounded typed local fault at the forum/authorization capability seam is therefore sufficient.

### Problem

The shipped scenario set exposed by the actual controller has no Forum storage-unavailable, Forum write-rate-limited or AuthorizationUnavailable profile.

Fresh source census found no preview adapter path producing:
- `ForumStorageUnavailableError`;
- `ForumWriteRateLimitError`;
- `AuthorizationUnavailableError`.

The controller renders only `P3_SCENARIOS`, so these current product outcomes are not browser-selectable through another hidden path.

At the same time current product handlers and UI already contain distinct user-visible outcomes for those failures.

### Affected current product classes

#### 1. Forum storage-unavailable / 503

Current production routes/actions expose controlled Forum-storage outage behavior across the R10 surface, including:

- generic public forum readers through `forumReadLoader`;
- profile read/save and Block;
- Unread;
- Bookmarks;
- Mute/Block lists;
- Notifications;
- mentions resource;
- presence heartbeat;
- Help similar-question lookup;
- topic mandatory private blocked-author state;
- topic Watch/Bookmark/Mute unavailable states;
- forum mutations through `runForumMutation`;
- source-locale correction;
- Help signal lookups/review;
- generation actions whose topic source read fails.

Some readers intentionally degrade optional private presentation instead of failing the whole route. The required correction must preserve those real product distinctions; it must not convert every outage into the same route-level 503.

#### 2. Forum write cooldown / 429

Current production `ForumWriteRateLimitError` maps to the existing `rateLimited` mutation result with a sanitized `Retry-After`.

The production five-second forum write cooldown is currently used by at least:
- create topic;
- create reply;
- Help signal submission.

The real product UI already has `forumWriteError_rateLimited` presentation.

Exact #373 P2/P3 has no operation-level fault or local cooldown outcome for this class, so the visible create-topic/reply error state cannot be reviewed in shipped preview.

#### 3. Authorization unavailable / 503

Current R10 readers and mutation helpers distinguish authorization denial from authorization storage/service unavailability. Examples include:
- permission-scoped source-locale and solution operations;
- Help needs-review filter/read admission;
- optional Section/Topic presentation capability reads;
- generic forum reads that classify `AuthorizationUnavailableError`.

Normal 401/403 permission denial is already reviewable through real actors/grants/restrictions. The missing case is the distinct infrastructure-unavailable outcome.

### Existing states explicitly excluded from R10-F01

The following current negative paths are already represented and are **not** part of this finding:

- ordinary Guest/401;
- permission denied/403 via actual actor/grant state;
- inactive actor;
- active/expired administrative restrictions;
- malformed input;
- not-found;
- stale/conflict 409;
- publication conflict profile;
- topic closed;
- localization registry/content/generation unavailable profiles;
- translation generation budget denial;
- attachment storage/bucket/delay faults;
- complaint conflict/unavailable faults.

### Required correction evidence later

A corrected head must demonstrate, through the unchanged real product UI/routes/helpers:

1. at least one operation/capability-keyed Forum storage-unavailable fault that reaches the current forum reader/mutation unavailable presentation;
2. a representative Forum write-rate-limited outcome reaching the current real mutation/UI 429 path with retry semantics;
3. a representative AuthorizationUnavailable outcome reaching current controlled 503/degradation behavior;
4. faults selected at typed capability/operation seams, not by route text/button identity;
5. no controller-injected actionData, fake product screen or blanket generic failure;
6. existing 401/403/conflict/localization/attachment/complaint profiles remain distinct;
7. no production DB/provider or Stage-6 infrastructure implementation is introduced.

## 1. Public discovery/read surfaces

Fresh route and reader census covered:

- Home;
- Category;
- Section;
- Topic;
- Profile;
- Search;
- Popular;
- Unanswered;
- Unread;
- Tags;
- Tag.

The current P2 reader derives these views from one connected forum state rather than per-screen DTO fixtures.

Fresh checks confirmed:
- ordinary hierarchy and canonical internal links;
- hidden-topic/post filtering;
- stable public identity projection, including inactive/deleted identity;
- Search title/tag/body ranking and no-result presentation;
- Popular period groups;
- Unanswered semantics;
- Tags/Tag visibility semantics;
- permanent post anchors;
- missing topic 404;
- real empty Section state.

### Checked non-finding: public Tag with zero visible topics

P2 returns no Tag page when a tag has no visible related topic.

Production `readTag` likewise requires an inner join to at least one non-hidden tagged topic, and `readTags` omits zero-visible-topic tags. Therefore this is parity, not a preview defect.

## 2. Pagination

Fresh source review of the connected P3 paging baseline confirmed it creates real related users/topics/posts/revisions/notifications and does not fabricate per-page route DTOs.

The real controls exercise:
- Bookmarks: 52 records → 50 + 2;
- muted topics: 51 → 50 + 1;
- blocked users: 52 → 50 + 2;
- Notifications: 52 → 50 + 2;
- return to the first page;
- second-page removal;
- malformed cursor rejection.

No pagination defect was confirmed in R10.

## 3. Create topic / reply / edit

Fresh source review confirmed the original Section/Topic forms and current `MarkdownEditor` feed the unchanged production route actions.

Connected transient state supports the subsequent loader/result rather than returning a redirect to an absent object.

Checked flows include:
- create topic;
- reply;
- reply to parent;
- own post edit;
- own topic-title edit;
- revision/history update;
- search/read reflection of edits;
- topic closed/permission/restriction gating;
- source-locale correction.

No second preview backend or direct controller success handler was found.

The missing Forum 429/503 profile is R10-F01.

## 4. Reply / Quote / permanent links

Fresh source review confirmed:
- Reply uses the real topic reply target;
- Quote inserts only the selected message text;
- permanent message identity/number/anchor remains stable;
- parent/direct-reply navigation remains canonical;
- copy-link uses the real permanent target.

Known Pages address-boundary defect remains R4-F01 and is not duplicated under R10.

## 5. Solved / best answer / Help state

Fresh full P2 writer review confirmed:
- Mark solved respects scope/ownership and duplicate state;
- Select best answer rejects invalid source post;
- replacing a Help best answer marks the prior answer outdated and resets moderation on the new answer;
- selected-answer confirmation and solved state remain separate;
- solution moderation states/reasons are stored on the concrete answer;
- duplicate confirmation/removal/appeal use one connected state;
- duplicate eligibility prevents incompatible solved/best-answer state;
- source-locale correction writes a new current revision rather than mutating old revision content.

P3 source uses the real Help form, similar-question action, create flow, reply, best-answer control and explicit solve confirmation.

No Help state-machine parity defect was confirmed.

## 6. Help modes, filters and signals

Fresh source review covered all seven current Help modes and all four current filters, including reset and authenticated/privileged admission.

Current user signal submission/withdrawal has canonical actions but no current visible product submit control. P3 seeds those canonical actions directly to exercise the real Attention queue and explicitly does not invent a preview-only form.

That is **not a preview defect**.

The real Attention controls then exercise:
- needs-details;
- duplicate;
- needs-review;
- solution-outdated;
- stale/conflict handling;
- duplicate participant appeal;
- reviewer accept/reject;
- duplicate remove;
- solution moderation transitions.

The missing storage/authz/rate-limit fault profile is R10-F01.

## 7. Watch / Bookmarks / Mute / Block / Reveal

Fresh source review confirmed the visible personal controls use actual fetcher/form actions and revalidation.

Checked connected state:
- Watch/Unwatch;
- Bookmark Add/Remove and private list;
- Mute/Unmute and private list;
- Block/Unblock and private user list;
- blocked-author messages collapse;
- Reveal is client-only per rendered message and does not unblock;
- actor ownership is preserved;
- Guest has no private controls.

No optimistic controller fake-success path was found.

Storage-unavailable reviewability is part of R10-F01.

## 8. Read state, notifications and presence

Fresh source review confirmed:
- topic read-state is connected to the same visible thread state;
- Unread points to the first current visible unread post;
- notification publication/open uses connected topic/post IDs;
- opening a reply notification marks the notification read and redirects to the permanent post anchor;
- Privacy OFF removes presence and prevents later heartbeat insertion;
- Privacy ON alone does not manufacture activity;
- a subsequent real heartbeat restores eligible presence;
- inactive/hidden users are excluded from public presence.

### Checked non-finding: hidden unread post

The P2 read marker stores the last-read post, but `state.readState()` recalculates `firstUnreadPostId` from the current thread and selects the next non-hidden post. Production likewise derives unread state from current visible posts.

No broken hidden-post unread anchor was confirmed.

### Checked non-finding: natural five-minute presence expiry

Production has a five-minute online-presence window. The preview baseline is intentionally reference-time based, and PLAN explicitly fixes fixture dates/reference time so representative states do not naturally expire while a review is running.

The current preview verifies the user-visible interactions needed for this task: privacy state, heartbeat, inclusion/exclusion and bounded public projection. Simulating a long-running production clock/window expiry is storage/timing parity beyond the required representative UI flow.

Therefore this was **not** promoted to a current-task defect.

## 9. Editor surface

Fresh source census covered the real `app/forum/markdown-editor.tsx`, shared editor document model and visual Markdown surface.

Visible current controls have real handlers over the same source/history:
- Undo/Redo;
- Bold/Italic/Strikethrough;
- Link;
- bulleted/numbered lists;
- Quote;
- Emoji;
- H2/H3;
- horizontal rule;
- Spoiler;
- Table;
- Clear formatting;
- Auto/LTR/RTL paragraph direction;
- Spellcheck preference;
- Paste as plain text;
- Inline code;
- fenced code block;
- Paste as code;
- Find/Replace;
- Simple/Advanced;
- Preview;
- Write/Preview/Split;
- Fullscreen;
- compact touch code indent/outdent;
- visual table cell editing and add-row/add-column;
- mention suggestions;
- attachment integration.

Simple and Advanced share one Markdown source and editor history. Protected technical fragments switch to Markdown rather than being silently reserialized.

Existing editor tests were inspected as source and cover representative actual clicks/keyboard behavior. They were **not run** in R10.

No editor-specific preview defect was confirmed.

## 10. Localization and content translation

Fresh current localization source review confirmed:
- runtime registry remains generic rather than EN/RU/HE hard-coded universe;
- EN/RU/HE are acceptance samples;
- locale switch uses the real route;
- document `lang`/`dir` follows the current locale;
- `iw` canonicalizes to `he`;
- unknown locale safely falls back;
- content translation remains revision-bound;
- title/post presentation uses production `ContentTranslationPresentation`;
- translated content exposes real provenance;
- original content is disclosed through the current real UI;
- source direction/language is preserved;
- content-storage failure returns current original fallback;
- registry-unavailable has a current preview profile;
- automatic short generation and explicit long generation use real current actions;
- queued/pending, generation unavailable, budget denied, admission unavailable and status unavailable are represented without fabricating provider completion.

No translation-specific R10 defect was confirmed.

## 11. Restriction / permission / inactive census

Fresh source review confirmed:
- Guest hides protected authoring/personal controls and direct protected routes deny;
- inactive actor has no authenticated application session;
- current administrative measures affect actual Section/Topic/Profile controls;
- permission state is resolved from current preview authorization rather than display role;
- actual authorization changes can alter later surface admission;
- source-locale/solution/Help operations preserve their independent permission checks.

The distinct AuthorizationUnavailable infrastructure outcome remains missing and is included in R10-F01.

## 12. Empty / not-found / validation census

Fresh R10 source review confirmed representative:
- empty Section;
- empty Search result;
- missing Topic;
- protected Guest denial;
- invalid Help filter admission;
- malformed personal-list cursors;
- invalid/stale forum actions;
- stale Help queue actions;
- conflict paths.

No second current-task gap was confirmed.

## 13. Current-Stage / future-scope filter

The following are **not R10 defects**:
- durable production database semantics;
- live production rate-limit storage;
- waiting five real minutes to prove natural presence expiry;
- external localization provider/Queue completion;
- final UI/UX visual polish/owner acceptance;
- Stage-6 deployment/provider/production fault injection.

R10-F01 requires only local typed representative error outcomes at the existing capability/operation seams.

## 14. Same-class closure

| R10 class | Fresh result |
|---|---|
| public hierarchy/read | connected |
| search/popular/unanswered/tags | connected |
| unread/permanent anchors | connected |
| empty/not-found | connected |
| pagination | connected, real connected records |
| create topic/reply | connected; missing 429/503 profile → R10-F01 |
| own post/title edit | connected |
| reply/quote/copy | connected |
| solved/best answer | connected |
| Help modes/filters | connected |
| Help signals/duplicate/appeal | connected |
| Watch/Bookmarks/Mute/Block/Reveal | connected; missing storage-unavailable profile → R10-F01 |
| notifications | connected; missing storage-unavailable profile → R10-F01 |
| profile/presence | connected; missing storage-unavailable profile → R10-F01 |
| editor modes/tools | connected |
| mentions/clipboard | connected |
| localization presentation | connected |
| content generation states | connected |
| ordinary 401/403/restricted/inactive | connected |
| forum storage-unavailable 503 | missing representative shipped scenario → R10-F01 |
| forum write cooldown 429 | missing representative shipped scenario → R10-F01 |
| authorization unavailable 503 | missing representative shipped scenario → R10-F01 |
| new current-task findings | **1 consolidated finding: R10-F01** |
| unrelated current-Stage findings | 0 |
| future-only items requiring correction | 0 |

## 15. Closure

R10 source scope is complete on exact #373 head **`9206ffe586479c1149f4409e4222490507a78136`**.

Block verdict: **HOLD on R10-F01**.

Current fresh-review finding set:
- R4-F01;
- R5-F01;
- R5-F02;
- R6-F01;
- R9-F01;
- **R10-F01**.

No correction handoff is authorized before R18.

**STOP before R11.**
