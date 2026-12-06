# P10 root exact migration baseline

Exact #399 `da234a1461f83128f7df6f14dc0f0fc5fe7ba72f`; current main `a990bff7d1f41933733c8d6cbcee2d66f7286b6d`, merge base `c49897181388b4a78f8e8248dc6508551df576c4`. Compared Git objects, without running project, SQL, schema generator or tests.

- Current main and merge base have no diff in db/, drizzle/, production schema manifest or ACL matrix. Journal prior 79 entries equal accepted main exactly and identical prefix of #399's 86. All 158 accepted SQL/snapshot files are byte-for-byte identical from main through #399, including accepted 0078 snapshot.
- Each 0079–0085 fresh snapshot prevId equals immediate predecessor. No old table removal; 10 new tables cumulatively (eight auth/grant, request, budget), only pre-existing changed table forum_topics. Schema manifest advances from 76 to 86 tables and from 0078 to 0085; 9 trigger function and 18 trigger list counts unchanged (counts are not value equivalence).
- Segment count uses Drizzle statement breakpoints; manifests and SQL parity of individual constraints is independent, not inferred from filenames or counts. Database fresh/migrate/live remain unexecuted.

| Migration | Segments | Tables after | Added tables (public) | Modified existing in previous snapshot | Exact file SHA-256 |
|---|---:|---:|---|---|---|
| 0079_forum_control_oauth | 39 | 84 | forum_control_grant, oauth_access_token, oauth_client, oauth_client_assertion, oauth_client_resource, oauth_consent, oauth_refresh_token, oauth_resource | — | `1965393909dd4f56c465a37a082d8b11255bc61a17328de04d3487868482aa3b` |
| 0080_forum_control_request | 2 | 85 | forum_control_request | — | `9c2ef567ca2d1338d566ad264fdb4a450ea0a7203fe692ed08f97eba8d09e9a3` |
| 0081_forum_control_stage_c | 8 | 85 | — | forum_control_request | `f503c805d933e8ea9c3ad003a12f7da1af3af29c2c61e41b0232454c444b86a5` |
| 0082_forum_control_stage_d | 3 | 85 | — | forum_control_request | `605e0f91537a509b900bbd7e13a059e7b4b9daf7110a66a9ce2490798440867c` |
| 0083_forum_control_stage_e | 7 | 85 | — | forum_control_request | `3c9c1d389d4e3ad0ca64c22ab5380711ee76b0518caa0afcc2838129cef2d64d` |
| 0084_forum_control_solution_version | 2 | 85 | — | forum_topics | `e153f4d4ce83f2fd145158ea9aac1662a9e6356f5ff9f2b327f22b69a66fe78e` |
| 0085_forum_control_reserve_budget | 3 | 86 | forum_control_budget | forum_control_request | `91bb73f7e245cec9a72c668bba2476d56baa30cadaed03100f684afcd14beb88` |

Second structural check: all **86 table names and 679 normalized column name/type/nullability tuples** match final snapshot and production manifest. Compared name sets after PostgreSQL identifier truncation for foreign-key/check names (these catalog names are ASCII). All unique/check names agree. Four manifest-only legacy FKs (Complaint initial Decision, post current revision, topic best-answer/current title revision) are present as the same four differences in accepted main, not a new #399 mismatch; do not collapse the PostgreSQL manifest into a Drizzle representation. Constraints/index predicate/default hashes and privilege behavior are separately analyzed, not claimed from this projection.
