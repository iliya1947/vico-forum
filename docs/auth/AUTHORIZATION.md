# AUTHORIZATION.md

## Назначение

Этот документ — source of truth для application-level authorization Vico Forum.

Better Auth отвечает за authentication/session и authoritative identity пользователя (`user.id`).
Права доступа форума не определяются Better Auth role claim, client input или долгоживущим
session snapshot: effective permissions разрешаются сервером из application PostgreSQL state.

Продуктовый контракт обычной админ-панели, admission/section/action matrix и границы будущих
пакетов находятся в [`../ADMIN_PANEL.md`](../ADMIN_PANEL.md). Он переиспользует эту модель,
не добавляет второй RBAC и сам по себе не регистрирует новые permissions. Текущий catalog
ниже описывает реализованные capabilities; новые права появляются только с их реализацией.

## Базовая модель

1. Authorization permission-based: код проверяет capability/permission, а не названия ролей.
2. Роли динамические и хранятся в БД.
3. Через защищённый UI exact server-bound Owner может создавать custom roles, менять их display name и набор permissions. Non-Owner с `access.authorization.manage` видит разрешённые данные без форм записи.
4. Built-in roles `user`, `moderator`, `admin` создаются как стабильные стартовые роли, но их
   permissions являются редактируемыми данными, а не hard-coded поведением приложения.
5. Built-in roles нельзя удалить или изменить их stable slug. Custom role можно удалить только
   когда на неё не назначены пользователи.
6. На первом production release у пользователя одна назначенная роль. Multiple-role membership
   не входит в текущий контракт; исключения реализуются per-user permission overrides.
7. Guest — отсутствие authenticated session; отдельная guest role row не нужна.
8. Новому authenticated пользователю без явного assignment применяется built-in role `user`.
9. Role inheritance не входит в текущую модель: каждая роль имеет собственный явный набор
   permission grants.

## Server-bound Owner authority (redesign Stage 2)

Owner — это **существующий authenticated пользователь**, чей `user.id` точно совпадает с
валидным server-only binding `VICO_OWNER_USER_ID` (непустая строка без краевых пробелов).
Email, название роли, клиентское поле или session role claim не могут назначить Owner.
Binding сам по себе не создаёт пользователя или сессию; отсутствие/ошибка binding не
отключает обычный RBAC и не повышает другие аккаунты.

Для bound Owner серверная effective-authority projection включает **все текущие и
будущие реально реализованные ключи** централизованного `PERMISSION_CATALOG`,
включая ordinary participation. Произвольный неизвестный ключ остаётся запрещённым.
Raw назначенная роль, её grants и персональные `allow`/`deny` остаются в PostgreSQL
без преобразования и отображаются как сохранённая конфигурация. Даже `deny` на
`access.authorization.manage` не уменьшает Owner effective authority. Для остальных
пользователей сохраняется обычный порядок `deny > allow > role grant`.

Owner projection единообразно действует в targeted/bulk authorization reads,
`forUser().has` и fresh транзакционной проверке после mutex. Закрытый Roles/Users UI
показывает raw роль и overrides наряду с фактическими effective permissions, с
объяснением источника Owner authority; не создаёт Owner role или binding editor.
Owner permission устраняет только capability barrier: остаются обязательными
authenticated session, resource ownership для `*Own` действий, validation,
Origin, CAS/revision, lifecycle, target/issuer hierarchy и atomic History. Нового
generic edit-any/delete-any или публичного super-admin интерфейса нет.

### Единственный Owner — bootstrap identity

В Vico Forum ровно один Owner — разработчик. Он входит в форум через свой
Google-аккаунт. После Google sign-in серверная Owner binding указывает на
точный внутренний Better Auth `user.id` этого аккаунта через
`VICO_OWNER_USER_ID`. Google email, provider claim, имя, обычная роль и
grants/overrides сами по себе не создают Owner authority.

Передача владения, второй Owner, наследование и перенос Owner authority на другого
человека не предусмотрены; отдельных UI/API для этого нет. Не требуется
first-admin/first-manager bootstrap, выдача стартового grant или новая
application-функция: существующие Google sign-in и server-bound
Owner authority обеспечивают утверждённую модель.

