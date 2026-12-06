# Whole-feature full review — R15 production-default and reverse-dependency blast radius

Implementation PR #373 exact head:
`9206ffe586479c1149f4409e4222490507a78136`

Current main:
`a990bff7d1f41933733c8d6cbcee2d66f7286b6d`

## Result

**R15 COMPLETE / PASS — no new R15 finding.**

R15 was rebuilt from the current #373 production diff and current project contracts. Historical B1–B13 records were not used as evidence.

No implementation change, correction handoff, coordinator CI or Chromium run was made.

## 1. Finite production blast-radius census

The current #373 diff contains **143 changed production files** under `app/` or `db/` after excluding `app/ui-preview/**` and test files:

- **86 app production files**;
- **57 db production files**.

Every one of these 143 production patches was reviewed and classified as:
- shared browser/application seam or its production consumer;
- DB-neutral error/contract extraction and its old-path re-export;
- service/application validation refactor;
- bounded existing-product race/stale-state correction;
- production-neutral support/config change.

No changed migration exists. `app/routes.ts` is unchanged. `package.json` adds only preview diagnostic build scripts; dependency versions are unchanged. `tsconfig.node.json` adds the extracted content-generation error module to the existing compile list.

No new product permission, schema, migration, production provider, Worker binding or route registration is introduced by R15 scope.

## 2. Browser address seam

New shared seam: `app/browser-address.ts`.

Production consumers found in the exact #373 diff:
- `app/admin/topic.tsx`;
- `app/auth/account-security-view.tsx`;
- `app/auth/credential-creation-view.tsx`;
- `app/auth/credential-recovery-client.ts`;
- `app/forum/markdown.tsx`;
- `app/forum/views.tsx`;
- `app/routes/reset-password.tsx`;
- `app/routes/verify-email.tsx`.

Without preview installation, the default port is native:
- `read()` → current `window.location`;
- `replace()` → native `history.replaceState`;
- `href()` → identity;
- `linkHref()` → identity;
- `observeHashChange()` → native browser listener.

The module does not dereference `window` at module evaluation. Render-time production calls in Markdown/Admin use only identity `href/linkHref`; actual `window` reads/listeners occur in effects or event paths. Therefore importing the seam does not make SSR/Worker module evaluation browser-only.

The only custom installation is under preview:
- `app/ui-preview/p0/pages-location.ts` calls `installBrowserAddress`;
- P3 runtime installs that Pages adapter.

No production composition installs a custom address port.

Production URL semantics remain the existing same-origin product URLs. The preview-specific Pages encoding is not a production default.

## 3. Root document seam

`app/root-document.ts` extracts the previous `app/root.tsx` locale/direction resolution without changing its algorithm:

- inspect current `useMatches()` loader data;
- accept direct locale context or translation snapshot locale;
- fall back to `en` / `ltr`.

Production consumer: `app/root.tsx` only.

React Router `8.3.1` source was checked at tag commit `da2a0f0948af60ba45d9590b427d5e58fe4b0109`: its `useMatches()` `UIMatch` contains `loaderData`, matching both the old inline implementation and extracted helper.

The helper has type-only imports and no browser/server runtime dependency.

## 4. Provider navigation seam

New shared seam: `app/auth/provider-navigation.ts`.

Production consumer: `app/auth/auth-client.ts`.

Without a preview owner:
- `completeProviderNavigation(...)` returns `true`;
- Better Auth retains its native provider redirect/navigation behavior;
- normal Google sign-in/link return semantics remain unchanged.

The custom navigation owner is installed only by `app/ui-preview/p3/runtime.ts`.

The module has no browser, provider, Worker or DB imports. No external OAuth URL/provider behavior is activated or replaced in production.

## 5. Attachment URL presentation seam

New shared seam: `app/forum/attachment-url.tsx`.

Direct production consumers:
- `app/admin/topic.tsx`;
- `app/forum/attachment-presentation.tsx`;
- `app/forum/editor-attachments.tsx`;
- `app/forum/markdown.tsx`;
- `app/forum/markdown-editor.tsx` (type boundary);
- `app/forum/views.tsx`.

Default production resolver is `resolveAttachmentUrl`, which preserves the existing guarded HTTP contract:

