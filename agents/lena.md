# Лена — unified R0–R18 correction implementation

Assignment: **READY**.

Implementation PR:
#373

Starting exact head:
`9206ffe586479c1149f4409e4222490507a78136`

Canonical task:
`../stages/WHOLE-FEATURE-CORRECTION-PACKAGE.md`

Required result:

- correct all nine current-task findings in one correction package:
  - R4-F01
  - R5-F01
  - R5-F02
  - R6-F01
  - R9-F01
  - R10-F01
  - R11-F01
  - R12-F01
  - R13-F01
- preserve same-class coverage and explicit future-scope exclusions from the canonical package;
- add/update regression evidence that rejects the reviewed faulty head for every finding;
- perform one complete author self-check over the entire correction;
- hand back one stable exact #373 head to Mira only after the full package is complete.

Do not hand findings back one by one. If a real blocker or required technical-plan redesign is discovered, record it and return HOLD with the whole package state.

Do not run coordinator CI/Chromium/connected acceptance, independent review, merge, deploy or P6.

After complete handoff: Lena STOP; Mira owns corrected-head review.