Реальные Google credentials/redirects, определение и установка binding для
внутреннего аккаунта разработчика, а также deployed Owner acceptance остаются
незавершёнными операционными шагами Stage 6. Восстановление после потери или
компрометации доступа за пределами восстановления доступа тому же Owner
не проектируется без отдельного решения владельца.

## Permission catalog

Permission key означает существующую capability приложения. UI может назначать/отнимать
известные permissions, но не может создавать произвольный executable permission, которого
не знает код.

Текущий code-backed catalog:

- `forum.topic.create`;
- `forum.topic.title.editOwn`;
- `forum.reply.create`;
- `forum.post.editOwn`;
- `forum.post.history.read`;
- `forum.topic.pin`;
- `forum.topic.close`;
- `forum.content.visibility.manage`;
- `forum.structure.manage`;
- `forum.topic.move`;
- `forum.solution.manageOwn`;
- `forum.solution.manageAny`;
- `forum.helpSignal.create`;
- `forum.helpNeedsDetails.manage`;
- `forum.helpDuplicate.manage`;
- `forum.attachmentSecurity.read`;
- `forum.sourceLocale.correctOwn`;
- `forum.sourceLocale.correctAny`;
- `forum.translation.generate`;
- `access.authorization.manage`;
- `admin.users.read`;
- `admin.users.blocks.manage`;
- `admin.users.blocks.managePrivileged`;
- `admin.history.read`;
- `forum.complaint.create`;
- `forum.complaint.review`;
- `forum.complaint.reporterIdentity.read`;
- `forum.complaint.appeal.review`;
- `forum.complaint.priority.manage`.

`forum.post.editOwn` применяется только к сообщениям с authoritative `author_id`, совпадающим с пользователем; `forum.post.history.read` разрешает обычное чтение ревизий только видимого сообщения в видимой теме и не даёт права на редактирование. Прежние ревизии скрытого содержимого доступны только через отдельную защищённую инспекцию, где дополнительно требуется `forum.content.visibility.manage`. По умолчанию editOwn получают все built-in роли, history.read — moderator/admin; изменяемые grants и overrides остаются authoritative.

`forum.topic.title.editOwn` — отдельная own-capability для изменения текста заголовка только своей темы. Route проверяет fresh effective permission, а authoritative transaction повторно проверяет topic ownership, активность аккаунта, ожидаемую текущую revision и применимость AP-10 restriction `posts.edit`. Реальное изменение создаёт новую immutable title revision с `sourceLocale: "und"` и CAS-переключением current revision; no-op не создаёт новую revision. Stale revision возвращает conflict без автоматического повтора. Capability не даёт edit-any и не заменяет отдельные `forum.sourceLocale.correctOwn` / `forum.sourceLocale.correctAny`.

При появлении новой защищённой функции код добавляет новый permission key в централизованный
catalog, после чего он становится доступен role/user configuration UI.

`forum.helpSignal.create` разрешает authenticated пользователю только создать persisted moderation signal; сам signal не меняет authoritative Help state. `forum.helpNeedsDetails.manage` разрешает принять/отклонить запрос `Needs details` и при принятии изменить authoritative label. Solution-signals рассматриваются через существующий `forum.solution.manageAny`, duplicate-signals — через `forum.helpDuplicate.manage`.

`forum.attachmentSecurity.read` позволяет независимо читать события подозрительных вложений
в «Требуют внимания → Безопасность → Вложения». Право не наследуется от Help-модерации,
управляется через обычные role grants и per-user overrides и проверяется до чтения событий.

`forum.helpDuplicate.manage` разрешает authoritative управление подтверждёнными duplicate-связями
и рассмотрение апелляций только для Help & solutions. Обычная подача апелляции автором уже
подтверждённого вопроса-дубликата не является этой management-capability: авторство и наличие
активной duplicate-связи повторно проверяются server-side. Общие пользовательские moderation
signals остаются отдельным product workflow.

`forum.solution.manageOwn` всегда применяется вместе с server-side resource condition:
actor должен быть author target topic. `forum.sourceLocale.correctOwn` аналогично разрешает
исправление source-locale metadata только для topic title/post body, чей authoritative author
совпадает с actor; `forum.sourceLocale.correctAny` снимает только это resource ownership
ограничение и не даёт general edit rights. Client-provided `authorId`, role или permission не
являются authorization evidence. `forum.topic.pin` — отдельная capability без ownership-исключения:
авторство темы само по себе не даёт права закреплять или откреплять её; каждый mutation повторно
проверяет effective permission server-side.

