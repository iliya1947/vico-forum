# agents/leva.md — рабочая память Лёвы

**Активное состояние: P5 author handoff завершён → ожидание Миры.** Implementation [#420](https://github.com/iliya1947/vico-forum/pull/420), stable exact `f2e3072aae269b182fc436b0c3f3ee55e5bc7c1f`, base accepted P4 #418 `cc1e577d867cbd17b30eeb04cb082a0b9a5e5190`.

P5 scope/checks/provenance — [stages/P5-CUTOVER.md](../stages/P5-CUTOVER.md). Один canonical preview entry, old Preview* product layer удалён, controller использует общий runtime, main-only publication/source metadata и required CI wiring готовы. Production routes/views/defaults не менялись.

Author self-check: full serial unit 298/298 files, 3824/3824 tests на `6152076`; final commit меняет только responsive Python probe/README, unit/TypeScript/application inputs идентичны. Typecheck/targeted lint/production build/28 offline checks PASS. Final-head preview build+source metadata, Chromium 7/7, responsive EN/320 smoke 3/3 PASS, zero page errors/unexpected network. Первый concurrent full-unit attempt имел семь P3 wait failures; serial повтор с неизменёнными тестами/timeouts прошёл. Это не отдельный product-race fix. Полная responsive matrix и deployed Pages не проверялись.

Мира проводит bounded P5 source/blast-radius review и exact-head CI/acceptance. Лёва GitHub gates не запускает и не анализирует; head без findings/нового назначения не меняет. P5 coordinator PASS пока не заявлен.

После P5 PASS — отдельное назначение на fold stack, author check, whole-feature review Миры и независимый reviewer, отличный от Лёвы (автор P4/P5); owner merge; P6 после main deployment. Не fold/merge/deploy/P6 внутри текущего handoff.
