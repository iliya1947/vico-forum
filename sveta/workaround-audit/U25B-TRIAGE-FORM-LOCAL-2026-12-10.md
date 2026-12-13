# U25b — форма изменения приоритета

Pin 00519eb6b26eee4fe212185142b5db96ca57b0f4. Chromium 158, реальные Triage/Router/loader, положительная синтетическая проекция. Ноль реальных POST/записей, один memory action fixture.

- Без JS и до hydration кнопка «Save priority» активна. В неотправленном FormData после выбора Normal есть priority=2 и expectedVersion=2, но operationId пуст. JS заполняет обязательный UUID только при обычном submit event; на гидратированном memory action присутствовал валидный UUID, кнопка на время ожидания выключена. Серверный документ без JS не отправлялся, результат HTTP не проверен.
- После тестового success и реального повторного чтения fixture: High и «Priority saved.»; после несохранённого выбора Normal поле показывает Normal, карточка остаётся High (корректно), но прежнее «Priority saved.» тоже остаётся. Не утверждаем запись второго выбора.
- SHA-256 b727746e146646953339e817a1874f1fed09bb3a9452e367d6924849a526cd6d.
