# U03 — local mobile header focus and language control

Exact product pin `00519eb6b26eee4fe212185142b5db96ca57b0f4`. Local Chromium 158.0.8127.0; unmodified real ForumShell/CSS, React Router, product EN and HE resources; synthetic guest and regular member. Eight cases: 320/375 CSS px × EN/LTR and HE/RTL × guest/member.

- Visual layout: brand and Theme/Language on row 1 (Theme above Language), account on row 2, search row 3, discovery row 4. Native Tab in every case: Skip → Brand → Search → Language → Theme → Discovery → Account → content. Reverse ordering in every Shift+Tab case. Sample EN/320 guest: Search y181 → Language y65 → Theme y19 → Discovery y236 → Account y133. Confirms the actual browser discrepancy between visual and keyboard order.
- Chromium accessibility tree in all eight: Language selector's name equals its current value (“English” or “עברית”); nothing names the purpose of the control. Does not claim exact screen-reader speech.
- No horizontal scrolling in these fixtures. Three intercepted local GETs per case; zero POST, external network or errors. Not full document SSR/Worker/auth integration, real mobile hardware, live locale transition or all responsive widths.
- Source anchors `app/forum/ui.tsx:70-86,216-253,282-340`; `app/styles.css:6939-6984,7035-7046,7109-7118`.
- Evidence SHA-256 `7d1c354b357e0d05c1628d0188377d8f4ed2420ccffc5151379012fc1cfcb96e`. No product change.
