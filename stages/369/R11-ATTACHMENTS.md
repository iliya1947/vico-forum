Этот файл определяет рабочие контуры R11 и границы доказательств по вложениям и native resources.

# R11 — рабочая карта

Exact #373 `9206ffe586479c1149f4409e4222490507a78136`. Источник: план #369, [R3 census](R3-ROUTES.md), исходники exact head; заново проверяем поведение и ownership. Ничего не запускаем и не меняем в проверяемом PR.

| Контур | Проверка |
|---|---|
| Upload | Canonical route, validation, draft/published identities, progress/error/cancel/remove, action/reopen/edit and pending outcomes |
| Public reads | Download/inline/text, image/filename/MIME/range behavior; actual dispatch and typed/native response conversion |
| Private reads | Hidden attachments, complaint evidence/reports and protected downloads; check allow/deny boundaries defensively, no exploitation |
| UI ownership | Editor/post/admin consumer mapping; detach/change visibility, edit/hide/remove/failure and preview presentation |
| URL lifetime | Reference kind × mode × consumer count × lifecycle transition. Active consumer stays valid, last consumer removed releases. Include replace/async generation and reset/dispose |
| Completeness | Match every actual native resource in full R3 route census, cross-check production vs Pages, keep existing R4–R6 findings distinct and browser-only gaps explicit |

Сведённая матрица и границы — в [результате R11](R11-RESULT.md). Browser/test/CI not run.

## Resource coverage cross-check

Fresh reads bind all 15 exact componentless HTTP modules to source outcomes; this is dispatch/source census, not acceptance or completion of R11:

| Exact module under app/routes | Primary contract and line |
|---|---|
| auth-api | L10–14 delegates all loader/action requests to typed auth context; R9 for operation details |
| attachment-upload | L139/155 canonical loader/action; pending upload matrix |
| attachment-download | L27–96 canonical read and bytes; pending representation/Range qualification |
| api | L1–7 deliberately fixed 404 loader/action, not an application stub substitution |
| complaint-submit | L22–81 POST-only, same-origin, bounded body, typed receipt/errors incl retry; R12 for complaint policies |
| complaint-activity | L7–14 mutation only, native null-body 204 |
| complaint-appeal-context | L9–24 exact case/appeal/post scope, typed private data with direction |
| complaint-appeal-evidence | L8+ private bytes, exact case/appeal/evidence binding |
| complaint-review-context | L10–22 typed private authorized post context, direction |
| complaint-review-evidence | L15+ private bytes, exact review case/attachment binding |
| owner-deactivate | L74–94 Owner-only POST, origin and target/actor checks, branded JSON response; R12 for lifecycle |
| presence | L12–32 mutation-only, native null-body 204; R10 for heartbeat |
| mentions | L14–27 actor required, bounded query, JSON/cache behavior |
| admin-forum-destinations | L6–16 typed inline read/no-store and structured errors |
| admin-forum-hidden-attachment | L18–46 current admin visibility boundary and exact hidden topic/post/asset; same delivery helper |

Generic dispatch rechecked against `p0/resource-transport.ts:129–166`: actual StaticHandler routeId + fresh context and outer middleware; preserve actual Responses, wrap typed data, explicit HEAD removes body after result. No separate R11 claim that generic fallback is safe; R4/R5 negatives still stand. The three loader-only navigation aliases in R3 are not byte or JSON routes. 

### Confirmed Object URL observation, issue numbering pending consolidation

`p0/attachment-urls.ts:61–73,82–112` caches blobs by reference×mode; real committed draft leases make that per-mode refcount symmetric after last consumer unmount; mounted two-consumer test source covers one versus last. Shared `forum/attachment-url.tsx:79–95` opts into this only for draft. Published URLs do not have an equivalent committed consumer/retirement path; replacing a retained published reference in an edit (`editor-attachments.tsx:178–207,287–295`; `p2/attachment-state.ts:84–110,118–152`) causes new resolution to reject it, but existing cache entry is not retired until total registry disposal. Applies to changed membership and no remaining consumer, not merely an intentional reuse of unchanged published files; no assertion of unauthorized access. Confirm direct-call and transient lease variants with the other owners before finishing the matrix.

### Protected asset observation

Hidden admin read contract is independently validated from route through authorization and data projection and shares protected read delivery. No active hidden attachment native DOM link identified so far; do not credit source endpoint as visible functionality. Ordinary public/download eligibility, hidden route fixture representation, evidence integrity, and actual client acquire/release transition coverage are separate.
