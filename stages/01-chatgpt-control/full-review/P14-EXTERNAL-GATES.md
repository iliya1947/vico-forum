# P14 external/manual workflows, not required PR gates

Exact #399 da234a1461f83128f7df6f14dc0f0fc5fe7ba72f. All eleven production workflow blobs exactly equal accepted main. All use explicit deployment-side dispatch/main or guarded conditions. None is run by PR acceptance, and none was invoked/read via execution APIs in this review.

| Workflow | Intended proof/action only after independent authorization |
|---|---|
| production-db-identity | 3–19,32–35 main/migrator protected env, read-only exact migration identity and privilege; not live schema version. |
| production-db-migrate | 3–18,30–61 manual main protected DB, exact accepted prefix, apply and post exact catalog/ledger/owners, evidence run/SHA/journal. Not current static reviewer action. |
| production-runtime-privileges | 3–19,32–37 manual main, migration credential+separate named roles, read-only exact PG17/UTF8 ACL audit, no provisioning. |
| production-web-relation-provision | 3–24,37–43 prior confirmed role-owner phase, exact main deployment, existing identities, named table grants plus transactional verification, no role creation. |
| production-web-credential-bootstrap | 5–10,20–40,53–59 main first/first protected one-shot, operator owner and intended role/epoch prerequisites, lease and compensation native, no normal PR authority. |
| production-web-credential-input-validation | 5–10,20–38,51–57 manual authorized main, read-only input and bound native state validation, no credential mutation. |
| production-web-credential-preflight-diagnostic | 5–10,19–24,37–43 protected read-only classified preflight, not actual credential lease change. |
| production-web-credential-rollback-probe | 5–10,20–40,53–60 explicit one-shot confirmation; controlled temporary transaction lease mutation with rollback, not read-only or persistent rollout. |
| production-web-credential-recovery | 5–10,20–40,53–59 legacy one-shot protected native reconcile/compensation, not Forum control recovery. |
| production-web-credential-recovery-v2 | 5–25,27–75,88–95 protected input validation evidence on exact same main/repo preceding successful first manual run, explicitly separately attested unchanged secret, one-shot recovery; no trust in arbitrary run label alone. |
| production-worker-rollout | 3–30,32–65,67–124,126–253,254–321 manual exact main/first attempt with independently authorized version upload vs promotion, fixed previously deployed baseline, new version upload no traffic, exact Version URL smoke before promotion and rollback-on-failure path. Scope not native correctness under all production permissions. |
| forum-control-recovery (new) | 1–21,24–70 manual inert template for dedicated private inbox repo, enable flag and role/runner ownership separate. Not PR gate or real accepted deployment. |

**Inherited external blocker/gate:** runtime evidence file still pins prior applied floor tag 0020 on a historical 21-entry journal. Current evidence verifier only compares accepted prefix through configured required tag; rollout local PG17 tests aren't production applied catalog. Native ordinary web solution/best-answer now relies on 0084 new column even with the optional connector disabled (db/forum-repository879–889,938–952,5530–5544). Require fresh same-head production migration/ACL evidence, 0085 for full branch, before any later approved rollout. No claim actual production schema is behind. Existing human rollout echo summary also has inherited unescaped formatting delimiters and cannot on its own prove exact deployed values; structured checked preflight/rollout identity takes precedence. No correction made.
