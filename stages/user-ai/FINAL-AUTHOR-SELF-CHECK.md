Этот файл задаёт final author self-check собранного User AI / Vico Consultant перед whole-feature review Business-Миры.

# User AI — final author self-check

## Проверяемый объект

- Final assembled implementation PR: **#403**.
- Branch: `feature/user-ai-u1`.
- Exact assembled head на момент назначения: **`48b039d640354d3015c3928530d3ec8babae87c5`**.
- Base: current `main`; при назначении main `34ba66a583c1920dec2483a3ac1f2a5cc62575e0`.
- PR #403: draft, mergeable/clean, **98 commits / 131 changed implementation paths**.
- U1–U6 intermediate PRs #406/#410/#414/#416/#419 закрыты после переноса top head в ветку первого PR и не предназначены для отдельного merge.

Accepted stage heads:
- U1 `fb1495a26ad6acfcf6e3da87fe8aeaa05c3f6712`
- U2 `54d40d5bf052da48a24ae8c593f4fd0ff16563c9`
- U3 `d4be17cf363587c5fe31dffc5db0d648cebcc983`
- U4 `f93a602df6634285ab4960151f4fba09e72888cb`
- U5 `d824b8fa85de9d9eeeb6eb50ab0fe1bc774e8628`
- U6 `48b039d640354d3015c3928530d3ec8babae87c5`

U6 coordinator PASS и runtime evidence: [U6 review](U6-REVIEW.md).

## Исполнитель

**Business-Лёва** выполняет final author self-check. Это author verification, не independent review. Из-за авторства U5/U6 Business-Лёва не может быть последующим независимым whole-feature reviewer.

## Обязательная проверка

Проверить **весь assembled U1–U6 результат против исходной User AI задачи**, а не только U5/U6 и не только ранее найденные defects.

1. D-25–D-32 / product concept: forum navigator, topic/solution discovery, section/Help/placement, guest-visible auth gate, session-only consultation, disclosure User→Moderator→Administrator, one panel/context entries, up to three relevant topics, grounded current-topic explanation.
2. Request/auth/currentness/privacy: POST/same-origin/session/AccountState, current permission/disclosure, session/account/permission downgrade, cache/no-store, no hidden/private/editor/credential/attachment/role-data egress.
3. Consultation lifecycle: close/finish/logout/account switch/reload/new tab/native focus/permission changes, one in-flight semantics, replay and rotation continuity.
4. Retrieval whole path: lexical baseline, Search/Help/Consultant common orchestration, source projection/current revisions, hidden/stale/restore/best-answer, index generation/lease/retry/backfill/cleanup/model-space and current read guards.
5. Provider/admission: query/document/generation/translation occurrence identities, account/per-user/concurrency ceilings, translation reserve, unknown outcomes, dispatch ownership, settlement/reconciliation/no-refund, document and translation stable-scope retry fencing.
6. Translation bridge: inactive by default, same account ledger, stable task vs exact attempt, verified envelope, data policy, currentness proof and mandatory event lifetime; no external consumer/binding/cron activation.
7. UX/locale/accessibility: EN/RU/HE, RTL, desktop/mobile, keyboard/focus, guest/auth flows, contextual entries, Editor unaffected without AI.
8. Schema/migration/reverse consumers: 0079/0080, Drizzle metadata, manifest/runtime grants, writers/readers/fixtures/workflows, no accepted-history rewrite.
9. Downgrade/rollback: lexical/local functionality without AI, empty/removed derived index behavior, no provider call from SSR/guest/off, no paid fallback.
10. Scope isolation: no Task #1 ChatGPT-control or Task #3 Admin/Moderation AI implementation, no production Stage-6 activation.
11. Current-main integration: review #403 as diff against current `main`, not only original planning baseline. At assignment main drift from planning baseline touches project process/log files rather than User AI implementation; independently verify no new main-side interaction invalidates a User AI assumption.
12. Search for contradictions and same-class defects across the full cumulative result. Do not stop at the first finding.

## Runtime / evidence rule

Earlier stage and U6 checks are evidence, not a substitute for this source self-check. Do not claim live provider quality, current Cloudflare/Neon quota, real model cost/tokenization or deployed behavior.

Author may run appropriate repository-local checks needed to validate a finding or correction. Do **not** launch/analyze coordinator GitHub CI/acceptance as a substitute for unfinished diagnosis. Final assembled coordinator runtime belongs to Business-Мира after SOURCE-CLEAN whole-feature review.

## Handoff

Return one stable exact #403 head only after the complete author source/blast-radius self-check is finished.

If defects are found:
1. aggregate all confirmed defects from the full pass;
2. correct them as one coherent cycle where possible;
3. repeat the entire assembled self-check, including indirect consequences;
4. do not hand off after the first fixed defect.

Handoff must state:
- exact #403 head and current base;
- whether implementation changed after `48b039d6`;
- complete findings/corrections, if any;
- full scope actually rechecked;
- local checks actually executed;
- remaining unverified external gates;
- confirmation that external Stage 6 was not activated.

Next after author handoff: Business-Мира performs the full assembled-head whole-feature source/contract review. Only a SOURCE-CLEAN head proceeds to final coordinator runtime and then an independent reviewer who did not author the implementation.
