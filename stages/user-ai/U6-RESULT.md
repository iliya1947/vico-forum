Этот файл хранит текущий author handoff U6 и границы проверки Business-Лёвы.

# User AI U6 — correction 1

Дата: 03.12.2026. **Author correction U6-F01/F02 выполнена; coordinator closure/PASS pending.**

- Draft [#419](https://github.com/iliya1947/vico-forum/pull/419), branch `feature/user-ai-u6`, stable head `48b039d640354d3015c3928530d3ec8babae87c5`.
- Base — accepted U5 `d824b8fa85de9d9eeeb6eb50ab0fe1bc774e8628`; empty setup `ca3b7495d2cfe120333039efc476630ecc7da444`. Lower stages не переписаны.
- Предыдущий candidate `b489686e8103c661e510759e1a452e098959ca80` получил coordinator **HOLD**. [Полный review и требования](U6-REVIEW.md).
- Correction package меняет 9 paths двумя commits (`1026e28` implementation + `48b039d` test-only budget control), без partial handoff. Итог U6 — 18 paths; cumulative U1–U6 — 131 paths против plan baseline `99b40480cb4d777298aafb1ffae7f28cf0c6085d`.
- Автор — Business-Лёва. Следующая — Business-Мира задачи №2 для полного повторного U6 source/contract/blast-radius checkpoint; CI/acceptance только после SOURCE-CLEAN. Автор не принимает собственную работу и не является independent final reviewer.

## U6-F01 — unrelated AUTH-04 correction удалена

Оба файла `app/auth/account-security-lifecycle.server.ts` и `tests/database/auth-lifecycle-state.test.ts` восстановлены byte-for-byte к accepted U5. `git diff d824b8fa HEAD -- <оба файла>` пуст. В текущем bounded #419 нет изменений email-change writer/test.

Сам baseline дефект не исчез: SQL мог привести чужой native plaintext verification value к JSON до WHERE фильтра нужной записи. Его controlled before/after, исходный candidate и routing сохранены в [отдельной диагностике](../../research/auth-04-json-cast-baseline.md). Это отдельный auth маршрут; U6 не включает его реализацию. Не считать unrelated full-regression failure функциональным основанием расширять User AI scope.

## U6-F02 — stable task fence, exact attempt, обязательный event lifetime

1. Factory требует `task`, `attempt`, verified envelope, currentness proof и `lifetime.waitUntil` реального Worker/Queue event. Старый occurrence-only contract удалён; все repository consumers/tests обновлены. Production translation provider/consumer остаётся inactive.
2. `WorkersAiProvider` отдельно вычисляет stable HMAC `translation-task` и точный HMAC `(purpose, task, attempt)`. Старый `document` identity domain не изменён. Оpaque scope хранится в существующем legacy `document_key`; schema уже допускает nullable hash для любого purpose. Миграция/новая таблица/index/role/grant не нужны.
3. Admission требует scope для document/translation и под тем же account row lock исключает активный **тот же purpose + scope**. Unknown A блокирует B того же task; другой task не блокируется. Повтор уже завершённого exact B не получает ни второй charge, ни второй physical call.
4. Binding dispatch остаётся закрыт до успешной регистрации actual settlement continuation. Нет lifetime — factory/runner fail closed до admission; registration throws — physical calls=0, charged owned reservation безопасно completed как provably undispatched. Отдельный promise gate исключает гонку `Promise.resolve().then(binding.run)` с регистрацией.
5. Deadline response не снимает scope/concurrency. Known physical settlement проходит owned metadata reconciliation; failed/unknown charged attempts не refund. При аварии event unknown marker остаётся закрыт, cleanup/lease timer не доказывают физическое завершение. `waitUntil` не подменяет сам canonical translation job.
6. [Operations contract](U6-OPERATIONS.md) теперь явно описывает stable task/exact attempt/currentness/event lifetime и пределы runtime. Consumer/wiring/binding/cron/traffic не активированы.

### Дифференциальное доказательство и regressions

На прежнем bridge новый real-PG scenario `unknown physical A → retry B` **FAIL**: promise B resolved вместо ожидаемого admission denial. Бюджета и concurrency хватало; это не отрицательная проверка, прошедшая из-за исчерпания квоты.

После исправления тот же scenario **PASS**:

- A достигает UX deadline, но physical promise не settled; aging/cleanup не освобождают его;
- B с rotated approval key и той же stable identity/account не вызывает provider и не добавляет charge;
- независимый task с тем же attempt identifier проходит;
- после доказанного retryable settlement A новый B проходит ровно один раз; duplicate B denied;
- после completion активных attempts=0, итоговый ledger charged 1 800 000 micro-neurons / calls=3 (A + independent task + B), refund=0.

Дополнительно проверены task/attempt/domain identities без plaintext IDs, missing/throwing event registration до egress, invalid task/attempt, lost completion ACK, shared reserve с Consultant off, rotation и default-deny data policy. Existing real-PG fault matrix сохраняет reserve/startDispatch/complete/turn reconciliation для query/generation/document/translation; provider invocation не повторяется при metadata retry.

## Остальной U6 scope сохранён

- Shared approved configuration и inactive M2M100 factory используют тот же web account ledger и translation reserve.
- Hebrew `איך להשתיק נושא?` и imperative `השתק נושא` проходят оба intent/current-topic guards; current public topic route не заменяется `/he/filters`.
- Versioned `tests/browser/user-ai-u6/corpus.json` u6-v1: 66 queries, 22/locale, 22 cross-language/mixed/code cases. SHA-256 `b8749cb8188260c8d1123bfae798bf3cf1d71277d3bbbd7e3f9628dd1901e7aa`.
- Independent synthetic fixture не читает answer keys; реальные Better Auth/session/repository/index/admission, hidden/stale/secret controls, lexical baselines, EN/RU/HE desktop/mobile/RTL, cleanup/backfill/derived-row downgrade сохранены.
- Synthetic Recall@3/route/exact metrics не являются real-model language quality, live billing, token use, Free capacity или production SLA.

## Author verification на correction head

| Проверка | Результат |
| --- | --- |
| Targeted provider + consumer census | 2 files / 39 tests PASS |
| Real-PG U6 account + complete admission fault matrix | 2 files / 63 tests PASS (7 U6 + 56 inherited) |
| Before/after unknown A → retry B | До FAIL, после PASS; quota positive control и independent task включены |
| Targeted lint / node TypeScript | PASS |
| U2 native / U4 / U5 full F03 / U6 connected | PASS: U2 15/15 native groups; U4 retrieval; полный U5 F03; U6 66/66 corpus + locale/privacy/maintenance/downgrade |
| Full application suite | PASS: 263/263 files, 3527/3527 tests, 321.76s; без targeted rerun |
| Final full lint/typecheck/build/bundle boundaries | PASS: full lint (0 errors, один прежний warning), full typecheck, production/UI builds; client server-key/store isolation и отсутствие U6 fixture в ordinary server build |

Current corpus measurements: EN/RU/HE по 22 queries, 8 answerable retrieval cases/locale; synthetic Recall@3 и canonical routes по 100%, exact cases EN=4/RU=2/HE=3 по 100%, misses=0. 11 index rows, heap 24 576 B / total 106 496 B / vectors 10 320 B; 56 mock calls, reserved 153 486 391 micro-neurons, unresolved=0. Cleanup cleared=1, reindexed=1/physical call=1, hidden_indexed=false. UTF-8+configured-framing maxima query=103/document=178/generation=701, output cap=240. Local median request latency=215.5 ms, max=413.3 ms; это не live-model billing/latency/Free capacity.

Последний commit `48b039d` меняет только PG test policy/комментарий: дневной budget увеличен с 2m до 3m, translation reserve — с 1.6m до 2.6m, чтобы duplicate B проверялся при достаточной квоте. `git diff 1026e28..48b039d --name-only` содержит только `tests/database/user-ai-u6-account.test.ts`. Production/browser/workflow/corpus/application test inputs побайтово совпадают с источниками выполненных прогонов. На final fixture повторены все 63 real-PG tests (17.48s), lint и node TypeScript: PASS. Нового production change после замораживания implementation нет.

Local toolchain сохранён: Node 24.21.0, pnpm 12.3.4, PostgreSQL 17.6/local pgvector 0.8.0, Playwright 1.62.0/Chromium 156.0.8078.79. U2 использует настоящий Openbox/X11 Chrome/CDP `no_defaults`, без focus emulation; launcher меняет только channel на установленный executable. Workflow использует собственный Chrome и pgvector 0.8.2-pg17-trixie; exact-head coordinator execution не заменяется локальными прогонами.

Предыдущий candidate: full application 263/3525 PASS; весь DB scope 127/2097 был выполнен в batches с одним SA05 NOWAIT failure и full-file rerun 59/59 PASS. Один all-green full DB invocation не установлен. Это **не** полный DB результат correction head; current full coordinator DB gate остаётся у Миры. Unrelated AUTH-04/Owner baseline не исправляются и не маскируются ради зелёного U6 отчёта.

Author GitHub CI/acceptance не запускал и новые runs не анализировал. Raw cookies, actor/session IDs, provider payloads/captures и реальные secrets в artifacts/service report не экспортируются. Temporary wrangler/dev vars/build fixtures не входят в implementation.

## Whole-feature self-check / следующий gate

Повторно проверены все 18 U6 paths и cumulative contract/reverse consumers: request auth/off/GET, retrieval/current public revisions/leases, navigation/Editor context, query/generation/document identity/turn/replay, translation cost/reserve/data policy, exact-attempt vs stable-scope fencing, registration-before-dispatch, settlement/reconciliation/unknown retention и no-refund behavior. F01 проверен пустым auth diff; F02 — source trace и differential/provider/real-PG regressions. Подтверждённых оставшихся User AI source findings в author scope не установлено. Это author assessment, не coordinator closure.

Ошибки scope/retry reasoning записаны в `AGENT_ERRORS.md` и служебной копии `AGENT_LOGIC_ERRORS.md`; соответствующие common-log entries подготовлены для переноса в актуальный `main` через отдельный final docs PR, не через bounded implementation #419. Permanent docs/PROJECT_STATE не менялись. [Prepared operations](U6-OPERATIONS.md).

**Информация не проверена:** live account/Free/Paid settings/other consumers, actual token/framing/cost/retention, real RU/HE/EN/code model quality, deployed runtime/Queue limits/Hyperdrive/Neon/pgvector grants. Внешняя активация остаётся отдельным Stage-6 owner gate. Tasks #1/#3 не изменены.

**Следующая — Business-Мира:** повторить полный exact-head U6 source/whole-feature checkpoint на одном stable head, затем применимые coordinator checks только после SOURCE-CLEAN. #419 stacked draft/no separate merge. Final stack assembly и independent review — по AGENTS.md, reviewer должен быть другим агентом из-за авторства Лёвы в U5/U6.
