# R0 — baseline, head freeze and main divergence

Review plan: `stages/WHOLE-FEATURE-FULL-REVIEW-PLAN.md`

## Verdict

**R0 PASS — baseline only. No implementation verdict is implied.**

R0 is complete only for the baseline/head/source-of-truth/stale-assumption scope defined by the new R0–R18 plan.

## 1. Stable implementation object

Implementation PR: **#373**  
State: **open / draft / mergeable**  
Target: **main**  
Implementation branch: `feature/ui-progress-preview-p0`  
Stable exact head:  
`9206ffe586479c1149f4409e4222490507a78136`

PR metadata census on this exact head:
- commits: **462**;
- changed files: **295**;
- additions: **27,722**;
- deletions: **3,479**.

The 295-file count was independently reconciled with the PR changed-filename list.

## 2. Current main and merge base

Current GitHub `main` resolved by direct compare:
`a990bff7d1f41933733c8d6cbcee2d66f7286b6d`

Merge base of current `main` and #373 exact head:
`34ba66a583c1920dec2483a3ac1f2a5cc62575e0`

Current relation:
- status: **diverged**;
- #373 ahead of current main: **462**;
- #373 behind current main: **15**.

The `base_sha` field returned by PR metadata is `cfc47e98d7a3b8e801a2f91fd6d40a7f9db2ec6d`; it is **not** used as the current main head. The current base for review decisions is the live `main` ref resolved by compare, `a990bff...`.

## 3. Complete current-main-only census

Compare `34ba66a... → a990bff...`:
- commits: **15**;
- net changed files: **2**;
- additions: **87**;
- deletions: **127**.

Net files:
1. `AGENTS.md` — modified, +69 / -127.
2. `AGENT_LOGIC_ERRORS.md` — modified, +18 / -0.

The 15 current-main commits between merge base and current main, oldest → newest:

