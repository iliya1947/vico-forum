# U11a — одно обычное текстовое вложение

Pin `00519eb6b26eee4fe212185142b5db96ca57b0f4`. Реальные attachment upload/download actions, stream inspector, `DrizzleForumAttachments`, публикация через реальный `ForumService`/`DrizzleForumRepository` в изолированном PostgreSQL 17.5/PGlite. Bucket — объектная fixture в памяти с ожидаемым ETag и выдачей диапазонов, не Cloudflare R2. Сессия, права и writer transport переданы fixtures.

1. Валидный безобидный `.txt` размером 23 байта → **201**, тип text. Реальное сохранение метаданных и draft reference. Ровно одна резервация и одна запись bytes.
2. Точный повтор того же ID attachment/operation → **201** с тем же ID, повторной резервации или записи тела нет.
3. Чтение владельцем черновика → **200**, точные исходные bytes; штатный гостевой запрос draft без сессии → **401**.
4. Обычная публикация темы с выбором этого ID → **302**. Публичный reader вернул сохранённое attachment ref; через обычный post download гостем → **200 text/plain; charset=utf-8**, exact bytes и `private, no-store`. Прежняя draft-ссылка владельца после публикации → **404**.

Пройден только этот последовательный текстовый сценарий. Реальный R2/Hyperdrive/Worker, браузер editor-selection/cancel, raster/HTML/зип validation, cleanup scheduler, latency/races/ambiguous ACK, права production не проверены. Код, CI, production не менялись.

## Retained/removal/cleanup в последовательном сценарии

Отдельный fixture с двумя безобидными текстовыми файлами. После опубликованной темы с двумя refs реальный edit action сохранил один ID в retained и исключил другой, не меняя Markdown. Получена edit receipt и новая body revision; публичное чтение сохранённого файла **200** на исходные bytes, удалённой ссылки **404**, оба физических объекта ещё присутствуют.

На заново созданном таком же наборе вручную исполнен настоящий `ForumAttachmentCleanup.runOnce` с fixture-clock +2 часа и локальным объектным adapter. Результат: claimed=1, deleted=1, failed=0, осталось одно хранилище bytes и одна мета-запись. Повторный pass: claimed/deleted/failed=0. Сохранённый опубликованный файл после обоих проходов по-прежнему читается с исходными bytes.

Проверены реальные SQL refs/claims и последовательный cleanup, не реальный R2, не scheduler, не одновременные claim/add-ref операции, не late deletion acknowledgment.
