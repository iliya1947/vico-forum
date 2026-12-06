Этот файл определяет рабочие контуры R11 и границы доказательств по вложениям и native resources.

# R11 — начат

Exact #373 `9206ffe586479c1149f4409e4222490507a78136`. Источник: план #369, [R3 census](R3-ROUTES.md), исходники exact head; заново проверяем поведение и ownership. Ничего не запускаем и не меняем в проверяемом PR.

| Контур | Проверка |
|---|---|
| Upload | Canonical route, validation, draft/published identities, progress/error/cancel/remove, action/reopen/edit and pending outcomes |
| Public reads | Download/inline/text, image/filename/MIME/range behavior; actual dispatch and typed/native response conversion |
| Private reads | Hidden attachments, complaint evidence/reports and protected downloads; check allow/deny boundaries defensively, no exploitation |
| UI ownership | Editor/post/admin consumer mapping; detach/change visibility, edit/hide/remove/failure and preview presentation |
| URL lifetime | Reference kind × mode × consumer count × lifecycle transition. Active consumer stays valid, last consumer removed releases. Include replace/async generation and reset/dispose |
| Completeness | Match every actual native resource in full R3 route census, cross-check production vs Pages, keep existing R4–R6 findings distinct and browser-only gaps explicit |

State: source work started; matrix not yet verified. Browser/test/CI pending, not run.
