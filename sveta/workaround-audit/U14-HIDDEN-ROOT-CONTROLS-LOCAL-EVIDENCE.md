# U14 — a hidden first post removes controls on a public topic

Pin 00519eb6b26eee4fe212185142b5db96ca57b0f4. Exact public topic loader and default TopicRoute server render; synthetic read projection only, no hidden text supplied. Same user, topic, visible title and visible reply throughout; each response was HTTP 200 and executed all three personal-state reads.

Visible first message: Watch, Bookmark and Mute controls are present when states are off, their inverse controls are present when on, and all three can refresh when unavailable. Replacing only the first post with the ordinary hidden placeholder removes all three controls and forms in each state, with no alternative action. One shared topic-header presentation defect, not permission or saved-data loss.

6/6 cases; digest 5bf63c6904b2d9d0b50a698b0b15c703c55670aa56398e4e66053332c740ce66. Source: views.tsx:3057–3105,3252–3262; routes/topic.tsx:143–170,293–300. DB writes/live integration/hydrated browser did not run. This does not close either family.