`forum.topic.close` independently permits **both** close and reopen for ordinary and
Help topics. It does not grant `forum.reply.create` and has no Own/author/role
exception. Every command uses the fresh server-side effective permission and
the existing topic route with `closure_version` CAS. Closed topics refuse all
new replies regardless of actor permissions; reopening retains the independent
confirmed-duplicate reply restriction and never changes solved/best-answer.
The authoritative transaction, no-op/History and preserved receipt replay
are specified in `../ADMIN_PANEL.md`.

`forum.content.visibility.manage` разрешает обратимое Hide/Restore опубликованной
темы или сообщения и отдельно защищённое чтение очереди скрытого контента,
точечной инспекции и допущенных скрытых вложений. Операции выполняются
только при authenticated active actor, свежем effective permission, применимой
AP-10 `admin.forum` admission, принадлежности target, текущих
revision/visibility-version CAS и обязательной причине реального перехода.
Начальные grants — built-in moderator/admin, **не** user; role grants и
personal overrides остаются динамическими. Само permission не предоставляет
произвольное редактирование скрытого текста, общий Admin/History reader
или независимые Complaint/Appeal/Help management capabilities.
Просмотр прежнего текста скрытых post revisions требует дополнительно
`forum.post.history.read`, а ordinary Admin topic page остаётся
публично-безопасной проекцией с обезличенными заглушками.
Подробный контракт — в [ADMIN_PANEL.md](../ADMIN_PANEL.md).

`forum.structure.manage` разрешает создание/переименование обычных
категорий и разделов, изменение их sibling-порядка и перенос обычного
раздела между обычными категориями. `forum.topic.move` отдельно разрешает
перенос существующей обычной темы между обычными разделами. Эти
capabilities не заменяют друг друга, не предоставляют автору темы
неявного Move и не разрешают изменение зарезервированных Help
category/service section или преобразование ordinary ↔ Help.
Ни одно из них не даёт права на произвольное редактирование/удаление
содержимого, просмотр прежних ревизий, приватную History или
hidden-source чтение.

Оба ключа независимо допускают ordinary Admin Forum admission, но
каждый writer повторно требует точное effective permission, активный
аккаунт, same-origin и применимые ограничения AP-10 `admin.forum`.
Для переноса **скрытой** ordinary-темы требуются одновременно
`forum.topic.move` и `forum.content.visibility.manage`, включая
защищённое чтение контекста и серверную транзакцию. Move-only actor
работает только с видимыми ordinary-темами; generic Admin/History,
`forum.structure.manage` и авторство не раскрывают скрытую тему.
При недоступном hidden target его приватный контекст нейтрален.
Категории/разделы используют общую структуру с version-CAS,
а темы — дополнительно исходный section ID и отдельный
location-version CAS. Изменяемые grants/overrides и catalog-wide
effective Owner projection действуют как для остальных permissions.
Постоянный UI/History и error contract — в [ADMIN_PANEL.md](../ADMIN_PANEL.md).

Complaint permissions protect the server-only domain capabilities documented in
[`COMPLAINTS.md`](../moderation/COMPLAINTS.md). `forum.complaint.create` permits
authenticated Complaint submission. `forum.complaint.review` independently permits
the open Case Queue/triage, resolved History, protected Case review/context/evidence,
notes and initial Decisions. `forum.complaint.appeal.review` independently permits
the pending Appeals Queue, protected Appeal review/context/evidence and Appeal
resolution; it does not grant ordinary Case review. `forum.complaint.priority.manage`
separately permits reading/changing persisted reason-priority settings and grants
no Case reads; Case review does not grant settings access. The Attention header
routes management-only actors to settings without reading Cases; global admin
admission remains unchanged.

Structured reporter/appellant identity additionally requires
`forum.complaint.reporterIdentity.read`, which is not seeded to any built-in
role, including admin. This permission is additive to the relevant Case/Appeal
review capability and never independently grants access. Participant Decision
results, effective outcomes and Appeal submission independently check actual
affected-author/reporter membership and current Appeal eligibility, without
requiring complaint creation or reviewer permissions. Initial Decision and Appeal
result notifications use the existing shared inbox. Shared Admin Quick actions
retain their own permissions and do not follow from complaint review.

