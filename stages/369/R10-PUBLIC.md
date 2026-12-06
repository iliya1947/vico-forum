Этот файл хранит начальный scope R10: публичный форум, Help, editor, personal и locale.

# R10 — в работе

На exact #373 `9206ffe586479c1149f4409e4222490507a78136` собрать полные текущие route/control chains: home/category/section/topic/profile, filters/discovery/search, Help states, personal edits/Watch/Bookmark/Mute/Block/notification/read state, editor tools and safe attachments display, locales/content translation and real pending/errors/success. Отдельно сверить scope vs product placeholders, actual shipped fault paths and no-data. Не считать предыдущие R stages этой проверкой; no CI/acceptance/fixes.

## Exact source signals and divisions

Matched 35 files with UI/control/fetcher/submit source signals across `app/forum`, `app/localization` and routes. This includes Auth/Admin neighboring modules for cross-check, not sum of unique actual controls. Runa discovers public read surfaces; Veresk personal; Sever Help; Sito publication; Takt editor tools; Klen locale/translation; Iskra qualifies fault paths and integration contradictions. Literal signals were taken from exact Git files, not default-branch code search. No app code executed.

| Exact path | Source lines to cross-check |
|---|---|
| `app/forum/attachment-presentation.tsx` | 48 |
| `app/forum/bookmarks-view.tsx` | 71,81,82,89,95,154,155 |
| `app/forum/content-generation-controls.tsx` | 253,256 |
| `app/forum/editor-attachments.tsx` | 350,353 |
| `app/forum/filters-view.tsx` | 66,78,85,91,136,137,150,151 |
| `app/forum/markdown-editor.tsx` | 347,899,900,901,902,905,906,907,908,909,910,911,912,913,914,919,927,928,929,930,934,935,978,1015,1016,1017,1018,1019,1020,1021,1022,1023,1027,1029,1040,1041,1060,1066,1067,1068,1069,1070,1071,1079,1083,1084,1098,1099,1105,1107,1115,1116,1117,1173,1241,1243 |
| `app/forum/markdown.tsx` | 262,265,273,278 |
| `app/forum/personal-filter-control.tsx` | 60,61,68,79,80 |
| `app/forum/profile-view.tsx` | 67,72,78,79,81,89,98,112 |
| `app/forum/quote-presentation.tsx` | 87,92 |
| `app/forum/resource-download-link.tsx` | 48 |
| `app/forum/topic-bookmark-control.tsx` | 57,58,65,75 |
| `app/forum/topic-move-control.tsx` | 136,138,139,151,155,171,175,181,227,243,244,253 |
| `app/forum/topic-move-direct.tsx` | 26 |
| `app/forum/topic-title-editor.tsx` | 43,47,49,63,69,72 |
| `app/forum/topic-watch-control.tsx` | 60,61,68,78 |
| `app/forum/ui.tsx` | 20,24,76,220,237,255,264,273,283,294,301,309,314,325,351,352,353,354,355,369,373,416 |
| `app/forum/under-development-view.tsx` | 50 |
| `app/forum/views.tsx` | 121,190,244,305,426,429,462,463,494,508,527,590,627,688,709,753,763,892,937,947,954,985,1002,1203,1208,1216,1223,1231,1239,1247,1255,1264,1274,1278,1290,1298,1306,1313,1314,1319,1322,1366,1367,1402,1442,1568,1581,1598,1611,1615,1616,1644,1646,1652,1656,1739,1742,1747,1760,1772,1775,1780,1809,1986,2002,2055,2057,2116,2117,2161,2164,2425,2684,2688,2730,2754,2761,2772,2775,2777,2820,2871,2914,2919,2932,2937,2942,2946,2950,3001,3019,3053,3054,3075,3076,3088,3159,3168,3171,3176,3195,3198,3203,3217,3239,3242,3248,3271,3273,3300,3301 |
| `app/forum/visual-markdown-editor.tsx` | 368,446,453,472,473,490,493,506,549,552,635 |
| `app/routes/admin-forum-content.tsx` | 46,48,54,76,77 |
| `app/routes/admin-history.tsx` | 32,33 |
| `app/routes/complaint-result.tsx` | 44,68,74 |
| `app/routes/forgot-password.tsx` | 38,42,47 |
| `app/routes/resend-verification.tsx` | 43,47,52 |
| `app/routes/reset-password.tsx` | 51,55,61,62 |
| `app/routes/settings-account.tsx` | 200,209,226,230,234,237 |
| `app/routes/settings-administrator.tsx` | 112,118,123,130,136,145,152,159 |
| `app/routes/settings-forum.tsx` | 119,132 |
| `app/routes/settings-privacy.tsx` | 92,103 |
| `app/routes/settings-user.tsx` | 129,133,139,153,167 |
| `app/routes/settings.tsx` | 33,34,36,37,38 |
| `app/routes/super-admin-monitor-history.tsx` | 50 |
| `app/routes/super-admin-system.tsx` | 31 |
| `app/routes/verify-email.tsx` | 76,78,85,86 |

### Early source findings (R10 remains open)

1. **R10-F01: штатный preview не воспроизводит ключевые public storage/authorization failures.** Production `forumReadLoader:5–15` maps exact ForumStorageUnavailable/AuthorizationUnavailable into unauthenticated-safe and typed 503 responses; real Home/locale/topic and private personal reads/write routes distinguish data failure, authorization degradation and genuine empty. In exact `app/ui-preview` production fixture code (excluding tests), no product ForumStorageUnavailableError/AuthorizationUnavailableError injection found, while `p3/scenarios.ts:28–31` provides publication-conflict/reply-notice and specific complaint failures, not these public-domain read/write capabilities. R8 observed method wiring, not this required user-visible negative path. Existing absence of a real DB is intentional; requirement is scoped representative outcomes from actual capabilities to UI, not adding a DB or changing production. Separate guard/actor/cooldown cases in agents' reports, avoid duplicate count.
2. **R10-F02: поздний Clipboard результат может заменить более свежий текст редактора.** Exact shared `markdown-editor.tsx:627–652` awaits clipboard read, only rechecks disabled; initiating closure holds old source/mode and helper state. Primary insertion L518–536 uses source slice from that render, even if selection/current state has since changed while editor stayed enabled. Adjacent tests L2704–2756 explicitly cover disabled success/failure, not a live edit or scope/mode change before completion. Source-only inherited shared UI issue; criterion: version-bound or fresh validated insertion, discard stale result without touching updated text/history, keep positive Paste as code and inline image boundary from R2. No clipboard read/execution performed.
3. **R10-F03: Notifications не показывает результат ошибки своего собственного POST.** Canonical `routes/notifications.tsx:63–105` returns typed mutation results for denied/invalid/unavailable; default screen L108–111 reads only loader, and `forum/views.tsx:384–468` renders real Form but no matching pending status or typed error feedback. This is not false evidence of a duplicate write: receipt timestamp and safe redirects are separate. Criterion: actual form pending/typed error recognized and displayed, existing success redirects/idempotent read not replaced by mock or blanket blocker.
4. **Falsified suspicion, no authority finding:** `actions.server.ts:368–369` executes editorIdentityGuard before markTopicRead L403–409; stale expected actor is checked by shared `mutations.server.ts:110–115`. Keep source/test discussion of revalidation, but don't count an alleged missing server actor guard.

R10 remains open until the six complete matrix reports resolve all required current controls and scopes. R11 not begun. CI, full runtime and fixes not performed.
