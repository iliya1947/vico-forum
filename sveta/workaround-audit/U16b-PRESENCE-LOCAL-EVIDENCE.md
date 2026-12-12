# U16b — ordinary online presence and Privacy setting

Pin 00519eb6b26eee4fe212185142b5db96ca57b0f4. Isolated PostgreSQL 17, two fictional accounts, actual Privacy/presence actions and repository, actual public home loader/SSR. Off-network Chromium 158 mounted real OnlinePresenceHeartbeat; local same-origin adapter provided request Origin. Six asserted state snapshots / four real component payloads.

1. Untouched preference defaults on but does not list the subject before a visit (count 1 from the control account). Ordinary hydrated visit added one physical row; count 2.
2. Privacy OFF deletes this row and immediately returns list/count to the control account. A subsequent genuine heartbeat while off returned 204 and did not recreate the row.
3. Privacy ON alone does not auto-publish online status; next ordinary visit restored row and count 2. Homepage list, count and route identifiers agreed.
4. Presence privacy is not profile privacy. No live integration, actual wire headers, device background/timers, simultaneous preference/heartbeat, clock expiry or CI checked. Not full family PASS.

Digest b6aed80a80e406ad699731aec5cdb3e7dc1cffa7dc21e96858b73bb16eaec271.
