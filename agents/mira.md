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
11. Stage D `#407` принят coordinator **PASS** на exact head `28aba9411c47839258048fad5cec0ec25027ceed`. D-F01/D-F02 закрыты. CI `46230049747` SUCCESS; Forum-control acceptance `46230052257` SUCCESS с pre-delivery recovery и ACK-loss markers; все остальные реально запущенные applicable acceptance — SUCCESS.
12. Stage E `#408` принят coordinator **PASS** на exact head `fe951abdf97ac5b55fee0f9c0acc8ecf8037219f`. CI `46269416297` SUCCESS; Forum-control acceptance `46269420498` SUCCESS с Stage-E compound/bulk/rebind markers; все остальные реально запущенные applicable acceptance — SUCCESS.
13. Stage F `#409` принят coordinator **PASS** на exact head `e0a022f7acd07aeefc3d632a135e530fa32b4b11`. F-F01–F-F05 закрыты. Main CI `46534556190` SUCCESS; Forum-control acceptance `46534562595` SUCCESS со всеми Stage D/E/F markers; все 20 фактически запущенных non-skipped exact-head workflow runs SUCCESS, failures/active отсутствуют.
14. Stage G активирован в draft #411: branch `feature/chatgpt-forum-control-stage-g`, base accepted F exact `e0a022f7...`, setup head `adcb94ac63a9554425822c4e10bda9fb6e6f01a7`; по прямой команде владельца implementer — Лёва. Той же командой Лёва назначен исполнителем Stage H и I после соответствующих PASS. Scope этапов не изменён.
15. Account-specific Site/OAuth/write-approval behavior остаётся Stage-6 gate; production/external activation не выполнять без отдельного разрешения владельца.

16. Следствие назначения: Лёва как автор G/H/I не может быть независимым whole-feature reviewer A–I. Перед final review Мира должна отдельно назначить независимого reviewer; технический PLAN и его stage scope не меняются.


17. Stage G #411 coordinator checkpoint на exact head `85981e283e268b3ac3622a259ea28136e7fc540a` — **HOLD**. Main CI `46547476611` полностью SUCCESS; generic/regression acceptance SUCCESS. G-F01: role-level authorization→measure causal relation отсутствует в task dependency graph, хотя measure facts зависят от global authorization History и reducer умеет этот переход. G-F02: targeted Forum-control `46547480542` + diagnostic rerun FAIL в разных фазах из-за one-shot receipt-publication status observation; production/domain defect не подтверждён. G-F03: новый consolidated account-preparation path превращает уже занятый custom-role slug из принятого `conflict("role-slug-in-use")` в generic `stale/account-command-baseline-changed`; это current Stage-G preflight/web-parity regression. По новой прямой команде владельца correction owner G-F01/G-F02/G-F03 — Лена; Лёва correction #411 не выполняет. Stage H blocked.

18. Correction Stage G head `c17adb3594856bdba4450120cf007ab9db8f2b04`: coordinator **HOLD**. G-F01/G-F02/G-F03 CLOSED по fresh source review + CI/runtime evidence. Main CI `46555381548` SUCCESS; 11 applicable regression acceptance SUCCESS. Targeted Forum-control `46555386013` дважды FAIL уже после всех Stage B–F markers. G-F04 подтверждён: `tests/browser/forum-control/worker-entry.ts` возвращает 405 для ordinary non-GET routes, поэтому Stage-G `POST /en/admin/authorization` и последующие web-parity POSTs не могут достигнуть canonical app routes. Это local acceptance fixture defect, production writer defect не подтверждён. G-F04 возвращён Лене; Stage H blocked.

19. Stage G G-F04 correction head `4873f2cbb940940ce27bf2594a70d2ac8fc2e29b`: coordinator **HOLD**. G-F04 CLOSED: targeted runtime реально проходит authorization/settings/measures web-parity markers. Main CI `46558067941` SUCCESS; все 11 applicable regression acceptance SUCCESS. Targeted Forum-control `46558071665` attempt 1 + diagnostic attempt 2 детерминированно FAIL после `stage-g-native-measure-appeal-outcomes-replay`. Обе попытки имеют 4 request/receipt pairs и одинаковые DB counters `357/330/330/330/330, read_ok=230, denied=6`. Source/counter tracing доказывает, что четвёртый request — успешный `read_owner_user_private_profile`; failure возникает после private read, до public-profile request, внутри lifecycle parity assertions. Exact failed assertion скрыт sanitizer; production/domain defect не доказан. G-F05 возвращён Лене одним diagnostic+correction cycle. Stage H blocked.
