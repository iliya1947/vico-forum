Этот файл фиксирует цель, границы и критерий завершения задачи управления Vico Forum из обычного ChatGPT.

# Задача

## Цель

Дать владельцу Vico Forum возможность из обычного ChatGPT читать необходимое состояние форума и выполнять утверждённые административные действия через защищённый канал, не создавая второй административный backend и не обходя существующие серверные полномочия.

## Установленные границы

1. Дополнительные эксплуатационные расходы — $0.
2. Обычная эксплуатация не должна расходовать Work/Codex allowance.
3. Транспорт строится через приватный GitHub; Cloudflare Worker — основной кандидат для коротких команд, GitHub Actions — дополнительный исполнитель/резерв доставки там, где это действительно применимо.
4. Канал обязан переиспользовать существующие canonical domain commands, актуальную identity/authorization и History.
5. Прямой SQL, подставленный actor, отдельная копия RBAC/Owner-логики и второй административный backend запрещены.
6. Actions не считается независимым failover при недоступности общей зависимости Cloudflare/БД/API.
7. Встроенные AI-функции не входят в implementation scope текущего канала управления #399, но входят в общий pre-release AI-блок этого служебного PR как две отдельные последующие подзадачи: пользовательский AI и AI для администрирования/модерации.
8. Реальная внешняя активация, production secrets и deployed acceptance выполняются только в Stage 6 после отдельного разрешения владельца.

## Scope

Полный продуктовый scope v1 определён в `research/product-scope-v1.md`.

Краткая граница:

1. Read scope охватывает Forum/Admin, structure/content moderation, Users/authorization/measures, Complaints, Admin History, все 12 реализованных Super-admin Monitoring areas и Event log, а также административные registration/authorization settings.
2. Write scope использует только уже существующие canonical domain operations.
3. Любой write в обычной эксплуатации проходит разговорный цикл: ChatGPT объясняет конкретную команду и существенные последствия → владелец отдельно подтверждает → только после этого команда отправляется.
4. High-impact operations требуют более подробного объяснения последствий, но отдельный plugin/UI/cryptographic confirmation layer не является продуктовым требованием.
5. Arbitrary SQL/shell/fetch, generic command escape hatch, отсутствующие domain capabilities, production infrastructure control, account reactivation/hard-delete/foreign credentials/sessions и пользовательские AI-функции исключены.
6. Forum/user-generated content считается untrusted data и никогда само по себе не формирует mutation intent.
7. Mutations обязаны иметь replay protection и честно различать committed/denied/conflict/unavailable/outcome-unknown без автоматического повтора stale/unknown операций.

## Критерий завершения

1. Продуктовый scope и критерии готовности зафиксированы в `research/product-scope-v1.md`.
2. Лёва подготовил полный технический план задачи на основе этого scope.
3. Реализация выполнена в назначенном implementation PR `#399` и прошла предусмотренный review cycle.
4. Repository/local-CI acceptance подтверждает authoritative permission/resource/CAS boundaries, закрытый command registry, untrusted-content isolation, replay/duplicate safety и корректную обработку stale/outcome-unknown; conversational explain→confirm policy проверяется на уровне ChatGPT Project/integration acceptance.
5. Постоянная документация и PROJECT_STATE обновлены отдельным docs PR, если фактическое состояние проекта изменилось.
6. Любая реальная внешняя активация выполнена только при отдельном Stage-6 разрешении.


## Отдельные задачи AI-блока

В общем служебном PR `#400` параллельно ведутся три самостоятельные задачи:

1. **ChatGPT-control** — задача №1, реализация `#399/#402`; её ведёт отдельная Мира.
2. **User AI / Vico Consultant** — задача №2 с принятым product contract `research/user-ai-product-concept.md`.
3. **Admin/Moderation AI** — задача №3 с отдельной product-проработкой.

Задачи №2 и №3 не расширяют implementation scope `#399/#402`, не изменяют root `PLAN.md` ChatGPT-control и получают собственные technical plans и implementation PR.

### Задача №2 — User AI / Vico Consultant

1. Координатор — Business-Мира.
2. Полный технический план до начала реализации готовит Лёва в `stages/user-ai/PLAN.md`.
3. После проверки плана Business-Мира определяет delivery mode и bounded-этапы.
4. Stacked U1→U6 принят по этапам и собран в первый implementation PR **#403**, `feature/user-ai-u1`. Business-Мира завершила assembled review 4 exact **`d9c5011dc284d8d1714a2bddc8b1be4cacb9b229`** (102 commits / 137 paths) против source-pass main `a678051c0403d1734a2aab649b3458c987b4cf22`; final re-read current main `999ff99eeaf3bbca320185ded793440b90c471a5` отличается только двумя строками `AGENT_LOGIC_ERRORS.md`, без User AI source changes. Decision: **HOLD** только по **FINAL-F02-R2** — empty category (0 usable child sections) остаётся placement/no-hit dead end и final equality не ловит late 1→0 usability loss. FINAL-F07-R1 и F01-R1/F03–F06 source-closed; coordinator runtime не запускался. #406/#410/#414/#416/#419 superseded/closed. Business-Мира — координатор задачи №2. [Coordinator review](stages/user-ai/FINAL-COORDINATOR-REVIEW-4.md).
5. Действующий product contract — `research/user-ai-product-concept.md`; `research/user-ai-product-scope.md`, `research/embedded-ai-concept-v1.md` и старый общий embedded-AI planning не являются входом.

Общие границы User AI:
- $0 дополнительных эксплуатационных расходов и без платного fallback;
- обязательный перевод имеет приоритет при общей квоте;
- canonical identity, permissions, Forum/Search/Help/Editor и revision boundaries остаются authoritative;
- AI не становится обязательной зависимостью базовой работы форума;
- RU/HE/EN и technical/code content входят в quality acceptance без hard-coded locale ceiling;
- external providers, production bindings/secrets и deployed acceptance остаются Stage 6 и требуют отдельного разрешения владельца.

### U5 correction-3 escalation — completed / U5 PASS

Technical escalation F07–F09 завершена Business-Лёвой, после чего Business-Мира провела полный exact-head source checkpoint и coordinator runtime. **U5 PASS** на `d824b8fa85de9d9eeeb6eb50ab0fe1bc774e8628`; F01–F09 CLOSED. Main CI #10130, database and dedicated U5 connected #4 PASS; все 22 фактически исполнявшиеся acceptance workflows SUCCESS. #416 принят как stage checkpoint, затем закрыт/superseded при сборке #403; отдельного merge нет.

**Отдельный запрос владельца — квалификация до исправления:** Лёва подтвердил обе части F02-R2 как дефект действующего placement/no-hit scope; implementation head не менялся. [Квалификация FINAL-F02-R2](stages/user-ai/FINAL-F02-R2-QUALIFICATION.md).

**Следующий — Business-Лёва:** исправить единый residual `FINAL-F02-R2` на #403, сохранив F01-R1/F03–F07; empty category не должна завершать no-hit/contextual placement, а final evidence должна ловить late `1 usable section → 0` при неизменных category ID/name. После same-class scan и полного assembled author self-check передать Business-Мире один stable exact #403 head. Только новый полный SOURCE-CLEAN review Business-Миры допускает final coordinator runtime. После coordinator PASS — independent whole-feature reviewer, не участвовавший в реализации. [Correction contract](stages/user-ai/FINAL-COORDINATOR-REVIEW-4.md). External Stage 6 не активирован; product/runtime docs — отдельный final docs PR.
