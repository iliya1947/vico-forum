Этот файл хранит начало R6 и текущий обязательный объём lifecycle/controller.

# R6 — в работе

Exact #373 `9206ffe586479c1149f4409e4222490507a78136`. R5 завершён со статусом HOLD, без передачи исправлений. Проверить boot/runtime ownership, fixture generation/root request context, reset/actor/scenario changes, stale state, teardown and BFCache, preview-only storage keys, Blob/shared-resource/timer/subscription cleanup и parent/child controller boundaries; сопоставить original PLAN §12 и actual code/test oracle. Перенесённый open source candidate R2/R4: scroll restoration storage key не видно в списке сброса. Проверить всю ветку, не засчитывать прежние verdict. CI/acceptance не запускать.
