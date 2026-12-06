Этот файл задаёт рабочие контуры текущего R12 и границы доказательств.

## R12 — Admin, authorization, measures, complaints, Attention и Owner

Проверить весь current product surface:
- Admin indexes/details/search/pagination;
- structure/topic/move/close/reopen/visibility/history;
- roles/grants/assignments/overrides;
- Owner-only writes vs authorized read-only;
- measures restrictions/expiry/appeals;
- complaint submission/queue/priority/activity/review/context/evidence/decision/history/result/appeal/notes/settings;
- Attention Signals/Security;
- unified profile protected sections;
- deactivation;
- Super-admin Overview;
- все текущие monitoring areas;
- scoped/global events/history;
- Infrastructure placeholder как placeholder.

Для каждого защищённого surface: guest/user/privileged/Owner/inactive/restricted/denied cases где применимо.

Exact #373 `9206ffe586479c1149f4409e4222490507a78136`; frozen comparison main `a990bff7d1f41933733c8d6cbcee2d66f7286b6d`. Предыдущие PASS в доказательства не входят. Следующий R13 только после полного сведения R12.

| Кто | Независимый исходный контур |
|---|---|
| Руна | Admin forum index/details/search/paging; structure/topic/move/close/reopen/visibility/history |
| Вереск | Roles/grants/assignments/overrides, Owner-only writes vs authorized reads, protected profile |
| Сито | Measures decisions, restrictions, expiry/appeals, profile |
| Север | Complaint submission→review→decision/result/appeal, queue/priority/activity/context/history/notes/settings. Evidence resource lifecycle отдельно R11 |
| Такт | Attention Signals/Security controls, and Owner deactivation |
| Клён | Owner overview/monitoring areas, event/history, Infrastructure placeholder |
| Искра | Свежий полный route/control census, eligibility coordination, single confirmed-findings ledger, corner cases and consistency across source/preview |

В каждом защищённом контуре связать видимый контроль либо прямой HTTP-only route с фактической операцией, authorization и data outcome. Записать guest, user, allowed privileged, denied/restricted/inactive/Owner где осмысленно. Не создавать exploit, payload, repro, не запускать CI/приложение и не править проверяемый код. R12 в работе, не PASS.
