# U33 — миграции, совместимость и неизменность истории

Остаточный source-pass на `00519eb6b26eee4fe212185142b5db96ca57b0f4` завершён. 84 миграции 0000–0083, incremental и clean inputs разделены, manifest target 0083. Новых независимых дефектов нет; старые расхождения verifier и устаревший PROJECT_STATE не задваивать. Внешних запусков не было.

**Существующие локальные доказательства:** clean 84 SQL в PGlite; Drizzle upgrade 0020→0083 с сохранением legacy content и следующим чтением; 0082→0083 ordinary+mixed visibility backfill и исходные пять History tuples; clean catalog identities/collation/triggers; фактические 27 History positions и окна 25/5; штатный reparent сохраняет ID/счётчики/одно событие. Каждое подтверждение только для своего набора. См. локальные документы `U33-ISOLATED-MIGRATION-REPLAY`, `U33-LOCAL-0020-TO-0083-LEGACY-CONTENT`, `U33-LOCAL-0082-TO-0083-BACKFILL`, `U33-LOCAL-MIXED-COUNTER-BACKFILL`, `U33-LOCAL-POST-0083-CATALOG`, `U33-LOCAL-HISTORY-ORDER`, `U33-LOCAL-SECTION-REPARENT`.

**Открыто локально:** upgrade иных накопленных доменных состояний, в том числе сохранённых решений/апелляций/мер/наблюдений, уведомления и прежний read_at; несколько соединений PG17, транзакционные счетчики/history/lock/rollback, предыдущая версия приложения на обновлённой схеме. Это не текущие дефекты и не обязательно внешний Stage 6. Реальные данные/аккаунты не использовались.

**Stage 6 отдельно:** свежую целевую Neon на 0083, реальные роли/Hyperdrive, Worker traffic и operational restore, внешние провайдеры. Предыдущая внешняя evidence была для 0020; сегодняшнее состояние не проверялось. HOLD workflow — предусмотренная граница, не ошибка или допуск к развёртыванию.
