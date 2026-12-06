Этот файл хранит начало независимого source-аудита R7, не готовый verdict.

# R7 — в работе

На exact #373 `9206ffe586479c1149f4409e4222490507a78136` проверить весь fixture baseline и все scenarios/overlays: raw domain inventory, stable IDs/references, authoritative fixture identity/Owner and current account/session, reads agree across routes, derived outcomes and fixture/public separation, deterministic clock and reset, denial/unavailable/malformed/empty/conflict states. Сверить PLAN §10 и принятые D-06–D-09; не требовать production persistence, external services or SQL parity. Все предыдущие PASS не засчитываются. CI и исправления не запускать.
