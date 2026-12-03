# P4 — browser acceptance / anti-drift — handoff Лёва → Мира

## Stable bounded результат

- Implementation: [Draft #418](https://github.com/iliya1947/vico-forum/pull/418).
- Current exact head: `cc1e577d867cbd17b30eeb04cb082a0b9a5e5190`. Original P4 runtime/browser head: `b0e096b117d7b7d757893f90d42381b8b0607a3b`.
- Base: accepted P3 #412 / feature/ui-progress-preview-p3 exact `8f1e204f4ec4a422e5313037655192782813af47`.
- Current bounded diff: 5 commits / 13 files / +855 −29. Последний commit — scoped Complaint lifecycle fixture correction; self-check ниже разделён по проверенным heads.
- **Следующая — Мира: bounded coordinator source review → CI/acceptance. P4 coordinator PASS пока не заявлен. P5 не начат.**

## Что реализовано

1. `tests/browser/ui-preview-p4/host.py` — strict static host release artifact под /preview-sandbox/. Нет SPA fallback, Worker/API proxy, БД или другого backend.
2. `check.py` — real Chromium acceptance оригинального P3 candidate: реальные controls/forms/clientAction/routes и typed P2 infrastructure. HTTP allowlist разрешает только built entry/assets; неожиданные HTTP/WebSocket requests блокируются и проваливают acceptance. Service Workers заблокированы.
3. `anti_drift.py` — воспроизводимый однократный эксперимент в disposable git worktree. Меняются только shared product button text/attribute, profile link, canonical Watch handler и app/routes.ts + новый ordinary route с loader/action. Preview source/list/adapters не меняются. Ничего из experiment product edits не публикуется.
4. `build/route-exports.ts` + `route-modules.ts` — fail-closed source AST guard неизвестных/неподдержанных runtime exports. Existing ordinary helpers разрешены только на своих route IDs. Typed exports пропускаются; re-export aliases проверяются; wildcard/namespace/destructured exports требуют явной адаптации.
5. `build/browser-graph.ts` + P3 Vite config — build guard reachable Node/Cloudflare/pg/Hyperdrive и emitted CDN imports, включая tree-shaken native dependency. Существующие generation/capability inventory checks сохранены.
6. `.github/workflows/ui-preview-browser.yml` — одноразовый run:acceptance; resolve open PR + expected exact head перед checkout/build. Manual fallback также требует PR number/head. Запускает release artifact suite без backend, сохраняет логи. Однократный anti-drift experiment не повторяется автоматически в постоянном CI.

Production code/contracts/schema/dependencies/lockfile не менялись. P5 cutover/publication/source metadata остаются следующим этапом.

## Original P4 author self-check — exact b0e096b (runtime/browser код с тех пор не менялся)

| Проверка | Результат |
|---|---|
| Release `ui-preview:p3-build` | PASS |
| Full local ESLint (dist исключён как generated artifact) | 0 errors; одно прежнее unused eslint-disable warning в app/forum/ui.test.tsx:174 |
| Full project typecheck: Wrangler types → React Router typegen → tsc -b | exit 0; Wrangler также вывел advisory о недоступном home log directory, генерация/компиляция завершились |
| Vitest generated routes/modules, exports, browser graph, P2 contexts | 5/5 files, 19/19 tests PASS |
| Chromium release artifact suite | 6/6 групп PASS; 0 page errors, 0 unexpected HTTP/WebSocket network |
| Isolated anti-drift experiment | PASS; 4 changed tracked product files + 1 new route; 0 preview edits; worktree удалён |
| Author source/full diff review и git diff --check | PASS; tracked implementation tree clean |

Это результаты локальной author самопроверки; GitHub CI/acceptance Лёва не запускал и их результаты не проверял. Full existing application/DB suite остаётся coordinator gate Миры.

### Шесть browser-групп

1. Pages deep link с query/hash → refresh → реальный profile Link middle-click/new tab → обычный click → Back/Forward; bootstrap path остаётся внутри project subpath.
2. EN desktop + RU/HE mobile 390px, document lang/dir, RTL и отсутствие горизонтального overflow; реальные localized Watch fetcher forms меняют состояние.
3. Editor source/focus → Simple/Advanced round-trip → Split → Fullscreen/Escape; actual XHR upload → original editor publication/redirect → clipboard code/permalink → native image/text/download, имя и точные bytes.
4. Guest private denial → canonical email sign-in → Bookmarks → sign-out/refresh; member Owner denial → exact Owner Overview/Infrastructure placeholder; actual Privacy save; inactive actor без write editor.
5. Actual complaint title submission с confirmation; baseline Owner review note → stale Decision version accept → real Decision submit/result.
6. Bucket-unavailable error → actual delayed editor upload → dispose после admission capability → XHR abort, отмена реального timer, revocation всех созданных Blob URLs, восстановление fetch/XHR, закрытие retained transport и очистка React root. Затем guest/private и fresh member instance без старых attachment/reply state; unrelated localStorage key сохранён.

Date фиксируется до bootstrap, timers не замораживаются. Delay observer сохраняет реальные callback/duration/signal; не подставляет результат. XHR observer только отслеживает исход actual editor request. Нет arbitrary sleep/retry/global timeout inflation или synthetic success handlers.

## Anti-drift experiment

На exact P4 HEAD изолированно:

- visible shared Watch button text меняется на P4 shared watch button;
- shared product profile Link ведёт на новую /:locale/p4-drift;
- real Watch handler возвращает typed forbidden/403, что наблюдается через actual click и штатный alert;
- обычный route добавляется только в app/routes.ts и app/routes/p4-drift.tsx; browser видит его loader, actual Form action/result и relative Link обратно;
- deep link/refresh этого route также проверен в Hebrew/mobile/RTL;
- rebuild не требует ни одной preview edit. Disposable checkout удалён; в #418 нет experiment route или product mutations.

## Важные технические границы для review

- Проверка unknown route exports сделана **до bundling по source AST**. Optimized dynamic-import chunk может дополнительно экспонировать minified internal export (например t у settings), которого нет в source route module; Object.keys browser namespace для этого не подходит.
- Existing helper allowlist scoped per route. Runtime route-adapter.ts не менялся. Guard сознательно требует явной адаптации нового Framework runtime behavior.
- Existing generated route tree — единственная регистрация; browser suite/experiment не создают второй router/action layer.
- У P4 нет нового публичного entry/controller. Проверяется built P3 embedded runtime; actor/reset lifecycle соответствует его pagehide teardown и fresh instance. P5 проверяет интеграцию окончательного outer controller/cutover.
- Browser proof не подтверждает production authentication security, SQL transaction parity, durable save или внешние provider/R2/Queue гарантии.
- Browser tests используют уже существующий Python Playwright runner/Chrome channel, без новой package dependency. Локально использован /usr/bin/chromium.

## Команды воспроизведения

Обычная project environment:

```sh
pnpm ui-preview:p3-build
python tests/browser/ui-preview-p4/check.py --artifact dist/ui-preview-p3
python tests/browser/ui-preview-p4/anti_drift.py
pnpm exec vitest run app/ui-preview/build/route-manifest.test.ts app/ui-preview/build/route-modules.test.ts app/ui-preview/build/route-exports.test.ts app/ui-preview/build/browser-graph.test.ts app/ui-preview/p2/context-inventory.test.ts
```

В Cloud самопроверка запускала те же установленные binaries напрямую: pnpm пытался автоматически устанавливать другую версию package manager в недоступный home. Browser flag --browser /usr/bin/chromium выбирал установленный Chromium. package.json/lockfile ради среды не менялись.

## Coordinator checkpoint

Мира проверяет весь bounded #418 diff и blast radius build guards/CI wiring на stable exact head. При отсутствии open findings — применимые run:ci и run:acceptance; оба labels запускает/анализирует только Мира. До P4 coordinator PASS P5 не начинать. После PASS P5 уже назначен Лёве; новый выбор исполнителя не нужен.

Временный Cloud blocker снят; local code/logs восстановлены и необходимые проверки завершены. Старый blocked snapshot superseded этим handoff.


## Coordinator source review — part 1/3 PASS

- Stable implementation remains Draft #418 exact `b0e096b117d7b7d757893f90d42381b8b0607a3b`, base accepted P3 exact `8f1e204f4ec4a422e5313037655192782813af47`.
- Base→head independently confirmed: exactly 3 commits / 10 files / +741 −0; only P4 browser acceptance, build guards and workflow wiring. No product source, schema, dependency or public-contract change.
- Reviewed the complete P4 changes for route-export guarding, browser-graph guarding, generated-module integration, Vite wiring, anti-drift experiment and exact-head acceptance workflow.
- Source export guard is fail-closed for unknown runtime exports, aliases, wildcard/namespace/destructured exports and scopes existing helper exports to their current route IDs; current known browser/document contracts remain consistent with the accepted P0–P3 adapter boundary.
- Browser graph guard inspects the build graph for Node/Cloudflare/pg/Hyperdrive reachability and emitted HTTP(S) imports; it is wired into the P3 release build. Browser network behavior itself remains part 2.
- Anti-drift experiment changes only shared product route/UI/action files plus one ordinary new route in a disposable worktree, rebuilds the unchanged preview path and proves the changed button/link/handler/new route without preview screen/router edits. Experimental product changes are not present in #418.
- The new workflow resolves an open PR and exact expected head before checkout/build; #418 itself matches its path filters. Final long-term publication/CI wiring remains P5 scope per PLAN and is not promoted into a P4 defect.
- **Part 1 result: PASS. No current-P4 source finding established.** No CI or coordinator acceptance was run.
- Remaining coordinator review: part 2 browser acceptance/transport/resource/cancellation; part 3 whole blast-radius and CI/acceptance decision.


## Coordinator source review — part 2/3 PASS

- Reviewed complete added browser harness `tests/browser/ui-preview-p4/check.py` and strict host `host.py`, plus the accepted runtime chain they exercise: Pages address/location adapters, local fetch/XHR resource transport, attachment URL resolver, request lifecycle, P2 delayed attachment capability, P3 resource download and runtime disposal.
- Static host serves only the built artifact under `/preview-sandbox/`; it has no SPA fallback, application route, Worker/API proxy, database or provider path. Browser interception independently permits only same-origin artifact entry/index/assets GETs; unexpected HTTP and WebSocket attempts are recorded and fail each case.
- Pages deep-link/query/hash/new-tab/Back/Forward proof stays on the single static bootstrap path while the Data Router uses virtual application URLs. Vite `base: "./"` and the shared Pages codec preserve the project-subpath boundary.
- Browser scenarios use actual product controls/forms/navigation: localized Watch, editor modes/XHR upload/publication, Auth/private/Owner paths, privacy save and Complaints mutations. No test-only product action handler or synthetic success path is introduced by P4.
- Native attachment presentation uses the accepted P0/P2 bytes→Blob resolver; exact uploaded text bytes and filename are checked through a browser download, text preview uses a Blob page, and baseline raster presentation is decoded by Chromium.
- Delayed-upload cleanup follows the real path: P2 delays `admitUpload` for 250 ms before store mutation and binds the delay to the request `AbortSignal`; P4 observes that timer without replacing callback/result/signal, triggers runtime disposal after admission delay starts, and the transport aborts the request/XHR before continuation.
- Disposal source chain restores fetch/XHR, aborts active requests, disposes router/pages/document/resource layers, unmounts React and revokes attachment/resource Blob URLs. The browser case proves XHR abort, pending timer removal, stale captured fetch rejection, zero live tracked Blob URLs, restored fetch/XHR, empty React root and preservation of unrelated localStorage, then a fresh guest/member instance without abandoned attachment/reply state.
- Existing transport unit coverage independently protects late handler completion, stale captured fetch after dispose, reset-generation isolation and XHR abort semantics; P4 does not weaken those contracts.
- No arbitrary sleep/retry/global timeout inflation or external backend dependency was found. The 15s Playwright expectation timeout is a harness bound; the only observed 250ms capability timer remains product-preview scenario behavior and is abort-aware.
- **Part 2 result: PASS. No current-P4 finding established in browser/transport/resource/cancellation scope.** Coordinator CI/acceptance still not run.
- Remaining coordinator review: part 3 whole P4 blast-radius/requirements completeness and final decision whether the stable exact head may enter `run:ci` + `run:acceptance`.


## Coordinator source review — part 3/3 PASS

- Reconfirmed stable Draft #418 exact `b0e096b117d7b7d757893f90d42381b8b0607a3b`; base remains accepted P3 exact `8f1e204f4ec4a422e5313037655192782813af47`, with P4 exactly three commits ahead and no base divergence.
- Whole P4 diff/blast radius is now covered by coordinator review parts 1–3. No open finding remains from the complete bounded source review.
- Canonical PLAN P4 gate is represented: real Chromium against the built release candidate under a Pages-like project subpath and no backend; EN/RU/HE desktop/mobile; auth/private/Owner, editor, Complaints and attachments; deep-link/new-tab/refresh/Back/Forward/hash; delayed-request abort/dispose/reset cleanup; unexpected HTTP/WebSocket fails the acceptance.
- One-off anti-drift proof changes shared button/link/handler plus an ordinary new route in a disposable checkout with zero preview screen/router edits. Permanent source/build guards cover generated routes, unsupported exports, capability inventory and forbidden browser graph dependencies.
- Current project source-of-truth remains UI/UX product-first with Stage 6 external integration paused. P4 does not activate production/external infrastructure and therefore stays inside current priority.
- P5 atomic cutover, removal of the old parallel preview, main-only publication/source metadata and final CI wiring are explicitly later P5 work. Final GitHub Pages deployment smoke and final real-runtime UI/UX/product acceptance are later P6/UI-UX gates. Their absence is not a current P4 defect.
- Current `main` movement does not alter this stacked P4 checkpoint: #418 is intentionally based on the accepted P3 exact head; main integration/fold is a later step after P5.
- **Part 3 result: PASS. Coordinator source/blast-radius review 3/3 complete, with no open current-P4 findings.**
- #418 is now eligible for coordinator PR tests. Next action: on the unchanged exact head, run and analyze applicable main CI and P4 browser acceptance; only their successful completion can produce P4 coordinator PASS.


## Coordinator gate — acceptance PASS / CI exact-head blocker

- P4 browser acceptance was launched by Mira on unchanged #418 exact `b0e096b117d7b7d757893f90d42381b8b0607a3b` through `run:acceptance`.
- Run `46999534761` completed SUCCESS. Exact-head resolution and checkout succeeded before build.
- Chromium evidence: 6/6 cases PASS; `page_errors=[]`; `unexpected_network=[]`. Covered Pages deep-link/refresh/new-tab/Back/Forward, EN/RU/HE mobile/RTL Watch, editor/upload/publication/native attachments, auth/private/Owner/settings, Complaints, and delayed-upload abort/dispose/blob/reset cleanup. Artifact `ui-preview-browser-b0e096b117d7b7d757893f90d42381b8b0607a3b` was preserved.
- The CI workflow run created by the `run:acceptance` label was correctly SKIPPED and is not CI evidence.
- Before launching `run:ci`, Mira verified the current `.github/workflows/ci.yml`: on `pull_request:labeled` both CI jobs use default `actions/checkout` without `ref`. GitHub's current official contract sets `GITHUB_REF` for open pull requests to `refs/pull/<n>/merge` and default checkout therefore tests the merge branch, not the exact PR head.
- This conflicts with current `AGENTS.md`: coordinator CI/checks must validate the stable exact head. `workflow_dispatch` already has an exact-head verifier/check-out path, but the current connected GitHub toolset exposes no workflow-dispatch action, so Mira cannot use that fallback from this chat.
- Classification: **real current-task blocker outside P4 product/runtime code**. It is not future work because without an exact-head main CI run P4 coordinator PASS cannot be issued. P4 browser/runtime implementation itself remains source-review clean and acceptance-green.

### Correction package for Лёва

Required result: make the normal Mira-triggered `run:ci` path test the exact current PR head rather than the pull-request merge ref, while preserving the existing main CI checks/database jobs and the current manual `workflow_dispatch` exact-head behavior.

Done when:
- a `run:ci` label run resolves/checks out the PR head SHA explicitly for both `checks` and `database` jobs;
- a moved/closed PR cannot silently test a different revision;
- base-ref-dependent migration-history verification still receives the actual PR base ref;
- no unrelated CI scope or P4 product/runtime behavior changes.

After correction: new #418 exact head requires coordinator source/blast-radius review of the correction, then fresh `run:acceptance` as applicable and exact-head `run:ci`; P4 PASS only after both gates are green.


## CI exact-head correction — Лёва → Мира

**Новый stable #418 head: `f976deef53e547a98cac4ce2e8717c2418de1bc9`.** Base P3 unchanged. Correction commit f976dee: ровно 2 files, +107 −27 (`.github/workflows/ci.yml`, `.github/scripts/ci-exact-head.test.mjs`). Полный P4 diff: 4 commits / 12 files / +848 −27.

### Установленная причина и выбранное исправление

Официальные GitHub contracts подтверждают диагноз: для pull_request default GITHUB_SHA/ref относится к merge commit; checkout без ref следует event revision. Ручной workflow_dispatch уже проверял explicit PR head. Восстановлен этот же штатный resolver для обоих событий, без нового backend/dispatcher или изменения состава checks/database проверок.

- [GitHub pull_request events](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#pull_request)
- [Checkout PR HEAD instead of merge commit](https://github.com/actions/checkout/tree/v5#checkout-pull-request-head-commit-instead-of-merge-commit)

В обоих jobs удалён default event checkout. Общий обязательный resolver получает ожидаемые PR number/head/base из label event либо прежних workflow_dispatch inputs, читает live PR и отвергает closed/moved/retargeted/missing state до публикации outputs. Единственный checkout использует `steps.pr-context.outputs.head_sha`. Перемещение PR после resolver не может переключить checkout на новую ревизию: ref уже закреплён SHA. Migration guard получает фактический verified base ref из того же resolver; fetch-depth:0 в checks сохранён. Все существующие CI/DB шаги сохранены; добавлен только локальный regression guard test.

### Correction self-check

- Полный corrective diff и оба job paths source-reviewed, включая manual fallback, early API failure и base-ref-dependent migration guard.
- 19/19 offline tests PASS: выполняют **реальный shell resolver из YAML** в обоих jobs с fake gh JSON; подтверждают exact head/base outputs и отказ без outputs при moved head, closed PR, changed base, missing head/base/expected head, API failure. Отдельные workflow assertions защищают source event/manual bindings, один explicit checkout и передачу base ref.
- Existing migration-history tests: 5/5 PASS.
- ESLint нового mjs: PASS. YAML read-back: оба resolver обязательны, оба checkout pinned, migration base связан с resolver. git diff --check: PASS.
- Продуктовые source, P4 browser harness/build guards и их inputs не менялись. Предыдущее browser/anti-drift evidence остаётся evidence **original b0e096b**, а не выполненным прогоном нового head. Локально оно не повторялось без изменения runtime; новые coordinator gates на f976dee обязательны по correction package.
- GitHub CI/acceptance Лёва не запускал и их результаты не проверял. Никакой coordinator PASS нового head не заявлен.

**Следующая — Мира:** полный применимый corrected-head source/blast-radius review, затем `run:ci` и fresh applicable `run:acceptance` на f976deef53e547a98cac4ce2e8717c2418de1bc9. P4 HOLD до coordinator PASS; P5 не начат и после PASS уже назначен Лёве.


## Coordinator corrected-head review — PASS

- Reverified Draft #418 current exact `f976deef53e547a98cac4ce2e8717c2418de1bc9`; accepted P3 base remains `8f1e204f4ec4a422e5313037655192782813af47`.
- Previous reviewed P4 head `b0e096b…` → current head is exactly one commit, two files: `.github/workflows/ci.yml` and new `.github/scripts/ci-exact-head.test.mjs`; no runtime/browser/product source changed.
- Both `checks` and `database` jobs now always run the live-PR resolver for either `run:ci` label or `workflow_dispatch`. Event/input PR number, expected head and expected base are compared with live open PR state before any checkout output is published.
- Each job has exactly one checkout and pins `ref` to `steps.pr-context.outputs.head_sha`. The previous default pull-request merge-ref checkout path is removed.
- The checks job preserves `fetch-depth: 0`; migration-history verification receives `steps.pr-context.outputs.base_ref`, preserving the accepted base-dependent contract.
- Existing checks/database test/build/smoke scope is unchanged. Correction adds only the offline regression test for the resolver/workflow contract.
- Regression test exercises the actual resolver shell extracted from both jobs and fail-closed cases for moved head, closed PR, retargeted base, missing values and API failure, and checks single pinned checkout/base propagation.
- Manual dispatch behavior remains the same contract: required PR/head/base inputs are verified against the live PR and the verified head is checked out.
- Because the correction diff does not touch P4 runtime/browser source, the prior 3/3 runtime/blast-radius source review remains applicable to those unchanged files. Per AGENTS, the new implementation exact head still requires fresh applicable PR gates before P4 PASS.
- **Corrected-head source/blast-radius review: PASS. No open finding.** Next allowed action: fresh `run:ci` and `run:acceptance` on unchanged exact `f976deef…`, followed by full result analysis.


## Coordinator corrected-head execution — HOLD / Complaint convergence

- Tested #418 exact `f976deef53e547a98cac4ce2e8717c2418de1bc9` after corrected-head source review PASS.
- `run:acceptance`: run `47005907623` — **SUCCESS** on exact head. P4 browser suite 6/6 PASS; `page_errors=[]`; `unexpected_network=[]`; artifact `ui-preview-browser-f976deef53e547a98cac4ce2e8717c2418de1bc9` preserved.
- `run:ci`: run `47005902986` exercised the corrected exact-head path. Both `database` and `checks` successfully resolved the live open PR, verified expected head/base and checked out the verified exact SHA. The prior merge-ref blocker is therefore closed.
- `database` job `143910828656`: **SUCCESS**. PostgreSQL 17 migrations/constraints, schema/privilege/provisioning checks, Worker build/Hyperdrive smoke, Complaints HTTP smoke, AccountState and Owner smokes all PASS.
- `checks` job `143910828685`: all pre-Test steps PASS: exact-head resolver/checkout, migration-history + new exact-head regression guard, lint, typecheck, P0 error identity/build/Chromium smoke and P1 import/build/Chromium proof.
- Test result: **297/298 files PASS; 3839/3840 tests PASS**. Sole failure: `app/ui-preview/p3/forum-interactions.test.tsx` → Complaint lifecycle → after one real Note submit, the 10s terminal wait at line 426 still observed Case `version:3`, `notes.total:0` instead of `version:4`, one confidential note. The test file itself is unchanged from accepted P3.
- Because Test failed, checks-job production Build, UI-preview Build, migration metadata and Drizzle parity did not execute. They remain unverified on this head and must run after correction.

### Diagnosis

- This is the same real fetcher action → route revalidation → committed loader/DOM convergence class previously corrected in P3 F43–F45. The earlier 1s waits were raised locally to 10s, but the current full P4 suite demonstrates that this boundary is still not reliable under full-suite load.
- Accepted P3 CI had the same Complaint file PASS; current P4 correction changed only CI workflow/test files, not Complaint/product runtime code. Current exact-head P4 Chromium acceptance also exercised real Complaint submit/note/stale-Decision/Decision flow successfully. **No product defect is established.**
- Current full unit suite was materially slower than accepted P3 (254.21s vs 183.13s), and the Complaint test failed exactly at the bounded terminal wait with the previous loader projection still mounted. This supports a harness convergence/timing blocker; runner-load cause itself is not asserted beyond the observed timing evidence.
- Same-class scan is complete for the remainder of this blocked Complaint scenario. Do not wait for another CI run to discover the next equivalent boundary. The downstream real Decision submit, participant Appeal submit and moderator Appeal resolve all continue through the same fetcher/action/revalidation terminal-state pattern and were not reached in this run because Note convergence stopped the scenario. Priority transitions already executed successfully in this run and are not reopened. Local Accept-changes, context GET expansion and notification redirect remain different mechanisms and are not findings.

### P4-F01 — Complaint terminal convergence remains load-sensitive

Required result: make the complete existing Complaint lifecycle test reliably prove the real mutation/revalidation terminal states under the full P4 suite, including the currently failing Note state and the downstream same-class Decision/Appeal mutation boundaries, without weakening semantics or changing product behavior.

Done when:
- one real Note submit still proves exact Case v4, exactly one confidential note, current cleared Note form and stale Decision state;
- recovered Decision still proves exactly one real submit and exact resolved Case v5/outcome/reasoning before downstream navigation;
- participant Appeal and moderator Appeal resolution still prove their exact terminal persisted/revalidated states and existing queue/history/notification/effective-outcome assertions;
- no fake actionData/direct capability mutation/manual state injection, arbitrary sleeps, retries or global Testing Library/Vitest timeout changes;
- no product/runtime/schema/dependency/public-contract change unless new concrete evidence independently establishes one;
- current priority transitions and unrelated scenario mechanisms remain unchanged unless the correction itself creates a demonstrated need.

After correction: new #418 exact head requires Mira corrected-head source/blast-radius review, then fresh `run:ci` and applicable `run:acceptance`. P4 remains HOLD; P5 remains inactive.


## P4-F01 — Complaint lifecycle correction — Лёва → Мира

Stable published #418 head: `cc1e577d867cbd17b30eeb04cb082a0b9a5e5190`; accepted P3 base unchanged. Correction changes only `app/ui-preview/p3/forum-interactions.test.tsx`: +7 −2. Product/runtime, schema, dependencies, CI and timeouts are unchanged.

### Confirmed diagnosis

The old isolated scenario passed locally; increasing convergence waits was not supported as a root fix. Local diagnostic subscriptions then observed this exact loader-data sequence after one successful real Note mutation:

```text
Case v3 → v4, router revalidation=loading, navigation=idle
Case v4 → v3, router revalidation=idle, navigation=idle
```

At the later Decision readiness failure, the router still had Case v3, no active fetchers, while the actual reviewed-version input was v4 and the real product stale-version guard correctly disabled submit. This is stale replacement by an earlier background revalidation, rather than a mutation that merely needs a longer wait.

Source chain: visible-document ComplaintActivity issues its initial/interval activity POST; a successful POST launches revalidate(). The existing scenario also exercises that activity endpoint explicitly. The automatic background read can capture the pre-Note Case while the real fetcher action/revalidation subsequently produces v4; the older uninterrupted revalidation can then replace the loader projection. The observed sequence and the corresponding React Router 8.3.1 source establish this jsdom fixture race. Production/visible-browser concurrency behavior was not independently established by this diagnosis.

### Minimal final change

The existing lifecycle test now scopes `document.visibilityState` to hidden before mount, matching its already-explicit activity-request model. ComplaintActivity and online-presence mount/interval pings therefore do not introduce unrelated background revalidation. The two explicit real activity POSTs remain unchanged. The getter is restored on mount failure and in a nested finally after fixture cleanup, including when cleanup throws.

Every original command, semantic assertion and wait budget is byte-identical: exact Note v4/one confidential note/cleared form/stale Decision; recovered Decision v5/outcome/reasoning; Appeal creation/resolution; queues/history/notification/effective outcome; priorities and unrelated scenarios. Temporary async-pipeline observers and diagnostic logging were removed. There is no fake actionData, direct domain/capability mutation, retry/sleep or timeout change.

This is an isolated jsdom lifecycle fixture. Existing P4 Chromium acceptance continues to exercise the original controls with a real visible document; no claim is made that this test-environment change fixes a product/browser revalidation algorithm.

### Author checks

- All 59 interaction tests PASS, including the complete unchanged Complaint semantic sequence.
- Full project TypeScript check PASS; targeted ESLint and git diff --check PASS.
- Mechanical reverse comparison confirmed every original assertion, command, budget and unrelated scenario byte-identical after removing just setup/cleanup visibility changes.
- Full unit suite on committed cc1e577: **298/298 files, 3840/3840 tests PASS** (`vitest run --maxWorkers=2`, 310.20s). This was a local author run, not GitHub CI.
- No GitHub CI/acceptance launched or inspected by Лёва. Mira owns new corrected-head review and fresh applicable gates. P4 HOLD until coordinator PASS; P5 inactive.


## Coordinator P4-F01 corrected-head review — PASS

- Reverified Draft #418 current exact `cc1e577d867cbd17b30eeb04cb082a0b9a5e5190`; accepted P3 base remains `8f1e204f4ec4a422e5313037655192782813af47`.
- Previous tested head `f976deef…` → current head is exactly one commit / one file / +7 −2: only `app/ui-preview/p3/forum-interactions.test.tsx`. No product/runtime/CI/schema/dependency file changed.
- Reviewed the complete changed Complaint lifecycle scenario, mount/cleanup chain, `ComplaintActivity`, `ComplaintReviewView`, and the only repository application uses of `document.visibilityState` relevant to this fixture.
- The prior CI failure was not just a short timeout: diagnostics established a post-Note sequence where loader data reached Case v4 during revalidation and was later replaced by an older v3 snapshot. `ComplaintActivity` starts an automatic POST on visible mount and calls `revalidate()` after success, so an earlier activity-triggered read can overlap the real Note fetcher action/revalidation.
- The correction isolates this jsdom lifecycle by mocking document visibility to `hidden` before mount. That suppresses automatic visibility/interval ComplaintActivity pings while leaving the scenario's two explicit real activity POSTs unchanged. It also suppresses supplemental OnlinePresenceHeartbeat pings for this one test; that heartbeat is not part of the Complaint contract under test and does not replace any asserted interaction.
- Cleanup is fail-safe: if mount rejects, the visibility spy is restored immediately; after successful mount, nested `finally` restores the getter even if fixture cleanup throws.
- Mechanical predecessor→current diff confirms every existing Note/Decision/Appeal command, exact semantic assertion and wait budget is unchanged. Priority transitions, history/queue/notification/effective-outcome checks and downstream Appeal assertions remain intact.
- Current P4 Chromium acceptance continues to cover the original visible-document Complaint flow using real browser controls; this fixture change does not claim a production/browser algorithm change.
- No arbitrary sleep/retry, timeout inflation, fake actionData, direct capability/domain mutation, manual product state injection or product behavior change is introduced.
- **P4-F01 corrected-head source/blast-radius review: PASS. Open findings: 0.** Fresh coordinator `run:ci` and applicable `run:acceptance` are now allowed on unchanged exact `cc1e577d…`; no P4 PASS is claimed before both gates are analyzed.


## Coordinator final gate — P4 PASS

- Stable implementation head remained `cc1e577d867cbd17b30eeb04cb082a0b9a5e5190` throughout the renewed gates; accepted P3 base remains `8f1e204f4ec4a422e5313037655192782813af47`.
- Coordinator source/blast-radius review for P4-F01 was already PASS with open findings 0 before execution.
- `run:acceptance` → UI preview browser acceptance run `47014075097`: **SUCCESS** on exact head.
  - all six P4 cases PASS, including visible-browser Complaint submit/review/note/decision;
  - `page_errors=[]` and `unexpected_network=[]`;
  - evidence artifact `ui-preview-browser-cc1e577d867cbd17b30eeb04cb082a0b9a5e5190` preserved (artifact id `15674503654`).
- `run:ci` → CI run `47014067566`: **SUCCESS** on exact head.
  - `checks` job `143938994730`: SUCCESS;
  - `database` job `143938995080`: SUCCESS.
- Exact-head resolver/verified checkout PASS in both CI jobs. Migration/exact-head guards, lint, typecheck, P0 build/Chromium, P1 build/Chromium all PASS.
- Full unit suite: **298/298 files, 3840/3840 tests PASS**. `app/ui-preview/p3/forum-interactions.test.tsx`: **59/59 PASS**; the corrected Complaint lifecycle completed under full CI load.
- Production Build, UI-preview Build, migration metadata and Drizzle schema parity all PASS.
- Database job passed PostgreSQL 17 migrations/constraints, schema/privilege/provisioning checks, Worker build/Hyperdrive smoke, Complaints HTTP smoke, AccountState and Owner smokes.
- Commit workflow inventory for this exact head contains only the two expected one-shot control runs, CI and P4 browser acceptance. Opposite-label CI/browser runs are intentionally SKIPPED; both manual control runs SUCCESS. No additional acceptance workflow is applicable to this P4 diff.
- **Coordinator result: P4 PASS on exact `cc1e577d867cbd17b30eeb04cb082a0b9a5e5190`.** P4 is closed. Next bounded stage is P5, already assigned to Лёва. P5 implementation must start from this accepted P4 head and stop for a new coordinator checkpoint after author self-check.
