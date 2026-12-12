# U33 — local catalogue after exact migrations

Pin `00519eb6b26eee4fe212185142b5db96ca57b0f4`, verified clean. Ordinary exact SQL from Git blobs 0000–0083, 84/84 applied in disposable in-memory PGlite 0.3.14 / PostgreSQL 17.5 (server version 170005, UTF8). Separate harness application receipt, not an official Drizzle ledger. No change to product sources, schema after clean apply, actual roles or data.

Read-only catalogue results:
- `admin_history.position`, `owner_events.position`, `owner_monitor_observations.position` each bigint NOT NULL with generated-always identity and attached sequence.
- Valid category and section btree order indexes each specify `pg_catalog.C` for `id`; integer sort-position has no collation.
- 0083 exists in journal/snapshot/manifest target. Post-run local catalogue showed two aggregate tables, three trigger functions and four enabled triggers.

This verifies the expected **clean local** catalogue, not production, populated upgrade, grants/roles, trigger behavior, official migration ledger or deployed verifier. No intentional drift, actual accounts, external requests, CI or changes.

SHA-256: 0083 SQL `8d59a008d51e0f11a8b12ecb2c9d626e2d38114f8806ed32c0f6f720ca2872c9`; journal `2f8749a3f8dff2f653552189e3b5a2a5d2c206520b6b5a2a2ae9cd019676542d`; isolated apply receipts `96d1c04236686270e455260bdf518c1f389788c394833e56d742b698246645a9`; full result `b23c9805be8dd8564bd143a2a421d005412cb2eab2e84c46d4a4655c5923e544`.
