# Final correction coordinator review — Part 3 fresh gates

Проверен final implementation PR #373 exact:

`f2b8443b0d3e5f547d9899d96c49fd1d56b8214d`

Source gates до запуска:
- Part 1/3 full correction recheck — SOURCE PASS.
- Part 2/3 whole-feature source/blast-radius — SOURCE PASS.
- Open current-task source findings перед запуском: 0.

## Trigger integrity

Одноразовые labels `run:ci` и `run:acceptance` добавлены Мирой на #373 при stable exact head `f2b8443b…`.

Оба labels были сняты управляющим workflow после принятия events.

На exact head возникли 46 pull_request workflow instances: для label-dispatch workflows неподходящий label-instance штатно SKIPPED. Non-skipped/applicable runs: **24**.

#373 оставался open/draft и не менял head во время gate pass.

Актуальный main: `f40bc6e76cad778b2cf768e22d03c7d269beae61`; implementation/source-of-truth drift для #369 отсутствует.

## Execution result

**PART 3 — HOLD.**

Applicable non-skipped runs:
- **22 SUCCESS**
- **2 FAILURE**
- 0 queued / 0 in-progress

Успешны:
- оба Manual PR test controls;
- **20 connected acceptance workflows**, включая Own topic title, Watch, Bookmarks, Mute/Block, AP-10, Forum structure, AUTH-02b, AUTH-05, SA-01/03/04/05/06/07/08 и связанные Worker/Chromium/R2 наборы;
- CI `database` job отдельно завершился **SUCCESS**.

Падают:
1. UI preview browser acceptance run **47231065941** / job **144697969445**.
2. CI run **47231066597**, где `database` PASS, а `checks` job **144697971776** FAIL.

## FC-GATE-F01 — BFCache acceptance неверно считает browser-local Blob URL сетевым выходом

**Current-task defect.**

Файл:
`tests/browser/ui-preview-p4/check.py`, `cached_document_history()`.

Evidence:
- UI preview browser acceptance run `47231065941`.
- Build release candidate PASS.
- Первый case `pages-deep-link-refresh-new-tab-back-forward` PASS.
- Failure возникает в BFCache case на `assert not self.network`.
- Единственная запись `self.network`:
  `GET blob:http://127.0.0.1:.../<uuid>`.
- `page_errors=[]`.
- Runtime после BFCache restore действительно выполнил original Watch action; failure — именно классификация local Blob load как network escape.

Причина:
новый отдельный BFCache context сознательно не route-intercept'ит запросы, чтобы не разрушить реальный BFCache path, и вместо этого наблюдает `context.on("request")`. Текущий predicate разрешает только artifact HTTP base/assets. Browser-local `blob:` resource поэтому попадает в unexpected-network list, хотя не является backend/CDN/provider/network egress. Preview использует Blob URLs как штатную локальную attachment presentation boundary.

Это **не external/environment failure** и не product bug: regression находится в новом acceptance harness текущей correction chain.

Done criteria:
- BFCache observation продолжает fail-closed ловить реальный HTTP/API/external/provider/WebSocket escape;
- browser-local Blob resource не трактуется как network egress;
- правило не должно расширяться так, чтобы скрыть реальные HTTP requests;
- canonical browser acceptance проходит весь набор cases, включая BFCache restore + post-restore Watch action, с `page_errors=[]` и без реального unexpected network.

Важно: run оборвался на BFCache case, поэтому последующие canonical browser cases на этом exact head execution-level не подтверждены. Их необходимо выполнить заново после correction; нельзя считать их PASS по этому run.

## FC-GATE-F02 — correction publication test нарушает repository ESLint

**Current-task defect.**

Файл:
`.github/scripts/ui-preview-publication.test.mjs`.

Evidence:
- CI run `47231066597`, `checks` job `144697971776`.
- Resolve exact PR context, checkout, install и migration-history guard PASS.
- `pnpm lint` FAIL:
  - line 21:26 — `no-regex-spaces`
  - line 22:26 — `no-regex-spaces`
- Причина — новые publication-concurrency regex assertions содержат literal repeated spaces:
  - `/  deploy:.../`
  - `/  deploy:.../`
- inherited `app/forum/ui.test.tsx` unused-disable остаётся warning и blocker не является.

Это correction-owned test code, добавленный для independent finding по Pages publication concurrency.

Done criteria:
- сохранить тот же точный publication assertion смысл;
- regex/проверка соответствует repository lint rules;
- `pnpm lint` проходит без errors;
- не ослабить проверку deploy-scoped concurrency/live-main-before-publication.

Важно: из-за fail-fast CI после lint **не выполнил** typecheck, P0/P1 proof, full unit suite, production/canonical builds, canonical Chromium acceptance, artifact provenance, db metadata/parity в `checks` job. Их нужно выполнить свежим полным CI после correction; database job PASS не заменяет их.

## Полнота диагностики этого gate pass

Все 24 applicable workflow instances завершены. Других workflow failures нет.

По текущему execution evidence подтверждены именно два distinct current-task defects выше. При этом нельзя утверждать, что после их исправления новые execution defects невозможны, потому что:
- canonical browser run остановился на втором case;
- CI checks остановился на lint.

Следовательно правильный correction route — исправить **оба известных blocker одним package**, выполнить author self-check, затем снова пройти applicable source/blast-radius recheck и **полные fresh gates** на новом exact head. Не выдавать частичный rerun за финальный PASS.

## Gate status

- Part 1 source: PASS.
- Part 2 source: PASS.
- Part 3 execution: **HOLD**.
- Final coordinator PASS: **не выдан**.
- Independent review Марка: не начинать.
- Owner merge/P6: запрещены.

Следующий отдельный шаг: передать Лене **FC-GATE-F01 + FC-GATE-F02 одним correction package**.
