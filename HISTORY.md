Этот файл хранит значимые завершённые события задачи.

# История

1. 27.11.2026 — создан draft implementation PR `#399` от актуального `main`; при создании он содержит только пустой setup commit и зарезервирован для будущей реализации.
2. 27.11.2026 — создан служебный PR Миры `#400` с полным обязательным рабочим пространством; он не предназначен для merge в `main`.
3. 27.11.2026 — Мира завершила [scope v1](research/product-scope-v1.md) и его [проверку](research/scope-review.md). Лёва подготовил [полный технический план](PLAN.md) и передал его Мире для выбора режима поставки.
4. 27.11.2026 — Мира установила F-01 в прежнем плане. Владелец утвердил текстовый user journey, включая составные и массовые задачи. [Проверка плана](research/plan-review-mira.md) · [Сверка сценария](research/user-journey-gap-review.md)
5. 28.11.2026 — Лёва заменил технический план по актуальному контракту и передал его на проверку Мире. [PLAN.md](PLAN.md)

6. 28.11.2026 — полный replan Лёвы проверен Мирой: PASS; F-01 закрыт, выбран stacked delivery A → I, `#399` остаётся первой и финально собираемой ступенью. [Проверка](research/plan-review-mira.md)

7. 28.11.2026 — по прямому решению владельца Лена (GPT-6.2) заменяет Лиру как основной implementation-agent; подготовленный Stage A переназначен Лене.


8. 28.11.2026 — владелец назначил #400 общим служебным PR pre-release AI-блока; после ChatGPT-control здесь последовательно будут проработаны два следующих AI-направления: пользовательский AI и AI для администрирования/модерации.


9. 28.11.2026 — после product-scope проработки user-AI и Admin/Moderation-AI создан единый embedded-AI planning scope; Лёва назначен на отдельный technical plan в `stages/embedded-ai/PLAN.md` параллельно текущей реализации ChatGPT-control.


10. 28.11.2026 — Stage A #399 завершён coordinator PASS на exact head `ce85db5f4ae7bc33992174cc6ae69b47da0bf2cd`: correction A-F01–A-F03 подтверждён, основной CI `46148681007` — success, Stage-A-specific OAuth Chromium acceptance `46149123687` — success. Stage B не активирован.


11. 28.11.2026 — после PASS Stage A активирован Stage B. Создан stacked draft implementation PR `#402` от принятого head Stage A; Лена назначена реализатором. Stage C остаётся заблокирован до coordinator PASS Stage B.


12. 28.11.2026 — владелец разделил User AI и Admin/Moderation AI на самостоятельные задачи внутри #400. Business-Мира назначена координатором самостоятельной задачи №2; Лёве передан отдельный technical plan `stages/user-ai/PLAN.md`; Ада назначена будущим реализатором после принятия плана. Прежний общий embedded-AI planning отменён.

13. 28.11.2026 — Лёва завершил отдельный технический план User AI / Vico Consultant для проверки Business-Мирой. [План](stages/user-ai/PLAN.md)

14. 28.11.2026 — полный technical plan User AI Лёвы принят Business-Мирой: PASS; выбран stacked delivery U1 → U6. Создан draft implementation PR `#403` от актуального `main`; Ада назначена на U1, последующие этапы заблокированы до coordinator PASS.

15. 28.11.2026 — Ада завершила реализацию и source-level author self-check самостоятельного User AI U1 в #403, exact head `f17bd79edb3c2b35aee47ac5669513dbd404bfda`; передано Business-Мире на применимые CI/checks и coordinator checkpoint. U1 PASS ещё не присвоен, U2 заблокирован. [Результат](agents/ada.md)


12. 29.11.2026 — Stage B #402 завершён coordinator PASS на exact head `8f60bc580fd6daea0f2c4caee78921385187236c`: B-F01/B-F02 закрыты, CI `46207488040` success, Forum-control OAuth/GitHub Chromium acceptance `46207969717` success. Следующий Stage C зарезервирован за Лёвой, но не активирован этим checkpoint.

16. 29.11.2026 — после coordinator PASS Stage B активирован Stage C ChatGPT-control. Создан stacked draft implementation PR `#405` (`feature/chatgpt-forum-control-stage-c`) поверх `#402`; стартовый commit не меняет implementation diff. По прямому назначению владельца Stage C передан Лёве; Stage D заблокирован до coordinator PASS Stage C.

