# WORKFLOW.md — текущее оперативное состояние

## Active correction

Final implementation #373 source exact:

`f2b8443b0d3e5f547d9899d96c49fd1d56b8214d`

**Лена активна на одном correction package: FC-GATE-F01 + FC-GATE-F02.**

Полный gate evidence:
`stages/FINAL-CORRECTION-COORDINATOR-PART3.md`.

До этого:
- Part 1/3 full correction recheck — SOURCE PASS.
- Part 2/3 whole-feature source/blast-radius P0–P5 — SOURCE PASS.
- Part 3/3 fresh gates — HOLD: 22/24 applicable non-skipped workflows SUCCESS, 2 FAILURE.

## Correction scope

### FC-GATE-F01

`tests/browser/ui-preview-p4/check.py`:
BFCache acceptance observation ошибочно считает browser-local `blob:` attachment load unexpected network.

Ready when:
- real BFCache path и post-restore original Watch action остаются проверяемыми;
- browser-local Blob load не считается backend/network egress;
- реальные HTTP/API/external/provider/WebSocket escapes по-прежнему fail-closed;
- correction не ослабляет остальные canonical browser assertions.

### FC-GATE-F02

`.github/scripts/ui-preview-publication.test.mjs`:
две новые publication-concurrency regex assertions нарушают ESLint `no-regex-spaces`.

Ready when:
- repository lint для этих assertions чистый;
- сохраняется тот же точный смысл проверки deploy-scoped concurrency и live-main-before-publication;
- guard не ослаблен.

## Author handoff contract

Лена:
1. Исправить **оба** finding одним bounded correction package на #373.
2. Сделать доступный author self-check по затронутым browser/publication boundaries и их прямому blast radius.
3. Не запускать GitHub `run:ci` / `run:acceptance` — это gate Миры.
4. Не расширять PLAN/scope и не чинить unrelated/future-only observations.
5. Если исправление требует пересмотра PLAN, нового compensating layer или более широкой архитектурной переделки — STOP и вернуть вопрос Мире для технической эскалации.
6. Вернуть один новый stable exact #373 head и краткий handoff/evidence в service PR.

## После correction

Mira correction source/blast-radius recheck → полный fresh `run:ci` + `run:acceptance` на новом exact head → только после полного PASS independent whole-feature review Марком → owner merge → P6.

#373 остаётся open/draft. Service #369 никогда не merge.
