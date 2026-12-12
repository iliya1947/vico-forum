# Local evidence: quote boundary and notification filters

Pin 00519eb6b26eee4fe212185142b5db96ca57b0f4. These are targeted local observations, not completion of U12 or U14.

## U12b — attribution lost at insertion boundary

Actual production insertText with controlled selection and Markdown formatter/parser + ForumMarkdown server rendering: in all four mid-line/end-of-line cases (both whole and selected quoting), the author label and source URL remained as inline text in the preceding paragraph, beside a literal greater-than sign. The quote body rendered separately without its structured attribution. All six blank-draft/start-of-line/after-newline controls kept attribution. Pinned anchors: views.tsx:2852–2903, quote-markdown.ts:27–43, markdown-editor.tsx:921–929, markdown.tsx:309, quote-presentation.tsx:160–169. Matrix SHA-256 50ab089b5757442dcef1fbfcf49a383a709672ac14f31122169f65d15f2d998e. This verifies the formatter/parser/SSR result under the actual insertion function, not real browser input/focus, pending-reply timing, or persisted publication. Inline-image whole-quote branch remains open.

## U14b — Mute/Block future notifications

Actual ForumService/repository on isolated PostgreSQL 17.5. Existing unread notice preserved. Reply while topic muted and reply by a blocked author were each denied a notice and produced a durable suppression record. Unmute and unblock did not recreate notices for those old replies. New reply after unmute, and a new reply by the same formerly blocked author after the ordinary cooldown, both produced notices. Workbook/runtime files: local harness .audit-home/check-u14b2.mts and JSONL. No browser, notification transport, external services or product changes. Profile/filters forms, Reveal, races, later edits of suppressed replies and full UI remain open.
