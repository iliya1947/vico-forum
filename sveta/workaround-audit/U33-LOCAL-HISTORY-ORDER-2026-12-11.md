# U33 — local database order and admin History cursor

Pin `00519eb6b26eee4fe212185142b5db96ca57b0f4`. Fresh in-memory PGlite 0.3.14 / PostgreSQL 17.5 UTF8 after 84 exact migrations. Actual `appendStructureHistory` and `PostgresAdminHistoryReader` (`db/admin-history.ts:141-173`) on a thin PG-shaped transport adapter with bigint string normalization, no mocked SQL. Fictional category effects via valid SQL in the same transaction; not the full app mutation or HTTP.

- Empty read: 0/no cursor. 27 unique event UUIDs and database-generated bigint positions 1–27.
- At 26 committed events: newest 25 positions 26…2, cursor 2, older [1] with no continuation; newest 5 = 26…22.
- After committing 27: newest 27…3, cursor 3; prior cursor still returned [1] with the same exact earlier DTO. No duplicate stream entries. Actor/target/before/after context verified, 27 writer appends/advisory order locks, 7 actual reader queries.
- Actual writer/reader blob `2310f6f0e0f820f7937aed362a967a951cda81d53a908742e96aaade19072a77`; evidence SHA-256 `e3d1b5a1fa0a0102b61297379da4c8120211466006955e218811a5a0bbc5cc3e`. Auxiliary assertion issue was corrected before clean final run; not a product error.
- Open: full mutation/HTTP/permissions/SSR, concurrent native PostgreSQL sessions, rollback, large bigint and other event producers. No actual identities, permissions changes, product changes, CI or production.
