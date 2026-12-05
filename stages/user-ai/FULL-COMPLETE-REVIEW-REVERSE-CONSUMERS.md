# User AI — exhaustive reverse-consumer census

Point 7 evidence. Frozen #403: `5f4e93397137d3b892f757422d57e3c49a52df59`. Production drift from merge-base `99b40480cb4d777298aafb1ffae7f28cf0c6085d` to current main `a990bff7d1f41933733c8d6cbcee2d66f7286b6d` changes only `AGENTS.md` and `AGENT_LOGIC_ERRORS.md`; therefore current-main code search is valid for unchanged legacy production consumers, while all consumers of new #403 modules/symbols necessarily occur in changed code.

## 1. New exported production surfaces

New/added exported surfaces: **196**. Exact cross-file consumers are derived from named/type imports in final-form PR hunks on the frozen branch; same-module references are counted separately. `NO-PRODUCTION-CONSUMER` is an explicit census result, not an unmapped row and not a defect verdict.

| Producer | Surface | Same-module refs | Cross-file production consumers | Resolution |
|---|---|---:|---|---|
| `app/auth/session-change.ts` | `notifyAuthSessionChanged` | 0 | `app/auth/auth-client.ts` | EXTERNAL |
| `app/auth/session-change.ts` | `subscribeAuthSessionChanged` | 0 | `app/consultant/panel.tsx`<br>`app/forum/retrieval-view.tsx` | EXTERNAL |
| `app/consultant/client.ts` | `decodeConsultantResult` | 1 | — | MODULE-LOCAL |
| `app/consultant/client.ts` | `ConsultantClientOutcome` | 1 | — | MODULE-LOCAL |
| `app/consultant/client.ts` | `requestConsultant` | 0 | `app/consultant/panel.tsx` | EXTERNAL |
| `app/consultant/contract.ts` | `CONSULTANT_CATALOG_VERSION` | 1 | `app/consultant/client.ts`<br>`app/consultant/navigation.server.ts`<br>`app/consultant/placement.server.ts` | EXTERNAL |
| `app/consultant/contract.ts` | `CONSULTANT_PUBLIC_TAG_KEYS_LIMIT` | 0 | `app/consultant/dependencies.server.ts`<br>`app/consultant/panel.tsx` | EXTERNAL |
| `app/consultant/contract.ts` | `CONSULTANT_MAX_BODY_BYTES` | 0 | `app/consultant/input.server.ts`<br>`app/consultant/session-store.ts` | EXTERNAL |
| `app/consultant/contract.ts` | `CONSULTANT_MAX_QUESTION_LENGTH` | 0 | `app/consultant/input.server.ts`<br>`app/consultant/panel.tsx`<br>`app/consultant/session-store.ts` | EXTERNAL |
| `app/consultant/contract.ts` | `CONSULTANT_EXPECTED_ACTOR_HEADER` | 0 | `app/consultant/client.ts`<br>`app/forum/retrieval-view.tsx`<br>`app/routes/consultant.ts`<br>`app/routes/search-related.ts` | EXTERNAL |
| `app/consultant/contract.ts` | `CONSULTANT_EXPECTED_SESSION_HEADER` | 0 | `app/consultant/client.ts`<br>`app/forum/retrieval-view.tsx`<br>`app/routes/consultant.ts`<br>`app/routes/search-related.ts` | EXTERNAL |
| `app/consultant/contract.ts` | `ConsultantIdentityObservation` | 0 | `app/consultant/panel.tsx` | EXTERNAL |
| `app/consultant/contract.ts` | `ConsultantPage` | 1 | `app/consultant/input.server.ts`<br>`app/consultant/panel.tsx`<br>`app/consultant/session-store.ts` | EXTERNAL |
| `app/consultant/contract.ts` | `ConsultantRequest` | 0 | `app/consultant/client.ts`<br>`app/consultant/discovery.server.ts`<br>`app/consultant/grounded.server.ts`<br>`app/consultant/input.server.ts`<br>`app/consultant/navigation.server.ts`<br>`app/consultant/placement.server.ts`<br>`app/consultant/session-store.ts` | EXTERNAL |
| `app/consultant/contract.ts` | `ConsultantCard` | 1 | `app/consultant/client.ts`<br>`app/consultant/discovery.server.ts`<br>`app/consultant/navigation.server.ts`<br>`app/consultant/placement.server.ts` | EXTERNAL |
| `app/consultant/contract.ts` | `ConsultantResult` | 0 | `app/consultant/client.ts`<br>`app/consultant/discovery.server.ts`<br>`app/consultant/navigation.server.ts`<br>`app/consultant/placement.server.ts`<br>`app/consultant/session-store.ts` | EXTERNAL |
| `app/consultant/contract.ts` | `ConsultantReplayStatus` | 0 | `app/consultant/client.ts`<br>`app/consultant/session-store.ts` | EXTERNAL |
| `app/consultant/contract.ts` | `ConsultantAnswer` | 1 | `app/consultant/grounded.server.ts` | EXTERNAL |
| `app/consultant/contract.ts` | `consultantPath` | 0 | `app/consultant/client.ts` | EXTERNAL |
| `app/consultant/dependencies.server.ts` | `createConsultantDependencies` | 1 | `workers/app.ts` | EXTERNAL |
| `app/consultant/dependencies.server.ts` | `ConsultantDependencies` | 2 | `app/consultant/discovery.server.ts`<br>`app/consultant/grounded.server.ts`<br>`app/consultant/navigation.server.ts`<br>`app/consultant/placement.server.ts` | EXTERNAL |
| `app/consultant/dependencies.server.ts` | `consultantDependenciesContext` | 0 | `app/routes/consultant.ts`<br>`workers/app.ts`<br>`workers/user-ai.ts` | EXTERNAL |
| `app/consultant/dependencies.server.ts` | `requestUserAiEgressFence` | 0 | `workers/user-ai.ts` | EXTERNAL |
| `app/consultant/dependencies.server.ts` | `readConsultantPublicTagKeys` | 0 | `app/consultant/discovery.server.ts`<br>`app/routes/category.tsx`<br>`app/routes/section.tsx` | EXTERNAL |
| `app/consultant/disclosure.server.ts` | `DisclosureLayer` | 3 | `app/consultant/navigation.server.ts` | EXTERNAL |
| `app/consultant/disclosure.server.ts` | `Disclosure` | 4 | `app/consultant/dependencies.server.ts`<br>`app/consultant/discovery.server.ts`<br>`app/consultant/navigation.server.ts`<br>`app/consultant/placement.server.ts`<br>`app/consultant/workers-ai.server.ts`<br>`workers/user-ai.ts` | EXTERNAL |
| `app/consultant/disclosure.server.ts` | `projectDisclosure` | 0 | `app/consultant/dependencies.server.ts`<br>`app/routes/consultant.ts` | EXTERNAL |
| `app/consultant/disclosure.server.ts` | `admitsLayer` | 0 | `app/consultant/navigation.server.ts` | EXTERNAL |
| `app/consultant/disclosure.server.ts` | `sameDisclosure` | 0 | `app/consultant/dependencies.server.ts`<br>`app/routes/consultant.ts` | EXTERNAL |
| `app/consultant/discovery.server.ts` | `wantsTopicDiscovery` | 0 | `app/consultant/navigation.server.ts` | EXTERNAL |
| `app/consultant/discovery.server.ts` | `consultantDiscoveryTerm` | 0 | `app/consultant/navigation.server.ts` | EXTERNAL |
| `app/consultant/discovery.server.ts` | `NavigationEvidenceCheck` | 1 | `app/consultant/navigation.server.ts`<br>`app/consultant/placement.server.ts`<br>`app/routes/consultant.ts` | EXTERNAL |
| `app/consultant/discovery.server.ts` | `discoverConsultantTopics` | 0 | `app/consultant/navigation.server.ts` | EXTERNAL |
| `app/consultant/discovery.server.ts` | `suggestConsultantEditor` | 0 | `app/consultant/navigation.server.ts` | EXTERNAL |
| `app/consultant/features.server.ts` | `CONSULTANT_FEATURES` | 2 | — | MODULE-LOCAL |
| `app/consultant/features.server.ts` | `ConsultantFeature` | 1 | `app/consultant/contract.ts` | EXTERNAL |
| `app/consultant/features.server.ts` | `isConsultantFeature` | 0 | `app/consultant/input.server.ts` | EXTERNAL |
| `app/consultant/grounded.server.ts` | `wantsTopicExplanation` | 0 | `app/routes/consultant.ts` | EXTERNAL |
| `app/consultant/grounded.server.ts` | `explainCurrentTopic` | 0 | `app/routes/consultant.ts` | EXTERNAL |
| `app/consultant/identity.server.ts` | `consultantSessionBinding` | 0 | `app/forum/actions.server.ts`<br>`app/routes/consultant.ts`<br>`app/routes/locale-boundary.tsx`<br>`app/routes/search-related.ts`<br>`app/routes/search.tsx` | EXTERNAL |
| `app/consultant/input.server.ts` | `ConsultantInputError` | 16 | `app/routes/consultant.ts` | EXTERNAL |
| `app/consultant/input.server.ts` | `parseConsultantRequest` | 1 | — | MODULE-LOCAL |
| `app/consultant/input.server.ts` | `readConsultantRequest` | 0 | `app/routes/consultant.ts` | EXTERNAL |
| `app/consultant/navigation.server.ts` | `permittedNavigationCatalog` | 1 | — | MODULE-LOCAL |
| `app/consultant/navigation.server.ts` | `navigateConsultant` | 1 | `app/routes/consultant.ts` | EXTERNAL |
| `app/consultant/panel.tsx` | `ConsultantEntry` | 0 | `app/forum/views.tsx` | EXTERNAL |
| `app/consultant/panel.tsx` | `useConsultantEditorTags` | 0 | `app/forum/views.tsx` | EXTERNAL |
| `app/consultant/panel.tsx` | `ConsultantForumBoundary` | 0 | `app/routes/locale-boundary.tsx` | EXTERNAL |
| `app/consultant/placement.server.ts` | `meaningfulSubject` | 1 | `app/consultant/discovery.server.ts` | EXTERNAL |
| `app/consultant/placement.server.ts` | `placementSubject` | 0 | `app/consultant/navigation.server.ts` | EXTERNAL |
| `app/consultant/placement.server.ts` | `hasPlacementSection` | 2 | `app/consultant/navigation.server.ts` | EXTERNAL |
| `app/consultant/placement.server.ts` | `consultantPlacement` | 3 | `app/consultant/navigation.server.ts` | EXTERNAL |
| `app/consultant/provider-context.server.ts` | `consultantProviderContext` | 0 | `app/consultant/dependencies.server.ts`<br>`app/forum/actions.server.ts`<br>`workers/app.ts` | EXTERNAL |
| `app/consultant/provider-policy.server.ts` | `UserAiPolicy` | 1 | `app/consultant/workers-ai-account.server.ts`<br>`app/consultant/workers-ai.server.ts`<br>`db/workers-ai-admission.ts` | EXTERNAL |
| `app/consultant/provider-policy.server.ts` | `USER_AI_EMBEDDING_MODEL` | 1 | `app/consultant/workers-ai.server.ts` | EXTERNAL |
| `app/consultant/provider-policy.server.ts` | `USER_AI_INDEX_MODEL` | 0 | `app/consultant/workers-ai.server.ts`<br>`db/forum-retrieval-document.ts` | EXTERNAL |
| `app/consultant/provider-policy.server.ts` | `USER_AI_GENERATION_MODEL` | 0 | `app/consultant/workers-ai.server.ts` | EXTERNAL |
| `app/consultant/provider-policy.server.ts` | `USER_AI_TIMEOUT_MS` | 0 | `app/consultant/workers-ai.server.ts` | EXTERNAL |
| `app/consultant/provider-policy.server.ts` | `validUserAiPolicy` | 0 | `app/consultant/workers-ai-account.server.ts`<br>`app/consultant/workers-ai.server.ts`<br>`db/workers-ai-admission.ts` | EXTERNAL |
| `app/consultant/provider-policy.server.ts` | `validUserAiSecret` | 0 | `app/consultant/workers-ai-account.server.ts`<br>`app/consultant/workers-ai.server.ts` | EXTERNAL |
| `app/consultant/provider-policy.server.ts` | `UserAiPurpose` | 1 | `app/consultant/workers-ai.server.ts` | EXTERNAL |
| `app/consultant/provider-policy.server.ts` | `ProviderReservation` | 1 | `db/workers-ai-admission.ts` | EXTERNAL |
| `app/consultant/provider-policy.server.ts` | `UserAiTurnState` | 1 | `db/workers-ai-admission.ts` | EXTERNAL |
| `app/consultant/provider-policy.server.ts` | `UserAiAdmission` | 0 | `app/consultant/workers-ai.server.ts`<br>`db/workers-ai-admission.ts` | EXTERNAL |
| `app/consultant/response-language.server.ts` | `supportedResponseLocale` | 0 | `app/consultant/dependencies.server.ts` | EXTERNAL |
| `app/consultant/session-store.ts` | `boundedConsultantPage` | 3 | `app/consultant/panel.tsx` | EXTERNAL |
| `app/consultant/session-store.ts` | `ConsultantTurn` | 1 | — | MODULE-LOCAL |
| `app/consultant/session-store.ts` | `ConsultantSession` | 2 | — | MODULE-LOCAL |
| `app/consultant/session-store.ts` | `PendingConsultantTurn` | 8 | — | MODULE-LOCAL |
| `app/consultant/session-store.ts` | `createConsultantStore` | 1 | `app/consultant/panel.tsx` | EXTERNAL |
| `app/consultant/session-store.ts` | `ConsultantStore` | 0 | — | NO-PRODUCTION-CONSUMER — No production consumer on frozen #403; retained as census fact, not a defect verdict |
| `app/consultant/workers-ai-account.server.ts` | `approvedWorkersAiConfig` | 1 | `workers/user-ai.ts` | EXTERNAL |
| `app/consultant/workers-ai-account.server.ts` | `createAccountTranslationProvider` | 0 | — | NO-PRODUCTION-CONSUMER — No production consumer on frozen #403; retained as census fact, not a defect verdict |
| `app/consultant/workers-ai.server.ts` | `WorkersAiBinding` | 1 | `app/consultant/workers-ai-account.server.ts` | EXTERNAL |
| `app/consultant/workers-ai.server.ts` | `GroundedInput` | 2 | — | MODULE-LOCAL |
| `app/consultant/workers-ai.server.ts` | `GroundedOutput` | 2 | — | MODULE-LOCAL |
| `app/consultant/workers-ai.server.ts` | `UserAiSourceProof` | 4 | — | MODULE-LOCAL |
| `app/consultant/workers-ai.server.ts` | `UserAiEgressRequirements` | 2 | — | MODULE-LOCAL |
| `app/consultant/workers-ai.server.ts` | `UserAiEgressFence` | 1 | `app/consultant/dependencies.server.ts` | EXTERNAL |
| `app/consultant/workers-ai.server.ts` | `TranslationAttemptContext` | 1 | — | MODULE-LOCAL |
| `app/consultant/workers-ai.server.ts` | `utf8Prefix` | 4 | `app/consultant/grounded.server.ts` | EXTERNAL |
| `app/consultant/workers-ai.server.ts` | `safeGeneratedText` | 1 | — | MODULE-LOCAL |
| `app/consultant/workers-ai.server.ts` | `WorkersAiProvider` | 0 | `app/consultant/provider-context.server.ts`<br>`app/consultant/workers-ai-account.server.ts`<br>`workers/user-ai.ts` | EXTERNAL |
| `app/forum/request-context.ts` | `forumRetrievalContext` | 1 | `app/consultant/dependencies.server.ts`<br>`workers/app.ts` | EXTERNAL |
| `app/forum/request-context.ts` | `forumRetrievalPresentationEnabledContext` | 0 | `app/routes/search.tsx`<br>`workers/app.ts` | EXTERNAL |
| `app/forum/request-context.ts` | `forumRetrievalAdmissionContext` | 0 | `app/forum/actions.server.ts`<br>`app/routes/search-related.ts`<br>`workers/app.ts` | EXTERNAL |
| `app/forum/request-context.ts` | `forumRetrievalSessionFreshnessContext` | 0 | `app/consultant/dependencies.server.ts`<br>`app/forum/actions.server.ts`<br>`app/routes/search-related.ts`<br>`workers/app.ts` | EXTERNAL |
| `app/forum/request-context.ts` | `forumRetrievalFreshAuthorizationContext` | 0 | `app/consultant/dependencies.server.ts`<br>`app/forum/mutations.server.ts`<br>`workers/app.ts` | EXTERNAL |
| `app/forum/request-context.ts` | `forumOutputBoundaryContext` | 0 | `app/consultant/dependencies.server.ts`<br>`app/forum/actions.server.ts`<br>`app/routes/search-related.ts`<br>`workers/app.ts` | EXTERNAL |
| `app/forum/request-context.ts` | `forumRetrievalForRequest` | 0 | `app/forum/actions.server.ts`<br>`app/routes/search-related.ts`<br>`app/routes/search.tsx` | EXTERNAL |
| `app/forum/retrieval-contract.ts` | `SEARCH_RELATED_LIMIT` | 0 | `app/forum/actions.server.ts`<br>`app/forum/retrieval-view.tsx`<br>`app/routes/search-related.ts` | EXTERNAL |
| `app/forum/retrieval-contract.ts` | `SEARCH_NATIVE_LIMIT` | 0 | `app/routes/search-related.ts` | EXTERNAL |
| `app/forum/retrieval-contract.ts` | `HELP_SIMILAR_LIMIT` | 0 | `app/forum/actions.server.ts` | EXTERNAL |
| `app/forum/retrieval-contract.ts` | `HELP_RETRIEVAL_REQUEST_FIELD` | 0 | `app/forum/actions.server.ts`<br>`app/forum/retrieval-view.tsx`<br>`app/forum/views.tsx` | EXTERNAL |
| `app/forum/retrieval-contract.ts` | `HELP_RETRIEVAL_BINDING_FIELD` | 0 | `app/forum/actions.server.ts`<br>`app/forum/views.tsx` | EXTERNAL |
| `app/forum/retrieval-contract.ts` | `isHelpRetrievalRequestId` | 0 | `app/forum/actions.server.ts` | EXTERNAL |
| `app/forum/retrieval-contract.ts` | `SearchRelatedAdmission` | 0 | `app/forum/retrieval-view.tsx`<br>`app/forum/views.tsx` | EXTERNAL |
| `app/forum/retrieval-contract.ts` | `SearchRelatedResponse` | 0 | `app/routes/search-related.ts` | EXTERNAL |
| `app/forum/retrieval-contract.ts` | `searchRelatedPath` | 0 | `app/forum/retrieval-view.tsx` | EXTERNAL |
| `app/forum/retrieval-presentation.ts` | `RETRIEVAL_PUBLIC_EVIDENCE_LIMIT` | 1 | `app/consultant/client.ts`<br>`app/forum/retrieval-view.tsx` | EXTERNAL |
| `app/forum/retrieval-presentation.ts` | `RetrievalReasonKey` | 3 | — | MODULE-LOCAL |
| `app/forum/retrieval-presentation.ts` | `isRetrievalReasonKey` | 0 | `app/consultant/client.ts`<br>`app/forum/retrieval-view.tsx` | EXTERNAL |
| `app/forum/retrieval-presentation.ts` | `PublicRetrievalCard` | 2 | `app/forum/mutations.server.ts`<br>`app/forum/retrieval-contract.ts`<br>`app/forum/retrieval-view.tsx` | EXTERNAL |
| `app/forum/retrieval-presentation.ts` | `retrievalReasonKey` | 1 | — | MODULE-LOCAL |
| `app/forum/retrieval-presentation.ts` | `boundedRetrievalLabel` | 2 | `app/consultant/discovery.server.ts`<br>`app/consultant/grounded.server.ts`<br>`app/consultant/navigation.server.ts`<br>`app/consultant/placement.server.ts` | EXTERNAL |
| `app/forum/retrieval-presentation.ts` | `isRetrievalRouteId` | 4 | `app/consultant/discovery.server.ts`<br>`app/consultant/grounded.server.ts`<br>`app/consultant/navigation.server.ts`<br>`app/consultant/placement.server.ts`<br>`app/forum/retrieval-view.tsx` | EXTERNAL |
| `app/forum/retrieval-presentation.ts` | `isRetrievalTagKey` | 0 | `app/consultant/dependencies.server.ts`<br>`app/consultant/discovery.server.ts`<br>`app/consultant/panel.tsx` | EXTERNAL |
| `app/forum/retrieval-presentation.ts` | `isRetrievalTopicHref` | 1 | `app/consultant/client.ts`<br>`app/consultant/session-store.ts`<br>`app/forum/retrieval-view.tsx` | EXTERNAL |
| `app/forum/retrieval-presentation.ts` | `publicRetrievalCards` | 0 | `app/consultant/discovery.server.ts`<br>`app/forum/actions.server.ts`<br>`app/routes/search-related.ts` | EXTERNAL |
| `app/forum/retrieval-view.tsx` | `decodeSearchRelated` | 1 | — | MODULE-LOCAL |
| `app/forum/retrieval-view.tsx` | `RelatedTopicCards` | 1 | `app/forum/views.tsx` | EXTERNAL |
| `app/forum/retrieval-view.tsx` | `SearchRelatedResults` | 0 | `app/forum/views.tsx` | EXTERNAL |
| `app/forum/retrieval-view.tsx` | `useHelpRelatedFence` | 0 | `app/forum/views.tsx` | EXTERNAL |
| `app/routes/consultant.ts` | `headers` | 5 | — | MODULE-LOCAL — React Router consumes route-module exports registered by app/routes.ts |
| `app/routes/consultant.ts` | `loader` | 0 | — | FRAMEWORK — React Router consumes route-module exports registered by app/routes.ts |
| `app/routes/consultant.ts` | `action` | 0 | — | FRAMEWORK — React Router consumes route-module exports registered by app/routes.ts |
| `app/routes/search-related.ts` | `headers` | 6 | — | MODULE-LOCAL — React Router consumes route-module exports registered by app/routes.ts |
| `app/routes/search-related.ts` | `loader` | 0 | — | FRAMEWORK — React Router consumes route-module exports registered by app/routes.ts |
| `app/routes/search-related.ts` | `action` | 0 | — | FRAMEWORK — React Router consumes route-module exports registered by app/routes.ts |
| `db/forum-help-similarity-terms.ts` | `HELP_SIMILAR_TITLE_TERM_LIMIT` | 1 | `db/forum-repository.ts`<br>`db/forum-retrieval-ranking.ts` | EXTERNAL |
| `db/forum-help-similarity-terms.ts` | `helpSimilarNormalizedTags` | 1 | `db/forum-repository.ts` | EXTERNAL |
| `db/forum-help-similarity-terms.ts` | `helpSimilarSearchTerms` | 0 | `db/forum-repository.ts` | EXTERNAL |
| `db/forum-help-similarity-terms.ts` | `helpSimilarTitleTerms` | 1 | `app/consultant/placement.server.ts`<br>`db/forum-repository.ts`<br>`db/forum-retrieval-ranking.ts` | EXTERNAL |
| `db/forum-help-similarity-terms.ts` | `usefulHelpSimilarTerm` | 1 | `db/forum-repository.ts`<br>`db/forum-retrieval-ranking.ts` | EXTERNAL |
| `db/forum-help-similarity-terms.ts` | `helpSimilarTitleTokenPattern` | 0 | `db/forum-repository.ts` | EXTERNAL |
| `db/forum-output-snapshot.ts` | `ForumOutputSnapshot` | 1 | `app/consultant/dependencies.server.ts`<br>`app/consultant/discovery.server.ts`<br>`app/consultant/grounded.server.ts`<br>`app/consultant/workers-ai.server.ts` | EXTERNAL |
| `db/forum-output-snapshot.ts` | `ForumOutputBoundary` | 1 | `app/forum/request-context.ts` | EXTERNAL |
| `db/forum-output-snapshot.ts` | `createHyperdriveForumOutputBoundary` | 0 | `workers/app.ts` | EXTERNAL |
| `db/forum-retrieval-document.ts` | `RETRIEVAL_DIMENSIONS` | 1 | — | MODULE-LOCAL |
| `db/forum-retrieval-document.ts` | `RETRIEVAL_INPUT_MAX_BYTES` | 2 | — | MODULE-LOCAL |
| `db/forum-retrieval-document.ts` | `RetrievalInputPart` | 5 | `app/consultant/workers-ai.server.ts` | EXTERNAL |
| `db/forum-retrieval-document.ts` | `RetrievalIndexDocument` | 1 | `db/forum-retrieval-index.ts` | EXTERNAL |
| `db/forum-retrieval-document.ts` | `RetrievalFixtureRetryableError` | 0 | `app/consultant/workers-ai.server.ts`<br>`db/forum-retrieval-index.ts` | EXTERNAL |
| `db/forum-retrieval-document.ts` | `RetrievalAdmissionDeferredError` | 0 | `app/consultant/workers-ai.server.ts`<br>`db/forum-retrieval-index.ts` | EXTERNAL |
| `db/forum-retrieval-document.ts` | `RetrievalDocumentContext` | 1 | `app/consultant/workers-ai.server.ts` | EXTERNAL |
| `db/forum-retrieval-document.ts` | `RetrievalFixtureProvider` | 1 | `db/forum-retrieval-index.ts` | EXTERNAL |
| `db/forum-retrieval-document.ts` | `unsuitableText` | 2 | `app/consultant/grounded.server.ts`<br>`app/consultant/workers-ai.server.ts` | EXTERNAL |
| `db/forum-retrieval-document.ts` | `boundedRetrievalQuery` | 0 | `app/consultant/discovery.server.ts`<br>`app/consultant/workers-ai.server.ts`<br>`app/routes/search-related.ts`<br>`db/forum-retrieval-index.ts`<br>`db/forum-retrieval.ts` | EXTERNAL |
| `db/forum-retrieval-document.ts` | `buildRetrievalIndexDocument` | 0 | `app/consultant/grounded.server.ts`<br>`db/forum-retrieval-index.ts`<br>`db/forum-retrieval.ts` | EXTERNAL |
| `db/forum-retrieval-document.ts` | `isRetrievalFixtureModelId` | 1 | — | MODULE-LOCAL |
| `db/forum-retrieval-document.ts` | `isRetrievalModelId` | 1 | `db/forum-retrieval-index.ts`<br>`db/forum-retrieval.ts`<br>`db/hyperdrive-forum.ts` | EXTERNAL |
| `db/forum-retrieval-document.ts` | `fixtureModelId` | 0 | `db/forum-retrieval-index.ts` | EXTERNAL |
| `db/forum-retrieval-document.ts` | `normalizeRetrievalVector` | 0 | `app/consultant/workers-ai.server.ts`<br>`db/forum-retrieval-index.ts` | EXTERNAL |
| `db/forum-retrieval-index.ts` | `RETRIEVAL_MAX_ATTEMPTS` | 3 | — | MODULE-LOCAL |
| `db/forum-retrieval-index.ts` | `RETRIEVAL_LEASE_SECONDS` | 2 | — | MODULE-LOCAL |
| `db/forum-retrieval-index.ts` | `RETRIEVAL_MAINTENANCE_LIMIT` | 4 | — | MODULE-LOCAL |
| `db/forum-retrieval-index.ts` | `RetrievalClaim` | 6 | — | MODULE-LOCAL |
| `db/forum-retrieval-index.ts` | `CurrentRetrievalEvidence` | 3 | — | MODULE-LOCAL |
| `db/forum-retrieval-index.ts` | `readForumRetrievalSnapshot` | 0 | `db/hyperdrive-forum.ts` | EXTERNAL |
| `db/forum-retrieval-index.ts` | `RETRIEVAL_FIXTURE_CORPUS_LIMIT` | 2 | — | MODULE-LOCAL |
| `db/forum-retrieval-index.ts` | `RetrievalQueryFixture` | 1 | `db/hyperdrive-forum.ts`<br>`workers/app.ts` | EXTERNAL |
| `db/forum-retrieval-index.ts` | `createForumFixtureSemanticLookup` | 0 | `db/hyperdrive-forum.ts` | EXTERNAL |
| `db/forum-retrieval-index.ts` | `ForumRetrievalIndex` | 0 | — | NO-PRODUCTION-CONSUMER — No production consumer on frozen #403; retained as census fact, not a defect verdict |
| `db/forum-retrieval-ranking.ts` | `HYBRID_SEMANTIC_LIMIT` | 1 | `db/forum-retrieval-index.ts`<br>`db/forum-retrieval.ts` | EXTERNAL |
| `db/forum-retrieval-ranking.ts` | `HYBRID_MIN_SIMILARITY` | 1 | `db/forum-retrieval-index.ts`<br>`db/forum-retrieval.ts` | EXTERNAL |
| `db/forum-retrieval-ranking.ts` | `SemanticRetrievalHit` | 2 | `db/forum-retrieval-index.ts`<br>`db/forum-retrieval.ts` | EXTERNAL |
| `db/forum-retrieval-ranking.ts` | `RetrievalReason` | 4 | `app/forum/retrieval-presentation.ts` | EXTERNAL |
| `db/forum-retrieval-ranking.ts` | `RankedRetrievalTopic` | 2 | `app/forum/retrieval-presentation.ts`<br>`db/forum-retrieval.ts` | EXTERNAL |
| `db/forum-retrieval-ranking.ts` | `rankForumRetrieval` | 0 | `db/forum-retrieval.ts` | EXTERNAL |
| `db/forum-retrieval-source.ts` | `RETRIEVAL_SOURCE_LIMIT` | 2 | `db/forum-retrieval.ts` | EXTERNAL |
| `db/forum-retrieval-source.ts` | `RETRIEVAL_PROJECTION_VERSION` | 0 | `db/forum-retrieval-document.ts`<br>`db/forum-retrieval-index.ts` | EXTERNAL |
| `db/forum-retrieval-source.ts` | `RetrievalScope` | 2 | `db/forum-output-snapshot.ts`<br>`db/forum-retrieval-index.ts`<br>`db/forum-retrieval-ranking.ts`<br>`db/forum-retrieval.ts` | EXTERNAL |
| `db/forum-retrieval-source.ts` | `RetrievalSourcePost` | 2 | — | MODULE-LOCAL |
| `db/forum-retrieval-source.ts` | `PublicRetrievalSource` | 5 | `app/consultant/discovery.server.ts`<br>`db/forum-output-snapshot.ts`<br>`db/forum-retrieval-document.ts`<br>`db/forum-retrieval-index.ts`<br>`db/forum-retrieval-ranking.ts`<br>`db/forum-retrieval.ts` | EXTERNAL |
| `db/forum-retrieval-source.ts` | `matchingPublicRetrievalSources` | 0 | `app/consultant/discovery.server.ts`<br>`app/forum/actions.server.ts`<br>`app/routes/search-related.ts` | EXTERNAL |
| `db/forum-retrieval-source.ts` | `isRetrievalId` | 1 | `db/forum-retrieval-index.ts`<br>`db/forum-retrieval.ts` | EXTERNAL |
| `db/forum-retrieval-source.ts` | `validateRetrievalIds` | 1 | `db/forum-retrieval-index.ts` | EXTERNAL |
| `db/forum-retrieval-source.ts` | `readPublicRetrievalSources` | 0 | `db/forum-output-snapshot.ts`<br>`db/forum-retrieval-index.ts` | EXTERNAL |
| `db/forum-retrieval-source.ts` | `readStructureRetrievalIds` | 0 | `db/hyperdrive-forum.ts` | EXTERNAL |
| `db/forum-retrieval.ts` | `ForumRetrievalRequest` | 5 | `app/consultant/discovery.server.ts` | EXTERNAL |
| `db/forum-retrieval.ts` | `ForumRetrievalLexicalResult` | 5 | — | MODULE-LOCAL |
| `db/forum-retrieval.ts` | `FixtureSemanticLookup` | 2 | `db/forum-retrieval-index.ts`<br>`db/hyperdrive-forum.ts` | EXTERNAL |
| `db/forum-retrieval.ts` | `CurrentSemanticIdentity` | 1 | — | MODULE-LOCAL |
| `db/forum-retrieval.ts` | `ForumRetrievalSnapshot` | 1 | `db/forum-retrieval-index.ts` | EXTERNAL |
| `db/forum-retrieval.ts` | `ForumHybridDependencies` | 1 | — | MODULE-LOCAL |
| `db/forum-retrieval.ts` | `ForumHybridResult` | 3 | — | MODULE-LOCAL |
| `db/forum-retrieval.ts` | `ForumRetrievalService` | 0 | `app/forum/request-context.ts`<br>`db/hyperdrive-forum.ts` | EXTERNAL |
| `db/hyperdrive-consultant-admission.ts` | `createHyperdriveConsultantAdmission` | 0 | `workers/app.ts` | EXTERNAL |
| `db/hyperdrive-consultant-admission.ts` | `createHyperdriveConsultantSessionFreshness` | 0 | `workers/app.ts` | EXTERNAL |
| `db/hyperdrive-consultant-admission.ts` | `persistedConsultantSessionCurrent` | 1 | `db/forum-output-snapshot.ts` | EXTERNAL |
| `db/hyperdrive-forum.ts` | `createHyperdriveForumRetrieval` | 0 | `workers/app.ts` | EXTERNAL |
| `db/schema.ts` | `workersAiBudget` | 1 | — | MODULE-LOCAL — db/workers-ai-admission.ts + drizzle/0080_workers_ai_admission.sql |
| `db/schema.ts` | `workersAiAttempts` | 0 | — | RAW-SQL — db/workers-ai-admission.ts + drizzle/0080_workers_ai_admission.sql |
| `db/schema.ts` | `forumRetrievalIndex` | 0 | — | RAW-SQL — db/forum-retrieval-index.ts + drizzle/0079_forum_retrieval_index.sql |
| `db/user-measure-admin-forum.ts` | `applyForumAdministrativeRestrictions` | 1 | `db/forum-output-snapshot.ts` | EXTERNAL |
| `db/user-measure-admin-forum.ts` | `readForumAdministrativeRestriction` | 1 | `db/forum-output-snapshot.ts` | EXTERNAL |
| `db/user-measure-admin-forum.ts` | `createFreshForumAuthorization` | 0 | `workers/app.ts` | EXTERNAL |
| `db/user-measure-read.ts` | `readActiveUserMeasureRestrictions` | 1 | `db/forum-output-snapshot.ts` | EXTERNAL |
| `db/workers-ai-admission.ts` | `WorkersAiAdmissionStore` | 2 | — | MODULE-LOCAL |
| `db/workers-ai-admission.ts` | `createHyperdriveUserAiAdmission` | 0 | `app/consultant/workers-ai-account.server.ts`<br>`workers/user-ai.ts` | EXTERNAL |
| `workers/private-failure-response.ts` | `isConsultantPath` | 2 | `workers/app.ts` | EXTERNAL |
| `workers/private-failure-response.ts` | `isSearchRelatedPath` | 2 | `workers/app.ts` | EXTERNAL |
| `workers/private-failure-response.ts` | `protectAuthenticatedFrameworkData` | 0 | `workers/app.ts` | EXTERNAL |
| `workers/user-ai.ts` | `RequestUserAiFactory` | 1 | `workers/app.ts` | EXTERNAL |
| `workers/user-ai.ts` | `requestUserAiPresentationEnabled` | 0 | `workers/app.ts` | EXTERNAL |
| `workers/user-ai.ts` | `createRequestUserAi` | 0 | `workers/app.ts` | EXTERNAL |

