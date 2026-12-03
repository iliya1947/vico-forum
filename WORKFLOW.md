# WORKFLOW.md — текущее оперативное состояние

## Активное назначение

**Лена: единый final correction package после independent HOLD Марка.**

Проверяемый implementation PR — [#373](https://github.com/iliya1947/vico-forum/pull/373), исходный HOLD exact **`e5159bc6a460da04813ba8ed52717d9a05602ca9`**.

Источник correction scope:
- [stages/INDEPENDENT-REVIEW.md](stages/INDEPENDENT-REVIEW.md) — независимый review Марка;
- [stages/INDEPENDENT-REVIEW-TRIAGE.md](stages/INDEPENDENT-REVIEW-TRIAGE.md) — проверенная Мирой классификация.

Лена исправляет **весь единый пакет из 11 подтверждённых current-task defects #369** и только после полного прохода передаёт новый stable exact head. Finding Марка про последовательный import 87 modules не является обязательным defect и отдельно не расширяет scope.

Изменение технического PLAN сейчас не требуется. Если при исправлении границы §4/§11 окажется, что подтверждённый defect невозможно корректно устранить в действующем PLAN, этот конкретный вопрос передаётся Лёве до продолжения соответствующей части.

До handoff Лена выполняет author self-check всего correction package и blast radius, но GitHub CI/acceptance не запускает. Первый исправленный finding не является handoff: все 11 должны быть закрыты либо явно установлен технический blocker.

#373 остаётся final implementation PR; новый implementation PR для этого correction package не создаётся.

Промежуточный checkpoint 2026-12-03: `065d3d87c1db910a2ea75b944034641f82df5767`. Изменения внесены по triage 4–10, окончательное закрытие не заявлено; 1–3 и 11 остаются в работе. [Контекст продолжения](stages/FINAL-CORRECTION.md). Назначение Лены сохраняется, handoff отсутствует.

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

Whole-feature coordinator cycle Миры ранее был PASS на `e5159bc6…`, затем independent whole-feature review Марка дал **HOLD**. Mira triage подтвердил 11 blocking current-task defects; merge gate остаётся закрыт до correction и повторного полного цикла.

## Оставшийся маршрут

Лена: единый correction package → author self-check → новый whole-feature review Миры → fresh exact-head CI/acceptance → independent whole-feature review Марком → owner merge → P6 actual deployed Pages/source-SHA smoke → separate documentation closeout.

No production/Stage-6 activation. Служебный #369 никогда не merge.