17. 29.11.2026 — Лёва завершил реализацию и проверку исходников ChatGPT-control Stage C в #405 на `24d1d32cce0771b2fdca379ff4b1619a908bc02c` и передал результат Мире на coordinator checkpoint. [Итог](stages/C/RESULT.md)

18. 02.12.2026 — Business-Лёва реализовал User AI U5 и передал #416 на stable exact head `8867f21b0a310e10143e8a9b6864407031726f86` для независимого coordinator checkpoint. Общий provider admission, mockable Workers AI и grounded current-topic path прошли author self-check; coordinator PASS ещё не присвоен, U6 blocked. [Результат U5](stages/user-ai/U5-RESULT.md).

19. 02.12.2026 — ChatGPT-control Stage I #417 завершён coordinator PASS на exact head `9c7f898b5aaeb8f0b4c881d0357257cc45e689ce`: I-F01…I-F09 закрыты, main CI `46957673938` SUCCESS, все 12 path-applicable sibling acceptance SUCCESS. Forum-control run `46957682207` имел один невоспроизведённый сбой во время local GitHub verification; точечный same-head rerun job `143742974312` SUCCESS и прошёл все Stage-I markers плюс `original-session-termination`. External Stage 6 не активировался. [Проверка](stages/I/REVIEW.md)

20. 02.12.2026 — stacked ChatGPT-control A→I собран в первом implementation PR `#399`: ветка `feature/chatgpt-forum-control` fast-forward с принятого Stage-A head `ce85db5f4ae7bc33992174cc6ae69b47da0bf2cd` на принятый Stage-I exact head `9c7f898b5aaeb8f0b4c881d0357257cc45e689ce`, без нового implementation commit/rebase. GitHub автоматически ретаргетировал и записал `#402/#405/#407/#408/#409/#411/#415/#417` как merged в первую feature-ветку; в `main` они не merge. `#399` остаётся draft до final author self-check → whole-feature review Миры → coordinator checks → независимый whole-feature review.

21. 02.12.2026 — exhaustive final whole-feature source review ChatGPT-control #399 завершён **SOURCE-CLEAN** на exact head `8dc33a0dba0b75d10dc712795b564361149f5ad8`: A–C, D–H и I + cross-stage проверены тремя отдельными проходами, confirmed findings нет. Final head отличается от принятого Stage-I `9c7f898b...` только удалением одного trailing blank line; coordinator CI/acceptance на final head ещё не запускались. Следующий gate — exact-head coordinator checks, затем независимая whole-feature проверка.

22. 02.12.2026 — после SOURCE-CLEAN Мира запустила final-head coordinator checks для #399 (`8dc33a0d...`): CI `46974195241` и 21 applicable acceptance. GitHub создал все 22 target runs, но ни один не стартовал; на момент checkpoint все остаются queued. Публичный GitHub Status сообщает активный Actions/Webhooks incident с задержками/нестартающими workflows. Runtime checkpoint остаётся BLOCKED внешней инфраструктурой; implementation не менялся, rerun/duplicate labels не запускались.

23. 02.12.2026 — final-head coordinator runtime checkpoint ChatGPT-control #399 завершён **PASS** на exact head `8dc33a0dba0b75d10dc712795b564361149f5ad8`: CI `46974195241` SUCCESS, 21/21 applicable acceptance SUCCESS, включая Forum-control `46974200654`. Предыдущий GitHub Actions queue incident разрешился без rerun и без изменения implementation. Следующий gate — независимый whole-feature review того же stable head.

24. Независимая проверка Марка завершена на `8dc33a0dba0b75d10dc712795b564361149f5ad8` со статусом **HOLD**. Мира получила единый пакет M-01–M-07. [Независимая проверка и критерии закрытия](stages/FINAL-INDEPENDENT-REVIEW.md).

24. 03.12.2026 — Мира завершила независимую верификацию final-review findings Марка по #399 (`8dc33a0d...`): M-01–M-07 подтверждены 7/7 как дефекты текущей задачи. M-07 уточнён: 57 read tools, 22 имеют positive connected call, 35 отсутствуют. Final #399 остаётся HOLD до aggregate correction cycle.