## 2. Existing/integration surfaces changed by #403

| Surface | Producer | Production consumers checked on exact #403 | Compatibility/census result |
|---|---|---|---|
| `emailAuthClientActions` | `app/auth/auth-client.ts` | `app/auth/credential-view.tsx` | existing action object; success-notify behavior changed |
| `authClientActions` | `app/auth/auth-client.ts` | `app/auth/auth-controls.tsx`<br>`app/auth/credential-view.tsx`<br>`app/ui-preview/preview-app.tsx` | existing auth action object; sign-out success-notify behavior changed |
| `helpSolutionsCategoryAction` | `app/forum/actions.server.ts` | `app/routes/category.tsx` | re-exported as route action |
| `HelpSimilarQuestionsActionData` | `app/forum/mutations.server.ts` | `app/forum/actions.server.ts`<br>`app/forum/views.tsx` | DTO extended for related retrieval/session binding result |
| `requireForumPermission` | `app/forum/mutations.server.ts` | `app/forum/topic-move.server.ts`<br>`app/forum/actions.server.ts`<br>`app/routes/attention.tsx`<br>`app/forum/visibility-actions.server.ts` | third fresh flag defaults false; new Help path uses fresh=true |
| `SearchView` | `app/forum/views.tsx` | `app/routes/search.tsx`<br>`app/ui-preview/preview-app.tsx` | new hybridAdmission prop optional |
| `HelpSolutionsView` | `app/forum/views.tsx` | `app/routes/category.tsx`<br>`app/ui-preview/preview-app.tsx` | new consultantTagKeys prop optional; related state comes through existing actionData |
| `SectionView` | `app/forum/views.tsx` | `app/routes/section.tsx`<br>`app/ui-preview/preview-app.tsx` | new consultantTagKeys prop optional; AdminSectionView false-positive search hits excluded |
| `TopicView` | `app/forum/views.tsx` | `app/routes/topic.tsx`<br>`app/ui-preview/preview-app.tsx` | ConsultantEntry added internally; AdminTopicView false-positive search hits excluded |
| `canonicalEnglishCatalog + 47 new common keys` | `app/localization/catalog.ts` | `app/localization/sources.ts`<br>`app/localization/bundles.ts`<br>`app/localization/ui-translation-service.ts`<br>`db/owner-localization-monitoring.ts`<br>`changed User-AI UI/server key references` | generic namespace/descriptor consumers plus exact key consumers; fixed legacy keys unchanged |
| `reviewedCommonFingerprints` | `app/localization/manual-fingerprints.ts` | `app/localization/manual-packs.ts` | new key fingerprints enter manual pack through generic keyed projection |
| `russianCommonValues` | `app/localization/manual-values.ts` | `app/localization/manual-packs.ts` | new RU values enter manual pack |
| `hebrewCommonValues` | `app/localization/manual-values.ts` | `app/localization/manual-packs.ts` | new HE values enter manual pack |
| `default route registry` | `app/routes.ts` | `React Router route manifest/build` | new /search/related and /consultant route modules |
| `Category loader/view data` | `app/routes/category.tsx` | `CategoryRoute -> HelpSolutionsView/CategoryView` | new consultantTagKeys passed only on Help mode |
| `LocaleBoundary loader data` | `app/routes/locale-boundary.tsx` | LocaleBoundary -> ConsultantForumBoundary | new consultant identity observation/binding |
| `Search loader data` | `app/routes/search.tsx` | SearchRoute -> SearchView | hybridAdmission optional |
| `Section loader data` | `app/routes/section.tsx` | SectionRoute -> SectionView | consultantTagKeys optional |
| `ForumReader.readTags(limit?)` | `db/forum-repository.ts` | `app/routes/tags.tsx`<br>`app/consultant/dependencies.server.ts`<br>`db/hyperdrive-forum.ts adapter` | legacy no-arg call remains valid; Consultant bounded call uses limit |
| `DrizzleForumRepository database/reader contract` | `db/forum-repository.ts` | `db/hyperdrive-forum.ts`<br>`db/forum-service.ts` | constructor DB capability narrowed; production constructors provide compatible Drizzle DB |
| `createHyperdriveForumReader` | `db/hyperdrive-forum.ts` | `workers/app.ts` | existing Worker reader composition; readTags limit now forwarded |
| `withForumAdministrativeRestrictions` | `db/user-measure-admin-forum.ts` | `workers/app.ts` | same public wrapper, internal restriction projection extracted |
| `PostgresUserMeasureReader.activeRestrictions` | `db/user-measure-read.ts` | `db/hyperdrive-user-measures.ts -> app/measures/request-context.ts -> app/measures/presentation.server.ts` | same capability chain; SQL helper extracted |
| `createApplication` | `workers/app.ts` | `workers/app.ts default export` | new retrievalFixture/userAiFactory args optional/defaulted; named production callers none |
| `protectFrameworkFailure` | `workers/private-failure-response.ts` | `workers/app.ts` | existing private 5xx protection remains caller; new authenticated-data wrapper composed after it |
| `new Consultant CSS selectors` | `app/styles.css` | `app/consultant/panel.tsx` | 13 new consultant-* classes consumed by panel |
| `fullscreen editor CSS dependency` | `app/styles.css` | `app/forum/markdown-editor.tsx` | new selector depends on existing markdown-editor + is-fullscreen classes |

