# P2 — AST cross-check, exact #399

- Input `da234a1461f83128f7df6f14dc0f0fc5fe7ba72f` vs merge base `c49897181388b4a78f8e8248dc6508551df576c4`.
- Сравнены 43 существующих JS/TS файла из diff; AST TypeScript 5.9.3 по pinned package integrity, 985 parsed JS/TS sources, 0 syntactic diagnostics. Никакой проектный модуль/тест не запускался, внешний typecheck и runtime не проводились.
- 455 экспортных записей: 42 direct, 34 same-file via, 64 added, 315 без изменения текста декларации/локальной AST-цепочки. Ни одного удаления в прямых экспортных декларациях. Все 140 отметок direct/via/added перечислены ниже. Объектные интерфейсы и методы собирались консервативно на уровне их экспортирующей декларации.
- 294 пары consumer/export из 165 неизменённых source-файлов относятся к существующим direct/via. Новых exports среди этих 294 нет. Это результат классификации bindings, не вердикт на 165 файлов; в полном lexical индексе 352 неизменённых импортеров. Отсутствие в этой таблице не является исключением: боковые эффекты, изменённая связывающая функция, native SQL, YAML/Python, JSON, member-level narrowing и внешние package aliases требуют ручной сверки.
- Динамический буквальный импорт в неизменённом `db/hyperdrive-forum.test.ts:158` обращается к `db/forum-repository.ts`; mode и assertions проверяются отдельно. Три generated React Router type refs остались только в lexical остатке.
- `direct` = текст текущей декларации отличается от базовой, включая ранее локальные имена, ставшие exports; `via` = локальная ссылка на затронутый top-level. Не все изменения значимы; неизменённый текст не означает неизменённого поведения из-за внешних зависимостей. Реальные швы сводятся отдельно в REVERSE-CONSUMERS.

## Разбивка и строки

[AST-EXPORTS-01.md](AST-EXPORTS-01.md), [AST-EXPORTS-02.md](AST-EXPORTS-02.md), [AST-UNCHANGED-USERS-01.md](AST-UNCHANGED-USERS-01.md), [AST-UNCHANGED-USERS-02.md](AST-UNCHANGED-USERS-02.md), [AST-UNCHANGED-USERS-03.md](AST-UNCHANGED-USERS-03.md), [AST-UNCHANGED-USERS-04.md](AST-UNCHANGED-USERS-04.md)

| Existing path | Direct | Via | Added | Text-stable | Top-level statement changed |
|---|---:|---:|---:|---:|---|
| `.github/scripts/runtime-privileges.mjs` | 1 | 1 | 0 | 1 | no |
| `.github/scripts/verify-runtime-privilege-probes.mjs` | 0 | 0 | 0 | 0 | yes |
| `app/admin/access.server.ts` | 1 | 0 | 1 | 0 | no |
| `app/auth/auth.server.ts` | 3 | 0 | 0 | 9 | no |
| `app/auth/request-context.ts` | 1 | 2 | 0 | 13 | no |
| `app/auth/session-write-guard.ts` | 1 | 0 | 0 | 1 | no |
| `app/forum/actions.server.ts` | 1 | 0 | 0 | 2 | no |
| `app/routes/admin.tsx` | 1 | 0 | 0 | 4 | no |
| `db/admin-history.ts` | 2 | 0 | 0 | 25 | no |
| `db/authorization-repository.ts` | 1 | 0 | 1 | 13 | no |
| `db/authorization-service.ts` | 1 | 1 | 0 | 7 | no |
| `db/complaints-domain.ts` | 0 | 0 | 1 | 15 | no |
| `db/complaints-repository.ts` | 1 | 0 | 1 | 8 | no |
| `db/complaints-service.ts` | 1 | 0 | 0 | 0 | no |
| `db/forum-history.ts` | 2 | 0 | 0 | 0 | no |
| `db/forum-notifications.ts` | 2 | 0 | 0 | 0 | no |
| `db/forum-repository.ts` | 2 | 0 | 28 | 78 | no |
| `db/forum-service.ts` | 3 | 0 | 2 | 7 | no |
| `db/forum-structure-reader.ts` | 1 | 0 | 0 | 6 | no |
| `db/forum-structure.ts` | 1 | 0 | 8 | 14 | no |
| `db/hyperdrive-admin-history.ts` | 1 | 0 | 0 | 1 | no |
| `db/hyperdrive-authorization.ts` | 1 | 0 | 0 | 0 | no |
| `db/hyperdrive-forum-structure-reader.ts` | 1 | 0 | 1 | 1 | no |
| `db/hyperdrive-forum.ts` | 1 | 0 | 2 | 3 | no |
| `db/hyperdrive-owner-profile.ts` | 1 | 0 | 0 | 1 | no |
| `db/hyperdrive-private-visibility-queue.ts` | 1 | 0 | 0 | 0 | no |
| `db/hyperdrive-user-measures.ts` | 1 | 0 | 0 | 1 | no |
| `db/owner-account-lifecycle.ts` | 1 | 0 | 0 | 11 | no |
| `db/owner-user-history.ts` | 1 | 0 | 0 | 5 | no |
| `db/registration-settings.ts` | 1 | 0 | 2 | 7 | no |
| `db/schema.ts` | 1 | 29 | 10 | 52 | no |
| `db/topic-move.ts` | 1 | 0 | 3 | 4 | no |
| `db/user-measure-read.ts` | 1 | 0 | 0 | 11 | no |
| `db/user-measures.ts` | 2 | 0 | 4 | 15 | no |
| `tests/database/forum-admin-history.test.ts` | 0 | 0 | 0 | 0 | yes |
| `tests/database/forum-help-attention.test.ts` | 0 | 0 | 0 | 0 | yes |
| `tests/database/forum-post-history-lifecycle.test.ts` | 0 | 0 | 0 | 0 | yes |
| `tests/database/forum-structure-foundation.test.ts` | 0 | 0 | 0 | 0 | yes |
| `tests/database/migrations.test.ts` | 0 | 0 | 0 | 0 | yes |
| `tests/database/sa02-owner-history.test.ts` | 0 | 0 | 0 | 0 | yes |
| `tests/database/sa07-data-monitoring.test.ts` | 0 | 0 | 0 | 0 | yes |
| `tests/database/user-measure-reader.test.ts` | 0 | 0 | 0 | 0 | yes |
| `workers/app.ts` | 1 | 1 | 0 | 0 | no |
