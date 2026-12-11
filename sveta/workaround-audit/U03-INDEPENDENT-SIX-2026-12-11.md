# U03 — shell/header, localized errors, theme and accessibility

Exact pin `00519eb6b26eee4fe212185142b5db96ca57b0f4`. Six independent x-high source reports. No new browser/auth/DB execution, CI, Codex, product writes, reproduction or production. Head scope checked separately in [pin→main delta](PIN-TO-MAIN-DELTA-2026-12-11.md).

| Root | Who independently described it | Evidence |
|---|---|---|
| Shared header contrast | 6.2 Astra, 6.2 Sol, 6.1 Sol, 6 Astra | Calculated from source colors: Light desktop labels 2.63:1; Dark Sign in 2.84:1 desktop and 3.97:1 mobile. One palette cause, not separate findings per button. `styles.css:194-265,498-518,2772-2892,7084-7106`. Not a screenshot or full accessibility conformance result. |
| Narrow-screen control order | 6.2 Astra, 6.2 Sol, 6.1 Terra, 6.1 Sol, 6 Astra | CSS grid/order changes visual positions while DOM sequencing remains brand/search/language/theme/discovery/account. Source confirms differing order; actual Tab/read order severity OPEN. `ui.tsx:216-340`, `styles.css:6939-7100`. |
| Language selector label | 6.2 Astra, 6.2 Sol, 6.1 Terra | Accessible name is the currently selected locale, not language-selection purpose; icon is hidden to AT. Separate from U19 no-JS boundary. `app/forum/ui.tsx:46-89`. |
| Main landmark covers site chrome | 6.2 Astra, 6.2 Sol, 6.1 Terra | The main wraps header and footer as well as the page; the skip target remains present and focusable. Actual accessibility-tree and landmark navigation OPEN. `ui.tsx:182-217,343-358`. |

- Shared error text mixes object types on 404 and advises retry later for invalid input. Count once per shared root across U05/U29/U34/U03 instead of claiming new root per route; additional U03 reporters include both Sol 6.1 and Astra 6. Independently noted by Sol 6 and Sol 6.2 as applicable.
- Header sign-out error copy and inert no-JS button independently noted again; earlier [local browser evidence](U18a-HEADER-SIGNOUT-BROWSER-EVIDENCE.md) remains the execution level for that pin. No duplicate counts. No visual leak claimed during account switch; later #497 changed original state mechanism.
- Locale-selected shell, role-dependent presentation, safe common navigation, optional badge on read error, theme bootstrap and logical CSS are wired in source. Known [U19](U19-INDEPENDENT-WAVES-2026-12-10.md) and [U30](U30-LOCAL-SSR-BUNDLE-FALLBACK.md) local scenarios are narrower, not full acceptance.
- OPEN: real/enabled keyboard/AT, 320px and zoom/reflow with localized text, computed theme hover/focus states, account-switch and sign out on current head, framework HTTP recovery. No broad WCAG or deployment PASS is claimed.