## 3. Localization new-key reverse consumers

Added common keys: **47**. Every new key has at least one frozen-branch production reference; generic catalog consumers are listed above. Semantic RU/HE/EN parity is point 11, not claimed here.

| Key | Production consumer(s) |
|---|---|
| `consultantSearchUnverified` | `app/consultant/panel.tsx` |
| `consultantReplayInProgress` | `app/consultant/panel.tsx` |
| `consultantReplayCompleted` | `app/consultant/panel.tsx` |
| `consultantClarifySubject` | `app/consultant/panel.tsx` |
| `consultantNoMatch` | `app/consultant/panel.tsx` |
| `consultantNoMatchBrowse` | `app/consultant/panel.tsx` |
| `retrievalNoTextMatches` | `app/forum/views.tsx` |
| `retrievalRelatedTopic` | `app/consultant/client.ts`<br>`app/consultant/discovery.server.ts`<br>`app/consultant/session-store.ts` |
| `retrievalMatchSemantic` | `app/forum/retrieval-presentation.ts` |
| `retrievalMatchBestAnswer` | `app/forum/retrieval-presentation.ts` |
| `retrievalMoreResults` | `app/consultant/panel.tsx` |
| `retrievalRelatedHeading` | `app/forum/retrieval-view.tsx` |
| `retrievalUnsolved` | `app/consultant/panel.tsx`<br>`app/forum/retrieval-view.tsx` |
| `retrievalSuggestedTitle` | `app/consultant/discovery.server.ts`<br>`app/consultant/panel.tsx` |
| `retrievalTitleReview` | `app/consultant/discovery.server.ts` |
| `retrievalSuggestedTag` | `app/consultant/discovery.server.ts` |
| `retrievalSuggestedSection` | `app/consultant/discovery.server.ts`<br>`app/consultant/placement.server.ts` |
| `consultantChanged` | `app/consultant/panel.tsx` |
| `consultantTitle` | `app/consultant/panel.tsx` |
| `consultantClose` | `app/consultant/panel.tsx` |
| `consultantFinish` | `app/consultant/panel.tsx` |
| `consultantGuestGate` | `app/consultant/panel.tsx` |
| `consultantIntro` | `app/consultant/panel.tsx` |
| `consultantContextNote` | `app/consultant/panel.tsx` |
| `consultantTurns` | `app/consultant/panel.tsx` |
| `consultantPending` | `app/consultant/panel.tsx` |
| `consultantInvalid` | `app/consultant/panel.tsx` |
| `consultantUnavailable` | `app/consultant/panel.tsx` |
| `consultantFallback` | `app/consultant/panel.tsx` |
| `consultantResult` | `app/consultant/panel.tsx` |
| `consultantQuestion` | `app/consultant/panel.tsx` |
| `consultantSend` | `app/consultant/panel.tsx` |
| `consultantFilters` | `app/consultant/navigation.server.ts` |
| `consultantReadBestAnswer` | `app/consultant/navigation.server.ts` |
| `consultantSaveTopic` | `app/consultant/navigation.server.ts` |
| `consultantTranslationHelp` | `app/consultant/navigation.server.ts` |
| `consultantSections` | `app/consultant/navigation.server.ts` |
| `consultantCategoryBrowse` | `app/consultant/navigation.server.ts`<br>`app/consultant/placement.server.ts` |
| `consultantPlacement` | `app/consultant/discovery.server.ts`<br>`app/consultant/navigation.server.ts`<br>`app/consultant/placement.server.ts` |
| `consultantTags` | `app/consultant/discovery.server.ts`<br>`app/consultant/navigation.server.ts` |
| `consultantAccount` | `app/consultant/navigation.server.ts` |
| `consultantPrivacy` | `app/consultant/navigation.server.ts` |
| `consultantProfile` | `app/consultant/navigation.server.ts` |
| `consultantWatch` | `app/consultant/navigation.server.ts` |
| `consultantReport` | `app/consultant/navigation.server.ts` |
| `consultantBestAnswer` | `app/consultant/navigation.server.ts` |
| `consultantOpenPage` | `app/consultant/navigation.server.ts`<br>`app/consultant/placement.server.ts` |

