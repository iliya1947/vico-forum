# U16b — public presence count, ordering, expiry and copy

Pin 00519eb6b26eee4fe212185142b5db96ca57b0f4. Real local PG17 reader, guest Home loader and SSR. Fictional accounts and controlled timestamps; no real-time five-minute wait, external/Worker/CI or production.

- 16 eligible → public count 16, 12 links. Newest first and stable ID ordering for a three-way timestamp tie across slots 11–13; cutoff correctly leaves the 13th out.
- 5m−1µs and exactly 5m are included, 5m+1µs excluded. Advancing all fixture ages by 1µs leaves only the formerly younger result.
- Legitimate signed-in fixture opting out and visiting (heartbeat 204) is correctly excluded. Guest returned exactly {count:0,members:[]} with no identity in DTO or markup. Public wording says “No signed-in members active recently” rather than “No members shown online,” so it overstates what the filtered data supports. Wording should stay neutral regardless of opt-outs and must never disclose excluded counts.
- Classified presence reader outage (fixture injection) keeps Home 200 with private/no-store and explicit presence unavailable, no false zero or member links.

Digest 6d54716c26d71cf914385be524e4af78afd600f67ee4b78b71590fa419e0d8b4. Source docs/UI_UX_PASS.md:205–210; db/forum-repository.ts:713–730; app/forum/views.tsx:118–128; catalog.ts:1660–1663. No actual account identities accessed.
