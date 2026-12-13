# U15a — hydrated behavior of the read window

Pin 00519eb6b26eee4fe212185142b5db96ca57b0f4. Local Chromium 158 (1280×900), real pre-rendered/hydrated TopicView and MarkdownEditor, synthetic truthful loader snapshot and intercepted local action. No scrolling or clicks; all scrollY=0.

1. Delivered P1–P20, first unread P2, global latest P40: one markTopicRead POST for P20. P20 was at 5095px; only P1–P3 intersected viewport. P40 was not marked.
2. Later window P21–P40 with separately projected root; first unread P2 still outside window: no mark request in observed hydrated interval.
3. Same later window, first unread P22: one mark for P40 although P40 at 5342px.

Thus the indicator follows the end of the delivered eligible page; does not require scrolling and does not jump over a first unread outside the page. This matches a documented delivered-page rule, not proof a person read each post and not an established defect. Matrix SHA-256 87c89f20967193d7d3b40fe4b9c00f2649b6034cbb216d3a61c66cba0d8d6eae. No browser errors/hydration recovery, live persistence or external services. Separate local persistence evidence in U15a-READ-POINTER-LOCAL-EVIDENCE.md; stale projection and concurrency not executed.
