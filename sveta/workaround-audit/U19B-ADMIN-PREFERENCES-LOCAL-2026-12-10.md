# U19b — обычные настройки Admin workspace в Chromium

Exact product pin `00519eb6b26eee4fe212185142b5db96ca57b0f4`. Настройки Administrator и реальные страницы Admin Users/Overview (loader, SSR, hydration), разрешённый синтетический viewer, две вымышленные строки. Ноль POST, без CI, продукта, внешних сервисов или реального входа.

- Compact из вкладки Settings обновил открытую Users: gap списка 12→7.2 px, padding карточки 16→11.2 px, gap навигации 8→5.6 px. Параметр технических деталей раскрыл обе строки (DOM и aria-expanded), ручное закрытие одной не затронуло другую. Reload восстановил оба раскрытия по настройке, Settings сохранили compact и флажок. Выключение восстановило CSS и закрытие деталей.
- Default Users изменил ссылки Settings и шапки, по клику открылся `/en/admin/users`. Явный `/en/admin` остался Overview, несмотря на ссылку шапки в Users. Last visited выбрал фактически открытый Overview, сохранив Users как default.
- Дефекта в этом проверенном маршруте нет. Другие страницы, Attention, мобильные браузеры и отдельные contract edge cases остаются открыты.
- SHA-256 матрицы: `66d1f8a04281d1165af545efb5ec4c96dabfdcd237b0affea6d7185bc4dab524`.
