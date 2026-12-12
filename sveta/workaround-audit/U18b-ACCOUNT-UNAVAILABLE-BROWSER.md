# U18b — generic message when account change result is unknown

Pin 00519eb6b26eee4fe212185142b5db96ca57b0f4. Actual AccountLifecycleView with SettingsAccount SSR/hydration in local Chromium 158; one anonymous fictional own snapshot per case and ordinary change-email request through a local mock, no backend/account/data mutation or provider activity.

Both injected 503 and network loss display “The request could not be completed. Refresh the page and check your sign-in methods.” This does not tell the user which condition occurred or distinguish uncertainty from rejection. The literal visible message does not explicitly assert a conflict. 429 is distinct and says to wait before trying again. The former reader snapshot remains, no automatic refresh ran, controls returned available and no success or mail delivery was claimed. Actual server state after real lost response cannot be inferred from this test.

Source account-security-view.tsx:31–48,69–70. Digest d61c809dc97753993b96c83cfa482774a5209c8b6fd99afcfeebae1d6c6b2495. No real sign-in, credential/proof, provider, CI, production or product edits.
