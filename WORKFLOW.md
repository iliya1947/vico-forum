# WORKFLOW.md — текущее оперативное состояние

## Текущий этап и назначения

- Служебный PR #369, **не merge**. Канонический технический план — PLAN.md.
- Delivery: stacked P0 → P1 → P2 → P3 → P4 → P5, затем merge владельцем и P6.
- **Активно: P5 stable-head coordinator checkpoint → Мира.** Лёва завершил author self-check; [#420](https://github.com/iliya1947/vico-forum/pull/420), exact `f2e3072aae269b182fc436b0c3f3ee55e5bc7c1f`, base #418 accepted P4.
- Base P5: feature/ui-progress-preview-p4 exact `cc1e577d867cbd17b30eeb04cb082a0b9a5e5190` (#418).
- P5 scope по PLAN.md: atomic cutover на один build entry, удаление старого parallel Preview* layer и его отдельного поведения, сохранение только нужного controller/raw fixtures/assets/neutral CSS, main-only publication/source metadata и обязательный CI wiring.
- **P5 coordinator PASS ещё не заявлен.** Stable head передан Мире для bounded source/blast-radius review, затем её exact-head CI/acceptance gates.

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

- Stable implementation: **#420 exact `f2e3072aae269b182fc436b0c3f3ee55e5bc7c1f`**, stacked от принятого P4 #418; base не менялась.
- Лёва завершил bounded cutover и author self-check. Подробный scope, проверки и ограничения — [stages/P5-CUTOVER.md](stages/P5-CUTOVER.md).
- Локально: 298/298 unit files, 3824/3824 tests на идентичном unit/application source; typecheck/targeted lint/production + preview builds; 28/28 offline workflow checks. На final exact head: provenance PASS, Chromium 7/7 и responsive EN/320 smoke 3/3, zero page errors/unexpected network.
- **Мира:** bounded P5 source/blast-radius review stable head, затем применимые fresh `run:ci` и `run:acceptance`. Лёва GitHub gates не запускал и их результаты не анализировал.
- Fold/final whole-feature review/merge/P6 не входят в этот checkpoint; сначала P5 coordinator PASS. Лёва ждёт checkpoint или подтверждённых findings и не меняет head самовольно.

## Оставшийся маршрут

P4 coordinator PASS → P5 (Лёва: atomic cutover, удаление old parallel preview, main-only publication/source metadata и final CI wiring) → fold stack в первый implementation PR → final author self-check → whole-feature coordinator review Миры → независимая техническая проверка другим назначенным проверяющим, поскольку Лёва участвовал в реализации → merge владельцем → P6 deployed Pages smoke и отдельный documentation closeout.

No production/Stage-6 activation. Служебный #369 никогда не merge.
