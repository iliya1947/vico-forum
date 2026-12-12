# U19a — theme browser scope, reload and real CSS consumer

Pin 00519eb6b26eee4fe212185142b5db96ca57b0f4. Chromium 158, two local same-origin tabs in a fresh browser profile. Real Settings loader/SSR/hydration, real ForumShell/Home/header, production CSS and before-hydration theme bootstrap; synthetic public Home data. No outside network or server account changes.

- Default System follows light OS; selecting Dark updates both settings and Home tabs, actual background changes rgb(242,243,244)→rgb(16,18,20) and Home header goes dark. Reload reads Dark before hydration.
- Header Light applies both tabs; OS change to Dark does not override explicit Light.
- Selecting System removes vico-theme storage override, both follow current OS Dark; subsequent OS Light immediately updates both and reload preserves System.
- Eight case observations, zero POST. Browser-wide, not account sync. No defect in this bounded slice. Denied storage, cross-device/different engines, locale persistence and broader integration remain open.

Digest 75123f7b6020b5ec48674fc362755b8cafcf8a07f7a70a0037558b3368db6996. Contract docs/SETTINGS.md:147–153.
