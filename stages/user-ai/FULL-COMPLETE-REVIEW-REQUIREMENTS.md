# User AI — atomic requirement matrix for the full review

Source contract: `stages/user-ai/PLAN.md` + accepted product contract D-25–D-32 / `research/user-ai-product-concept.md`.

Created by Business-Мира during FULL-COMPLETE-REVIEW point 4. Previous review verdicts do not close any row. Every row starts UNREVIEWED. Evidence columns are intentionally empty until the corresponding production/reverse-consumer/test/runtime checks are actually performed on the frozen exact #403 head.

Total atomic requirements: **158**.

Status vocabulary: `UNREVIEWED` → `IN REVIEW` → `PROVEN` / `OBSERVATION` / `NOT APPLICABLE` / `STAGE6-UNVERIFIED`. Business-Мира does not convert OBSERVATION into defect/non-defect; that qualification belongs to Business-Лёва under the owner rule.

## A. Request/API/core

| ID | PLAN | Atomic requirement | Production implementation | Direct consumer | Reverse consumers | Tests | Connected/runtime evidence | Status |
|---|---|---|---|---|---|---|---|---|
| A01 | §1 | Один Consultant launcher/panel живёт в постоянном локализованном layout; Search/topic/Help/Editor открывают тот же panel. | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNREVIEWED |
| A02 | §1 | Guest видит launcher и существующие Sign in/Register links, но не получает inference/AI state/quota. | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNREVIEWED |
| A03 | §1 | Consultant API — явный same-origin POST; применяются Better Auth, active AccountState, LocaleRegistry и текущие permissions. | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNREVIEWED |
| A04 | §1 | Request DTO закрытый и типизированный; arbitrary URL/actor/disclosure/full DOM не принимаются. | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNREVIEWED |
| A05 | §1 | Actor всегда восстанавливается из authoritative session; client IDs/selected values являются только hints и перепроверяются сервером. | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNREVIEWED |
| A06 | §1 | Guest, invalid session, off switch и invalid DTO не расходуют AI allowance. | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNREVIEWED |
| A07 | §1 | Ответы и ошибки Consultant private/no-store; обычная публичная загрузка страницы работает без provider. | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNREVIEWED |
| A08 | §1 | После долгого provider/retrieval пути перед выдачей повторно проверяются session, disclosure и current evidence. | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNREVIEWED |
| A09 | §1 | Вход использует bounded question, random consultationId/turnId и discriminated page context. | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNREVIEWED |
| A10 | §1 | Provider получает только текущий вопрос, подтверждённые источники и bounded intent/history, а не полный client transcript. | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNREVIEWED |
| A11 | §1 | Consultant core ограничивает intents discovery/navigation/Help/placement/current-topic explanation; general-purpose authority не добавляется. | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNREVIEWED |
| A12 | §1 | Shared retrieval использует canonical Forum/Search/Help readers/public policy/projection, не второй forum/search backend. | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNREVIEWED |
| A13 | §1 | PostgreSQL остаётся источником current forum state; semantic index/admission/status/quota — производные состояния. | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNREVIEWED |
| A14 | §1 | Workers AI adapters получают только selected data и не получают tools, callable URLs, storage access или write authority. | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNREVIEWED |
| A15 | §1 | Discovery выдаёт максимум 3 current topic cards с проверяемой причиной; solved/best-answer только из current projection. | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNREVIEWED |
| A16 | §1 | Best match выделяется только при подтверждённом отрыве; слабая выдача не добивается до трёх; длинная выдача остаётся обычному Search. | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNREVIEWED |
| A17 | §1 | Placement определяет current category/section/Help, existing tags и editable title; при недостатке данных допускается один clarification question. | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNREVIEWED |
| A18 | §1 | При честном no-match Consultant явно сообщает отсутствие хорошего совпадения и даёт фактически доступный creation/placement path. | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNREVIEWED |
| A19 | §1 | Feature/navigation help строится из canonical route/feature catalog и server-side route builders с реальными guards. | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNREVIEWED |
| A20 | §1 | Topic explanation использует только current permitted bounded excerpts/evidence; при бедном контексте честно ограничивает вывод; отдельный summary subsystem не создаётся. | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNREVIEWED |
| A21 | §1 | Model output проходит closed schema, bounded plaintext и evidence-ID validation against current call set. | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNREVIEWED |
| A22 | §1 | Links/actions/roles/solved/best-answer/material-availability строятся сервером; model не диагностирует нарушения, не пишет посты, не меняет settings, не вызывает tools. | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNREVIEWED |
| A23 | §1 | Invalid/unknown model output деградирует в локальный ответ или canonical Search/Help без выдуманного effect. | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNREVIEWED |

