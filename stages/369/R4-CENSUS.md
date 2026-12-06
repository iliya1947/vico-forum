Этот файл хранит новый exact-tree ценз адресных потребителей и их классификацию; проверка браузера не запускалась.

# R4 — corpus check и покрытие классов

Read-only exact Git tree `9206ffe586479c1149f4409e4222490507a78136`; 1414 tracked paths во всём tree, 704 в app, 696 script/TS extensions в app, 424 после исключения test/spec. Это не экстраполяция main-index результатов: весь exact source проверен локальным `git grep`, без checkout выполнения, тестов, build/CI или обращений к приложению. Дополнительно просмотрены условные producers/consumers, exact diff, current PLAN §§9/12/14 и актуальные тестовые оракулы. Текстовый census — средство раскрыть поверхность, не самостоятельное semantic proof; содержательная классификация ниже и в отчёте.

- В точном source 245 строк с Router Link/NavLink/navigate/createHref сигналами (48 файлов); 59 строк Form/fetcher/requestSubmit (32 файла); 34 redirect-сигнала (16 файлов); 31 BrowserAddress/history/pagehide/POP (15 фильтруемых файлов по рабочей категории). 30 основных native/reloadDocument/clipboard/DOM anchor строк прочитаны отдельно, включая многострочные anchors. Пул объединённых сигналов — 93 путей; строки ниже являются адресами чтения, не счётчиками покрытых пользовательских тестов. Никакого дублирования суммы.
- Native edges: один observed reloadDocument Admin Overview retry использует реальный Router Link; Admin topic public permalinks проходят BrowserAddress, #post/#create-topic/skip-link остаются same-document hashes; Markdown authored uses shared linkHref (исключение wildcard см. F04), profile website raw same-origin defect F06, GitHub и genuine external links остаются native. Attachment inline/text/download и Complaint evidence идут типизированным resource port или Blob, не codec. Controller share/browser download остаются их реальными адресами. Остальные clipboard случаи копируют код, не ссылка. Нативная отправка auth email templates является production provider boundary; локальный preview inbox хранит synthetic purposes и не выдаёт URLs родителю.
- **Public/Editor/Personal:** shared ForumShell locale navigation сохраняет разрешённый path/query/hash; Home/Discover/search/tag/topic/profile/Help/user filters/bookmarks/notifications идут Link/GET/POST/fetcher, оригинальные child refs и direct reply anchors сохраняются; Copy link uses shared href; editor requestSubmit сохраняет настоящий submitter. Native gates, target blank, относительный Link, share, exact project prefix и wildcard проверены по code paths.
- **Admin/Owner/Attention/Complaints/Measures:** canonical outgoing builders, separate native same-origin defaults, Router forms/relative query/pagination, protected admin-user/post-edit-style document aliases, actual Admin Move/fetchers, Case/Appeal protected evidence and byte handling, Owner raw deactivation submit intercepted to exact HTTP endpoint, measure transitions/History anchors and existing redirect shapes. All redirect producers scanned exact: normal navigation retains locale/query/hash where target explicitly carries them, typed HTTP follows dedicated resource rules R5; audience/hierarchy runtime R12.
- **Auth/Settings:** safe locale-local returns; auth navigation uses ordinary shared routes/Links/virtual return or actual local provider container, five accepted mail purposes match their exact original pages; query/fragment proof scrub shared; private auth/session handling and controller labels isolated. Different-tab clean URL starts new fixture state; not a proof transport. Historical browser/SSR referrer guarantees not claimed for static artifact.
- **Codec/controller/history:** inspect strict parsing of outer singleton fields, known actor/scenario, syntactic old key, current hashed bundle key, arbitrary subpath, valid native real hash round-trip, refreshed bootstrap and exact state separation. Online lifecycle: persisted BFCache retains runtime, nonpersisted/synthetic pagehide tears it down, controller Go navigates without submitting, POP sends no form body/method. Source defects F02, F03, F05 distinguish decoded address authority, equal-path distinct history keys and mixed interrupted POP/ordinary navigation. Fixtures/browser source read including rapid POP/POP and BFCache, no actual browser execution and no proof rollback of a previously started write.
- **Diagnostics:** root and independent reviewer traced source-to-artifact including console/URL/error/network/DOM/failure, protected controller channel separately. Source defect F01, locally synthetic only. No raw values or executable inputs collected.

