# U30 — rendered language, direction, compiled bundle and fallback

Product pin `00519eb6b26eee4fe212185142b5db96ca57b0f4`. Local Chromium 158 with actual Root Layout, LocaleBoundary loader/component, common snapshot, SearchView and document hydration. Production bundle verifier over synthetic SQL-return fixture rows, manifest and transport; no real databases, providers, CI or writes.

| Fixture | Result |
| --- | --- |
| Canonical English | html lang=en, dir=ltr, computed ltr, canonical “Search”, no storage read. |
| Hebrew, current compiled bundle | Checked bundle read once; distinct Hebrew fixture copy retained; no raw read. |
| Hebrew, stale compiled bundle version | Verifier reported invalid-bundle, one raw read returned no fixture row, manual Hebrew copy used. |
| Hebrew, missing bundle | Same manual Hebrew copy and final resource version, without invalid-bundle marker. |

All three Hebrew variants had lang=he, dir=rtl and computed RTL before and after hydration. All four kept the same button DOM node; no recoverable/page errors. This is scoped local reader/render evidence, not real Framework deployment, localization DB, provider or all catalog routes.

Evidence SHA-256 `bca1afd5e05186eeff40723d8ef241876e4bb06806eeea70c54b82bf473cce2f`.
