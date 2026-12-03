# HISTORY.md — значимые завершённые события задачи.

- 2026-11-21: разработчик выделил переосмысление UI progress preview в отдельную задачу и поручил создать отдельный служебный PR без назначения исполнителя.
- 2026-11-22: владелец принял концепцию общего UI/routes/application code main с внутренней тестовой инфраструктурой и необязательным сохранением; Лёва подготовил канонический PLAN.md.
- 2026-11-24–2026-11-27: P0 и P1 foundation/runtime stack доведены до coordinator PASS. Принятые головы: P0 #373 `b91adfc256dccc5a0179d173d3221fb7d5961c78`; P1 #375 `2d6224010eed6dd55026ee91c061447245ea4909`.
- 2026-11-27–2026-11-29: P2 построил coherent raw baseline, Auth/session/security, Authorization management и Settings persistence. B9 принят на #385 exact `3ec4586c9c50e079a733a46b82bf4d7fc07c6254`; CI `46266552862` — checks/database SUCCESS, 282/282 test files, 3599/3599 tests.
- 2026-11-29: по решению разработчика прекращена излишняя микронарезка для Лены. Оставшийся P2 заранее разложен по PLAN §10 на крупные B10–B15; текущий main inventory 38 Worker + 2 Auth contexts покрыт картой 40/40 без пропусков/дублей. Активный блок — B10 Forum.
- 2026-11-30: P2 B10 Forum принят exact `103304000196880be6fefb4c73219e171c3fbbba`; B11 Administration/Structure/Measures после локального test-only correction принят exact `cb234c9c16a0df9d27d996329ce643b8bdc73fa0`. Repeat CI `46510432262` — checks/database SUCCESS, 285/285 test files, 3615/3615 tests. Следующий фиксированный блок — B12 Complaints.
- 2026-12-03: финальный whole-feature coordinator cycle #373 exact `e5159bc6a460da04813ba8ed52717d9a05602ca9` завершён PASS. По прямому решению разработчика независимый финальный review переназначен с Ады на Марка до начала проверки.
- 2026-12-03: Марк завершил независимое ревью P0–P5 на `e5159bc6` с HOLD. [Пакет исправлений](stages/INDEPENDENT-REVIEW.md) передан Мире.
- 2026-12-03: после independent HOLD Марка Мира перепроверила пакет: 11 findings классифицированы как current-task defects #369, sequential import — non-blocking performance observation. Единый correction package назначен Лене на final PR #373; Марк остаётся независимым reviewer следующего stable SHA.
