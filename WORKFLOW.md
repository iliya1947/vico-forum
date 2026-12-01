Этот файл хранит текущее оперативное состояние задачи и следующий переход.

# Workflow

## Активный этап

**Stage G #411 — HOLD after coordinator runtime pass.** Exact head `6b32c1bcc539e0a23822e76c5956c8b2a01be537` source-review PASS, but coordinator CI/acceptance confirmed two fixture/test blockers: G-F12 parity bigint ordering and G-F13 actual native OAuth token-bucket isolation. G-F01–G-F11 remain source-closed. Stage H blocked.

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
- Coordinator checkpoint G — HOLD on `6b32c1bcc539e0a23822e76c5956c8b2a01be537`: source review PASS; runtime found G-F12–G-F13. CI checks SUCCESS; CI database FAILURE only on G-F12; 10/10 sibling connected/regression acceptance SUCCESS; Forum-control acceptance FAILURE only at G-F13 final token mint.
- По прежнему прямому назначению владельца Stage H и Stage I после соответствующих coordinator PASS выполняет Лёва.
- Служебный PR — #400, ветка `service/chatgpt-forum-control`.

## Состояние

1. Product contract согласован; новый `PLAN.md` прошёл полную проверку Миры: PASS. [Проверка](research/plan-review-mira.md)
2. F-01 закрыт: каждый MCP tool самостоятельно проводит запрос через собственный server/GitHub path и не зависит от другого plugin/connector.
3. Delivery mode — stacked A → I по этапам принятого `PLAN.md`; первый implementation PR — `#399`.
4. Account-specific Site/OAuth/write-approval behavior остаётся обязательным Stage-6 gate. Информация не проверена до разрешённой внешней проверки.
5. Stage A coordinator checkpoint: **PASS**. CI run `46148681007` — success; Forum control local OAuth Chromium acceptance run `46149123687` — success; оба на exact head `ce85db5f4ae7bc33992174cc6ae69b47da0bf2cd`.

## Следующий переход

Лена исправляет **единым correction package G-F12–G-F13** по `stages/G/REVIEW.md`: numeric/identity-stable History/lifecycle ordering in the 13-write parity proof; actual disposable Better Auth `/oauth2/token` bucket isolation for the final-session acceptance boundary without disabling native limiting or weakening final assertions. После полного author source self-check Лена передаёт один новый stable exact head #411. **Лена CI/acceptance не запускает.** После handoff Мира снова выполняет whole-Stage source/blast-radius review; coordinator CI/acceptance разрешены только после source-clean review. Stage H не начинать.

## Независимая финальная проверка

Прямое назначение владельца делает Лёву автором Stage G/H/I. Поэтому прежняя рекомендация `PLAN.md`, где Лёва указан независимым whole-feature reviewer после сборки A–I, больше не может обеспечить независимость проверки. Технический scope PLAN не меняется; отдельный независимый reviewer будет назначен Мирой перед final whole-feature review из агента, не являвшегося автором проверяемого финального head.

## Параллельные AI product-tracks

1. **User AI / Vico Consultant** — U1–U3 coordinator PASS; U4 checkpoint 4 HOLD on exact #414 head `0ab580730ba533fd67085d888e0e262a819fb3cc`. One aggregate correction F01–F04 assigned to Ада. После U4 PASS прямым назначением владельца **U5 и U6 выполняет Business-Лёва**; до PASS U4 они blocked. [U4 review](stages/user-ai/U4-REVIEW.md).
2. **Admin/Moderation AI** — полная product concept proposal подготовлена в `research/admin-moderation-ai-product-concept.md`; ожидает решения владельца.
3. Ни один из этих product-tracks не расширяет Stage A–I ChatGPT-control и его implementation PR.


## User AI — U4 checkpoint 4 HOLD / correction 1

**Самостоятельная задача №2: U4 full coordinator source review + runtime cycle завершены HOLD; F01–F04 переданы Аде одним package.**

