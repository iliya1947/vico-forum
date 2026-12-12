# U19a — native preference save and actual locale consumer

Exact pin 00519eb6b26eee4fe212185142b5db96ca57b0f4. Local Chromium without JS for native settings submit, real Router framework handler, actual SettingsUser and locale-boundary actions/read and app root Layout; actual writer SQL through a PGlite PostgreSQL17 socket substitute with one synthetic own account. Each request's synthetic session reloads current locale from SQL; actual Better Auth session loading not exercised.

- No saved language and English Accept-Language: unprefixed / responds 307 /en/.
- Native user chooses he on /en/settings/user; one own row updates to he; POST responds 303 /he/settings/user, private/no-store. No UI receipt expected from native handler.
- Separately opening actual redirect Location renders HTML lang=he dir=rtl and Hebrew label with he chosen. Unprefixed / now redirects to /he/ despite same English Accept-Language, real Home response he/rtl.
- Explicit /en/settings/user renders English/ltr; he remains preferred/saved and stays in DB. Thus explicit URL changes this rendering, not stored account language.

Digest 563c7c9f209fc7246f0b71a7275e822df428bc2336e507673fbcfeac0c021c61. No external service/deployment/CI/tracked source changes and no real identities. Enhanced receipt, cross-device identity and outage are outside this recorded native slice.
