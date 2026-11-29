# Лена — UI progress preview

- Текущее назначение: **P2-B8c** в Draft #385, parent accepted exact `eb022ab991db7e6bfdc5faf738dc8cfc6931165d`.
- Завершить шесть реально используемых authorization-management writers через существующий canonical `authorization-admin` action: create/rename/delete custom role, replace role grants, assign user role, set user override.
- Сохранить exact-Owner-only write policy, fresh `access.authorization.manage`, same-origin/validation/error semantics, built-in/custom/assigned/elevated ограничения и raw Owner binding.
- Успешные transient mutations должны быть согласованно видимы последующим fresh request/handle в уже реализованных bulk/targeted reads и effective authorization; reset/new preview instance возвращает baseline.
- Проверить настоящий route action для всех шести intents, Owner vs read-only actor, read-after-write и isolation/reset.
- **Не входят:** `listRoles/readRole/listUsers/resolveUser`, Admin History implementation, registration settings, остальные P2 contexts, P3, SQL emulator, production architecture changes.
- Generic success/unknown-method fallback запрещён. Если корректный результат требует изменения PLAN/production contract — STOP и передать Мире.
- Выполнить author self-check; **CI не запускать**. После handoff CI/checkpoint выполняет Мира.
- `WORKFLOW.md` — authoritative scope.