25. 03.12.2026 — Business-Лёва завершил техническую эскалацию всего U5 F07–F09 от candidate Ады `38d8765` и передал Business-Мире stable exact #416 `d824b8fa85de9d9eeeb6eb50ab0fe1bc774e8628`. F09 runtime cause установлена локально; полный connected F03 PASS, PG suite 126 files / 2094 tests PASS, остальные проверки и initial failures/reruns зафиксированы в [U5 result](stages/user-ai/U5-RESULT.md#correction-3). Код и подробный service report опубликованы с разрешения владельца. U5 coordinator checkpoint pending; U6 blocked.

25. 03.12.2026 — после полного coordinator source review final correction #399 остался один confirmed current-task defect FC-F01 (>200 attachments делают допустимый post непроходимым через `read_topic`). FC-F01 оформлен отдельным bounded correction package и назначен Лене; CI/acceptance не запускались.

26. 03.12.2026 — FC-F01 исправлен Леной; Мира завершила повторный source review exact #399 `6ad83844780c81d7016752d651c1c7d2a8ecb907`: PASS / SOURCE-CLEAN. M-01–M-07 и FC-F01 source-level закрыты; coordinator runtime checks нового head ещё не запускались.

27. 03.12.2026 — Business-Лёва завершил User AI U6 author package в draft #419 на stable exact `b489686e8103c661e510759e1a452e098959ca80` поверх accepted U5. Shared account translation closure остаётся inactive, добавлены versioned 66-query RU/HE/EN corpus/connected acceptance и Hebrew navigation regression, закрыт блокирующий baseline AUTH-04 JSON-cast defect; проверены U2 native/U4/U5/U6 и whole-feature boundaries. Локальные результаты, initial failures/reruns и внешние непроверенные gates — в [U6 result](stages/user-ai/U6-RESULT.md); подготовлен [operations/disable plan](stages/user-ai/U6-OPERATIONS.md). Следующая — Business-Мира для полного U6 coordinator checkpoint; PASS/merge/production activation автором не заявлены.

28. 03.12.2026 — Business-Лёва завершил aggregate User AI U6-F01/F02 correction в draft #419 на `48b039d640354d3015c3928530d3ec8babae87c5`: unrelated AUTH-04 убрана из bounded diff с сохранением diagnosis; shared translation admission разделяет stable task/exact attempt, требует event lifetime до dispatch и сохраняет charged unknown/owned settlement. Differential retry before FAIL / after PASS, targeted provider/PG и connected matrix проверены; полный current author evidence/limits — в [U6 result](stages/user-ai/U6-RESULT.md). Следующая — Business-Мира для повторного полного coordinator checkpoint; author PASS/production activation не заявлены.

29. 03.12.2026 — Марк завершил независимую проверку всего #399 на `e6b02386a4c6f65e28376cd95919a42e0220e2fd`. **HOLD**, шесть дефектов текущей задачи переданы Мире. [Результаты и проверенный объём](stages/FINAL-INDEPENDENT-REVIEW-2.md).

30. 03.12.2026 — Business-Лёва завершил final assembled User AI author self-check всех U1–U6 в #403, exact `25a16b2d409ace0ccdc93419a62d196a199dc6eb`, current main `cfc47e98d7a3b8e801a2f91fd6d40a7f9db2ec6d`. 131 paths проверен; функциональных findings нет, исправлена только лишняя пустая EOF-строка. Передано Business-Мире на whole-feature source/contract review, затем final coordinator runtime и independent review у неавтора. [Результат/census/evidence/limits](stages/user-ai/FINAL-AUTHOR-RESULT.md). Stage 6 не активирован.

31. 03.12.2026 — Business-Лёва исправил подтверждённый FINAL-F01 и все найденные проявления того же класса (late output DB gates, provider-free catalog, pre-egress source proof) одним commit в #403, exact `0d98e90ca1077063ad72c5168ad3517c6ecaefcc`. Повторён весь cumulative U1–U6 author self-check 133 paths против current main; deterministic PG 77/77 и full unit 3528 PASS. Предыдущая author omission зафиксирована в обоих журналах. Передано Business-Мире на повторный whole-feature source review, затем final coordinator runtime после SOURCE-CLEAN; independent reviewer должен быть неавтором. [Current result/census/evidence/limits](stages/user-ai/FINAL-AUTHOR-RESULT.md). Stage 6 не активирован.