## 4. CSS selector reverse consumers

| Class participating in added CSS | Frozen-branch consumer(s) |
|---|---|
| `consultant-cards` | `app/consultant/panel.tsx` |
| `consultant-context-entry` | `app/consultant/panel.tsx` |
| `consultant-context-note` | `app/consultant/panel.tsx` |
| `consultant-intro` | `app/consultant/panel.tsx` |
| `consultant-launcher` | `app/consultant/panel.tsx` |
| `consultant-launcher-space` | `app/consultant/panel.tsx` |
| `consultant-links` | `app/consultant/panel.tsx` |
| `consultant-panel` | `app/consultant/panel.tsx` |
| `consultant-panel-body` | `app/consultant/panel.tsx` |
| `consultant-panel-content` | `app/consultant/panel.tsx` |
| `consultant-panel-header` | `app/consultant/panel.tsx` |
| `consultant-question-form` | `app/consultant/panel.tsx` |
| `consultant-turns` | `app/consultant/panel.tsx` |
| `is-fullscreen` | `app/forum/markdown-editor.tsx` (legacy class, confirmed by exact-head search) |
| `markdown-editor` | `app/forum/markdown-editor.tsx` (legacy class, confirmed by exact-head search) |

## 5. New schema-field consumers

### `workers_ai_budget`

