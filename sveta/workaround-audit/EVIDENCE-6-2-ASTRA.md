Промежуточная независимая волна 6.2 Astra с идентификаторами сценариев и путями.

# 6.2 Astra · xhigh · полный зачёт открыт

Снимок `00519eb6b26eee4fe212185142b5db96ca57b0f4`. Получены все 778 blobs; 776 текстов доступны, два WebP проверены структурно. Структурно проверены, среди прочего, статические импорты, JSON, 84 связки миграций, относительные пути Markdown и 30 прямых версий зависимостей. **14 конкретных статических сценариев затрагивают 51 файл**; у остальных 727 таких подтверждений нет. Файловый семантический PASS не выставлен ни одному из 778. Браузер, CI и production не запускались.

## Сценарии

Запись вида: ID | вход | результат по исходникам | промежуточный статус. Статусы модели требуют координаторской сверки контракта перед переносом в подтверждённый итог.

```text
P-SLICE | Возврат на опустевшее позднее окно Unread, Unanswered, Tags, Tag, Category, Section | UI выводит глобальную пустоту вместо пустого среза | STATIC_DEFECT.
P-HELP | Help category → all/open/solutions | Без LIMIT загружает и рендерит все совпадения | STATIC_UNBOUNDED_RISK; сбой под нагрузкой не доказан.
P-SEARCH | Длинный GET search | Валидный отказ не обращается к БД, но форма для исправления теряет хвост ввода: 300 → 202 | STATIC_INPUT_TRUNCATION.
M-PRESENCE | Review/triage в двух вкладках одного модератора | Уход из одной досрочно завершает общую аренду; живое окно позже оставляет лишнее review-started | STATIC_DEFECT.
P-REPLIES | Прямые ответы, пересечение отдельного окна с основным | Одна и та же ссылка показана дважды | STATIC_DEFECT.
P-INITIAL | Первая буква заголовочного аватара с non-BMP символом | Несколько потребителей делят суррогатную пару через slice(0,1) | STATIC_DEFECT.
DEBT-EMPTY-ID | Help/complaints, связанный оригинал недоступен | Нейтральный результат получен через пустой id/title и дополнительные guards | STATIC_DEBT_NO_LIVE_FAILURE.
DEBT-PREVIEW | Topic/Attention и вызывающий код | Остались ветки, неиспользуемые активными маршрутами | STATIC_DEBT_NO_LIVE_FAILURE.
OPS-147 | issue_comment → условия PR и ветки | Bridge допускает только открытый #147; он закрыт с 18.10.2026 | DEAD_CURRENT_WORKFLOW, без запуска.
STAGE6 | Worker, mail/translation/Owner, rollout | Отключения и обязательный HOLD объявлены явно | VALID_STAGE_BOUNDARY.
FALLBACK-WATCH | Topic loader → private graph/Watch/Mute/Bookmark | 503 для обязательной зависимости, unavailable для независимых контролов | VALID_FALLBACK_BY_SOURCE.
DEBT-TEST-ADAPTER | Вложения, очередь, почта, метрики | Неиспользуемые тестовые приспособления не подтверждают фиктивную работу | UNUSED_TEST_SEAMS.
I18N-CONTRACT | Canonical namespaces → fingerprints → RU/HE → literal t | Совпали 1997 common и 17 authMail; семантика перевода не проверена | STATIC_INVARIANTS_MATCH.
SCHEMA-SHAPE | Manifest ↔ 0083; journal ↔ SQL/snapshots | Совпали 80 таблиц, 544 имён столбцов с nullable, 84 записи журнала | STATIC_INVARIANTS_MATCH, не live DB.
```

## Пути с доказательством отдельного сценария

Каждая строка относится только к указанному сценарию, а не ко всему файлу.

```text
.github/production-schema-manifest.json=SCHEMA-SHAPE
.github/workflows/codex-service-channel-bridge.yml=OPS-147
.github/workflows/production-worker-rollout.yml=STAGE6
app/admin/quick-actions.tsx=DEBT-EMPTY-ID
app/auth/auth-mail-transports.server.ts=DEBT-TEST-ADAPTER
app/auth/auth-mail.server.ts=STAGE6
app/authorization/admin-view.tsx=P-INITIAL
app/complaints/queue-view.tsx=M-PRESENCE
app/complaints/review-contract.ts=DEBT-EMPTY-ID
app/complaints/review-view.tsx=M-PRESENCE
app/forum/attachment-r2.ts=DEBT-TEST-ADAPTER
app/forum/avatar.tsx=P-INITIAL
app/forum/discovery-page.tsx=P-SLICE,P-HELP
app/forum/personal-filter-control.tsx=FALLBACK-WATCH
app/forum/search-query.ts=P-SEARCH
app/forum/topic-bookmark-control.tsx=FALLBACK-WATCH
app/forum/topic-watch-control.tsx=FALLBACK-WATCH
app/forum/views.tsx=P-SLICE,P-HELP,P-SEARCH,P-REPLIES,P-INITIAL,DEBT-EMPTY-ID,DEBT-PREVIEW
app/localization/auth-mail-manual.ts=I18N-CONTRACT
app/localization/catalog.ts=P-SLICE,I18N-CONTRACT
app/localization/fingerprint.ts=I18N-CONTRACT
app/localization/manual-fingerprints.ts=I18N-CONTRACT
app/localization/manual-packs.ts=I18N-CONTRACT
app/localization/manual-values.ts=I18N-CONTRACT
app/localization/request-context.ts=STAGE6
app/localization/translation-tasks.ts=DEBT-TEST-ADAPTER
app/observability/attempt-source.ts=DEBT-TEST-ADAPTER
app/routes/attachment-upload.ts=DEBT-TEST-ADAPTER
app/routes/attention.tsx=DEBT-PREVIEW
app/routes/category.tsx=P-SLICE,P-HELP
app/routes/complaint-activity.ts=M-PRESENCE
app/routes/notifications.tsx=P-SLICE
app/routes/search.tsx=P-SEARCH
app/routes/section.tsx=P-SLICE
app/routes/super-admin-infrastructure.tsx=STAGE6
app/routes/tag.tsx=P-SLICE
app/routes/tags.tsx=P-SLICE
app/routes/topic.tsx=P-REPLIES,DEBT-PREVIEW,FALLBACK-WATCH
app/routes/unanswered.tsx=P-SLICE
app/routes/unread.tsx=P-SLICE
db/complaint-queue-read.ts=M-PRESENCE
db/complaint-review-read.ts=DEBT-EMPTY-ID
db/complaints-repository.ts=M-PRESENCE
db/forum-repository.ts=P-SLICE,P-HELP,P-REPLIES,DEBT-EMPTY-ID,FALLBACK-WATCH
docs/moderation/COMPLAINTS.md=M-PRESENCE
docs/SUPER_ADMIN.md=STAGE6
docs/UI_UX_PASS.md=P-INITIAL
drizzle/meta/_journal.json=SCHEMA-SHAPE
drizzle/meta/0083_snapshot.json=SCHEMA-SHAPE
PROJECT_STATE.md=STAGE6
workers/app.ts=STAGE6
```
