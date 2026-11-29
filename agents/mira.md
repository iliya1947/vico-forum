Этот файл хранит персональную рабочую память Миры по данной задаче.

# Мира

1. Product contract v1 согласован владельцем: `research/product-scope-v1.md`, `research/user-journey-v1.md`, D-01–D-20.
2. Полный technical replan Лёвы принят; F-01 закрыт. Актуальный review — `research/plan-review-mira.md`.
3. Архитектура: один Site-hosted personal plugin с отдельными text MCP tools; каждый tool самостоятельно использует server/private-GitHub transport.
4. Conversational confirmation остаётся Project policy; сервер отдельно обеспечивает exact Owner/session/permissions/resource/AP-10/CAS/replay/History.
5. Delivery mode: stacked A → I. `#399` — первый/финально собираемый PR.
6. Stage A `#399` exact head `ce85db5f4ae7bc33992174cc6ae69b47da0bf2cd`: **PASS**. CI `46148681007`, OAuth Chromium acceptance `46149123687` — success.
7. Stage B `#402` exact head `8f60bc580fd6daea0f2c4caee78921385187236c`: **PASS**.
8. B-F01 migration-count regression закрыт.
9. B-F02 закрыт: Workers/workerd не принимал `redirect:"error"`; correction на `manual` сохраняет fail-closed 3xx rejection и regression coverage.
10. Stage C `#405` принят: coordinator **PASS** на exact head `ee33b0bb7e736ad129f64afe27f10d1fb93091ea`. C-F01/C-F02 закрыты. CI `46214719105` SUCCESS; Forum-control OAuth/GitHub acceptance `46214721508` SUCCESS; AP-10 `46214721409`, SA08 `46214721391` и остальные реально запущенные applicable connected acceptance — SUCCESS.
11. Stage D активирован в stacked draft `#407` (`feature/chatgpt-forum-control-stage-d`) поверх #405; initial setup head `afc4a4d43034d2badea44c532e771e1f946f3345`. Исполнитель — Лена. Scope: первый canonical Pin/Unpin write + receipt/replay/stale/outcome-unknown boundary; Stage E+ запрещён до coordinator PASS.
12. Account-specific Site/OAuth/write-approval behavior остаётся Stage-6 gate; production/external activation не выполнять без отдельного разрешения владельца.
