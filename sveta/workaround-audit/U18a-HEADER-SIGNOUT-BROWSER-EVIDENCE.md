# U18a — ordinary header sign-out feedback

Exact pin 00519eb6b26eee4fe212185142b5db96ca57b0f4. Actual ForumShell, AuthControls and CSS in off-network Chromium 158, synthetic signed-in header projection, no real auth/session or secret.

1. Scripts disabled: normal enabled Sign out / Выйти is a button outside any form. Normal click yields zero requests, navigation or explanation; header remains unchanged. This is an inert control, not evidence that a server sign-out failed.
2. Hydrated: local mock returns 503 to one ordinary sign-out request. Button disabled while pending, exposed again afterward; header remains signed-in, no false sign-out, no automatic retry. EN label “Authentication failed. Please try again.”; RU “Не удалось выполнить вход. Попробуйте ещё раз.” Wrong operation is named even though sign-out was selected.

Source auth-controls.tsx:88–97,125–144, manual-values.ts:1763. Digest bb8be0ac001af5b3a92dfc637e7b327e0e2a08ab2dd809ccfd87f66e5c086c37. Nothing executed against accounts or a live service, no CI or changes.
