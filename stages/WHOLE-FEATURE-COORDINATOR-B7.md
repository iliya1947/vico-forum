# Whole-feature coordinator review — B7 public forum, personal state, editor and Help/Solutions

Implementation PR #373 exact:
`9206ffe586479c1149f4409e4222490507a78136`

Current main during B7:
`315452ac9dfa53d2b7a9f1bc154108f035f01d5c`

## Result

**B7 SOURCE PASS.**

Confirmed new current-task findings in B7: **0**.

Cumulative whole-feature finding set remains:
- **B2-F01** — authored same-origin URL matching the real wildcard forum 404 route bypasses the Pages address boundary.

Fresh current-head CI/browser execution was not launched.

## 1. Public forum/discovery uses current product routes

Reviewed the current route and reader chain for:
- home/category/section/topic;
- Search/Popular/Unanswered/Tags;
- authenticated Unread;
- public profile;
- legacy post-edit redirect.

The preview does not provide duplicate screen DTOs. The actual route loaders call the same ForumReader contracts and render the same product views.

The P2 reader derives current counts, activity, current title/body revisions, tags, search results, visible posts, profile counts and public identity projection from one controller-local domain state.

Hidden topics are absent from public readers; hidden posts become the existing product tombstone shape where appropriate. Deleted/deactivated identity is projected through the public identity contract rather than exposing retained account fields.

## 2. Create topic / Help question / reply

The current production `actions.server.ts` remains authoritative.

Ordinary topic creation:
- is fixed to the route section;
- rejects the Help service section;
- uses the current authenticated server actor;
- validates permission, identity fence, publication generation and attachment manifest;
- commits through `ForumWriter.createTopic`.

Help question creation:
- is fixed to the Help service section;
- cannot select another section from form data;
- uses the same publication boundary.

Reply:
- uses route topic + current session actor;
- validates permission/restriction;
- validates parent post;
- rejects closed/duplicate/hidden-invalid state through the typed writer;
- returns the canonical new-message anchor.

P2 only supplies the typed storage/capability result and controller-local persistence.

## 3. Reply target and Quote UI

The real Topic view owns reply targeting and quote insertion.

Checked:
- direct Reply sets a current visible parent post;
- the actual reply form carries `parentPostId`;
- whole-message Quote uses the current visible post body;
- selected-text Quote requires both selection endpoints inside that message body;
- attributed Markdown includes stable message number and canonical permalink;
- quote insertion goes through the actual MarkdownEditor;
- changing topic clears stale reply/quote state.

The existing product test suite covers direct reply anchors and selected-message quoting.

## 4. Published edit and topic-title edit

Published post edit remains the actual topic action:
- requires `forum.post.editOwn`;
- is author-bound;
- carries current revision and publication operation fences;
- returns typed conflict data instead of silently overwriting;
- preserves the mounted editor across recoverable failure/revalidation;
- closes only after the authoritative reread shows the new revision.

The legacy `/posts/:postId/edit` route remains a private loader-only redirect into that same Topic editor; it does not introduce a second edit surface.

Topic title edit:
- uses the real fetcher form;
- is revision-bound;
- preserves the author's draft on conflict;
- requires an explicit rebase to the returned current revision;
- prevents submission after permission loss.

## 5. Markdown editor

The actual shared MarkdownEditor is used by preview routes.

Reviewed existing current product coverage for:
- Simple/Advanced/Preview/Split;
- exact source preservation;
- Undo/Redo;
- focus and keyboard submission;
- formatting/code/table/spoiler;
- quote insertion;
- disabled/revalidation behavior;
- account-local editor preferences;
- conflict/recovery behavior.

The P4 preview acceptance source also drives the real reply editor through mode changes, keyboard/focus and a real publication.

Attachment-specific URL/Blob behavior is B8 scope.

## 6. Watch / Bookmark / Mute / Block

All four use current product actions and the same transient forum state.

Topic Watch, Bookmark and Mute:
- require the current server actor;
- reject stale editor identity;
- use the route topic as target;
- persist as actor/topic pairs;
- reread through the private loader state.

Block:
- is handled by the public Profile route before own-profile save logic;
- cannot target self;
- requires the current session actor;
- persists as actor/blocked-user pair.

Control components do not interpret an uncertain failure as a successful OFF/ON transition. They require a fresh authoritative reread and isolate late responses from another topic/target/actor.

## 7. Private personal pages

Reviewed:
- Bookmarks;
- Personal filters (muted topics / blocked users);
- Unread;
- Notifications.

Bookmarks and filters:
- require authentication;
- page only the current actor's retained pairs;
- use bounded keyset cursors;
- safely retain an unavailable row for a hidden/missing topic without exposing hidden title/location/author;
- guard actor transitions in the mounted browser view;
- remove a row only after authoritative state confirms the change.

Production repository parity was spot-checked for retained bookmark/mute rows and cursor ordering.

## 8. Read state

The Topic view acknowledges only the latest post from the delivered authenticated snapshot.

The action uses the current session user and route topic; no client actor can select another account.

P2 `readUnreadForUser` derives unread state from visible thread data. Production parity was checked against the repository implementation, which likewise counts only non-hidden posts.

After `markTopicRead`, the same controller state removes the topic from Unread when the delivered latest post is acknowledged.

## 9. Notifications and mentions

Notification list/read state is recipient-specific.

