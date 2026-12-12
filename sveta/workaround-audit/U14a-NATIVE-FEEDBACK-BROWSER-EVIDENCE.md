# U14a — native Watch/Bookmark failure feedback

Pin: 00519eb6b26eee4fe212185142b5db96ca57b0f4. Local Chromium 158, authenticated synthetic fixture, readable public topic with both settings initially off. No live DB, external services or production. Only the writer is deliberately unavailable for otherwise normal Watch/Bookmark requests.

- JS disabled: native click → document POST → actual topicAction → typed 503 `{operation:topicWatch|topicBookmark,error:unavailable}` → actual TopicRoute/SSR. Both controls remained off and enabled; neither rendered an error alert or refresh affordance.
- Hydrated local comparison: real TopicView and controls, local fetcher action adapter and same typed 503. Both rendered change-not-confirmed feedback, refresh available, no enabled write button.
- One writer invocation per ordinary case. 4/4 matrix, SHA-256 5d976f561e3d80f9a631da65662a6ad3fe33e96bd5903dd8b72cbe5169530880. Cause: TopicRoute passes actionData, TopicView generic alert filters these operations, component alerts rely on hydrated fetcher state. This is a missing error explanation, not proof of a false success or a committed/lost change.
- Separate OPEN: native Remove from list on unavailable target, hidden-root control omission, real transport/DB, browser account-transition and concurrent changes. U14a does not get full PASS.
