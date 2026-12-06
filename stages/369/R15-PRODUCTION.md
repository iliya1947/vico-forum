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


## Work in progress

[Exact direct reverse consumer map](R15-CONSUMERS.md): 142 changed non-preview source seams, 555 direct path relationships, 0 direct preview path references among lexical candidates. More checks needed for default semantics, production entries, type-only versus runtime, generated routes, CSS, transitive imports. Branches independently assigned:
- runa: BrowserAddress, relative/external link family, default Forum/Markdown/Quote
- klen: root document, localized head/direction, provider navigation
- sito: Attachment URL/lifecycle/native guarded resource default
- veresk: Authorization/auth/account and request context contract
- sever: Non-forum extracted DB-neutral contract and errors
- takt: Forum/service/repository/admin control and whole source effect
- iskra: Production composition and reverse consumer graph cross-check

Root source anchor: `react-router.config.ts:1–7` leaves SSR and initial discovery true; `vite.config.ts:1–8` still Cloudflare SSR + React Router, no preview plugin. `app/root.tsx:7–34` retains production Layout/Meta/Links/SSR theme/ScrollRestoration/Scripts, calls neutral `root-document.ts:8–37` locale helper with type-only localization imports. Worker actual default wiring rechecked further in role reports; no route app/test/build executed.
