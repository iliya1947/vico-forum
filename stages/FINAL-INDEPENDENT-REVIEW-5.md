# Final independent whole-feature review 5 — Марк

Назначение файла — нейтральная независимая финальная проверка собранного ChatGPT-control #399 на текущем stable exact head.

Implementation PR: #399 `feature/chatgpt-forum-control`.
Frozen exact head: **`db4abecdb5a3bf0fe111a040219bea859ae10982`**.
Current main at handoff: **`973f808146b25559d1f1f04fb8b51bf538dbebe8`**.
Independent reviewer: **Марк**.
Stage 6 inactive.

## Задача

Самостоятельно проверить **весь собранный ChatGPT-control A–I** на указанном exact head против действующей задачи, технического плана, текущего проекта и source-of-truth. Не использовать прежние findings, исправления или coordinator verdict как готовые выводы; при необходимости исторические материалы можно читать только как контекст, а каждое существенное утверждение нужно устанавливать заново по текущему коду и контрактам.

## Обязательный вход

Прочитать и применять:
1. актуальный `main:AGENTS.md`;
2. `RULES.md`, `TASK.md`, `WORKFLOW.md`, свой `agents/mark.md`;
3. `PLAN.md`;
4. `research/product-scope-v1.md`, `research/user-journey-v1.md`, применимые решения `DECISIONS.md`;
5. относящиеся к проверяемым областям current source-of-truth и текущую реализацию #399;
6. current main только там, где он нужен для определения действующих общепроектных контрактов и baseline.

## Scope review

Проверить весь cumulative A–I, включая как минимум:

1. закрытый MCP tool registry, input/output schemas и отсутствие generic executor/SQL/shell/fetch escape hatch;
2. exact Owner/session/grant/resource/scope admission, revoke/rebind/current-permission и active-account boundaries;
3. private GitHub transport, request/receipt correlation, replay/idempotency, UUID/digest conflict, recovery и честные terminal/unknown states;
4. canonical reads, privacy/projection boundaries, cursor/pagination/retention/revalidation и protected data;
5. immutable inspect → prepare → confirm → execute chain, canonical arguments, duplicate identity, causal ordering, fixed target set и task progress;
6. все write families Forum/Help/structure/Move, authorization/settings/account/measures, Complaints — native command parity, CAS, History/notifications и no-op/failure semantics;
7. compound/bulk partial-result semantics, dependent-step blocking и independent-target continuation;
8. request/subrequest/query/time/storage limits, $0 repository/local acceptance boundaries и отсутствие скрытого unbounded work;
9. local MCP/OAuth/GitHub fixture behavior, loss/recovery/deadline paths и exact correlation;
10. migrations/schema/manifest/runtime privileges/Worker composition и отсутствие production/Stage-6 activation;
11. untrusted forum/GitHub content isolation от mutation intent;
12. reverse consumers и blast radius существенных invariants, особенно там, где persisted artifact/schema/type/transport semantics используются несколькими слоями.

## Правила проверки

- Implementation во время review не менять.
- CI/acceptance не запускать и не использовать как замену source/contract review.
- Первый finding не завершает review.
- Завершить весь доступный scope и same-class census до verdict/handoff.
- Каждый возможный finding квалифицировать: текущий defect #399, посторонний defect текущего Stage либо future/Stage-6 groundwork.
- Future groundwork сам по себе не является основанием для HOLD текущей реализации.
- Если finding подтверждён, дать воспроизводимое основание, нарушенный current contract и критерий закрытия; весь пакет передать одним aggregate verdict.
- Если часть проверки фактически недоступна, явно назвать её и причину.
- При отсутствии подтверждённых current-task blockers зафиксировать **Independent PASS** exact head.
- При наличии хотя бы одного подтверждённого current-task blocker после полного review — **Independent HOLD** с одним aggregate package.
- Stage 6 не активировать.

## Выход

Записать полный результат в этот файл и коротко передать через service PR #400:
- exact head;
- **Independent PASS** либо **Independent HOLD**;
- при HOLD — полный aggregate список подтверждённых current-task findings после завершения всего review;
- отдельно перечислить непроверенные области, если они остались.

После результата Марка:
- PASS → Мира проверяет точность handoff/verdict и переводит #399 к owner merge gate;
- HOLD → Мира независимо квалифицирует весь aggregate package до любого correction handoff.
