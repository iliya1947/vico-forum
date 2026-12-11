# Vico Forum

Классический веб-форум для обсуждения разработки с ChatGPT, Codex, Cursor, Claude и другими AI-инструментами.

Проект находится на ранней стадии разработки. Stage 0–5 завершены в repository/local-CI path;
отдельная визуальная доводка отложена. Stage 6 external integration требует отдельного
решения владельца.

## Документация

- [`PROJECT.md`](./PROJECT.md) — постоянный продуктовый и технический baseline.
- [`PROJECT_STATE.md`](./PROJECT_STATE.md) — текущее фактическое состояние и следующий шаг.
- [`vico-control/archive/docs/PROJECT_HISTORY/PROJECT_HISTORY.md`](https://github.com/iliya1947/vico-control/blob/main/archive/docs/PROJECT_HISTORY/PROJECT_HISTORY.md) — история значимых решений, регрессий и последующих исправлений.
- [`ROADMAP.md`](./ROADMAP.md) — последовательный путь до первого production-релиза.
- [`docs/auth/AUTHORIZATION.md`](./docs/auth/AUTHORIZATION.md) — архитектурный контракт dynamic roles/permissions и per-user overrides.
- [`SCAFFOLD_PLAN.md`](./SCAFFOLD_PLAN.md) — завершённый executable plan Stage 1 и зафиксированный toolchain.
- [`TRANSLATION_ARCHITECTURE.md`](./TRANSLATION_ARCHITECTURE.md) — архитектурный контракт мультиязычности и переводов; detail documents находятся в [`docs/translation/`](./docs/translation/).
- [`docs/database/`](./docs/database/) — migration/Hyperdrive contracts и operational runbooks.
- [`docs/UI_UX_PASS.md`](./docs/UI_UX_PASS.md) — действующие требования к интерфейсу и рабочим сценариям, история визуальной доводки.
- [`AGENTS.md`](./AGENTS.md) — правила работы Codex с репозиторием.

## Разработка

Stage 0–5 завершены в текущем repository/local-CI path. Forum MVP включает public read, Better Auth session boundary, authenticated topic/reply participation, safe Markdown, anti-spam cooldown, solved/best-answer flow и dynamic PostgreSQL-backed authorization с management UI по [`docs/auth/AUTHORIZATION.md`](./docs/auth/AUTHORIZATION.md).

Подготовка к пробному запуску идёт по [`ROADMAP.md`](./ROADMAP.md). Отдельное
статическое превью убрано, визуальная доводка отложена. Это не отменяет проверку
рабочих сценариев, прав доступа и безопасности перед запуском.

До pre-release изменённые сценарии проверяются напрямую; технический CI используют по необходимости. Merge feature-кода сам по себе не должен означать production rollout. Реальные external environment migrations/deploy/smoke являются отдельным pre-release/release процессом.

Текущая production-like инфраструктура и ранее выполненные Hyperdrive acceptance остаются полезным foundation, но не являются gate для каждого нового feature PR.

Требования:

- Node.js `24.21.0`;
- pnpm `12.3.4`.

Команды:

```sh
pnpm install --frozen-lockfile
pnpm dev
pnpm lint
pnpm typecheck
pnpm build
pnpm preview
```
