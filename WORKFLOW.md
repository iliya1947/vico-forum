Этот файл хранит текущее оперативное состояние задачи и следующий переход.

# Workflow

## Активный этап

**Final correction #399 — Лена, M-01–M-07 aggregate cycle.** Независимый review Марка HOLD и верификация Миры подтвердили 7/7 current-task defects на исходном head `8dc33a0dba0b75d10dc712795b564361149f5ad8`. Лена исправляет весь пакет одним циклом в существующем #399; partial handoff запрещён. [Correction package](stages/FINAL-CORRECTION.md). Intermediate candidate `19db959cd23762d6181ac6cc8bfe1e31a5fd8165`: M-01/M-02/M-03/M-04/M-05 source corrections and regression scenarios added; M-06/M-07 and final author audit pending; [Lena WIP](agents/lena.md). No handoff.

## Назначение

- Координатор — Мира.
- Автор принятого технического плана — Лёва.
- Stage B завершила Лена (GPT-6.2); coordinator checkpoint — PASS.
- Stage C реализовал Лёва; coordinator checkpoint Миры — PASS.
- Stage A / финально собираемый первый PR — #399, ветка `feature/chatgpt-forum-control`.
- Stage B implementation PR — #402, ветка `feature/chatgpt-forum-control-stage-b`, base `feature/chatgpt-forum-control`.
- Stage C implementation PR — #405, ветка `feature/chatgpt-forum-control-stage-c`, base `feature/chatgpt-forum-control-stage-b`.
- Stage D implementation PR — #407, ветка `feature/chatgpt-forum-control-stage-d`, base `feature/chatgpt-forum-control-stage-c`; coordinator PASS на `28aba9411c47839258048fad5cec0ec25027ceed`.
- Stage E implementation PR — #408, ветка `feature/chatgpt-forum-control-stage-e`, base `feature/chatgpt-forum-control-stage-d`; coordinator PASS на `fe951abdf97ac5b55fee0f9c0acc8ecf8037219f`.
- Stage F implementation PR — #409, ветка `feature/chatgpt-forum-control-stage-f`, base `feature/chatgpt-forum-control-stage-e`; coordinator PASS на `e0a022f7acd07aeefc3d632a135e530fa32b4b11`.
- Stage G implementation PR — #411, ветка `feature/chatgpt-forum-control-stage-g`, base `feature/chatgpt-forum-control-stage-f`; setup head `adcb94ac63a9554425822c4e10bda9fb6e6f01a7`.
- Исходную реализацию Stage G выполнил Лёва; handoff exact head `85981e283e268b3ac3622a259ea28136e7fc540a`.
- Coordinator checkpoint G — **PASS** on `0fb128d554cd22b95ef0f33f71f1a162f4030c97`: exhaustive source review clean; CI `46720509588` SUCCESS; Forum-control acceptance `46720508680` SUCCESS; all 10 sibling connected/regression acceptance SUCCESS. G-F01–G-F13 closed.
- Stage H implementation PR — #415, ветка `feature/chatgpt-forum-control-stage-h`, base `feature/chatgpt-forum-control-stage-g`; author handoff head `98b97bf8cb3b9d659f15ce9f72f9e90bf469c36c`.
- Исходную реализацию Stage H выполнил Лёва, correction — Лена; coordinator PASS H на `e959a7a1c6a97ac24cbb9c11e0159d1445244bb9`.
- Stage I — #417, `feature/chatgpt-forum-control-stage-i`, base H; автор Лёва; coordinator PASS на `9c7f898b5aaeb8f0b4c881d0357257cc45e689ce`.
- Служебный PR — #400, ветка `service/chatgpt-forum-control`.

## Состояние