## Initial role defaults

Это только initial DB seed, а не hard-coded role behavior. Grants перечислены явно; между
ролями нет inheritance.

### `user`

- `forum.post.editOwn`;
- `forum.topic.create`;
- `forum.topic.title.editOwn`;
- `forum.reply.create`;
- `forum.solution.manageOwn`;
- `forum.helpSignal.create`;
- `forum.sourceLocale.correctOwn`;
- `forum.translation.generate`;
- `forum.complaint.create`.

### `moderator`

- `forum.post.editOwn`;
- `forum.post.history.read`;
- `forum.complaint.create`;
- `forum.complaint.review`;
- `forum.complaint.appeal.review`;
- `forum.topic.create`;
- `forum.topic.title.editOwn`;
- `forum.reply.create`;
- `forum.topic.pin`;
- `forum.topic.close`;
- `forum.content.visibility.manage`;
- `forum.topic.move`;
- `forum.solution.manageOwn`;
- `forum.solution.manageAny`;
- `forum.helpSignal.create`;
- `forum.helpNeedsDetails.manage`;
- `forum.helpDuplicate.manage`;
- `forum.attachmentSecurity.read`;
- `forum.sourceLocale.correctOwn`;
- `forum.sourceLocale.correctAny`;
- `forum.translation.generate`.

### `admin`

- `forum.post.editOwn`;
- `forum.post.history.read`;
- `forum.complaint.create`;
- `forum.complaint.review`;
- `forum.complaint.appeal.review`;
- `forum.complaint.priority.manage`;
- `forum.topic.create`;
- `forum.topic.title.editOwn`;
- `forum.reply.create`;
- `forum.topic.pin`;
- `forum.topic.close`;
- `forum.content.visibility.manage`;
- `forum.structure.manage`;
- `forum.topic.move`;
- `forum.solution.manageOwn`;
- `forum.solution.manageAny`;
- `forum.helpSignal.create`;
- `forum.helpNeedsDetails.manage`;
- `forum.helpDuplicate.manage`;
- `forum.attachmentSecurity.read`;
- `forum.sourceLocale.correctOwn`;
- `forum.sourceLocale.correctAny`;
- `forum.translation.generate`;
- `access.authorization.manage`;
- `admin.users.read`;
- `admin.history.read`.

`access.authorization.manage` по-прежнему предоставляет защищённое чтение Roles
и существующего authorization-user subset, но **не разрешает изменения** обычному manager.
В текущем выпуске все role/grant/assignment/override writes выполняет только
exact server-bound Owner. Для каждого запроса сервер повторно проверяет fresh effective
permission и Owner policy внутри serialized transaction; obsolete manager-count/last-manager
veto остаётся удалённым. Начальные grants `admin` включают также `forum.structure.manage` и `forum.topic.move` по миграции `0072`; конкретные effective permissions по-прежнему определяются текущими role grants и per-user overrides.

`admin.history.read` independently admits ordinary admin History and Overview recent actions.
AP-03 initially grants it only to built-in admin; custom roles, moderator grants and personal
overrides stay explicit. It grants no management authority. Significant authorization changes
append a minimal event in the same transaction after fresh authorization/admission checks; no-op
and rejected changes do not create events. See `../ADMIN_PANEL.md` for coverage and read semantics.

`admin.users.read` independently admits the ordinary Admin Users directory and its guarded
legacy detail entry. AP-09 initially grants it only to built-in admin; custom roles, moderator
grants and per-user allow/deny/inherit remain explicit and dynamic. After SA-03 the legacy
`/:locale/admin/users/:userId` route uses that permission only to validate the protected
entry/target and redirect to canonical `/:locale/users/:userId`; it does not authorize a
private profile section. The canonical profile's measures section independently requires
`admin.users.blocks.manage` and current AP-10 hierarchy, while its targeted authorization
section independently requires `access.authorization.manage`. An actor with
`access.authorization.manage` but without `admin.users.read` therefore retains the existing
authorization-management user subset and may receive the targeted canonical-profile
authorization section when reaching a known public profile, but does not gain the general
Users directory. Only the exact bound Owner receives mutation forms using the same canonical
management action. Exact-Owner account/session/history projection has its separate Owner guard.
See `../ADMIN_PANEL.md` and `../SUPER_ADMIN.md` for the composed profile boundaries.

