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

## После P5 — активный checkpoint: stacked fold + final author self-check

- **Назначение: Лёва.** Это одно цельное поручение, не серия отдельных исправлений.
- Accepted stack: P0 #373 → P1 #375 → P2 #385 → P3 #412 → P4 #418 → P5 #420; accepted top exact `a54f8185204e183dba1d430bbb69428e8ee2a8ce`.
- Первый implementation PR: **#373**, branch `feature/ui-progress-preview-p0`, target `main`.
- Current `main` exact before handoff: `34ba66a583c1920dec2483a3ac1f2a5cc62575e0`. Since the original stack base `c498971…`, main gained 22 commits; verified drift is limited to `AGENTS.md` and `AGENT_LOGIC_ERRORS.md`, with no product-code overlap. Final assembled branch must nevertheless include current main before final self-check/review so the checked head matches the combination intended for merge.
- Required result: one final first-PR branch containing current-main state plus the accepted P0–P5 implementation; no loss/rewrite of current-main process/error-log changes; intermediate PRs #375/#385/#412/#418/#420 may be closed as superseded only after the assembled #373 head is stable and verified.
- Лёва performs the **final author self-check of the assembled #373 head in the same assignment** and hands one stable exact head back to Mira. Do not launch GitHub `run:ci`/`run:acceptance`; Mira owns those gates after whole-feature source review.
- Do not merge #373, start P6, perform independent review, or add product scope. Final independent reviewer must differ from Leva because he authored P4/P5 and performs the fold.

## Оставшийся маршрут

P0–P5 coordinator PASS → **active: Лёва folds accepted stack into #373 + final author self-check** → Mira whole-feature source review → fresh applicable CI/acceptance → coordinator PASS → independent whole-feature reviewer other than Leva → owner merge → P6 deployed Pages smoke and documentation closeout.

No production/Stage-6 activation. Служебный #369 никогда не merge.
