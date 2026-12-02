Этот файл уточняет bounded реализацию принятого Stage I без изменения product scope root PLAN.

# Stage I — implementation slice

Base: accepted H `e959a7a1c6a97ac24cbb9c11e0159d1445244bb9`; отдельный stacked implementation PR. Автор — Лёва по активному назначению. Мира выполняет coordinator source review, затем сама запускает/анализирует применимые CI/acceptance.

1. Основной transport сохраняется. Опциональный reserve — отдельный trusted adapter endpoint `/recover`, original request ID, original live grant/scope, verified private App comment, unstarted/unexpired request и одна durable reservation до любого Actions IO. `/status` не запускает резерв. Callback `/actions` принимает только OIDC-подписанную fixed workflow identity и original App envelope, не args/actor/domain command.
2. OIDC: fixed issuer/JWKS, RS256 signature, bounded token/keys/timestamps, numeric repo/owner IDs, private repo, exact workflow/ref/commit SHA, workflow_dispatch/github-hosted/first attempt. Независимая GitHub API verification и native request/claim admission остаются обязательными. Нет нового executor или model-facing tool.
3. Один inert workflow template, без checkout/dependencies/artifacts/forum secrets, максимум 2 минуты, explicit variable + private-repo gate. App Actions permission появляется только при явном recovery-enabled composition. GitHub REST 2026-03-10 dispatch возвращает 200 run metadata, не domain success.
4. Одна account-wide UTC budget table и две nullable reservation columns в existing request table; schema/migration/journal/snapshot и local privilege probes согласуются. Request ceiling применяется до introspection/GitHub/domain work; zero limit закрывает вход без DB. Отдельный <=10/day recovery counter; rebind не сбрасывает ни один. Ambiguous ACK не возвращает reservation/budget и не разрешает повторный dispatch.
5. Сценарии: настоящие подписи/JWKS, closed complete A–H registry, concurrent PostgreSQL caps/claim и lost wake, grant/expiry/age/same reservation; built Worker + native OAuth + private GitHub fixture + synthetic OIDC + read/write recovery and late-webhook race; mixed-family fixed bulk; zero-budget gate; aggregate-only local SQL/HTTP/wall measurements для read/full page/dispatch/full goal/bulk.
6. Внешние account/permission-card/$0 свойства остаются непроверенными. [STAGE6.md](STAGE6.md) задаёт будущий явный протокол и условия сохранения recovery disabled. Permanent docs/PROJECT_STATE обновляются отдельным docs PR в конце задачи, не в implementation delta.

Ни production activation, ни external Actions, ни merge/consolidation chain до coordinator PASS I этим slice не разрешаются. User AI и Admin/Moderation AI не затронуты.
