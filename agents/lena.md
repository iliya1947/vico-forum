# Лена — UI progress preview

## P3 — Typecheck correction / active

Draft #412 reviewed exact head: `93cdc8c4b20c2f6cdd56f8d21f720681c71515f6`; accepted P2 base `57637a768ce71161289b20c7e088a9e54c19b015`.

Mira reviewed the prior whole P3 scope and the complete lint correction before CI. Coordinator run `46765082339`: Lint SUCCESS; database SUCCESS; Typecheck FAILURE. Downstream Test/build did not run.

Correct the **five root causes as one package**, not 240 individual lines. Full counts and diagnosis are in WORKFLOW.md:

1. Local P3 DOM/Cloudflare ambient-type collision: 198 diagnostics across query helpers/subtypes and runtime anchor append. Keep the fix local and typed; no broad `any`, no project-wide Wrangler/tsconfig workaround.
2. 34 P3-added `getByRole`/within queries use unsupported `exact:true`; preserve the same accessible-name checks without fuzzying them.
3. 5 strict-i18next diagnostics from `key:string`/unknown result; use the existing typed common-key contract.
4. 3 Blob/MediaSource diagnostics at test URL-host callbacks; narrow/prove Blob at the test boundary without weakening the production port.
5. The runtime anchor insertion belongs to the same DOM/Workers collision; preserve create→attach→click→remove browser behavior.

Do not expand into P4/browser artifact work, Stage 6, unrelated warnings, dependency/architecture changes, or broad type suppression. Source-check the whole corrective diff and hand the new stable exact #412 head to Mira. **Do not run PR CI.**
