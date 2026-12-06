# R8 — Capability/context inventory

Implementation PR: **#373**  
Exact implementation head: **`9206ffe586479c1149f4409e4222490507a78136`**  
Current main baseline: **`a990bff7d1f41933733c8d6cbcee2d66f7286b6d`**

## Verdict

**R8 COMPLETE / PASS — no new current-task capability/context defect confirmed.**

This block was checked fresh from current `main`, current production request-context modules and exact #373 source. Previous B1–B13 material was not used as evidence.

Coordinator CI/Chromium was **not executed**. Existing tests were inspected as source only.

## 1. Fresh production request-context census

The current application defines **44 React Router request-scoped contexts**.

### Worker/Auth/preview-explicit contexts

The current Worker registers 38 contexts. `initializeAuthContext` registers 2 more. #373 additionally binds 2 preview-required localization support contexts because generation is enabled in preview.

That gives **42 explicit/support preview bindings**:

- Forum: `forumReaderContext`, `forumWriterContext`, `forumAttachmentStoreContext`, `privateAttachmentBucketContext`;
- Auth/mail: `authRuntimeContext`, `authSessionContext`, `authMailRuntimeContext`;
- Authorization/Admin: `authorizationContext`, `authorizationOwnerContext`, `adminForumContext`, `adminUsersContext`, `adminHistoryContext`, `forumStructureReaderContext`, `forumStructureWriterContext`, `topicMoveWriterContext`, `hiddenQueueContext`, `userMeasureContext`;
- Settings: `registrationSettingsContext`, `userLocaleWriterContext`, `userPrivacyContext`;
- Complaints: `complaintSubmissionContext`, `complaintQueueContext`, `complaintReviewContext`, `complaintAppealContext`;
- Localization: `registryLoaderContext`, `uiTranslationStoreContext`, `contentTranslationPresentationContext`, `contentGenerationAdmissionContext`, `contentGenerationActionContext`, plus preview-required `contentGenerationStatusReaderContext` and `uiGenerationPolicyContext`;
- Owner: `ownerSystemMonitoringContext`, `ownerSa02MonitoringContext`, `ownerNativeMonitoringContext`, `ownerDataMonitoringContext`, `ownerFilesMonitoringContext`, `ownerLocalizationMonitoringContext`, `ownerIntegrationsMonitoringContext`, `ownerOverviewMonitoringContext`, `ownerProfileContext`, `ownerAccountLifecycleContext`;
- Observability: `requestAttemptCollectorContext`.

Fresh source parsing of actual #373 registrations found:
- 38 unique registrations in `app/ui-preview/p2/session-context.ts`;
- 2 in `app/ui-preview/p2/public-read-context.ts`;
- 2 in production `app/auth/session-context.ts`.

No required Worker/Auth/support binding was missing.

### Two additional production-owned contexts

The remaining two of the 44 current request contexts are not missing preview adapters:

1. `localeContext` has no default and is set by the **real production `locale-boundary` middleware** after actual fixture-registry resolution. Preview runs that same route/middleware path.
2. `administrativeRoutingContext` is deliberately optional in current production. `administrativeRoutingForRequest()` resolves null to `defaultAdministrativeRouting`, and the React `AdministrativeRoutingProvider` has the same current product default. The current preview uses the production default topology rather than inventing another routing adapter.

These are therefore product-owned composition behavior, not omitted infrastructure capabilities.

## 2. No silent preview defaults

Current production contexts with defaults were inspected separately.

- `authSessionContext = null`: represents Guest, not successful authentication.
- `authorizationOwnerContext = undefined`: grants no Owner authority; #373 explicitly binds the exact fixture Owner.
- `privateAttachmentBucketContext = null`: `attachmentBucketForRequest()` throws `AttachmentBucketUnavailableError`; #373 explicitly binds a bucket or deliberate unavailable scenario.
- `uiGenerationPolicyContext = null`: explicit production meaning is no machine policy; #373 explicitly sets it.
- `contentGenerationActionContext = disabled`: production default is disabled; #373 explicitly replaces it with the selected typed scenario.
- `contentGenerationAdmissionContext = null`: production helper fails closed with `ContentGenerationPlanningUnavailableError`; #373 explicitly supplies admission.
- `requestAttemptCollectorContext = null`: optional telemetry absence; #373 supplies the real collector over a local typed sink.
- `administrativeRoutingContext = null`: intentional product routing default, as described above.

No preview-required capability was found to succeed merely because a context default existed.

## 3. Forum reader/writer parity

The current production `ForumReader` interface has **44 methods**.

The exact #373 adapter supplies:
- 31 ordinary/public/personal reader methods from `createP2ForumReader`;
- 13 Help reader methods from `createP2HelpReader`.

Combined result: **44/44 current ForumReader methods**.

