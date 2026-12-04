# Final gate correction — coordinator source/blast-radius review R1

Проверен final implementation PR #373 exact:

`fbea5ba11317b64b62a7316f42cb12161a7a82eb`

Parent:
`f2b8443b0d3e5f547d9899d96c49fd1d56b8214d`.

Scope: source-level review unified correction package FC-GATE-F01 + FC-GATE-F02 and its direct blast radius. Fresh GitHub CI/acceptance on this corrected head **ещё не запускались**.

## Integrity

- Correction — один commit, 1 ahead / 0 behind parent.
- Изменены ровно два ожидаемых файла:
  - `.github/scripts/ui-preview-publication.test.mjs`
  - `tests/browser/ui-preview-p4/check.py`
- Product/runtime/schema/dependencies/PLAN не изменены.
- #373 остаётся open/draft на exact `fbea5ba…`.
- Актуальный main: `9a7921d18c3ab2c36f99a8c32e48888e14dc9acc`.
- Main drift после ранее проверенного `f40bc6e…` — только одна строка в `AGENT_LOGIC_ERRORS.md`; implementation/source-of-truth drift отсутствует.

## Result

**CORRECTION SOURCE/BLAST-RADIUS REVIEW — PASS.**

Open current-task source findings: **0**.

### FC-GATE-F01 — PASS

BFCache acceptance теперь:
- остаётся passive для request routing, чтобы не разрушать реальный BFCache path;
- исключает из unexpected-network только `GET blob:` URL, чей embedded creator origin **точно совпадает** с artifact origin;
- не расширяет HTTP artifact allowlist;
- foreign-origin blob, non-GET blob, HTTP/API/CDN/provider escape остаются findings;
- отдельно наблюдает WebSocket на каждой page BFCache context и записывает его как unexpected network;
- сохраняет persisted `pageshow`, Back/Forward, real post-restore Watch submit/state flip и финальные error/network assertions.

Проверена используемая семантика URL:
`blob:http://127.0.0.1:<port>/<uuid>` разбирается outer `urlsplit` как scheme `blob`, а embedded creator URL из path — как `http://127.0.0.1:<port>/...`; exact `scheme/netloc` comparison действительно ограничивает exemption artifact origin.

Проверен exact Playwright Python tag `v1.62.0`:
- Page имеет public event `websocket`;
- event передаёт WebSocket object;
- WebSocket имеет public `.url`.
Следовательно добавленное passive WebSocket observation соответствует pinned browser runner API.

Correction не превращает реальный network escape в разрешённый: exemption относится только к browser-local Blob bytes, из-за которых предыдущий fresh run дал false-positive.

### FC-GATE-F02 — PASS

Две publication regex assertions заменили literal repeated spaces на exact quantifiers:
- leading deploy indentation: ` {2}`;
- concurrency indentation: ` {4}`.

Это эквивалентно прежнему regex language по проверяемым пробелам и устраняет `no-regex-spaces` source violation без ослабления assertions.

Не изменены:
- deploy-scoped concurrency check;
- `group: ui-preview-pages`;
- `queue: max`;
- `cancel-in-progress: false`;
- live-main-before-publication ordering;
- `publish == true` guard;
- сам Pages workflow.

## Blast radius

Correction не меняет application/runtime behavior вообще:
- F01 — только browser acceptance observer;
- F02 — только Node workflow-test assertions.

Предыдущие Part 1/Part 2 source conclusions по implementation остаются применимы, поскольку implementation files не менялись.

Предыдущий Part 3 execution HOLD **не закрывается source review**: прежние runs относятся к parent head и оба fail-fast пути не доказали полные later checks/cases.

## Next gate

Нужны **полные fresh** `run:ci` + `run:acceptance` на exact `fbea5ba11317b64b62a7316f42cb12161a7a82eb`.

Только полный execution PASS позволяет выдать coordinator PASS и передать тот же stable exact head Марку на independent whole-feature review.
