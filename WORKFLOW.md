# WORKFLOW.md — текущее оперативное состояние

## Активное назначение

**Мира завершила triage independent HOLD Марка.** Проверяемый final implementation [#373](https://github.com/iliya1947/vico-forum/pull/373) остаётся на exact **`e5159bc6a460da04813ba8ed52717d9a05602ca9`** и не менялся.

Полная классификация — [stages/INDEPENDENT-REVIEW-TRIAGE.md](stages/INDEPENDENT-REVIEW-TRIAGE.md):
- **11 findings подтверждены как current-task defects #369** и должны исправляться одним correction package;
- finding Марка про последовательный import 87 modules подтверждён как performance observation, но не как обязательный PLAN/merge defect;
- изменение PLAN пока не требуется; если correction границы §4/§11 объективно потребует пересмотра плана, вопрос эскалируется Лёве.

**Следующий отдельный шаг — назначить реализатора на весь correction package.** До этого #373 frozen; исправления, CI/acceptance, merge и P6 не начинаются.

## Принятые bounded checkpoints (архивные stage heads)

| Stage | PR / accepted exact head | Статус |
|---|---|---|
| P0 | #373 / b91adfc256dccc5a0179d173d3221fb7d5961c78 | coordinator PASS; #373 теперь final combined PR |
| P1 | #375 / 2d6224010eed6dd55026ee91c061447245ea4909 | coordinator PASS; superseded by #373 |
| P2 | #385 / 57637a768ce71161289b20c7e088a9e54c19b015 | whole-stage coordinator PASS; superseded by #373 |
| P3 | #412 / 8f1e204f4ec4a422e5313037655192782813af47 | coordinator PASS; superseded by #373 |
| P4 | #418 / cc1e577d867cbd17b30eeb04cb082a0b9a5e5190 | coordinator PASS; superseded by #373 |
| P5 | #420 / a54f8185204e183dba1d430bbb69428e8ee2a8ce | coordinator PASS Миры; superseded by #373 |

Intermediate PRs superseded by the assembled first PR; #373 remains open/draft and main is unmerged.

## Final review state

Whole-feature coordinator cycle Миры ранее был PASS на `e5159bc6…`, но independent whole-feature review Марка затем дал **HOLD**. Independent HOLD имеет приоритет для merge gate до correction и повторного полного цикла.

## Оставшийся маршрут

Назначение реализатора → единый correction package → author self-check → новый whole-feature review Миры → fresh exact-head CI/acceptance → independent whole-feature review Марком → owner merge → P6 actual deployed Pages/source-SHA smoke → separate documentation closeout.

No production/Stage-6 activation. Служебный #369 никогда не merge.
