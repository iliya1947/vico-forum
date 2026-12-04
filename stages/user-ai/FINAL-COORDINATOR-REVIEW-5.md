# User AI — final assembled coordinator review 5

04.12.2026, Business-Мира. Task №2 / draft #403 `feature/user-ai-u1`.

Reviewed exact #403 head: **`10de1d9e99b8f42ff7dba08c5cfccee4e4035b6d`**.  
Current main at closure: **`9a7921d18c3ab2c36f99a8c32e48888e14dc9acc`**.  
#403: 103 commits / 137 cumulative paths.

## 1. Review method and currentness

Review 4 already completed the full assembled U1–U6 source/contract/blast-radius pass on exact predecessor `d9c5011dc284d8d1714a2bddc8b1be4cacb9b229`. The new implementation head is exactly one correction commit above that predecessor.

For this review Business-Мира:

1. read the complete one-commit correction delta `d9c5011... → 10de1d9...`: 6 files, with production changes limited to `app/consultant/placement.server.ts` and the placement/navigation branch of `app/consultant/navigation.server.ts`;
2. inspected the changed tests and native-PG regression;
3. traced reverse consumers through `app/routes/consultant.ts`, final `ForumOutputSnapshot`, native category/section readers, Category/Help UI and canonical structure move path;
4. revalidated the previously source-closed F01-R1/F03/F04/F05/F06/F07-R1 classes against the unchanged implementation and the changed call sites;
5. checked ordinary explicit category browse, category placement, Help creation, create deny/AP-10, final currentness and late `1 usable section → 0` behavior;
6. checked current-main drift. Since the author handoff baseline, later `main` commits change only `AGENT_LOGIC_ERRORS.md`; no User AI/product/runtime/workflow/dependency source changed.

This is a whole-result review by exact lineage plus the complete correction/blast-radius revalidation, not a claim that unchanged generated snapshots were reread line-by-line.

## 2. FINAL-F02-R2 correction status

The correction closes the original R2 state:

1. a category with zero usable ordinary child sections is no longer a placement/no-hit destination;
2. nonempty categories remain truthful browse intermediaries;
3. explicit browse of an empty category remains allowed;
4. create deny and `topics.create` restriction do not gain publication authority;
5. the final evidence predicate now detects late `1 usable section → 0`;
6. the stale category card is not published after that transition;
7. no new SQL query, permission model, provider call, external I/O or Stage-6 dependency was introduced.

The original **FINAL-F02-R2 is therefore corrected as far as its stated stale-category predicate is concerned**.

## 3. FINAL-F02-R3 — OPEN / blocking residual, confirmed by Business-Лёва

Per the direct owner rule, Business-Мира did not independently classify the following observation as a defect. It was sent to Business-Лёва for technical qualification.

Business-Лёва verdict on frozen exact `10de1d9...`: **current User AI v1 defect** for the healthy no-hit late-`1→0` branch. Full qualification: [FINAL-F02-LATE-FALLBACK-QUALIFICATION.md](FINAL-F02-LATE-FALLBACK-QUALIFICATION.md).

### Confirmed chain

1. Initial no-hit placement can validly choose a category while it has one usable child section.
2. Before the final native snapshot, the last usable section can be canonically moved away.
3. The new `NavigationEvidenceCheck` correctly recomputes placement inside the final snapshot and returns false for the stale category result.
4. The same final snapshot can already compute the current valid result: Help / `consultantPlacement` / `no-match` when create is allowed.
5. But `app/routes/consultant.ts` discards only the stale result and then calls the generic `fallback()` with `projectDisclosure(null, false)`, rather than preserving/rebuilding the current placement result from the healthy final snapshot.
6. For the supported no-hit request this produces **Search-only**, with no D-31 creation path, despite current authorization and native data being healthy.
7. Therefore the old destination is currentness-safe, but the final result is functionally incomplete under the already accepted D-31/PLAN placement contract.

This is not future-proofing, not a requirement for Stage 6, not a post-snapshot immutability demand and not a request for model retry.

### Explicit non-finding boundary

Business-Лёва separately established that contextual placement falling back to **Home** does not by itself prove the same defect: Home is a valid browse intermediary containing the Help category path. Do not broaden R3 into a requirement that every late invalidation must return a direct Help card.

## 4. Required correction for FINAL-F02-R3

One bounded correction only:

1. In the healthy no-hit late-`1→0` case, when the final native snapshot invalidates the old category placement, the final result must retain or rebuild a **current valid placement/create path** from that same authoritative native state.
2. With current create allow, the result may be current Help, another justified usable Section/category intermediary, or the already permitted bounded clarification; **Search-only is not sufficient** for this confirmed branch.
3. Do not publish the stale category card.
4. Do not add provider/model retries, external I/O, mutable writes or a second authority system inside the final snapshot.
5. Preserve deny/unavailable fail-closed behavior. Do not promise creation when permission/AP-10 forbids it.
6. Preserve ordinary explicit empty-category browse, valid nonempty category browse, Section/Help behavior and the accepted contextual Home intermediary.
7. Preserve all previously source-closed F01-R1/F03/F04/F05/F06/F07-R1 mechanisms.
8. Add regressions that distinguish:
   - healthy no-hit create-allow `1→0` → current actionable placement path, not Search-only;
   - no-hit `1→1` unchanged;
   - initial `0→0` current Help behavior unchanged;
   - create deny/AP-10 remains read-only/fail-closed;
   - contextual Home path is not incorrectly rejected merely because it is not a direct Help card;
   - final recomputation/currentness remains inside the accepted native snapshot and never reuses stale category evidence.
9. Repeat the complete assembled author source/contract/blast-radius self-check and same-class final-fallback scan before handoff.

## 5. Other assembled result

No additional potential finding remained after the available correction/blast-radius/anti-confirmation pass.

Previously source-closed classes remain source-closed on this head:

- FINAL-F01-R1;
- FINAL-F03;
- FINAL-F04;
- FINAL-F05;
- FINAL-F06;
- FINAL-F07-R1.

The direct label/create-overpromise part of FINAL-F02-R1 remains corrected. FINAL-F02-R2 stale-category predicate is corrected; the only open residual is FINAL-F02-R3 above.

## 6. Decision

**Final assembled whole-feature review 5: HOLD** on exact #403 head  
`10de1d9e99b8f42ff7dba08c5cfccee4e4035b6d`.

Open correction package:

1. **FINAL-F02-R3** — healthy no-hit late `1 usable section → 0` invalidates the stale category but degrades the final response to Search-only instead of preserving/rebuilding the current D-31 placement/create path already available in the final native snapshot.

Correction owner: **Business-Лёва**.

No partial handoff. Business-Лёва must correct only the confirmed scope above, scan same-class final-fallback paths, repeat the complete assembled author self-check, and hand Business-Мира one stable exact #403 head.

Final coordinator CI/acceptance is intentionally **not launched** on `10de1d9...`. Only a new SOURCE-CLEAN coordinator review on the corrected stable head permits runtime. After coordinator PASS, independent whole-feature review must be performed by an agent who did not author the final head. Business-Лёва remains ineligible as independent reviewer.

External Stage 6 remains inactive.
