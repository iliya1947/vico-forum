# Лена — UI progress preview

## P3 interaction matrix — ACTIVE

Accepted P2 base `57637a768ce71161289b20c7e088a9e54c19b015`. Draft #412. Complete PLAN §14–16; prior checkpoints in WORKFLOW.md.

### P3 Settings and session consistency — source checkpoint, ACTIVE

- Draft #412 exact `96510de00cce3ea22ca3af3e08dcdf8baaf37897`; accepted P2 base unchanged. Whole diff 44 files / 27 commits; increment 5 files / 3 commits.
- Account & security lists/revokes the same merged raw/established session rows exposed to Owner. Initial fixture actor remains selected as before, repeated credential sign-in allocates a distinct session generation; sign-out or revocation cannot resurrect retired IDs. Security reads use the current projected identity and authorization checks reject revoked IDs. Production Settings/actions and Auth security policy unchanged.
- Updated obsolete P2 unsupported-link-social assertion: link-social is now the actual supported local P3 path. Added original Settings action regression for three live sessions, single/all-others revoke, current/foreign/stale refusal, fresh login and unaffected Owner session.
- Added actual screen scenarios for theme, editor/code preferences, locale redirect and current session locale, Privacy OFF→ON→heartbeat→OFF with actual presence exclusion, Account revoke and invalid-password error, Owner registration flags and administrator density/entry navigation. Verified fixture privacy starts OFF. Source-only changes; no execution of tests/typecheck/build/CI/browser by Lena. No full Auth/Settings PASS.
- Synthetic mail browser inbox remains unresolved (previous tool restriction); do not claim access to mail or proof handling in the actual browser. Remaining Auth actual sign-in/up/out and provider/lifecycle interaction cases need review. Next bounded slice: administrative/authorization controls, measures, complaints and Owner; finish all outstanding P3 action/control inventory and author self-check before handoff. P4/P5 and Stage 6 not started.

No CI; handoff to Mira only after full P3 author self-check.
