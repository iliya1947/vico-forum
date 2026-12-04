# User AI — квалификация moreHref после no-hit replacement

04.12.2026, Business-Лёва. Ответ на [запрос в #400](https://github.com/iliya1947/vico-forum/pull/400#issuecomment-7397457689) и pending observation из [review 6](FINAL-COORDINATOR-REVIEW-6.md).

Frozen #403 exact **`00029865b1d5039e2fb051ec7c44ea4c6bd0bdcb`**; main при квалификации `9a7921d18c3ab2c36f99a8c32e48888e14dc9acc`, current main при публикации **`6804f7c279e54f82b4c310e04e9e7f6ec2883212`**. Exact delta — одна добавленная строка `AGENT_LOGIC_ERRORS.md`; implementation/product/PLAN не изменились после author handoff. Квалификация выполнена без product/test source edits.

## Verdict

**Не дефект текущего User AI v1 в запрошенном healthy no-hit late `1→0` сценарии.** Наблюдение о потере `moreHref` верно, но обязательный no-hit результат сохраняется: честный `no-match` и актуальный Help/create path. Принятый контракт не требует отдельный same-term Search-link в каждом таком финальном placement ответе.

Search остаётся канонической поверхностью более широкой выдачи. Это требование не превращается в безусловную обязанность сохранять поле `moreHref` при любой перестройке no-hit результата. Здесь нет показанной длинной выдачи/обрезанного topic shortlist, для которого пользователю нужен переход к оставшимся результатам.

Квалификация ограничена указанной веткой. Она не объявляет необязательной широкую Search-поверхность, не снимает D-31 и не оценивает как допустимую потерю пригодного creation path. Новый finding/correction package или optional feature/backlog не создаётся.

## Основание в принятом контракте

1. [D-31](../../DECISIONS.md), строка 60, задаёт три положения: до трёх релевантных тем; при отсутствии хорошего совпадения — сообщить об этом и направить к правильному месту создания; ordinary Search — поверхность более широкой выдачи. Последнее положение не содержит требования same-term ссылки в каждом no-hit ответе.
2. [Product concept §4](../../research/user-ai-product-concept.md#4-поиск-правильной-темы), строки 104–105: «Если хорошего совпадения нет — честно сказать об этом и предложить правильное место для новой темы»; «Для длинной выдачи остаётся обычный Search».
3. [PLAN §1](PLAN.md#1-архитектура-и-путь-запроса), строки 24–25, отдельно задаёт standard Search для длинной выдачи и доступный creation path/одно уточнение для no-hit/placement. [PLAN §7/§8](PLAN.md#7-порядок-реализации), строки 108/123, сохраняет доступную полную выдачу и проверку Search с длинной выдачей, без нового универсального no-hit поля.
4. На проверяемом output текущие no-hit obligations положительно выполнены: `kind: navigation`, `notice: no-match`, Help-card с `instructionKey: consultantPlacement`, без stale category. Вывод не основан только на безопасности fallback или отсутствии старой карточки.
5. Native Search остаётся работоспособным через прежний route/GET form; `ForumShell` содержит прямой `forumSearchPath(locale)` link (`app/forum/ui.tsx:239`), `SearchView` — search form (`views.tsx:499`). Нормальная found/shortlist ветка по-прежнему отдаёт same-term full Search link. Поэтому доступность canonical широкой выдачи не устранена.

В отличие от предыдущего FINAL-F02-R3, здесь не утрачен прямо обязательный результат сценария. В R3 безопасный Search-only не выполнял положительное требование creation path; теперь именно этот актуальный путь присутствует. Нельзя переносить тот finding на любую необязательную дополнительную ссылку только из-за того, что она была в initial DTO.

## Код и UI на exact head

- [`navigation.server.ts:150–159`](https://github.com/iliya1947/vico-forum/blob/00029865b1d5039e2fb051ec7c44ea4c6bd0bdcb/app/consultant/navigation.server.ts#L150): normal retrieval no-hit добавляет `found.moreHref` поверх placement. При найденных topic cards отдельная ветка сохраняет `moreHref` и использует boolean source revalidation, а не placement replacement.
- [`placement.server.ts:84–95`](https://github.com/iliya1947/vico-forum/blob/00029865b1d5039e2fb051ec7c44ea4c6bd0bdcb/app/consultant/placement.server.ts#L84): current placement не содержит внешнего `moreHref`; изменённый no-hit result возвращается как replacement.
- [`consultant.ts:99–101`](https://github.com/iliya1947/vico-forum/blob/00029865b1d5039e2fb051ec7c44ea4c6bd0bdcb/app/routes/consultant.ts#L99): action публикует сам current replacement. Поэтому дополнительная initial ссылка действительно не наследуется.
- [`contract.ts:55`](https://github.com/iliya1947/vico-forum/blob/00029865b1d5039e2fb051ec7c44ea4c6bd0bdcb/app/consultant/contract.ts#L55), `client.ts:33–38,85` и `panel.tsx:444`: `moreHref` технически optional, decoder принимает его отсутствие, UI показывает link только при наличии. Сам по себе optional DTO ещё не доказывает product-допустимость; решающее основание — условия D-31/PLAN и фактически сохранённый сценарий выше.
- Существующий unit case `does not pad missing current matches...` ожидает `moreHref` в обычной no-hit ветке. Этот факт проверен и не игнорируется: он подтверждает normal-path behavior, но не задаёт отдельного принятого требования сохранять дополнительное поле во всех final replacements. Source/test этой normal ветки не меняется.

## Контролируемое endpoint-доказательство

Реальный `action()` frozen source с настоящими dependencies/navigation/placement/retrieval service; session, authority и native views контролируемые. Canonical lexical/source выдача задана пустой, current create allow сохраняется, provider отсутствует.

| No-hit case | Final destination / notice | Final moreHref |
| --- | --- | --- |
| `1→1` | category / no-match-read | `/en/search?q=Database+Workloads` |
| `1→0` | **Help / consultantPlacement / no-match** | **отсутствует** |
| `0→0` | Help / consultantPlacement / no-match | `/en/search?q=Database+Workloads` |

Все три диагностические проверки PASS. Команда `pnpm exec tsx /workspace/vico-user-ai-probe/more-href-qualification.mts`; output `/tmp/user-ai-more-href-qualification.jsonl`. Это controlled endpoint proof, не real-PG/native-auth acceptance.

Отдельно на неизменённом head выполнены **3 existing unit controls PASS / 109 skipped** (`/tmp/user-ai-more-href-controls.log`): четыре найденные темы → cap 3 + ordinary same-term Search; обычный no-hit без поздней перестройки → сохранённый `moreHref`; Help-scope discovery → ordinary full Search с тем же query. Первый test также проверяет явное `Find more`. Новые tests в implementation не добавлялись.

Полные suites повторно не запускались: product source не изменился, предыдущий [author evidence](FINAL-AUTHOR-RESULT.md) относится к тому же exact head. GitHub CI/acceptance не запускались и не анализировались. Новых подтверждённых ошибок reasoning нет; корректно обозначенное potential observation в journals не заносится.

## Передача

**Следующая — Business-Мира:** учесть verdict «не дефект» в review 6, выполнить её exact-head/current-main re-read и решить SOURCE-CLEAN closure. Только после её SOURCE-CLEAN разрешён coordinator runtime; это заключение не является coordinator/independent PASS. Implementation остаётся frozen `0002986`, нового code commit нет. Stage 6, Task #1/#3 и permanent docs PR отдельно.