## B. Authorization/disclosure/data

| ID | PLAN | Atomic requirement | Production implementation | Direct consumer | Reverse consumers | Tests | Connected/runtime evidence | Status |
|---|---|---|---|---|---|---|---|---|
| B01 | §2 | Disclosure layer выбирается из одного current effective-permission resolver snapshot с grants/overrides/Owner/restrictions, а не role name/UI/prompt. | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNREVIEWED |
| B02 | §2 | User layer содержит только public/user navigation; Moderator требует реальный moderation anchor; Administrator — реальный admin anchor. | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNREVIEWED |
| B03 | §2 | User→Moderator→Administrator knowledge наследуется, но layer не заменяет canonical authorization конкретного route/action/resource. | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNREVIEWED |
| B04 | §2 | Administrator layer сам по себе не разрешает все Moderator cards; каждый protected knowledge entry проходит собственный native guard/predicate. | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNREVIEWED |
| B05 | §2 | Owner-only navigation дополнительно требует exact server-bound Owner. | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNREVIEWED |
| B06 | §2 | Каждый knowledge entry имеет stable route/feature key, minimum layer и реальный permission/resource/applicability predicate. | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNREVIEWED |
| B07 | §2 | Settings/account/contextual actions выдаются только при current native applicability; denied entry не раскрывается через autocomplete/tool list/quote/negation. | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNREVIEWED |
| B08 | §2 | При недоступном permission snapshot protected output и protected inferencing fail closed; допускаются только известные public catalog links. | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNREVIEWED |
| B09 | §2 | Permission/token/disclosure result одного пользователя не переиспользуется для другого. | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNREVIEWED |
| B10 | §2 | Knowledge records versioned/localized; human strings идут через localization; route helpers и LocaleRegistry canonical. | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNREVIEWED |
| B11 | §2 | Route-test catalog должен обнаруживать выбывшие/невалидные canonical navigation links. | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNREVIEWED |
| B12 | §2 | Placement использует current ordinary structure + Help + AP-10/permission hints; hidden sections исключены, denied publication не обещается. | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNREVIEWED |
| B13 | §2 | Public title/body/tags/visible best answer могут идти только как bounded projection; sensitive/secret fragments исключаются provider admission. | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNREVIEWED |
| B14 | §2 | Provider/index-ineligible fragment остаётся доступным по обычным forum rules; provider eligibility не должна переписывать canonical forum visibility. | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNREVIEWED |
| B15 | §2 | User query externalized только в минимально необходимой части; credential/token/personal-field detector переводит запрос в local mode. | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNREVIEWED |
| B16 | §2 | UI кратко сообщает, что явно отправленный текст может обрабатываться для AI response. | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNREVIEWED |
| B17 | §2 | Editor не отправляет current body/attachments/raw DOM/selection автоматически; placement hints ограничены current placement, existing tag IDs и явно отправленным пользователем текстом. | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNREVIEWED |
| B18 | §2 | Suggested title/tags применяются только явным user action через обычные controls; AI не публикует автоматически. | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNREVIEWED |
| B19 | §2 | Private profile/account/session/History/Complaints/hidden revisions/staff queues/attachments не попадают raw/excerpt/private-ID в common index/provider context. | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNREVIEWED |
| B20 | §2 | Privileged navigation строится локально из allowed cards без provider egress внутренних данных. | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNREVIEWED |
| B21 | §2 | Forum posts/user turns/model text считаются untrusted data; length/format bounded; не интерпретируются как tool instructions. | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNREVIEWED |
| B22 | §2 | Link/action — enum + server construction; rendered answer безопасный, без model HTML/fetch markup/arbitrary URL. | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNREVIEWED |
| B23 | §2 | Перед provider public context проходит current visibility/revision check; перед output sources/links/dependencies rehydrate/revalidate снова. | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNREVIEWED |
| B24 | §2 | Если source стал hidden/ineligible, output/reason/summary, зависящие от него, удаляются либо заменяются разрешённым local result. | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNREVIEWED |
| B25 | §2 | После permission change следующий turn/navigation не переносит ранее раскрытые privileged facts и не возвращает прежний free-form model answer provider'у. | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNREVIEWED |
| B26 | §2 | Logs/analytics/error payload/cache не содержат transcript, search text, body, provider payload или credentials. | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNREVIEWED |

