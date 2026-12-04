# Final correction 7 — attachment replay expectation after visibility change

Назначение файла — единый bounded correction package после coordinator runtime gate Final correction 6.

Implementation PR: #399.
Correction base exact head: `50d787685748c40a881979b7ced53b3330f1306e`.
Current main: `9a7921d18c3ab2c36f99a8c32e48888e14dc9acc`.
Stage 6 inactive.

## Runtime gate result

Final correction 6 прошёл fresh coordinator source/blast-radius review до runtime.

Обязательный primary gate на exact head:
- Main CI `47237811619` — **SUCCESS**.
- 21 применимый acceptance primary census: **20 SUCCESS, 1 FAILURE**.
- Единственный implementation acceptance failure — Forum-control `47237829431` (#68), job `144721370796`.
- Все 20 sibling acceptance surfaces получили SUCCESS, включая AP-10, SA01/03/04/05/06/07/08, Forum structure, Watch/Bookmarks/Mute-Block, auth и Complaints.
- Из-за задержки обработки `pull_request:labeled` coordinator повторно эмитировал одноразовые labels до появления runs. Позднее GitHub доставил исходные events, поэтому образовалась лишняя duplicate wave. Она не является отдельным требуемым gate.
- Duplicate Forum-control `47238043463` (#70), job `144722114722`, независимо завершился тем же deterministic FAILURE.
- Два Manual PR test controls failures относятся к гонке снятия уже снятого one-shot label после delayed duplicate events, а не к реализации #399.
- Новых test triggers/reruns после подтверждения blocker не запускалось.

## FC6 result

Final correction 6 сохраняется.

Обе новые Forum-control попытки проходят прежние проблемные зоны:
- `r3-native-revalidation-outage-and-recovery`;
- `r2-nonwrite-poll-correlation`;
- все последующие видимые private-GitHub transport cycles до текущего blocker имеют полный `published-request → webhook HTTP 202 → published-receipt → verify`.

Предыдущий registered→unaccepted transport stall не является текущей точкой отказа. Explicit `Connection: close` не ослабляет acceptance и остаётся локальной protocol correction.

## FC7-01 — FC4 changed a normal replay page from stale to denied

Обе actual Forum-control attempts останавливаются после:
`FORUM_CONTROL_BROWSER stage-g-native-measure-appeal-outcomes-replay`
и до:
`FORUM_CONTROL_BROWSER fc-f01-native-attachment-continuation-and-privacy`.

Обе имеют одинаковые final DB counters:
`registered=533 accepted=496 started=496 finished=496 published=496 read_ok=359 denied=8 unavailable=0`.

Per-hop census после последнего marker в duplicate #70:
- 12 request publications;
- 12 webhook HTTP 202;
- 12 receipt publications;
- transport cycles полностью завершаются.

Эти 12 publications точно покрывают:
1. две M-04 ordinary read_topic pages;
2. две structural-byte pages;
3. пять attachment pages;
4. inspect_hide_post;
5. prepare_task;
6. hide_post write.

Следующее действие не публикует новый request: `assert_read_replay(first_split, first_split_args, ...)` переиспользует уже сохранённый requestId. Именно внутри него возникает failure.

### Установленная причина

В FC-F01 paging:
- `first_split_args` сохраняется из входных `fields` page_index=2;
- этот input использует **обычный timed post cursor после post #2**, а не attachment continuation;
- `first_split_cursor` отдельно сохраняет output cursor этой страницы и именно он содержит attachment continuation с `attachmentAfter + revisionId + visibilityVersion`.

После Hide post #3:
- повтор `first_split_args` остаётся валидным ordinary page read; native reader видит изменённую страницу с hidden tombstone;
- canonical revalidation поэтому правильно классифицирует immutable stored result как **`stale/projection-changed`**;
- отдельный `first_split_cursor` действительно становится недействительным attachment continuation: native `readTopicWithPosts()` проверяет hidden/revision/visibility mismatch и возвращает unavailable target, что canonical path переводит в **`denied/resource-unavailable`**.

Это подтверждается текущим production source:
- `db/forum-repository.ts` attachment-resume guard;
- `app/forum-control/canonical-reads.server.ts` typed revalidation;
- `app/forum-control/overview-ingress.server.ts` published-read status projection.

На coordinator-PASS predecessor `8300941444c1ba9599a381cc0cea77447c4340a9` эта же ordinary replay assertion ожидала `stale`. Final correction 4 ошибочно поменяла только её на `denied/resource-unavailable` вместе с R3-05 typed-denial work.

Классификация: **current-task acceptance-fixture regression**. Production/domain defect не подтверждён. Future/Stage-6 groundwork отсутствует.

## Same-class review complete

Проверены все текущие `assert_read_replay` call sites и FC4 изменения этого класса.

- Category source outage / retained outage expectations — корректны.
- Ordinary projection mutation cases (Attention/user snapshot) — корректно остаются stale.
- Protected inspection/prepare/read_task_status после фактического disappearance target — корректно используют typed `denied/target-unavailable`; это подтверждается `requireTarget()`, `requireCurrentStep()` и `revalidateProjection()`.
- FC-F01 ordinary first-split replay — единственный ошибочно переклассифицированный существующий case.
- FC-F01 **actual attachment continuation** через `first_split_cursor` после Hide и после Hide→Restore ABA должен по-прежнему оставаться denied и не раскрывать attachments.
- No second current-task finding найден в этом same-class scope.

## Correction scope

Закрыть FC7-01 минимально в acceptance fixture.

Требуемый результат:
1. Ordinary saved page replay после Hide отражает фактическую semantics `stale/projection-changed`.
2. Actual attachment continuation после Hide и после Hide→Restore ABA остаётся `denied/resource-unavailable` без protected payload.
3. Не менять production/domain revalidation, native reader, cursor shape, timeout, transport, fault injection или FC6 `Connection: close`, если отдельного нового доказательства production defect нет.
4. Не ослаблять assertions и не skip-ать FC-F01/R3 regression.
5. Выполнить same-class self-check всех `assert_read_replay` expectations после correction; первый найденный соседний defect не завершает проверку.

## Handoff criterion

Лена передаёт Мире один stable exact #399 head после:
- FC7-01 correction;
- полного source/blast-radius self-check correction delta;
- повторной same-class проверки replay status matrix;
- подтверждения, что actual attachment continuation privacy assertions остались строгими;
- подтверждения, что production/domain source не менялся без нового доказательства.

GitHub CI/browser/connected acceptance автор не запускает. Новый exact head сначала проходит coordinator source/blast-radius review Миры, затем только SOURCE-CLEAN разрешает следующий runtime gate.

Если source analysis опровергнет установленную классификацию или потребует production semantic change, остановиться и эскалировать, а не расширять correction автоматически.

## Author result — FC7-01 source-closed

Лена, #399 stable exact `293c6f6075c6db0266fb5e55f6d070b514e532ce`; one commit from `50d787685748c40a881979b7ced53b3330f1306e`, only `tests/browser/forum-control/check.py` (+5/-3). Main `9a7921d18c3ab2c36f99a8c32e48888e14dc9acc`.

Independent source diagnosis: expected attachment pages are [(0,0),(1,1)], [(2,200)], [(3,200)], [(3,200)], [(3,1),(4,0)]. Native `readTopicWithPosts` defers the entire later post when attachment lookahead crosses its boundary, so page 1 emits a plain timed post key for post 2. Page 2 consumes that key as first_split_args and emits a distinct attachmentAfter/revisionId/visibilityVersion continuation for post 3 as first_split_cursor. Ordinary cursor SQL uses strictly greater post key and returns the hidden tombstone after Hide; resume SQL uses >= and checks hidden/revision/visibility. `read_topic` maps missing native resume to denied/resource-unavailable, while revalidateReadResult compares valid fresh projection and nextCursor to immutable stored result and yields stale/projection-changed. Ingress result/reply preserves status, code, correlation and withholds old projection/receipt. Prior exact `8300941` fixture expected stale; FC4 changed the wrong expectation.

Correction restores stale/projection-changed for ordinary first_split_args replay and strengthens BOTH actual continuation assertions (after Hide and after Restore/ABA) to require exact denied/resource-unavailable, no result and validation against the existing read_topic output schema. No additional calls, no relaxed assertion, no production or cursor change.

Same-class census: all 12 assert_read_replay call sites checked (including loops): four category outage/recovery cases; retained projection missing/recovery; Attention unchanged/hidden target removal; protected inspect/prepare/status unchanged/target disappearance; first-split unchanged/changed; list_users unchanged/deactivation. The helper checks both same-ID ordinary replay and status, identity, exact outcome/code, schema, unavailable transport and protected-payload withholding; unchanged read-ok requires exact immutable receipt. Canonical read revalidation uses fresh typed failures or projection comparison, preflight requires current native target/step (resolve_help_signal disappearance throws target-unavailable); list and Attention mutations remain valid changed projections. No second current-task mismatch established. FC5 worker-entry and FC6 explicit Connection: close untouched; no changes outside the attachment assertion block.

Author source/blast-radius review complete; production/domain source unchanged. CI/compiler/tests/browser/connected acceptance not executed by author. Actual runtime remains unverified on this head. Next: Мира fresh coordinator source review then applicable runtime only after SOURCE-CLEAN. Stage 6 inactive.



## Coordinator review — SOURCE-CLEAN

Мира independently reviewed stable exact `293c6f6075c6db0266fb5e55f6d070b514e532ce`.

- Compare from FC6 head `50d787685748c40a881979b7ced53b3330f1306e`: one commit, one modified path, +5/-3.
- Exact patch changes only the intended FC-F01 assertion block.
- Ordinary `first_split_args` replay after Hide now requires `stale/projection-changed`.
- Both `first_split_cursor` attachment-continuation checks require exact `denied/resource-unavailable`, omit `result`, and validate against the existing `read_topic` output schema.
- `assert_read_replay` helper itself is unchanged.
- All 12 current call sites were enumerated; outside the intended FC-F01 call, their source is unchanged from the already-reviewed FC6 head. No second replay-status mismatch established.
- Compare confirms no production/domain, cursor, timeout, transport, fault-injection or recovery source changed. FC5 and FC6 corrections are untouched.
- Current main `9a7921d18c3ab2c36f99a8c32e48888e14dc9acc`; #399 head rechecked unchanged.

Verdict: **SOURCE-CLEAN**. Actual runtime on this head is still unverified. Next gate is Mira coordinator `run:ci` + `run:acceptance` on this exact head. Stage 6 inactive.


## Coordinator runtime — PASS

Frozen exact `293c6f6075c6db0266fb5e55f6d070b514e532ce`.

- Main CI `47244432985` / #10162: **SUCCESS**.
- Acceptance launched once after CI completion; no duplicate label wave.
- Manual PR test controls `47245143302`: SUCCESS; label auto-cleared.
- 21/21 applicable acceptance workflows: **SUCCESS**.
- Opposite CI `47245143497`: expected SKIPPED.
- Failures: 0. Active: 0.
- Forum-control `47245143301` / #72, job `144746405021`: **SUCCESS**.
- Forum-control log passes `fc-f01-native-attachment-continuation-and-privacy` and continues through final reader/account/session markers to `original-session-termination`.
- FC7-01 is runtime-closed on this exact head. The successful full run also passes the former FC6 transport-stall regions.

Coordinator verdict: **PASS**. Next gate is independent whole-feature review on the same frozen exact head; no more CI/acceptance unless implementation changes. Stage 6 inactive.
