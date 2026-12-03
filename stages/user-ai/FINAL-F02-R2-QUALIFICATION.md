# FINAL-F02-R2 — квалификация по действующему scope

04.12.2026, Business-Лёва. Отдельный ответ на запрос владельца в #400: сначала дать verdict, не исправлять finding автоматически до ответа.

Объект: #403, exact **`d9c5011dc284d8d1714a2bddc8b1be4cacb9b229`**. Current main **`999ff99eeaf3bbca320185ded793440b90c471a5`**; относительно `a678051c` изменились только две строки `AGENT_LOGIC_ERRORS.md`. Принятые User AI product/PLAN и проверяемая реализация не менялись.

## Verdict

**FINAL-F02-R2 — дефект текущей реализации User AI v1. Обе части подтверждены:**

1. Пустая категория как единственный предложенный путь в сценарии no-hit / «куда задать вопрос» не выполняет уже принятое требование доступного пути создания, когда создание сейчас разрешено.
2. Если последний пригодный раздел исчез до финального native snapshot, сохранять ту же category-placement карточку из-за совпадения ID/name также ошибочно: она потеряла свойство, на котором основана рекомендация.

Это не требование будущей активации или расширения продукта. Квалификация ограничена **placement/no-hit**, а не любыми ссылками на пустую категорию. Ниже отдельно определены границы denied/read-only сценариев.

## Основание в принятом контракте

