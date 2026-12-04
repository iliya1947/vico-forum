# User AI — квалификация late placement fallback

04.12.2026, Business-Лёва. Ответ на [запрос квалификации в #400](https://github.com/iliya1947/vico-forum/pull/400#issuecomment-7395387605); implementation автоматически не исправляется.

Объект — draft #403, frozen exact **`10de1d9e99b8f42ff7dba08c5cfccee4e4035b6d`**. Current main **`f40bc6e76cad778b2cf768e22d03c7d269beae61`**; после main `9cbe6e2`, использованного в предыдущем handoff, изменена только одна строка `AGENT_LOGIC_ERRORS.md`. Product/PLAN/runtime не изменились.

## Verdict

**Дефект текущего User AI v1 подтверждён для здорового no-hit → late `1 usable section → 0` → Search-only ответа.** Устаревшая category корректно отбрасывается, но обязательный доступный путь создания теряется, хотя тот же final snapshot уже позволяет вычислить актуальный Help destination и подтверждает право создания.

Это функциональная неполнота результата по D-31/PLAN, а не privacy leak, дефект coherent snapshot или post-proof TOCTOU. Новый finding ID и correction package здесь не присваиваются: квалификация возвращается Business-Мире.

**Contextual → Home сам по себе дефект потери creation path не доказывает.** Home — действительный browse/selection intermediary: native homepage сохраняет встроенную Help category, а её карточка ведёт к Help с обычной формой создания. Не требуется отдельная Help-card в каждом ответе или composer непосредственно на каждой промежуточной странице.

## Почему F01 не освобождает этот случай от D-31

- [D-31](../../DECISIONS.md) требует при отсутствии хорошего совпадения сообщить об этом и направить к правильному месту создания новой темы.
- [PLAN §1, строка «Куда задать вопрос»](PLAN.md#1-архитектура-и-путь-запроса), строка 25: «При отсутствии хорошего совпадения явно сообщить это и дать доступный путь создания». При недостатке информации допускается один вопрос о цели/технологии. PLAN §2, строки 41/43, связывает placement с current native applicability, existing structure, Help и permission/AP-10.
- [Принятый F01](FINAL-COORDINATOR-REVIEW.md), строки 123–141, требует current evidence на финальной границе, отбрасывания/безопасного перестроения устаревшего результата без повторного inference и сохранения функционального lexical/local fallback. Он не отменяет остальные product obligations для результата, который можно построить по здоровому текущему native view.
- [Review 4 closure](FINAL-COORDINATOR-REVIEW-4.md), строки 176–183, требует пригодного creation destination/ограниченного уточнения при create allow и «invalidate or recompute to a valid fallback» для `1→0`. Здесь `valid` означает совместимость и с currentness, и с применимым D-31. Одного отсутствия старой category недостаточно.

В проверяемом случае нет outage, неизвестных прав, quota/timeout, provider failure или session downgrade. Обычный поддерживаемый перенос последнего раздела меняет структуру до final MVCC snapshot. Native reads успешны; authorization complete, `forum.topic.create` сохранён, `topics.create` отсутствует; повторный placement уже возвращает Help. `kind: fallback` и удаление no-hit notice сами по себе не превращают эту здоровую ветку в недоступность возможности.

При настоящей недоступности authority/source/provider или изменении допуска безопасная деградация остаётся разрешённой по PLAN; эта квалификация не требует обещать создание при denied, повторять inference либо сохранять неактуальное no-hit утверждение, если его основание утрачено. В описанном контролируемом race topic evidence не меняется: меняется только пригодность первоначального placement destination.

## Фактическая цепочка на frozen head

1. [`navigation.server.ts:140–152`](https://github.com/iliya1947/vico-forum/blob/10de1d9e99b8f42ff7dba08c5cfccee4e4035b6d/app/consultant/navigation.server.ts#L140) после пустой discovery выдачи вызывает `consultantPlacement(..., true, onEvidence)`.
2. [`placement.server.ts:49–89`](https://github.com/iliya1947/vico-forum/blob/10de1d9e99b8f42ff7dba08c5cfccee4e4035b6d/app/consultant/placement.server.ts#L49) выбирает ordinary category только с пригодным child section. Final callback заново вычисляет результат из `snapshot.reader/restrictions`, но возвращает лишь equality с initial result. При `1→0` fresh result — Help, `consultantPlacement`, `notice: no-match`; equality — false.
3. [`consultant.ts:57, 92–106`](https://github.com/iliya1947/vico-forum/blob/10de1d9e99b8f42ff7dba08c5cfccee4e4035b6d/app/routes/consultant.ts#L92) на false использует generic `fallback()` с `projectDisclosure(null, false)`. Это искусственно неполный disclosure для fallback, а не фактическая потеря прав в snapshot.
4. [`navigation.server.ts:108–125`](https://github.com/iliya1947/vico-forum/blob/10de1d9e99b8f42ff7dba08c5cfccee4e4035b6d/app/consultant/navigation.server.ts#L108) для `Find a topic about Database Workloads` сохраняет выбранный Search, пропускает placement и возвращает только `/en/search`, instruction `searchIntro`, без исходного query/no-hit/creation path.
5. [`SearchView:472–575`](https://github.com/iliya1947/vico-forum/blob/10de1d9e99b8f42ff7dba08c5cfccee4e4035b6d/app/forum/views.tsx#L472) предлагает поиск и результаты, но не Help/create CTA или composer. Общая ссылка Home в shell не делает любую страницу пригодным placement intermediary: пользователь снова должен сам найти место создания.
6. В contextual варианте получается `/en`, `consultantSections`. [`home.tsx`](https://github.com/iliya1947/vico-forum/blob/10de1d9e99b8f42ff7dba08c5cfccee4e4035b6d/app/routes/home.tsx#L17) передаёт категории без фильтра; [`readHomepage:1264–1330`](https://github.com/iliya1947/vico-forum/blob/10de1d9e99b8f42ff7dba08c5cfccee4e4035b6d/db/forum-repository.ts#L1264) сохраняет встроенный Help даже без ordinary sections; [`HomeView / HomepageCategoryCard`](https://github.com/iliya1947/vico-forum/blob/10de1d9e99b8f42ff7dba08c5cfccee4e4035b6d/app/forum/views.tsx#L100) даёт прямую ссылку категории. Native Help loader/form применяют current create/AP-10 guards (`category.tsx:94–114`, `views.tsx:1218,1336`). Поэтому обобщение «Home тоже обязательно теряет creation path» не подтверждено.

## Контролируемое endpoint-доказательство

Запущен реальный `action()` из frozen source с настоящими `createConsultantDependencies`, `navigateConsultant`, `consultantPlacement` и `ForumRetrievalService`. Каноническая lexical выдача задана пустой, provider отсутствует. Request context/session/authorization/readers контролируемые; перед final boundary reader меняется с `before` на `after`. Внутри того же snapshot отдельно снят fresh placement; затем выполняется обычный callback action и сериализация HTTP response. Никаких product files или tests в #403 не менялось.

| Вход | Sections initial → final | Fresh placement в final snapshot | Фактический HTTP 200 ответ |
| --- | --- | --- | --- |
| `Find a topic about Database Workloads` | `1→1` | Category / browse / no-match-read | Тот же navigation result |
| То же | `1→0` | **Help / consultantPlacement / no-match** | **fallback / Search-only / searchIntro / без notice** |
| То же | `0→0` | Help / consultantPlacement / no-match | Тот же navigation result |
| `Where should I post my question?`, category context | `1→1` | Category / browse | Тот же navigation result |
| То же | `1→0` | Help / bounded placement clarification | fallback / Home / consultantSections |
| То же | `0→0` | Help / bounded placement clarification | Тот же navigation result |

Все шесть диагностических assertions PASS. Команда: `pnpm exec tsx /workspace/vico-user-ai-probe/late-placement.mts`; raw local output `/tmp/user-ai-late-placement-qualification.jsonl`. Initial harness attempt не установил обязательный `authorizationOwnerContext` и завершился до проверяемой ветки; после добавления того же `undefined`, что в штатном test setup, выполнены все шесть случаев. Это diagnostic harness setup, а не продуктовый failure.

Границы evidence: это controlled endpoint proof, **не real-PostgreSQL/native auth acceptance**. Достижимость native last-section move уже доказана предыдущим R4 PG regression, native homepage/Help путь дополнительно прослежен по source. Полные suites повторно не запускались — product source не изменился. GitHub CI/acceptance не запускались и не анализировались.

## Что требуется сохранить при будущем correction

Здоровый no-hit late `1→0` должен завершаться текущим пригодным creation/browse path либо применимым bounded clarification; stale destination не публикуется. Конкретный способ локального перестроения выбирается в correction package. Это не назначение нового snapshot/fence protocol, model retry, глобального route redesign или гарантии неизменности структуры после final proof. Deny/unavailability должны остаться fail-closed; пригодные nonempty category и обычный explicit browse должны сохраниться.

Мой [предыдущий author result](FINAL-AUTHOR-RESULT.md), особенно утверждение об одинаковой достаточности Home/Search/Help в строках 16/64/84, был слишком широк. Зелёные assertions проверяли только invalidation/allowlisted public routes и не доказывали D-31 на финальном ответе. Этот вывод отозван для описанной Search-only ветки; исторические результаты выполненных проверок сохраняются как факты. Ошибка reasoning внесена в оба журнала служебного PR.

## Передача

**Следующая — Business-Мира:** учесть узкую подтверждённую квалификацию в текущем assembled source review, завершить доступный remaining scope и сформировать единый correction package. Нельзя считать текущий head SOURCE-CLEAN только на основании предыдущего author handoff. Новый correction автоматически не выполнялся. #403 остаётся frozen `10de1d9`; Лёва является автором и не заменяет independent reviewer. Task #1/#3, Stage 6 и final permanent docs PR отдельно.
