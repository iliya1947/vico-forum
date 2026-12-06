Этот файл хранит начало аудита R8: полный census исходных capabilities/context bindings.

# R8 — полный source census

Exact #373 `9206ffe586479c1149f4409e4222490507a78136`. Сопоставить каждый настоящий context/capability в workers/app.ts и auth initialization с P3 binding, включая scoped reader/writer, permissions, optional/missing handling, Owner and observability. Отличить настоящий route/service от context test double, unknown method/registration fail closed, убедиться в полной инвентаризации. Начать с независимой переписи ключей; старые результаты не засчитывать. CI/acceptance не запускать.

## Свежий census деклараций и регистраций

Из read-only Git tree exact #373 без выполнения кода: Worker `applicationFetch` регистрирует 38 уникальных ключей, shared initializeAuthContext добавляет 2, shared locale middleware — 1 внутри locale tree. Production effective set = **41**. Preview uses те же 41 плюс две deliberate support entries: enabled fixture generation требует status reader, UI generation policy явно disabled/null. Отдельный administrativeRoutingContext остаётся optional/default в обоих entrypoints (`request-context.ts:5–7` canonical defaults). **44 декларации, 43 effective preview keys, 0 пропущенных production bindings**. P2 unit inventory проверяет scope Worker/Auth (40), поэтому не сломанный key. Само наличие ключа не доказывает capability/method parity.

| Context | Actual production assignment | Actual preview assignment |
|---|---|---|
| `adminForumContext` | workers/app.ts:153 | app/ui-preview/p2/session-context.ts:897 |
| `adminHistoryContext` | workers/app.ts:155 | app/ui-preview/p2/session-context.ts:899 |
| `adminUsersContext` | workers/app.ts:154 | app/ui-preview/p2/session-context.ts:898 |
| `administrativeRoutingContext` | — | — |
| `authMailRuntimeContext` | workers/app.ts:101 | app/ui-preview/p2/session-context.ts:856 |
| `authRuntimeContext` | app/auth/session-context.ts:35 | app/auth/session-context.ts:35 |
| `authSessionContext` | app/auth/session-context.ts:37,41 | app/auth/session-context.ts:37,41 |
| `authorizationContext` | workers/app.ts:173 | app/ui-preview/p2/session-context.ts:867 |
| `authorizationOwnerContext` | workers/app.ts:156 | app/ui-preview/p2/session-context.ts:846 |
| `complaintAppealContext` | workers/app.ts:182 | app/ui-preview/p2/session-context.ts:909 |
| `complaintQueueContext` | workers/app.ts:180 | app/ui-preview/p2/session-context.ts:907 |
| `complaintReviewContext` | workers/app.ts:181 | app/ui-preview/p2/session-context.ts:908 |
| `complaintSubmissionContext` | workers/app.ts:179 | app/ui-preview/p2/session-context.ts:906 |
| `contentGenerationActionContext` | workers/app.ts:184 | app/ui-preview/p2/session-context.ts:883 |
| `contentGenerationAdmissionContext` | workers/app.ts:183 | app/ui-preview/p2/session-context.ts:882 |
| `contentGenerationStatusReaderContext` | — | app/ui-preview/p2/session-context.ts:895 |
| `contentTranslationPresentationContext` | workers/app.ts:147 | app/ui-preview/p2/session-context.ts:881 |
| `forumAttachmentStoreContext` | workers/app.ts:141 | app/ui-preview/p2/session-context.ts:918 |
| `forumReaderContext` | workers/app.ts:139 | app/ui-preview/p2/public-read-context.ts:266 |
| `forumStructureReaderContext` | workers/app.ts:174 | app/ui-preview/p2/session-context.ts:900 |
| `forumStructureWriterContext` | workers/app.ts:175 | app/ui-preview/p2/session-context.ts:901 |
| `forumWriterContext` | workers/app.ts:140 | app/ui-preview/p2/session-context.ts:915 |
| `hiddenQueueContext` | workers/app.ts:177 | app/ui-preview/p2/session-context.ts:903 |
| `localeContext` | app/routes/locale-boundary.tsx:60 | app/routes/locale-boundary.tsx:60 |
| `ownerAccountLifecycleContext` | workers/app.ts:168 | app/ui-preview/p2/session-context.ts:872 |
| `ownerDataMonitoringContext` | workers/app.ts:164 | app/ui-preview/p2/session-context.ts:852 |
| `ownerFilesMonitoringContext` | workers/app.ts:165 | app/ui-preview/p2/session-context.ts:850 |
| `ownerIntegrationsMonitoringContext` | workers/app.ts:190 | app/ui-preview/p2/session-context.ts:890 |
| `ownerLocalizationMonitoringContext` | workers/app.ts:166 | app/ui-preview/p2/session-context.ts:851 |
| `ownerNativeMonitoringContext` | workers/app.ts:163 | app/ui-preview/p2/session-context.ts:849 |
| `ownerOverviewMonitoringContext` | workers/app.ts:191 | app/ui-preview/p2/session-context.ts:891 |
| `ownerProfileContext` | workers/app.ts:167 | app/ui-preview/p2/session-context.ts:871 |
| `ownerSa02MonitoringContext` | workers/app.ts:162 | app/ui-preview/p2/session-context.ts:848 |
| `ownerSystemMonitoringContext` | workers/app.ts:161 | app/ui-preview/p2/session-context.ts:847 |
| `privateAttachmentBucketContext` | workers/app.ts:143 | app/ui-preview/p2/session-context.ts:939 |
| `registrationSettingsContext` | workers/app.ts:157 | app/ui-preview/p2/session-context.ts:912 |
| `registryLoaderContext` | workers/app.ts:145 | app/ui-preview/p2/public-read-context.ts:267 |
| `requestAttemptCollectorContext` | workers/app.ts:109 | app/ui-preview/p2/session-context.ts:854 |
| `topicMoveWriterContext` | workers/app.ts:176 | app/ui-preview/p2/session-context.ts:902 |
| `uiGenerationPolicyContext` | — | app/ui-preview/p2/session-context.ts:880 |
| `uiTranslationStoreContext` | workers/app.ts:146 | app/ui-preview/p2/session-context.ts:879 |
| `userLocaleWriterContext` | workers/app.ts:158 | app/ui-preview/p2/session-context.ts:913 |
| `userMeasureContext` | workers/app.ts:178 | app/ui-preview/p2/session-context.ts:904 |
| `userPrivacyContext` | workers/app.ts:159 | app/ui-preview/p2/session-context.ts:914 |

Остаток: сверить actual adapter methods, unknown/missing/default and guarded reader/writer/fault behavior по всем группам. In-memory fixture не должна маскировать отсутствующий capability или выдавать недоступный provider за success. R9 не начат.
