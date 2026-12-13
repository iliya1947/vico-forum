# U29b — Owner History synthetic browser acceptance

Pin `00519eb6b26eee4fe212185142b5db96ca57b0f4`. Chromium 158 without JavaScript; 16 ordinary local GETs using actual loaders, components and readTimeline with synthetic query rows. No real DB, real accounts, network POST, CI or writes.

- Global and scoped intentional empty states both say “No recorded events or observations.” The same global-sounding copy appears when a valid date filter excludes all results in an otherwise nonempty synthetic timeline. Clear filters restored the 26-row fixture (25 plus lookahead). This is a copy ambiguity, not missing data. A distinct simulated source outage returned HTTP 503 and “Temporarily unavailable.”
- Global form kept area, monitor, origin, kind, from/until; scoped kept origin, kind and dates on the same scope. Older retained filters and used a v2 cursor to reach the final row; Newest removed cursor; Clear kept the scoped monitor path.
- Cards displayed kind, provenance (origin, original ID/source), observed/recorded times, monitor and quality. This does not verify retained storage, actual event producers or live deployment.
- Evidence SHA-256 `07a30d8100e98b945ac0850e0e6fac3b6e7df29dc64a93aed7690992314eef24`.
