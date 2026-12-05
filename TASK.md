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
4. Stacked U1→U6 собран в draft **#403**. Current frozen exact **`5f4e93397137d3b892f757422d57e3c49a52df59`**, 107 commits / 139 paths. По прямой команде владельца все прежние coordinator/independent review results исключены из доказательной базы и запущена новая строгая полная проверка с нуля: `stages/user-ai/FULL-COMPLETE-REVIEW-PLAN.md`. **Пункты 1–9 завершены полностью**; C1 закрыт 15/15 + 37/37 destinations, C2 закрыт 14/14 state-lifecycle subchecks (`stages/user-ai/FULL-COMPLETE-REVIEW-C1.md`, `stages/user-ai/FULL-COMPLETE-REVIEW-C2.md`). Активен пункт **10 — UI/UX/accessibility**. Матрица требований: `stages/user-ai/FULL-COMPLETE-REVIEW-REQUIREMENTS.md` (158 atomic rows); inventory: `stages/user-ai/FULL-COMPLETE-REVIEW-PATH-INVENTORY.md` (139/139 paths); production read: 55/55; reverse-consumer census: 196 new exports + 27 legacy/integration surfaces + 47 localization keys + 15 CSS classes + 39 schema fields, `UNMAPPED=0`. Переход к следующему пункту разрешён только после 100% закрытия текущего. Independent review, CI/acceptance и merge заблокированы до соответствующих gates новой проверки. Stage 6 inactive.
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

**Следующая — Business-Мира:** весь assembled U1–U6 source/contract/blast-radius review stable #403 **`00029865b1d5039e2fb051ec7c44ea4c6bd0bdcb`** против then-current main. Только SOURCE-CLEAN допускает coordinator runtime; затем independent reviewer-неавтор. [Author result / evidence / census / limits](stages/user-ai/FINAL-AUTHOR-RESULT.md). Stage 6 inactive; permanent docs PR отдельно.
