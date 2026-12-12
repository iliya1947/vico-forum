# U16b — prior Privacy Save feedback persists beside an unsaved change

Pin 00519eb6b26eee4fe212185142b5db96ca57b0f4. Two fictional ordinary self accounts. Actual SSR/hydrated SettingsPrivacyRoute in local Chromium 158, real action/loader and isolated PostgreSQL 17. Local off-network transport.

- Save OFF: confirmed OFF in repository and most recent loader, visible Saved. Check ON without submitting: explanation changes to ON, previous Saved stays visible, repository/loader still OFF.
- Save ON: confirmed ON. Uncheck without submitting: explanation changes to OFF, previous Saved stays visible, repository/loader still ON.
- Exactly one POST and one loader refresh per flow; no extra write. Confirmation was true for the preceding action, falsely ambiguous beside a new draft. Not failed privacy enforcement, lost DB write or fabricated server success. No public list in this test. No external service, CI, deployment or tracked change.

Source settings-privacy.tsx:103,109,113,137–139. Matrix digest 6af1434cca7e0eace74c4e8be3c039b99457890c59cc482597e20e45a435fbaa.