1. Product contract согласован; новый `PLAN.md` прошёл полную проверку Миры: PASS. [Проверка](research/plan-review-mira.md)
2. F-01 закрыт: каждый MCP tool самостоятельно проводит запрос через собственный server/GitHub path и не зависит от другого plugin/connector.
3. Delivery mode — stacked A → I по этапам принятого `PLAN.md`; первый implementation PR — `#399`.
4. Account-specific Site/OAuth/write-approval behavior остаётся обязательным Stage-6 gate. Информация не проверена до разрешённой внешней проверки.
5. Stage A coordinator checkpoint: **PASS**. CI run `46148681007` — success; Forum control local OAuth Chromium acceptance run `46149123687` — success; оба на exact head `ce85db5f4ae7bc33992174cc6ae69b47da0bf2cd`.
6. Stage I coordinator checkpoint: **PASS** на exact head `9c7f898b5aaeb8f0b4c881d0357257cc45e689ce`. Main CI `46957673938` — SUCCESS; Forum-control same-head rerun job `143742974312` — SUCCESS; все 12 фактически запущенных sibling acceptance — SUCCESS. Первый Forum-control attempt не воспроизвёлся; его точная нижележащая причина secret-safe harness не раскрывает.

## Следующий переход

Разработчик активирует **Лену**. После полного M-01–M-07 correction и author self-check Лена возвращает один stable exact #399 head Мире. Мира затем повторяет source review всего correction/blast radius; CI/acceptance до source-clean нового head не запускать. После coordinator PASS тот же head повторно проверяет Марк.

## Независимая финальная проверка

Прямое назначение владельца делает Лёву автором Stage G/H/I. Поэтому прежняя рекомендация `PLAN.md`, где Лёва указан независимым whole-feature reviewer после сборки A–I, больше не может обеспечить независимость проверки. Технический scope PLAN не меняется; отдельный независимый reviewer будет назначен Мирой перед final whole-feature review из агента, не являвшегося автором проверяемого финального head.

## Параллельные AI product-tracks

1. **User AI / Vico Consultant** — U1–U4 accepted. U5 checkpoint 3 **HOLD** on exact #416 head `b13dd259b555bdff5b046df9b581889d941aa5af`. F07–F09 remain one unresolved aggregate correction. Ада produced detached WIP candidate `38d876511fc1b824011a72ee058246abd9f94672` but cannot complete the required F09 repository-local runtime diagnosis in her permitted environment. Per AGENTS.md §9, **technical escalation is assigned to Business-Лёва for the complete F07–F09 cycle** from that candidate; #416 remains on the reviewed old head and is not a handoff. No diagnostic CI/acceptance. U6 blocked. [U5 review](stages/user-ai/U5-REVIEW.md).
2. **Admin/Moderation AI** — полная product concept proposal подготовлена в `research/admin-moderation-ai-product-concept.md`; ожидает решения владельца.
3. Ни один из этих product-tracks не расширяет Stage A–I ChatGPT-control и его implementation PR.


## User AI — U5 checkpoint 3 HOLD / correction 3

