Этот файл хранит точный author handoff Stage I и границы доказанного для coordinator checkpoint.

# Stage I — reserve, budget и общий приёмочный срез

Draft implementation: [#417](https://github.com/iliya1947/vico-forum/pull/417).
Stable exact head: `c95c47637037f6b0e86027d06e790de54a1fedaf`.
Branch: `feature/chatgpt-forum-control-stage-i`.
Stacked base: accepted H `e959a7a1c6a97ac24cbb9c11e0159d1445244bb9`.
Автор — Лёва по активному прямому назначению. Coordinator checkpoint ожидается; никакой PASS себе не присвоен.

## Что реализовано

1. `app/forum-control/recovery.server.ts`: fixed GitHub OIDC issuer/JWKS; настоящий RS256 verification; bounded token/keys/claims; exact numeric repo/owner, private visibility, workflow/ref/commit SHA, event/runner/first attempt; нет token-controlled key URL, redirect или workflow discovery. Signing keys live GitHub JWKS просмотрены как публичные данные, формат совместим с проверкой alg/use/kty/kid/n/e. Subject может быть account-customized; не заменяет immutable numeric/workflow claims.
2. `github-transport.server.ts`: optional fixed workflow dispatch по original App comment ID. Default client остаётся Issues-only и не имеет dispatch method. Actions:write запрашивается/проверяется только в явно настроенной recovery composition. REST `2026-03-10` dispatch проверяет актуальный 200 run metadata response; URL не открывается и не выдаётся как domain receipt.
3. `overview-ingress.server.ts`: optional `/recover` и `/actions`, отсутствующие без config; original live OAuth/session/grant и write scope для write recovery; bounded age/TTL, отсутствие started/finished, verified original private App comment. Callback требует независимо OIDC + actual App comment + reservation + native current grant. Затем общий `execute`/`claim` path, без второго domain executor. `/status` резерв не запускает.
4. `request-store.server.ts`: одна durable reservation до внешнего IO, под прежними account/session/grant/request locks. Lost dispatch ACK сохраняет reservation и charge; второй job не отправляется. Разрешён unstarted registered request и accepted request с потерянным wake. Started/unknown/finished/expired не переисполняются. Поздний webhook и Actions сходятся в прежнем единственном claim и native receipt.
5. `budget.server.ts`: global account-wide UTC window, не зависящий от session/grant/client rebinding. Atomic INSERT/CAS debit; request ceiling до introspection/GitHub/domain work, zero limit — 429 без DB в ingress; отдельный recovery ceiling. Structural limits <=10000 requests и <=10 recovery reservations/day — не утверждение о доступном account allowance. Unknown ACK не возвращает бюджет. Старые aggregate windows чистятся bounded opportunistic prune.
6. `drizzle/0085_forum_control_reserve_budget.sql`, schema/journal/snapshot: одна transport budget table и два nullable reservation columns existing request table. Local web capability/positive mutation+lock probes и localization deny обновлены. Deployment ACL не применялся.
7. `.github/workflows/forum-control-recovery.yml`: inert private-inbox template, workflow_dispatch только original comment ID; explicit enabled-variable/private-repo job gate; Issues:read + id-token:write, две минуты, без checkout/install/artifacts/forum credentials. Runner читает bounded original comment и пересылает только opaque envelope; не исполняет issue content.
8. [STAGE6.md](STAGE6.md): отдельный account/UX/$0 протокол до внешней активации, включая невозможность считать soft/new budget доказательством hard stop. [Bounded implementation map](PLAN.md). Постоянные docs/PROJECT_STATE — отдельный docs PR после завершения feature review.

Production `workers/app.ts` activation/config и прочие domain writers не менялись. User AI/Admin AI tracks не затронуты. Нет нового model-facing recovery executor, cron, event subscriptions или постоянного poller. Native schema/control operations ниже accepted H сохранены.

## Подготовленные сценарии, не выполнены автором

- `app/forum-control/stage-i-contract.test.ts`: полный closed A–H read/inspection/write registry (43 writes), реальная RSA-подпись и local JWKS; подмена всех значимых claims, invalid key/signature/issuer/audience/ref/workflow/event/runner/expiry, отказ/redirect/duplicate keys; conditional Actions authority и точный dispatch payload; zero budget без query.
- `tests/database/forum-control-stage-i.test.ts`: полный disposable migration chain; concurrent account debits exact cap на двух Clients; separate recovery cap; один reservation/lost-ACK charge; unreserved/mismatched comment/ref; accepted-lost-wake и competing native claims; too-early/foreign/revoked/expired reservation denial. Native store/grant admission, не fake command authority.
- `tests/browser/forum-control/{check.py,worker-entry.ts,config.ts,seed.ts}`: existing genuine OAuth/MCP→local private GitHub→built Worker→PostgreSQL→published receipt дополнен lost-webhook read, recovered native Pin и late-webhook race; повтор original step не создаёт job/event; actual signed synthetic OIDC passes production verifier while bad repo/workflow/audience/event is denied; request/status zero budget rejects before native work; mixed Forum/Complaints compound+bulk; отсутствие private markers в GitHub.
- Local GitHub fixture эмулирует dispatch API и OIDC runner callback. Настоящий hosted GitHub job/реальные OIDC tokens не запускались. Embedded workflow JS прошёл только syntax/source inspection.
- Fixture-only aggregate instrumentation считает SQL Client calls, физические Worker entries, GitHub/JWKS calls и wall time; не сохраняет SQL text/params/DTO. Synthetic full Users page содержит 25 элементов и cursor. Samples: `ordinary-read`, `full-read-page`, `recovered-write-dispatch`, `full-single-goal`, `mixed-family-bulk-goal`. Включён probe overhead. Это **не** deployed CPU/Hyperdrive billing/остаток account quota; самих чисел пока нет, поскольку сценарии не запускались.
- Новый marker: `FORUM_CONTROL_BROWSER stage-i-oidc-reserve-webhook-race-once`. Existing OAuth native limiter/mint/refresh/final token reset+verifier не изменены; pending synchronous wait остаётся bounded и даёт reserve grace. Callback/signing/cost/budget test endpoints закрыты loopback/disposable DB/fixture secret и отсутствуют в production application.

## Author source / blast-radius self-check

Просмотрены вся I delta и затронутые A–H boundaries: exact Owner/native session/grant/scope binding; registration/accept/claim/execute/status/published/replay; accepted-vs-started/unknown transitions и expired reconciliation; native receipt ownership и отсутствие external IO внутри grant/request transaction; recovery/window locking and accounting, fail-closed unknown dispatch ACK, closed wire/registry и public projections; App permissions, private-inbox/author/API boundaries; OIDC криптография и bounded fixed fetch; workflow input/environment/shell isolation, no-secret logging; shared fixture request/status/native web flows, G/H retained scenarios и common partial/bulk semantics.

Выполнены только source checks:

- TypeScript `createSourceFile`: 11 изменённых/новых TS sources, 0 parse diagnostics; relative imports существуют; AST import-use scan не нашёл single-use imports.
- Python AST browser driver — valid.
- `node --check` для embedded recovery workflow JS и обоих изменённых privilege scripts — clean. YAML проверен чтением исходника; YAML parser локально отсутствует, workflow execution не проверялся.
- Generated Drizzle snapshot structurally compared с 0084: изменён только `forum_control_request` (ровно `recovery_reserved_at`, `recovery_comment_id`), добавлен только `forum_control_budget`, остальные tables/metadata без drift. Drizzle generate выполнен как author source-generation, без подключения к БД; migrations не применялись.
- `git diff --check` — clean; accepted H head/stacked base проверен, implementation worktree clean после commit.
- Сверены официальные [GitHub workflow dispatch REST](https://docs.github.com/en/rest/actions/workflows#create-a-workflow-dispatch-event), [Actions OIDC](https://docs.github.com/en/actions/reference/security/oidc), [public JWKS](https://token.actions.githubusercontent.com/.well-known/jwks), [GitHub budget controls](https://docs.github.com/en/billing/how-tos/set-up-budgets), [budget limitations](https://docs.github.com/en/billing/concepts/budgets-and-alerts), [Workers](https://developers.cloudflare.com/workers/platform/limits/) и [Hyperdrive](https://developers.cloudflare.com/hyperdrive/platform/pricing/). Account-specific gates не выводятся из общей документации.

Это author source inspection, не независимый review и не runtime PASS.

## Непроверенное и передача

**Информация не проверена:** compiler/typecheck/lint, unit/database tests, builds, CI, connected Chromium/Worker execution, actual aggregate measurements/timing/CPU, реальные Site/Project permissions/card behavior, production migrations/ACL/config/secrets, real GitHub hosted workflow/OIDC и billing/remaining quota/hard stops. Лёва их не запускал и не анализировал; внешняя активация отсутствует.

Мире: полностью проверить bounded I и blast radius на exact #417 head. Не использовать CI вместо незавершённого review; source findings передать одним полным correction package. Только source-clean head передавать на применимые coordinator CI/database/browser/ACL/migration checks, включая inherited A–H suite, новый I marker и aggregate cost samples. Автор не запрашивает labels и не анализирует runs.

После coordinator PASS I — организовать финальную сборку A–I в #399 по AGENTS, final author self-check, whole-feature review и независимого неавтора. Не выполнять intermediate merge, consolidation до checkpoint или Stage-6 activation в рамках этого handoff. Permanent docs PR — отдельно по факту. Поскольку Лёва автор G/H/I, независимую whole-feature проверку он выполнять не может.
