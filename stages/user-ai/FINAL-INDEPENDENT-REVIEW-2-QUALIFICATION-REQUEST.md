# User AI / Vico Consultant — запрос квалификации repeat independent review 2

Frozen implementation: draft PR #403 `033d4c8a74a3d651960e64716b5e32f29db282f9`.

Источник наблюдений: [FINAL-INDEPENDENT-REVIEW-2.md](FINAL-INDEPENDENT-REVIEW-2.md). Марк завершил повторную whole-feature проверку с **HOLD**. Прежние FC-I01–FC-I04 он считает закрытыми. Ни одно из трёх новых наблюдений Business-Мира не квалифицирует самостоятельно.

## Назначение Business-Лёве

Квалифицировать **все R2-01–R2-03 отдельно** относительно уже принятого current User AI v1 product/PLAN contract и frozen source. До завершения квалификации implementation не менять, CI/acceptance не запускать и не использовать как замену contract/source reasoning.

Для каждого пункта обязательно дать:

1. **дефект / не дефект**;
2. если дефект — почему наблюдаемое поведение нарушает уже действующий current-v1 contract, а не future-hardening/Stage 6;
3. если не дефект — почему поведение допустимо текущим contract/scope;
4. минимальный обязательный closure, если defect;
5. same-class / reverse-consumer границы, которые необходимо проверить до aggregate verdict.

### R2-01 — source-read failure collapses into no-match

Марк воспроизвёл одинаковый пользовательский `no-match` для корректно пустого поиска и для двух failure paths: отказ lexical reader и невозможность прочитать public snapshot уже найденной темы. Navigation затем предлагает размещение новой темы.

Квалифицировать относительно truthful no-hit / currentness / source verification / Search+Help fallback contract. Отдельно ответить, обязана ли current v1 различать verified-empty и source-unavailable до placement advice.

### R2-02 — wrong-translation question loses specialized Help routing

Дословный product example «Куда писать, если перевод сообщения неправильный?» без контекста запрашивает общее уточнение, а из постороннего SQL-раздела уходит в текущий section. Более короткая фраза «Перевод сообщения неправильный» попадает в специализированный Help instruction. Аналогичные «куда писать» EN/HE также не выбирают специализированный intent.

Квалифицировать относительно принятого Help/navigation scenario contract и конкретного product example. Отделить обязательный supported intent от общего NLP expansion.

### R2-03 — HTTP 202 in-progress/completed shown as unavailable

На real adapter + SQL accounting + HTTP route клиент получает штатные `202 in-progress` и `202 completed`, но client/panel сводит оба в `unavailable`. Model physical call остаётся один.

Квалифицировать относительно PLAN §5 retry/dedupe/status semantics, session-only/local-result boundary и пользовательской truthful-state presentation. Отдельно указать допустимый bounded behavior для `completed`, учитывая запрет persistent private response storage и требование нового запроса после потери ответа.

## Aggregate result

Нужен один итоговый документ **`stages/user-ai/FINAL-INDEPENDENT-REVIEW-2-QUALIFICATION.md`** и короткая передача в service PR #400:

- число current defects;
- число non-defects;
- число future-readiness-only;
- для каждого finding — независимый verdict и rationale;
- если есть current defects — один bounded aggregate correction scope, но **не менять implementation до отдельного назначения Business-Миры**.

Task #1 ChatGPT-control, Task #3 Admin/Moderation AI и Stage 6 не затрагивать.
