# Лена — UI progress preview

- **Current assignment: P2-B10 / Forum capabilities vertical** in Draft #385.
- Parent accepted exact `3ec4586c9c50e079a733a46b82bf4d7fc07c6254`; B9 coordinator PASS, CI `46266552862` fully green.
- This is one large PLAN §10 Forum group: complete `ForumReader`, bind the whole current `ForumWriter`, `ForumAttachmentStore` and `PrivateAttachmentBucket` over one controller-local forum/attachment state.
- Reuse accepted auth/session/authorization/settings state and B9 privacy/presence semantics. Preserve raw measure restrictions where Forum/attachment persistence uses measure admission, without claiming `userMeasureContext` is configured.
- Use real production routes/actions and the PLAN simulated-save contract: minimum transient persistence needed for redirects/revalidation/read-after-write; no generic success, copied handlers, SQL or R2 emulation.
- Cover representative route families plus every current method contract; stale/forged/cross-account/inactive writes must not mutate state; reset/new controller restores baseline and bytes.
- Structure/move/hidden queue, full measures, complaints, admin readers/history, localization generation/stores, Owner, auth-mail/observability, generic authorization reads and P3+ remain out.
- Full scope/readiness criteria are in `WORKFLOW.md`. Source self-check only; **do not run CI**. Handoff new exact #385 head to Mira.
