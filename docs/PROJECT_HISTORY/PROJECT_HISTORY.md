# История проекта Vico Forum

## Назначение

Этот каталог хранит значимую историю разработки Vico Forum отдельно от текущего состояния проекта.

История нужна для восстановления причин решений, последовательности implementation/correction циклов, старых ограничений и результатов проверок. Она **не является source of truth для текущего поведения**.

Актуальное состояние проекта находится в [`PROJECT_STATE.md`](../../PROJECT_STATE.md), а постоянные продуктовые и технические контракты — в профильных source-of-truth документах.

Git history и PR остаются первичными историческими источниками. Эти файлы дают компактную навигацию по уже зафиксированной истории без необходимости каждый раз восстанавливать её из Git.

## Навигация

1. [`PROJECT_HISTORY_01.md`](./PROJECT_HISTORY_01.md) — 2026-09-09 — 2026-09-28: Stage 0–6 foundation и corrective ledger H-001–H-013.
2. [`PROJECT_HISTORY_02.md`](./PROJECT_HISTORY_02.md) — 2026-10-01 — 2026-10-10: UI/UX product pass, discovery, Help & solutions, auth presentation, notifications, profiles, registration и Editor tooling.
3. [`PROJECT_HISTORY_03.md`](./PROJECT_HISTORY_03.md) — 2026-10-10 — 2026-10-19: Attention и основной цикл Editor 2.0, его аудиты, corrections, publication/edit lifecycle и завершение реализации.
4. [`PROJECT_HISTORY_04.md`](./PROJECT_HISTORY_04.md) — 2026-10-20 — 2026-10-26: post-Editor решения и correction packages по auth, recovery, database, notifications, Help lifecycle и audit fixes.
5. [`PROJECT_HISTORY_05.md`](./PROJECT_HISTORY_05.md) — 2026-10-27 — 2026-10-28: attachment journal, Markdown/literal-text, Editor и localization corrections.
6. [`PROJECT_HISTORY_06.md`](./PROJECT_HISTORY_06.md) — 2026-10-29 — 2026-10-31: Admin Panel AP-01–05, Complaints Packages 1–3 и поздние Editor/discovery/i18n/a11y corrections.
7. [`PROJECT_HISTORY_07.md`](./PROJECT_HISTORY_07.md) — snapshot 2026-10-31: полный остаточный `PROJECT_STATE.md` перед его нормализацией 2026-11-02.
8. [`PROJECT_HISTORY_08.md`](./PROJECT_HISTORY_08.md) — 2026-11-02: Complaints Package 5 implementation/CI checkpoint; independent review тогда ещё ожидался.
9. [`PROJECT_HISTORY_09.md`](./PROJECT_HISTORY_09.md) — 2026-11-03: Complaints Package 7 integration и локальный Worker HTTP smoke, авторский CI snapshot до независимых review.
10. [`PROJECT_HISTORY_10.md`](./PROJECT_HISTORY_10.md) — 2026-11-04: Admin Panel AP-08 close/reopen, coordinator/technical PASS, CI и merge #283.
11. [`PROJECT_HISTORY_11.md`](./PROJECT_HISTORY_11.md) — 2026-11-05: Admin Panel AP-09 Users, correction cycles, merge #287 и test stabilization #289.
12. [`PROJECT_HISTORY_12.md`](./PROJECT_HISTORY_12.md) — 2026-11-06: Admin Panel AP-10 measures, correction/review cycles, final PASS и merge #290.
13. [`PROJECT_HISTORY_13.md`](./PROJECT_HISTORY_13.md) — 2026-11-07: Admin Panel AP-11 integration closeout, correction/review cycles, final PASS и merge #292.
14. [`PROJECT_HISTORY_14.md`](./PROJECT_HISTORY_14.md) — 2026-11-07: owner/authorization redesign Stage 1, удаление obsolete last-manager invariant при сохранении transaction mutex, final PASS и merge #294.
15. [`PROJECT_HISTORY_15.md`](./PROJECT_HISTORY_15.md) — 2026-11-07: owner/authorization redesign Stage 2, bound Owner all-catalog authority, raw AP-10 hierarchy, immunity/elevated gate, acceptance correction и merge #296.
16. [`PROJECT_HISTORY_16.md`](./PROJECT_HISTORY_16.md) — 2026-11-07: финальное single-Owner/bootstrap решение, отсутствие новой application-реализации и граница Stage 6 для Google/Owner binding acceptance.
17. [`PROJECT_HISTORY_17.md`](./PROJECT_HISTORY_17.md) — 2026-11-07: Settings SET-01, Owner-only authorization writes, independent reviews, exact-head CI/Chromium и merge #299.
18. [`PROJECT_HISTORY_18.md`](./PROJECT_HISTORY_18.md) — 2026-11-08: Settings SET-02, Settings shell и Forum & roles, registration-policy migration 0060, corrective review, CI/Chromium и merge #302.
19. [`PROJECT_HISTORY_19.md`](./PROJECT_HISTORY_19.md) — 2026-11-08: Settings SET-03 User preferences, account-switch correction, coordinator/independent PASS, CI/Chromium и merge #304.
20. [`PROJECT_HISTORY_20.md`](./PROJECT_HISTORY_20.md) — 2026-11-08: Settings SET-04 Administrator preferences, correction cycles SET04-MIRA-01/SET04-LEV-01, final reviews, CI/Chromium и merge #307.
21. [`PROJECT_HISTORY_21.md`](./PROJECT_HISTORY_21.md) — 2026-11-08: Settings SET-05 Account & security, SET05-MIRA-01/02 и SET05-LEV-01 corrections, final coordinator/technical PASS, CI/Chromium и merge #309.
22. [`PROJECT_HISTORY_22.md`](./PROJECT_HISTORY_22.md) — 2026-11-08: Settings SET-06 Privacy, migration 0061, SET06-MIRA-01 correction, final coordinator/independent PASS, CI/Chromium и merge #311.
23. [`PROJECT_HISTORY_23.md`](./PROJECT_HISTORY_23.md) — 2026-11-10: Super-admin SA-01, migration 0062, Owner Monitoring/History/Event log foundation, SA01-MIRA-01/SA01-LEV-01 corrections, final PASS, CI/Chromium и merge #313.
24. [`PROJECT_HISTORY_24.md`](./PROJECT_HISTORY_24.md) — 2026-11-10: Admin/Super-admin outgoing routing foundation, FOUNDATION-LEV-01/02 corrections, final PASS, CI/Chromium и merge #317.
25. [`PROJECT_HISTORY_25.md`](./PROJECT_HISTORY_25.md) — 2026-11-11: Super-admin SA-02 Accounts & Security Monitoring, migration 0063, bounded source-attributed telemetry, correction/review cycle, final PASS и merge #319.
26. [`PROJECT_HISTORY_26.md`](./PROJECT_HISTORY_26.md) — 2026-11-11: Super-admin SA-03 canonical unified user profile, migration 0064, Admin/Owner composition, identity-boundary corrections, final PASS и merge #324.
27. [`PROJECT_HISTORY_27.md`](./PROJECT_HISTORY_27.md) — 2026-11-11 — 2026-11-16: Super-admin SA-04 A–S, AccountState migration 0065, neutral public identity и lifecycle enforcement, corrections/review, final connected acceptance и merge #327–#335 (с пропуском #331 — служебный PR).
28. [`PROJECT_HISTORY_28.md`](./PROJECT_HISTORY_28.md) — 2026-11-16 — 2026-11-17: Super-admin SA-05–SA-08, canonical Owner деактивация, девять дополнительных native/operational Monitoring областей, final 13-area Overview/History, corrections, whole-SA08 reviews, exact-head CI и merge #337–#340.
29. [`PROJECT_HISTORY_29.md`](./PROJECT_HISTORY_29.md) — 2026-11-18: редактирование заголовка своей темы, permission `forum.topic.title.editOwn`, AP-10 `posts.edit`, immutable title revision/CAS, независимые PASS и merge #343.
30. [`PROJECT_HISTORY_30.md`](./PROJECT_HISTORY_30.md) — 2026-11-18: Watch/Unwatch тем, migration `0068`, set-based reply inbox fanout и ordered concurrency, coordinator/technical PASS, CI/connected Chromium и merge #345.
31. [`PROJECT_HISTORY_31.md`](./PROJECT_HISTORY_31.md) — 2026-11-18: личные Bookmarks тем, migration `0069`, приватный keyset-список, real-PG B6 и account-switch B5-R1 corrections, финальные review/CI/Chromium и merge #346.
32. [`PROJECT_HISTORY_32.md`](./PROJECT_HISTORY_32.md) — 2026-11-19: личные Topic Mute и направленный User Block, migration `0070`, suppression receipts, PF-REVIEW-1/2/3, whole-PR PASS Миры/Лёвы, exact-head CI/Chromium, necessity audit и merge #351.

