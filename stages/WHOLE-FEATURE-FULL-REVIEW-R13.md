# Whole-feature full review — R13 route/action/control census

Implementation PR #373 exact head:
`9206ffe586479c1149f4409e4222490507a78136`

Current main:
`a990bff7d1f41933733c8d6cbcee2d66f7286b6d`

## Result

**R13 COMPLETE / HOLD on R13-F01.**

Fresh current-task findings in R13: **1**.

R13 was rebuilt from the current exact source. Previous B10/B13 records were not used as evidence or verdicts; they were only historical pointers for classes that required fresh rechecking.

No CI or Chromium run was launched. No correction handoff is authorized before R18.

## Scope and method

R13 required a fresh finite census of:

- every current route ID;
- every route action export and clientAction subset;
- every mutation intent/command variant;
- every resource-only endpoint;
- visible controls not represented by route actions;
- client-only interactions;
- representative actor/scenario/result/refusal and a test/runtime proof for each census element.

The review used the stable #373 exact head and current main source-of-truth. The current project priority is the UI/UX product pass; Stage 6 external DB/provider/deployment/Owner-binding work remains future scope and was not promoted into R13 findings.

The route tree and all **86 referenced route modules** were read from the exact head. The product JSX discovery pass read all **138 non-test product .tsx files** outside `app/ui-preview/`. Every discovered interactive source site was classified as either:
1. a route-action mutation covered by the 99-command inventory; or
2. one of the finite non-action/client-side control families below.

Unclassified current interaction sites: **0**.

For the control ledger, the counting unit is a **semantic source control family**: repeated data rows or repeated destinations driven by the same source handler are one family, while different behaviors/handlers are separate. Route-action submit controls are deliberately not double-counted because their commands are enumerated independently in the 99-command census.

## 1. Generated route census — exactly 87

Fresh `app/routes.ts` parsing gives:

- route-module registrations: **86**;
- root: **1**;
- generated current route IDs: **87**.

`P3_ROUTE_PROBES` contains exactly **87 unique IDs**.

Fresh reconciliation:
- missing generated ID in probes: **0**;
- probe ID not present in generated tree: **0**;
- duplicate probe IDs: **0**.

The current route-inventory test independently compares probe IDs with generated descriptors, verifies that each representative path actually matches its claimed route ID/target and that the target has the expected real loader. It then dispatches every probe with its declared actor and verifies the expected status, plus Location/MIME where declared.

## 2. Action-export census — exactly 29

Fresh reading of all 86 route modules found exactly these **29** action exports:

`auth-api`, `attachment-upload`, `api`, `category`, `section`, `topic`,
`complaint-submit`, `complaint-priority-settings`, `complaint-triage`,
`complaint-activity`, `complaint-review`, `complaint-result`,
`complaint-appeal-review`, `profile`, `owner-deactivate`, `account-measure`,
`settings-forum`, `settings-user`, `settings-account`, `settings-privacy`,
`presence`, `notifications`, `attention`, `admin-measures`, `admin-measure`,
`admin-forum`, `admin-category`, `admin-section`, `authorization-admin`.

Current `clientAction` exports: exactly **3**:
- `routes/category`;
- `routes/section`;
- `routes/topic`.

The current test derives both actual action sets from imported real route modules and requires exact equality with `P3_ACTION_INVENTORY`.

## 3. Mutation/command census — exactly 99

The current route inventory contains **29 action entries / 99 unique command variants**. Fresh reverse tracing from actual handler branches and delegated application handlers reconciled the same set.