- [D-31](../../DECISIONS.md): «При отсутствии хорошего совпадения Consultant сообщает об этом и направляет пользователя к правильному месту создания новой темы».
- [PLAN, §1, строка «Куда задать вопрос»](PLAN.md#1-архитектура-и-путь-запроса): «При отсутствии хорошего совпадения явно сообщить это и дать доступный путь создания». Та же строка разрешает один вопрос о цели/технологии при недостатке информации.
- [Product concept, §3D и §4](../../research/user-ai-product-concept.md#d-consultant-ведёт-к-действию): результат actionable; «Подходящей темы нет — вот куда создать новую»; при no-hit предложить правильное место новой темы. §2 и §3B уже включают question-placement assistance.
- [PLAN, §2](PLAN.md#2-полномочия-knowledge-и-границы-данных): для contextual action нужна **текущая нативная применимость**; при ответе заново гидратируются ссылки **и зависимости**. Выбор места использует existing ordinary category/section tree, Help и current permission/AP-10 hints.
- [PLAN, §8](PLAN.md#8-repositorylocal-ci-и-quality-acceptance): section routing и placement ведут к фактической доступной странице; repository/local acceptance проверяет результат до внешнего rollout.

Review 4 сам по себе не создаёт новое product requirement. Источник обязанности — уже принятые D-31, product concept и PLAN. Review-3 разрешение category как промежуточного browse/selection пути не отменяло требование довести пользователя до существующего следующего шага. Мой прежний вывод, что правдивого category label достаточно и 0/1/2 sections одинаково допустимы, был слишком широк.

## 1. Категория с нулём пригодных child sections

### Фактическая цепочка

1. Discovery вызывает `consultantPlacement(..., noMatch=true)`, если подтверждённых topic cards нет: [navigation.server.ts:150](https://github.com/iliya1947/vico-forum/blob/d9c5011dc284d8d1714a2bddc8b1be4cacb9b229/app/consultant/navigation.server.ts#L150). Прямой placement intent попадает в тот же helper через строки 122–125.
2. В [placement.server.ts:51](https://github.com/iliya1947/vico-forum/blob/d9c5011dc284d8d1714a2bddc8b1be4cacb9b229/app/consultant/placement.server.ts#L51) contextual category принимается по существованию/ID. Named category выбирается в строках 61–69. Проверки наличия пригодного child section нет.
3. Строки 70–80 возвращают единственную category card с `consultantCategoryBrowse`; для no-hit — `no-match-read`, в том числе при действующем create allow и отсутствии `topics.create` restriction.
4. [CategoryView:1906](https://github.com/iliya1947/vico-forum/blob/d9c5011dc284d8d1714a2bddc8b1be4cacb9b229/app/forum/views.tsx#L1906) содержит просмотр category и child-section cards. При `sections.length === 0` выводит `sectionsEmpty` (строки 1942–1945). Собственного topic/question composer здесь нет.
5. Следовательно, предложенная цепочка `Consultant → category → section → native composer` обрывается на category. Общая навигация форума остаётся доступна, но пользователь должен заново самостоятельно искать путь. Это не означает, что весь сайт стал недоступен; это означает, что предложенный Consultant путь не выполняет его placement-задачу.

### Почему это текущий дефект

Пустая category уже допустима нынешними native readers/writers: `readHomepage` использует left joins и возвращает `sections: []`; `readCategory` тоже возвращает существующую category без sections. В уже выполненном R3 browser U4 такая category была создана и открыта. Это не предположение о будущей схеме или ещё не реализованном механизме.

Существующие Section и Help уже имеют формы создания. Например, Help использует тот же `forum.topic.create` и отсутствие `topics.create` restriction в [category loader:100](https://github.com/iliya1947/vico-forum/blob/d9c5011dc284d8d1714a2bddc8b1be4cacb9b229/app/routes/category.tsx#L100), а его native question form уже существует. Нужен корректный выбор/уточнение среди существующих поверхностей; добавление composer в CategoryView, новых разделов, permissions или AI capabilities из finding не следует.

**Verdict по части 1: дефект.** Удаление ложного обещания «создайте здесь» исправило wording, но само по себе не выполнило требование доступного следующего шага.

### Граница этого вывода

- При create deny или AP-10 restriction нельзя требовать реальную публикацию вопреки guard. В этих ветках нужны честные read-only объяснение/навигация; запрет не является ошибкой.
- Запрос «открой категорию X» может корректно вести в пустую category: это существующая публичная страница. **Пустота категории сама по себе не дефект** и не основание запрещать такие ссылки во всём navigation catalog.
- Для placement не следует выдавать пустую category за промежуточный выбор следующего section. Denied-регрессии должны защищать permissions и смысл инструкции; не нужно вводить новое требование наличия доступного composer для пользователя, которому создание запрещено.

## 2. Поздний переход `1 usable section → 0`

### Фактическая цепочка

1. В начале matched/contextual category имеет один пригодный section, поэтому может служить промежуточным путём к native composer.
2. Нативный [moveSection:228](https://github.com/iliya1947/vico-forum/blob/d9c5011dc284d8d1714a2bddc8b1be4cacb9b229/db/forum-structure.ts#L228) уже сейчас может перенести этот section в другую ordinary category. Операция меняет `forum_sections.category_id`, не обязана менять ID/name исходной category и не требует будущего delete/visibility API.
3. Перенос завершён **до установления финального native snapshot**; fresh reader уже видит пустую category.
4. [placement.server.ts:81](https://github.com/iliya1947/vico-forum/blob/d9c5011dc284d8d1714a2bddc8b1be4cacb9b229/app/consultant/placement.server.ts#L81) заново вычисляет карточку и сравнивает JSON. Поскольку само вычисление не учитывает наличие пригодного child section, результат после потери последнего section совпадает с прежним.
5. Callback возвращает `true`; [Consultant action:97](https://github.com/iliya1947/vico-forum/blob/d9c5011dc284d8d1714a2bddc8b1be4cacb9b229/app/routes/consultant.ts#L97) сохраняет карточку. Fresh snapshot есть, но семантический predicate неполон.

**Verdict по части 2: дефект того же текущего placement-контракта.** Проверять актуальность ID/name недостаточно, если пригодность пути зависит от существования следующего section.

Это не возобновление снятой COMMIT-race гипотезы. Здесь изменение уже доступно **внутри** принятой финальной точки проверки. Гарантировать неизменность структуры после snapshot, между HTTP-ответом и будущим кликом пользователя, не требуется. Нельзя выводить из finding необходимость блокировок через network, нового transaction protocol, изменения DTO или совпадения всего structure tree. Требуется проверить только использованное свойство: сохраняется ли предложенный пригодный следующий шаг. Например, изменение `2→1` само по себе не обязано инвалидировать category, если путь остаётся пригодным.

## Независимая проверка оснований

Исполнен реальный `consultantPlacement` из неизменённого `d9c5011` с controlled read fixtures, без provider/DB writes и без изменения implementation files. Probe: `/tmp/user-ai-f02-r2-qualification.mts`; вывод: `/tmp/user-ai-f02-r2-qualification.json`.

| Сценарий | При 0 sections выбран category | DTO `1→0` одинаков | Final proof принимает `1→0` |
| --- | --- | --- | --- |
| No-hit, create allow | да | да | да |
| No-hit, create deny | да | да | да |
| Contextual placement, create allow | да | да | да |
| Contextual placement, create deny | да | да | да |

В каждом сценарии positive control `1→1` принимается, а контроль с переименованием category отклоняется. Следовательно, callback действительно повторно читает данные; проблема не в отключённом recheck и не в stale fixture. Успешное завершение probe означает воспроизведение указанного поведения, а не acceptance PASS. Denied-строки показывают общий predicate, но сами по себе не доказывают нарушение требования создать тему при запрещённой публикации.

Проверка native CategoryView/readers/moveSection и source call chain закрывает условия достижимости. Новый полный browser/PG/CI прогон для этой классификации не выполнялся. Наличие пустой category в production-БД прямо сейчас не проверено; это не нужно для доказательства дефекта на уже поддерживаемом native состоянии. Live-model quality, стоимость и deployed resources не проверялись.

## Граница работы и дальнейший маршрут

Это **квалификация**, не correction handoff и не новый whole-feature review. Реализация #403, прежний author result и все source-closed F01-R1/F03–F07 остались неизменны. CI/acceptance, production и Stage 6 не запускались. Подтверждённая прежняя author omission уже записана Мирой в обоих service journals; дублировать запись не требуется.

Вывод передан владельцу до исправления, как запрошено. Для дальнейшего correction сохраняется существующее назначение из [review 4](FINAL-COORDINATOR-REVIEW-4.md): закрыть именно F02-R2 в no-hit/contextual placement и final usability proof, сохранив нормальный browse для пригодных categories, обычную explicit category navigation и permission/AP-10 boundaries. Новый product scope или Stage-6 activation для этого не нужны.