33. [`PROJECT_HISTORY_33.md`](./PROJECT_HISTORY_33.md) — 2026-11-19 — 2026-11-23: moderation visibility тем/сообщений, migration `0071`, stacked B1–B9 и #355, final P2 corrections, CI/PG/Chromium/local-R2, whole-feature PASS и merge.

34. [`PROJECT_HISTORY_34.md`](./PROJECT_HISTORY_34.md) — 2026-11-23 — 2026-11-24: управление структурой форума и Topic Move, migration `0072`, stacked F1–F6, structural Admin/Owner History, final findings closure, CI/Chromium/local-R2 и merge #379.

35. [`PROJECT_HISTORY_35.md`](./PROJECT_HISTORY_35.md) — 2026-11-25 — 2026-11-27: authentication lifecycle AUTH-01–AUTH-07, stacked #388, corrections, final assigned technical review, exact-head CI/PG/Chromium и merge; Stage 6 paused.

36. [`PROJECT_HISTORY_36.md`](./PROJECT_HISTORY_36.md) — 2026-12-07: архив #442, решение об удалении старых автоматизированных проверок в открытом #443 и сохранённые границы проверки/rollout.

## Архивные снимки

Каталог [`doc_old/`](../../doc_old/) сохраняется отдельно как набор старых полных снимков документов. Он не входит в последовательность `PROJECT_HISTORY_##.md` и используется только когда нужен конкретный исторический snapshot.