- Implementation draft [#416](https://github.com/iliya1947/vico-forum/pull/416), reviewed stable exact head `b13dd259b555bdff5b046df9b581889d941aa5af`; accepted U4 base `f93a602df6634285ab4960151f4fba09e72888cb`.
- Business-Мира repeated the full source/contract checkpoint. F04–F06 are source-closed, but source continuation confirmed **F07**: known-settled retryable document work is permanently deduped instead of performing the planned bounded retry.
- Coordinator CI #10122: database **126/126 files / 2090/2090 tests PASS**; `checks` **FAIL** at lint due **F08** in `workers-ai.server.ts`, so Typecheck/Test/Build/UI-preview/metadata/parity tail did not execute.
- Dedicated U5 connected acceptance run #2 and its exact-head rerun both **FAIL** at the first positive grounded UI POST response wait (`check.py:199`), **F09**. Exact sub-cause is not exposed by the current sanitized fixture; correction must add bounded phase diagnostics and fix the actual Workerd/browser boundary, not increase timeout.
- Active aggregate correction is now a **technical escalation to Business-Лёва — F07–F09 in one cycle**, starting from detached candidate `38d876511fc1b824011a72ee058246abd9f94672`. This is not coordinator acceptance and not a partial handoff. Лёва must establish the actual F09 runtime boundary in a permitted repository-local runtime, finish F07/F08/F09 together, then perform the whole U1–U5 author self-check and return one stable exact #416 head.

### Ада — correction 3 work in progress (2026-12-02)

- Detached candidate `38d876511fc1b824011a72ee058246abd9f94672`, tree `d843ceb85ca67e1fa130ed9100ca4faa40f19c5d`: three commits / 16 changed paths from checkpoint-3 HOLD. #416 remains at `b13dd259b555bdff5b046df9b581889d941aa5af`; no handoff/acceptance/merge.
- F07 source correction: separate per-index-claim attempt (claim token) from stable HMAC document-generation scope; under the existing account lock, any unresolved attempt in that scope blocks a later claim, same attempt still deduped, distinct due claim after confirmed settlement can reserve once. Index backoff/three-attempt bound and source lease unchanged; no refund, no same-request physical retry. Added nullable hashed document_key plus check in the unmerged U5 schema, SQL, snapshot and manifest; semantic reversal confirms no other snapshot/manifest changes. Manifest check hash derived from the expected PostgreSQL deparse and compared with the existing simple-key hash format; actual catalog parity unverified. Unit and real-PG regressions for known failure→ready, unknown→defer→settled retry, duplicate and exhaustion. Exact extracted reserve and key-selection checks 22/22 with synthetic transaction/identity seams; not real PG. F08 removed redundant vector initialization; pinned lint not run.
- F09: added bounded same-origin request/requestfailed/response phases, real enabled-button and context checks, privacy-safe DOM booleans, Worker/mock phase markers and allowlisted failure tail; Node fixture RPC stdout kept free of phase logs. First positive topic document now follows accepted U2 network-idle + actual foreground readiness, without longer POST timeout or changes to production focus/auth logic. Source comparison shows readiness mismatch, **not proof of the actual failure sub-cause**. Runtime diagnosis, actual boundary fix and full connected matrix remain open.
- Local toolchain rechecked: Node/tsc present; no pnpm/dependencies, PG or DNS for GitHub/npm. Pinned lint/typecheck/build, real PG regression, built Workerd/Chromium diagnostic execution remain unavailable. **No CI/acceptance launched or analyzed by Ада.** Author source re-audit was incomplete at escalation; the continuation is now assigned to Business-Лёва below. Need a permitted runtime path for F09 diagnosis, not a longer timeout or another source-only assertion.

- 03.12 author continuation on same detached candidate: completed reverse-consumer census of all 39 cumulative changed TS/TSX/MJS paths for ProviderReservation, RetrievalDocumentContext, reserve/embed and document_key references (47 total U5 paths / 30 commits against U4); no missed mandatory attempt/documentKey migration found within that census. Recomputed manifest check SHA-256 locally (`59d7e080c8d4dd9a4ff567a9d9f746abfcca98e7712211ea13d5ad344a3a446e` for the predicted PG expression), cross-checked exact format against both existing single-key hashes; actual PG catalog still unverified. Privileges are table-level, no column-grant delta needed. Exact extracted F08 queryEmbedding method (914 chars/FNV c16229c6) compiled under local TypeScript 5.8.3 strict and passed 18/18 isolated Node 22 assertions with explicit call/normalization/settlement seams; project TS 5.9.3 / ESLint 10.10 still unverified. Exact extracted F09 submit helper (2697 chars/FNV 59a381e1) passed three real local Chromium 144 / Playwright 1.57 static-DOM tests (disabled Send, no dispatched request, missing context; bounded phase output excludes private canary). Attempt to execute actual HTTP route probe failed at browser navigation with ERR_BLOCKED_BY_ADMINISTRATOR; no attempt to bypass environment restriction. No repository checkout, DNS to GitHub/npm, pnpm/dependencies, Workerd or PG available. This establishes the local blocker, not the original F09 sub-cause. Main AGENTS.md explicitly forbids CI/acceptance for unfinished diagnosis; no diagnostic CI request or partial handoff. Candidate unchanged. Further complete F09 author diagnosis requires permitted repository-local full runtime; no source-only correction claim.

### Technical escalation — resolved by Business-Мира (03.12.2026)

- Ада's blocker is confirmed: her environment cannot execute the repository-local Workerd/PostgreSQL/connected path required to establish F09's actual failing boundary; available GitHub Actions are coordinator CI/acceptance gates and must not be used as a diagnostic substitute.
- Per AGENTS.md §9, **Business-Лёва is assigned the complete U5 correction-3 technical escalation F07–F09**. The aggregate package remains indivisible; this does not reopen U6 or authorize production/provider activation.
- Starting context: detached candidate `38d876511fc1b824011a72ee058246abd9f94672` (3 commits / 16 changed paths from checkpoint-3 head). Candidate contains F07/F08 source work and privacy-safe F09 diagnostics/readiness changes, but **F09 is not closed** and the candidate is not a handoff.
- Лёва must use a permitted repository-local runtime to establish the first positive Consultant POST boundary, fix the demonstrated cause without merely increasing timeout, run the complete F03 connected matrix locally where available, re-audit the entire U1–U5 result and F07–F09 blast radius, and only then publish one stable exact #416 head for Business-Мира.
- #416 remains HOLD at `b13dd259b555bdff5b046df9b581889d941aa5af` until the complete technical-escalation handoff. Coordinator CI/acceptance remains prohibited before the new source-clean handoff.

- Business-Мира then repeats the full exact-head source checkpoint; only source-clean head is eligible for a fresh coordinator CI/database/U5 connected run. **U6 blocked until U5 PASS.**


External provider/production activation remains forbidden without the separate U6/owner gate. Tasks #1/#3 remain separate.

**Информация не проверена:** live Cloudflare account Free/Paid state and remaining allowance, production pgvector/migrator privileges, real provider latency/quality/token framing and deployed-resource behavior.


## Зафиксированные три направления AI-блока

По прямому уточнению владельца три направления из #300 ведутся как отдельные задачи:

1. **ChatGPT-control** — управление Vico Forum владельцем из обычного ChatGPT; текущая активная реализация #399.
2. **User AI** — встроенный пользовательский консультант/навигация по форуму; product concept согласован отдельно.
3. **Admin/Moderation AI** — отдельная активная product-задача; исходный scope широкий: определить практически полезные встроенные AI-функции для администрации/модерации, не ограничиваясь прежними примерами. Первый шаг — factual workload map — завершён.

User AI: U5 #416 checkpoint 3 HOLD on `b13dd259b555bdff5b046df9b581889d941aa5af`; active aggregate F07–F09 is now a technical escalation to Business-Лёва from detached candidate `38d876511fc1b824011a72ee058246abd9f94672`; U6 blocked. Общий смешанный embedded-AI planning не возобновляется. Admin/Moderation AI и ChatGPT-control остаются отдельными задачами.


## Admin/Moderation AI — product concept

Product discovery завершён до полной концепции-предложения Миры: `research/admin-moderation-ai-product-concept.md`.

Модель: advisory Vico Staff AI = Radar + Context Assistant. Рекомендуемый минимальный release scope: Public Safety Radar, Complaint/Appeal Brief, Admin/Owner Analyst; Related/Placement Helper включается при наличии общего лёгкого retrieval foundation. AI не получает write authority, protected/private data ограничены отдельными tiers, generative staff functions on-demand, paid fallback отсутствует.

Статус: **ожидает решения владельца по концепции**. Technical planning и implementation не начинать до принятия product concept.
