Этот файл фиксирует независимую квалификацию Мирой findings Марка после whole-feature review 5.

# Final independent review 5 — coordinator verification

Frozen #399 exact: **`db4abecdb5a3bf0fe111a040219bea859ae10982`**.  
Current main: **`973f808146b25559d1f1f04fb8b51bf538dbebe8`**.  
Stage 6 inactive.

## Итог

**R5-01–R5-04: 4/4 CONFIRMED current-task defects.**  
**Future-only findings: 0.**  
**Отдельных дополнительных findings после same-class census: 0.**

Ни один из четырёх пунктов не требует изменения принятого PLAN и ни один не относится только к будущему Stage 6. Это дефекты текущего repository/local v1 contract.

## R5-01 — CONFIRMED

Current v1 read scope включает ordinary Admin History, Super-admin scoped History/global Event log и exact-Owner private account/history projection. Нативные текущие History readers уже сохраняют и разрешённо показывают значения, необходимые для смысла события:

- Owner History `OwnerHistoryEntry.values` хранит закрытый набор primitive safe values; web Super-admin History отображает их по типизированным/контекстным labels. Для `system.requests` значение `count` является частью нативного измерения.
- `settings.registrationChanged` в `AdminHistoryChange` содержит типизированные `before/after` Google/email flags и version; обычный Admin History отображает эти изменения.

MCP projection теряет эти факты:
- общий `ownerEvent` не содержит `values`, поэтому разные разрешённые нативные измерения становятся неразличимыми; это затрагивает также private-profile History, использующую тот же shape;
- `read_admin_history` вручную удаляет `change.context`, а `adminEvent` не имеет безопасной проекции контекста.

Это не требование «отдать сырой History payload». Closure должна сохранить явный closed allowlist разрешённых model-facing значений/контекста и существующие privacy/byte boundaries. Но текущий ответ не выполняет утверждённую цель чтения существующего административного состояния.

## R5-02 — CONFIRMED

Опубликованный MCP contract принимает Complaint `page` как one-based integer (minimum 1). Adapter перед вызовом native readers вычитает 1. Нативные readers возвращают `page` как zero-based index, а projection публикует его без обратного преобразования.

Следствие: `page:1` возвращает `page:0`; использование возвращённого значения для продолжения повторяет первую страницу. Тот же mismatch есть у:

- open Complaint Cases;
- resolved Cases;
- Complaint timeline/history;
- pending Appeals;
- nested `reports/notes/evidence/context` в Case review;
- те же nested страницы внутри Appeal review.

Также exposed schema и internal `numberPage` не согласованы по верхней границе: schema допускает значения далеко за пределами native 0..10000 index.

Current Complaints read scope прямо входит в v1, поэтому это текущий contract defect, не future groundwork. Closure должна дать одну согласованную опубликованную систему нумерации и round-trip текущей/следующей страницы на всех перечисленных consumers, включая обе границы диапазона.

## R5-03 — CONFIRMED

Production ingress корректно валидирует read/inspection/`prepare_task`/`read_task_status` transport request до durable registration и возвращает HTTP 400 на невалидный input.

Но repository/local MCP fixture branch `connected.additional` не применяет descriptor/input validation до вызова transport. Поэтому заведомо невалидный request попадает в ingress, получает pre-registration HTTP 400, а общий wait adapter трактует транспортный reject как возможную потерю ответа и возвращает новый UUID + `outcome-unknown/transport-unavailable`.

Это противоречит current repository/local MCP contract: known invalid arguments не могут изображаться как возможный зарегистрированный/неизвестный запрос. Класс охватывает все tools, идущие через `connected.additional`: дополнительные reads, inspections, preparation и task-status. Genuine response loss после возможной регистрации должен остаться outcome-unknown с исходной корреляцией.

## R5-04 — CONFIRMED

Current structure storage/native contract допускает существующие ordinary category/section IDs как PostgreSQL `text`; schema не задаёт UUID/ASCII/length invariant для существующих IDs. Нативный structure writer/reader валидирует identity как nonempty и без запрещённых control/separator code points, но не вводит 2048 UTF-16-unit предел.

Model-facing inspection schema ограничивает ID 2048 **code points** через `Array.from`. Поэтому существующая допустимая цель, например 1025 non-BMP code points, проходит inspection/preparation и может быть показана Owner как готовая задача.

Позже:
- `structure-command.server.ts` использует JavaScript `.length <= 2048` (UTF-16 code units) при выборе prepared structure step;
- `request-store.server.ts` использует тот же unit mismatch для attempted target identity.

В результате текущая валидная persisted/native цель может быть подготовлена, но отвергнута при регистрации как `prepared-step-mismatch` без изменения состояния. Это текущий v1 parity defect. Новый create генерирует UUID, но это не создаёт invariant для уже существующих rows. Move имеет отдельный действующий UTF-8 byte boundary и не должен автоматически унифицироваться с structure ID semantics.

Closure: inspection/preparation/selection/receipt identity должны согласованно принимать текущую допустимую native structure identity либо обязательный более узкий текущий предел должен быть установлен до выдачи готовой задачи. Никакого такого более узкого source-of-truth ограничения сейчас нет.

## Same-class census

Проверены соседние классы, относящиеся к четырём findings:

1. History loss локализуется в model-facing `ownerEvent` / `adminEvent` projections и их current consumers; raw payload passthrough не требуется.
2. Complaint page mismatch распространяется на все one-based MCP → zero-based native Complaint page adapters, включая nested Case/Appeal pages; отдельного пятого дефекта нет.
3. Pre-registration invalid-input misclassification локализуется в общей `connected.additional` validation hole; обычный Overview, request-status и writes уже валидируются до transport.
4. ID-length mismatch подтверждён для structure selector + retained attempted-target identity. Complaint IDs используют code-point bound; Move имеет отдельный byte bound; их менять только ради унификации не требуется.

## Scope classification

- R5-01 — current v1 read correctness/privacy-safe projection.
- R5-02 — current v1 Complaints pagination contract.
- R5-03 — current repository/local MCP correctness and honest status semantics.
- R5-04 — current structure-operation/native parity for valid persisted targets.
- Future/Stage-6-only: **none**.
- PLAN revision: **not required**.
- Production/Stage-6 action: **not required**.

Implementation не изменялся. CI/acceptance не запускались.

## Следующий отдельный шаг

Сформировать один aggregate correction package для R5-01–R5-04 и передать одному implementer. До этого correction assignment не активирован.
