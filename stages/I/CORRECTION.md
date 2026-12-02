Этот файл хранит aggregate author correction после первого coordinator HOLD; закрытие findings подтверждает Мира.

# Stage I — correction I-F01…I-F07

Draft [#417](https://github.com/iliya1947/vico-forum/pull/417), stable exact head `a3e79feb8ade9ca3e899789faa0d5d051e0f3207`.
Accepted H/base unchanged: `e959a7a1c6a97ac24cbb9c11e0159d1445244bb9`.
Исходный reviewed head `c95c47637037f6b0e86027d06e790de54a1fedaf` — HOLD; [coordinator findings](REVIEW.md) не переобозначены автором как PASS.

## Исправления

| Finding | Изменение и подготовленное доказательство |
| --- | --- |
| I-F01 | `reserveRecovery` проверяет `created_at <= clock_timestamp() - interval '2 seconds'` под прежним request lock. Worker `Date.now()` исключён из grace. DB regression задаёт Worker clock ±24 часа и меняет только disposable DB age. |
| I-F02 | Mock runner реально GET-читает исходный App comment через GitHub fixture своим Issues:read credential. `github` включает App requests + runner GET; `runner_github` — выделенный компонент того же total. `runner_oidc` — отдельный hosted-token request class. Mock OIDC mint, fixture probes/control и disposable-DB guard SQL отделены в `fixture_ingress`/`fixture_sql` с request-local AsyncLocalStorage, включая guard на обычных ingress paths. |
| I-F03 | DB cases: started-but-unfinished до reservation и после reservation; revoke/expiry после reservation, затем callback/claim без исполнения и без refund. Browser: настоящий native OAuth refresh downscope того же grant; read-only bearer может читать status исходного unfinished write, но `/recover` получает 401 без reservation/dispatch. Это изолирует второй write-scope admission. |
| I-F04 | Browser проходит реальный `/recover`: GitHub fixture принимает job, возвращает 503 вместо ACK и удерживает callback. Повторные `/recover` получают 409, plain `/status` наблюдает pending без новых jobs; durable reservation/charge сохраняются. После release callback исходный Pin committed, replay возвращает тот же receipt, History event один. |
| I-F05 | Unit вызывает настоящий `createOverviewIngress` при limit=0 на всех пяти routes. DB factories, auth, GitHub и JWKS имеют throwing spies; ожидается 429 и ни одного обращения. Fixture DB guard не используется как zero-DB proof. |
| I-F06 | Production manifest target переведён на 0085; добавлены только budget table и два nullable request columns с точными catalog defaults/constraint hashes. Все прежние tables/functions/triggers/indexes/constraints сохранены. |
| I-F07 | Минимальный inherited OAuth fixture применяет transport-only 0085 после 0083, сохраняя пропуск domain migration 0084 и минимальную forum-independent схему. |

Новые browser markers: `stage-i-recovery-requires-original-write-scope`, `stage-i-dispatch-ack-status-only-once`; прежний `stage-i-oidc-reserve-webhook-race-once` сохранён. Для scope/ACK scenarios добавлены два независимых seed topics. Исходные OAuth/G/H scenarios и финальные limiter/refresh/reset проверки сохранены; временный scope-test grant не заменяет исходный grant остальных сценариев.

## Полная author source self-check

Повторно проверен весь cumulative Stage-I scope (21 файл относительно accepted H), а не только восемь файлов correction:

- original OAuth/session/Owner/grant и bearer scope; registration → App publication → webhook/recover → reservation → callback → single claim → native execution → terminal receipt → status/replay;
- DB-clock grace/TTL, revoke/expiry/started/finished, unreserved/mismatched callback, late webhook race и unknown dispatch/transaction acknowledgement без повторного effect;
- daily global UTC debits, account/session rebinding, lock order, reservation+charge atomicity, bounded retention и zero limit before IO;
- OIDC signature/fixed issuer/JWKS, exact private repo/owner/workflow/ref/SHA/event/runner identity; closed wire input, independent App comment verification, conditional App Actions authority;
- inert workflow input/environment isolation, no external activation, no forum secrets/checkout/artifacts, неизменность production application composition;
- migration/schema/snapshot/journal/production manifest/ACL probes; поиск всех transport migration consumers, включая минимальный OAuth fixture;
- browser callback call shape/counters, fixture async isolation, held-ACK lifecycle, native downscope identity, seed isolation, receipt/history assertions и inherited G/H/MCP/native web paths.

Доступные source checks: TypeScript `createSourceFile` + relative-import existence для всех 12 cumulative TS sources — 0 parse/import failures; Python AST valid; `git diff --check` clean. Schema manifest/journal target parity и семантическое сохранение всех прежних catalog entries проверены отдельно. Correction implementation worktree clean после commit.

### Источник schema metadata

Для source generation использован изолированный in-memory **PGlite 0.3.14 / PostgreSQL 17.5 (`server_version_num=170005`)** в scratch workspace. В нём применён только transport DDL 0080/0081/0082/0083/0085; штатный `readProductionSchemaSnapshot` прочитал catalog. Generation guard сравнил прежнюю request metadata с original manifest до добавления двух columns. В исходный full manifest перенесены только новый budget object и request columns; unrelated schema не пересоздавалась из частичной БД. Точные default/constraint hashes получены из PG17 catalog, а не угаданы. Официальные контракты: [PGlite](https://pglite.dev/docs/), [Better Auth refresh/downscope](https://better-auth.com/docs/plugins/oauth-provider/tokens). Production package/lockfile не изменены; внешняя БД не использовалась. Это source generation, не миграционный/runtime PASS.

## Непроверенное и следующий шаг

**Информация не проверена:** compiler/typecheck/lint, unit/database/browser execution, CI/builds, actual cost numbers/latency/CPU/billing, native refresh downscope в built fixture, real hosted job/OIDC, production schema/ACL/secrets/config и Site/Project UX. Тесты и CI автор не запускал и не анализировал. Все новые сценарии подготовлены по исходникам; их PASS не заявлен.

Следующая — **Мира**: повторить полный Stage-I source/contract/blast-radius checkpoint на exact head `a3e79feb8ade9ca3e899789faa0d5d051e0f3207`. Только source-clean head допускать к coordinator checks, включая inherited A–H, production manifest parity, минимальный OAuth fixture, Stage-I DB tests, оба новых markers, исходный race marker и пять cost samples. Не собирать stack до I PASS; external Stage 6 требует отдельного owner authorization. Независимый final whole-feature reviewer — другой агент, поскольку Лёва автор G/H/I.
