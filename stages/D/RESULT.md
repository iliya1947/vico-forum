Этот файл хранит результат исправлений Stage D и границы локальной проверки перед повторным coordinator checkpoint.

# Stage D — исправления D-F01 и D-F02

- Implementation PR — [#407](https://github.com/iliya1947/vico-forum/pull/407).
- Exact head исправлений — `28aba9411c47839258048fad5cec0ec25027ceed`.
- Head предыдущего HOLD — `4b997a3c5a74a5c316673a9a0c02ce34b91308a1`. [Review](REVIEW.md)
- Base — принятый Stage C #405, `ee33b0bb7e736ad129f64afe27f10d1fb93091ea`.

## Исправления

- **D-F01.** Убрано неиспользуемое начальное значение `claims`. Сохранены конкурентные вызовы, закрытие второго клиента в `finally` и все проверки единственного durable claim.
- **D-F02, доставка.** Сбой GitHub до публикации оставлял запрос в состоянии `registered`. В принятом Stage C и исходном Stage D `read_request_status` только наблюдал строку, поэтому опрос не мог возобновить доставку. Воспроизведение с HTTP 503 до первого комментария оставило одну зарегистрированную строку без принятия, завершения и квитанции. Исправленный локальный MCP fixture один раз повторяет канонический запрос с тем же ID и аргументами, только если ответ сообщает о неподтверждённой доставке, а статус подтверждает `pending/registered`. Регрессия в браузерном fixture проверяет один request comment и одну устойчивую ссылку на квитанцию.
- **D-F02, OAuth.** На собранном Worker с одноразовой PostgreSQL 17 нативный OAuth отклонил 101-ю интроспекцию с `429`. Это произошло при повторной проверке токена после обработки запроса, и клиент получил `outcome-unknown`. Более длинный Stage D использовал тот же счётчик интроспекций, что Stage B/C. Локальный runner очищает только счётчик `no-trusted-ip|/oauth2/introspect` между сценариями. Лимит действует внутри каждого сценария. Разрешения, токены, делегации и сохранённые запросы проходят по прежним путям.

## Проверка

- Узкий локальный сценарий с HTTP 503 подтвердил восстановление доставки и получение проверенной квитанции. Две части локального Pin/Unpin-сценария заняли по 49 интроспекций. Проверены обе потери ACK, HMAC/GitHub delivery, повтор и сверка квитанции, stale, no-op, Unpin и записи History.
- Оба TypeScript project graphs, ESLint затронутых файлов, разбор Python и `git diff --check` прошли. Исправления ограничены тестовыми файлами и включением нового вспомогательного файла в Node typecheck.
- Точный низкоуровневый сбой GitHub в первом удалённом прогоне неизвестен. Локально подтверждена цепочка отказа до публикации и её исправление. Полный CI и connected acceptance на новом head проводит Мира.


## Coordinator checkpoint

Stage D принят Мирой на exact head `28aba9411c47839258048fad5cec0ec25027ceed`: **PASS**.

- Main CI `46230049747` — SUCCESS.
- Forum-control OAuth/GitHub Chromium acceptance `46230052257` — SUCCESS, включая deterministic pre-delivery recovery, lost request ACK, lost receipt ACK и canonical Pin/Unpin receipt markers.
- Все остальные реально запущенные applicable connected acceptance на exact head — SUCCESS.
- D-F01 и D-F02 закрыты. Полный evidence: [REVIEW.md](REVIEW.md).

Stage E разрешён в stacked chain без merge Stage D в main.
