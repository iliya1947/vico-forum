# U33 — изолированное применение схемы с нуля

На точном `00519eb6b26eee4fe212185142b5db96ca57b0f4` локально применены **84 из 84** миграций `0000–0083` по `drizzle/meta/_journal.json`. Серверное ядро PostgreSQL **17.5**, встроенное в PGlite **0.3.14**. Пустая отдельная локальная БД, без данных и подключений к продакшену. Пакет закреплён только в scratch, install scripts отключены, продуктовый lockfile не менялся.

- Для каждого journal entry выполнен точный SQL-файл, по statement-breakpoint, одной транзакцией на миграцию.
- Все записи от индекса 0 до 83 вернули applied, процесс завершился с кодом 0. Лог: 85 строк (версия + 84 статуса), SHA-256 `e122b075bee59485dafe399d3793e6e0c173b1639782d30ce2c105e75b862eb7`.
- Повторное открытие базы: 80 таблиц в public; подтверждены `forum_section_visible_counts` и `forum_topic_visible_counts` после 0083. В продуктовых tracked файлах изменений нет.

Это доказательство локального clean replay exact SQL, **не** полный U33 PASS или подтверждение production. Не выполнены upgrade с существующими данными и историей, рабочие роли/GRANT/manifest parity, production runner, реальные concurrent transactions и Hyperdrive/Neon. Семантика триггеров на fixtures проверяется отдельно.
