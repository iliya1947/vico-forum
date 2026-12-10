# U18a — confirmation copy for revoking one own session

Pin 00519eb6b26eee4fe212185142b5db96ca57b0f4. Local off-network Chromium 158 with actual profile settings page SSR/hydration, entirely synthetic own-session projection/action. No real credentials, identity records, auth endpoint, external services or product changes.

Current Desktop and two other fictional sessions A/Phone and B/Tablet. Clicked “Sign out this other session” once for A. Exactly one local mocked revoke-one, buttons disabled pending. After modeled successful response and new loader state only A disappeared, but status read “Other sessions signed out.” (same text for bulk). B remains visible and has its own revoke action. This is misleading feedback about the scope, not actual revocation of another session. Controlled 503 instead left all three and showed “Account security is temporarily unavailable.” with no confirmation.

Sources settings-account.tsx:185–186,230–240 and catalog.ts:1299–1302. Digest f0afdfd63f1e8f4c6a212c1378be852b7a3c38fbf297883d8a9bac4aef7d4498. Actual server mutations/credentials and whole family remain untested here.
