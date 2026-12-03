# WORKFLOW.md — текущее оперативное состояние

## Активное назначение

- Служебный PR #369, **не merge**. Канонический технический план — PLAN.md.
- **Марк: independent whole-feature review** финального [#373](https://github.com/iliya1947/vico-forum/pull/373), implementation exact **`e5159bc6a460da04813ba8ed52717d9a05602ca9`**.
- Назначение независимое: Марк не участвовал в P0–P5, corrections или final fold этой задачи. Лена/Лира/Лёва для этого gate не подходят из-за участия в реализации. Предыдущее назначение Ады отменено прямым решением разработчика до начала её review.
- Scope — весь финальный whole-feature результат #373 против актуального проекта/Stage/source-of-truth и технического PLAN #369. Проверка не ограничивается P4/P5 или последними correction-файлами.
- Не использовать выводы Миры/Лёвы как доказательство корректности. Предыдущие coordinator/author материалы допустимы только как навигация/evidence, существенные выводы должны быть проверены независимо.
- Implementation head frozen. Марк не исправляет найденные дефекты, не меняет #373 и не запускает GitHub CI/acceptance. Все подтверждённые current-task findings после полного прохода передаются одним пакетом; итог — independent PASS либо HOLD на том же exact head.
- Coordinator cycle уже завершён; owner merge и P6 запрещены до independent PASS.

## Принятые bounded checkpoints (архивные stage heads)

| Stage | PR / accepted exact head | Статус |
|---|---|---|
| P0 | #373 / b91adfc256dccc5a0179d173d3221fb7d5961c78 | coordinator PASS; #373 теперь final combined PR |
| P1 | #375 / 2d6224010eed6dd55026ee91c061447245ea4909 | coordinator PASS; superseded by #373 |
| P2 | #385 / 57637a768ce71161289b20c7e088a9e54c19b015 | whole-stage coordinator PASS; superseded by #373 |
| P3 | #412 / 8f1e204f4ec4a422e5313037655192782813af47 | coordinator PASS; superseded by #373 |
| P4 | #418 / cc1e577d867cbd17b30eeb04cb082a0b9a5e5190 | coordinator PASS; superseded by #373 |
| P5 | #420 / a54f8185204e183dba1d430bbb69428e8ee2a8ce | coordinator PASS Миры (comment 7367012481); superseded by #373 |

Intermediate PRs closed automatically by GitHub as their accepted heads entered the first-PR feature branch; merged markers refer to that feature branch, **not main**. Titles/descriptions updated as superseded; branches/commits retained. #373 remains open/draft; owner merge not performed.

## Final author handoff

Подробное evidence/команды/source-integrity и ограничения — [stages/FINAL-ASSEMBLY.md](stages/FINAL-ASSEMBLY.md).

- Exact assembled head: full unit **298 files / 3832 tests PASS**, lint 0 errors/1 inherited warning, full typecheck, **185 offline tests PASS**, migration history/Drizzle parity PASS (0 new migrations).
- Production/P0/P1/canonical builds + exact clean provenance PASS. P0 real-route proof, P1 **87 modules**, canonical Chromium **7/7**, fresh isolated anti-drift (**0 preview edits**) PASS; zero page errors/unexpected network.
- **Full responsive engineering matrix: 238/240 PASS, 2 FAIL**, zero page errors/blocked requests. RU privileged header at 703/704px after long-name DOM stress overflows viewport. Both cases independently reproduced on unchanged main with identical control bounds; Header/layout CSS not changed by this feature. Recorded existing shared UI/UX observation for Mira's classification/transfer, not silently fixed or reported as green.
- Node local 24.19.0 vs project 24.21.0; local PostgreSQL integration/deployed/provider/owner visual acceptance not claimed.

## Следующий шаг и оставшийся маршрут

Whole-feature coordinator cycle is **PASS** on #373 exact `e5159bc6…`. **Active next gate: Mark independent whole-feature review of the same exact implementation head.** После independent PASS → owner merge → P6 actual deployed Pages/source-SHA smoke and separate documentation closeout.

No production/Stage-6 activation. Служебный #369 никогда не merge. Final independent reviewer cannot be Leva (P4/P5 author and assembler).