Runtime reader/writer: `db/workers-ai-admission.ts`. Definition/invalidation/DDL consumer: `drizzle/0080_workers_ai_admission.sql`. Every field below was mechanically confirmed present in both the runtime SQL and migration SQL.

- `account_key`
- `identity_key_proof`
- `window_start`
- `reserved`
- `interactive`
- `backfill`
- `calls`
- `ai_calls`
- `turns`

### `workers_ai_attempts`

Runtime reader/writer: `db/workers-ai-admission.ts`. Definition/invalidation/DDL consumer: `drizzle/0080_workers_ai_admission.sql`. Every field below was mechanically confirmed present in both the runtime SQL and migration SQL.

- `account_key`
- `occurrence_key`
- `owner_token`
- `subject_key`
- `consultation_key`
- `turn_key`
- `document_key`
- `purpose`
- `micro_neurons`
- `created_at`
- `expires_at`
- `completed_at`
- `finish_requested_at`
- `dispatch_started_at`

### `forum_retrieval_index`

Runtime reader/writer: `db/forum-retrieval-index.ts`. Definition/invalidation/DDL consumer: `drizzle/0079_forum_retrieval_index.sql`. Every field below was mechanically confirmed present in both the runtime SQL and migration SQL.

- `topic_id`
- `source_generation`
- `status`
- `attempts`
- `next_eligible_at`
- `lease_token`
- `lease_expires_at`
- `work_model_id`
- `work_projection_version`
- `indexed_generation`
- `model_id`
- `projection_version`
- `source_signature`
- `input_digest`
- `embedding`
- `updated_at`

