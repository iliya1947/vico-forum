# U15b — notification paging and badge

Pin 00519eb6b26eee4fe212185142b5db96ca57b0f4. An isolated PostgreSQL 17.5 clone with 51 ordinary own unread notifications (one from a prior fixture, 50 via real reply writer). Real repository, loaders and server-rendered Inbox and header. Real Open action with synthetic authorized local session.

- First page: 50 + Next; page 1: one + Previous. All 51 unique, no omissions or overlap. Header badge 51.
- Nonempty inbox requesting page 2: 302 to base Inbox (page 0), private/no-store, even though page 1 exists. Observed policy, not established as a defect by itself.
- Owner whose inbox is entirely empty: initial URL and page 2 both render empty (200) with no cards, pager, badge.
- Explicit Open goes to the canonical post query+anchor and changes unread 51→50 while total stays 51. Unread-first ordering puts all 50 unread on page 0, the one now-read row on page 1. Repeat Open preserves read time and target.
- Result digest 4ec3dbee9404922f0a3c7a263e16afdf469b89b5b3ef56ccc26b4798aa170063. No hydrated navigation, shared/live systems, CI or tracked writes. Concurrency, absent sources and larger cases remain open; not full PASS.
