# Изменённые/новые export-кандидаты 2/2

Текст декларации или ссылка на локально изменённую декларацию. Не доказательство изменения поведения. У export-only открытия прежнего внутреннего символа фиксируется `direct`, см. base-anchor.

| Symbol | Class | Base | #399 |
|---|---|---|---|
| `forumComplaintNotes` | `via forumComplaintCases` | `db/schema.ts:1854` | `db/schema.ts:1856` |
| `forumComplaintAppeals` | `via forumComplaintDecisions` | `db/schema.ts:1866` | `db/schema.ts:1868` |
| `forumComplaintEvents` | `via forumComplaintCases` | `db/schema.ts:1892` | `db/schema.ts:1894` |
| `forumComplaintEvidenceAttachments` | `via forumComplaintTargets` | `db/schema.ts:1919` | `db/schema.ts:1921` |
| `forumComplaintActivity` | `via forumComplaintCases` | `db/schema.ts:2125` | `db/schema.ts:2127` |
| `oauthClient` | `added` | — | `db/schema.ts:2247` |
| `oauthResource` | `added` | — | `db/schema.ts:2288` |
| `oauthClientResource` | `added` | — | `db/schema.ts:2306` |
| `oauthRefreshToken` | `added` | — | `db/schema.ts:2318` |
| `oauthAccessToken` | `added` | — | `db/schema.ts:2344` |
| `oauthConsent` | `added` | — | `db/schema.ts:2368` |
| `oauthClientAssertion` | `added` | — | `db/schema.ts:2383` |
| `forumControlGrant` | `added` | — | `db/schema.ts:2388` |
| `forumControlRequest` | `added` | — | `db/schema.ts:2406` |
| `forumControlBudget` | `added` | — | `db/schema.ts:2445` |
| `applyTopicMove` | `added` | — | `db/topic-move.ts:92` |
| `TopicMovePreparation` | `added` | — | `db/topic-move.ts:25` |
| `AppliedTopicMove` | `added` | — | `db/topic-move.ts:36` |
| `PostgresTopicMoveWriter` | `direct` | `db/topic-move.ts:43` | `db/topic-move.ts:62` |
| `PostgresUserMeasureReader` | `direct` | `db/user-measure-read.ts:83` | `db/user-measure-read.ts:96` |
| `assertUserMeasureVersionCanAdvance` | `added` | — | `db/user-measures.ts:551` |
| `userMeasureChangeNeeded` | `added` | — | `db/user-measures.ts:554` |
| `assertFutureUserMeasureExpiry` | `added` | — | `db/user-measures.ts:562` |
| `normalizeUserMeasureExpiry` | `added` | — | `db/user-measures.ts:620` |
| `UserMeasuresService` | `direct` | `db/user-measures.ts:84` | `db/user-measures.ts:85` |
| `PostgresUserMeasuresRepository` | `direct` | `db/user-measures.ts:162` | `db/user-measures.ts:163` |
| `createApplication` | `direct` | `workers/app.ts:215` | `workers/app.ts:216` |
| `default` | `via createApplication` | `workers/app.ts:244` | `workers/app.ts:251` |
