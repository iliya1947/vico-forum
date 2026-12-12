# U16b — stale online card on the locale URL with a trailing slash

Pin 00519eb6b26eee4fe212185142b5db96ca57b0f4. Real SSR/hydrated LocaleBoundary, OnlinePresenceHeartbeat and HomeView, real local loader/action + PG17, two fictional ordinary actors, Chromium 158. The off-network adapter supplied ordinary origin and synthetic sessions.

GET / with English preferences yields 307 /en/ and no-store. Both /en/ and /en are genuine Home 200 routes with same route IDs. At /en/, first usual heartbeat responded 204 and stored presence (fresh loader count 1), but neither parent nor Home reloaded and rendered count stayed 0. Control /en: new user began at count 1, same heartbeat and status 204 triggered one revalidation each of parent/Home and updated the card to 2 including the new user.

Precision: the card is stale despite persistence, not a missing write. Actual first heartbeat measured; duration until another navigation/revalidation not asserted. Source locale-negotiation.ts:14 and online-presence-heartbeat.tsx:33–34 compare mismatch against slashless forumIndexPath. Digest 1f5a4bc375916f5535ed8f0c8b9a3192d36c73e22b367af34458d27f348cc0d8. No production, external Runtimes or CI; no product changes.