| Route | Count | Current commands |
|---|---:|---|
| auth-api | 18 | get-session; sign-in/email; sign-up/email; sign-out; sign-in/social; link-social; callback/google; inspect-email-verification; verify-email; send-verification-email; request-password-reset; reset-password; request-password-create; create-password; change-email; confirm-email-change; unlink-account; change-password |
| attachment-upload | 2 | POST upload; DELETE cancel operation |
| api | 1 | unknown API → 404 |
| category | 2 | checkSimilarHelpQuestions; createHelpQuestion |
| section | 1 | create topic |
| topic | 34 | reply; editPost; editTopicTitle; setTopicMute; setTopicBookmark; setTopicWatch; markTopicRead; closeTopic; reopenTopic; pinTopic; unpinTopic; correctTitleSourceLocale; correctPostSourceLocale; readPostHistory; setTopicVisibility; setPostVisibility; moveTopic; generateTopicTitleTranslation; generatePostBodyTranslation; generateExplicitPostBodyTranslation; submitHelpSignal; withdrawHelpSignal; acceptHelpSignal; rejectHelpSignal; confirmHelpDuplicate; removeHelpDuplicate; appealHelpDuplicate; acceptHelpDuplicateAppeal; rejectHelpDuplicateAppeal; markSolved; selectBestAnswer; markSolutionNeedsReview; markSolutionOutdated; clearSolutionModeration |
| complaint-submit | 1 | submit report |
| complaint-priority-settings | 1 | save priority settings |
| complaint-triage | 1 | change priority manual/auto |
| complaint-activity | 1 | active heartbeat |
| complaint-review | 2 | note; decision |
| complaint-result | 1 | appeal |
| complaint-appeal-review | 1 | resolve |
| profile | 2 | save-profile; setUserBlock |
| owner-deactivate | 1 | deactivate |
| account-measure | 1 | appeal |
| settings-forum | 1 | update registration flags |
| settings-user | 1 | save-locale |
| settings-account | 3 | change-password; revoke-one; revoke-others |
| settings-privacy | 1 | save-online-visibility |
| presence | 1 | heartbeat |
| notifications | 1 | open |
| attention | 4 | acceptHelpSignal; rejectHelpSignal; acceptHelpDuplicateAppeal; rejectHelpDuplicateAppeal |
| admin-measures | 1 | create |
| admin-measure | 3 | change; lift; review |
| admin-forum | 1 | createCategory |
| admin-category | 3 | renameCategory; reorderCategory; createSection |
| admin-section | 3 | renameSection; reorderSection; moveSection |
| authorization-admin | 6 | createRole; renameRole; roleGrants; deleteRole; assignRole; override |

Reverse-source checks additionally established:
- the topic total is **31 direct topic branches + 2 delegated visibility branches + 1 delegated move branch = 34**;
- structure mutations are the exact seven current `StructureIntent` branches distributed over Admin Forum/Category/Section;
- Auth's 18 wildcard commands were traced through current session, credential lifecycle, account lifecycle and Google preview adapters rather than accepted from the inventory row;
- no additional current route-action branch was found outside the 99-command set.

## 4. Resource-only endpoints — exactly 21

The exact current resource-only set under the preview route-kind contract is **21**:

1. locale-negotiation
2. auth-api
3. attachment-upload
4. attachment-download
5. api
6. complaint-submit
7. complaint-activity
8. complaint-appeal-context
9. complaint-appeal-evidence
10. complaint-review-context
11. complaint-review-evidence
12. post-edit
13. owner-deactivate
14. presence
15. mentions
16. admin-user
17. admin-forum-destinations
18. admin-topic-move
19. admin-forum-inspect
20. admin-forum-hidden-attachment
21. not-found

All 21 are included in the 87-route representative probe set. Their current representative outcomes include successful resources, redirects and expected refusal/not-found/method responses. Examples freshly reconciled from the inventory are:
- locale negotiation Guest `/` → 307 `/en/`;
- Auth member `/api/auth/get-session` → 200;
- attachment upload member → 200 representative resource probe;
- attachment download Guest → 200 with image MIME;
- unknown API → 404;
- complaint submission GET → 405;
- complaint activity GET → 405;
- complaint context/evidence → 200 with expected JSON/byte response;
- post-edit alias → canonical topic redirect;
- Owner deactivate GET → 405;
- mentions member query → 200;
- Admin user alias → canonical profile redirect;
- Admin destinations → 200;
- not-found → 404.

