# U16a — Save re-enables before the redirected profile loads

Pin 00519eb6b26eee4fe212185142b5db96ca57b0f4. Fabricated ordinary owner profile, isolated PG17, actual profile action/loader, mounted/hydrated ProfileRoute with real Router in off-network Chromium 158. Local transport adapter deliberately held each ordinary phase; no real Worker/network, CI or tracked changes.

- While the only POST was pending: Saving…, Save disabled and aria-busy true, no receipt.
- POST finished 302 and the changed biography was already committed and readable in PG17. While redirected GET was still pending (Router loading), the same form re-enabled Save profile, aria-busy false and no receipt.
- After matching GET and idle, editor closed, published biography visible and exactly “Profile saved.” Refresh kept saved text but did not repeat receipt.

One POST; no second click or duplicate write tested. This is premature loss of the save-in-progress state, not lost data or false success. Source profile-view.tsx:36,89–107; routes/profile.tsx:189–202,219–239. Digest 33cab29bcc530c27fa1c99fe2dc363e1e2ad4ea4897ce13032bbd4a34b1154a8.
