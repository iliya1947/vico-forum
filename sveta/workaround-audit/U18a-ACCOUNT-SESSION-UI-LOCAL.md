# U18a — own Account Security session view

Pin 00519eb6b26eee4fe212185142b5db96ca57b0f4. Four local off-network Chromium 158 real SettingsAccountRoute SSR/hydration cases. Synthetic current session context and reader, no actual credentials/token/revocation/auth backend.

- Current session only: row visible; individual revoke and revoke-all-other buttons not shown.
- Stale sign-in context: no rows or mutation buttons rendered; instruction to sign out and back in.
- Typed dependency unavailable: real loader yields 503, explicit unavailable status and Back to forum, no fabricated list or success.
- Current plus two other own sessions: distinct rows; only the other two have individual revoke and one bulk other-sessions control exists. Single explicit bulk click calls mocked local action directly (no second confirmation, not required by current documented contract). All three action buttons disabled pending. A modeled acknowledged result and new loader snapshot display only current row and “Other sessions signed out.” No auth endpoint invoked in any case.

Digest 02a90a8d9ec152737a89feadc1e25171f55aff90fe3cfba78063a690957b013b. UI only; actual mutation, server account gating, concurrent session updates, production or deployment not tested.
