# U31 — browser acceptance of selected and whole-message quote

Exact pin `00519eb6b26eee4fe212185142b5db96ca57b0f4`, clean tracked product files. Local Chromium 158.0.8127.0 at 1440×1000 with React Router 8.3.1 / React 19.3.0. Three independent mounts of actual TopicView and MarkdownEditor; fictional active member and known translated/revision DTO. Mouse selection verified before pressing the actual Quote control.

| Ordinary action | Result |
|---|---|
| Show original, select «Синий фонарь» in expanded original, press Quote | Draft stayed empty; no reply parent; incorrect advice to select text or open a folded quote even though selection existed and original was open. |
| Select “blue lantern” in main translated body, press Quote | English fragment only, with attribution, permalink and correct parent. |
| Quote entire message | Whole Russian original, with attribution, permalink and correct parent. |

Source `app/forum/views.tsx:2874-2903,3300-3315,3430-3434`, `app/forum/content-translation-view.tsx:104-139`. Expected ordinary quote path respects a visible selection in the same message. The discrepancy is confirmed in this local browser; not a full API/server acceptance or production finding. Nine virtual GETs; zero POST/publish, real network/DB, error or product changes. No other browsers, touch, real translation, SSR loader or Worker.

Evidence SHA-256 `32653d6b124b1a7e2336b29dc544d4e720f4817e402ef40cc2f0f156f0a01b87`; bundle `d1c9f3debd1056001bd68b376a12a3b27de420a077bd5e09d752a9f290287077`.
