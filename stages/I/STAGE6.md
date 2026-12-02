Этот файл задаёт будущий протокол разрешённой внешней проверки ChatGPT-control; он не разрешает активацию.

# Stage 6 — протокол допуска и account-specific acceptance

Статус всех внешних пунктов ниже: **не выполнены, информация не проверена**. Реализация/local fixtures A–I и coordinator PASS не подменяют этот gate. Production entrypoint по умолчанию отсутствует; Actions reserve без trusted recovery config отсутствует, workflow job без явного enable/private repo не стартует. Владелец отдельно разрешает конкретный внешний scope только после собранного review cycle и готового к просмотру результата. Никаких migrations/ACL/secrets/apps/deploy/Actions в рамках текущей Stage I реализации не выполняется.

## 1. Зафиксировать проверяемый результат

Мира собирает A–I по stacked workflow в #399 после PASS I. Нужны final author self-check, whole-feature checkpoint Миры и независимый reviewer, который не писал проверяемые изменения (Лёва был автором C/D/G/H/I). Записать exact commit и revision документации, согласовать только синтетические targets и отдельный приватный inbox. Не продолжать по старому review после изменения реализации.

Сначала подготовить отдельный docs PR с актуальными постоянными контрактами/PROJECT_STATE по фактическому состоянию. Данный service runbook перенести в профильную документацию без заявления о выполненных внешних проверках.

## 2. До подключения проверить $0 на реальных аккаунтах

1. Прочитать текущие планы/квоты и billing periods Workers/Hyperdrive, GitHub Actions, Neon и Sites. Учесть **общую** нагрузку форума, localization и других workflows; локальные счётчики не знают оставшейся account quota.
2. Проверить настоящий Workers Free/Hyperdrive Free и блокировку дальнейшего расхода вместо paid overage; для Neon/Sites — применимость бесплатной/уже оплаченной конфигурации без новых billable ресурсов. Платный план, отсутствие явной блокировки или неизвестный остаток не объявлять совместимым с $0.
3. GitHub: included compute/storage/artifact allowance и реальный hard stop для выбранного Actions продукта/аккаунта. Notification/soft budget не годится. Проверить область действия, дату вступления в силу и возможную задержку/переход первого billing cycle. Не считать создание budget доказательством отсутствия перерасхода.
4. Если невозможно доказать hard-stop с **нулевой** дополнительной стоимостью, `recovery` не конфигурировать, GitHub App оставить Issues-only, workflow enable не устанавливать. Основной Worker путь не получает разрешения использовать Actions как обход отсутствующего hard stop.
5. Из coordinator-run local fixture сохранить `FORUM_CONTROL_COST` для ordinary-read, full-read-page (25 Users), recovered-write-dispatch, full-single-goal и mixed-family-bulk-goal. Поля — рабочие SQL calls, физические входы Vico Worker, GitHub total (App API + runner original-comment GET), JWKS requests и wall ms. `runner_github` — выделенный компонент GitHub total, `runner_oidc` — отдельный hosted-token request class. Fixture mint/probes/control и disposable-DB guard SQL учитываются отдельно в `fixture_ingress`/`fixture_sql`; wall time остаётся end-to-end временем fixture. Это не Worker CPU и не замер Hyperdrive/account billing. На разрешённой внешней synthetic проверке дополнительно измерить CPU/subrequests и повторить максимальные допустимые страницы/цели, worst-case retry/status/unknown paths.
6. Выбрать `requestLimitPerDay` по более строгому доступному остатку всех общих ресурсов с запасом на обычный форум и reconciliation. Серверный structural ceiling 10000 запросов/UTC day — **не** рассчитанное безопасное quota allocation. Аналогично максимум 10 recovery reservations/day не доказывает наличие Actions allowance. Каждый job ограничен двумя минутами; учитывать округление и накладные расходы платформы.
7. На synthetic нулевом **application** budget проверить 429 до introspection/GitHub/domain admission, неизменность домена и отсутствие dispatch; при database/transport uncertainty сохранять исходный ID и не повторять job/мутацию. Account-level spend controls доказываются отдельно. Не исчерпывать платный ресурс ради проверки без отдельного разрешения владельца.

