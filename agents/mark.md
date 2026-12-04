# Марк — ChatGPT-control #399 independent whole-feature review 6 / ASSIGNED

Текущее назначение в ChatGPT-control: независимая whole-feature проверка frozen #399 **`84cb8ced7ee243cbb102b7bbe64c06ed18329985`** после coordinator PASS. Нейтральный scope и формат результата: [Final independent review 6](../stages/FINAL-INDEPENDENT-REVIEW-6.md).

Implementation/CI/acceptance не менять. Результат — один aggregate PASS/HOLD в assignment file и короткий сигнал через #400.

# Марк — repeat independent User AI whole-feature review

Текущее прямое назначение: **повторная независимая финальная проверка User AI / Vico Consultant** после correction independent findings.

Frozen implementation: draft PR #403 `feature/user-ai-u1`.  
Exact head: **`033d4c8a74a3d651960e64716b5e32f29db282f9`**.  
Cumulative result: 106 commits / 139 paths.  
Current main at coordinator gate: **`973f808146b25559d1f1f04fb8b51bf538dbebe8`**.

Предшествующий gate:
- Business-Мира final coordinator review 8 — SOURCE-CLEAN;
- Main CI #10175 / `47360831091` — SUCCESS (`checks` + `database`);
- U2 `47360838649`, U4 `47360838626`, U5 `47360838799`, U6 `47360838511` — SUCCESS;
- полный census: 27 SUCCESS / 25 expected SKIPPED / 0 FAILURE / 0 active.

Эти результаты — evidence, а не готовый вывод для independent review.

## Обязательный scope

Проверить **весь assembled U1–U6 с нуля на текущем exact head**, а не только последний residual и не только прежние четыре finding.

Минимум:
1. все accepted D-25–D-32 / PLAN / product boundaries;
2. authenticated-only/session/account/current authority/AP-10;
3. navigation/placement/no-hit/Search/Help/currentness/final snapshot;
4. retrieval/index/ranking/visibility/revisions/taxonomy;
5. topic summary evidence/currentness/citations;
6. Editor privacy/selected public tags/no raw draft egress;
7. provider admission/dedupe/unknown settlement/budget/translation reserve/lifetime;
8. tab-local session-only context, including unique-result `Open it`;
9. explicit response-language override vs UI/citation locale;
10. exact-head workflows/schema/migrations/runtime privileges/Worker composition;
11. all prior FINAL-F01–F07 families;
12. four prior independent findings:
   - midnight budget rollover, включая **post-CAS physical-start seam**;
   - ordinary visible reply summary;
   - unique-result `Open it`;
   - explicit response language;
13. same-class effects and reverse consumers; не останавливаться после первого finding.

Правила:
- implementation не менять;
- CI/acceptance не подменяют source/contract review;
- прежние verdicts Марка/Миры/Лёвы не считать доказанным итогом;
- при finding завершить весь review и выдать один aggregate package;
- новый потенциальный finding не считать автоматически подтверждённым product defect только из-за старой family;
- при отсутствии findings зафиксировать **independent PASS exact head**;
- Stage 6 не активировать.

Результат записать в `stages/user-ai/FINAL-INDEPENDENT-REVIEW-2.md` и коротко передать через service PR #400.

Следующая после результата Марка — Business-Мира/владелец: PASS → owner merge gate #403; HOLD → qualification/routing полного aggregate package.

# Марк — ChatGPT-control #399 independent whole-feature review 5

Проверка A–I завершена на `db4abecdb5a3bf0fe111a040219bea859ae10982`. **Independent HOLD.** Четыре замечания R5-01–R5-04 переданы Мире для независимой квалификации. [Отчёт и критерии закрытия](../stages/FINAL-INDEPENDENT-REVIEW-5.md).

# Марк — ChatGPT-control #399 independent whole-feature review 4

Проверка собранной функции A–I завершена на `293c6f6075c6db0266fb5e55f6d070b514e532ce`. **Independent HOLD.** Мира получает четыре замечания и критерии закрытия. [Отчёт Марка](../stages/FINAL-INDEPENDENT-REVIEW-4.md).

# Марк — независимая проверка User AI / Vico Consultant

Проверка собранного U1–U6 завершена на #403 `00029865b1d5039e2fb051ec7c44ea4c6bd0bdcb`. **Independent HOLD.** Четыре наблюдения, локальные контрольные примеры и критерии закрытия переданы Бизнес-Мире для квалификации с Бизнес-Лёвой. [Отчёт Марка](../stages/user-ai/FINAL-INDEPENDENT-REVIEW.md).

## Исходное назначение Бизнес-Миры

Первоначальное назначение: независимая финальная проверка задачи №2 **User AI / Vico Consultant**.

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
