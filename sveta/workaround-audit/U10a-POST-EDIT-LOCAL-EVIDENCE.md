# U10a — текстовая правка опубликованного сообщения

Pin `00519eb6b26eee4fe212185142b5db96ca57b0f4`. Настоящий `topicAction` и `ForumService.editPublishedPost` → реальная транзакция `DrizzleForumRepository` на изолированном PostgreSQL 17.5 (PGlite, схема 84 миграций). Уже опубликованный тестовый ответ, активный fixture author, корректный Origin, тело без вложений, синтетический resolver права. Приёмка editResponse=receipt, не нативная форма/гидратация.

| Сценарий | Наблюдение |
|---|---|
| Точный no-op с новым UUID операции | `ok:true` и durable receipt; текущая ревизия та же, нет дополнительной ревизии или расхода edit admission |
| Изменённый текст с актуальной ревизией | `ok:true` с указанным UUID; новая ревизия, точный исходник со значимыми пробелами и переводами строк, admission +1 |
| Старый expectedRevisionId, новый UUID | 409 и текущий post/body с реальным revision ID; текущий текст не перезаписан |
| Точный replay успешного UUID | `ok:true`, без дополнительной ревизии, receipt или admission |
| Изменённый payload того же UUID | 409, `completedOperationId` совпадает с занятым UUID; финальная ревизия/счётчики не меняются |

Anchors `app/forum/actions.server.ts:740–792`, `db/forum-repository.ts:5388–5494`. Подтверждён normal domain SQL на fixtures, не полная приёмка U10: browser recovery/rebase, title edit/source correction, history authorization, selected/retained refs, permission changes и real Worker/Hyperdrive/Neon открыты. Код и production не менялись.
