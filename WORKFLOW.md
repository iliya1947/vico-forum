# WORKFLOW.md — текущее оперативное состояние

## Текущий этап и назначения

- Служебный PR #369, **не merge**. Канонический технический план — PLAN.md.
- Delivery: stacked P0 → P1 → P2 → P3 → P4 → P5, затем merge владельцем и P6.
- **Активно: P5 exact-head execution gates → Мира.** Corrected-head whole-P5 source/blast-radius review PASS; #420 stable exact `a54f8185204e183dba1d430bbb69428e8ee2a8ce`, open findings 0.
- Base P5: feature/ui-progress-preview-p4 exact `cc1e577d867cbd17b30eeb04cb082a0b9a5e5190` (#418).
- P5 scope по PLAN.md: atomic cutover на один build entry, удаление старого parallel Preview* layer и его отдельного поведения, сохранение только нужного controller/raw fixtures/assets/neutral CSS, main-only publication/source metadata и обязательный CI wiring.
- **P5 coordinator PASS не заявлен; P5 HOLD до execution gates.** Corrected-head source review PASS; GitHub CI/acceptance на `a54f8185…` ещё не запускались. Контракт и review evidence — `stages/P5-CUTOVER.md`.

## Принятое основание stack

| Этап | PR / exact head | Статус |
|---|---|---|
| P0 | #373 / b91adfc256dccc5a0179d173d3221fb7d5961c78 | coordinator PASS |
| P1 | #375 / 2d6224010eed6dd55026ee91c061447245ea4909 | coordinator PASS |
| P2 | #385 / 57637a768ce71161289b20c7e088a9e54c19b015 | whole-stage coordinator PASS, B1–B15 завершены |
| P3 | #412 / 8f1e204f4ec4a422e5313037655192782813af47 | coordinator PASS Миры, comment #7360646210 |
| P4 | #418 / cc1e577d867cbd17b30eeb04cb082a0b9a5e5190 | coordinator PASS Миры; CI `47014067566` + browser acceptance `47014075097` SUCCESS |

P3 принят по управляющему [сообщению Миры](https://github.com/iliya1947/vico-forum/pull/369#issuecomment-7360646210); Лёва не проверял результаты GitHub CI. Superseded P2/P3 operational snapshots доступны в Git history этого файла до service commit 61b8b4b и stages/P3-*-CORRECTION.md; они не являются текущим HOLD.

## P5 — активное назначение

- Stable corrected implementation: **#420 exact `a54f8185204e183dba1d430bbb69428e8ee2a8ce`**, base accepted P4 #418 unchanged.
- P5-F01: восстановлен hashed-entry cache key в canonical controller/runtime/codec; старые валидные/build-less URLs читаются и нормализуются к текущему ключу. PLAN §9.1 согласован с current main UI/UX contract. Strict validation и virtual URL boundary сохранены.
- Author self-check corrected head: **47/47 preview unit files, 498/498 tests** (13 codec); typecheck/targeted lint; preview build + exact clean metadata; Chromium **7/7**, responsive EN/320 **3/3**, offline checks **28/28**, zero page errors/unexpected network. Полная corrected-head repository suite и deployed Pages не заявлены.
- **Мира:** source/blast-radius review нового head завершён PASS, open findings 0. Следующий отдельный checkpoint — fresh exact-head `run:ci` + `run:acceptance`; после полного анализа результатов решить P5 PASS/HOLD.
- Подробные source boundaries, red→green evidence и ограничения — [stages/P5-CUTOVER.md](stages/P5-CUTOVER.md), последний раздел. Fold/final whole-feature review/merge/P6 в этот checkpoint не входят.

## Оставшийся маршрут

P4 coordinator PASS → P5 (Лёва: atomic cutover, удаление old parallel preview, main-only publication/source metadata и final CI wiring) → fold stack в первый implementation PR → final author self-check → whole-feature coordinator review Миры → независимая техническая проверка другим назначенным проверяющим, поскольку Лёва участвовал в реализации → merge владельцем → P6 deployed Pages smoke и отдельный documentation closeout.

No production/Stage-6 activation. Служебный #369 никогда не merge.