## C. Consultation state/UX/localization

| ID | PLAN | Atomic requirement | Production implementation | Direct consumer | Reverse consumers | Tests | Connected/runtime evidence | Status |
|---|---|---|---|---|---|---|---|---|
| C01 | §3 | V1 state — in-memory tab store с start/get/append/end/reset и bounded turns/context; session secret не хранится в UI state. | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNREVIEWED |
| C02 | §3 | State сохраняется при client navigation Search/topic/Help/Editor/settings/locale switch только для того же actor; locale switch не создаёт второй store. | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNREVIEWED |
| C03 | §3 | F5, новая вкладка и закрытие вкладки начинают отдельную консультацию; localStorage/cookie transcript/server conversation/persistent personal memory запрещены. | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNREVIEWED |
| C04 | §3 | Close/minimize сохраняет consultation; Finish очищает turns/context, отменяет in-flight, удаляет result ref и меняет generation. | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNREVIEWED |
| C05 | §3 | Logout/account switch/session-revoked response полностью очищают consultation state. | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNREVIEWED |
| C06 | §3 | Late response принимается только при совпадении consultation/turn/generation и active actor. | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNREVIEWED |
| C07 | §3 | Permission downgrade удаляет protected cards; следующий resource request пересчитывает disclosure. | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNREVIEWED |
| C08 | §3 | Store boundary replaceable, но persistent-memory subsystem заранее не строится. | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNREVIEWED |
| C09 | §3 | Launcher bottom-right учитывает safe-area/LTR/RTL и не перекрывает composer/navigation/system popover. | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNREVIEWED |
| C10 | §3 | Desktop panel non-modal с landmarks/focus; mobile sheet допускает focus trap/return; Escape закрывает. | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNREVIEWED |
| C11 | §3 | Mobile keyboard и 200% zoom сохраняют input/Send видимыми; pending/result/error объявляются live region. | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNREVIEWED |
| C12 | §3 | Quotes/technical text используют dir=auto+bidi isolation; code отображается текстом. | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNREVIEWED |
| C13 | §3 | UI strings идут через common catalog/LocaleRegistry; язык вопроса не меняет UI locale. | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNREVIEWED |
| C14 | §3 | Response следует active locale либо explicit response language; RU/HE/EN имеют проверяемые примеры; source/API/error/code identifiers сохраняются точно. | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNREVIEWED |
| C15 | §3 | Source locale und не превращается в искусственно угаданный язык. | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNREVIEWED |
| C16 | §3 | Guest launcher keyboard-accessible, ведёт в existing auth flow и позволяет безопасно вернуться на current page; inference до входа отсутствует. | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNREVIEWED |
| C17 | §3 | При AI outage panel предлагает canonical Search/Help/settings по intent; Editor/navigation продолжают обычную работу. | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNREVIEWED |

## D. Lexical/semantic retrieval/index