## 6. Internal/private declarations

Module-private helpers cannot have cross-file consumers by TypeScript module scope. Their in-module callers and state/effect ordering were traced during point 6 full-file control-flow review. Point 7 does not relabel those private helpers as external contracts.

## Census totals

- production files in point-6 set: 55
- new exported surfaces: 196
- existing/integration changed surfaces explicitly checked: 27
- new localization keys: 47
- added-CSS participating classes: 15
- schema fields: 39
- unmapped new-export rows: 0
- unmapped localization keys: 0
- unmapped CSS classes: 0



## 7. Cross-boundary DTO producer/consumer chains

These chains cover structural DTO flow in addition to named-import census. A structural producer/consumer is recorded even when the consumer does not import the DTO type name.

| Contract | Producer(s) | Transport / boundary | Production consumer(s) / storage |
|---|---|---|---|
| `ConsultantRequest` | `app/consultant/session-store.ts` `prepare()` creates the bounded request from current in-tab consultation/page/draft | `app/consultant/client.ts` serializes JSON to `/consultant`; `app/consultant/input.server.ts` parses/validates the HTTP body | `app/routes/consultant.ts` dispatches to `navigateConsultant` / `explainCurrentTopic`; discovery/placement/grounded helpers consume the bounded page/question. The store keeps only bounded in-tab turns/page/pending state. |
| `ConsultantResult` / `ConsultantCard` / `ConsultantAnswer` | navigation/discovery/placement/grounded server modules and `app/routes/consultant.ts` assemble the response after currentness/output-boundary checks | private/no-store JSON response | `app/consultant/client.ts` strictly decodes catalog version, IDs, card shape, evidence, canonical hrefs and grounded sources; `panel.tsx` passes the decoded result to `session-store.append()` and renders only accepted state. |
| `ConsultantIdentityObservation` | `app/routes/locale-boundary.tsx` loader structurally emits `{ binding, observation }` from canonical session binding plus a new observation UUID | React Router loader data | `LocaleBoundary` passes it to `ConsultantForumBoundary`; `panel.tsx` compares binding/observation with loader/header actor state and invalidates/suspends the in-tab store on change. |
| `SearchRelatedAdmission` | `app/routes/search.tsx` loader constructs `{ actorId, binding }` only for signed-in bounded valid Search queries | Search loader data | `SearchView` passes it to `SearchRelatedResults`; `retrieval-view.tsx` rechecks header actor, locale-boundary actor/binding/observation and then POSTs a correlated private request. |
| `SearchRelatedResponse` + `PublicRetrievalCard` | `app/routes/search-related.ts` builds current server cards and emits `{ query, cards }`; Help action builds the same public card shape inside `HelpSimilarQuestionsActionData.related` | private/no-store Search resource JSON; Help action data | Search: `decodeSearchRelated()` performs structural/card/link/evidence validation before `SearchRelatedResults` renders. Help: `useHelpRelatedFence` correlates requestId/actor/binding/locale/observation before `RelatedTopicCards` renders. |
| `PublicRetrievalSource` | `db/forum-retrieval-source.ts` reads bounded canonical current public source/structure data | DB snapshot / repository service boundary | `db/forum-retrieval.ts` hydration/ranking, `db/forum-retrieval-index.ts` read/index document logic, `db/forum-output-snapshot.ts` final publicSources, `app/consultant/discovery.server.ts` current navigation evidence and grounded explanation current-source validation. |
| `ProviderReservation` | `WorkersAiProvider.call()` computes account/occurrence/owner/turn/document/purpose/cost fields | `UserAiAdmission.reserve()` | `db/workers-ai-admission.ts` validates and transactionally records the reservation against `workers_ai_budget` / `workers_ai_attempts`. |
| `UserAiAdmission` / `UserAiTurnState` | `db/workers-ai-admission.ts` implements `observeTurn/beginTurn/endTurn/reserve/startDispatch/complete` | request-local admission capability | `WorkersAiProvider` observes/begins/closes turns and reserves/arms/settles physical inference; `app/routes/consultant.ts` sees replay state through the provider and closes the request-side turn. |
| `UserAiSourceProof` / `UserAiEgressRequirements` | query/document/generation callers supply source proof; provider accumulates disclosure/topic-create requirements | `WorkersAiProvider.call()` invokes the injected final egress fence immediately after durable dispatch authorization and before binding.run | `workers/user-ai.ts` injects `requestUserAiEgressFence`; `dependencies.server.ts` executes one fresh `ForumOutputBoundary` snapshot and rechecks disclosure, topic-create restriction and caller proof. |

