# U18a — pending feedback appears on the wrong action

Pin 00519eb6b26eee4fe212185142b5db96ca57b0f4. Real authenticated synthetic SettingsAccount SSR/hydration in off-network local Chromium 158. One normal own-other-session click, local mocked action only. No password was supplied or changed and no real auth call occurred.

While revoke-one was pending, unrelated Change password button changed to “Please wait…”, disabled, and its form gained aria-busy true. All revoke buttons disabled but retained normal labels with no aria-busy/status/progress wording in that section. After mock ACK the unrelated label returned. This is misplaced pending feedback, not an unrelated action firing.

Source settings-account.tsx:169,204–214,230–241. Digest b305ec50b9a7b32fab089f9ac766c6a08949a74c700a1f7d6c776ec9944befa3. No actual account/session/backend, CI, deployment, or tracked edits.