1. `cfc47e98d7a3b8e801a2f91fd6d40a7f9db2ec6d` — Record residual receipt and response-correlation review lesson.
2. `a678051c0403d1734a2aab649b3458c987b4cf22` — Log verified base-tree assumption error.
3. `999ff99eeaf3bbca320185ded793440b90c471a5` — Record FC-R1 author verification and execution logic errors.
4. `9cbe6e29471d9ad0239b8996380a484339201bc0` — Record FC-R1-F03 contract and stale-assignment logic errors.
5. `f40bc6e76cad778b2cf768e22d03c7d269beae61` — docs: record FC5 fixture self-check omission.
6. `9a7921d18c3ab2c36f99a8c32e48888e14dc9acc` — Record preview gate harness self-check error.
7. `6804f7c279e54f82b4c310e04e9e7f6ec2883212` — Record preview request type-boundary verification error.
8. `973f808146b25559d1f1f04fb8b51bf538dbebe8` — journal: record author verification gap in correction 8.
9. `21170a221a7e19e9b1b41b67116bea73c6a81e70` — Record R3 preview contract self-check omissions.
10. `95a8d1071b881cde7d11cbd0a379c8b9361c964a` — Record R3 interaction synchronization review omission.
11. `9f8053057c8beb840c096c0c335e15e582813cfd` — Record R4 preview boundary verification omissions.
12. `92aa83fb61bf6714d837458850f88ac6aa0b4783` — Record incomplete auth mail blast-radius review.
13. `3e0b13ac19201bd7ad839b01264c2aec91d91150` — docs: системная проверка реализации и correction cycles (#422).
14. `315452ac9dfa53d2b7a9f1bc154108f035f01d5c` — docs: log #399 full-cycle gate ordering error.
15. `a990bff7d1f41933733c8d6cbcee2d66f7286b6d` — docs: record invalid whole PR completeness inference.

Result: current-main divergence after the merge base contains **process/review-policy material only**. No product/runtime/source implementation file and no product source-of-truth document changed in the final current-main-only tree.

## 4. Current rules and project state checked

Current `main/AGENTS.md` was read completely to EOF for this R0.

Current service entry route was read:
- `RULES.md`;
- `TASK.md`;
- `WORKFLOW.md`;
- `agents/mira.md`;
- `DECISIONS.md`;
- canonical `PLAN.md` fully to EOF.

Current `main/PROJECT.md` and `main/PROJECT_STATE.md` were read completely to EOF for this R0.

Current project baseline relevant to #373:
- pre-release;
- Stage 0–5 repository/local-CI complete;
- current standalone product priority: UI/UX product pass;
- Stage 6 external integration paused;
- current runtime/tool baseline in PROJECT_STATE remains React Router 8.3.1, React 19.3.0, Vite 8.2.2, Node 24.21.0, pnpm 12.3.4, PostgreSQL 17, Drizzle 0.45.2, Better Auth 1.7.7.

Because the entire current-main-only file delta is limited to `AGENTS.md` and `AGENT_LOGIC_ERRORS.md`, no product/runtime contract, ROADMAP/UI_UX_PASS product requirement, PROJECT/PROJECT_STATE fact, route tree, package source, or production implementation changed on main after the merge base.

## 5. Already-landed/conflicting implementation check

No #373-equivalent implementation or conflicting product/runtime change landed in current main after merge base: the complete main-only net file set contains no product/runtime file.

Therefore #373 remains a valid object for source review against current main without a product-code rebase solely for the 15 behind commits.

Current `AGENTS.md` nevertheless applies to the review process and supersedes older process/gate wording.

## 6. Stale branch/service assumptions found and resolved

### R0-S01 — stale service RULES assignment

Found:
- `RULES.md` still said the current assignment was only the technical plan and that Leva was currently assigned to the final PLAN.

Why stale:
- P0–P5 are already implemented in #373 and current WORKFLOW assigns Mira's new whole-feature review.

Resolution:
- RULES local section updated to retain only lasting task rules and delegate current assignment/state to WORKFLOW.
- service commit: `4d2e86d866a5db2c51857529fda655573feae614`.

Classification: service-process stale state, **not** #373 implementation defect.

### R0-S02 — TASK completion gate omitted current CI/acceptance order

Found:
- TASK completion text said independent whole-feature PASS → owner merge.

Conflict:
- current AGENTS requires Mira whole-feature review → independent review → applicable coordinator CI/checks/browser acceptance → owner merge.

Resolution:
- TASK completion criterion aligned with current AGENTS and the new R0–R18 review was added to current status.
- service commit: `40f28e8cf5fd2dcd8b017735a8fec6451e6cf0f0`.

Classification: service-process stale state, **not** #373 implementation defect.

### R0-S03 — PLAN contains design-time operational status/order text

Found:
- PLAN §1 still says only technical design is complete and implementation/P0 have not started.
- P5 process wording was authored under an older gate order.

Assessment:
- these are historical design-time/process statements; PLAN's technical requirements remain canonical.
- current operational state and current review/CI order must come from WORKFLOW and current AGENTS.

Resolution:
- PLAN now explicitly states that operational status and review/CI gate order are governed by current AGENTS/WORKFLOW.
- service commit: `deb19890bbde233ca3782c802734c8ce2fa50d71`.

Classification: service-process stale state, **not** #373 implementation defect.

### R0-S04 — implementation PR body is operationally stale

Found:
- #373 body still describes the R4-C01 candidate and says Mira should complete the prior corrected-head route.
- current WORKFLOW instead requires the first valid independent full R0–R18 review.

Assessment:
- PR body is not the operational source of truth for #369; WORKFLOW is.
- no implementation conclusion may rely on that stale body text.

Resolution for R0:
- bounded explicitly here; no code change required.
- current task state remains in WORKFLOW.

Classification: stale PR metadata, **not** #373 implementation defect.

## 7. Branch assumptions that remain valid

Verified against current main/project state:
- #373 target is still `main`;
- stable implementation head is unchanged at R0 baseline;
- product phase remains pre-release/UI-UX priority;
- Stage 6 external behavior is not a current #373 requirement by itself;
- PLAN D-06–D-08 core boundaries remain the task contract: GitHub/browser-only preview use, shared product UI/routes/application behavior, external infrastructure substituted, durable save not required;
- P6 deployed Pages verification remains post-merge;
- service PR #369 never merges.

## 8. R0 unavailable/pending checks

None within R0 scope.

R0 does not require CI, browser acceptance, runtime execution, or implementation behavior verification. Those belong to later R-blocks and later gates.

## 9. R0 closure criteria

All R0 plan items are covered:
- exact #373 head fixed;
- current main fixed;
- merge base fixed;
- full PR commit/file/addition/deletion census fixed;
- complete current-main-only commit/file/addition/deletion census fixed;
- current-main-only changes inspected;
- current AGENTS fully read;
- current project baseline and phase checked;
- no current-main product/source-of-truth drift after merge base;
- no already-landed/conflicting product implementation in main-only delta;
- stale service/branch assumptions identified and either corrected or explicitly bounded.

Final stability recheck after committing this evidence: PASS. #373 remains `9206ffe586479c1149f4409e4222490507a78136`; current main remains `a990bff7d1f41933733c8d6cbcee2d66f7286b6d`; merge base remains `34ba66a583c1920dec2483a3ac1f2a5cc62575e0`; PR census and ahead/behind counts are unchanged. R0 is closed.