The source-driven test actually dispatches every probe through the current resource routes/Static Handler and checks status plus declared Location/MIME. Positive POST/resource cases that cannot be represented by the GET probe are exercised separately in the same current suite and P3 interaction tests.

## 5. Non-action/client-side control census — exactly 29 semantic source families

The 138-file JSX discovery pass yielded the following finite non-action/client-side behavior families after mutation-submit controls were removed from this ledger.

| ID | Source control family / variants | Representative actor/scenario and expected observable proof |
|---|---|---|
| C01 | Internal Link/navigation, aliases, deep/hash and contextual links | Guest/member/Owner baseline → actual destination/path/DOM; P3 discovery, Owner, profile and navigation tests |
| C02 | GET search/filter submit controls | Guest/member/Owner baseline → changed query-backed result set; P3 search, Help filters, Admin/History filter tests |
| C03 | Pagination and query reset/clear links | member/Owner paged fixtures → different stable rows/cursor then return/reset; P3 paging tests |
| C04 | Product locale selector | member baseline EN/RU/HE → locale path + document lang/dir while preserving query/hash; P3 + P4 |
| C05 | Product theme toggle | member baseline → document theme changes/persists; forum UI unit tests + P4 |
| C06 | Browser-local Editor/Admin/code preference controls | user/Admin baseline → per-account local preference presentation changes without route mutation; P3 + focused preference tests |
| C07 | Native disclosure/toggle controls | baseline → details/open presentation changes: category/section disclosures, topic/admin tools, Show original, Security technical details, spoilers; P3/focused UI tests |
| C08 | Local form/dialog/composer open, cancel, resume and profile/title edit shells | member/Owner baseline → form visibility/draft/focus changes without mutation; P3 Help/topic/profile/title scenarios |
| C09 | Client-side picker/search/reload/page controls | Admin/member baseline → refreshed/next picker candidates and selected target; P3 structure/topic-move tests + focused controls |
| C10 | Complaint review resource expand and stale “accept changes” recovery | Owner baseline → fetched review evidence/context or updated expected version/form; P3 complaint review + focused complaint tests |
| C11 | Editor Simple/Advanced authoring switch | member editor → same source retained, different authoring surface; P3 + markdown-editor tests |
| C12 | Editor Write/Preview/Split/Fullscreen controls | member editor → changed mode/fullscreen and safe rendered preview; P3 + markdown-editor tests |
| C13 | Editor inline/block formatting toolbar | member editor → exact Markdown source mutation for bold/italic/strike/link/lists/quote/headings/divider/spoiler/table/clear formatting | P3 + markdown-editor tests |
| C14 | Editor code/direction tools | member editor → inline/fenced code, indent/outdent, language/direction source semantics; focused markdown-editor tests + P3 |
| C15 | Editor Undo/Redo, Find/Replace and clipboard paste controls | member editor → exact source/history/selection change or safe refusal; P3 + markdown-editor tests |
| C16 | Mention suggestion selection | member baseline → selected mention inserted and published recipient resolved; P3 upload/mention scenario |
| C17 | Attachment picker/upload Retry/Remove/cancel | member baseline/fault → progress/stored/error/retry/remove state and publication bytes; P3 + editor-attachments tests |
| C18 | Editor keyboard/focus interactions | member editor → focus, Escape/fullscreen, Ctrl shortcuts and Ctrl+Enter observable effects; P3 + markdown-editor tests |
| C19 | Reply/Quote target, selected quote, mobile message action menu and “reply to topic instead” | member baseline → parentPostId/source/focus/menu changes; P3 reply/quote/mobile tests |
| C20 | Blocked-message Reveal | blocked member baseline → message body becomes visible without removing persisted block; P3 personal-controls test |
| C21 | Published code presentation Copy/Wrap/line-number controls | member/public render → clipboard/wrap/line-number presentation changes while source stays exact; markdown presentation tests + P3 Copy code |
| C22 | Permanent message-link Copy + clipboard failure | member baseline → Pages-safe address copied or visible safe error; P3 permanent-link test |
| C23 | Native/public attachment open/download and guarded resource-download controls | Guest/member/Owner relevant fixture → mode-specific Blob/resource URL or explicit failure; P3 attachment/complaint flows + focused attachment/resource tests |
| C24 | Preview controller Actor + Scenario selectors | controller baseline/fault → new generation/identity/scenario and current product DOM; P4 browser harness |
| C25 | Preview controller Locale + Theme + Viewport selectors | controller → embedded document locale/theme/RTL and actual iframe width change; P4 browser harness |
| C26 | Preview Forum path Go + Share current preview | controller → virtual destination and build-keyed share/iframe URL; P4 browser harness |
| C27 | Preview Reset | delayed/transient/controller state → old generation disposal, transient cleanup and new baseline while unrelated storage remains; P4 browser harness |
| C28 | Preview synthetic-mail disclosure/open controls | mail-accepted → real product verification/recovery/create-password/email-change destination using generated current mail; P4 browser harness |
| C29 | Owner Overview Refresh | Owner baseline → should prove a new Overview route read/fresh observable snapshot; **current proof is insufficient — R13-F01** |