- published: `/api/attachments/file/:id?post=:postId`;
- draft: `/api/attachments/file/:id?operation=:operationId&context=:contextKey`;
- inline/text append the existing `view` parameter;
- download leaves the existing base query unchanged.

Without `AttachmentUrlProvider`, no Blob resolver or preview lifetime exists. Published and draft references resolve to native HTTP URLs.

Existing published-edit URLs are converted to and parsed from that same canonical product path. No production attachment authority or resource admission is moved into the browser.

Preview-specific resolver/lifetime injection is installed only from `app/ui-preview/p3/runtime.ts`.

The open R11-F01 concerns preview Object URL lifetime and does not establish a production-default regression.

## 6. Protected resource download seam

New shared seam: `app/forum/resource-download-link.tsx`.

Production consumers:
- `app/complaints/review-view.tsx`;
- `app/complaints/appeal-review-view.tsx`.

Default context is null. In normal production, `ResourceDownloadLink` renders the same native anchor to the protected evidence resource.

Only preview wraps it with `ResourceDownloadProvider`, converting the operation to an in-runtime button/download.

Therefore production evidence authorization, URL and HTTP resource behavior remain server-owned and unchanged.

## 7. Loader-only document-navigation metadata

Two existing loader-only compatibility/navigation routes now export:
- `app/routes/admin-user.tsx` → `handle.documentNavigation = true`;
- `app/routes/post-edit.ts` → `handle.documentNavigation = true`.

This is application metadata used by the preview Pages address classifier to distinguish a document navigation alias from a resource/file route.

React Router production routing does not change because of arbitrary route `handle` metadata, and no production consumer was added for this flag. Route registration itself is unchanged.

This internal metadata extension is necessary to preserve the existing loader-only document semantics in the generated preview and does not add a public product route.

## 8. DB-neutral error and contract extraction

The following classes/contracts were extracted from SQL/Hyperdrive-heavy modules into runtime-neutral modules and their original production modules re-export the same constructors:

- AccountState errors;
- Admin Forum / History / Users unavailable errors;
- authorization errors;
- complaint storage unavailable error;
- forum attachment errors and attachment UUID validator;
- forum domain errors;
- forum storage unavailable error;
- forum structure validation/errors;
- Owner account lifecycle contract/errors;
- Owner profile errors/session cursor;
- Owner system unavailable error;
- registration settings errors;
- topic-move unavailable error;
- user-locale unavailable error;
- user-measures errors/service;
- user-privacy errors;
- content-generation planning unavailable error.

Fresh import-graph review of the extracted modules found no runtime `pg`, Drizzle, Hyperdrive, Cloudflare binding, Node-only or preview-runtime dependency.

Old production modules import/re-export the extracted constructor rather than declaring a second class. Consequently:
- production throw sites and route `instanceof`/typed catch sites share one constructor identity;
- existing import paths remain valid where retained;
- HTTP error mappings are not silently split between duplicate error classes.

Representative old/new production modules checked include forum, authorization, structure, measures, complaints, attachment, Owner, registration, locale and privacy paths.

## 9. Service and validation refactors

### Authorization

`AuthorizationService` now extends a DB-neutral `AuthorizationCommandService`.

Production still constructs the full service over `PostgresAuthorizationRepository`. Six command methods retain the same validation and repository calls.

The one rewritten grants check remains equivalent:
- require an Array;
- require every element to be a catalog permission;
- deduplicate before persistence.

No permission, Owner rule or target authority changes.

### Forum

`ForumService` extracts reusable normalization/validation functions for:
- post creation;
- topic + initial post creation;
- own title edit;
- published post edit.

Fresh base-vs-head comparison confirmed the extracted validation bodies are the previous production bodies and the production service now delegates to them before the same repository calls.

No publication, ownership, revision or attachment rule is widened.

### User Measures

`UserMeasuresService` moved from the PostgreSQL repository module into `db/user-measure-service.ts` with a structural command repository interface.

Fresh base-vs-head comparison confirmed the existing:
- UUID validation;
- actor/target validation;
- version bounds;
- reason bounds;
- restriction validation;
- offset-qualified expiry parsing;
- fingerprints;
- create/change/lift/appeal command shapes

are retained. PostgreSQL authority/admission/history/transaction logic remains in `db/user-measures.ts`.

### Complaints

