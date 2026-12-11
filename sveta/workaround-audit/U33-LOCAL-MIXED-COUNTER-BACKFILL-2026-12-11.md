# U33 — local backfill for mixed visibility state

Pin `00519eb6b26eee4fe212185142b5db96ca57b0f4`. Isolated PGlite 0.3.14 / PostgreSQL 17.5, Drizzle 0.45.2, exact 83/83 ledger before 0083 and 84/84 afterward. Synthetic ordinary data only: four topics, eight posts, mixed states pre-existing before upgrading.

Manually specified expected counts and independent SQL before update matched all post-update summary rows:
- Mixed section: one visible topic and two visible posts.
- Section containing only a hidden topic: zero visible topics/posts, even with an individually unhidden post.
- Section with one visible topic and only a hidden post: one visible topic, zero visible posts.
- Empty Help: zero/zero. Topic-level internal counts: 2, 2, 1, 0.

Identifiers, relation links, revisions, flags and five invented History tuples stayed unchanged according to aggregate digests. No hidden body/title inspection, access-boundary probing, real data, product edit, CI or external operations. This proves local backfill inclusion/exclusion only; ordinary later operations, concurrency and deployment are separate.

Receipt SHA-256 `35fb483258b351ac2f9dea5de7c3e5ae3b1f280a642ee902ab2bac7af3a077cf`; aggregate `4ddf1d1393e6517ad3a51db6641a3bdcf8b6221487fdb5153e7235be4906926f`.