32. 03.12.2026 — Business-Лёва завершил aggregate User AI correction 2 после review-2 HOLD: FINAL-F01-R1 + FINAL-F02–F07 исправлены одним commit в #403 exact `0b14ca93a592d72f1907a61fe38a9c3df44f32bd`. Повторён весь assembled U1–U6 author pass (134 paths); reverse PG baseline и 14 contract before-fail доказаны независимо. Final local unit3550, PG2156, U2/U4/U5/U6, types/lint/schema check/production build PASS. Полный пакет с initial failures, MVCC-point limit и непроверенными внешними gates передан Business-Мире для нового whole-feature source review → SOURCE-CLEAN → coordinator runtime → независимый неавтор. [Current result](stages/user-ai/FINAL-AUTHOR-RESULT.md). Stage 6 не активирован.

33. 03.12.2026 — Business-Лёва завершил aggregate User AI correction 3 в #403 exact `d9c5011dc284d8d1714a2bddc8b1be4cacb9b229` после review-3 residual F02-R1/F07-R1: truthful category browse path и existing public tags before serialization. Один correction commit / 23 paths; repeated assembled author pass 137 paths. Independent before7FAIL, final local unit3577/PG2157/U2 15-of-15/U4/U5/U6/static/build PASS; initial transient failures и внешние limits раскрыты. Передано Business-Мире на новый полный review → SOURCE-CLEAN → coordinator runtime → independent неавтор. [Author package](stages/user-ai/FINAL-AUTHOR-RESULT.md). Stage6 inactive.

34. 04.12.2026 — Business-Лёва после запрошенной владельцем квалификации исправил весь User AI F02-R2 в #403 exact `10de1d9e99b8f42ff7dba08c5cfccee4e4035b6d` одним aggregate commit / 6 paths. Usable placement и final `1→0` проверяются, обычный empty-category browse/`2→1`/denial сохранены. Повторён assembled author pass 137 paths; local unit3611, PG2158, U2/U4/U5/U6/static/build PASS. Передано Business-Мире на полный новый source review → SOURCE-CLEAN → coordinator runtime → independent неавтор. [Current author report](stages/user-ai/FINAL-AUTHOR-RESULT.md). Stage6 inactive.

35. 04.12.2026 — Лена завершила aggregate #399 Final correction 5 (FC5-01/FC5-02) одним commit `1341954ddbdc86672bc4de9388a7b863aaef2080`, один fixture path. Проверены pinned pg callback/Promise paths, error causality, R3-04/R3-05 и same-class blast radius. Передано Мире на новый coordinator source review; runtime unverified, Stage 6 inactive. [Author result](stages/FINAL-CORRECTION-5.md).

- 04.12.2026 — Лена исправила подтверждённое несоответствие local GitHub HTTP/1.0 reply / pinned KJ connection reuse в #399 `50d787685748c40a881979b7ced53b3330f1306e`. Один fixture path (+3/-0), explicit Connection: close, локальный HTTP primitive 10/10. Историческая причинность двух runtime failures и новый full acceptance ещё не подтверждены. Передано Мире на fresh source review и subsequent runtime gate. [Author result](stages/FINAL-CORRECTION-6.md). Stage 6 inactive.

- 04.12.2026 — Business-Лёва завершил FINAL-F02-R3 correction и повторный assembled author self-check. Stable #403 `00029865b1d5039e2fb051ec7c44ea4c6bd0bdcb` (104 commits / 137 paths), один commit / 5 files. Local unit3619 / PG2158 / U2 15-of-15 / U4/U5/U6 / types/lint/schema/build PASS; current placement сохраняется после healthy no-hit late `1→0`, stale category suppressed. Передано Business-Мире на новый whole-feature review; coordinator/independent PASS ещё нет. [Author result](stages/user-ai/FINAL-AUTHOR-RESULT.md).

- 04.12.2026 — Лена завершила #399 FC7-01 fixture correction на `293c6f6075c6db0266fb5e55f6d070b514e532ce`: ordinary page replay stale/projection-changed, actual continuation Hide/ABA strict denied/resource-unavailable + schema. All 12 replay call sites source-checked; production unchanged. Передано Мире; runtime unverified. [Author result](stages/FINAL-CORRECTION-7.md).

- 04.12.2026 — Марк завершил независимую проверку ChatGPT-control A–I на #399 `293c6f6`. Четыре замечания переданы Мире одним пакетом. **Independent HOLD.** [Отчёт](stages/FINAL-INDEPENDENT-REVIEW-4.md).

