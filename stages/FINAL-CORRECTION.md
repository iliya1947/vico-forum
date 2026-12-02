Этот файл хранит единый correction package после независимого final review ChatGPT-control #399.

# Final correction M-01–M-07

## Назначение

Исполнитель — **Лена**.

Исправить одним циклом все подтверждённые дефекты **M-01–M-07** в существующем implementation PR **#399**, ветка `feature/chatgpt-forum-control`.

Исходный отклонённый exact head: `8dc33a0dba0b75d10dc712795b564361149f5ad8`.

Основания:
- [независимый review Марка](FINAL-INDEPENDENT-REVIEW.md);
- [независимая верификация Миры](FINAL-INDEPENDENT-VALIDATION.md).

Не передавать работу после исправления отдельного finding. Вернуть один новый stable exact head только после полного correction и author self-check всего затронутого cumulative feature scope.

## Defects и критерии закрытия

### M-01 — MCP tool catalog contract

`read_task_status.outputSchema` нарушает используемый MCP 2025-11-25 contract: root `outputSchema` должен быть object-schema.

Готово, когда:
1. обе допустимые формы результата `read_task_status` сохранены;
2. полный `tools/list` проходит официальный MCP 2025-11-25 schema contract с read-only scope и read+write scope;
3. остальные descriptors не регрессируют.

### M-02 — stale protected read projection

Опубликованный read receipt может вернуть устаревшую приватную/ограниченную проекцию после изменения целевого объекта. Подтверждены минимум `list_users` после деактивации пользователя и `read_attention_signals` после скрытия соответствующей темы.

Готово, когда:
1. обычная выдача результата и status-путь не возвращают сохранённые данные, если текущая допустимая проекция изменилась;
2. проверены оба подтверждённых перехода состояния;
3. выполнен same-class scan остальных readers, чья допустимая проекция зависит от изменяемого состояния объекта, и подтверждённые дефекты этого класса закрыты;
4. неизменившаяся проекция по-прежнему выдаётся штатно.

### M-03 — independent bulk Move

Два независимых `move_topic` для разных тем ошибочно получают конфликт `dependent-bulk-targets` из-за общего dependency `forum-structure`.

Готово, когда:
1. два независимых Move разных тем можно подготовить как bulk и выполнить последовательно;
2. локальный отказ одной независимой цели не блокирует следующую цель;
3. реальное изменение структуры, делающие сохранённый baseline невалидным, по-прежнему даёт корректный stale/conflict;
4. preparation, persisted-manifest validation и execution selector используют согласованную dependency semantics.

### M-04 — projection budget must preserve addressability

Общий text budget может обнулить ID/locale уже включённого объекта, при этом native cursor уже проходит этот объект.

Готово, когда:
1. каждый возвращённый объект остаётся адресуемым: обязательные ID и служебные поля не превращаются в пустые строки из-за text truncation;
2. если объект не может безопасно поместиться, pagination не теряет его для следующего чтения;
3. проверен сценарий с несколькими большими постами через реальный `read_topic` projection/cursor path;
4. `partial` честно отражает усечение без потери объекта между страницами.

### M-05 — authorization settings pagination

`read_authorization_settings` читает весь management state, проекция ограничивает roles до 200, но reader не имеет cursor.

Готово, когда:
1. весь список ролей можно пройти без потери 201-й и последующих ролей;
2. reader не требует загрузки полного каталога пользователей только ради списка ролей;
3. grants каждой возвращённой роли остаются корректными;
4. контракт и connected acceptance доказывают полный обход минимум 201 роли.

### M-06 — oversized preparation must terminate truthfully

Допустимый bulk preparation может создать artifact >262144 bytes; после claim `completeOverview` бросает исключение до terminal result, поэтому request остаётся started и позже становится ложным `outcome-unknown`, хотя доменной команды не было.

Готово, когда:
1. отказ на известной границе preparation фиксируется как terminal и понятный результат либо допустимый task сохраняется поддерживаемым способом;
2. исходный request ID после такого случая не зависает pending/started и не превращается в ложный outcome-unknown;
3. ни одна доменная команда при таком отказе не выполняется;
4. проверены значения непосредственно ниже/выше фактической суммарной границы artifact;
5. replay/status остаются детерминированными.

### M-07 — positive connected coverage всех read tools

PLAN §8 требует positive test каждого read tool. На отклонённом head реестр содержит **57**, connected browser scenario положительно вызывает **22**, отсутствуют **35**.

Готово, когда:
1. каждый из 57 read tools имеет positive connected call через фактический OAuth → transport → canonical reader → projection → receipt путь;
2. для каждого проверяется не только status, но и характерное поле/смысл результата;
3. покрыты все 12 Monitoring areas, Overview, scoped History и Event log;
4. protected/hidden/revision/complaint readers проверяются с валидным доступом и характерными projections;
5. таблица/guard тестов делает выпадение нового или существующего read tool из обязательного positive coverage обнаруживаемым.

## Обязательная самопроверка Лены перед handoff

После исправления всех M-01–M-07:

1. проверить полный correction diff и его blast radius по всему cumulative #399, а не только семь локальных мест;
2. провести same-class scan для projection freshness, pagination/addressability, bulk dependencies и terminal read failures;
3. проверить, что сохранены закрытый registry, canonical authorization, replay/unknown semantics, immutable task manifest и Stage-6 boundaries;
4. проверить все добавленные/изменённые тесты на фактическую способность ловить соответствующий defect, а не только на наличие assertion;
5. не запускать и не анализировать coordinator CI/acceptance — это делает Мира после source-clean review;
6. не делать partial handoff. Передать Мире один stable exact #399 head и краткий source map исправлений/проверок.

## После handoff

Мира повторяет whole-feature/correction source review нового exact head. Только source-clean head получает coordinator CI + applicable acceptance. После coordinator PASS тот же stable exact head снова передаётся Марку на независимый whole-feature review.
