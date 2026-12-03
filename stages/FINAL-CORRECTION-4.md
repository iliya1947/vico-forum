# Final correction 4 — aggregate R3 package

Назначение файла — единый correction package после Independent Review 3 и полного coordinator verification.

Implementation PR: #399.
Base exact head: `8300941444c1ba9599a381cc0cea77447c4340a9`.
Current main при формировании пакета: `a678051c0403d1734a2aab649b3458c987b4cf22`.
Основание: [полная coordinator verification](FINAL-INDEPENDENT-REVIEW-3-VERIFY.md).

## Scope correction cycle

Исправить одним циклом **9 подтверждённых current-task defects**:

### R3-01 — deterministic incompatible task sequence

`prepare_task` принимает последовательность, в которой гарантированный эффект предыдущего шага сам делает следующий шаг неприменимым. Подтверждённый пример: open Complaint `decide_complaint -> set_complaint_priority_override`; Decision гарантированно закрывает Case, поэтому следующий priority write уже не может быть применён без какого-либо внешнего race.

**Готово, когда:** preparation не допускает детерминированно несовместимую последовательность после учёта гарантированных own-task predecessor effects. Это должно работать как общий causal/pre-confirmation invariant для затронутых семейств, а не как hard-code одного Complaint-порядка. Внешние races и действительно неизвестные runtime effects продолжают обрабатываться существующими stale/unknown semantics.

### R3-02 — structure canonical identity mismatch

Structure writer канонизирует `name` через native validation/trim, тогда как immutable task duplicate identity использует raw args. Канонически эквивалентные имена могут обойти `duplicate-task-step`.

**Готово, когда:** identity/admission для structure steps использует ту же смысловую канонизацию имени, что и canonical writer. Эквивалентные inputs не становятся разными approved steps только из-за whitespace/эквивалентной формы. Same-class проверить для create/rename category/section; не менять native writer semantics.

### R3-03 — authorization impact / implicit default role

High-impact `replace_role_grants` показывает влияние через explicit assignment rows, хотя built-in default role `user` применяется и неявно. Одновременно model-facing `read_user_authorization` не сохраняет различие implicit/default и explicit assignment, хотя native targeted state его знает.

**Готово, когда:** model-facing targeted authorization state честно различает implicit default-role use и explicit assignment, а preflight high-impact grant replacement даёт достаточную factual информацию о широком/default-role воздействии. Не требуется конкретное имя поля или обязательный полный user enumeration; требуется корректная семантика без misleading `assignmentCount=0` как признака отсутствия affected users.

### R3-04 — proven pre-registration budget refusal becomes unknown

Worker budget hard-stop может вернуть 429 до регистрации durable request. Connected MCP transport превращает любой non-2xx в generic throw, а outer boundary выдаёт `outcome-unknown / transport-unavailable`, хотя для этого request registration доказанно не произошло.

**Готово, когда:** доказанный pre-registration budget refusal остаётся schema-valid фактическим `unavailable`/эквивалентным установленным отказом с безопасным code, а response-loss после возможной регистрации остаётся `outcome-unknown`. Эти два случая не смешиваются; автоматического retry/new ID нет.

### R3-05 — revalidation reason collapse

Protected result revalidation сворачивает source unavailable, denied и доказанный projection mismatch в один `stale / projection-changed`. Inspection/preparation revalidation делает то же через boolean false.

**Готово, когда:** revalidation сохраняет фактически установленный класс результата: current access denied, source unavailable/невозможность проверить и успешный re-read с реальным projection/state mismatch различимы. Stored protected payload при неуспешной revalidation по-прежнему не выдаётся. Same-class проверить read, inspection, prepare_task/read_task_status paths.

### R3-06 — unbounded point reads

`read_measure` для одной меры грузит все меры пользователя, делает per-measure restrictions fan-out и материализует всю timeline до Worker-side slice. `read_user_authorization` для одного пользователя тянет all roles/elevated-role IDs, которые точечная projection не использует.

**Готово, когда:** стоимость одного point read имеет фиксированную task-local bound и не растёт по количеству несвязанных measures/roles. Для `read_measure` выбранная мера и её timeline читаются bounded; для `read_user_authorization` используется targeted state без загрузки ненужных global role collections. Не создавать второй authorization/measures backend.

### R3-07 — Help topic availability fact lost

Native Help attention case различает hidden topic через `topicUnavailable`; web UI использует этот факт. Forum-control projection его теряет, а `topicTitle` может быть пустым и из-за безопасного text truncation.

**Готово, когда:** model-facing Help/attention result сохраняет явный безопасный availability fact (native `topicUnavailable` или эквивалент без потери смысла). Hidden topic нельзя спутать с доступной темой, чей display title усечён. Hidden title/content не раскрывать.

### R3-08 — private profile known History gap reported complete

`read_owner_user_private_profile` сохраняет nested History coverage metadata, но top-level read coverage может остаться `complete` при ненулевом доказанном native gap.

**Готово, когда:** ненулевой known History gap делает top-level coverage partial; zero gap сам по себе partial не создаёт. Nested reason/count сохраняются. Другие существующие partial reasons продолжают учитываться.

### R3-C01 — global Owner History zero-gap falsely partial

Global `read_owner_history/read_owner_event_log` ставит partial по наличию coverage metadata, а native coverage row существует и при `count="0"`.

**Готово, когда:** top-level partial зависит от фактической неполноты, а не наличия metadata container: при `count=0` и отсутствии других причин результат complete; при `count>0` partial. Reason/count сохраняются.

## Required blast-radius self-check

После исправлений проверить same-class consumers вокруг:
- causal task preparation и account/measure/complaint predecessor effects;
- canonical task identity для всех structure name operations;
- protected result revalidation across read/inspection/preparation/status;
- targeted measure/authorization readers и их query bounds;
- все model-facing consumers native History coverage;
- Help attention availability projection и truncation semantics.

Если same-class проверка выявит новый current-task defect, закрыть его в этом же correction cycle до handoff; не передавать по одному.

## Handoff criterion

Передать Мире один stable exact #399 head только после полного author source/blast-radius self-check всего correction diff против этого пакета. В handoff перечислить закрытие R3-01…R3-08 и R3-C01, затронутые файлы/контракты и обнаруженный same-class blast radius.

CI/browser/connected acceptance автор не запускает. Stage 6, external resources, secrets и production activation не трогать.