- 04.12.2026 — Business-Лёва завершил owner-requested retrospective audit User AI findings: 16 families, current A9+B4=13, C1/D1/E1; mandatory subset10 — current7/C1/D1/E1. Два non-current пункта повлекли code-correction (обоснованный scope undo и future bridge hardening), moreHref — только qualification. #403 frozen, independent gate Марка отдельно. [Аудит](stages/user-ai/FINDING-FAMILIES-RETROSPECTIVE-AUDIT.md).

- 04.12.2026 — Марк завершил независимую проверку User AI U1–U6 на #403 `0002986`. **Independent HOLD.** Четыре наблюдения переданы Бизнес-Мире для квалификации. [Отчёт Марка](stages/user-ai/FINAL-INDEPENDENT-REVIEW.md).

- 04.12.2026 — Business-Лёва завершил единый User AI independent correction **FC-I01–I04** в #403 `71880f6bf693e6c99519ad8512e63b79570cf267` (9 files, +337/-16; cumulative 105 commits / 139 paths). Baseline16 unit +4 native-PG FAIL; final local unit3649 / PG2165 / U2 15-of-15 / U4/U5/U6 / types/lint/schema/build PASS. U2 wrapper editing error раскрыт и устранён чистым полным повтором; final source tree неизменно. Передано Business-Мире на fresh complete source review → SOURCE-CLEAN → coordinator runtime → repeat independent Марк. Stage 6 inactive, owner merge blocked. [Author result](stages/user-ai/FINAL-AUTHOR-RESULT.md).

- 04.12.2026 — Business-Лёва по запросу Миры квалифицировал post-CAS midnight seam #403 `71880f6` как **current residual той же FC-I01 family**. Реальный provider + native PG17: 2 counterexamples / 6 controls, physical new-day upper-bound allocations превышают budget при учёте одного call. Grant-time semantics не следует из PLAN; предложен bounded conservative rollover coverage без provider-I/O lock. Code frozen; следующая — Business-Мира для residual package/назначения, SOURCE-CLEAN/runtime пока закрыты. [Qualification](stages/user-ai/FINAL-FCI01-POST-CAS-QUALIFICATION.md).

- 04.12.2026 — Марк завершил пятую независимую проверку ChatGPT-control A–I на #399 `db4abec`. **Independent HOLD.** Четыре замечания с контрольными примерами и критериями закрытия переданы Мире. [Отчёт](stages/FINAL-INDEPENDENT-REVIEW-5.md).

- 04.12.2026 — Business-Лёва завершил и опубликовал весь User AI FC-I01 post-CAS correction в #403 `033d4c8a74a3d651960e64716b5e32f29db282f9`: один commit / 2 files / +267/-17, complete affected author self-check. Baseline17FAIL/10PASS, local unit3649 / PG2185 / focused90 / U5/U6 / static/build PASS. Владелец подтвердил продолжение технической публикации; concurrent Task1 updates сохранены. Передано Business-Мире на fresh complete source review → SOURCE-CLEAN → coordinator runtime → independent Марк. Stage6 inactive. [Author result](stages/user-ai/FINAL-AUTHOR-RESULT.md).

- 04.12.2026 — Марк завершил шестую независимую проверку ChatGPT-control A–I на #399 `84cb8ce`. **HOLD**. Четыре прежних замечания закрыты, шесть текущих переданы Мире. [Отчёт](stages/FINAL-INDEPENDENT-REVIEW-6.md).

- 04.12.2026 — Марк завершил повторную независимую проверку User AI U1–U6 на #403 `033d4c8`. Четыре прежних замечания закрыты, три текущих переданы Бизнес-Мире. Итог **HOLD**. [Отчёт](stages/user-ai/FINAL-INDEPENDENT-REVIEW-2.md).

- 04.12.2026 — Business-Лёва завершил назначенную техническую квалификацию всех R2-01–R2-03 на frozen #403 `033d4c8`: **3 current-v1 defects / 0 non-defects / 0 future-only**. 48 local diagnostic rows подтверждают failure/no-hit, existing Help intent arbitration и 202 client/store state; native PG17, controlled binding, без CI/acceptance. Code unchanged; следующий шаг — отдельный aggregate correction package Business-Миры. [Квалификация](stages/user-ai/FINAL-INDEPENDENT-REVIEW-2-QUALIFICATION.md).
