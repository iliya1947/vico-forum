# U04: наблюдаемый текст Category/Section на пустом окне

Коммит `00519eb6b26eee4fe212185142b5db96ca57b0f4`. Вызваны настоящие `CategoryView`, `SectionView` и `DiscoveryPager` через React server renderer и статический Router поверх синтетических DTO. Тексты взяты из canonical English catalog. Файловые URL логотипов заменены только в диагностическом окружении; визуальный стиль не оценивался. Продуктовые файлы не изменены.

| Случай | Счётчик в выводе | Сообщение | Previous |
|---|---|---|---|
| Category, страница 0, реально пустой объект | 0 sections | There are no sections in this category yet. | Нет |
| Category, страница 2, пустое окно при ненулевом общем количестве | 51 sections | There are no sections in this category yet. | Есть |
| Section, страница 0, реально пустой объект | 0 topics | There are no topics in this section yet. | Нет |
| Section, страница 2, пустое окно при ненулевом общем количестве | 51 topics | There are no topics in this section yet. | Есть |

HTML подтверждает один общий дефект формулировки в двух местах; переход Previous не потерян. Это не новый подсчёт прежней находки. Отсутствующая фраза о текущей странице не доказывает неправильный SQL-подсчёт. Источник пути проверен отдельно в `db/forum-repository.ts:3366–3422,3613–3698` и `app/forum/views.tsx:1971–1982,2071–2093`.

**Открыто:** реальный статический и клиентский маршрут с базой и окном 50/51, ошибки хранилища, actual DB trigger/каскады/скрытие/восстановление, переход по ссылке в Chromium. Не выполнялись CI, внешний Worker, PostgreSQL или production.
