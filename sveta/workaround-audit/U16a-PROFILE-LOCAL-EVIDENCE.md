# U16a — ordinary public and own profile

Pin 00519eb6b26eee4fe212185142b5db96ca57b0f4. Isolated PostgreSQL 17 clone, fictional ordinary accounts only, real profile loader/action/SSR, repository, permission/measure readers and Privacy action. Eight HTTP 200 rendered cases, private/no-store; no deployed service, CI or tracked product changes.

- Initial public profile without an optional profile row displayed identity/avatar/join date/role and zero counts, no bio or links. Guest had no Edit or Block; a different ordinary signed-in viewer had Block but no Edit; the ordinary profile holder (not privileged site Owner) had proper editing/own measures, no self-Block.
- Holder saved bio/GitHub/website; action returned 302. Fresh reads for guest, other signed-in and holder agreed on the ten public fields and showed persisted bio/links. Fictional fixture email/token did not appear in DTO or rendered markup; privileged sections not admitted in these ordinary cases.
- Own online preference default on; ordinary Privacy POST off persisted. Public profile and its bio/links remained visible and DTO unchanged, as the presence preference is not profile visibility. Presence writer and list/count filtering, native/hydrated client lifecycle, BFCache and privileged views remain open.

Digest 84f64af119f7e8323beb7e546ae0cced95a0c4d55bdc737ac631f83d2b6d8e59. No real profiles read. This is not full family acceptance.
