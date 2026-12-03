# WORKFLOW.md — текущее оперативное состояние

## Текущий этап и назначения

- Служебный PR #369, **не merge**. Канонический технический план — PLAN.md.
- Delivery: stacked P0 → P1 → P2 → P3 → P4 → P5, затем merge владельцем и P6.
- **P5 coordinator PASS завершён.** #420 accepted exact `a54f8185204e183dba1d430bbb69428e8ee2a8ce`; P0–P5 stacked checkpoints теперь все PASS.
- Base P5: feature/ui-progress-preview-p4 exact `cc1e577d867cbd17b30eeb04cb082a0b9a5e5190` (#418).
- P5 scope по PLAN.md: atomic cutover на один build entry, удаление старого parallel Preview* layer и его отдельного поведения, сохранение только нужного controller/raw fixtures/assets/neutral CSS, main-only publication/source metadata и обязательный CI wiring.
- P5 execution evidence: CI `47029855368` SUCCESS (298/298 files, 3832/3832 tests; checks/database PASS), browser acceptance `47029859543` SUCCESS 7/7, zero page errors/unexpected network. P5 closed.

## Принятое основание stack

| Этап | PR / exact head | Статус |
|---|---|---|
| P0 | #373 / b91adfc256dccc5a0179d173d3221fb7d5961c78 | coordinator PASS |
| P1 | #375 / 2d6224010eed6dd55026ee91c061447245ea4909 | coordinator PASS |
| P2 | #385 / 57637a768ce71161289b20c7e088a9e54c19b015 | whole-stage coordinator PASS, B1–B15 завершены |
| P3 | #412 / 8f1e204f4ec4a422e5313037655192782813af47 | coordinator PASS Миры, comment #7360646210 |
| P4 | #418 / cc1e577d867cbd17b30eeb04cb082a0b9a5e5190 | coordinator PASS Миры; CI `47014067566` + browser acceptance `47014075097` SUCCESS |

P3 принят по управляющему [сообщению Миры](https://github.com/iliya1947/vico-forum/pull/369#issuecomment-7360646210); Лёва не проверял результаты GitHub CI. Superseded P2/P3 operational snapshots доступны в Git history этого файла до service commit 61b8b4b и stages/P3-*-CORRECTION.md; они не являются текущим HOLD.

## После P5 — следующий checkpoint

- Все stacked bounded stages P0–P5 имеют coordinator PASS.
- Принятый верхний head цепочки: #420 exact `a54f8185204e183dba1d430bbb69428e8ee2a8ce`.
- Следующий маршрут по AGENTS: fold итогового head цепочки в ветку первого implementation PR; промежуточные PR после этого закрываются как superseded. Затем final author self-check собранного первого PR → whole-feature review Миры → независимый whole-feature review на том же exact head → owner merge → P6.
- Fold/final author self-check ещё не начинались. Отдельное назначение следующего исполнителя остаётся следующим управляющим шагом; Лёва завершил назначенные P4/P5 и не должен автоматически продолжать без нового назначения.

## Оставшийся маршрут

P4 coordinator PASS → P5 (Лёва: atomic cutover, удаление old parallel preview, main-only publication/source metadata и final CI wiring) → fold stack в первый implementation PR → final author self-check → whole-feature coordinator review Миры → независимая техническая проверка другим назначенным проверяющим, поскольку Лёва участвовал в реализации → merge владельцем → P6 deployed Pages smoke и отдельный documentation closeout.

No production/Stage-6 activation. Служебный #369 никогда не merge.
