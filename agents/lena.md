Этот файл хранит только текущий рабочий контекст Лены в задаче #400.

# Лена — Final correction 6 / active assignment

Implementation #399 correction base exact `1341954ddbdc86672bc4de9388a7b863aaef2080`.

Final correction 5 source fixes сами по себе runtime-closed: Main CI полностью SUCCESS, lint/typecheck PASS, Forum-control фактически проходит `r3-native-revalidation-outage-and-recovery`. Но обязательный Forum-control whole-feature acceptance дважды failed в одном классе local private-GitHub lifecycle: durable request остаётся `registered`, но не достигает `accepted/started/finished`; initial attempt и один isolated same-head rerun падают в разных поздних точках.

Твоя задача — **FC6-01 целиком**, не один симптом. Полный package и evidence: [FINAL-CORRECTION-6](../stages/FINAL-CORRECTION-6.md).

Важно:
- точная нижележащая причина loopback transport stall пока не установлена;
- production/domain defect не доказан;
- не ослаблять timeout/tests и не обходить настоящий local GitHub/webhook route;
- проверить весь same-class lifecycle и закрыть найденные current-task defects одним correction cycle;
- CI/browser/connected acceptance не запускать.

Handoff Мире: один stable exact #399 head после полного source/blast-radius + same-class self-check. Если потребуется пересмотр технического плана — эскалировать, а не строить workaround. Stage 6 inactive.
