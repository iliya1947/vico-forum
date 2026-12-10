# U19a — hydrated account preference vs current page language

Exact pin 00519eb6b26eee4fe212185142b5db96ca57b0f4. Off-network Chromium/React Router real LocaleBoundary and SettingsUser with synthetic own fixture, actual action/loader and PG17 locale writer. Same normal boundaries as the [native evidence](U19a-PREFERRED-LANGUAGE-NATIVE-EVIDENCE.md); not real session-provider acceptance.

- Hydrated Hebrew preference Save: exactly one account UPDATE, 303, current route /he/settings/user, corresponding in-memory receipt and rendered “העדפת השפה נשמרה.” after navigation.
- Regular language switcher in the header then opens /en/settings/user and English text. Stored account preference remains he, displayed preference option remains he, no second UPDATE. Despite old receipt marker in the query, the confirmation is not repeated on this new page navigation.

Digest 0dde44966a72db2a25f16cab7b05a35ee704912c9be7faaa54e25dfacb01d7ae. No defect in this bounded case. Does not settle changing the preferred-language select without submitting right after Save, browser/site account switch, provider or degraded registry.
