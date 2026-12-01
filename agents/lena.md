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

## G-F06 — current bounded correction / diagnostic assignment

Exact head under review: `3dfcc6c393a336e600b2c59ea9c64eb217688660`.

G-F05 runtime CLOSED: both targeted attempts reach
`stage-g-native-account-lifecycle-web-parity-retention`.

Remaining deterministic failure is only after that marker and before
`original-session-termination`. Мира reviewed the whole remaining tail:

1. final genuine OAuth mint;
2. canonical Better Auth `POST /api/auth/sign-out`;
3. old access-token MCP denial;
4. replacement Owner login without revival;
5. old refresh-token rejection;
6. no external network.

Existing `forum-control-oauth.test.ts` post-session-deletion test uses direct SQL delete and therefore
does not test the failing canonical sign-out boundary.

One bounded cycle:
- add sanitized fixed markers for **all six** subphases;
- add real-PG regression using genuine OAuth grant + actual runtime `/sign-out`, not SQL delete;
- prove old access denial, replacement-session non-substitution and old refresh rejection in that regression;
- establish the first failing boundary before production change;
- if production sign-out integration is proven broken, fix only that confirmed seam; otherwise fix only the
  confirmed fixture/driver cause;
- continue through the rest of the tail in the same self-check instead of handing off after the first repaired assertion;
- preserve no-secret diagnostics, same-origin/no-external guard, original-session binding and accepted F/G-F01–F05 behavior.

After full Stage-G source-level self-check, hand off one stable exact #411 head to Мира.
Do not run/analyze CI or acceptance. Stage H remains blocked.
