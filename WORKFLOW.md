# WORKFLOW.md — текущее оперативное состояние

## Активное назначение

**Мира: новый whole-feature coordinator review исправленного #373.**

Лена завершила единый correction package по 11 обязательным findings и author source self-check. Новый stable exact head [#373](https://github.com/iliya1947/vico-forum/pull/373) — **`1c0d8dd1c92a9b726e1839b628cfaa17ecf71860`**.

Контекст: [FINAL-CORRECTION.md](stages/FINAL-CORRECTION.md), [INDEPENDENT-REVIEW-TRIAGE.md](stages/INDEPENDENT-REVIEW-TRIAGE.md), [INDEPENDENT-REVIEW.md](stages/INDEPENDENT-REVIEW.md), PLAN.md. Леной execution checks не запускались. Findings закрыты на уровне реализации, не review/CI acceptance.

Мира выполняет полный новый review, включая correction scope и blast radius; после успешного source review — fresh exact-head CI/acceptance по AGENTS.md. При PASS передать Марку независимый whole-feature review того же head. При подтверждённом blocker — bounded correction по фактической причине. Не расширять scope ради non-blocking sequential import finding.

## Принятые bounded checkpoints (архивные stage heads)

| Stage | PR / accepted exact head | Статус |
|---|---|---|
| P0 | #373 / b91adfc256dccc5a0179d173d3221fb7d5961c78 | coordinator PASS; #373 теперь final combined PR |
| P1 | #375 / 2d6224010eed6dd55026ee91c061447245ea4909 | coordinator PASS; superseded by #373 |
| P2 | #385 / 57637a768ce71161289b20c7e088a9e54c19b015 | whole-stage coordinator PASS; superseded by #373 |
| P3 | #412 / 8f1e204f4ec4a422e5313037655192782813af47 | coordinator PASS; superseded by #373 |
| P4 | #418 / cc1e577d867cbd17b30eeb04cb082a0b9a5e5190 | coordinator PASS; superseded by #373 |
| P5 | #420 / a54f8185204e183dba1d430bbb69428e8ee2a8ce | coordinator PASS Миры; superseded by #373 |

## Final review state

Prior coordinator PASS относится к `e5159bc6…`, independent review Марка на нём — HOLD. Correction handoff Мире на `1c0d8dd1c92a9b726e1839b628cfaa17ecf71860`; fresh gates pending. Merge gate HOLD.

## Оставшийся маршрут

Мира: whole-feature review → fresh exact-head CI/acceptance → Марк: independent whole-feature review → owner merge → P6 deployed Pages/source-SHA smoke → separate documentation closeout.

No production/Stage-6 activation. Служебный #369 никогда не merge.
