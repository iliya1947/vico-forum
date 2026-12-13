# U33 — isolated populated 0020 → 0083 upgrade

Exact product pin `00519eb6b26eee4fe212185142b5db96ca57b0f4`. All 84 Git SQL and journal entries verified; newly isolated in-memory PGlite 0.3.14 / PostgreSQL 17.5 (170005), Drizzle 0.45.2. Applied exact 0000–0020 (21 matching hash/timestamp ledger entries). Confirmed relevant historical schema, then created ordinary fictitious author, category, section, topic and two posts with revisions. No external data/credentials/roles.

Standard Drizzle migration applied the remaining 63 records 0021–0083; total 84/84 exact. Compared old fields of six content tables, selected author fields, stable ids, links, title, both texts and locales before/after. All unchanged; same topic returned both posts. Added 0083 summaries showed one visible topic and two visible posts, as expected. Database closed.

This verifies this normal legacy content upgrade only. No arbitrary historic data shapes, owner accounts, deployed PostgreSQL/Worker/bindings, real privileges, concurrency or production acceptance. No code edits or CI.

Old row SHA-256 `1c2499595304e775a83afabceec527bd9faac4b2834d49ea4d3c5887240fcfa3`; evidence and ledger receipt `591391ea6bfad45a8219530bb534592ed64f6d9d31724c3b0951447c057b9ac8`.
