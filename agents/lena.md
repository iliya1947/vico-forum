## CURRENT — #399 Final correction 9

Назначено владельцем/координатором после полного coordinator CI census.

- Failing exact: `f72d072fe65fc5429a0e7c9b2ef9d653b1ee9927`; main: `6804f7c279e54f82b4c310e04e9e7f6ec2883212`; CI: `47299664012` FAILURE; acceptance не запускался.
- Исправить единым пакетом **FC9-01 + FC9-02** из [stages/FINAL-CORRECTION-9.md](../stages/FINAL-CORRECTION-9.md).
- FC9-01: новый R4-04 Stage C regression должен соответствовать точному `OverviewTerminalCoverage` и проходить typecheck без ослабляющих casts.
- FC9-02: привести затронутые direct/manual prepared-manifest fixtures к R4-01 canonical persisted-args invariant; production canonical decoder не ослаблять.
- Перед handoff завершить same-class census по direct artifact builders / typed consumers и исправить только подтверждённые current-task mismatches.
- GitHub coordinator CI/acceptance не запускать и не анализировать.
- Handoff: один stable exact #399 head + aggregate author result.

Stage 6 inactive.

Этот файл хранит только текущий рабочий контекст Лены в задаче #400.

# Лена — Final correction 8 / AUTHOR COMPLETE

R4-01–R4-04 реализованы единым пакетом и прошли aggregate author source/blast-radius self-check. Stable exact #399 head: **`f72d072fe65fc5429a0e7c9b2ef9d653b1ee9927`** (17 paths). [Final author result, evidence and limits](../stages/FINAL-CORRECTION-8.md#final-aggregate-author-result--ready-for-coordinator-source-review).

Следующая — Мира: whole-feature coordinator source/blast-radius review этого exact head, затем applicable CI/acceptance только после SOURCE-CLEAN. Лена CI/acceptance не запускала/не анализировала. Stage 6 inactive. До нового назначения Лена не меняет #399.
