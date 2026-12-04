# Марк — ChatGPT-control #399 independent whole-feature review 4

Прямое назначение владельца: выполнить независимую финальную whole-feature проверку ChatGPT-control #399.

Frozen exact head: **`293c6f6075c6db0266fb5e55f6d070b514e532ce`**.
Current main at handoff: `6804f7c279e54f82b4c310e04e9e7f6ec2883212`.
Полное нейтральное задание: [FINAL-INDEPENDENT-REVIEW-4](../stages/FINAL-INDEPENDENT-REVIEW-4.md).

Важно: прежние findings Марка по старым head — только исторический контекст и не являются готовым выводом для текущего exact head. Нужно заново проверить весь assembled A–I scope, не останавливаться после первого finding, implementation не менять, CI/acceptance не запускать. PASS/HOLD записать в review-файл и коротко передать Мире через #400. Stage 6 inactive.

# Марк — independent User AI whole-feature review

Текущее прямое назначение: независимая финальная проверка задачи №2 **User AI / Vico Consultant**.

Implementation: draft PR #403 `feature/user-ai-u1`.  
Frozen exact head: **`00029865b1d5039e2fb051ec7c44ea4c6bd0bdcb`**.  
Cumulative result: 104 commits / 137 paths.  
Current main at coordinator gate: `6804f7c279e54f82b4c310e04e9e7f6ec2883212`.

Почему назначен Марк:
1. Business-Лёва участвовал в реализации U5/U6 и final corrections, поэтому не может быть independent reviewer.
2. Ада участвовала в реализации U1–U4 и corrections, поэтому тоже не независима.
3. В служебном контексте не найдено участия Марка в реализации User AI/#403; его прежняя проверка относилась к отдельному ChatGPT-control #399.
4. По AGENTS.md Марк используется вместо Лёвы как independent Codex-reviewer, если Лёва участвовал в реализации.

Предшествующий gate:
- Business-Мира final assembled review 6 — SOURCE-CLEAN;
- coordinator runtime на том же exact head — PASS;
- Main CI #10163 / run `47244781965` — SUCCESS (checks + database);
- User AI U2 `47244785465`, U4 `47244785579`, U5 `47244784943`, U6 `47244785622` — SUCCESS;
- полный label-wave census: 27 SUCCESS / 25 expected SKIPPED / 0 FAILURE / 0 active.

Эти результаты — только evidence. Их выводы нельзя принимать вместо собственной проверки.

## Scope независимой проверки

Проверить весь assembled U1–U6 на exact head самостоятельно против:
- `AGENTS.md`, `RULES.md`, `TASK.md`, `WORKFLOW.md`;
- `research/user-ai-product-concept.md`;
- D-25–D-32 в `DECISIONS.md`;
- `stages/user-ai/PLAN.md`;
- текущего source/runtime contract #403 и relevant current main.

Обязательно охватить:
1. authenticated-only Consultant и guest auth-gate; session/account/current disclosure/Owner/AP-10 boundaries;
2. navigation/placement/no-hit/Search/Help/topic/currentness and final-snapshot behavior;
3. public retrieval projection/index lifecycle, visibility/revisions/taxonomy/ranking and derived-data boundaries;
4. Editor integration without raw draft/attachment/private egress;
5. provider/admission/dedupe/unknown settlement/budget/lifetime/zero-paid-fallback;
6. tab-local session-only memory, actor/session change cleanup, localization/RTL/accessibility;
7. schema/migrations/manifest/runtime privileges/Worker composition and exact-head acceptance workflows;
8. all final correction families F01/F02/F03/F04/F05/F06/F07, including late category `1→0` and fallback behavior;
9. task #1/#3 and external Stage-6 non-expansion.

Правила review:
- не менять implementation во время проверки;
- проверять весь заданный scope, не останавливаться после первого finding;
- проверять reverse consumers и существенные косвенные последствия;
- CI/acceptance не подменяют source/contract review;
- если finding есть — собрать полный aggregate package с доказательством нарушения текущего принятого контракта и критериями закрытия;
- если findings нет — зафиксировать independent PASS exact head;
- Stage 6 не активировать.

Результат записать в `stages/user-ai/FINAL-INDEPENDENT-REVIEW.md` и коротко передать через service PR #400.

Следующая после результата Марка — Business-Мира/владелец: при PASS — owner merge gate #403; при HOLD — coordinator routing полного correction package.
