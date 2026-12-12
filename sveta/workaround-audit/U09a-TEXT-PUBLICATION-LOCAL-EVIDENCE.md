# U09a — текстовая публикация: три локальных операции

На `00519eb6b26eee4fe212185142b5db96ca57b0f4` исполнены настоящие actions `sectionAction`, `helpSolutionsCategoryAction`, `topicAction` с fixture sessions/permissions. Writer harness воспроизводит mapping из `db/hyperdrive-forum.ts:236–273`, передаёт ввод в настоящий `ForumService` и `DrizzleForumRepository`; Hyperdrive/pg transport не использовался. PostgreSQL 17.5 (PGlite 0.3.14), отдельная копия чистой схемы всех 84 миграций. У каждой формы свой нормальный editor operation UUID, пустой список вложений и валидный viewer, Origin. По одному реальному action каждой разновидности.

| Операция | HTTP и следующий read |
|---|---|
| Обычная тема с исходным сообщением | 302 `/en/topics/:id`; тема и заголовок прочитаны по сохранённому ID; ровно одно начальное сообщение, точный Markdown включая пробелы и EOL |
| Help-вопрос с исходным сообщением | 302 к теме; один post и текущая revision, внутренний раздел `help-solutions-questions`, тело точное |
| Ответ другого автора на исходное сообщение | 302 с `?post=:id#post-:id`; directed reader открыл новый post с ordinal 2, parent ID и точным телом |

Итог базы: **2 темы / 2 ревизии заголовков / 3 сообщения / 3 ревизии тела / 3 durable receipts**. Три writer-вызова. Миграции, продуктовый код и тесты не менялись; fixtures отдельные от production.

Открыто: реальный Worker/Hyperdrive adapter и HTTP/hydration, авторизация и error cases с настоящими ролями, repeated/changed replay, late ACK, deadlines/rollback, уведомления и любые вложения. В этой записи только normal successful text-only path.
