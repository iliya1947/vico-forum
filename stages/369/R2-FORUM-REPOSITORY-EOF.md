Этот файл хранит свежий смысловой проход всех строк самого длинного изменённого production-файла.

# PATH-243 — db/forum-repository.ts, exact source

Четыре непересекающихся диапазона закрывают все 5443 исходные строки #373 exact `9206ffe586479c1149f4409e4222490507a78136`. Whole-file patch против merge-base воспроизводит exact head; дельта в импорте/re-export семи общих error constructors, совпадает наследование и ссылки legacy consumers. Смысловой проход ниже выполнен заново, не прежним PASS. CI/SQL execution не запускались.

| Диапазон | Владелец | Проверенные правила и material reverse consumers |
|---|---|---|
| L1–1223 | Руна | Typed DTO без приватных полей/hidden tombstones; profile, relevant presence and privacy lock; auth/active+measure gates; creation/reply, Watch mutex, own bookmarks/filters; draft ownership/generation, scoped receipt fingerprint, mentions, selected refs. Production workers/app.ts L139–140 / db/hyperdrive-forum.ts и ForumService; preview использует только shared errors/types и local typed outcomes. |
| L1224–2387 | Вереск | Category/home/current aggregates; Popular/Unanswered/Tags, public search and visibility; own cursor/keyset scopes and monotonic mark-read; private notification visibility/member envelope; topic/post hide/restore/revision-CAS, closure no-op and pin rules. Native routes home/admin/topic/filters/bookmarks/profile/search/notifications, Hyperdrive and scoped fixture ports; unchanged range equals main L1229–2392. |
| L2388–3852 | Такт | Help Similar bounded ranking/visibility; All/Active/Attention/Mine/For-me and filters before limits; duplicate/appeal and by-source history; current category/section/topic subtree with repeatable-read; canonical hidden/deleted projections and refs. Workers/app, Hyperdrive, routes category/section/topic/Attention/admin-topic and shared action ports. Exact byte equivalence with main/base. |
| L3853–5443 | Сито | Help reports, dependency locks/admission/dedup/cooldown and exact decisions; moderation and duplicate/appeal scopes; solve/best rules; source-locale no-op and own edit stale CAS; edit receipts and attachment refs; lexical/ordering/cooldown helpers. ForumService production, preview p2 typed fixture and eligible evidence sources; byte-equal main/base. |

На R2 подтверждена цель нейтрального seam и отсутствие скрытой production delta внутри файла. Runtime SQL/transactions/concurrency и полнота fixture parity не вытекают из этого доказательства; только соответствующие последующие блоки.