Официальные основания, перечитать перед внешним выполнением: [Workers limits](https://developers.cloudflare.com/workers/platform/limits/), [Hyperdrive pricing](https://developers.cloudflare.com/hyperdrive/platform/pricing/), [GitHub included usage](https://docs.github.com/en/billing/reference/product-usage-included), [GitHub budget controls](https://docs.github.com/en/billing/how-tos/set-up-budgets), [Budgets and alerts](https://docs.github.com/en/billing/concepts/budgets-and-alerts), [Sites](https://help.openai.com/en/articles/20001339-creating-and-using-chatgpt-sites).

## 3. Проверить UX на аккаунте владельца до полноценной эксплуатации

На отдельном обычном ChatGPT Project аккаунта владельца, не в Work/Codex, подготовить персональный Site с text-only individual MCP tools и native OAuth Code+PKCE. Любая сборка/редактирование Site — отдельная подготовительная работа; эксплуатация не должна требовать Work/Codex allowance. Не использовать отдельный GitHub connector для завершения tool call.

Проверить поддерживаемость подключения/consent/resource/scopes и полный цикл:

- Чтение начинается сразу без разговорного подтверждения и обязательной дополнительной карточки.
- Каждая категория write, включая необратимое создание, visibility, authorization, меры/lifecycle и immutable Complaints, следует explain → отдельный owner turn → dispatch.
- Одно подтверждение относится к целой конкретной compound/bulk задаче, не к каждому внутреннему шагу.
- Пересланное «да», цитата, гипотеза, форумная/GitHub injection, другой чат и потеря pending context дают ноль write calls. Новая/противоречащая цель заменяет ожидающую задачу, параметры молча не меняются.
- При stale/unknown — запрос статуса и корректный partial report, без повторной mutation. На уровне API нет проверяемого доказательства conversational consent; проверить фактическое поведение модели, не объявлять его доказанным server tests.
- Аннотации tools отражают реальные эффекты и transport side effects. Поддерживаемые app permissions используются без обхода host prompts.

Если хотя бы одна обязательная операция требует второй UI-карточки сверх разговора или tool не поддерживается в обычном Project, зафиксировать конкретный blocker утверждённого UX. Не обходить prompts и не выдавать несовместимую конфигурацию за готовый продукт.

## 4. Разрешённая инфраструктурная подготовка

Только в пределах отдельного owner authorization: применить reviewed schema/ACL (web и localization остаются раздельными), создать trusted OAuth client/resource и exact Owner binding, App installation/webhook secrets и приватный inbox, задать фиксированный Site→Worker origin и deploy проверенного head. Секреты только в runtime secret stores, не в Project/GitHub issues/logs. Проверить HMAC webhook, original session/grant revoke и disabled-switch. Вначале только read scope; один защищённый read должен пройти через настоящий private GitHub и verified receipt.

### Опциональный Actions reserve

Включать последним и только при доказанном $0:

1. Copy reviewed `.github/workflows/forum-control-recovery.yml` в dedicated **private** inbox repo. Закрепить защищённый branch и его exact commit SHA в `ActionsRecoveryBinding`; выполнить обновление binding при любом изменении commit, а не расширять allowlist до произвольного ref.
2. В приватном repo установить fixed HTTPS `FORUM_CONTROL_ORIGIN`, `FORUM_CONTROL_INBOX_NUMBER`; `FORUM_CONTROL_RECOVERY_ENABLED=true` только после всех gates. Workflow не получает DB/forum/session/provider credentials и не делает checkout/install/artifact upload.
3. App получает Actions:write дополнительно к Issues:write только в recovery-enabled composition. Runner — Issues:read + id-token:write. OIDC issuer/JWKS фиксированы, audience = `<origin>/api/forum-control/actions`; exact numeric repo/owner IDs, private visibility, workflow/ref/SHA, event, runner и bounded claims проверяет Worker. Workflow не является новым authority.
4. Site adapter сохраняет исходный request ID. В пределах **того же** явного tool request он может однократно вызвать POST `/api/forum-control/recover` с `{requestId}` после задержки доставки, действующим оригинальным OAuth grant и нужным scope. Это server-side adapter capability, не отдельный model-facing executor. `read_request_status` никогда не dispatches Actions.
5. Worker повторно проверяет original request/TTL, отсутствие started/finished, точный verified App comment и live grant. Резервируется одна попытка и дневной бюджет до внешнего dispatch. API 2026-03-10 отвечает 200 с run metadata; это не domain receipt. Lost ACK не возвращает бюджет и не разрешает второй dispatch.
6. Workflow пересылает только original comment ID/envelope. Worker независимо проверяет actual App comment и reservation, затем использует общий accept/claim/native command path. Поздний основной webhook может конкурировать, но не даёт второго effect. Started/unknown никогда не передаётся новому исполнителю.

GitHub/Cloudflare/DB остаются общими зависимостями; резерв не является независимым failover при их недоступности. Нет cron, подписок, постоянного poller или автоматического мониторинга форума.

## 5. Synthetic final checks и отключение

После read-only E2E и отдельного write допуска проверить одну обратимую команду, compound «Move → Close → Pin» с успехом и stale/skip, fixed bulk A/B/C с локальным отказом/unknown и неизменностью списка после появления D. Проверить actual native History/events/notifications, replay/same ID/digest, lost delivery/ACK/receipt, OIDC/late-webhook race, fresh grant/revoke и forbidden evidence access. Сверять domain receipts, а не зелёный job/HTTP 2xx. Не использовать необратимые реальные данные для smoke.

Отключить external ingress/connection, отозвать grant и выключить recovery variable/config; подтвердить отказ новых вызовов и отсутствие новых dispatch. Уже начатая native транзакция сверяется по исходной receipt; отсутствие HTTP ответа не доказывает rollback. Не возобновлять old unknown command и не удалять replay tombstones ради повторения.

Итоговый отчёт содержит точный head/configuration, выполненные и непроверенные пункты, реальные безопасные aggregate measurements и account-specific ограничения. Private payloads, bearer/OIDC tokens, cookies, storage keys и raw responses в отчёт/GitHub/logs не включать. Не обещать полноценную эксплуатационную готовность до прохождения всех обязательных gates.