Current focused editor evidence is not a single generic smoke: exact-head suites contain 90 `markdown-editor` tests, 33 `markdown` presentation tests and 7 editor-attachment tests, in addition to the P3 cross-boundary scenarios.

## 6. R13-F01 — Owner Overview Refresh lacks a valid observable proof

### Classification

**Confirmed current-task defect. Not future groundwork.**

The current shipped Super-admin Overview renders the visible control:

`<Link data-overview-refresh to={routing.superAdmin.overview(locale)}>…</Link>`

The current P3 whole-feature interaction test clicks that real control, but the only immediate completion assertion is:

`await waitFor(() => expect(f.router.state.navigation.state).toBe("idle"))`

The router is already idle before the click. Therefore that assertion does not prove:
- that the click initiated navigation/revalidation;
- that the Overview loader was read again;
- that a new location/snapshot committed;
- or that any fresh Overview result became observable.

The current P4 Chromium harness contains **zero** `overview-refresh`/Refresh coverage, so there is no independent runtime proof closing this gap.

This violates the R13/P3 control requirement that a visible current control have an actual result/refusal proof. The control already exists now; proving it is not Stage 6 or future feature work.

### Same-class census

Fresh current P3 source was scanned for direct clicks followed by idle assertions and the navigation/commit helpers were inspected.

Results:
- `clickAndCommitNavigation` records a real non-idle transition and requires a new `location.key`;
- ordinary link helpers require the actual destination/path and errors state;
- `committed(assertion)` always requires a caller-supplied concrete observable assertion in addition to idle/revalidation;
- Help submit flow waits for fresh form/result content rather than only idle;
- paging helpers require changed rendered rows/cursors;
- no second current direct-click instance whose only proof is an already-true idle state was confirmed.

Confirmed same-class current instances: **1** — Owner Overview Refresh.

## 7. R13 verdict

Fresh exact-source counts:
- route IDs: **87/87**;
- action exports: **29/29**;
- clientAction exports: **3/3**;
- mutation/command variants: **99/99**;
- resource-only endpoints: **21/21**;
- non-action/client-side semantic source families: **29/29 classified**;
- unclassified interactive source sites after the 138-file JSX pass: **0**.

All census classes have representative entry/actor/result/refusal evidence except **C29 Owner Overview Refresh**, whose current test does not prove the control's effect.

Therefore **R13 = COMPLETE / HOLD on R13-F01**.

Open fresh-review findings after R13:
- R4-F01
- R5-F01
- R5-F02
- R6-F01
- R9-F01
- R10-F01
- R11-F01
- R12-F01
- **R13-F01**

No correction handoff before R18. No coordinator CI/Chromium run. STOP before R14.
