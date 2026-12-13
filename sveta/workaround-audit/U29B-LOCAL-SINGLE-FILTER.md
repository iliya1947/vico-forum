# U29b — applying one History filter

Pin `00519eb6b26eee4fe212185142b5db96ca57b0f4`. Chromium 158, ordinary form use, real History components/loaders, synthetic read model and transport; no DB, network POST, actual records, CI or production.

- Global Event log and scoped System Runtime History: chose the offered “monitor.observed” option only and used Apply. The URL was not edited.
- Without JavaScript, the form includes the other named empty controls. Both actual loaders returned HTTP 400. Filter/list disappear, standard UI says it could not load the forum, try again later, and offers Back to forum.
- With hydration, the same form sends only the chosen kind. Both loaders returned HTTP 200 and showed 25 rows plus preserved selection.
- This does not contradict the earlier successful native case with all relevant fields filled. It tests the more ordinary partially-filled form.
- Evidence SHA-256 `4c5233701e3d0858a9022bfba128315cd95d4f3ebf88aee3163c756f47427c18`.
