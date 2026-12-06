Этот файл хранит свежий план сверки production-default и обратных потребителей #373.

## R15 — Production-default и reverse-dependency blast radius

Для каждого shared production seam, добавленного/изменённого #373:
- найти все production consumers;
- проверить default behavior без preview environment;
- request/authz/error/URL semantics;
- import graph;
- SSR/Worker compatibility;
- отсутствие preview dependency в production composition;
- отсутствие изменения public contract без необходимости.

Особенно:
- browser address;
- root document;
- provider navigation;
- attachment URL/resource presentation;
- extracted DB-neutral contracts/errors;
- authorization/service refactors.


Exact #373 `9206ffe586479c1149f4409e4222490507a78136`, pinned main `a990bff7d1f41933733c8d6cbcee2d66f7286b6d`. Независимо вычислить весь affected production-consumer universe: no reliance on test ID census or public build. R16 only after complete source map; do not run runtime/CI/DB or execute product operations.