## 8. Database reader / writer / cleanup chains

### Workers AI admission tables

`workers_ai_budget` and `workers_ai_attempts` are not passive schema-only additions. Their runtime reader/writer is `db/workers-ai-admission.ts`:

- account lock/day window initialization and reset: private `account(...)`;
- stale provably-undispatched recovery: `recoverUndispatched(...)`;
- replay/current turn read: `turnState(...)`, public `observeTurn(...)`;
- turn writer lifecycle: `beginTurn(...)` -> `endTurn(...)` / `finishTurn(...)`;
- inference reservation: `reserve(ProviderReservation)`;
- physical-dispatch authority CAS: `startDispatch(...)`;
- settlement/reconciliation: `complete(...)`;
- bounded removal of expired **completed** attempt rows: public `WorkersAiAdmissionStore.cleanup(limit)`; unresolved rows are excluded by its SQL predicate.

The request-local production adapter `createHyperdriveUserAiAdmission(...)` opens the DB connection per operation and exposes `observeTurn/beginTurn/endTurn/reserve/startDispatch/complete` to `WorkersAiProvider`. It does **not** expose `cleanup(limit)`. Exact-head consumer census finds `WorkersAiAdmissionStore.cleanup` calls only in database tests; no production cleanup caller exists on this frozen head. This is a factual reverse-consumer result, not a defect/non-defect verdict. DDL/constraints/indexes are in `drizzle/0080_workers_ai_admission.sql`.