- Accepted U3 base: `d4be17cf363587c5fe31dffc5db0d648cebcc983`.
- U4 draft PR #414 reviewed exact head: `0ab580730ba533fd67085d888e0e262a819fb3cc` (43 files / 17 commits).
- Full independent 43-file source review completed before CI.
- U4-F01: no fresh exact persisted-session proof after long retrieval on Consultant/Search-related/Help.
- U4-F02: late Help/Editor authorization/disclosure recheck reuses request-cached `forUser` snapshot.
- U4-F03: Search-related invalidation permanently latches current attempt and does not safely re-arm after blur/visibility/auth invalidation.
- U4-F04: new retrieval route test fails project ESLint on unused callback parameters.
- Main CI `46671671746` #10090: checks FAIL at Lint; downstream Typecheck/Test/Build/Drizzle not reached.
- Dedicated U4 browser `46671682362` PASS; all actually executing connected regression acceptance PASS; active runs 0.
- Same-head database rerun `142731601625` SUCCESS: 125/125 files, 2019/2019 tests; retrieval-index 16/16, retrieval-source 3/3, manifest 77 tables, privileges/provisioning/Worker smokes PASS. Initial unrelated concurrency unhandled error did not reproduce and is not a U4 finding.

### Next

Ада published the aggregate F01–F04 correction and completed the available whole-U4 author source-level re-audit on stable exact #414 head `5d1bb518cc18cbc6e8edd33d7d38c055d38f353f`. **Handoff to Business-Мира; coordinator checkpoint pending on the corrected head.** [Author correction result](stages/user-ai/U4-RESULT.md). Source-level evidence and unexecuted runtime checks are separated there. Previous HOLD applies to the old reviewed head; U4 is not PASS.

CI/acceptance remains Business-Мира responsibility. U5 blocked; #414 no merge; no external provider/production/tasks #1/#3.

### Owner assignment after U4

1. Business-Мира finishes U4 coordinator checkpoint only.
2. After U4 PASS, **U5 and U6 transfer to Business-Лёва**.
3. Ада does not implement U5/U6.
4. Because Business-Лёва will author U5/U6, the previously planned independent final User AI review by Лёва is no longer independent; another reviewer must be assigned before final whole-feature acceptance.
5. Technical U5/U6 scope and external rollout authorization gates remain unchanged.

**Информация не проверена:** actual production `vico_forum_migrator` first-time pgvector extension capability; remains U6 prerequisite.


## Зафиксированные три направления AI-блока

По прямому уточнению владельца три направления из #300 ведутся как отдельные задачи:

1. **ChatGPT-control** — управление Vico Forum владельцем из обычного ChatGPT; текущая активная реализация #399.
2. **User AI** — встроенный пользовательский консультант/навигация по форуму; product concept согласован отдельно.
3. **Admin/Moderation AI** — отдельная активная product-задача; исходный scope широкий: определить практически полезные встроенные AI-функции для администрации/модерации, не ограничиваясь прежними примерами. Первый шаг — factual workload map — завершён.

User AI ведётся отдельной Business-Мирой как самостоятельная задача №2; план Лёвы принят, stacked U1 → U6 выбран; U1–U3 приняты, U4 #414 correction F01–F04 передан Business-Мире для повторного coordinator checkpoint; PASS ещё не получен. Общий смешанный embedded-AI technical planning не возобновляется. Admin/Moderation AI остаётся отдельной задачей №3. ChatGPT-control ведётся текущей Мирой отдельно.


## Admin/Moderation AI — product concept

Product discovery завершён до полной концепции-предложения Миры: `research/admin-moderation-ai-product-concept.md`.

Модель: advisory Vico Staff AI = Radar + Context Assistant. Рекомендуемый минимальный release scope: Public Safety Radar, Complaint/Appeal Brief, Admin/Owner Analyst; Related/Placement Helper включается при наличии общего лёгкого retrieval foundation. AI не получает write authority, protected/private data ограничены отдельными tiers, generative staff functions on-demand, paid fallback отсутствует.

Статус: **ожидает решения владельца по концепции**. Technical planning и implementation не начинать до принятия product concept.
