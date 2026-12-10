# U12c — pending reply can discard a new quote

Pin: 00519eb6b26eee4fe212185142b5db96ca57b0f4. Local off-network Chromium 158.0.8127.0, mounted pinned TopicView + MarkdownEditor and React Router; loader and action supplied by deterministic local fixtures. No real DB, deployed service, tracked code changes or test/CI output assumed.

Hold an ordinary reply submission. The composer is disabled, but quote buttons remain available. A click inserts a new quote and changes the local reply target. The older request has already captured its original body and parent. On success redirect with the older reply returned as written, the UI clears the current editor, including the newly added quote and its target. The earlier reply's visible content did not contain the later quote.

Three reproduced flows: desktop whole-message quote, desktop selected text using a real DOM range, narrow mobile-menu whole quote. Controls: typed error preserved the newer quote/target; successful reply with no late quote cleared normally. Each sent exactly one initial request; no unexpected resources or page errors. Result JSON SHA-256 e431b3c62f211caa44dfda0185f3147d34876e3fe5af697f4f19ece41d0d607f.

Root source locations: views.tsx:2852–2866, 3206–3218,3455–3469 (buttons/insert), 2739–2754 (reset on confirmation); markdown-editor.tsx:921–928 (imperative insertion). Distinct from attribution parsing within an existing paragraph.
