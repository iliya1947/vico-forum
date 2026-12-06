Этот файл хранит независимо прослеженные команды под 29 server actions R13.

# R13 exact action inventory

#373 `9206ffe586479c1149f4409e4222490507a78136`; маршрут, actor, наблюдаемый outcome и ссылки на proof candidates. P3 refers to `app/ui-preview/p3/forum-interactions.test.tsx` except named files. Tests are read, never credited as executed. The original P3 inventory (99 labels under 29 rows) counts families, not payload/method variants nor actual visible controls; direct sources below split semantically different variants. Compare after derivation; a passing action-ID inventory cannot prove this list or proof quality. 

| Route ID / exact action export | Actual command(s) | Representative entry/actor, result or refusal | Source proof/gap |
|---|---|---|---|
| `routes/auth-api` L14 | original auth runtime / typed P2 dispatch: 18 enumerated endpoints (session GET; credentials, Google start/link/callback, verification, recovery, email changes, unlink and sign-out), unknown refused | guest / current signed actor / refused closed or inactive; synthetic Google only | auth-api.ts:9–15; p2/session-context.ts:393–773; google-auth.ts:186–260; credential-lifecycle.ts:59–61; R9, P3 2246–2573 / missing shipped transient 429/503 |
| `routes/attachment-upload` L155 | POST actual upload / DELETE scoped operation; GET draft inventory is separate read, not mounted automatic restore | current author, scoped/verified bytes → 201 or typed refusal; expire/cancel | attachment-upload.ts:97–281; editor-attachments.tsx:155–295; R11; P3 1429+, 2776–2795 |
| `routes/api` L5 | not-found action, deliberately no command | any → 404 | api.ts:1–7; route-inventory.test.ts:131+ |
| `routes/category` L22 | checkSimilarHelpQuestions (not publication), createHelpQuestion; client delegates canonical action | eligible author with same-origin/type/limits; no duplicate publication from similarity | actions.server.ts:89–112; P3 1507–1559; write-actions 691–833 |
| `routes/section` L15 | create topic; client delegates original | eligible author, ordinary section, title/body-or-uploads → created; denial/refusal distinct | actions.server.ts:159–190; P3 856+,1429+ |
| `routes/topic` L38 | 34 true topic command families; explicit variants below | current reader/member/own author/Help or moderation role selectively scoped; success plus exact target/CAS/readback or typed refusal | actions.server.ts:194–752 and topic.tsx:313+; R10–R12; named rows below |
| `routes/complaint-submit` L30 | submit report with policy target post or title | eligible current reporter, exact current revision proof and local receipt; reject unrelated/blocked | complaint-submit.ts:22–82; P3 409–425 and 604–620; P2 65–132,250–265 |
| `routes/complaint-priority-settings` L19 | save all eight reason weights (versioned) | priority-manage role, not necessarily Owner; conflict versus successful save | complaint-priority-settings.tsx:11–32; P3 583–602 |
| `routes/complaint-triage` L16 | change priority manual/auto | authorized reviewer, open Case/current version, actual local state/readback | complaint-triage.tsx:16+; P3 434–458 |
| `routes/complaint-activity` L8 | activity ACTIVE and RELEASE (active=true/false) | authorized reviewer/open Case; native 204, non-exclusive lease; no action on hidden old scope | complaint-activity.ts:6–14; queue-view.tsx:51–67; P3 459–462 active-only direct; normal hide/unmount not covered |
| `routes/complaint-review` L38 | note / decision; decision confirmed or not-confirmed | review role, current Case and version; independent from moderating underlying post | complaint-review.tsx:38–69; P3 468–516; P2 133–145 |
| `routes/complaint-result` L25 | appeal | eligible affected author/actual reporter current Decision, three max and one pending | complaint-result.tsx:25–35; P3 530–578; P2 268–327 |
| `routes/complaint-appeal-review` L37 | resolve; upheld or overturned | appeal-review capability separately; exact pending appeal, decision scope | complaint-appeal-review.tsx:37–49; P3 530–578 natural overturn; no natural terminal upheld credited |
| `routes/profile` L65 | save-profile / setUserBlock desired true/false | self-only edit or active nonself target block; loader rereads saved values | profile.tsx:65–129; P3 2816–2894 |
| `routes/owner-deactivate` L78 | deactivate | exact Owner and nonself active target; confirmed, no-op receipt or sanitized refusal/uncertain | owner-deactivate.ts:35–94; lifecycle-control.test.tsx 42–100; owner-capabilities 61–114; end-to-end dialog absent |
| `routes/account-measure` L33 | own measure appeal | current subject/active measure with capacity | account-measure.tsx:24–50; P3 629–771 |
| `routes/settings-forum` L61 | set two email/Google registration flags together | exact Owner/version; signup policy reflected | settings-forum.tsx:61–132; P3 941–1172 |
| `routes/settings-user` L51 | save-locale | signed actor; exact expected user, current supported locale; 303 changes route | settings-user.tsx:51–83; P3 1048–1172 |
| `routes/settings-account` L84 | change-password / revoke-one / revoke-others | current signed user/session; only other session/sessions revoked; typed stale/limits | settings-account.tsx:84–134; P3 1048–1172,2386–2573 |
| `routes/settings-privacy` L55 | save-online-visibility true/false | current signed actor, result preference and presence eligibility | settings-privacy.tsx:55–103; P3 1048–1172 |
| `routes/presence` L16 | presence heartbeat | visible active actor; typed stale or native 204 | presence.ts:12–32; route-inventory.test.ts:149–182 direct only |
| `routes/notifications` L63 | open notification | recipient/scope; mark read once and land on target or fallback | notifications.tsx:63–111; P3 3037–3097; R10-F03 negative feedback |
| `routes/attention` L206 | accept/reject Help signal or duplicate appeal (4 intents) | specific effective permission, scoped current Case/action, result/readback/typed retry; no Security mutation | attention.tsx:206–275; P3 1635–1739; direct topic parity separate |
| `routes/admin-measures` L48 | create measure | authorized manager and target/superiority/AP10; actual validated duration/restriction | admin-measures.tsx:48–64; P3 629–771 |
| `routes/admin-measure` L32 | change/lift/review; review reject, accept+change or accept+lift | authorized current manager and versioned exact target; no-op/conflict typed | admin-measure.tsx:32–63; P3 629–771, component D6 assertions |
| `routes/admin-forum` L5 | createCategory | current structure permission, governance/version targets | admin-forum.tsx:5 via structure-actions.server.ts:30–120; P3 admin scenario |
| `routes/admin-category` L6 | renameCategory/reorderCategory/createSection | current structure permission; arrows at allowed positions, same origin & CAS | admin-category.tsx:6; structure-forms.tsx:29–155; P3 admin scenario |
| `routes/admin-section` L6 | renameSection/reorderSection/moveSection | authorized; old/new category selection, valid cursor/bounded fetch and CAS | admin-section.tsx:6; structure-forms.tsx:29–155; P3 admin scenario |
| `routes/authorization-admin` L60 | createRole/renameRole/roleGrants/deleteRole/assignRole/override | bound Owner; authorized delegate reads only, assigning/deleting system roles constraint | authorization-admin.tsx:24–92; authorization-writers 68–245; P3 941–1047 |