### Forum retrieval index table

`forum_retrieval_index` has two distinct consumer classes:

1. **Production read-side consumers:** exported `readForumRetrievalSnapshot(...)` and `createForumFixtureSemanticLookup(...)` are imported by `db/hyperdrive-forum.ts`, which injects them into `ForumRetrievalService`. This is the runtime Search/Help/Consultant semantic read path when a query fixture/provider is present.
2. **Writer/maintenance class:** exported `ForumRetrievalIndex` owns `backfill`, `claim`, `prepare`, `complete`, `fail/deferAdmission`, `drainOne`, `readCurrent`, `cleanup`, and `reconcile`. Exact-head consumer census found no production importer of this class. Its consumers are database/browser test/fixture code only on this frozen head. This is recorded as a factual no-production-caller result, not a defect/non-defect verdict.

Canonical source mutations still have a production write-side invalidation consumer in migration `0079_forum_retrieval_index.sql`: triggers on `forum_topics`, `forum_posts`, and `forum_topic_tags` call `invalidate_forum_retrieval_source()`, advancing/resetting derived index state in the same DB mutation lifecycle. DDL/constraints/indexes and the invalidation function/triggers are therefore part of the reverse-consumer chain even without a production `ForumRetrievalIndex` maintenance caller.

## 9. Production runtime composition / callers

- `workers/app.ts` creates the canonical Hyperdrive Forum reader, retrieval admission/session-freshness functions, fresh authorization, final `ForumOutputBoundary`, Consultant dependencies, presentation gate, request-scoped User-AI provider, and request-scoped `ForumRetrievalService`.
- `workers/user-ai.ts` creates `WorkersAiProvider` only for admitted signed-in POST requests with approved config, wiring `createHyperdriveUserAiAdmission`, fresh session/disclosure checks and the final egress fence.
- `db/hyperdrive-forum.ts` creates `ForumRetrievalService` with canonical lexical readers and, only when an explicit retrieval query provider is supplied, semantic lookup/snapshot capabilities.
- Resource routes `app/routes/consultant.ts` and `app/routes/search-related.ts`, plus Help action in `app/forum/actions.server.ts`, consume those request-scoped capabilities; ordinary Search loader remains the lexical producer.

## 10. Explicit no-production-consumer verification

The three `NO-PRODUCTION-CONSUMER` export rows were rechecked individually on exact #403:

1. `app/consultant/session-store.ts::ConsultantStore` — no production import. `panel.tsx` imports/uses `createConsultantStore()` and relies on inferred return type; the exported alias itself is unused by production.
2. `app/consultant/workers-ai-account.server.ts::createAccountTranslationProvider` — no production caller on the frozen head; the only non-declaration changed-file consumer is `tests/database/user-ai-u6-account.test.ts`.
3. `db/forum-retrieval-index.ts::ForumRetrievalIndex` — no production importer; changed-file consumers are database/browser test/fixture code. The same module's separate read-side exports are production-consumed by `db/hyperdrive-forum.ts`.

Absence of a production consumer is not classified here as a defect or non-defect.

## Point-7 closure self-check

The point-7 checklist is evaluated against the original plan, not against TypeScript/CI:

- changed exported production surfaces: 196 unique producer+surface tuples, duplicates 0;
- explicit existing/integration changed surfaces: 27;
- unchanged legacy reverse consumers checked on exact #403, with current-main production drift proven zero from merge-base;
- cross-boundary route/DTO client parsing, rendering and in-tab storage chains recorded above;
- DB fields: 39/39 present in both runtime SQL consumers and migration definitions;
- DB reader/writer/cleanup/invalidation chains recorded above;
- runtime composition/callers recorded above;
- localization keys: 47/47 production-mapped;
- CSS classes participating in added selectors: 15/15 mapped, including legacy `markdown-editor` / `is-fullscreen`;
- explicit no-production-consumer rows: 3/3 rechecked and retained as facts;
- compile/CI status was not used as proof for any census row.
