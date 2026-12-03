Этот файл хранит correction package FC-F01 после полного coordinator source review final correction #399.

# Final correction FC-F01

## Назначение

Исполнитель — **Лена**.

Исправить подтверждённый current-task defect **FC-F01** в существующем implementation PR **#399**, ветка `feature/chatgpt-forum-control`.

Исходный HOLD exact head: `bf50d5671333fb426eb66a9732527a890c6717f8`.

Основание: [полный coordinator correction review](FINAL-CORRECTION-REVIEW.md). M-01–M-07 закрыты source-level, кроме blast-radius finding FC-F01.

## Проблема

Допустимое текущее состояние форума может содержать опубликованный post с более чем 200 attachment refs:

- canonical publication path проверяет тип/UUID/уникальность/доступность выбранных attachments, но не ограничивает их количество 200;
- repository сохраняет весь допустимый выбранный список;
- `read_topic.posts[].attachments` проходит через общий projection array ceiling 200;
- `projectRead` hard-rejects array >200;
- уменьшение topic post-page до одного post не помогает, потому что attachment collection внутри post не имеет отдельного continuation.

Следствие: валидный post с 201+ attachments становится непроходим через обязательный canonical `read_topic`.

## Требуемый результат

Любой допустимый опубликованный post должен оставаться полностью читаемым через утверждённый ChatGPT-control read contract: ни одна attachment identity, разрешённая projection field или continuation position не должна теряться из-за внутреннего array ceiling.

Способ исправления Лена выбирает самостоятельно в минимальном необходимом масштабе.

Если корректное решение требует существенного пересмотра публичного read contract или архитектуры, а не локальной correction, реализацию не расширять самовольно: зафиксировать причину и вернуть техническую эскалацию.

## Критерии готовности

1. Через canonical `read_topic` можно полностью получить post с **201+ валидными attachments**.
2. При полном обходе ни одна attachment identity не теряется и не дублируется; порядок детерминирован.
3. Post/topic pagination остаётся корректной: continuation не перепрыгивает непрочитанные posts или attachments и не зацикливается.
4. Реальный emitted result соответствует опубликованному MCP output schema; MCP 2025-11-25 contract не нарушается.
5. Действующие result-byte ceilings и descriptive truncation semantics сохраняются; решение не превращает oversized structural result в неограниченный payload.
6. Обычные случаи 0/1/200 attachments не регрессируют.
7. Privacy/security projection attachments не расширяется: object key и другие закрытые поля не появляются.
8. Если решение вводит новый доменный count invariant, он должен быть authoritative для всех применимых create/edit publication paths и не оставлять уже допустимые состояния непроходимыми. Нельзя исправить reader только запретом будущих writes.
9. Добавлена regression, проходящая фактический canonical path с >200 attachments и доказывающая полный обход identities/характерных полей. Тест должен ловить исходный FC-F01, а не только локальную helper-функцию.
10. Выполнен same-class blast-radius check выбранного решения для nested arrays/cursors/output schema; подтверждённые current-scope дефекты исправлены до handoff.

## Handoff Лены

После исправления:

1. выполнить author source self-check всего FC-F01 diff и затронутого read/pagination/projection blast radius;
2. не запускать coordinator CI/acceptance;
3. не менять Stage 6 / production / external providers;
4. передать Мире один новый stable exact #399 head, source map изменения и фактически выполненные author checks.

После handoff Мира повторяет source review нового exact head. Только SOURCE-CLEAN head получает coordinator CI/acceptance; после coordinator PASS тот же stable head снова проверяет независимый reviewer.