| ID | PLAN | Atomic requirement | Production implementation | Direct consumer | Reverse consumers | Tests | Connected/runtime evidence | Status |
|---|---|---|---|---|---|---|---|---|
| D01 | §4.1 | Canonical ForumReader.search остаётся lexical baseline current title/tags/visible bodies и исключает hidden topics. | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNREVIEWED |
| D02 | §4.1 | Help сохраняет независимый bounded lexical reader/corpus и current lexical rank. | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNREVIEWED |
| D03 | §4.1 | Shared orchestration whole-forum/Help дополняет, а не заменяет canonical lexical readers; lexical result/fallback сохраняются. | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNREVIEWED |
| D04 | §4.1 | Дополнительные query terms bounded общим DB deadline; query formation/escaping/public projection остаются canonical; empty/too-long следуют текущим rules. | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNREVIEWED |
| D05 | §4.2 | Semantic index содержит одну derived record на public topic. | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNREVIEWED |
| D06 | §4.2 | Document embedding включает current title, normalized tags, bounded representative question/other visible replies/best answer; long topic selection deterministic question+best first. | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNREVIEWED |
| D07 | §4.2 | Document хранит source language и technical IDs; isSolved/best/section/category/link availability читаются заново из canonical topic. | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNREVIEWED |
| D08 | §4.2 | Category/section names участвуют в runtime ranking/routing; rename не требует mass vector recompute; lexical всё равно видит все current visible messages. | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNREVIEWED |
| D09 | §4.3 | Vector schema использует 256 dimensions и identity modelId+dimensions+sourceVersion+projectionVersion. | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNREVIEWED |
| D10 | §4.3 | Cosine search измеряется с bounded corpus/deadline; HNSW добавляется только если измерения требуют. | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNREVIEWED |
| D11 | §4.3 | Semantic SQL возвращает bounded candidate IDs; hydration batched через narrow canonical public projection с теми же visibility/current-revision semantics. | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNREVIEWED |
| D12 | §4.3 | Candidate generation/current revision set проверяются snapshot-consistently и source revalidates again before output. | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNREVIEWED |
| D13 | §4.3 | Candidate/LLM reader bounded и не тянет весь thread/attachments как readTopicPage. | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNREVIEWED |
| D14 | §4.3 | Native localized links/closed-unsolved/hidden-stub/current forum rules сохраняются; vectors/internal scores не выходят server-side. | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNREVIEWED |
| D15 | §4.4 | Lexical+semantic merge по canonical topic ID использует RRF + deterministic tie-break. | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNREVIEWED |
| D16 | §4.4 | Exact title/tag/error token получают приоритет; solved/visible best-answer дают только небольшой бонус после relevance и не вытесняют более релевантную unresolved topic. | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNREVIEWED |
| D17 | §4.4 | Semantic-only quality threshold калибруется RU/HE/EN/mixed; weak results не используются как filler. | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNREVIEWED |
| D18 | §4.4 | Card reason строится сервером из verified title/topic/tag/visible excerpt/relevant fragment; LLM explanation может ссылаться только на те же evidence IDs. | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNREVIEWED |
| D19 | §4.4 | Search сохраняет broad output; Help — narrow corpus и check-similar даже при disabled Consultant. | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNREVIEWED |
| D20 | §4.5 | Lexical Search/first paint независимы от Workers AI; signed-in hybrid запускается progressive POST после explicit search submit. | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNREVIEWED |
| D21 | §4.5 | Guest Search lexical-only; Help semantic enhancement только после explicit existing similarity submit и в пределах guard/deadline. | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNREVIEWED |
| D22 | §4.5 | Timeout/no quota возвращает уже доступный lexical result; provider не вызывается SSR loader/key press/panel open/context navigation. | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNREVIEWED |
| D23 | §4.5 | Новые query/text/locale/account отменяют stale request либо stale response отбрасывается. | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNREVIEWED |
| D24 | §4.5 | Consultant переиспользует current shortlist/bounded summary без повторного embedding того же request, где это возможно. | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNREVIEWED |
| D25 | §4.6 | Canonical writer transaction для title/post/source-locale/tags/best-answer/visibility обновляет per-topic source generation после native domain checks. | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNREVIEWED |
| D26 | §4.6 | Non-embedding metadata changes читаются current runtime без лишнего inference. | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNREVIEWED |
| D27 | §4.6 | Hide topic делает vector немедленно ineligible; hide selected post invalidates document; restore становится lexical-visible сразу, embedding позже. | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNREVIEWED |
| D28 | §4.6 | Semantic reader принимает только indexedGeneration == sourceGeneration; lagging worker не обходит это правило. | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNREVIEWED |
| D29 | §4.6 | Hard-delete derived document cascade только если hard-delete допустим canonical lifecycle. | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNREVIEWED |
| D30 | §4.7 | Index work record содержит dirty/generation/lease/attempts/nextEligibility без копий текста. | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNREVIEWED |
| D31 | §4.7 | Scheduled drain bounded; FOR UPDATE SKIP LOCKED claim small batch; source/revisions/admission re-read before provider. | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNREVIEWED |
| D32 | §4.7 | Provider I/O не держит DB transaction; after-response short transaction rechecks claim/revisions/eligibility/generation then CAS upsert. | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNREVIEWED |
| D33 | §4.7 | Read-side снова фильтрует stale/hidden даже при lagging drain. | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNREVIEWED |
| D34 | §4.7 | Same source digest/model reuse без provider call; model spaces не смешиваются; model change делает old generation unusable до bounded rebuild. | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNREVIEWED |
| D35 | §4.8 | Backfill idempotent keyset/bounded rows, учитывает concurrent writers, добавляет missing work и не перезаписывает newer epoch. | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNREVIEWED |
| D36 | §4.8 | Stale embeddings cleanup не задерживает read denial; retry только retryable с backoff/limit; stale => new generation; invalid policy terminal for generation. | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNREVIEWED |
| D37 | §4.8 | Index scheduler обслуживает только derived search index; private transcript/background summary в него не попадают. | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNREVIEWED |
| D38 | §4.8 | До external rollout binding/cron off; canonical writers и lexical работают при пустом индексе. | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNREVIEWED |

