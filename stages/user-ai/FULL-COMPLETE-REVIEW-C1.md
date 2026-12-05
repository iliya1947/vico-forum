# User AI — strict full review point 8: C1 admission / API / disclosure / navigation

Frozen implementation: `#403 5f4e93397137d3b892f757422d57e3c49a52df59`.
Current-main reference at point start: `a990bff7d1f41933733c8d6cbcee2d66f7286b6d`.

This artifact is a fresh point-8 source review. No old coordinator/independent verdict is used as evidence.

## 15/15 point-8 checks

| Check | Result | Fresh source evidence |
|---|---|---|
| 8.1 Guest does not get User AI | **PROVEN (source)** | `/consultant` requires canonical session before body/provider; provider factory requires signed-in POST and approved config. Guest UI may expose auth path only; no provider/admission state is created. |
| 8.2 Methods / origin / content type | **PROVEN (source)** | Loader and non-POST return 405; POST requires exact same-origin; request reader requires `application/json` and bounded streamed body. |
| 8.3 Full DTO validation | **PROVEN (source)** | Closed top-level/page/continuation keys; UUIDv4 turn/consultation IDs; bounded UTF-8 strings; C0/DEL rejection; discriminated page union; IDs/tags/count/body limits; unknown/duplicate/invalid shapes fail closed. |
| 8.4 Browser cannot assert actor | **PROVEN (source)** | Expected-actor/session headers are mismatch guards only. Actor used by route is `session.user.id`; client values cannot select another identity. |
| 8.5 Session from canonical auth | **PROVEN (source)** | Worker initializes Better Auth session once; Consultant reads request context only. Persisted session id/token/expiry is rechecked later. |
| 8.6 Account status current | **PROVEN (source)** | Better Auth runtime suppresses non-active AccountState; after body `assertActive()` checks again; final output snapshot rechecks active account. |
| 8.7 Owner / permissions current | **PROVEN (source)** | Initial disclosure derives from effective authorization; Owner comes only from server `VICO_OWNER_USER_ID`. Fresh authorization is re-read after provider path and final snapshot authorization is independently projected and compared. |
| 8.8 AP-10 / restrictions current | **PROVEN (source)** | Current administrative restrictions wrap authorization. `complaints.submit` and `topics.create` are checked for contextual navigation; final snapshot carries current active restrictions and contextual evidence is recomputed against them. |
| 8.9 Disclosure authority current | **PROVEN (source)** | `projectDisclosure` requires complete permission snapshot; layer/permissions/exactOwner are server-derived. Incomplete/unavailable auth yields public-only incomplete disclosure. Final snapshot uses `outputDisclosure(snapshot.authorization, exactOwner)` and `sameDisclosure`. |
| 8.10 Navigation destinations canonical | **PROVEN (source)** | 37/37 catalog entries censused below. Paths use canonical helpers/AdministrativeRouting except two bounded suffixes whose exact routes are registered; protected route families have native guards. |
| 8.11 Resource IDs rechecked | **PROVEN (source)** | Topic/post/section/category/tag/current selected topic IDs are re-read through canonical ForumReader; selected post must be visible; editor tags/section identities are re-read before final output. |
| 8.12 Hidden/deleted/private destination does not leak | **PROVEN (source)** | Canonical readers return no hidden topic; hidden posts are filtered from target/evidence; retrieval public source requires visible topic/posts and current revisions; protected catalog entries are capability-filtered and unavailable authorization fails closed. |
| 8.13 Help service structure not ordinary placement | **PROVEN (source)** | Help category/service section constants are explicitly excluded from ordinary hierarchy/section placement; public retrieval source masks service section; Help maps to canonical Help card. |
| 8.14 Late authority/source mutation cannot pass old snapshot | **PROVEN (source)** | Provider path performs active/disclosure/session refresh; every success then enters one fresh ForumOutputBoundary snapshot. Local resource navigation is recomputed with snapshot reader/restrictions; discovery/editor/grounded evidence has its own final revalidation. |
| 8.15 Fresh current final output boundary | **PROVEN (source)** | ForumOutputBoundary is fresh read-only repeatable-read DB snapshot containing active account, persisted session, current authorization, active restrictions and canonical public sources. Only synchronous abort/expiry/serialization follows it. |

## Complete navigation destination census — 37/37

