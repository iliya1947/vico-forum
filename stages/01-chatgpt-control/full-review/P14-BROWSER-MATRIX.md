# P14 twenty inherited browser workflow applicability

Exact #399 da234a1461f83128f7df6f14dc0f0fc5fe7ba72f / current main pinned. All 20 inherited workflows unchanged and path-eligible on 128 paths. PR labeled with exact run:acceptance plus paths; manual dispatch independent. No synchronize/push for these. No live event/status/checkout.

| Workflow shorthand (ends -browser.yml) | Matches | PR checkout | Intended local regression (not production) |
|---|---:|---|---|
| ap10 | 9 | merge | four jobs measures/Admin History/settings/admin UI |
| auth-02b | 51 | exact head | signup/verification/mail generation with local mail |
| auth-05 | 51 | exact head | credential challenge/rate/native abuse protections with local fixture |
| forum-structure-f5 | 5 | exact head + observed git HEAD | category/section/Move/stale/visibility/attachments local R2 |
| personal-filters | 24 | merge | native Block/Mute pairs/fanout and history |
| sa01 | 5 | merge | Owner vs other roles, native System/History/cursor |
| sa03 | 8 | merge | protected vs public profile and scoped history/measure |
| sa04-j12 | 7 | merge | deactivation and native inactive cookie/ordinary mutation guard |
| sa04-k5-attachments | 3 | merge | local R2 exact visibility/publication and draft regression |
| sa04-l3-authorization | 3 | merge | current native authorization and settings/profile |
| sa04-m2-measures | 6 | merge | AP-10 native measure/appeal and exact retention |
| sa04-n-complaints | 3 | merge | native protected Complaint/Appeal plus visibility lifecycle/cache |
| sa04-s-completion | 6 | merge | native completion with local generation |
| sa05 | 7 | merge | Owner deactivation/retention and ordinary browser |
| sa06 | 8 | merge | native monitoring/History |
| sa07 | 13 | merge | native data/integration/file samples and local R2 |
| sa08 | 13 | merge | native Overview plus missing/wrong Owner binding |
| topic-bookmarks | 24 | merge | native bookmarks |
| topic-title | 23 | merge | native title/revision/source locale |
| topic-watch | 23 | merge | native watch/notifications |

17 inherited workflows use PR merge checkout, despite many producing an IMPLEMENTATION_SHA label copied from event head rather than measured checkout; do not treat label as provenance. Explicit head checkout uses PR event SHA, and F5 independently asserts actual HEAD. Existing workflows' dispatch can instead use chosen immutable head with independent verification and prior authorization. Source pattern eligibility and local PostgreSQL/Chromium prerequisites don't prove actual workflow delivery, branch required-check state, Cloudflare runtime, e2e Site, live GitHub or acceptance. [GitHub PR checkout semantics](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#how-the-merge-branch-affects-your-workflow).
