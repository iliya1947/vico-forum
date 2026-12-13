# U25a — обычные группы Attention, пустой источник и 503

Pin 00519eb6b26eee4fe212185142b5db96ca57b0f4, локальный Chromium 158. Реальная GET-логика, SSR, React Router, разрешённый synthetic manager и только пустые списки/нули из readers. Нет POST, дел, вложений, реальных записей или изменений.

- Обычные ссылки всех 12 групп (6 Signals, 3 Complaints, 3 Security) правильно отмечают активный режим/группу и с JS, и без. При нуле Signals показывают 0 и пустой список, Complaints Open показывает page-local empty, Appeals/History только общий ноль.
- Security Attachments показывает обычную подпись пустых событий. Group 2 и Group 3 явно говорят «This section is not connected yet.»; reader для этих placeholder не вызывался.
- Имитированный сбой Signals показывает 503 и «Temporarily unavailable», а не поддельный ноль. Reload после восстановления возвращает Signals/Needs details.
- Непустые подсчёты, SQL/БД, реальные дела и непустые окна не проверены. SHA-256 6cb9a764fa0f439bdb886128b0eaa103de4e3a25cfee8490942e5c08c9d26b73.
