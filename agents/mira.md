Этот файл хранит персональную рабочую память Миры по данной задаче.

# Мира

1. Product contract v1 согласован владельцем: `research/product-scope-v1.md`, `research/user-journey-v1.md`, D-01–D-20.
2. Полный technical replan Лёвы принят; F-01 закрыт. Актуальный review — `research/plan-review-mira.md`.
3. Архитектура: один Site-hosted personal plugin с отдельными text MCP tools; каждый tool самостоятельно использует server/private-GitHub transport.
4. Conversational confirmation остаётся Project policy; сервер отдельно обеспечивает exact Owner/session/permissions/resource/AP-10/CAS/replay/History.
5. Delivery mode: stacked A → I. `#399` — первый/финально собираемый PR.
6. Stage A `#399` exact head `ce85db5f4ae7bc33992174cc6ae69b47da0bf2cd`: **PASS**. CI `46148681007`, OAuth Chromium acceptance `46149123687` — success.
7. Stage B `#402` current exact head `9cca32e66474434abb690482598db4cd44bb3b06`: **HOLD**.
8. B-F01 migration-count regression закрыт; полный CI `46175882665` PASS.
9. B-F02 diagnostic head `fef456028d4b01ab68e4a7f920f632d7a29f16a4`, acceptance `46195845942`: request registered, 10 polls remain pending/registered; DB `1/0/0/0/0` for registered/accepted/started/finished/published; no GitHub fixture markers. Failure narrowed to post-registration → pre-local-GitHub-request/webhook-acceptance seam; exact internal cause still open and returned to Lena.
10. B-F02 возвращён Лене. Stage C зарезервирован за Лёвой и не активируется до PASS Stage B.
11. Account-specific Site/OAuth/write-approval behavior остаётся Stage-6 gate; production/external activation не выполнять без отдельного разрешения владельца.
