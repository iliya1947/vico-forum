# U34 — legacy routes and intentionally unfinished surfaces

Exact pin `00519eb6b26eee4fe212185142b5db96ca57b0f4`. Six independent x-high source reports, not browser/PASS. Working Auth/Settings/Admin routes are not replaced by shared placeholders; known legacy destinations stay real and guarded. Public information pages/drafts, Infrastructure and future Security groups are explicitly unfinished. Unknown historical feature names and old fragment-only navigation have broader product/runtime acceptance OPEN.

| Root | Independent reporters | Evidence |
|---|---|---|
| U34-users-error | 6.2 Astra, 6.2 Sol, 6.1 Terra, 6 Astra | Legacy Users route establishes target/access, but its denied/signed-out/unavailable branch lacks the standard localized forum error UI and sign-in recovery. Exact browser fallback not observed. `app/routes/under-development.tsx:11-32`, root/locale and canonical `admin-users.tsx`. |
| U34-404-copy | 6.2 Astra | Old user/edit routes correctly return 404 for missing object, but standard fallback describes wrong object types. `admin-user.tsx:16-26`, `post-edit.ts:23-33`, `app/forum/ui.tsx:398-405`. |
| U34-edit-refusal | 6.2 Astra, 6.2 Sol | Legacy post editor can redirect to the topic and leave it reading without explaining why editing didn't open. Canonical writer still guards the command; no bypass. `app/routes/post-edit.ts:17-31`, `topic.tsx:236-242`, `views.tsx:2651-2661`. |
| U34-auth-return | 6.2 Sol | Header Sign in on Forgot/Resend can return to the recovery page, whereas the in-page link preserves the original safe destination; not a failure of session authentication. `auth-controls.tsx:100-140`, `credential-path.ts:3-16`, `credential-view.tsx:49-56`. |

- Important correction after verifying actual Worker injection: [AP-10 composition](AP10-COMPOSITION-CORRECTION-2026-12-11.md). Do not count raw-only inference for protected admin reads/actions. Independent Astra6.2, Terra6.1 and Sol6.1 all checked wrapper plus root verification. Separate ordinary edit UI does not contradict that administrative wrapper.
- Open (not scored): header differences for fixed legacy redirects whose targets independently check permission (6 Sol); actual locale/HTTP recovery, chooser section hash on older links, no-JS old fragment/editor, deployed binding/release. Unfinished functions are not treated as broken live implementations.
- No execution, changes, real identity/data, CI, production, provider, Codex, or reproduction.
