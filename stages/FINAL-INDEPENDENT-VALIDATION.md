Этот файл хранит независимую верификацию Мирой findings Марка по финальному #399.

# Верификация M-01–M-07

Проверяемый implementation head: `8dc33a0dba0b75d10dc712795b564361149f5ad8`.

Итог: **7/7 findings подтверждены как дефекты текущей задачи ChatGPT-control #399.** Future work и Stage 6 среди них нет.

1. **M-01 — CONFIRMED.** `read_task_status.outputSchema` имеет корневой `anyOf` без `type: "object"`. Локальный MCP fixture этого head явно работает с protocol version `2025-11-25`; официальная схема этой версии требует корневой object для `outputSchema`. Поэтому это текущая несовместимость обязательного MCP acceptance-пути, а не гипотетическая совместимость со старым клиентом.

2. **M-02 — CONFIRMED.** Финальная выдача повторно строит canonical projection только для ограниченного набора readers. `list_users` и `read_attention_signals` в этот набор не входят. При деактивации пользователя native catalog меняет public identity на Deleted user; при скрытии Help-topic native queue исключает сигнал. Сохранённая квитанция может вернуть прежние поля после изменения состояния. И обычный request-result, и status используют один `result()` путь.

3. **M-03 — CONFIRMED.** Каждая подготовка `move_topic` записывает зависимости `topic:<id>` + `forum-structure`; bulk-preparation считает одинаковый `forum-structure` конфликтом между разными targets. При этом native Move изменяет выбранную тему/location version, а structure version использует как baseline. Две независимые темы поэтому ошибочно блокируются до выполнения, что противоречит bulk-критерию независимого продолжения.

4. **M-04 — CONFIRMED.** `projectRead` расходует единый text budget 12000 на все строки, включая IDs и locales, и при исчерпании возвращает пустые строки внутри уже включённых объектов. `read_topic` cursor строится по native page boundary, а не по реально сохранившимся адресуемым объектам. Поэтому показанный объект может потерять ID и одновременно быть пройден курсором без возможности получить его повторно.

5. **M-05 — CONFIRMED.** `read_authorization_settings` не принимает cursor, вызывает полный `readManagementState()` и затем проектирует только roles. Проекция массивов ограничена 200 элементами и выставляет partial, но next position отсутствует. Скрытого product/DB лимита на 200 custom roles нет; создание ролей такого ограничения не содержит. Следовательно, 201-я роль недоступна этим reader.

6. **M-06 — CONFIRMED.** Complaint note допускает 10000 символов, bulk task — до 100 targets. Preflight сохраняет весь manifest как один artifact; `completeOverview` отклоняет artifact >262144 bytes исключением до `finished_at`. Read-execute не переводит такую ошибку в terminal read outcome, а webhook/actions wrapper поглощает rejected `execute`. Запись остаётся started/unfinished, затем превращается в outcome-unknown, хотя доменная команда не начиналась и причина отказа известна.

7. **M-07 — CONFIRMED.** PLAN §8 требует positive test каждого read tool. Реестр содержит **57** read tools. После учёта прямых `completed_tool`, helper `h_read` и literal direct MCP calls connected browser scenario положительно вызывает **22**, а **35** не вызывает. Среди отсутствующих: `read_post_revisions`, `read_hidden_attachment`, `read_attention_security`, `read_owner_history`, `read_owner_event_log`, `read_super_admin_overview` и все Monitoring readers. Динамического цикла, который закрывает этот разрыв, нет.

## Дополнительная проверка отчёта Марка

В отчёте Марка указан main `79c16e8e90b1a58972b7befaf1b59320ebcb758b`, тогда как текущий main — `3c410b02885e3c8faf7352da11472643c0231c8c`. Проверка ancestry показала: `79c16e8...` ровно на один commit впереди текущего main, и единственная разница — `AGENT_LOGIC_ERRORS.md`. Implementation, requirements и `AGENTS.md` этим расхождением не затронуты; технические findings не инвалидируются.

## Решение

Final #399 остаётся **HOLD**. Нужен один aggregate correction cycle M-01–M-07 на новом stable exact head, затем полный author self-check, повторный coordinator source/runtime cycle и повторная независимая whole-feature проверка.
