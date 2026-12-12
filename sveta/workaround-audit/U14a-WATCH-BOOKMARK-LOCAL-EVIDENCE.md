# U14a — Watch and Bookmark: normal local acceptance slice

Pin 00519eb6b26eee4fe212185142b5db96ca57b0f4. Isolated clone of U09 normal fixture, PGlite PostgreSQL 17.5. Actual topicAction, ForumService, Drizzle repository and persisted readers. Synthetic request session and adapter, not real auth/router transport or production.

- Bookmark add / repeat add returned the intended actor, topic and state; the personal reader kept one row and an identical saved timestamp. Different seeded account had no item. Remove and repeat remove left no row.
- Watch on / repeat on left one row; another account stayed unwatched. Off and repeat off yielded off.
- All typed success results carried private, no-store. No new defect in the exercised cases.

Harness .audit-home/check-u14a.mts and check-u14a.jsonl. Remaining: hydrated fetcher/native form and actual reload, notification fanout and timing, hidden-source bookmark handling, full pagination, auth and concurrency. No changes to tracked product code, schema, CI or deployed services.
