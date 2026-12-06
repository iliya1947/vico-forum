Этот файл задаёт финальную сверку полноты R18 перед единым пакетом.

## R18 — Historical-class re-census, future-scope filter и final gap audit

Повторно проверить все классы, которые уже всплывали в R1–R4 и текущем review:
- route/export adaptation;
- address/navigation;
- HTTP/error semantics;
- async DOM commit/races;
- fixture cardinality;
- mail consumers;
- Blob lifetime;
- test false-positive;
- lifecycle cleanup;
- production-default regressions.

Затем выполнить cross-block 질문:
- какое требование ещё не имеет evidence;
- какой changed file не имеет блока;
- какой visible control не имеет proof;
- какой shared seam не имеет reverse-consumer review;
- какой finding не прошёл same-class census;
- какой finding не классифицирован по Stage.

Каждый finding отдельно классифицировать:
1. defect текущей #373;
2. unrelated defect текущего UI/UX Stage;
3. future Stage/product work.

Future work сам по себе в correction package не попадает.


Exact #373 9206ffe586479c1149f4409e4222490507a78136. Work remains open while reconciling all findings, requirement/control/path evidence, distinction inherited/future/current and no runtime gate. Source HOLD if any current findings or required unverified evidence.