Opening a notification:
- validates the bounded canonical form;
- calls the real writer;
- marks only the current user's notification;
- redirects to the current visible target;
- falls back to Notifications when the target is unavailable.

Reply/mention notifications do not expose hidden/missing target metadata.

Mention search:
- requires authentication;
- bounds query length;
- returns active public identities only;
- maps storage unavailability to the product response.

## 10. Presence / profile / privacy interaction

Presence heartbeat:
- is POST-only;
- requires current session and same Origin;
- rejects stale expected actor;
- uses the actual writer.

Public presence is filtered by:
- active lifecycle;
- privacy setting;
- current presence timestamp.

The existing shared-state test proves turning online visibility off removes the actor from public online presence in the same preview flow.

Profile edits and Block writes share the same current actor/state and do not mutate the raw baseline.

## 11. Help & Solutions discovery

Reviewed current product modes and P2 reader behavior:
- All;
- Open;
- Active;
- Solutions;
- My questions;
- Want to help;
- For me;
- attention filters.

Authentication and moderation-only filters are enforced by the real category loader.

P2 computes these views from current Help topics/posts/tags/signals/duplicates rather than returning canned screen data.

Production parity was spot-checked for the For-me interest model: interests are derived from the user's visible Help participation/tags; candidates exclude own/solved questions and rank by matching tags.

## 12. Similar Help questions

`checkSimilarHelpQuestions` is the real Help category action and is read-only.

The P2 similarity implementation is explicitly a representative ranking over the fixture corpus, not a claimed copy of production SQL.

It preserves the required behavioral contract:
- normalized bounded title;
- current visible Help corpus;
- title/tag/body match sources;
- bounded result count;
- no write;
- unavailable/invalid/empty/results states.

This is test infrastructure within the allowed preview boundary, not a fake external service.

## 13. Help signals / duplicate / appeal

The real topic action remains the policy boundary for:
- submit/withdraw/accept/reject Help signal;
- confirm/remove duplicate;
- duplicate appeal;
- accept/reject appeal.

P2 maintains one shared current relationship/signal state and enforces:
- actor/account admission;
- exact relationship/appeal identity where required;
- duplicate eligibility;
- signal status transitions;
- hidden/missing targets;
- typed state conflicts.

Attention/read views immediately consume that same state.

## 14. Solved / best answer / moderation

The real product action derives Own/Any solution scope from server authorization, not form claims.

P2 writer maintains:
- solved state;
- best answer;
- replacement of a previous best answer;
- solution needs-review/outdated/clear state.

Replacing a Help best answer preserves the prior answer's outdated state and keeps the new current answer clean as the product expects.

The existing product tests cover own-author confirmation, Any-only boundaries, stable message anchors and public/moderator presentation.

## 15. Source-locale correction and translation presentation

Title/post source-locale corrections use the real topic action and revision fences.

Current translation presentation is provided by the production `ContentTranslationPresentationService` over fixture translation rows.

The real UI:
- shows current translated content;
- shows provenance;
- provides Show original;
- falls back to original when translation is missing/stale/unavailable.

A new revision invalidates the old translation identity naturally.

## 16. Translation generation

Preview does not claim provider completion.

The real Topic action owns permission/session/restriction checks and the generation request.

P2 generation capability additionally checks:
- current actor before and after async registry read;
- current source revision;
- active target locale;
- translatable content;
- same-locale/current-translation no-op;
- unresolved source;
- automatic semantic length threshold;
- budget-denied/unavailable scenarios.

Only after those checks may preview return the allowed simulated `queued` acknowledgement and set the local unit to `pending`.

No provider task or completed machine translation is fabricated.

## 17. Negative and boundary census

B7 source/test census explicitly covered these defect classes:
- stale/cross-account actor;
- forged client identity/authority;
- guest/inactive account;
- permission/restriction loss after mount;
- foreign Origin;
- malformed/mixed/duplicate intents and fields;
- stale title/body revision;
- failed publication and uncertain ACK;
- closed/hidden/missing topic/post;
- hidden private metadata leakage;
- late response after topic/actor switch;
- unread state around hidden posts;
- unavailable notification target;
- Help relationship/signal/appeal staleness;
- solved/best-answer replacement;
- translation stale revision/session/restriction/infrastructure failure.

No additional current-task defect was confirmed.

## 18. Executed baseline and blast radius

Exact R4 `806f5454206055158ac0d3aed9d9b00121d22223` has successful executed checks including:
- `checks`;
- `preview_browser`;
- `browser`;
- `watch_browser`;
- `bookmarks_browser`;
- `personal_filters_browser`;
- `title_browser`;
- `completion_browser`.

The B7 implementation core is unchanged from that exact:
- forum state/readers/writers/Help reader;
- forum actions/routes;
- editor/quote/title/personal controls;
- localization generation/presentation.

The only later changed `app/forum/*` files are attachment URL/presentation/Markdown attachment-resolution changes. Their semantic scope is attachment URL/Blob lifetime and is assigned to B8. They do not change non-attachment authoring, Help, personal-state or translation rules reviewed here.

The later `tests/browser/ui-preview-p4/check.py` changes add further acceptance coverage but do not alter implementation.

Therefore B7 can reuse executed evidence only for the unchanged B7 core. Current-head `9206ffe586479c1149f4409e4222490507a78136` itself has not received fresh coordinator CI/browser execution.

## Next block

B8 — attachments, native resources and Blob lifetime.
