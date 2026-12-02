# agents/Миры.md — личная рабочая память Миры

- Service PR #369; canonical PLAN.md; stacked P0→P5, then P6.
- P0/P1 PASS. P2 whole-stage coordinator PASS exact `57637a768ce71161289b20c7e088a9e54c19b015`.
- P3 Draft #412 current stable exact `8f1e204f4ec4a422e5313037655192782813af47`.
- Seventh correction increment from `33182e33…`: exactly one commit, one file `app/ui-preview/p3/forum-interactions.test.tsx`, +52 −11; no product/P2/schema/dependency/public-contract changes.
- Mira completed renewed whole corrective-diff + complete Complaint-flow + blast-radius source review: **PASS, no new finding**.
  1. P3-F43: one real Note submit reaches exact v4/one-note projection, rendered exact note, cleared/enabled current Note form, and stale v3 Decision form with retained outcome/reasoning before local recovery.
  2. P3-F44: one real recovered Decision submit reaches exact resolved v5/not-confirmed projection; submitted form is detached, current Decision form absent and exact reasoning rendered before queue/history continuation.
  3. P3-F45: one real Appeal resolution reaches same Appeal resolved/overturned/effective-confirmed projection; submitted resolve form is detached, current resolve form absent and exact reasoning rendered before downstream queue/history/notification checks.
- History assertions now additionally prove exactly one noted, decided and appeal-resolved event, strengthening no-replay semantics.
- Product views/P2 projections make every new combined assertion reachable: Note ack clears draft while revalidation updates item/version; stale Decision state persists by same Case component identity; resolved Decision replaces its form with article; resolved Appeal replaces its form and renders reasoning/effective outcome.
- Timeout hierarchy checked: five new/combined 10s boundaries replace six default 1s boundaries (+44s maximum); enclosing local scenario budget increases 100s→150s. No global timeout, sleep, retry or arbitrary polling.
- Existing same-class exclusions remain valid: recovered Decision acknowledgement is local React state; notification redirect/context GET are different mechanisms; participant Appeal submit and priority transitions already bounded.
- Execution on `8f1e204f…` is unverified. **Next allowed action: coordinator CI on this exact head.**
- P3 HOLD until execution verification. After P3 PASS, P4 → Лёва; after P4 PASS, P5 → Лёва.
- P4/P5/Stage 6 inactive.