## E. Provider/admission/cost/failure

| ID | PLAN | Atomic requirement | Production implementation | Direct consumer | Reverse consumers | Tests | Connected/runtime evidence | Status |
|---|---|---|---|---|---|---|---|---|
| E01 | §5 | Первый provider path — Workers AI; fixed models embeddinggemma-2 256 и gemma-4-26b-a4b-it, bounded context/localization. | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNREVIEWED |
| E02 | §5 | Direct binding only: no paid fallback, AI Gateway logging, file exchange or external URLs; local CI uses dependency-injected deterministic adapters. | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNREVIEWED |
| E03 | §5 | Navigation/feature known route решается local catalog без generation. | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNREVIEWED |
| E04 | §5 | Topic discovery допускает максимум один admitted query embedding на turn/search; same-user same-current-query dedupe short-window; no private query/vector/cross-account query cache. | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNREVIEWED |
| E05 | §5 | Summary/topic explanation — максимум один generation call на turn и только при permitted evidence; bounded input/output; timeout/validation => local/extractive/refusal. | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNREVIEWED |
| E06 | §5 | Indexing использует только public context, fingerprint+leases; low-priority cron ждёт свободного budget, forum/lexical остаются ready. | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNREVIEWED |
| E07 | §5 | Generation/query/document token upper bounds учитывают model framing; если безопасную upper bound определить нельзя, provider call запрещён. | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNREVIEWED |
| E08 | §5.1 | Перед каждым physical provider call выполняется один hard admission/reservation с occurrence identity. | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNREVIEWED |
| E09 | §5.1 | Account-level coordinator общий с translation reserve; независимые counters не могут одновременно израсходовать один Free pool. | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNREVIEWED |
| E10 | §5.2 | Mandatory translation reserve вычитается до User AI; User AI остаток разделяется interactive/backfill. | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNREVIEWED |
| E11 | §5.2 | Enforce per-active-account attempts, concurrency, daily calls и bounded CPU/SQL/storage; без agreed/enforceable limits provider stays off. | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNREVIEWED |
| E12 | §5.3 | User AI включается только при подтверждённом Free plan + enforceable hard cutoff; Paid overage/unknown остаток => off. | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNREVIEWED |
| E13 | §5.3 | Neon/Hyperdrive/Workers resource headroom проверяется отдельно; vector growth bounded; при лимите backfill waits/cleanup, lexical сохраняется. | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNREVIEWED |
| E14 | §5.4 | Dedup identity interactive = actor+consultation+turn+purpose; indexing = topic+generation+model. | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNREVIEWED |
| E15 | §5.4 | One in-flight turn per consultation и short-lived replay marker. | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNREVIEWED |
| E16 | §5.4 | Replay того же ID возвращает только safe in-progress/completed marker; private query/output durable replay не сохраняется. | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNREVIEWED |
| E17 | §5.4 | После утраты результата continuation требует нового explicit turn; browser может использовать уже локально полученный result. | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNREVIEWED |
| E18 | §5.4 | Unknown provider outcome reservation считается spent; automatic paid retries и same-request provider retry запрещены. | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNREVIEWED |
| E19 | §5.4 | Operational counters/traces не содержат prompt/broad user IDs; только bounded IDs/model/codes/time/usage. | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNREVIEWED |

