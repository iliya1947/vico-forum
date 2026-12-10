# U05c — «Популярное» и «Без ответа»

Pin `00519eb6b26eee4fe212185142b5db96ca57b0f4`. Восемь проверок исходников одним вопросом. Статус SOURCE-CHECKED; полное исполнение не закрыто.

- Popular: `app/routes/popular.tsx:21–46` → `db/hyperdrive-forum.ts:136` → `db/forum-repository.ts:1350–1403` → `app/forum/views.tsx:157–210`. Три одновременных top-10, не пагинация. Счётчик — видимые сообщения в публичной теме за соответствующее окно (включая первое); порядок count, latest, ID. Пустота отдельная для каждого периода, глобальной пустоты не заявляет.
- **Popular теряет язык и направление оригинального заголовка.** `ForumPopularTopicSummary` и SQL winner projection не выбирают sourceLocale, route его не передаёт, `views.tsx:194–196` выводит голый strong. LOC-07 требует metadata блока контента; это тот же класс, что Tag. На Unanswered оригинальный sourceLocale и dir передаются (`unanswered.tsx:30–40`; `views.tsx:257–259`).
- **У Popular не зафиксирована верхняя граница reference time.** `forum-repository.ts:1358–1373` использует только нижние cutoffs. Запись с публикацией после переданного referenceTime может попасть во все три агрегата и поменять ranking; это вывод из предиката, не доказанный инцидент. Проверить допустимые даты, период и конкурентный разрыв между захватом времени и SQL. Контракт `docs/UI_UX_PASS.md:174–176`.
- Unanswered: `app/routes/unanswered.tsx:23–46` → `db/forum-repository.ts:1406–1462` → `app/forum/views.tsx:218–285`. Публичная нерешённая тема с нулём видимых сообщений после исходного; исходное определено в хронологии независимо от его скрытия. Видимое число ответов не равно историческому наличию скрытых. Страницы 0–200, по 50+1, Previous сохраняется.
- **Пустое позднее окно Unanswered выдаёт глобальное «тем без ответа нет»** (`views.tsx:239–242`, `catalog.ts:1587–1589`) даже при наличии результатов раньше. Это тот же корневой класс, что Tags и другие списки; не считать новым отдельным дефектом для каждой страницы. Неверный page даёт 400, но общий экран предлагает повторить позже. Это общий класс с Search/Tags.
- Числа и видимость SQL, реальные 200/400/404/503/headers, cutoff и ties, 10/11 и 50/51, изменение видимости между HTTP, полный Browser/RTL и PostgreSQL — OPEN. Код продукта, CI, deployed runtime и прод не изменялись и не запускались.

## Локальное исполнение

Фактически запущены точные `Popular` / `Unanswered` loaders, настоящий React Router и SSR, с подменёнными reader и locale registry. Результат:

| Ветка | HTTP | Наблюдение |
|---|---:|---|
| Popular: две заполненные колонки, одна пустая | 200 | Только в пустом периоде «No topic activity in this period»; заголовки на иврите: `<strong>שלום עולם</strong>` |
| Unanswered: первая страница | 200 | Тот же заголовок: `<strong lang="he" dir="rtl">שלום עולם</strong>`, offset 0/limit 51 |
| Unanswered: поздняя пустая страница | 200 | offset 100/limit 51; Previous есть; глобальное «There are no unanswered topics right now» |
| Unanswered: page=201 | 400 | Reader не вызывался; общий экран «The forum could not be loaded / Please try again later» |
| Popular: классифицированный отказ reader | 503 | Error UI, не пустой рейтинг |

SSR подтверждает разметку и подачу, не SQL/тай-брейки/реальную сеть. Браузер, Worker, PostgreSQL, CI и prod не запускались.
