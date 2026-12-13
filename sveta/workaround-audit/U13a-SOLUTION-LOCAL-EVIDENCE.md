# U13a — ordinary best answer and solved state

Pin: 00519eb6b26eee4fe212185142b5db96ca57b0f4. Local PGlite/PostgreSQL 17.5; fresh copy of the isolated U09 ordinary-topic fixture. Actual ForumService, DrizzleForumRepository, and directed readTopicPage. No browser/action adapter/Worker or external requests. No product/test/migration changes.

1. Verified initial state: unsolved, best answer absent. Author selected the ordinary visible reply by another synthetic participant. Directed reader returned that reply as best and still unsolved. Exact repeat returned the same state.
2. Author explicitly marked the topic solved. Reader then returned solved and retained the same best answer. Repeat reported "already solved" (state conflict) and left both reader fields unchanged.
3. No new defect in these exercised paths. This is not a family PASS. Browser interaction and actual action/permission adapters, Help moderation/duplication, concurrent writes, and integrations remain open.

Local run: .audit-home/check-u13a.mts; output check-u13a.jsonl:
```jsonl
{"step":"pick and repeat","solved":false,"readerBestMatches":true}
{"step":"mark and repeat","solved":true,"readerBestMatches":true,"repeat":"state conflict"}
```