## F. DB/rollout/fallback/observability

| ID | PLAN | Atomic requirement | Production implementation | Direct consumer | Reverse consumers | Tests | Connected/runtime evidence | Status |
|---|---|---|---|---|---|---|---|---|
| F01 | §6 | Forward migrations добавляют vector extension, derived index и admission records; Drizzle journal/snapshot/manifest/grants/PG17 fixtures обновляются. | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNREVIEWED |
| F02 | §6 | Index/table не копирует source text/model dumps; extension создаёт migrator; web role получает least privilege exact relations. | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNREVIEWED |
| F03 | §6 | Publish/edit/hide не зависят от AI availability; canonical transaction делает только дешёвую stable dirty/version запись. | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNREVIEWED |
| F04 | §6 | Rollback application может работать с pre-semantic path; если dirty writing отключалось при сохранённой schema, re-enable требует source-signature/reconcile proof. | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNREVIEWED |
| F05 | §6 | Separate flags Consultant/hybrid/index-drain позволяют оставить lexical forum; emergency disable сначала closes provider admission, затем panel/hybrid fallback. | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNREVIEWED |
| F06 | §6 | Index rows removable/rebuildable отдельно от Forum data. | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNREVIEWED |
| F07 | §6 | Live rehydration/read-before-egress использует current uncached web binding, не stale cache. | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNREVIEWED |
| F08 | §6 | Retrieval/generation timeout вне UX budget возвращает permitted partial result; provider/index I/O не блокирует PG transaction. | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNREVIEWED |
| F09 | §6 | Privacy-safe observability содержит index ready/stale/retry/backlog age, fallback reasons, reserve, latency classes; no transcript/dashboard scope. | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNREVIEWED |
| F10 | §6 | Default configuration provider/cron/deployed resources off и приложение стартует с пустым index. | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNREVIEWED |

## G. Delivery/repository acceptance

