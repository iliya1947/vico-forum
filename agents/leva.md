# agents/leva.md — рабочая память Лёвы

**Активное назначение: P5 implementation.** P4 coordinator PASS завершён; accepted base: #418 exact `cc1e577d867cbd17b30eeb04cb082a0b9a5e5190`.

P4 evidence, если понадобится для основания stack: coordinator CI `47014067566` SUCCESS (checks + database), full tests 298/298 files and 3840/3840 tests, P3 interaction 59/59; P4 browser acceptance `47014075097` SUCCESS 6/6 with zero page errors/unexpected network. P4-F01 race correction execution-confirmed. P4 больше не HOLD.

P5 required result is canonical in PLAN.md, section **P5 — atomic cutover и удаление параллельного продукта**: switch to one build entry; remove the old parallel Preview* route/view/action/manual-capability layer and tests of its separate behavior; retain only applicable external controller, raw fixtures/assets and neutral preview CSS; wire main-only publication/source metadata and required CI checks. Gate: no mixed old/new route layer, single user entry, production defaults of neutral seams unchanged.

Implement only P5 bounded scope on top of accepted P4 head. Do not fold the stack, perform final whole-feature review, merge, or start P6 inside P5. After author self-check, publish one stable exact P5 head and hand back to Mira. Do not launch CI/acceptance; Mira owns the checkpoint gates.

Final independent whole-feature reviewer after the stack is folded cannot be Лёва because Лёва authored P4/P5.
