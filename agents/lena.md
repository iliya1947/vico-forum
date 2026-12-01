Этот файл хранит персональную рабочую память Лены по задаче ChatGPT-control.

# Лена — текущее назначение

1. Stage F #409 завершён и принят Мирой: PASS на exact head `e0a022f7acd07aeefc3d632a135e530fa32b4b11`.
2. Исходную реализацию Stage G #411 выполнил Лёва; coordinator checkpoint Миры на exact head `85981e283e268b3ac3622a259ea28136e7fc540a` — **HOLD**.
3. По новой прямой команде владельца **Лена выполняет correction Stage G #411: G-F01/G-F02/G-F03 одним bounded package**. Лёва эти исправления не выполняет.
4. Полный источник требований correction — [stages/G/REVIEW.md](../stages/G/REVIEW.md).
5. После исправлений Лена выполняет полный source-level self-check всего Stage G и reverse consumers и передаёт Мире один новый stable exact head через #400.
6. CI/acceptance Лена не запускает и не анализирует; повторный exact-head coordinator checkpoint и применимые проверки выполняет Мира.
7. Stage H не начинать до PASS G. После PASS G Stage H и затем Stage I остаются назначенными Лёве по прежней прямой команде владельца.

## Correction scope

### G-F01 — authorization → measure causal dependency

Исправить task dependency semantics так, чтобы:
- compound role-level authorization write → measure получал корректный causal predecessor;
- bulk authorization write + зависимая measure goal не считались independent;
- независимые measure goals оставались допустимыми.

Не достаточно механически добавить общий `authorization` dependency всем measure steps, если это ломает independent measure bulk. Добавить regression coverage для compound, bulk и independent measure goals.

### G-F02 — publication-sensitive local acceptance observation

Исправить только local Forum-control acceptance driver:
- publication-sensitive request/task status reads boundedly ждут observable receipt state по elapsed deadline;
- повторяются только read-only status/task reads;
- write dispatch не повторяется;
- timeout остаётся failure;
- intentional pending/denied/skipped cases не маскируются;
- production transport/domain implementation по этому finding не менять.

### G-F03 — occupied custom-role slug classification

Сохранить при initial inspection current conflict `role-slug-in-use` для уже занятого custom-role slug вместо generic `stale/account-command-baseline-changed`, при этом настоящая post-preparation race остаётся fail-closed. Добавить regression coverage и сохранить parity с canonical web writer.

## Stage G #411 correction — handed off

Owner-directed correction G-F01/G-F02/G-F03 completed at stable exact head `c17adb3594856bdba4450120cf007ab9db8f2b04`, accepted F unchanged. Shared dependency conflict predicate treats authz read/write as dependent, read/read as independent; locked occupied-slug race remains stale, initial occupied slug conflict restored; local publication reads await exact pending publication states only. DB/browser regression source added. [Correction and review evidence](../stages/G/CORRECTION.md). CI/acceptance not run or analyzed. Мира owns next checkpoint; H/I remain Лёва's assignment after PASS.

## G-F04 — correction handed off

Stable exact #411 head `4873f2cbb940940ce27bf2594a70d2ac8fc2e29b`. Local fixture delegates five Stage G web POST route families to existing canonical createApplication with real browser session, fixture Owner binding, disposable web/localization DB guard and disabled mail. Remaining Stage G implementation/driver and accepted F unchanged. [Correction evidence](../stages/G/CORRECTION.md). Build and connected runtime not verified by author; Мира owns checkpoint. Stage H blocked until PASS.

## G-F05 — correction handed off

Stable exact #411 head `3dfcc6c393a336e600b2c59ea9c64eb217688660`. Private-profile freshness comparison excludes only its top-level observation clock, retains all meaningful projection fields and exact equality for other tools. Real PostgreSQL regression source covers successive observations, session creation/expiry, History, native deactivation/retention and privacy/denial. [Correction evidence](../stages/G/CORRECTION.md). Unrelated source and accepted F unchanged. Compilation/DB/connected runtime not verified by author; Мира owns next complete checkpoint. H/I remain assigned to Лёва after PASS.

## G-F06 — diagnostic handoff

Stable exact #411 head `21ac81d6dd5b14e8cc993e3bdcba73e946ec010e`. Full final-tail and pinned Better Auth source traced; first failing runtime phase not established. Two test files only: safe markers across all six browser phases, stricter final refresh invalid_grant and actual native sign-out PostgreSQL regression (persisted original-session deletion, old access, distinct replacement session, old refresh). Existing SQL-delete regression retained. No speculative production or fixture mutation. [Evidence](../stages/G/CORRECTION.md). G-F06 remains OPEN; Мира owns exact-head verification and evidence-based return if necessary. Stage H blocked.

## G-F06 — confirmed correction handed off

Stable exact #411 head `90b50e87ab55c6a9fc3144620eedb4c6fd7e3822`. Confirmed local shared token-bucket exhaustion, corrected by an opt-in reset of the exact disposable token key together with existing introspection reset only at final-session scenario entry. Default 74 earlier resets remain introspection-only. Native limiter enabled; production and final-session markers/assertions unchanged. All six final subphases source-checked, previous unchanged Stage G review retained. [Correction evidence](../stages/G/CORRECTION.md). Runtime not verified by author. Мира owns full checkpoint; Stage H blocked pending PASS G.

## Current G-F07–G-F11 correction — WIP, supersedes earlier handoffs

Exact head `9e493e8377092b6d811bb84fe08f4145d15753af` on #411, F base unchanged. All five implementation blocks G-F07–G-F11 added, not coordinator-closed. [Correction evidence](../stages/G/CORRECTION.md). G-F10 typed created-result references remain grant/task/receipt/History-bound. G-F11 twin-schema native web-writer parity regression covers all 13 writes, seven no-op variants and four retained AP-10 operations, with separate actual web form coverage in connected browser source. Remaining F08 form normalization and retained-target applicability implemented; frozen active state remains CAS. Next explicit continuation: full cumulative Stage G author source self-check against current contracts, all changed files and reverse consumers, regression/fixture/schema/type contracts and browser budgets; fix confirmed defects and hand off one stable exact head. Compilation/runtime not verified. No CI/acceptance by Lena; no handoff before complete self-check. H/I remain Leva after G PASS.
