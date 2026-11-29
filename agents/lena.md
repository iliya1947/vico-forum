# Лена — UI progress preview

- **Current assignment: P2-B9 / Settings persistence vertical** in Draft #385.
- Parent accepted exact `df5144ed2bdb92313da245119159cc7ea751d563`; the earlier standalone B9a assignment is superseded before implementation.
- Implement as one coherent slice: `registrationSettingsContext` + `userLocaleWriterContext` + `userPrivacyContext`, using existing production routes/contexts and controller-local state.
- Registration: Owner/CAS/no-op/conflict semantics; shared Settings Forum + credential-sign-up + email/Google new-account gates; existing-account login remains available; no Admin History simulation.
- Locale: authenticated active actor only; healthy-registry/route validation remains authoritative; fresh session/request reflects saved locale; no cross-account/state bleed; reset restores baseline.
- Privacy: own-account read/save; absent pref defaults true; OFF clears visibility/presence for subsequent public reads, repeated OFF remains effective; ON must not invent a heartbeat.
- Preserve production route admission/status/private headers; no raw-baseline mutation; controller/reset isolation.
- Do not touch auth-mail, forum writes/attachments/structure, admin/history/measures, complaints, translation/generation, Owner/observability, generic authorization reads or P3.
- Full acceptance criteria are in `WORKFLOW.md`. Source self-check only; **do not run CI**. Handoff new exact #385 head to Mira.
