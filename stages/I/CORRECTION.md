Этот файл хранит текущий aggregate author correction; закрытие новых findings подтверждает Мира.

# Stage I — correction I-F01…I-F09

Draft [#417](https://github.com/iliya1947/vico-forum/pull/417), stable exact head `9c7f898b5aaeb8f0b4c881d0357257cc45e689ce`.
Accepted H/base unchanged: `e959a7a1c6a97ac24cbb9c11e0159d1445244bb9`.
Мира закрыла I-F01…I-F07 и дала source checkpoint PASS на `a3e79feb8ade9ca3e899789faa0d5d051e0f3207`; затем передала I-F08/I-F09 одним новым correction package. Текущий head ещё не проходил повторный coordinator checkpoint. [Coordinator review](REVIEW.md).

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
| I-F08 | Убран global DOM-only `JsonWebKey`. В `importKey` передаётся структурный объект с явно суженными RSA fields и spread исходного JWK: `key_ops`, `ext` и другая metadata остаются доступны WebCrypto. Runtime validation, fixed issuer/JWKS и algorithm не ослаблены. Добавлен отрицательный unit case для `key_ops=["sign"]`. |
| I-F09 | Native mint/downscope scenario перенесён целиком после inherited A–H/G coverage. Перед ним отдельный disposable token reset, после него прежний final reset. Нативный limiter включён внутри каждого сценария. Scope assertions и original credential restore не изменены; diagnostic очистки token bucket теперь нейтральный `oauth-token-budget-cleared-*`, final `--verify-token` и `final-token-budget-native-count-1` сохранены. |

Новые browser markers: `stage-i-recovery-requires-original-write-scope`, `stage-i-dispatch-ack-status-only-once`; прежний `stage-i-oidc-reserve-webhook-race-once` сохранён. Для scope/ACK scenarios добавлены два независимых seed topics. Исходные OAuth/G/H scenarios и финальные limiter/refresh/reset проверки сохранены; временный scope-test grant не заменяет исходный grant остальных сценариев.

## Полная author source self-check

Cumulative Stage-I source self-check охватывает 22 файла относительно accepted H. Вторая correction меняет четыре файла; принятые в первом source checkpoint contracts и неизменённые schema/ingress/store/workflow/ACL/fixture boundaries сохранены. Повторно прослежены:

- original OAuth/session/Owner/grant и bearer scope; registration → App publication → webhook/recover → reservation → callback → single claim → native execution → terminal receipt → status/replay;
- DB-clock grace/TTL, revoke/expiry/started/finished, unreserved/mismatched callback, late webhook race и unknown dispatch/transaction acknowledgement без повторного effect;
- daily global UTC debits, account/session rebinding, lock order, reservation+charge atomicity, bounded retention и zero limit before IO;
- OIDC signature/fixed issuer/JWKS, exact private repo/owner/workflow/ref/SHA/event/runner identity; closed wire input, independent App comment verification, conditional App Actions authority;
- inert workflow input/environment isolation, no external activation, no forum secrets/checkout/artifacts, неизменность production application composition;
- migration/schema/snapshot/journal/production manifest/ACL probes; поиск всех transport migration consumers, включая минимальный OAuth fixture;
- browser callback call shape/counters, fixture async isolation, held-ACK lifecycle, native downscope identity, seed isolation, receipt/history assertions и inherited G/H/MCP/native web paths.

Доступные source checks: TypeScript `createSourceFile` + relative-import existence для всех 13 cumulative TS sources — 0 parse/import failures; Python AST valid; `git diff --check` clean. Schema manifest/journal target parity и семантическое сохранение всех прежних catalog entries проверены отдельно. Correction implementation worktree clean после commit.

Для I-F08 прочитаны реальные Node WebCrypto JWK/importKey declarations и оба project tsconfigs (Node `lib=ES2022`, Worker DOM/Workers environment). Same-class поиск не оставил `JsonWebKey`/`JsonWebKeyImportParams` aliases в forum-control source/fixtures. Это source compatibility check, не compiler PASS.

Для I-F09 Python AST/source comparison подтвердил: F03 scope block перенесён байт-в-байт без изменения assertions; он находится после последнего inherited lifecycle marker, до final session scenario; ровно две token-reset boundaries. Source call census: **20 / 2 / 2** token requests соответственно inherited / scope / final paths (mint = один code exchange, g_refresh = один refresh). Никаких token resets внутри этих сценариев не добавлено. Прочитаны helper, workflow consumers и конечный session termination flow. Реальная native rate-limit execution не запускалась; числовой census — разбор исходника, не измерение.

### Источник schema metadata

Для source generation использован изолированный in-memory **PGlite 0.3.14 / PostgreSQL 17.5 (`server_version_num=170005`)** в scratch workspace. В нём применён только transport DDL 0080/0081/0082/0083/0085; штатный `readProductionSchemaSnapshot` прочитал catalog. Generation guard сравнил прежнюю request metadata с original manifest до добавления двух columns. В исходный full manifest перенесены только новый budget object и request columns; unrelated schema не пересоздавалась из частичной БД. Точные default/constraint hashes получены из PG17 catalog, а не угаданы. Официальные контракты: [PGlite](https://pglite.dev/docs/), [Better Auth refresh/downscope](https://better-auth.com/docs/plugins/oauth-provider/tokens). Production package/lockfile не изменены; внешняя БД не использовалась. Это source generation, не миграционный/runtime PASS.

## Непроверенное и следующий шаг

**Информация не проверена на новом head:** compiler/typecheck/lint, unit/database/browser execution, CI/builds, actual cost numbers/latency/CPU/billing, native refresh downscope в built fixture, real hosted job/OIDC, production schema/ACL/secrets/config и Site/Project UX. Тесты и CI автор не запускал и не анализировал. Все новые сценарии подготовлены по исходникам; их PASS не заявлен. Вторая correction не меняет зависимости, schema/migrations/manifest, production composition, native limiter configuration или external activation.

Следующая — **Мира**: повторить полный Stage-I source/contract/blast-radius checkpoint на exact head `9c7f898b5aaeb8f0b4c881d0357257cc45e689ce`. Только source-clean head допускать к coordinator checks, включая inherited A–H, production manifest parity, минимальный OAuth fixture, Stage-I DB tests, scope/ACK markers, исходный race marker, пять cost samples и полное прохождение downstream G/final-session scenarios после новых token boundaries. Проверить pinned typecheck и отрицательный JWK metadata case. Не собирать stack до I PASS; external Stage 6 требует отдельного owner authorization. Независимый final whole-feature reviewer — другой агент, поскольку Лёва автор G/H/I.