`ComplaintsService` now depends on a structural repository port with its repository import type-only. Its authorization checks, input validation and repository method calls are otherwise unchanged.

No complaint permission or reviewer identity rule moved into preview.

## 10. Other changed production behavior

The non-extraction production behavior changes were reviewed separately rather than assumed harmless.

### Visibility form

Hide/Restore submit is additionally disabled during active route revalidation. This narrows a stale/double-submit race and does not change the underlying moderation action or permission.

### Content-generation client orchestration

Automatic generation now recognizes a fresh completed `fetcher.data` response rather than requiring an intermediate busy render. It still serializes requests and rejects reuse of the previous receipt.

The effect depends on both `fetcher.state` and `fetcher.data`. This is compatible with the exact React Router 8.3.1 fetcher behavior; no newer API is assumed.

### Topic read acknowledgement

The topic read-state fetcher now:
- binds the exact current authenticated actor;
- posts to the canonical topic action;
- waits for idle navigation/fetcher state;
- opts that acknowledgement out of loader revalidation.

React Router 8.3.1 source confirms call-site `defaultShouldRevalidate` is a supported navigation/fetch option and is honored when deriving loader revalidation.

The action still changes only read-state storage; topic content and authorization remain server-side. No new client authority is introduced.

### Blocked-message Reveal

Reveal state is reset synchronously when actor/topic/block snapshot scope changes, instead of a later effect that could erase a new-scope reveal. Persisted Block state is unchanged.

### Markdown technical block

“Paste as code” now leaves a prose line after the closing fence so a subsequent attachment image cannot become part of the code fence. It changes only the malformed editor transition and preserves the existing Editor/attachment contract.

### Email verification

The verification page:
- uses the native address seam for proof capture/scrubbing;
- keys a new verification attempt by React Router location key;
- uses normal Router links for resend/sign-in alternatives.

Destination product URLs and server verification endpoints are unchanged. Token-bearing address scrubbing remains native in production; a new mail navigation receives a fresh attempt while revalidation/address scrub does not manufacture one.

No public Auth capability is added.

### React keys / permanent links

Watch, Bookmark and title editor keys are namespaced to avoid accidental cross-component identity reuse. Permanent message links use the address seam; the production fallback produces the same canonical forum URL.

No product-state contract changes.

## 11. SSR / Worker compatibility

Fresh exact-head review confirmed:
- `browser-address.ts` has no top-level `window` access;
- root-document helper is pure;
- provider navigation has no environment dependency;
- attachment/resource providers import only React/i18n and default to native product URLs/anchors;
- extracted DB-neutral contracts contain no PostgreSQL/Hyperdrive/runtime binding;
- service layers use pure domain/validation dependencies, with SQL repositories imported as types where decoupling was required;
- helpers using `crypto.subtle`, `TextEncoder`, `atob/btoa` preserve capabilities already used by the previous production Worker/server implementation rather than adding a new platform requirement.

No preview runtime is required for production module evaluation.

## 12. Public-contract / Stage classification

No new R15 current-task defect was confirmed.

The shared changes are either:
- identity/native defaults needed so the real product can run inside the preview without duplicating product code;
- DB-neutral extraction of existing contracts with old-path re-exports;
- bounded fixes for current race/stale-state behavior.

They do not constitute Stage-6 external rollout work and do not require production OAuth, database, provider or Worker configuration.

Stage-6 deployment/infrastructure remains future scope and was not promoted into an R15 defect.

The previously open R4–R13 findings remain separate; R15 neither closes nor duplicates them.

## 13. R15 verdict

Fresh R15 findings: **0**.

Production-default and reverse-dependency review is complete:
- all 143 changed production app/db files classified;
- all shared seam production consumers reviewed;
- native/default behavior checked without preview;
- request/authz/error/URL semantics checked;
- browser/server import boundaries checked;
- SSR/Worker compatibility checked;
- no production composition dependency on preview confirmed;
- no unnecessary public product/RBAC/schema/route contract change confirmed.

Therefore **R15 = COMPLETE / PASS**.

Open fresh-review findings remain:
- R4-F01;
- R5-F01;
- R5-F02;
- R6-F01;
- R9-F01;
- R10-F01;
- R11-F01;
- R12-F01;
- R13-F01.

No correction handoff before R18. No coordinator CI/Chromium. STOP before R16.
