Этот файл хранит начало R5 и актуальные границы проверки транспортного слоя preview.

# R5 — в работе

R4 завершён с HOLD; исправления пока не назначаются. Exact #373 `9206ffe586479c1149f4409e4222490507a78136`. Проверять local HTTP/fetch/XHR и StaticHandler целиком, включая native/unknown resource boundaries, request normalization/origin/method/body, preserved status/headers/data, redirect, abort/response lifecycle, unsupported/late behavior. Продолжить с полной точной переписи handlers, callers и тестов, не засчитывать старые R5 результаты и не выполнять CI. Для выявленных проблем только defensive diagnosis без эксплуатирующих входов или воспроизведений.

## Exact source corpus, первый проход

Локальный read-only Git object сверён на полный SHA. В `app` + `workers`, без test/spec, найдены 43 текстовых сигнала прямого fetch/XHR/sendBeacon/captured transport (включая diagnostics и infrastructure). Это не автоматический verdict; сгруппировать lexical hit с его реальным consumer и handler. All producer paths:

| Исходник | Строки |
|---|---|
| `app/auth/account-security-view.tsx` | 37 |
| `app/auth/auth-client.ts` | 4,19,53 |
| `app/auth/credential-recovery-client.ts` | 13 |
| `app/complaints/queue-view.tsx` | 56 |
| `app/forum/editor-attachments.tsx` | 151,154,216,235 |
| `app/forum/markdown-editor.tsx` | 466 |
| `app/forum/online-presence-heartbeat.tsx` | 18 |
| `app/profile/lifecycle-control.tsx` | 58 |
| `app/ui-preview/p0/resource-transport.ts` | 98 |
| `app/ui-preview/p0/xhr-transport.ts` | 6,23,78,148,150,178,181,188,189 |
| `app/ui-preview/p1/main.ts` | 112,121,144,177,229,242,254,265,275,285,311,319,332,351,354 |
| `app/ui-preview/p3/resource-download.ts` | 4,23 |
| `app/ui-preview/p3/runtime.ts` | 51,141 |
| `workers/app.ts` | 218 |

- Auth account/settings uses original POST with actor/session, no-store/referrer and error redirect (`app/auth/account-security-view.tsx:37–45`), signup and verification share real local resource (`auth-client.ts:4,17–29,49–63`), recovery uses its own scope/session (`credential-recovery-client.ts:9–22`). Better Auth SDK instantiated at module evaluation, so bootstrap installation ordering is meaningful; no actual Google provider run.
- Mentions uses fixed locale-relative real resource and AbortSignal in `forum/markdown-editor.tsx:462–476`; no false candidate list on missing/error/abort. Complaint activity/presence/Owner and editor attachment callers reviewed in separate scopes.
- P1 diagnostic paths are not the final public runtime; Worker app factory remains the production caller in its own mode. The maintained reference to a production fetch is not an executed browser capability by itself.

### Open source issue — native static class is broader than artifact boundary

Exact `p0/resource-transport.ts:113–128,182–210,228–248,282–285`: dispatch protects concrete generated API routes and denies cross-origin at initiation, but native asset acceptance is based on unmatched file-shaped same-origin GET/HEAD. That accepts more than a verified artifact/static-resource class; direct native delegation uses fetch redirect mode untouched, so final redirect destination is not gated by the preview's local redirects/origin checks. An app-looking fallback could be misclassified, and the code does not establish a closed native egress boundary. This is a source boundary observation, not evidence an actual Pages host redirected to an external destination or an instruction to reproduce it. Qualify all fetch/XHR static delegation paths together against PLAN, and keep actual network/artifact validation separate.

R5 пока открыт. Не начинать R6 и не запускать CI.
