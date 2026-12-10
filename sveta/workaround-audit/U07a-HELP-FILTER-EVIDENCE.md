# U07a — семь режимов и фильтры Help

Pin `00519eb6b26eee4fe212185142b5db96ca57b0f4`. Проверка похожих вопросов отдельно. Семь режимов имеют собственную выборку по исходникам, функциональная приёмка OPEN.

1. **Режимы:** route `category.tsx:69–139` → `hyperdrive-forum.ts:156–165` → `forum-repository.ts:2860–3028,3031–3212`. All; Needs Help (unsolved); Active (visible non-root reply); Solutions (solved); Mine (session author); Want to Help (others' unsolved); For Me (others' unsolved, overlap with tags of public authored/participated Help, no unrelated fallback). Три персональных режима только с сессией; точный actor ID из неё. Needs review требует полномочия. Гостю доступны публичные режимы.
2. **Заведомо пустые сочетания:** open/help/for-me + solved, solutions + open, active + no answers. Форма предлагает эти варианты (`views.tsx:1331–1350`), переход по режиму сохраняет фильтр (`1184–1208`), SQL правильно пересекает условия (`repository:2980–2999,3154–3202`), UI выводит обычное «No questions match these filters» (`views:1514–1517`). Это неоднозначная обратная связь, не неверная серверная выдача. `docs/UI_UX_PASS.md:473–485` прямо требует комбинировать и сохранять фильтры: нельзя объявлять сохранение ошибкой или «чинить» ослаблением SQL. Для приёмки сравнить явное объяснение несовместимости либо подсказку, не теряющую настройки пользователя.
3. **Ограничение режима:** Help не читает `page`; Active/Mine/Want to Help/For Me ограничены 100 без lookahead/следующей страницы/признака усечения; All/Open/Solutions не имеют этого limit. Для части режимов limit согласован (`docs/UI_UX_PASS.md:350–353,394–407`), поэтому отсутствие пагинации не классифицировано как нарушенный обещанный сценарий. Данные на 101 и нагрузка незакрыты.
4. **Историческая формулировка Mine:** SQL фильтрует скрытые собственные вопросы, а пустой Mine говорит «Вы ещё не задавали вопросов» (RU `manual-values.ts:1475`). Условно ложно тогда, когда все собственные вопросы скрыты; корректная формулировка возможна без изменения видимости. Тестовой реальной БД с этим состоянием не было.

## Исполнено локально, ограниченно

Реальный pinned category loader, Static Router и гостевой SSR с синтетическими reader/session/authorization. Ни одного реального обращения к DB.

| Сценарий | Наблюдение |
|---|---|
| Гостевой All | 200, вызван отдельный All |
| Open+solved, Solutions+open, Active+none | 200, точный режим и фильтр дошли до reader, обычный filtered-empty; в гостевом HTML опции присутствуют |
| Переход с выбранным solved | HTML ссылки сохраняет `mode=open&solution=solved` |
| Некорректный page для Active | 200, reader Active без окна; подтверждает route без поддержки page |
| Гость Help/Mine/For Me | 401, reader не вызван |
| Вход Help/Mine/For Me | 200, отдельные методы получили actor из синтетической сессии. Signed UI отдельно не рендерился |
| Signed needs-review без разрешения | 403, reader не вызван |
| Классифицированная ошибка reader | 503, не empty |

SQL-множества/счётчики/применение фильтра к real data, badge/hidden variation, 100/101, stale ACL и реальный browser OPEN. Ничего в продукте, CI или production не изменялось.
