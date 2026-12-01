# Лена — UI progress preview

## P2-B14 Owner / CORRECTION REQUIRED

Base accepted through B13: `203c1083e03d93183775dff763d11d016e3d39f5`.
Reviewed B14 head: `172344ae9b17a7a4241fed17b9181899c7ac991b`.

Mira completed the full bounded source review and CI. Correct the current B14 block only:

1. CI `46558976317` database is green, but checks fails Typecheck:
   - `owner-capabilities.test.ts:87,91,97`: `changed` is `unknown` (TS18046);
   - `owner-history.ts:69`: invalid direct typed-state → `Record<string, unknown>` conversion (TS2352).
2. Owner Integrations currently reports `generationEnabled:false` and `generationAdmissionWired:false` even though the same baseline B13 request context has generation action enabled and admission connected. Production derives those facts from the actual contexts and the real Owner UI displays them. Make the B14 Monitoring/Overview facts truthful for the selected localization scenario while keeping provider/enqueuer/consumer unwired.

Done when type safety is restored, targeted regression coverage proves runtime/Monitoring coherence (including disabled generation), the full B13→B14 bounded diff is source-checked, and a new exact #385 head is handed to Mira.

Do not start B15/P3. Do not run PR CI; Mira owns the coordinator gate.