AP-10 adds two code-backed capabilities: `admin.users.blocks.manage` for exact-target
user-measure create/change/lift, narrowly scoped private administrative reads and measure
appeal review; and `admin.users.blocks.managePrivileged` as an **additional**
privileged-target authority prerequisite, not an action grant by itself. **Neither
capability is initially granted to any built-in role**, including admin; ordinary
non-Owner actors require explicit dynamic grants or per-user overrides. Bound Owner
receives both through the catalog-wide effective authority described above.
A measure manager does not automatically gain the Users index, complete
authorization-management directory or private History.

The measures policy supplements request-scoped effective action permissions; stored raw RBAC
and issuer/target hierarchy remain independent of Owner projection and sanction filtering.
Stage 1 removed the obsolete manager-count/last-manager veto while retaining the shared
authorization/AP-10 mutex and fresh checks. Stage 2 now grants bound Owner rank 3 on
AP-10 authoritative paths, without requiring raw `admin.users.blocks.manage`; self/Owner
targets, strict rank comparison, issuer floor and transaction/lifecycle checks still apply.
Exact administrative permission families, appeals and Owner immunity are defined in
`../ADMIN_PANEL.md`.

## Per-user overrides

Для конкретного пользователя каждый permission имеет три состояния:

- `inherit` — персональной записи нет, используется role grant;
- `allow` — permission разрешён независимо от role grant;
- `deny` — permission запрещён независимо от role grant.

Для обычного пользователя сервер применяет следующий порядок. Для точного bound Owner он описывает только сохранённую роль и overrides, а не итоговые полномочия: Owner получает все реализованные ключи каталога независимо от персонального `deny` (см. раздел о server-bound Owner выше).

1. explicit user `deny` → denied;
2. explicit user `allow` → allowed;
3. role grant → allowed;
4. иначе → denied.

Удаление role grant убирает разрешение, унаследованное от этой роли. Для обычного пользователя персональный `allow` или `deny` имеет приоритет над этим grant.

## Persistence contract

Минимальная normalized application schema должна выражать следующие сущности:

- `authz_roles` — role identity, stable slug, display name, system/custom marker, timestamps;
- `authz_permissions` — code-backed permission catalog;
- `authz_role_permissions` — grants role → permission;
- `authz_user_roles` — один explicit role assignment на user;
- `authz_user_permission_overrides` — user → permission → `allow | deny`.

Точные column names могут следовать текущему Drizzle style проекта, но смысл и invariants
этого контракта менять без отдельного архитектурного решения нельзя.

Role assignment и overrides ссылаются на существующий Better Auth `user.id`; authz tables
являются application-domain tables, а не Better Auth Admin plugin schema.

## Runtime resolution

1. Better Auth session используется для получения authenticated `user.id`.
2. Effective authorization state читается server-side из PostgreSQL.
3. Один полный user authorization resolution — role assignment, role grants, user overrides и
   resulting effective permissions — читается из одного internally consistent database snapshot.
4. Один authorization-management state read — roles, users/assignments, grants, overrides и
   resulting effective permissions — также читается из одного internally consistent database snapshot.
5. Role/permissions из client input или stale session claims не используются как source of truth.
6. Изменение role grant, user role или user override должно действовать на следующий защищённый
   request без logout/login.
7. Допустим request-scoped resolver/cache только внутри одного request; long-lived permission
   cache без отдельного invalidation contract не допускается.
8. Routes/UI/domain code должны обращаться к единому PermissionResolver/authorization capability,
   а не распределять проверки `role === ...` по приложению.

Snapshot-consistency — semantic contract результата, а не предписание конкретного transaction API,
isolation level, lock strategy, query shape или repository implementation. Она не ослабляет
next-request freshness и не разрешает long-lived authoritative permission cache.

## Failure semantics

Результат authorization resolution и отказ authorization infrastructure — разные состояния.

- Успешный resolution с результатом `false` означает обычный permission denial. Protected
  operation должна завершиться как forbidden и не выполнять mutation.
- PostgreSQL/Hyperdrive authorization adapter может преобразовать только явно классифицированные
  availability/connection/query-timeout failures своей dependency в
  typed authorization-unavailable error.