| # | Feature | Builder / target | Registered route family | Consultant admission | Native/currentness confirmation |
|---:|---|---|---|---|---|
| 1 | `search` | forumSearchPath | /:locale/search | public | registered Search route; no resource ID |
| 2 | `help` | forumCategoryPath(HELP_SOLUTIONS_CATEGORY_ID) | /:locale/categories/:categoryId | public | fixed canonical Help category ID |
| 3 | `sections` | forumIndexPath | /:locale | public | canonical home/structure |
| 4 | `tags` | forumTagsPath | /:locale/tags | public | registered tags route |
| 5 | `popular` | forumPopularPath | /:locale/popular | public | registered public route |
| 6 | `unanswered` | forumUnansweredPath | /:locale/unanswered | public | registered public route |
| 7 | `bookmarks` | forumBookmarksPath | /:locale/bookmarks | signed-in | native loader requires canonical auth session |
| 8 | `filters` | forumFiltersPath | /:locale/filters | signed-in + resource recheck where contextual | native loader requires canonical auth session |
| 9 | `language` | settingsUserPath | /:locale/settings/user | signed-in | native loader requires canonical auth session |
| 10 | `account` | settingsAccountPath | /:locale/settings/account | signed-in | native loader derives identity from canonical auth session |
| 11 | `privacy` | settingsPrivacyPath | /:locale/settings/privacy | signed-in | native loader requires canonical auth session |
| 12 | `profile` | forumProfilePath(actor) | /:locale/users/:userId | current actor/public profile | actor is canonical session user id; target profile route re-reads canonical profile |
| 13 | `notifications` | forumNotificationsPath | /:locale/notifications | signed-in | native loader requires canonical auth session |
| 14 | `unread` | forumUnreadPath | /:locale/unread | signed-in | native loader requires canonical auth session |
| 15 | `settings` | settingsPath | /:locale/settings | signed-in | native loader requires canonical auth session |
| 16 | `watch` | Search fallback or current forumTopicPath | /:locale/search or /:locale/topics/:topicId | signed-in + contextual current resource | topic branch re-reads topic/watch and final-snapshot evidence |
| 17 | `report` | Search fallback or current forumTopicPath[#post] | /:locale/search or /:locale/topics/:topicId | forum.complaint.create + complaints.submit + current resource | topic/post currentness and AP-10 restriction rechecked; final-snapshot evidence |
| 18 | `best-answer` | Help fallback or current forumTopicPath | Help or /:locale/topics/:topicId | public + contextual current resource | current topic/best answer resource branch rechecked |
| 19 | `select-best-answer` | Help fallback or current forumTopicPath | Help or /:locale/topics/:topicId | solution.manageAny/Own + current resource | own-authority/duplicate/visible reply conditions rechecked; final-snapshot evidence |
| 20 | `save-topic` | Search fallback or current forumTopicPath | Search or /:locale/topics/:topicId | signed-in + current resource | topic/bookmark re-read and final-snapshot evidence |
| 21 | `translation-help` | Help category | /:locale/categories/:categoryId | public | fixed Help category |
| 22 | `help-ask` | Help/section/category | registered Help/section/category routes | forum.topic.create + !topics.create restriction | current section/category/home re-read; service structure excluded; final-snapshot evidence |
| 23 | `hidden-content` | routing.admin.forum(locale)+/content | /:locale/admin/forum/content | forum.content.visibility.manage | route registered; native loader requires admin access and canManageVisibility |
| 24 | `signals` | attentionEntryPath(signals,mixed) | /:locale/attention?mode=signals&group=mixed | current attention capability | native Attention loader re-resolves current permissions before protected queue read |
| 25 | `complaint-review` | attentionEntryPath(complaints,group1) | /:locale/attention?mode=complaints&group=group1 | forum.complaint.review | native Attention loader checks same capability |
| 26 | `complaint-appeals` | attentionEntryPath(complaints,group2) | /:locale/attention?mode=complaints&group=group2 | forum.complaint.appeal.review | native Attention loader checks same capability |
| 27 | `attachment-security` | attentionEntryPath(security,attachments) | /:locale/attention?mode=security&group=attachments | forum.attachmentSecurity.read | native Attention loader checks same capability |
| 28 | `admin-overview` | adminEntryPath(overview) | /:locale/admin | adminAccess.canEnter | native loader requireAdminAccess |
| 29 | `admin-forum` | adminEntryPath(forum) | /:locale/admin/forum | adminAccess.canReadForum | catalog uses allowedAdminEntries; admin routes re-resolve admin access |
| 30 | `admin-users` | adminEntryPath(users) | /:locale/admin/users | adminAccess.canReadUsers | catalog uses allowedAdminEntries; native admin guard |
| 31 | `admin-measures` | adminEntryPath(measures) | /:locale/admin/measures | adminAccess.canManageMeasures | catalog uses allowedAdminEntries; native admin guard |
| 32 | `admin-roles` | adminEntryPath(roles) | /:locale/admin/authorization | adminAccess.canManageAuthorization | catalog uses allowedAdminEntries; canonical authorization route |
| 33 | `admin-history` | adminEntryPath(history) | /:locale/admin/history | adminAccess.canReadHistory | catalog uses allowedAdminEntries; native admin guard |
| 34 | `complaint-priorities` | forumIndexPath+/attention/complaints/settings | /:locale/attention/complaints/settings | forum.complaint.priority.manage | route registered; complaintReviewer enforces same permission |
| 35 | `administrator-preferences` | settingsAdministratorPath | /:locale/settings/administrator | at least one allowed admin/attention capability | native loader recomputes ADMIN_ADMISSION_PERMISSIONS and canEnterAdministratorPreferences |
| 36 | `forum-roles` | settingsForumPath | /:locale/settings/forum | exact Owner + access.authorization.manage | native route requires exact server-bound Owner and canonical authorization loader |
| 37 | `super-admin` | routing.superAdmin.overview | /:locale/super-admin | exact Owner | requireSuperAdmin checks canonical session + server-bound Owner |

## Canonical reader/currentness facts used by C1

1. `DrizzleForumRepository.readTopicPage` requires a non-hidden topic, current title revision and current section/category; visible post bodies are loaded from current revisions and hidden posts are represented only as hidden stubs. Consultant target logic filters those stubs before accepting a post ID.
2. `readSection`, `readCategory` and `readHomepage` use canonical public structure; Help service section is excluded from ordinary structure and hidden topics are excluded from public topic lists.
3. `PublicRetrievalSource` requires `NOT topic.is_hidden`, excludes hidden posts, carries current revision IDs and uses current category/section joins. Exact source revalidation compares those current identities before publication.
4. Local resource/applicability navigation registers a `NavigationEvidenceCheck` that re-runs `navigateConsultant` with the **final snapshot reader and restrictions**, with retrieval/provider disabled. The outer boundary separately requires snapshot-derived disclosure to equal the original server-derived disclosure.
5. Generic protected catalog destinations do not need a resource ID re-read, but their capability set is revalidated by final snapshot `sameDisclosure`; their destination route also re-applies its native guard.

## Route/guard facts

1. `app/routes.ts` registers every route family used by the 37 entries, including the two directly suffixed paths `admin/forum/content` and `attention/complaints/settings`.
2. `admin/forum/content` calls fresh `requireAdminAccess()` and then requires `canManageVisibility`.
3. `attention/complaints/settings` uses `complaintReviewer(..., "forum.complaint.priority.manage")`.
4. `bookmarks`, `filters`, `notifications`, `unread`, `settings`, `settings/user`, `settings/account`, and `settings/privacy` require canonical session in their native loaders.
5. `settings/administrator` recomputes current admin/attention permissions and requires at least one admissible workspace capability.
6. `settings/forum` requires exact server-bound Owner; its authorization content delegates to the canonical authorization route.
7. `super-admin` uses `requireSuperAdmin`, which requires canonical session and exact server-bound Owner.
8. Admin addresses are built by `AdministrativeRouting`; `adminEntryPath` maps only the closed set overview/forum/users/measures/authorization/history.

## Failure/currentness order

The successful Consultant request follows this authority order:

`POST + same-origin`
→ canonical Better Auth active session
→ expected-actor/session mismatch guards
→ feature enabled
→ bounded closed DTO
→ active-account recheck
→ effective disclosure
→ optional provider/turn work
→ request-side turn close
→ active/disclosure/restriction/session refresh when relevant
→ **mandatory fresh ForumOutputBoundary for every successful consultation**
→ snapshot-derived disclosure/restrictions/resource evidence revalidation
→ synchronous abort + session-expiry check
→ private/no-store JSON.

No provider-derived actor, permission, link, route, resource ID or disclosure authority is accepted.

## Point-8 observation census

After completing all 15 C1 subchecks and the 37/37 destination census, **no unresolved new C1 observation remains to send for qualification from this point**.

This statement is limited to C1. Facts already found in other points (for example retrieval/document eligibility behavior, absence of production maintenance/cleanup callers, and stale PR metadata) remain separate and are not silently classified here.

## Point-8 closure self-check

- planned subchecks: 15
- completed source subchecks: 15
- navigation entries: 37
- destination entries censused: 37
- unregistered destination families: 0
- unchecked C1 resource-ID classes: 0
- unchecked C1 authority/freshness boundaries: 0
- old-review verdicts used as proof: 0
- runtime/CI used as proof: 0

Point 8 is a source/contract contour check only. Later plan points still independently review client state, UI/UX, localization, retrieval, provider/admission, tests, workflows and runtime evidence.
