# PROJECT_STATE.md

Последнее обновление: 2026-12-08

## Назначение

Этот файл фиксирует только **текущее фактическое состояние проекта**, известные актуальные ограничения и ближайший общий маршрут. Подробная история PR, implementation/CI/review checkpoints и завершённых corrections здесь не хранится.

История проекта: [`vico-control/archive/docs/PROJECT_HISTORY/PROJECT_HISTORY.md`](https://github.com/iliya1947/vico-control/blob/main/archive/docs/PROJECT_HISTORY/PROJECT_HISTORY.md).

Постоянные продуктовые и технические контракты находятся в профильных source-of-truth:

- [`PROJECT.md`](PROJECT.md) — продуктовый и технический baseline;
- [`ROADMAP.md`](ROADMAP.md) — последовательность этапов до production;
- [`docs/EDITOR.md`](docs/EDITOR.md) — Editor 2.0;
- [`docs/ADMIN_PANEL.md`](docs/ADMIN_PANEL.md) — обычная админ-панель;
- [`docs/SUPER_ADMIN.md`](docs/SUPER_ADMIN.md) — отдельный exact-Owner-only Super-admin;
- [`docs/SETTINGS.md`](docs/SETTINGS.md) — Settings и управление регистрацией;
- [`docs/moderation/COMPLAINTS.md`](docs/moderation/COMPLAINTS.md) — система жалоб;
- [`docs/auth/AUTHORIZATION.md`](docs/auth/AUTHORIZATION.md) — dynamic authorization;
- [`TRANSLATION_ARCHITECTURE.md`](TRANSLATION_ARCHITECTURE.md) и [`docs/translation/`](docs/translation/) — мультиязычность и переводы;
- [`docs/database/`](docs/database/) — migrations, Hyperdrive и external rollout;
- [`docs/UI_UX_PASS.md`](docs/UI_UX_PASS.md) — действующие требования к интерфейсу и рабочим сценариям.

Merge в `main` сам по себе не означает production rollout.

## Текущая фаза

Vico Forum находится в pre-release разработке.

- Stage 0–5 завершены в repository/local-CI path.
- Управление обычной структурой форума и перенос тем (Task 6) реализованы и merged в `main` в repository/local-CI; production rollout не выполнялся.
- Authentication lifecycle AUTH-01–AUTH-07 реализован и принят в repository/local-CI; внешняя активация остаётся Stage 6.
- Отдельная визуальная доводка отложена владельцем и не является условием пробного запуска.
- Ordinary Admin Panel AP-01–AP-11, owner/authorization redesign Stage 1–2, Settings SET-01–SET-06 и Super-admin SA-01–SA-08 реализованы в repository/local-CI. Super-admin включает AccountState enforcement, exact-Owner деактивацию аккаунта, все 12 измеряемых Monitoring-областей, общий source-aware History/Event log и финальный Overview; Infrastructure остаётся Stage-6 placeholder. Complaints ведутся отдельно.
- Stage 6 external integration поставлен владельцем на паузу и не продолжается без отдельного указания.
- Публичный production release не выполнен.
- Яна ведёт текущие форумные задачи, включая функциональные правки и документацию после передачи Светы.

## Repository baseline

Текущий baseline `main`:

- React Router `8.3.1` Framework Mode + SSR + TypeScript;
- React `19.3.0`, Vite `8.2.2`;
- Cloudflare Workers;
- Node `24.21.0`, pnpm `12.3.4`;
- PostgreSQL 17 + Drizzle ORM `0.45.2`;
- Better Auth `1.7.7` + PostgreSQL Drizzle adapter;
- generic `/:locale/*`, runtime `LocaleRegistry`, BCP-47, LTR/RTL и request-scoped i18next;
- repository migration history: `0000`–`0083` (Watch `0068_topic_watch`; Bookmarks `0069_topic_bookmarks`; personal Mute/Block `0070_personal_filters`; moderation visibility `0071_moderation_visibility_foundation`; forum structure `0072_forum_structure_foundation`; authentication lifecycle `0073`–`0078`: uniqueness, lifecycle budgets и auth observations; безопасность и производительность форума `0079`–`0083`);
- externally accepted migration evidence: `0000`–`0020`.

## Реализованный продукт

### Forum core

В repository/local-CI path реализованы:

- публичное чтение `категория → раздел → тема → сообщения`;
- Better Auth session boundary и `/api/auth/*`;
- Google OAuth и email/password authentication lifecycle с обязательным подтверждением email при регистрации;
- authenticated создание тем и ответов;
- safe Markdown rendering;
- transactional anti-spam cooldown;
- solved topics и best answer;
- immutable topic-title/post-body revisions с независимым source locale;
- редактирование заголовка своей темы через отдельный `forum.topic.title.editOwn`: authoritative ownership/AccountState, immutable revision + current-revision CAS, `sourceLocale: "und"` для изменённого текста, revision-bound translations и AP-10 restriction `posts.edit`;
- личное Watch/Unwatch темы для авторизованного активного пользователя, с сохранением own-подписки между сессиями и получением уведомлений о будущих ответах в существующем inbox; без auto-watch, отдельного inbox, изменения read-state или нового RBAC permission;
- личные Bookmarks существующих тем: явные Add/Remove для активного пользователя, сохраняемый между сессиями приватный список `/:locale/bookmarks` с постраничным просмотром, актуальными заголовками и переходом к теме; независимы от Watch, уведомлений и read-state, без нового RBAC permission;
- личные Topic Mute и направленный User Block для авторизованного активного пользователя: подавление будущих обычных уведомлений, свёрнутые сообщения заблокированного автора с явным Reveal, приватные списки `/:locale/filters` и учёт подавленных пар получатель–сообщение без backfill; независимо от Watch/Bookmarks/read-state и без нового RBAC permission;
- dynamic PostgreSQL-backed roles, permissions и per-user overrides;
- единый server-side `PermissionResolver`, snapshot-consistent authorization reads, fresh protected-request checks и serialized authorization mutations;
- public discovery и participation surfaces, включая Popular, Unanswered, Tags, Search, permanent message links и Reply/Quote;
- public profiles, profile navigation и online presence foundation;
- `/:locale/attention` как отдельный permission-scoped Signals / Complaints / Security workspace.

- обратимое Hide/Restore опубликованных тем и сообщений с отдельным `forum.content.visibility.manage`, server-side CAS и причинами, приватной очередью и инспекцией, публичной нейтральной проекцией скрытого содержимого и сохранением существующего связанного состояния;
- создание/переименование/порядок обычных категорий и разделов, перенос разделов и ordinary topic Move с двумя независимыми правами, CAS версии структуры/местоположения, сохранением постоянных ID и связанных состояний, исходной Admin/Owner History.

### Authentication lifecycle

В repository/local-CI реализованы и приняты обязательное подтверждение email без
автоматической сессии, повторная отправка подтверждения, восстановление/сброс пароля,
own Account & security (email/status, двухфазная смена email, создание/смена пароля,
explicit Google link/unlink, own sessions), единая auth-mail граница с Resend/Brevo
адаптерами и локальным transport, дополнительные DB-backed lifecycle budgets и
provider-neutral registration challenge foundation. Identity, AccountState и
application authorization сохраняют существующие границы. Whole-lifecycle acceptance
и pre-Stage-6 security gate завершены на принятой реализации в PostgreSQL 17,
built Worker/Better Auth и Chromium. Это не deployed acceptance. Контракты —
в `PROJECT.md`, `docs/SETTINGS.md` и `docs/auth/AUTHORIZATION.md`.

### Moderation visibility

Модерация видимости тем и сообщений реализована в `main` в repository/local-CI
после миграции `0071_moderation_visibility_foundation`. Публичные readers,
поиск, ссылки на вложения и переводы не раскрывают скрытые источники:
скрытая тема недоступна через нейтральный 404; скрытое сообщение
отображается обезличенной заглушкой со стабильной хронологией.
Отдельные защищённые очередь/инспекция и Hide/Restore используют
актуальные серверные права, AP-10 admission, CAS, bounded reason и
атомарную административную History. Собственные и независимые
Complaint/Appeal/Help lifecycle-действия сохраняют свои полномочия.

На финальном exact head проведены CI с PostgreSQL 17 и Worker/Better Auth
smoke, подключённые Chromium и локальный R2 acceptance; это не
deployed/production acceptance и не свидетельство применения
`0071` во внешней БД. Постоянные контракты —
в `PROJECT.md`, `docs/auth/AUTHORIZATION.md` и `docs/ADMIN_PANEL.md`.

### Forum structure and topic Move

В `main` реализовано управление обычными категориями и разделами
(create/rename/reorder/reparent) и перенос существующих ordinary-тем
между ordinary-разделами, включая разные категории. Новая миграция
`0072_forum_structure_foundation` добавила порядок контейнеров,
глобальную версию структуры и версию местоположения темы.
`forum.structure.manage` первоначально предоставлено built-in admin,
а `forum.topic.move` — built-in moderator/admin. Для hidden ordinary topic
Move дополнительно требует `forum.content.visibility.manage`.
Reserved Help identities не преобразуются. Перенос сохраняет
ID/URL, опубликованные данные и связанные пользовательские состояния.

Есть Admin-формы, общий topic Move control, защищённые
destination/context readers и исходные восемь видов structural History
в Admin/Owner представлении. Локально подтверждены PostgreSQL 17,
Worker/Better Auth и Chromium acceptance на проверенном коде.
External применение `0072`, production Worker/Owner binding и
deployed acceptance не подтверждены. Постоянный контракт —
в `PROJECT.md`, `docs/ADMIN_PANEL.md` и
`docs/auth/AUTHORIZATION.md`.

### Editor 2.0

Editor 2.0 реализован и merged. Постоянный контракт находится в `docs/EDITOR.md`.

Текущее состояние включает Simple/Advanced authoring, Preview/Split/Fullscreen, source-preserving editing/history, formatting, code, tables, spoilers, clipboard tooling, attachments/images, mentions, published-post editing/history, direction/spellcheck/preferences и связанные publication/recovery boundaries.

Drafts/autosave были отдельно удалены из текущего Editor 2.0 scope решением владельца и остаются возможной будущей функцией.

### Translation

Stage 5 завершён в repository/local-CI path.

Реализованы UI translation generation/runtime и revision-bound user-content translation foundation: persistent translation storage, durable jobs/lifecycle/reconciliation, provider-neutral routing, validation/provenance, source-locale handling, request-budget/allowance boundaries, safe original fallback и presentation текущих переводов.

Детальные invariants находятся в `TRANSLATION_ARCHITECTURE.md` и `docs/translation/*`; `PROJECT_STATE.md` их не дублирует.

Реальные Cloudflare Queues, production provider credentials/calls, authoritative production allowance/anti-abuse values и deployed provider/Queue acceptance остаются Stage 6.

### Ordinary admin panel

По `docs/ADMIN_PANEL.md` реализованы:

- AP-01 — постоянный контракт;
- AP-02 — protected `/:locale/admin` shell/navigation и Overview с реальными aggregate counts;
- AP-03 — authorization-change History и Overview recent actions;
- AP-04 — существующий Roles & permissions UI внутри общего admin shell;
- AP-05 — shared topic Quick actions и forum/Help History producers.
- AP-06 — защищённый Forum index и отдельные страницы категорий и разделов с поиском и реальной статистикой;
- AP-07 — отдельная административная страница темы, ограниченный поиск тем раздела и общие действия над сообщениями (source locale и защищённая история ревизий);
- AP-08 — close/reopen тем: независимое разрешение `forum.topic.close`, persisted closed/version с атомарной History, запрет новых ответов без исключения для ролей, общий public/admin Quick actions и сохранение уже открытого reply editor при закрытии. Matching committed publication receipt сохраняет idempotent replay после closure.
- AP-09 — защищённый Users index с независимым `admin.users.read`, поиском/пагинацией по публичной identity-проекции и точечным authorization snapshot при `access.authorization.manage`; после SA-03 legacy `/:locale/admin/users/:userId` остаётся guarded compatibility redirect на canonical profile, а private profile sections имеют собственные независимые admission checks; assignment/override forms доступны только server-bound Owner;
- AP-10 — configurable temporary/permanent administrative measures с независимыми restrictions/expiry, exact-measure appeals, authority/issuer-floor hierarchy, request-scoped enforcement обычных и административных действий, приватными own/admin surfaces и атомарной History;
- AP-11 — integration/factual closeout delivered AP-01–AP-10: connected Users authorization/History recovery, Forum closure × administrative-measure admission, protected cache/privacy boundaries и bounded EN/RU/HE responsive browser verification.

AP-01–AP-11 присутствуют в `main` и завершены в repository/local-CI path. AP-11 использует настоящий built Worker + Better Auth + PostgreSQL 17 + Chromium и не добавляет новую domain functionality, schema, permissions или grants. Это не production/deployed acceptance и не owner visual acceptance.

Settings не входит в AP-01–AP-11. SET-01–SET-06 реализованы в `main` в
repository/local-CI: защищённый `/:locale/settings` shell, Owner-only
`/:locale/settings/forum` с переиспользованным Roles & permissions UI и двумя
независимыми флагами регистрации новых Google/email-password аккаунтов.
Политика регистрации применяется сервером при создании пользователя и не отключает
вход или явное связывание существующих аккаунтов. Миграция `0060` добавляет singleton
registration settings и соответствующее событие Admin History. SET-03 добавил
доступную авторизованному пользователю страницу `/:locale/settings/user`:
browser-wide тему, сохранение своего `user.locale` и существующие локальные
настройки Editor/code без серверной синхронизации. SET-04 добавил
`/:locale/settings/administrator` с доступом при текущих Admin/Attention
permissions, локальными per-account/device предпочтениями переходов,
плотности и раскрытия второстепенных технических данных — без нового DB/RBAC.
Защищённый `/:locale/settings/account` сохраняет SET-05 операции смены существующего
пароля и управления собственными сессиями; authentication lifecycle дополняет его
email/status, сменой email, созданием пароля для Google-only аккаунта и явным
Google link/unlink. Session tokens и credential secrets не передаются клиенту в DTO.
SET-06 добавил защищённый `/:locale/settings/privacy` для authenticated
пользователей: сохраняемый в PostgreSQL account-wide переключатель
«Show me online» (при отсутствии настройки — ON), серверное исключение
скрытых пользователей из публичного списка и счётчика онлайн и запрет
их heartbeat-записей. Миграция `0061` добавила пользовательскую настройку;
локальный Worker/Better Auth/PostgreSQL 17/Chromium acceptance выполнен.
Постоянный контракт — в `docs/SETTINGS.md`.

Два bounded этапа owner/authorization redesign реализованы в `main`. Stage 1 удалил
obsolete last-manager veto и manager-count state миграцией `0059`, сохранив общий
`authz_mutation_lock`, fresh checks и атомарную History. Stage 2 реализовал server-bound
Owner authority для всех code-backed permissions, независимую от сохранённой обычной роли
и overrides; согласовал AP-10 authority, иммунитет Owner к сохранённым административным мерам
и Owner-only выдачу/отзыв повышенного права. Единственный Owner — разработчик:
разработчик входит через Google; внутренний Better Auth `user.id` его
аккаунта фиксируется server-side через `VICO_OWNER_USER_ID`;
email/name/role не создают эту authority. Передача владения, второй Owner,
наследник и first-manager bootstrap не предусмотрены; дополнительная
application-реализация для bootstrap identity не требуется. SET-01 дополнительно
закрепил Owner-only запись для всех шести семейств authorization-management mutations
(роли/grants, assignments, overrides) при сохранении read-only доступа обычных holders
`access.authorization.manage`. Проверки, History, mutex и сохранённые raw данные
не заменены новым RBAC. Детали — в `docs/auth/AUTHORIZATION.md`
и `docs/ADMIN_PANEL.md`. Реальная Google-настройка, binding и deployed acceptance
остаются Stage 6.

### Super-admin SA-01–SA-08

В `main` реализованы bounded **SA-01–SA-08** по `docs/SUPER_ADMIN.md` в repository/local-CI path.

SA-01–SA-04 доставили exact-Owner shell, System / Accounts & authentication / Security Monitoring,
source-aware adjacent/global History, canonical unified profile с независимыми public/Admin/Owner
секциями и AccountState/lifecycle enforcement. Миграции `0062`–`0065` добавили Owner
events/observations, bounded attempt telemetry, target-profile indexes и AccountState foundation.

SA-05 добавил каноническую exact-Owner-only деактивацию аккаунта в unified profile.
Команда атомарно меняет AccountState, сохраняет опубликованный контент и защищённые retained-данные,
нейтрализует публичную identity как **Deleted user**, не позволяет bound Owner деактивировать себя
и сохраняет минимальный retention не менее одного UTC-календарного года. Реактивация, физическое
удаление, retention-end action, принудительное завершение чужих сессий и foreign
credential/provider mutations не добавлены.

SA-06 добавил native Monitoring для **Forum**, **Administration**, **Moderation** и
**Notifications** с исходными domain facts, scoped/global History и person-attribution там,
где источник это доказывает. Миграция `0066_sa06_native_monitor_indexes` добавила необходимые
индексы для bounded History/person queries.

SA-07 добавил **Localization & translations**, **Files & attachments**,
**Background processes**, **Data** и **Integrations**. Текущие значения читаются из существующих
авторитетных источников; operational/storage facts записываются bounded и best-effort там,
где это предусмотрено. Monitoring не активирует translation providers, background workers,
R2 операции или внешние интеграции и не превращает retained samples в выдуманный полный аудит.

SA-08 завершил композицию Super-admin: Overview учитывает все **13** утверждённых областей —
12 измеряемых плюс честный **Infrastructure** placeholder — и переиспользует те же source/read
границы без дублирующих probes. Global/scoped History поддерживает закрытые area/source/kind/date
filters и bound keyset pagination; canonical actions ведут в существующие authoritative
Admin/Settings/Attention/profile boundaries, а не создают второй mutation backend.

Финальный repository/local-CI acceptance SA-08 свёл delivered SA04–SA08 в один стабильный
кодовый срез с PostgreSQL 17, built Worker, Better Auth, Chromium и локальными transport fixtures
там, где нужны внешние seams. Это **не** production/deployed acceptance и не подтверждение
реальных Google OAuth, `VICO_OWNER_USER_ID`, Neon/Hyperdrive/R2/Queue/provider configuration.
Infrastructure, отдельный Owner runtime isolation и production rollout остаются Stage 6;
отдельная визуальная доводка отложена.

### Admin/Super-admin outgoing routing foundation

В `main` реализован foundation построения **исходящих административных адресов**:
типизированный `AdministrativeRouting` с независимыми семействами обычного Admin и
exact-Owner-only Super-admin, заменяемым resolver в UI и request-scoped серверным
контекстом. Существующие ссылки, формы и переходы используют соответствующее
семейство; по умолчанию адреса остаются `/:locale/admin/*` и
`/:locale/super-admin/*`.

Это **не** изменение регистрации маршрутов, Worker ingress или проверок
полномочий. Текущая среда использует прежние same-origin адреса и одну
существующую runtime-топологию; раздельный Owner Worker, Access, изоляция
Owner auth/session, database/deploy capabilities и route concealment
**не реализованы**. Foundation проверен в repository/local-CI, но не
означает cross-origin transport, production deployment или Stage-6 acceptance.

### Complaints

По `docs/moderation/COMPLAINTS.md` реализована функциональность Complaints Packages 1–6 в repository/local-CI path:

- domain/evidence foundation;
- пользовательская submission с immutable revision evidence, grouping и rate limits;
- open Queue/triage, configurable automatic priority, manual override и non-exclusive reviewer activity;
- protected full Case review с постраничными reports, notes, retained evidence и context; initial Decision и shared Admin Quick actions.

Package 5 добавляет resolved History и приватную timeline событий, `review-started`, result notifications в общий inbox и member-only result. Package 6 добавляет participant Appeal flow, effective-outcome policy, Appeals review queue и уведомления о результатах Appeal. Подтверждение административных мер требует фактической связи Case→action.

Сквозной путь Complaints включает submission → Case → Decision → Appeal → History и inbox. При изменении этого пути проверяют неизменность evidence, изоляцию участников, пагинацию и независимость от Admin Quick actions. Проверка в рабочей среде остаётся отдельным шагом.

## CI и migration state

Если нужен отдельный технический прогон, ответственный координатор может запустить CI меткой `run:ci` или вручную для конкретного PR; прогон не является универсальным условием мержа. Workflow сверяет SHA коммита, устанавливает зависимости по lockfile и выполняет:

- lint, TypeScript и сборку приложения;
- проверку неизменности принятой истории миграций относительно актуальной базы PR;
- проверку метаданных Drizzle и отсутствие незакоммиченного изменения схемы при генерации.

Это не подтверждает поведение форума или состояние базы. Изменённые сценарии требуют самостоятельной и независимой проверки до наблюдаемого результата. При необходимости используют изолированную базу и собранное приложение; результаты, требующие реальных подключений, остаются открытыми для Stage 6. Production Worker rollout останавливается до доступа к Cloudflare, пока не восстановлена проверка PostgreSQL runtime. На Stage 6 отдельно подтверждаются применённая схема и права, а также поведение конкретной сборки до и после переключения трафика.

Accepted migrations в `main` не переписываются; correction выполняется новой forward migration.

Обычный PR CI не выполняет live production migration/runtime acceptance.

## External / deployed state

Repository/local-CI state существенно опережает deployed environment.

Последний зафиксированный Stage 6 external state:

- production schema-first migration и verification приняты через `0020_translation_generation_permission`;
- dedicated `vico_forum_migrator` и требуемая migration capability проверены;
- отдельная production web role `vico_forum_web` создана, имеет reviewed runtime grants/defaults и usable credential;
- Cloudflare содержит отдельный cache-disabled `vico-forum-web` Hyperdrive, но он остаётся unbound/inactive;
- repository содержит split `HYPERDRIVE` / `WEB_HYPERDRIVE` wiring и protected manual Worker rollout mechanism;
- native Cloudflare Git Builds integration была отключена при последнем зафиксированном recheck;
- production Worker продолжал обслуживаться baseline version `78f87645` со 100% traffic;
- `Previews Base` при последнем recheck не имел production bindings/runtime variables/secrets.

External topology является mutable state и должна перепроверяться непосредственно перед следующим Stage 6 действием.

Не завершены:

- production Worker rollout с web-runtime binding/acceptance;
- real Google OAuth configuration и interactive smoke;
- активация и acceptance реальной auth-mail отправки (Resend/Brevo, credentials, sender/domain/DNS), выбор и acceptance реального anti-bot provider при его подключении, deployed authentication lifecycle и внешние rate-limit/anti-abuse настройки;
- установка точного server-only `VICO_OWNER_USER_ID` для внутреннего Better Auth аккаунта разработчика после Google sign-in и external acceptance реализованной Owner authority;
- translation Queue/provider/background runtime;
- authoritative production translation allowance/anti-abuse configuration;
- final preview/private-data isolation recheck перед write-capability rollout;
- full deployed product smoke;
- backup/restore acceptance.

## Актуальные незавершённые продуктовые границы

- Отдельный UI/UX pass отложен. Это не означает, что функциональная, security или external acceptance выполнена.
- В `main` ordinary Admin Panel AP-01–AP-11, owner/authorization redesign Stage 1–2, Settings SET-01–SET-06 и Super-admin SA-01–SA-08 реализованы в repository/local-CI. Все 12 измеряемых Super-admin Monitoring-областей доставлены; Infrastructure остаётся честным Stage-6 placeholder. Реальные Google/Owner binding, production runtime и external integrations не подтверждены.
- Super-admin не добавляет reactivation, physical delete/retention-end action, forced foreign-session termination, foreign credential/provider mutation, второго Owner или recovery/transfer model.
- Complaints integration/closeout покрыт repository/local-CI проверками; external/deployed acceptance Complaints не выполнялась.
- Authentication lifecycle принят в repository/local-CI; реальные auth-mail providers, anti-bot integration и deployed lifecycle acceptance ещё не выполнены.
- Editor drafts/autosave остаются отложенными.
- Stage 6 external integration остаётся paused.

## Ближайший маршрут

1. Закрыть расхождения документации по аудиту. Затем сверить функциональные исправления с принятым состоянием `main` и собрать PR по связанным сценариям.
2. До отдельного решения о Stage 6 закрыть подтверждённые функциональные и security defects и принять исправления локально на точном head; отдельная визуальная доводка не нужна для этого шага.
3. Сохранить реализованные Settings и Super-admin boundaries без расширения production authority; реальную Google OAuth / exact Owner binding acceptance оставить Stage 6.
4. Возобновлять Stage 6 external integration только по отдельному указанию владельца и по `docs/database/*`: pending migrations/runtime grants, Hyperdrive, Google/Owner binding, auth-mail и anti-bot external acceptance, Queue/providers, preview isolation, deployed smoke и backup/restore.
5. После завершения применимых pre-release product и external gates двигаться к пробному запуску и Stage 7 по `ROADMAP.md`. Отдельная визуальная доводка по решению владельца.
