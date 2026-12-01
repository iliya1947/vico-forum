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

## G-F04 — current correction assignment

Coordinator checkpoint correction head `c17adb3594856bdba4450120cf007ab9db8f2b04`:
- G-F01/G-F02/G-F03 — CLOSED;
- Main CI и все applicable regression acceptance — SUCCESS;
- targeted Forum-control — FAILURE на двух attempts;
- G-F04 — OPEN.

Причина G-F04 установлена по exact source/runtime evidence: `tests/browser/forum-control/worker-entry.ts` обслуживает fixture auth/MCP/forum-control endpoints, а любой иной non-GET request возвращает 405. Stage-G driver при этом начинает web parity с `POST /en/admin/authorization`, поэтому canonical web writer недостижим через текущую fixture surface.

Исправить local acceptance fixture/routing boundary так, чтобы Stage-G authorization, registration, measures/appeals и lifecycle POSTs проходили через существующие canonical application HTTP routes/writers. Не имитировать web success, не заменять route вызовом domain service, не менять production/domain код без отдельного доказанного defect. Сохранить private GitHub/OAuth/MCP fixture seams и external-network guard.

После исправления выполнить полный source-level self-check всего Stage G/reverse consumers и передать Мире один новый stable exact #411 head. CI/acceptance не запускать и не анализировать. Stage H не начинать.

