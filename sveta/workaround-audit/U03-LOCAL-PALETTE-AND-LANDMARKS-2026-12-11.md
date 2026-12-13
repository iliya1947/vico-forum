# U03 — local sign-in contrast and header landmarks

Pin `00519eb6b26eee4fe212185142b5db96ca57b0f4`. Unmodified actual ForumShell/CSS and theme preference, guest fixture, Chromium 158. Six controlled cases 320/375/1280 px × light/dark; checked computed browser palette and native keyboard focus.

| Width | Light, rest → focus | Dark, rest → focus |
|---|---:|---:|
| 320/375 px | 7.87 → ≈6.78 | 3.97 → ≈3.83 |
| 1280 px | 6.52 → 3.80 | 2.84 → 2.33 |

Small text (10.88/12.48px), comparison 4.5:1. Desktop light falls below upon keyboard focus; dark falls below even at rest. Mobile focus ratios include estimated CSS brightness filter, no pixel sampling. Source `app/styles.css:514-524,2772-2787,2874-2889,7097-7106`.

Browser AX: shell main wraps all chrome, nested header/footer roles are sectionheader/sectionfooter rather than document banner/contentinfo. Skip target is a focusable generic div; Enter on Skip moved focus correctly in all six. Therefore landmark discrepancy is experimentally separate from broken skip behavior. Source `app/forum/ui.tsx:182-216,345-358`.

Evidence SHA-256 `a4e28b1dce3c1cf04d385ecafcf4652f00969c1315977d74a746d342ae0e2784`. No product edits, POST, external requests/errors, real identity, Worker/SSR, or all-WCAG/screen-reader speech claims.