### Complete topic dispatch (34 named families)

- **Publication/ownership (3):** reply (direct/explicit parent/quote share this), editPost, editTopicTitle. Eligible author/scoped revision, result through renderer; real P3 topic/editor scenarios; real persisted replay intentionally not implemented in fixture. 
- **Personal (4):** setTopicMute, setTopicBookmark, setTopicWatch each desired on/off; markTopicRead one visible/latest canonical post, auto actor-bound, no post when wrong viewer. P3 1249–1272, 1354–1428 and 3037–3097; read ACK can be direct/source only per actual branch; no role/fanout acceptance.
- **Basic moderation (7):** closeTopic/reopenTopic, pinTopic/unpinTopic, moveTopic, setTopicVisibility (hide/restore), setPostVisibility (hide/restore); exact capability, current expected actor/target/revision/version, typed receipts, reference facts and post-refresh actual history. R12 identifies direct/DOM evidence gaps.
- **Locale & history (6):** correctTitleSourceLocale, correctPostSourceLocale, readPostHistory (POST but read only), generateTopicTitleTranslation, generatePostBodyTranslation, generateExplicitPostBodyTranslation. Real current unit, source criteria and permission; fixture pending only; tests `localization-capabilities.test.ts:113–185`, P3 2645–2685/3207+ and R10.
- **Help (14):** submitHelpSignal (four kinds), withdrawHelpSignal, acceptHelpSignal, rejectHelpSignal, confirmHelpDuplicate, removeHelpDuplicate, appealHelpDuplicate, acceptHelpDuplicateAppeal, rejectHelpDuplicateAppeal, markSolved, selectBestAnswer, markSolutionNeedsReview, markSolutionOutdated, clearSolutionModeration. Submit/withdraw ordinary user endpoint-only, direct topic review separate from true Attention forms. Both separate question/target and actor/rank checks; `forum-capabilities.test.ts:197–248`, `route-inventory.test.ts:425–459`, P3 1507–1739. No natural all-kind×decision×actor exhaustion claimed.

### Auth exact local category

18: `get-session`, `sign-in/email`, `sign-up/email`, `sign-out`, `sign-in/social`, `link-social`, `callback/google`, `inspect-email-verification`, `verify-email`, `send-verification-email`, `request-password-reset`, `reset-password`, `request-password-create`, `create-password`, `change-email`, `confirm-email-change`, `unlink-account`, `change-password`. Session GET and OAuth synthetic callbacks are actual resource paths, not all UI mutations. GET/HEAD document aliases/redirects or wildcard 404 don't add business commands. Reset/verification phase and account security branches use actual fixtures with no real external mail/provider. All R9 scoped failure gaps remain.

### Open representative checks

No obsolete PASS was transferred. Negative and actor/role cases in existing tests are source, not results. On repeated method/payload distinctions R17 needs natural clients and asserts effect after action, not mere idle/render. R14 next audits whether the test assertions really distinguish conformance. 