- Protected operation при таком typed unavailable failure должна fail closed и может вернуть
  controlled `503`.
- Optional presentation state на уже публичной странице — например management link,
  create/reply form или solution controls — при таком typed unavailable failure может
  деградировать до скрытых controls, чтобы реальная временная недоступность authorization
  dependency не делала public read path недоступным.
- SQL/schema, programming, configuration, invariant и другие unexpected errors не считаются
  availability failure по умолчанию. Их нельзя интерпретировать как `permission=false`,
  silently скрывать в presentation path или автоматически превращать в controlled `503`;
  они должны проходить в обычный application error handling/observability.

Закрытие request-local PostgreSQL client/pool выполняется best-effort: cleanup failure
не заменяет определённый resolution/mutation result или исходную ошибку. Ошибка самой
операции продолжает классифицироваться по правилам выше.

Optional presentation state не является authorization boundary: protected action независимо
разрешает актуальный effective permission перед mutation. Catch-all suppression произвольных
PermissionResolver errors не входит в authorization contract.

## Authorization management UI

Пользователь с effective `access.authorization.manage` сохраняет locale-aware protected
**read-only** UI для ролей и существующего authorization-user subset: raw роль/grants/
overrides и effective permissions остаются различимыми. Доступ `admin.users.read` к
общему Users index по-прежнему независим. Только точный bound Owner получает формы
изменения и может:

- просматривать роли;
- создавать custom roles;
- менять display name custom role;
- добавлять и убирать permissions любой роли, включая built-in roles;
- удалять custom role, если на неё не назначены пользователи;
- просматривать пользователей, необходимых для assignment;
- назначать пользователю роль;
- для каждого permission пользователя выбирать `inherit`, `allow` или `deny`;
- видеть effective permissions пользователя после role + override resolution (с
  дополнительной server-bound Owner projection там, где она применима).

В текущем выпуске **все шесть семейств записи** (create/rename/delete роли,
replace grants, assign role, user permission allow/deny/inherit) разрешены **только**
точному bound Owner, включая direct service/HTTP paths и no-op запросы.
Повышенный `admin.users.blocks.managePrivileged` guard (grant, assignment, override
и удаление elevated custom role) остаётся дополнительным, не заменяющим общего запрета.
У non-Owner нет ни обычных, ни elevated write controls; скрытые формы сами по себе
не являются границей безопасности. Отсутствующий/невалидный Owner binding не даёт
fallback к ordinary manager. Политика централизована в application helper
`canMutateAuthorization` и оставляет точку для **отдельно проектируемого будущего**
делегирования; deputies, их grants и обходные ветви сейчас не реализованы.

Скрытие кнопки в UI не является authorization boundary. Каждая mutation повторно проверяет
актуальный server-side permission, runtime validation и same-origin/CSRF boundary.

## Authorization mutation serialization

`access.authorization.manage` сохраняет read admission и fresh проверку existing actor,
но не является самостоятельным разрешением на запись. Каждая из шести management
mutations в одной PostgreSQL transaction захватывает singleton
`authz_mutation_lock` через `FOR UPDATE`, проверяет fresh effective
`access.authorization.manage`, **current-release Owner-only policy**
(`canMutateAuthorization`) и применимые AP-10 restrictions/authority, затем
выполняет изменение и атомарный History append. Проверки предшествуют и no-op
requests; отказ/rollback не меняет состояние и не добавляет History.

Форма замены grants отправляет снимок того же набора, из которого построены её поля.
Под существующим mutex сервер сравнивает этот снимок с текущими grants роли до записи.
Если набор изменился, возвращается 409 без записи/History; редактор заново открывает страницу
и применяет изменения вручную. Снимок не подтверждает личность и не даёт прав на запись.

Mutex сериализует authorization mutations и связанные AP-10 authority decisions; он
не является permission или recovery-механизмом. Старый manager-count/last-manager veto
остаётся удалённым, но обычный manager теперь не может выполнять даже self-revoke
через management writer. Exact bound Owner может сохранить raw `deny` на собственный
`access.authorization.manage` и продолжить писать благодаря отдельной effective Owner
authority. Запросы других пользователей получают свежую проверку их capability на
следующем request; History фиксирует только committed изменения.

