Этот файл задаёт рабочие контуры текущего R12 и границы доказательств.

## R12 — Admin, authorization, measures, complaints, Attention и Owner

Проверить весь current product surface:
- Admin indexes/details/search/pagination;
- structure/topic/move/close/reopen/visibility/history;
- roles/grants/assignments/overrides;
- Owner-only writes vs authorized read-only;
- measures restrictions/expiry/appeals;
- complaint submission/queue/priority/activity/review/context/evidence/decision/history/result/appeal/notes/settings;
- Attention Signals/Security;
- unified profile protected sections;
- deactivation;
- Super-admin Overview;
- все текущие monitoring areas;
- scoped/global events/history;
- Infrastructure placeholder как placeholder.

Для каждого защищённого surface: guest/user/privileged/Owner/inactive/restricted/denied cases где применимо.

Exact #373 `9206ffe586479c1149f4409e4222490507a78136`; frozen comparison main `a990bff7d1f41933733c8d6cbcee2d66f7286b6d`. Предыдущие PASS в доказательства не входят. Следующий R13 только после полного сведения R12.

| Кто | Независимый исходный контур |
|---|---|
| Руна | Admin forum index/details/search/paging; structure/topic/move/close/reopen/visibility/history |
| Вереск | Roles/grants/assignments/overrides, Owner-only writes vs authorized reads, protected profile |
| Сито | Measures decisions, restrictions, expiry/appeals, profile |
| Север | Complaint submission→review→decision/result/appeal, queue/priority/activity/context/history/notes/settings. Evidence resource lifecycle отдельно R11 |
| Такт | Attention Signals/Security controls, and Owner deactivation |
| Клён | Owner overview/monitoring areas, event/history, Infrastructure placeholder |
| Искра | Свежий полный route/control census, eligibility coordination, single confirmed-findings ledger, corner cases and consistency across source/preview |

В каждом защищённом контуре связать видимый контроль либо прямой HTTP-only route с фактической операцией, authorization и data outcome. Записать guest, user, allowed privileged, denied/restricted/inactive/Owner где осмысленно. Не создавать exploit, payload, repro, не запускать CI/приложение и не править проверяемый код. R12 в работе, не PASS.

## Fresh exact contour census

`app/routes.ts`: L14–25 holds 12 complaint screens/resources (including protected byte routes already independently reviewed in R11); L33 unified profile, L34 deactivation resource, L35–36 participant measures, L48 administrator settings, L52 Attention, L55–69 fifteen admin indexes/details/actions/resources including both admin measure pages and admin home (hidden byte route R11), L70–86 all 17 Owner pages including 12 monitoring areas, scoped history, global events, Overview/Monitoring and Infrastructure, L87 Authorization. Topic L13 is a shared action host and belongs in crosswalk even though most of it was R10. Do not conflate private links or silent redirect aliases with product features.

Exact UI/control grep baseline (17 production candidates including a non-UI helper; test path excluded):
- `app/admin/forum.tsx`
- `app/admin/message-quick-actions.tsx`
- `app/admin/quick-actions.tsx`
- `app/admin/structure-forms.tsx`
- `app/admin/users.tsx`
- `app/admin/visibility-hide-form.tsx`
- `app/admin/visibility-restore-form.tsx`
- `app/authorization/admin-view.tsx`
- `app/authorization/user-controls.tsx`
- `app/complaints/appeal-review-view.tsx`
- `app/complaints/priority-settings-view.tsx`
- `app/complaints/queue-view.tsx`
- `app/complaints/review-view.tsx`
- `app/complaints/submission-form.tsx`
- `app/measures/routes.server.ts`
- `app/measures/views.tsx`
- `app/routes/complaint-result.tsx`
- `app/super-admin/history-filters.tsx`
Also inspect shared `forum/views.tsx` and `profile-view.tsx` controls, `topic-move-control.tsx`, `resource-download-link.tsx`, component-only bounded pagination and loader-only routes which a form-only grep does not enumerate.

Admin access boundary newly reread: `admin/access.server.ts:7–21` authenticated then exact effective capabilities (different 401/403/503); `admin/forum.server.ts:9–29` and `admin/users.server.ts:10–23` enforce separately and map typed input/unavailable; AP10 is not general arbitrary write permission. Owner `super-admin/access.server.ts:7–20` is current bound identity, not Admin grant or tag, with no-store and private denial before source read expected. Do not mistake new route data for already rendered snapshot protection.

## Initial findings for consolidated qualification (not final)

- Appeal review `routes/complaint-appeal-review.tsx:39–49` selects current appeal by route params but renders a same-ID route component unkeyed; `complaints/appeal-review-view.tsx:36–49,88–110` holds outcome/reasoning/nonce/last ACK across route target navigation. Old draft or feedback can carry to a new target; no submission/repro performed. Related Result/Triage states verify separately; ordinary review keys Case.
- Triage adapter P2 `complaints-state.ts:256,266–278` exposes closed-case read while canonical `db/complaints-repository.ts:132–135` plus `db/complaint-queue-read.ts:6–9` gates open only. P2 queue form controls on that loaded screen then reject closed; qualify alongside typed appeal refusal differences, not generic unauthorized access.
- Owner System/Accounts/Security render loader snapshot without the live owner-id filter used by other scopes (`super-admin-system.tsx:11–31`, `current-loader.server.ts:7–18`, `current-route.tsx:98–153`, contrasted `owner-snapshot.ts:5–16`). Possible already-rendered data stale across same-runtime viewer change, no fresh unauthorized fetch. Check main and group with R6 private snapshot instead of counting twice.
- Evidence/guarded transfers already R11: do not imply approval to perform mutations or normalize defenses based on unused synthetic fixtures. Tests remain sources only.
