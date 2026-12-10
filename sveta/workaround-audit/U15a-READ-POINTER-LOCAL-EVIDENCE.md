# U15a — read pointer and opened notification stay independent

Pin 00519eb6b26eee4fe212185142b5db96ca57b0f4. Two independent migrated PG17/PGlite clones, real topic/notification actions, ForumService and DrizzleForumRepository. Synthetic ordinary user and local router context, no external services or tracked product changes.

- Start: P1 first unread, two unread messages. Mark P1: P2 first unread. Explicitly open existing owned P2 response notification: it becomes read and points to P2, but leaves the topic marker and its timestamp unchanged.
- Mark P2: no first unread. Repeating P2 and then submitting earlier P1 did not change the marker/timestamp. New ordinary P3 became first unread; marking P3 left zero unread and removed the thread from the unread list. Detail/list first IDs agreed.
- Independent reset: marking the topic read through P2 left the reply notification unread, until its explicit Open action. The pointer still did not change on Open.

10/10 asserted local snapshots, six marker POSTs succeeded and two explicit opens directed to P2. Digest c9aa10a0103ac0b2e2a99b9f43d1e139a752bde4e2671d4b30629b822f12745e. No redirected GET, browser auto-advance, concurrency, real Worker/DB, CI or production. No defect in this executed bounded normal slice.
