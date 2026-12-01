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

## G-F05 — current correction assignment

Coordinator checkpoint exact head `4873f2cbb940940ce27bf2594a70d2ac8fc2e29b`:
- G-F01–G-F04 — CLOSED;
- Main CI и все 11 applicable regression acceptance — SUCCESS;
- targeted Forum-control `46558071665` — FAILURE на двух одинаковых attempts;
- G-F05 — OPEN.

Обе targeted attempts проходят Stage-G authorization/settings/measures/appeals markers и затем детерминированно падают в lifecycle segment. Exact tracing показывает: web lifecycle route выполнен; Forum-control `deactivate_account` inspection/preparation/write выполнены; replay alias выполнен без redispatch; `read_owner_user_private_profile` — четвёртая published request/receipt pair и завершена `read-ok`; public-profile request уже не достигается. Failure находится между получением private profile и следующим public read — в lifecycle parity assertions. Sanitized driver не раскрывает, какое конкретно сравнение не совпало. Production/domain defect пока не доказан.

В одном bounded cycle:
- локально локализовать failure безопасными fixed subphase diagnostics без private values;
- установить причину до изменения production/domain code;
- исправить только подтверждённую причину;
- добавить regression coverage;
- сохранить canonical web/native/replay/history/privacy boundaries;
- добиться прохождения private lifecycle parity, public deleted identity/retained content и последующих Stage-G/session checks.

После полного source-level self-check передать Мире новый stable exact #411 head. CI/acceptance не запускать и не анализировать. Stage H не начинать.

## Superseding G-F05 assignment — confirmed root cause + exhaustive scope

Предыдущий diagnostic-only handoff заменён.

Confirmed blocker: `read_owner_user_private_profile` self-stales на final protected-read delivery. Первый canonical read сохраняет `observedAt`; после GitHub publication ingress повторяет canonical read и exact-сравнивает всю projection; второй `observedAt` новый, поэтому unchanged private profile возвращается как `stale/projection-changed`. Lifecycle command defect этим не подтверждён.

Мира после этого завершила remaining-scope audit, а не остановилась на первом finding: все 13 account writes, Stage-G changed files/reverse consumers и недостигнутый session tail проверены. Других confirmed current-Stage-G defects на `4873f2cbb940940ce27bf2594a70d2ac8fc2e29b` не найдено. Exact-head DB evidence: forum-control OAuth 7/7 PASS, Stage-G DB 13/13 PASS; Main CI + 11 other acceptance SUCCESS.

Correction:
- исправить volatile-observation vs meaningful-projection freshness semantics минимально;
- не ослаблять detection реальных lifecycle/session/history изменений;
- не менять lifecycle domain command без нового evidence;
- regression должен доказать successive private-profile reads с разным observation time;
- connected suite после handoff должен пройти lifecycle/retention marker и original-session-termination marker.

После полного source-level self-check передать один stable exact head Мире. CI/acceptance не запускать и не анализировать.
