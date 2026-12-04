# User AI — ретроспективный аудит finding families

04.12.2026, Business-Лёва. [Прямое поручение через #400](https://github.com/iliya1947/vico-forum/pull/400#issuecomment-7400765636). Это аудит прежних blocking/correction назначений, **не независимый review собственной реализации**. #403 не менялся: frozen exact **`00029865b1d5039e2fb051ec7c44ea4c6bd0bdcb`**.

## Итог

**В полном установленном наборе — 16 independent families:**

| Категория | Число |
| --- | ---: |
| A — current product/runtime defect | **9** |
| B — current test/workflow/fixture defect | **4** |
| C — scope/process, не product defect | **1** |
| D — future-readiness/hardening, не текущий defect v1 | **1** |
| E — non-defect / overreach | **1** |
| **Всего current defects A+B** | **13** |
| **Всего вне current-defect A/B** | **3** |

По **ровно десяти обязательным пунктам поручения**: **A=6, B=1, C=1, D=1, E=1**; current defects **7**, остальных **3**. Дополнительные шесть U5 families не меняют число не-current пунктов.

Из трёх C/D/E пунктов **два реально были обязательным code-correction для Лёвы**: U6-F01 — откат посторонней auth-правки, U6-F02 — усиление будущего translation bridge. **Один только квалифицировался без требования исправлять код**: moreHref. Из двух code-correction один был обоснованным scope cleanup (C); второй не был необходимым product/runtime blocker текущего v1 (D). Называть все три «ложными дефектами Миры» неверно: C — корректное процессное замечание, а E вообще не назначался дефектом.

## Метод и границы счёта

- Проверены управляющие комментарии #400, история назначений в service Git, исходные review packages, accepted PLAN/product и соответствующие **исторические implementation heads**, а не только уже исправленный source. Исторические CI логи не исследовались, CI/acceptance не запускались; прежний PASS не служит основанием классификации.
- PLAN при первом U6 HOLD (`dbc41d125d084c20b5e81184655b2142d199c970`) и сейчас имеет один blob **`dc401e743e89894706f2a608628839b6c77f51b8`**; product concept — **`3c3520f302b0d000e7783b80ef3b41d54eb74f06`**. Позднее усиленные operations/bridge требования не использованы для обратного обоснования прежнего blocker.
- FINAL-F01/R1 — одна family; FINAL-F02/R1/R2/R3 — одна; FINAL-F07/R1 — одна. Остальные residual suffix не считаются новыми independent defects.
- Помимо обязательных десяти включены **U5-F01/F02/F03**: они первоначально были переданы Лёве ([назначение](https://github.com/iliya1947/vico-forum/pull/400#issuecomment-7332774997), service `33de5a6`), затем owner override передал реализацию Аде (`518e39d`, [сигнал](https://github.com/iliya1947/vico-forum/pull/400#issuecomment-7334353947)). «Передавала Лёве» не означает, что все эти исправления написал он.
- Также включены **U5-F07/F08/F09**: после WIP Ады весь aggregate пакет явно передан Лёве на technical escalation, service **`d0cb1a60c8a114a857109e1e8b41c729efbc8796`**, `agents/leva.md`. F07/F08 уже имели candidate correction; Лёва должен был независимо проверить их и завершить F09. U5-F04–F06 были отдельным correction назначением Аде, не Лёве; требование сохранить их при дальнейшей работе не превращает их в новые переданные Лёве families. U1–U4 corrections также были у Ады. Первичный PLAN прошёл PASS без blocking findings.
- H01 EOF cleanup и самостоятельно найденные автором improvements не являются переданными Мирой findings. Rejected working hypotheses перечислены отдельно ниже, не увеличивают denominator.
- «Family требовала correction» не означает, что каждая строка выбранного автором решения была единственно необходима: допускаются более узкие корректные способы устранить тот же дефект.

## Обязательные десять families

| Family / исходный head | Verdict | Тогдашний contract/source и необходимость correction |
| --- | --- | --- |
| **U6-F01**, #419 `b489686e…` | **C** | Finding требовал **убрать** `account-security-lifecycle.server.ts`/auth regression из U6. AUTH-04 JSON cast bug реален, но существовал до U6 и не требовался для Consultant/retrieval/provider. Правка/тест были восстановлены к U5 в `1026e28`. Это необходимое соблюдение bounded scope по AGENTS, **не product fix User AI** и не hardening. [Review](U6-REVIEW.md#2-u6-f01--open-unrelated-auth-04-production-correction-включена-в-u6), [отдельная diagnosis](../../research/auth-04-json-cast-baseline.md). |
| **U6-F02**, #419 `b489686e…` | **D** | У occurrence-only translation bridge действительно нет logical-task exclusion/обязательного event lifetime. Но у него **нет production caller/active consumer**, он явно оставлен будущей wiring. PLAN требует текущие account caps/reserve, но не добавление отсутствующего translation consumer и его task retry protocol. Усиление API полезно для будущего подключения; как обязательный blocker current User AI v1 не обосновано. Реальные code changes выполнены в `1026e28`, test control — `48b039d`. Подробный разбор ниже. |
| **FINAL-F01 + R1**, #403 `25a16b2d…` / `0d98e90…` | **A** | Output materialization/source proof предшествовали поздним DB gates; источник мог скрыться во время последующего session read. После первой правки перед physical egress оставались последовательные authority → source proofs и не перепроверялся Editor create/AP-10 в нужной границе. PLAN §1/§2 требует current session/disclosure/evidence перед выдачей/egress. Это текущие reachable User AI paths, correction необходим; `0d98e90` + `0b14ca9`. Ни network-wide locks, ни immutability после принятого snapshot из finding не следуют. [Review 1](FINAL-COORDINATOR-REVIEW.md), [R1](FINAL-COORDINATOR-REVIEW-2.md#3-final-f01-correction-status). |
| **FINAL-F02 + R1/R2/R3**, `0d98e90…` → `10de1d9…` | **A** | D-31/PLAN прямо требует honest no-hit + usable creation path/одно уточнение. Первоначально его не было; затем category была mislabeled/direct-create overpromise, empty category стала dead-end, затем late `1→0` превращался в Search-only. Это реальные нарушения положительного результата до final snapshot. Correction необходим; neutral category browse допустим при пригодном следующем шаге. [Review 2](FINAL-COORDINATOR-REVIEW-2.md#4-final-f02--open--blocking-discovery-no-match-and-placement-contract-is-incomplete), [R2 qualification](FINAL-F02-R2-QUALIFICATION.md), [R3 qualification](FINAL-F02-LATE-FALLBACK-QUALIFICATION.md). Home/moreHref не превращаются в дополнительные defects этой family. |
| **FINAL-F03**, `0d98e90…` | **B** | U2 workflow checkout не задавал PR-head ref и использовал default PR merge commit. Это нарушало уже действующий exact-head verification gate, хотя не ломало пользовательский runtime. Correction ref + dispatch fallback необходим для достоверной текущей acceptance, не future-proofing. Проверен README именно pinned checkout v5 SHA `fbc6f399…`: раздел HEAD instead of merge commit. Исправлено `0b14ca9`. |
| **FINAL-F04**, `0d98e90…` | **A** | Concrete Save path выдавал «use Save topic» уже saved теме; native control в этом состоянии предлагает Remove. Contextual решение не читало state и final predicate не видел его изменения. PLAN §2 требует current native applicability/правдивые инструкции. Требовалось устранить ложный action/current-state результат; neutral management wording также могло быть корректным. **Нюанс:** исходный Watch текст уже допускал Watch **or Stop watching**, поэтому один этот neutral Watch текст не доказывал отдельного дефекта. Family A основана на установленной Save/current-applicability части; каждый Watch-related hunk не объявляется отдельно обязательным. Native source `topic-bookmark-control.tsx:66`, `navigation.server.ts`, `catalog.ts`; correction `0b14ca9`. |
| **FINAL-F05**, `0d98e90…` | **A** | Product concept §3C/§4 и PLAN §1 требуют solved/**best-answer** indicators. Canonical source имел `bestAnswerPostId`, но public/Consultant DTO переносил лишь isSolved; при title/tag match наличие best answer не показывалось. Current visible boolean и его proof необходимы для уже принятой функции, не новая фича. Correction `0b14ca9`. [Finding](FINAL-COORDINATOR-REVIEW-2.md#7-final-f05--open--blocking-best-answer-presence-is-lost-in-retrieval-presentation). |
| **FINAL-F06**, `0d98e90…` | **A** | PLAN §4.2 прямо обещает current section/category names в ranking/routing без vector reindex. Исходные source/ranker/candidate paths их не учитывали: rename менял только позднюю presentation. Read-side current-name participation необходима; обязательное разложение любой mixed query на subterms не требовалось. Correction `0b14ca9`. [Finding](FINAL-COORDINATOR-REVIEW-2.md#8-final-f06--open--blocking-current-categorysection-names-do-not-participate-in-retrieval-ranking). |
| **FINAL-F07 + R1**, `0d98e90…` / `0b14ca9…` | **A** | PLAN §1/§2 допускает current selected existing tag IDs, но actual Help/Section Editor не передавал их в поддерживающий seam. После wiring hook принимал любые syntactically valid 1–8 unsent draft tags за public IDs и сериализовал их в Consultant request: явное нарушение Editor privacy boundary. Нужны usable selected-value context и public-ID proof либо omission при unknown; новая parallel taxonomy не требовалась. Corrections `0b14ca9`, `d9c5011`. [Original/R1](FINAL-COORDINATOR-REVIEW-3.md#9-final-f07-r1--open--blocking-residual-arbitrary-unsent-editor-tag-draft-is-sent-as-tagids). |
| **moreHref**, `0002986…` | **E** | Наблюдаемая потеря дополнительной same-term Search ссылки при healthy no-hit replacement не нарушает no-match + current Help/create обязанность. Длинная/широкая Search-поверхность сохранена; universal no-hit moreHref requirement нет. Мирой это было **potential observation для qualification**, не blocking defect/correction package; code change не требовался и не делался. [Квалификация](FINAL-MORE-HREF-QUALIFICATION.md), [исходный запрос](https://github.com/iliya1947/vico-forum/pull/400#issuecomment-7397457689). |

## Дополнительные шесть families из фактической истории назначений

Все имеют источник в [U5-REVIEW](U5-REVIEW.md) и [author correction 3](U5-RESULT.md#correction-3). Это дополнительные independent механизмы, а не новые suffix FINAL-F01/F02/F07.

| Family / исходный head | Verdict | Тогдашний contract/source и необходимость correction |
| --- | --- | --- |
| **U5-F01**, `8867f21…` | **A** | `call()` возвращал по UX timeout до physical settlement, а route finally завершал consultation turn. Следующий turn той же консультации допускался, пока предыдущий физически unknown. Прямое нарушение PLAN §5.4 «один in-flight turn»/unknown accounting. Current wired query/generation path; нужен lifecycle correction. Первоначально назначено Лёве, затем весь F01–F03 передан Аде. |
| **U5-F02**, `8867f21…` | **A** | Only account identity переживала admission-key rotation; actor/consultation/turn/call HMAC namespace менялся. Это позволяло сбросить текущие per-user limits/replay/one-in-flight внутри того же accounting window. PLAN §5 hard caps/dedupe не допускает такого reset от штатной смены credential. Rotation-safe identities необходимы; способ с отдельным identity key — один из возможных. Реализация после owner override у Ады. |
| **U5-F03**, `8867f21…` | **B** | PLAN §8 уже требовал built Worker + real PG/Better Auth/Chromium с mock **только inference**. U4 fixture не создавал U5 provider/admission/generation, а U5 connected surface отсутствовал. Это current verification gap, не доказанный product runtime bug и не будущая acceptance. Создать исполнимый proof необходимо для принятого U5 gate; реализация у Ады. |
| **U5-F07**, `b13dd259…` | **A** | Index ставил known-settled retryable failure в dirty/backoff, но completed deterministic occurrence навсегда запрещал следующий попытке тот же document generation. PLAN §4.8 прямо требует bounded retry; существующий index/provider путь не мог выполнить его. Separate stable document scope/exact claim attempt и unknown exclusion необходимы для текущего контракта, а не будущей translation generalization. Candidate `3ff70d0` независимо проверен Лёвой при escalation. |
| **U5-F08**, `b13dd259…` | **B** | `vector=[]` безусловно перезаписывался до любого read: pinned ESLint no-useless-assignment отклонял исходник. Удаление лишней инициализации необходимо для текущего project gate, но не лечит пользовательское поведение. Candidate fix у Ады в `3ff70d0`, проверка Лёвой; не future hardening. |
| **U5-F09**, `b13dd259…` | **B** | Connected harness отправлял первый запрос до loader/header reconciliation; верная U2 защита отменяла его. Затем sync Python sleep лишал Playwright route callbacks event pumping. Это две причины одной fixture family; production auth/focus/currentness не были дефектом и не менялись. Readiness/event pumping нужны, чтобы выполнить текущий F03 proof, без увеличения timeout. Лёва завершил `d824b8fa`; диагностика/readiness были в WIP Ады. |

## Почему U6-F02 — D, а не A/B

У [review U6](U6-REVIEW.md#3-u6-f02--open-translation-retries-не-fenced-по-stable-logical-task) есть корректное техническое наблюдение: при гипотетическом caller, который после неизвестного A создаёт новый occurrence B, exact-attempt dedupe не защищает logical task. Требования task/attempt/lifetime полезны и это **не утверждение о безопасности старого future API**.

Но переход от этого факта к обязательному current-v1 blocker требует существующего current scenario либо уже принятого обязательного consumer contract. На review head этого основания нет:

1. `git grep` на **`b489686e8103c661e510759e1a452e098959ca80`** находит `createAccountTranslationProvider` только в определении и `tests/database/user-ai-u6-account.test.ts`. Production caller отсутствует. Прямые `translationRunner` вызовы — unit/PG fixtures. Единственная production-directory конструкция M2M100 — сама неиспользуемая factory.
2. [Тогдашняя factory](https://github.com/iliya1947/vico-forum/blob/b489686e8103c661e510759e1a452e098959ca80/app/consultant/workers-ai-account.server.ts#L24) прямо говорит **Inactive until an approved translation consumer explicitly supplies...**, не устанавливает job consumer/binding/scheduler/content capability. `workers/app.ts` не вызывает её. Одно включение Consultant/provider flag не создаёт translation queue caller — нужна отдельная wiring.
3. Принятый PLAN §5.1–2 требует общий account-level admission и translation reserve. Эти текущие свойства уже были реализованы и проверяемы независимо от нового task retry protocol. PLAN §7 U6 требует whole-feature acceptance/budget/fallback/operations; не вводит отсутствующий translation consumer. [Тогдашний PLAN](https://github.com/iliya1947/vico-forum/blob/dbc41d125d084c20b5e81184655b2142d199c970/stages/user-ai/PLAN.md#L88) проверен без последующей подмены контрактом, добавленным correction.
Отрицательный fixture допускал второй **зарезервированный и charged** attempt при достаточном общем budget/concurrency. Он не демонстрировал обход account hard ceiling или утрату translation reserve; установленный gap относится к semantics одного будущего logical translation task. Поэтому требование общего ledger само по себе не доказывает необходимость именно этого task-fence для текущего User AI.

4. Само исходное [назначение U5](https://github.com/iliya1947/vico-forum/pull/400#issuecomment-7332774997) оставляло translation wiring **U6 pre-activation proof**, а не заявляло production consumer. Это оправдывает подготовку общего budget порта, но не доказывает, что любое поведение будущего Queue caller — current product defect.
5. Отрицательный PG fixture unknown A → B доказывает ограничение выбранного future API при искусственно подключённом caller. Он не доказывает current end-to-end User AI failure без этого caller. Возможность сделать более сильную future-ready API не равна необходимости блокировать текущий v1 именно до такого обобщения.

Это не правило «provider выключен — все bugs future»: query/generation/index — прямо принятые функции v1 с текущей реализацией и repository proof, включаемые существующей composition/configuration. Их current invariants A остаются обязательными до rollout. Здесь отсутствовала сама translation-consumer integration и её current requirement, а не только внешнее разрешение/флаг.

**Итог:** техническая защита была полезным future bridge hardening и понадобится при его отдельном подключении; обязательность такой переделки для завершения current User AI v1 не следовала из установленных условий. Мира назначила её blocker, Лёва принял эту расширенную трактовку и реализовал `1026e28d2ca050ab2eecad832e0d8854fadeb337`; дополнительный control `48b039d` только увеличил test budget, чтобы исключить ложный positive из-за quota denial. Нельзя задним числом считать новые operations requirements доказательством старого current blocker.

## Не-findings и границы, не добавляющие families

| Наблюдение | Результат / фактическая correction обязанность |
| --- | --- |
| Contextual Home после invalidation | Не defect: native Home содержит Help browse link. Не требовалось принудительно возвращать direct Help или встраивать composer в category. Это boundary внутри F02, не ещё один family. |
| COMMIT после coherent RR snapshot / временный FINAL-F01-R2 | Rejected working hypothesis: accepted snapshot — логическая точка proof; network-wide immutability не требовалась. До correction handoff снято; отдельного code-correction не было. Не удваивает F01 family. |
| Mandatory mixed-query decomposition как residual F06 | Rejected working hypothesis: PLAN разрешает bounded expansion, не обязывает делить любой free text. До handoff снято, code-correction не назначен. Не удваивает F06 family. |
| Каждый Watch текст обязан индивидуально отражать on/off | Исходный Watch/Stop wording был neutral. Это не самостоятельное доказательство ошибки; текущий F04 verdict A опирается на ложный Save action/применимость. Выбранное более полное state-aware решение не делает каждую его строку неизбежной. |

moreHref, в отличие от этих suffix/границ, **отдельно включён в denominator по прямому поручению владельца**. Он остаётся E и qualification-only, не «Мира заставила исправить ещё один дефект».

## Что действительно менялось по C/D/E

| Пункт | Требовала ли Мира изменения кода | Что сделал Лёва | Нужность текущему v1 |
| --- | --- | --- | --- |
| U6-F01 / C | **Да** | Восстановил два auth source/test файла byte-for-byte к U5 в `1026e28` | Нужен bounded-scope cleanup; не product defect и не unnecessary hardening |
| U6-F02 / D | **Да** | Stable translation task + exact attempt, lifetime-before-dispatch и admission/API/test updates в `1026e28`, control `48b039d` | Future-readiness; как current-v1 blocking correction не требовался |
| moreHref / E | **Нет**, только verdict | Contract/source qualification и controlled cases; code head сохранён | Correction не требовался |

**Счёт: 2 code-correction / 1 qualification-only; из первых двух 1 корректный scope cleanup и 1 future-hardening blocker.** Логическая ошибка классификации U6-F02 относится и к coordinator handoff, и к моему собственному некритичному принятию premise. Отмечена в обоих service journals. Историческая запись о самом technical gap не означает, что это был current product defect.

## Evidence / доставка / следующий шаг

Аудит использует immutable source heads и исходные packages: U5 `8867f21…`, `b13dd259…`, U6 `b489686e…`, final `25a16b2d…`, `0d98e90…`, `0b14ca9…`, `d9c5011…`, `10de1d9…`, `0002986…`; назначения `33de5a6…`, `518e39d…`, `d0cb1a6…`, `dbc41d1…`, `1c003ae…`, `232c11d…` и последующие final reviews. Официальный [README pinned actions/checkout v5](https://github.com/actions/checkout/blob/fbc6f3992d24b796d5a048ff273f7fcc4a7b6c09/README.md#checkout-pull-request-head-commit-instead-of-merge-commit) подтверждает F03 без анализа CI runs.

Current main при аудите — `6804f7c279e54f82b4c310e04e9e7f6ec2883212`; service source snapshot — `6763248f041927f2e851bd22b6b2f59a3f99d4dd`. Product source / #403 / flags / Stage 6 не менялись. Исторические review verdict не переписаны. Никаких новых product corrections из аудита не выполнялось; тесты/CI не запускались, поскольку предмет — историческая классификация, а не новая реализация.

Результат передаётся владельцу и Business-Мире для учёта реального числа current defects и разграничения будущих требований. Текущий independent whole-feature gate #403 остаётся у **Марка**; этот аудит его не заменяет и не присваивает independent PASS. Stage 6 и Tasks #1/#3 остаются отдельно.
