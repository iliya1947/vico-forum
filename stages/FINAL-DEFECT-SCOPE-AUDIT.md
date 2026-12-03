# Final defect scope audit — current v1 vs future groundwork

Назначение файла — повторная проверка по прямому запросу владельца: не были ли findings финальных ChatGPT-control review/correction cycles ошибочно отнесены к текущей задаче вместо future/Stage-6 groundwork.

Проверены действующие `AGENTS.md`, `TASK.md`, `PLAN.md`, `research/product-scope-v1.md`, `research/user-journey-v1.md`, `DECISIONS.md`, три independent review отчёта и correction/residual findings. Current main при аудите: `a678051c0403d1734a2aab649b3458c987b4cf22`.

## Итог

Проверены **26 defect-ID**:
- Independent Review 1: M-01…M-07;
- coordinator residuals после него: FC-F01, FC-F02;
- Independent Review 2: R2-01…R2-06;
- correction residuals: R2-05-F01, R2-06-F01;
- Independent Review 3: R3-01…R3-08;
- coordinator census: R3-C01.

**Ни один из этих 26 findings не является future/Stage-6 groundwork.**

Два finding являются не product-runtime bugs, а текущими quality-gate defects:
- **M-07** — отсутствовало прямо требуемое PLAN §8 positive connected coverage каждого read tool;
- **FC-F02** — stale reverse-consumer/test fixture ломал обязательный current CI after M-03 correction.

Остальные относятся к текущей repository/local-CI функциональности v1.

## Классификация

| Finding | Класс | Основание текущего v1 |
| --- | --- | --- |
| M-01 | current implementation defect | Выбран текущий MCP tool contract; невалидный tools/list ломает подключение текущего интерфейса, а не будущую интеграцию. |
| M-02 | current privacy/correctness defect | Текущий read scope обязан выдавать только разрешённую актуальную projection; stale protected payload нарушает это сейчас. |
| M-03 | current bulk-task defect | V1 допускает подтверждённый фиксированный набор targets, исполняемый последовательными canonical operations; специальная bulk capability не требуется, но continue-per-target semantics уже текущие. |
| M-04 | current read correctness defect | Текущий read result обязан сохранять addressability/pagination; потеря IDs делает уже допустимые объекты недоступными. |
| M-05 | current read completeness defect | Authorization settings входят в текущий read scope; списки должны иметь native pagination и не терять допустимые роли. |
| M-06 | current task/result defect | Текущий fixed-target preparation обязан завершаться честным terminal outcome и не становиться ложным unknown до domain effect. |
| M-07 | current acceptance defect | PLAN §8 прямо требует positive call каждого current read tool. Это quality gate, не future feature. |
| FC-F01 | current read correctness defect | Уже допустимый published post с >200 attachments обязан оставаться читаемым текущим read_topic; исправление не добавляет новую attachment capability. |
| FC-F02 | current correction/CI defect | Stale Move fixture противоречил уже изменённой current dependency semantics и ломал обязательный database suite. |
| R2-01 | current privacy/correctness defect | Inspection/preparation уже входят в текущий v1 и не могут повторно раскрывать protected text после утраты допуска. |
| R2-02 | current confirmation defect | До текущего conversational confirmation владелец обязан увидеть полный конкретный task; непоказываемая поздняя цель нарушает v1. |
| R2-03 | current bulk/result defect | Current fixed-target bulk semantics требуют terminal result failed target и продолжение независимой цели. |
| R2-04 | current $0/runtime-bound defect | PLAN §9 принимает Workers Free boundary и требует bounded ordinary-tool/page work; алгоритм с 91 external request превышал current 50/request limit. |
| R2-05 | current status/reporting defect | PLAN требует per-target/step result, чтение итога после потери контекста и минимальные retained receipts; task status без recoverable target не выполнял текущий result contract. |
| R2-06 | current correlation defect | Repository/local MCP path уже обязан сохранять request ID и позволять отдельный status lookup после зарегистрированного pending request. |
| R2-05-F01 | current residual defect | Negative terminal result должен сохранять ту же минимальную factual target identity, что требуется current per-target reporting/reconciliation. |
| R2-06-F01 | current residual defect | Initial-response loss после возможной current durable registration не должен уничтожать уже известный correlation ID. |
| R3-01 | current pre-confirmation defect | User journey требует проверить применимость всей compound task до confirmation; гарантированно несовместимый own-step order нарушает это сейчас. |
| R3-02 | current structure correctness defect | Create category/section входят в high-impact v1, штатного delete нет; raw identity не может обходить writer-equivalent canonical name. |
| R3-03 | current authorization impact defect | Replace grants входит в high-impact current v1; default-role users реально затрагиваются. Existing Admin authorization UI уже различает default/implicit и explicit assignment, поэтому этот факт не является новой будущей capability. |
| R3-04 | current honest-status defect | Current result contract различает unavailable и outcome-unknown; proven pre-registration refusal нельзя выдавать за unknown. |
| R3-05 | current honest-status/privacy defect | Current result contract требует фактическую причину; unavailable/denied/projection mismatch нельзя сводить к выдуманному projection-changed. |
| R3-06 | current bounded-operation defect | PLAN требует bounded page/operation work и измеримый ordinary-tool cost under $0; point read с cost, растущим от unrelated retained data, нарушает текущую границу, а не будущий scale optimization. |
| R3-07 | current protected-read defect | Help/Attention входит в current read scope; native availability fact уже существует и нужен для безопасной текущей projection. |
| R3-08 | current coverage-semantic defect | Owner private history входит в current read scope; известный gap нельзя объявлять complete. |
| R3-C01 | current coverage-semantic defect | Global Owner History/Event log входят в current read scope; zero-gap metadata не должна ложно объявлять partial. |

## Специально перепроверенные пограничные случаи

1. **Bulk/mass operations.** Текущий v1 не требует отдельной специализированной bulk-команды. Но утверждённый сценарий допускает один подтверждённый фиксированный набор и последовательное выполнение existing canonical operations по каждому объекту. Поэтому M-03/R2-02/R2-03 и связанные status semantics не являются future bulk subsystem.
2. **R2-04.** Это не deployed Stage-6 quota acceptance. Defect был в уже выбранном алгоритме: один current Worker invocation мог структурно сделать больше external subrequests, чем допускает принятый Free-plan boundary.
3. **R3-06.** Это не performance polish для будущей нагрузки. Current PLAN требует bounded per-operation/page cost; запрос одного объекта не должен иметь неограниченную зависимость от unrelated retained rows.
4. **R3-03.** `explicitAssignment` — не новый future RBAC concept: existing current Admin UI уже показывает default-role marker и native repository уже хранит/выдаёт этот факт.

## Что действительно остаётся future/Stage 6 и не было включено в correction blockers

- реальное подключение Site/ChatGPT account и фактическое host approval UX;
- production secrets, GitHub App/OAuth credentials, deployed Worker/Hyperdrive/Owner binding;
- фактическая external delivery/production topology и deployed acceptance;
- future scheduler/background monitoring;
- отсутствующие domain capabilities вроде generic bulk backend, delete/archive/merge;
- production load behavior сверх уже принятой bounded repository/local correctness.

Следствие: причина повторных final correction cycles — не смешение future groundwork с current scope. Findings действительно относились к текущей реализации/acceptance, хотя часть из них была quality-gate, а не product-runtime bugs.