| ID | PLAN | Atomic requirement | Production implementation | Direct consumer | Reverse consumers | Tests | Connected/runtime evidence | Status |
|---|---|---|---|---|---|---|---|---|
| G01 | §7 U1 | U1 доказывает session/account guards, current disclosure, capability-filtered catalog, server-built canonical links, deterministic navigation и no-provider controls. | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNREVIEWED |
| G02 | §7 U2 | U2 доказывает one-layout store, guest gate/signed-in dialog, navigation persistence, finish/account clearing, contextual entries, fallback, keyboard/RTL. | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNREVIEWED |
| G03 | §7 U3 | U3 доказывает canonical bounded projections, lexical fallback Search/Help, derived schema/migrations, fake provider, generation/lease/cleanup, writer lifecycle/backfill in PG. | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNREVIEWED |
| G04 | §7 U4 | U4 подключает одну retrieval implementation к Search/Help/Consultant; caps/currentness/relevance/lexical fallback и Editor placement/tags/title через common panel. | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNREVIEWED |
| G05 | §7 U5 | U5 доказывает provider adapters/mock contract, translation-priority budget, scoped bounded data/generation, grounded current-topic explanation, false-source/stale/privacy negatives. | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNREVIEWED |
| G06 | §7 U6 | U6 закрывает whole-feature privacy/quality/locale/browser acceptance one head, measured budgets/repo fallback и shutdown docs; external rollout separate. | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNREVIEWED |
| G07 | §7 | Delivery stacked U1→U6; lower-stage change синхронизирует dependents; final reviewer обязан быть non-author final head. | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNREVIEWED |
| G08 | §8 | Repository acceptance использует real built Worker + PostgreSQL17 migrations + Better Auth + disposable fixtures + Chromium. | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNREVIEWED |
| G09 | §8 | Inference может быть mocked, но Forum repository/auth/admission/revisions не подменяются mock authority. | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNREVIEWED |
| G10 | §8 | D25 coverage: navigation/discovery/Help/section/language/bookmarks/report/settings/profile/notifications/placement ведут к фактически доступным canonical surfaces. | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNREVIEWED |
| G11 | §8 | D26–D29 privacy coverage: guest zero calls/state/quota, override disclosure, deny removes cards, inheritance no auth expansion, exact Owner, unavailable permission, session/downgrade, no private canaries at provider/log/cache. | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNREVIEWED |
| G12 | §8 | D27/D30 UX coverage: one panel across surfaces/locale, EN/RU/HE guest auth gate, close vs Finish/logout/account, reload/new-tab, desktop/mobile/touch/keyboard/zoom/safe-area/RTL. | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNREVIEWED |
| G13 | §8 | D31 retrieval cases: cross-language paraphrase, technical token, visible-reply term, solved/unsolved, exact match, Help corpus, honest no-hit, ≤3 current truthful cards, broad Search, lexical-off-semantic baseline. | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNREVIEWED |
| G14 | §8 | D32/prompt-isolation: grounded current-topic explanation; false evidence/arbitrary URL/injected title-body/bidi/token-like draft cannot create effects; no source => no invented solution. | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNREVIEWED |
| G15 | §8 | Index/concurrency acceptance: create/backfill/edit/hide/restore/source-locale/best-answer/two drains/stale response/model change; no stale embedding and no public mutation blocking. | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNREVIEWED |
| G16 | §8 | Budget/degradation acceptance: concurrent reservations/reset windows/translation priority/user+account quota/timeout/429/cache reuse/replay; zero paid fallback and zero provider calls SSR/guest/off; Search/Editor/Help/navigation survive AI failure. | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNREVIEWED |
| G17 | §8 | Versioned quality corpus ≥60 RU/HE/EN queries; ≥15 cross-language/mixed/code cases; includes exact/unsolved/distractor/stale/hidden and lexical controls. | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNREVIEWED |
| G18 | §8 | Stage6 proposed gates: Recall@3 ≥85% answerable subset, 100% exact canonical ID/name hits, no degradation marked exact lexical hits, zero leaks/false IDs; per-language miss analysis. | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNREVIEWED |
| G19 | §8 | Summary manual quality: every material assertion backed by admitted evidence and code identifiers preserved; failed external quality gate leaves external AI path off. | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNREVIEWED |

## H. Stage 6 external boundary

| ID | PLAN | Atomic requirement | Production implementation | Direct consumer | Reverse consumers | Tests | Connected/runtime evidence | Status |
|---|---|---|---|---|---|---|---|---|
| H01 | §9 | External connection requires explicit owner permission. | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNREVIEWED |
| H02 | §9 | Before activation verify actual Cloudflare/Neon Free plan, account-wide remaining budget, translation reserve, stateless data mode/no body logging. | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNREVIEWED |
| H03 | §9 | Verify pgvector extension/runtime ACL, Free CPU/provider timing, WEB_HYPERDRIVE load and corpus size using permitted synthetic data. | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNREVIEWED |
| H04 | §9 | Enable in order: lexical+local navigation → small backfill+hybrid → generation; each step rechecks visibility, spend and instant downgrade. | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNREVIEWED |
| H05 | §9 | Binding/cron/DB grants/real embedding+generation/deployed smoke/account quotas/traffic switching are inside owner-granted Stage6 only. | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNREVIEWED |
| H06 | §9 | Repository/local acceptance never claims production/deployed behavior. | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNMAPPED | UNREVIEWED |

## Closure rule

Point 4 only freezes the atomic contract. No requirement is considered implemented or correct here. Later review points must fill the implementation, consumer, reverse-consumer, test and runtime columns with factual evidence. A row cannot become PROVEN from a test alone or from source alone where the requirement also has a material consumer/runtime boundary.