The current production `ForumWriter` interface has **30 methods**.

The exact #373 adapter supplies:
- 13 direct writer methods from `createP2ForumWriter`;
- 17 additional Help/moderation/correction/visibility methods from the typed `OtherWriter = Omit<ForumWriter,...>` adapter.

Combined result: **30/30 current ForumWriter methods**.

Both reader and writer use the same controller-local `P2ForumState`, attachment state, identities and revisions. Writer mutations required by connected UI flows are therefore visible to subsequent readers without a second screen-specific store.

No generic success writer or disconnected reader/writer pair was found.

## 4. Auth and account-security capability

`P2AuthRuntime extends AuthRuntime` and supplies the current:
- `getSession`;
- `handle`;
- `security` runtime.

The security adapter returns the production `AccountSecurityRuntime` interface and validates selected session/account identity. Standalone write seams without the controller-owned mutation state fail closed with `P2AccountSecurityWriteNotConfiguredError`.

Auth HTTP composition checks account lifecycle, credentials and Google simulation, then handles known local Better Auth endpoints. An unconfigured method/path reaches `P2AuthEndpointNotConfiguredError`; it does **not** return a universal success response.

Provider outcome is selected by a trusted preview scenario, not a request form/header. Incoming Cookie/Authorization/preview-like headers do not select actor identity.

No missing current Auth capability or universal Auth success was confirmed.

## 5. Authorization capability

The production `AuthorizationManagementCapability` contains twelve management methods in addition to inherited `forUser`.

Current application consumers use:
- `forUser`;
- `readManagementState`;
- `readUserManagementState`;
- six mutation methods: create/rename role, replace grants, delete role, assign role, set override.

#373 configures exactly these current application operations over one shared RBAC state and production `AuthorizationCommandService` validation. Writes additionally require:
- trusted current request actor;
- active account;
- exact bound Owner policy;
- fresh effective `access.authorization.manage`.

The wider production interface also retains `listRoles`, `readRole`, `listUsers`, `resolveUser`. Fresh current-app search found no application route/component consumer of these four methods. #373 deliberately does not fabricate them: its Proxy throws `P2AuthorizationManagementNotConfiguredError` on any unconfigured property.

This is **not a current defect**: PLAN requires needed methods to work and newly required/unknown capability use to fail clearly rather than silently succeed. If current product code begins consuming one of these four methods, the preview fails loud instead of drifting.

## 6. Admin / structure / visibility

The preview source imports and assigns the exact production interfaces:

- `AdminForumReader`;
- `AdminUsersReader`;
- `AdminHistoryReader`;
- `ForumStructureReader`;
- `StructureWriter`;
- `TopicMoveWriter`;
- `HiddenQueueReader`.

All share the same forum/authorization state. Read admission derives current effective permissions. Structure/topic writes use current actor admission, permission checks, versions and history. Unknown destination kinds and reorder directions throw typed validation errors.

The hidden queue uses the same visibility state/history and requires visibility permission, with additional history permission where applicable.

No screen-specific Admin success object or disconnected structure state was found.

## 7. Settings

The preview explicitly constructs the current typed interfaces:

- `RegistrationSettingsCapability`;
- `UserLocaleWriter`;
- `UserPrivacyCapability`.

They are request-bound to the current controller actor. Registration mutation requires exact Owner and expected version. Locale and privacy require the current own active account. Privacy updates share the same presence projection used by public reads.

No broad-any signature or generic settings acknowledgement replaces a required current operation.

PLAN explicitly permits a normal product success for valid no-op writes; this is not a universal success adapter.

## 8. Complaints and measures

Complaint preview composition uses the production `ComplaintsService` over a typed `ComplaintsRepositoryPort`, then exports exact:
- `ComplaintSubmission`;
- `ComplaintQueue`;
- `ComplaintReview`;
- `ComplaintAppeal`.

Each request capability is tied to current actor admission and shared case/report/evidence/decision/appeal state.

Fault selection is typed as an **operation**, not a UI control:
- submit;
- settings;
- priority;
- activity;
- note;
- decision;
- appeal;
- resolve.

Only the matching operation receives the configured conflict/unavailable/rate outcome.

Measures export the exact `UserMeasureCapability` and reuse the production `UserMeasuresService` command validation. Reads and writes share one measure/appeal state and the same authorization/restriction callbacks used by forum/admin capabilities.

No complaint/measure generic success or button-name fault was found.

## 9. Attachments

The preview explicitly implements the current:
- `PrivateAttachmentBucket`;
- `ForumAttachmentStore`.

Bucket and store share one attachment state/journal/bytes/reference graph.

Current fault/delay behavior is infrastructure-operation based:
- bucket unavailable → bucket binding is null and production helper fails unavailable;
- storage unavailable → affected store admission/read operations throw the storage error;
- delayed upload → delay is inside upload admission, coupled to the request `AbortSignal`.

