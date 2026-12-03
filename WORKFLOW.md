# WORKFLOW.md — текущее оперативное состояние

## Final correction coordinator state

Final implementation #373 stable exact:

`f2b8443b0d3e5f547d9899d96c49fd1d56b8214d`

1. **Part 1/3 full correction recheck — SOURCE PASS.**
   - `stages/FINAL-CORRECTION-COORDINATOR-PART1-R2.md`
2. **Part 2/3 whole-feature source/blast-radius P0–P5 — SOURCE PASS.**
   - `stages/FINAL-CORRECTION-COORDINATOR-PART2.md`
3. **Part 3/3 fresh exact-head gates — HOLD.**
   - `stages/FINAL-CORRECTION-COORDINATOR-PART3.md`

## Part 3 result

24 applicable non-skipped workflow runs completed:

- **22 SUCCESS**
- **2 FAILURE**

CI `database`: SUCCESS.
20 connected acceptance workflows: SUCCESS.
Both Manual PR test controls: SUCCESS.

Open current-task defects:

- **FC-GATE-F01:** BFCache acceptance observation incorrectly classifies browser-local `blob:` attachment load as unexpected network, aborting canonical browser acceptance at the BFCache case.
- **FC-GATE-F02:** `.github/scripts/ui-preview-publication.test.mjs` has two `no-regex-spaces` lint errors introduced by the publication-concurrency correction.

Because browser acceptance stopped at the BFCache case and CI checks stopped at lint, later canonical browser cases and later CI checks are not execution-PASS on this head.

## Next separate step

Hand Lena **FC-GATE-F01 + FC-GATE-F02 as one correction package** on exact `f2b8443b…`.

After a new stable head:
correction source/blast-radius recheck → full fresh `run:ci` + `run:acceptance` → only then coordinator PASS → independent whole-feature review Mark → owner merge → P6.

#373 remains open/draft. Service #369 never merges.