| Exact source | Matched lines |
|---|---|
| `app/admin/forum.tsx` | 27,37,38,45,77,105,111,123,127,148,149,165,171,187 |
| `app/admin/history.tsx` | 14,140 |
| `app/admin/message-quick-actions.tsx` | 89 |
| `app/admin/overview.tsx` | 19,33 |
| `app/admin/quick-actions.tsx` | 131 |
| `app/admin/shell.tsx` | 52,57 |
| `app/admin/structure-forms.tsx` | 131 |
| `app/admin/topic.tsx` | 60,61,62,74,98,105,118,127,159 |
| `app/admin/users.tsx` | 32,43,48,50,56,57 |
| `app/admin/visibility-hide-form.tsx` | 63 |
| `app/admin/visibility-inspector.tsx` | 51,71,94,96 |
| `app/admin/visibility-restore-form.tsx` | 63 |
| `app/auth/account-security-view.tsx` | 28 |
| `app/auth/auth-controls.tsx` | 110,116,122,132,138 |
| `app/auth/auth-mail-templates.server.ts` | 38 |
| `app/auth/credential-creation-view.tsx` | 31 |
| `app/auth/credential-recovery-client.ts` | 26 |
| `app/auth/credential-view.tsx` | 20,84,85,126,130,131 |
| `app/authorization/admin-view.tsx` | 82,120,131,164 |
| `app/authorization/user-controls.tsx` | 36,53 |
| `app/browser-address.ts` | 16,26 |
| `app/complaints/appeal-review-view.tsx` | 23,24,52,91,96 |
| `app/complaints/history-view.tsx` | 18,19,23,24,62,66,69,71 |
| `app/complaints/priority-settings-view.tsx` | 13,16,30 |
| `app/complaints/queue-view.tsx` | 20,33,44,45,46,79,81,84 |
| `app/complaints/review-view.tsx` | 26,27,80,82,84,120,132 |
| `app/complaints/submission-form.tsx` | 24 |
| `app/forum/actions.server.ts` | 131,189,380,391,734,752 |
| `app/forum/attachment-presentation.tsx` | 36,42,43,51 |
| `app/forum/bookmarks-view.tsx` | 71,81,111,154,155 |
| `app/forum/content-generation-controls.tsx` | 253 |
| `app/forum/filters-view.tsx` | 66,78,106,136,137,150,151 |
| `app/forum/markdown-editor.tsx` | 347,978 |
| `app/forum/markdown.tsx` | 48,247,327 |
| `app/forum/personal-filter-control.tsx` | 60 |
| `app/forum/profile-view.tsx` | 67,72,78,79,81,89,98,100,112 |
| `app/forum/resource-download-link.tsx` | 18 |
| `app/forum/topic-bookmark-control.tsx` | 57 |
| `app/forum/topic-move-control.tsx` | 136,138 |
| `app/forum/topic-move-direct.tsx` | 26 |
| `app/forum/topic-title-editor.tsx` | 47 |
| `app/forum/topic-watch-control.tsx` | 60 |
| `app/forum/ui.tsx` | 49,216,220,237,255,264,273,283,294,301,309,314,325,351,352,353,354,355,369,373,416 |
| `app/forum/under-development-view.tsx` | 50 |
| `app/forum/views.tsx` | 121,190,244,305,426,462,463,494,527,590,627,688,709,892,937,985,1002,1216,1223,1231,1239,1247,1255,1264,1274,1314,1319,1402,1568,1581,1598,1611,1615,1616,1644,1646,1652,1656,1739,1742,1747,1760,1772,1809,1986,2002,2055,2328,2425,2569,2570,2684,2730,2754,2772,2777,2805,2820,2829,2834,2871,2895,2906,3001,3008,3053,3117,3124,3136,3195,3203,3242 |
| `app/measures/views.tsx` | 205,297,302,328,339,344,353,379,426,433,446 |
| `app/profile/owner-view.tsx` | 86,100 |
| `app/routes/admin-forum-content.tsx` | 46,48,54,76,77 |
| `app/routes/admin-history.tsx` | 32,33 |
| `app/routes/admin-measures.tsx` | 62 |
| `app/routes/admin-user.tsx` | 21 |
| `app/routes/attention.tsx` | 85,250,271 |
| `app/routes/category.tsx` | 69 |
| `app/routes/complaint-result.tsx` | 68 |
| `app/routes/credential-sign-in.tsx` | 14 |
| `app/routes/credential-sign-up.tsx` | 15 |
| `app/routes/forgot-password.tsx` | 47 |
| `app/routes/locale-boundary.tsx` | 52,58 |
| `app/routes/locale-negotiation.ts` | 14 |
| `app/routes/notifications.tsx` | 101 |
| `app/routes/post-edit.ts` | 32 |
| `app/routes/profile.tsx` | 116,138 |
| `app/routes/resend-verification.tsx` | 52 |
| `app/routes/reset-password.tsx` | 28,61,62 |
| `app/routes/settings-account.tsx` | 200,226,234 |
| `app/routes/settings-administrator.tsx` | 123,152 |
| `app/routes/settings-forum.tsx` | 119 |
| `app/routes/settings-privacy.tsx` | 92 |
| `app/routes/settings-user.tsx` | 85,129 |
| `app/routes/settings.tsx` | 33,34,36,37,38 |
| `app/routes/super-admin-monitor-history.tsx` | 50 |
| `app/routes/super-admin-system.tsx` | 31 |
| `app/routes/under-development.tsx` | 12,17,18 |
| `app/routes/verify-email.tsx` | 36,85,86 |
| `app/settings/shell.tsx` | 34,37,41,44,47 |
| `app/super-admin/current-route.tsx` | 110,112,146,149,152 |
| `app/super-admin/data-current.tsx` | 41,42 |
| `app/super-admin/file-current.tsx` | 24,25,26,35 |
| `app/super-admin/history-filters.tsx` | 13,35 |
| `app/super-admin/integration-current.tsx` | 44,56,63,66,71,72 |
| `app/super-admin/localization-current.tsx` | 35,36,37 |
| `app/super-admin/native-current.tsx` | 24,43,44,45 |
| `app/super-admin/overview.tsx` | 34,44,45,48,67,73,74,78 |
| `app/super-admin/task-current.tsx` | 29,30,31,32 |
| `app/super-admin/view.tsx` | 46,86,88,108,109,119,120,121,122,123,124,125,126,127 |
| `app/ui-preview/controller.tsx` | 36,78,80,107 |
| `app/ui-preview/main.tsx` | 39,42,46 |
| `app/ui-preview/p0/pages-location.ts` | 65,104,125,130,135,137,148,160,170,180 |
| `app/ui-preview/p0/resource-transport.ts` | 83 |
| `app/ui-preview/p0/screen-server.ts` | 29 |
| `app/ui-preview/p1/main.ts` | 85,90,303 |
| `app/ui-preview/p2/google-auth.ts` | 32,120,129,133,151,161,172,180,264 |
| `app/ui-preview/p3/runtime.ts` | 55,80,83,91,143,164 |