Owner authority реализована Stage 2; отдельный first-manager/bootstrap механизм
в приложении не требуется. Google configuration, установка server-only Owner binding
и deployed acceptance остаются Stage 6. Stage 1–2 не добавляли публичный
unauthenticated bootstrap endpoint и не выполняли external rollout.

## Better Auth boundary

Better Auth `1.7.7` остаётся authentication/session provider. Better Auth Admin plugin не
является source of truth для Vico application authorization: его user/session administration
capabilities и code-configured role model не заменяют описанный здесь dynamic RBAC + per-user
overrides.

Не следует добавлять application role в session как authoritative authorization claim. Если
роль/permission показывается в UI, это server-resolved presentation data, а не доверенный
client authorization token.

### Local email and Google linking

Email/password registration requires email verification before credential sign-in.
Signup and verification do not automatically create a session; sign-in is explicit.
Even a matching verified email is not authority for implicit Google linking.
Better Auth implicit linking is disabled and provider/email verification checks remain.
An existing local user signs in with an available method, then explicitly connects Google
from own Account & security through Better Auth `linkSocial`. A guest or a different local
identity cannot claim an account merely by supplying its email. External Google acceptance
remains Stage 6.

Link initiation sends the displayed own user ID in `x-vico-link-user` as an expectation,
not authority. The `/link-social` before-hook resolves the authoritative session and rejects
a missing/mismatched expectation with `409` before creating OAuth state or linking an account;
guests remain `401`. The endpoint reuses that checked request-local session, and the existing
signed OAuth state retains its target across the provider round trip. A conflict shows the
existing auth failure feedback; the client never retries with a different account automatically.
Provider/email verification and origin checks remain mandatory.

### Own authentication lifecycle and authorization isolation

Guest verification/recovery proofs are bound to the immutable subject, current email,
purpose, generation and expiry. Own password-create/email-change proofs additionally
bind the initiating session; own sensitive operations enforce current fresh identity.
Canonical HTTP and direct server handlers share lifecycle admission and transactional
state checks, including existing AccountState protection. Token consumption, relevant
credential/email mutation, proof invalidation and required session revocation commit
together; mail follows issuance commit. Reset revokes all target sessions; own password
creation and final email change preserve the initiating session and revoke other own
sessions. Existing-password change retains its SET-05 other-session policy.
Explicit unlink cannot remove the last usable sign-in method. A guest reset does not
switch another ambient account or create an automatic session.

Email change and method changes preserve the same Better Auth `user.id`, role,
permissions and exact Owner binding. No new RBAC, automatic linking, reactivation,
Owner transfer, foreign credential/provider mutation or administrative recovery
authority is introduced. Independent fresh-create registration flags remain in force;
native HTTP limits and shared lifecycle budgets apply, with a provider-neutral
registration challenge boundary for new accounts. Detailed user-facing and mail
contract: [SETTINGS.md](../SETTINGS.md). Repository/local-CI acceptance does not
establish live provider or deployed security acceptance.

### Session and stale editor failures

Pre-routing session cookies precede cookies from the final endpoint response, so an earlier
expired-session cleanup cannot overwrite a successful login or logout. Session storage
connection/transport/query-timeout failures are classified from the underlying adapter error,
including when Better Auth replaces it with a generic API error. The Worker returns a safe,
no-store `503` before Router dispatch; schema/programming/configuration failures propagate normally.

Mounted editors submit their visible account ID only as a stale-form expectation. If it
differs from the authoritative session, publication/edit returns `409` before writing; the
submitted ID never selects the actor or grants permission. Presence heartbeats likewise detect
a changed account and trigger loader revalidation. Server session and current effective
permissions remain authoritative for every mutation.

## Stage 4E2 scope

Этот раздел фиксирует границы Stage 4E2 foundation. Отдельно утверждённые последующие
ordinary-admin пакеты описаны в [`../ADMIN_PANEL.md`](../ADMIN_PANEL.md); документационный
контракт AP-01 не реализует блокировки или administrative History и не расширяет этот catalog.

Stage 4E2 реализовал этот authorization foundation и management UI, включая перевод
solved/best-answer authorization на PermissionResolver.

Не входят без отдельного решения:

- bans/impersonation;
- delete/edit moderation;
- reports;
- reputation;
- audit-log subsystem;
- multiple-role membership;
- organizations/tenancy;
- произвольное создание новых executable permissions через UI.
