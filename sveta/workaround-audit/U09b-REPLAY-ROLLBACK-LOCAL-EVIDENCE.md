# U09b — повтор публикации и локальный rollback

Pin `00519eb6b26eee4fe212185142b5db96ca57b0f4`; same actual action/service/repository harness as U09a. Isolated PostgreSQL 17.5 engine / PGlite, fresh cloned schema. Synthetic content and actor only, no prod.

- Same valid operation ID + same topic data → 302 to the **same** persisted topic, no extra topic/post/revision/receipt.
- Same valid operation ID + same reply data → 302 to the **same** persisted post URL with anchor, no extra row.
- Changing either the title or reply body while reusing the respective operation ID → typed **409 conflict**, no redirect, no extra row.
- A fixture-only CHECK constraint on the local clone forced SQLSTATE **23514** on the final body insert. The action threw, **did not return a success redirect**. Counts before and after were unchanged at 2 topics/2 title revisions/3 posts/3 body revisions/3 receipts; transaction rolled back halfway-created objects.
- Relevant code: `db/forum-repository.ts:874–976,1067–1169,1193–1227`; typed route failure mapping in `app/forum/mutations.server.ts:129–165`.

The transport mapping and permissions were synthetic; actual repository transaction and SQL constraints were not mocked. This covers exact and changed replays and an injected ordinary transaction failure only, not lost acknowledgement, network/close races, concurrent requests, browser form restoration or deployment. No product migration added/changed, no CI or production operations.
