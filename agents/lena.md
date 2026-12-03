# Лена — UI progress preview

## Active assignment — final correction package #373

Исправить в final implementation PR **#373** весь единый пакет из **11 подтверждённых current-task defects #369** после independent HOLD Марка.

Исходный HOLD exact:

`e5159bc6a460da04813ba8ed52717d9a05602ca9`

Рабочие источники:
- `stages/INDEPENDENT-REVIEW.md` — воспроизведение и исходные findings Марка;
- `stages/INDEPENDENT-REVIEW-TRIAGE.md` — итоговая классификация Миры: 11 обязательных defects, sequential import observation не blocking;
- `PLAN.md` — действующий технический контракт.

Результат:
1. все 11 подтверждённых defects исправлены как один correction package;
2. не добавлена работа ради non-blocking finding про sequential import, если она не нужна для обязательного исправления;
3. проведён полный author self-check correction package и blast radius;
4. передан один новый stable exact head #373 Мире.

Не передавать работу после первого/нескольких исправлений. Если один finding блокирует часть проверки, продолжить остальные доступные части пакета и собрать единый итог.

Если именно defect границы PLAN §4/§11 объективно требует изменения технического плана, зафиксировать конкретный blocker для Миры/Лёвы; не менять PLAN самостоятельно.

GitHub CI/acceptance Лена не запускает.

## Resume checkpoint

[FINAL-CORRECTION.md](../stages/FINAL-CORRECTION.md): текущий implementation head `065d3d87c1db910a2ea75b944034641f82df5767`, выполненная часть 4–10, оставшиеся 1–3 и 11 и общий self-check. NOT HANDOFF. Продолжить единый пакет.
