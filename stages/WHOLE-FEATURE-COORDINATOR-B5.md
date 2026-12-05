# Whole-feature coordinator review — B5 fixture model, identities and typed capability coverage

Implementation PR #373 exact:
`9206ffe586479c1149f4409e4222490507a78136`

Current main during B5:
`315452ac9dfa53d2b7a9f1bc154108f035f01d5c`

## Result

**B5 SOURCE PASS.**

Confirmed new current-task findings in B5: **0**.

Cumulative whole-feature finding set remains:
- **B2-F01** — authored same-origin URL matching the real wildcard forum 404 route bypasses the Pages address boundary.

Fresh current-head CI/browser execution was not launched.

## 1. Raw fixture integrity

The preview fixture is raw domain state, not screen DTO/actionData.

`assertP2RawBaselineIntegrity` checks the current linked model before capabilities are created, including:
- unique non-empty core IDs;
- account-state/user identity agreement;
- password-method/credential consistency;
- Owner and actor references;
- role/grant references;
- category/section/topic/post/attachment references;
- best-answer same-topic ownership;
- parent-post same-topic ownership;
- bookmark/watch/mute/read-state references;
- block user references and self-block refusal;
- read-state post/topic agreement;
- the full cross-domain facts integrity validator.

Cross-domain validation additionally checks the current revision, complaint/evidence/decision/appeal, notification, session, measures, locale/translation, attachment payload and infrastructure-placeholder relationships.

## 2. Stable actor and Owner identities

The selectable actors are stable references:
- guest → no user;
- member;
- moderator;
- admin;
- exact bound Owner;
- inactive account.

Selecting an actor does not rewrite topic/post/report/evidence ownership.

The bound Owner intentionally has the ordinary raw `user` role. Owner authority is added only through the shared production Owner helpers using `baseline.ownerUserId`.

The preview therefore does not manufacture an “owner role” or grant Owner authority to admin/moderator identities.

## 3. Raw RBAC facts and fresh restrictions

Built-in role grants originate from the current `INITIAL_ROLE_GRANTS` catalog.

Authorization projection uses the production:
- permission catalog validation;
- Owner-aware effective-permission helper;
- Owner mutation policy;
- user-measure authority/restriction families;
- authorization command service and validators.

Raw grants/overrides remain distinct from effective restrictions.

`resolve()` is stable per resolver handle while `has()` re-evaluates current facts/restrictions, matching the current fresh-permission requirement.

Unknown authorization methods fail closed rather than returning generic success.

## 4. Production context inventory

The exact current `workers/app.ts` request-context registrations were compared against the preview composition root.

Production Worker contexts discovered: **38**.
Auth initialization contexts: **2**.

Preview is missing **zero** production request contexts.

The two preview support contexts beyond the Worker list are:
- `contentGenerationStatusReaderContext`;
- `uiGenerationPolicyContext`.

They are explicit support contexts for the preview’s existing localization/content-generation UI path, not extra authorization.

The permanent context-inventory test parses `workers/app.ts` and `app/auth/session-context.ts`; a new production context therefore fails the contract test instead of silently receiving a permissive fallback.

## 5. Typed capability shape

The context inventory tests derive current interface method names from TypeScript AST and compare them to actual preview capability objects.

Covered production capability families include:
- auth mail;
- localization registry/store/presentation/generation;
- complaints submission/queue/review/appeal;
- admin forum/users/history;
- forum structure reader/writer/topic move;
- hidden queue;
- measures;
- Owner system/SA02/native/data/files/localization/integrations/overview/profile/account lifecycle.

The preview does not use one universal “success” capability proxy.

## 6. One state per controller / fresh context per request

One P2 flow owns shared transient domain state for a preview generation.

Each route/local-HTTP request gets a fresh `RouterContextProvider`, but its typed capabilities point at that generation’s same state.

This gives cross-route consistency without turning the preview into durable production storage.

A new controller/runtime starts from the unchanged seed.

## 7. Transient identities and cross-reader consistency

Email registration and local Google flows create transient identities only inside the owning controller.

Those identities are exposed consistently to the request-bound auth/forum/authorization readers that need current account existence.

They:
- do not mutate the raw seed;
- default to ordinary user authorization rather than inheriting the selected actor’s grants;
- do not acquire Owner authority;
- do not expose passwords through authorization management projections;
- disappear in a fresh preview controller.

Existing tests exercise transient registration/sign-in and authorization projections across fresh contexts.

## 8. Public/private projections

Public forum readers use the production public-account projection.

Current evidence explicitly checks that public topic/profile/mention results do not leak:
- synthetic email addresses;
- account deactivation metadata;
- Owner binding;
- auth methods/credentials.

Deactivated identities are presented through the shared “Deleted user” projection where appropriate.

Private management readers are separate capabilities and remain behind their real route authorization checks.

## 9. Inactive / restricted identity boundaries

The inactive fixture retains its raw account/domain records but does not receive an authenticated session.

Request-bound mutation admission checks:
- current authenticated actor;
- account existence;
- active account status;
- applicable user-measure restrictions;
- fresh authorization where required.

The selected controller actor is never trusted from a form field/header as mutation authority.

## 10. Scenario overlays

Scenario profiles mutate a copied/current generation model, not the seed.

Reviewed profiles:
- empty content;
- active/expired measure state;
- attachment unavailable/storage unavailable/delayed;
- representative publication outcomes;
- localization/provider/mail scenarios through their typed capabilities.

The empty-content profile removes dependent content-domain rows together and keeps identities/structure/registry so the actual home/product loaders produce empty UI naturally.

Infrastructure/provider absence is represented through typed fault/null capability states, not fabricated external success.

## 11. Pagination and cardinality

The current baseline deliberately contains 27 users:
- six named fixture users;
- 21 ordinary participants.

Admin Users uses the shared preview `AdminUsersReader` and the product route/UI:
- page size 25;
- first page 25;
- second page 2;
- cursor returns to the exact first page without overlap.

The shipped P4 controller acceptance contains this actual two-page traversal.

Structure/admin browsing uses current cursor codecs and 25-item pages instead of per-screen prebuilt page DTOs.

Public personal lists use their current keyset/page contracts rather than a global fake paging helper.

## 12. No baseline mutation by ordinary stateful review

The state layer clones mutable forum/personal collections before writes.

Scenario and transient-auth tests compare the original seed before/after and open fresh flows to prove state does not leak between controller instances.

## 13. Change/evidence boundary

The independent R4 exact `806f5454...` executed:
- full Vitest: 300/300 files, 3877/3877 tests;
- typecheck/lint/build;
- Chromium P4 and anti-drift.

Between that exact and current `9206ffe586479c1149f4409e4222490507a78136`, these B5 model/capability files are unchanged:
- raw-baseline;
- domain-facts;
- forum-state;
- public-read-context;
- authorization-read;
- structure-state;
- settings-state;
- context-inventory.

The only B5-adjacent session-context change is the addition of an accepted-mail observer callback passed into the already existing request-mail capability; it does not alter identity/RBAC/capability registration semantics and was source-reviewed.

Therefore previous execution evidence remains applicable to the unchanged B5 core. No fresh current-head execution is claimed.

## Scope boundary

Detailed auth/account workflows are B6.
Detailed forum/editor mutations are B7.
Attachments are B8.
Admin/Complaints/Owner end-to-end behavior is B9.
B5 establishes the shared data/capability model those blocks depend on.

## Next block

B6 — Auth, session and Account/Settings chains.
