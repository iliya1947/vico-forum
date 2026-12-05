# Independent whole-feature review task — #373 exact 9206ffe5

Implementation PR #373 stable exact:

`9206ffe586479c1149f4409e4222490507a78136`

## Assignment

Perform an independent whole-feature review of the complete folded P0–P5 feature on this exact head.

Do not inherit the author or coordinator verdict. Establish the result independently from the current task, PLAN, actual diff/current implementation, relevant dependencies and current Stage/source-of-truth.

Complete all available review scope before returning a verdict. The first finding does not end the pass. If a class of issue is found, check the other applicable instances before handoff.

Classify each confirmed issue as:

- current-task defect;
- unrelated current-Stage defect;
- future work.

Only current-task blockers belong in a correction package.

## Coverage

Review the whole P0–P5 result, including direct blast radius of the latest accepted-mail correction:

- generated real routes/UI/handlers and browser-safe composition;
- virtual/Pages address, history and navigation behavior;
- fetch/XHR/resource dispatch, HTTP/error/redirect/abort behavior;
- auth/session/account and all current synthetic mail-linked flows;
- fixture/capability isolation and actor/reset/disposal boundaries;
- attachments and Blob lifetime;
- browser acceptance/anti-drift contracts and relevant tests.

Use prior personal review evidence only where AGENTS.md permits reuse after confirming the underlying code/conditions remain unchanged; do not adopt another agent's verdict as evidence.

## Handoff

Return one PASS/HOLD report for the entire available scope on this exact head, with:

- confirmed findings and classification;
- checked blocks and factual evidence;
- unavailable checks and reason;
- exact-head stability statement.

Do not launch CI/acceptance, modify implementation, merge, deploy or start P6.