The scenario does not manufacture route actionData or click handlers.

No broad-any attachment capability or independent second store was found.

## 10. Localization

The current preview binds:
- real registry loader seam;
- typed `RuntimeUiTranslationStore`;
- real `ContentTranslationPresentationService`;
- typed `ContentGenerationAdmission`;
- typed `ContentGenerationActionCapability`;
- typed `ContentGenerationStatusReader`.

Generation validates the current revision, registry, locale eligibility and content before returning a typed result. Unknown/mismatched content types fail. Scenario outcomes are explicit storage/planning/budget/status/admission conditions, not button-specific success.

The production `localeContext` continues to be populated by real route middleware.

No missing current localization capability was confirmed.

## 11. Owner and observability

All current Owner contexts are backed by the current production interfaces:

- `OwnerSystemMonitoring`;
- `OwnerSa02Monitoring`;
- `OwnerNativeMonitoring`;
- `OwnerDataMonitoring`;
- `OwnerFilesMonitoring`;
- `OwnerLocalizationMonitoring`;
- `OwnerIntegrationsMonitoring`;
- `OwnerOverviewMonitoring`;
- `OwnerUserProfileReader & OwnerUserHistoryReader`;
- `OwnerAccountLifecycleCommand`.

External PostgreSQL/R2/provider/runtime facts that cannot exist in browser preview are represented as unavailable/unchecked, not fabricated healthy integrations.

Observability uses the real `RequestAttemptCollector` over a typed local `AttemptTelemetryWriter`. It records only bounded per-request synthetic diagnostics, fails after close, and does not pretend to be retained production telemetry.

No generic Owner/observability success adapter was confirmed.

## 12. Broad-any / unsafe signature audit

All 34 non-test runtime files under `app/ui-preview/p2/` were included in the source census.

No runtime capability adapter uses TypeScript `any`, `as never`, or `as unknown as`.

`unknown` / `Record<string, unknown>` appears at HTTP JSON parsing boundaries and is followed by validation. Literal `"any"` in forum moderation code is a domain scope value, not the TypeScript `any` type.

No broad-any adapter was confirmed.

## 13. Scenario/fault profile audit

P3 exposes a finite trusted scenario map. Unknown actor/scenario fails at bootstrap.

Current scenarios select infrastructure/domain outcomes:
- empty/measures fixture overlays;
- Google provider result;
- mail transport result;
- attachment bucket/storage/delay;
- publication conflict/representative reply notice;
- complaint operation fault;
- registry/UI/content/generation/admission faults.

The controller selects the scenario; product buttons/forms do not directly choose their own outcome.

The underlying fault models are operation/capability keyed. No fake button success path was found.

## 14. Current-Stage / future-scope classification

The current SoT remains the standalone UI/UX product pass. Stage 6 external integration is paused/future.

Therefore the following are **not R8 defects**:
- no real Neon/Hyperdrive DB;
- no real R2;
- no real Google provider call/token;
- no real mail provider delivery;
- no real translation provider/Queue;
- Owner monitoring external dependencies shown unavailable;
- no durable cross-controller storage.

R8 checks the current application contracts and typed preview substitutions, not Stage 6 infrastructure acceptance.

## 15. Same-class reverse audit

Freshly checked classes:

| Class | Result |
|---|---|
| all current request-context definitions | 44 found |
| explicit/support preview bindings | 42 present |
| production-owned locale middleware context | present through real middleware |
| intentional production admin-routing default | confirmed |
| Worker registration anti-drift | exact 38-context inventory |
| Auth initialization contexts | exact 2 |
| preview-only required localization support | exact 2 |
| ForumReader contract | 44/44 |
| ForumWriter contract | 30/30 |
| AuthRuntime/security | typed/current |
| current authorization consumers | configured |
| unsupported authorization methods | fail-loud, no current consumer |
| Admin/structure/visibility | typed/shared |
| Settings | typed/request-bound |
| Complaints | typed/operation-bound faults |
| Measures | typed/shared |
| Attachments | typed/shared/operation-bound faults |
| Localization | typed/current |
| Owner | typed/current |
| Observability | real collector + typed local sink |
| broad-any runtime adapters | none |
| universal success adapters | none confirmed |
| silent preview-required default | none confirmed |
| unrelated current-Stage findings | 0 |
| future-only items requiring correction | 0 |
| new current-task findings | **0** |

## 16. Closure

R8 source scope is complete on exact #373 head **`9206ffe586479c1149f4409e4222490507a78136`**.

Block verdict: **PASS**.

The current open finding set from the new full review remains:
- R4-F01;
- R5-F01;
- R5-F02;
- R6-F01.

No correction handoff is authorized before R18.

**STOP before R9.**
