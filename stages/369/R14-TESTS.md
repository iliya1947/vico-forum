Этот файл задаёт свежий аудит исходников тестов, fixtures и assertions R14.

## R14 — Полный аудит актуальности тестов и fixtures

Проверить вручную:
- все новые/изменённые #373 tests;
- все существующие tests, затронутые изменёнными shared production seams;
- route/action/control inventory tests;
- browser harness assertions;
- workflow guard tests.

Искать:
- assertion на уже истинное состояние;
- ожидание `idle`, не доказывающее действие;
- старый DOM/result;
- fixture, который делает тест тривиально зелёным;
- internal shortcut вместо visible product control;
- тест, проверяющий implementation detail вместо requirement;
- skipped/условно неисполняемый путь;
- obsolete requirement.

Для каждого regression test по найденному defect установить, что faulty behavior не удовлетворяет новому доказательству.


Exact #373 `9206ffe586479c1149f4409e4222490507a78136`. Не исполнять тесты/CI/приложение. Прочитать каждый новый/изменённый test и relevant unchanged dependents из exact diff ancestry, отдельно harness/fixtures/workflow checks. Source evidence gaps записать с конкретным assertion, какой неправильный результат возможен и чем он будет отличаться от PASS. Old PASS and existence of file not evidence. Block open.

## Initial audit ledger and still-open work

[Primary changed files and 205 direct unchanged candidates](R14-DEPENDENCY-CENSUS.md). Shipped source exact 62 active changed tests: 2 GitHub scripts, 9 shared app component/route files, 6 build, 12 P0, 1 P1, 28 P2, 4 P3. Removed `app/ui-preview/preview-app.test.tsx` is neither active nor counted as passing. Browser check scripts audited separately, responsive includes fixed history fixture; no either browser run or CI. A stale textual description of a test isn't by itself independent proof. Assess all affected source before close; some candidates just import compatible extracted error class, others exercise changed source methods or fixture runtime. Team reviewing unchanged dependency ledger.

### Root workflow guard review (full 2 active scripts)

- `ci-exact-head.test.mjs:50–83` registers nine declarations expanded per job (18 total: textual shape, one positive and seven negative resolver cases) plus migration resolved-base test L86–91: 19 authored tests. String assertions for one checkout/if/variables; extracts and invokes first resolver step shell with fake gh response in test source; open succeeds with exact head and base; moved/closed/retargeted/missing/API error no outputs. Does not run either workflow or verify browser-acceptance workflow. Positive source proves test can distinguish exact output, but negative result must distinguish actual resolver error from a test tool failing to invoke (source L78–81).
- `ui-preview-publication.test.mjs:15–55` 9 authored tests: one text-level workflow policy, four publication current vs moved/blank/API cases and four metadata verification cases. L37 only `includes("publish=true")`, could accept false success marker with suffix even when the exact GitHub output gate would not deploy. L23 textual assertion not workflow execution/order semantics. P5 exact artifact/publication assertion still required separately.
- In `ui-preview-browser.yml:35–49`, exact acceptance resolver tests non-empty AND equality in one AND list, then writes output. Empty left-side result can continue to output despite shell errexit default; no explicit terminal failure on blank candidate. This weakens exact-checkout guard; no runner test or live wrong deploy was performed. Require a non-empty verified SHA before any checkout evidence; regression oracle must assert no verified output for closed/missing/malformed target. Register guard issue for R15 and assertion coverage gap here. Separate `ci.yml:40–59,208–226` explicitly exits and is covered by guard source; don't incorrectly extend issue to both workflows.
- P0/P1 diagnostics and P4/Responsive browser scripts' sequential behavior and known source coverage were independently read (Chromium/CI not run); reviewer reports that fixture access/implicit ready waits should not be counted as runtime validity for arbitrary browser effects.

### Confirmed weak oracles for consolidation

1. Draft preview test `forum/attachment-presentation.test.tsx:38–43` actually uses published ref and checks only img before/after, no evidence of draft no-network. `forum/markdown.test.tsx:189–198` has no unknown internal asset even with title claiming that. `forum/attachment-operation.test.tsx:317–327` starts after successful stored ACK, not a truly ambiguous result; current test does not disprove losing it.
2. `ui-preview/build/route-modules.test.ts:30–43` derives expected IDs from same generated manifest that it validates, so can miss source omission; paired independent R13 exact IDs needed. `p0/attachment-urls.test.ts:42,58–68` doesn't assert exact bytes/inert text MIME for described behaviors, `p0/xhr-transport.test.ts:69–119` aborts before Response body phase (R5).
3. `settings/shell.test.tsx:84–123` names all six Owner commands but submits only createRole through stub; independent P2 and mounted P3 cover the six, not the shell test alone. `p3/forum-interactions.test.tsx:1268,1407` uses optional readAt with .not.toBeNull, allowing undefined; L3096 explicitly requires Date for another correct case. P3 harness L189–192 repairs lang/dir on dispose, masking actual runtime omission (R6).
4. `p3/route-inventory.test.ts:100–108,137–146` command labels and route statuses are useful shape, not natural varied payload effect/deny. P4 logs only lack capture of sanitized output boundary, current artifact browser sources never replace proof from R4 logs. Exact coverage induction and remaining changed/unchanged cases to be consolidated.

Open: six candidate groups (187) plus root 18 are assigned for per-file assertion audit. More downstream transitive dependencies may need review; no closure/R15 yet.
