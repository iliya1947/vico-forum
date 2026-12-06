# Offline compiler for the six-tool Complaint profile

Preparation only. Do not compile inside a Worker, mount the control endpoint,
change environment configuration, install a workflow, or deploy from this draft.

The source bundle `app/forum-control/complaint-read-schemas.mjs` pins expanded
schema SHA-256 `7a2b5ec27495cde0a1dce0a1c0542cef20ebc3ffcbe77debbf9ff6cb1559eabd`.
Its runtime compiler injection is an offline test seam, not the deployment path.
Generate a separate static module on an approved build machine, not on main or
on the live Worker.

With Node 24.22.3, set `AJV` to the local Ajv 6.15.0 `lib/ajv.js` (its own
`fast-deep-equal` resolves to 3.1.3), `ESBUILD` to the installed esbuild 0.28.1
binary, `ACORN` to the Acorn 8.18.0 entry, and `SCOPE` to the eslint-scope 9.1.2
CJS entry. These tools are build/check inputs, not Worker runtime packages.

```sh
set -eu
SCHEMA=app/forum-control/complaint-read-schemas.mjs
OUT=$(mktemp -d)
node scripts/build-complaint-ajv-standalone.mjs "$SCHEMA" "$AJV" >"$OUT/raw.mjs"
"$ESBUILD" "$OUT/raw.mjs" --minify --target=es2022 --legal-comments=inline --format=esm --outfile="$OUT/static.mjs"
printf '%s  %s\n' 32f0135491d39e3a994247a5f07a1d4df3ab271fa5795e6e10e910642a7ab6bc "$OUT/static.mjs" | sha256sum -c -
test "$(git hash-object "$OUT/static.mjs")" = e01e7e7f5d1379ff4f77b39236c5f82a357eb780
node scripts/check-complaint-ajv-standalone.mjs "$SCHEMA" "$AJV" "$ACORN" "$SCOPE" "$OUT/static.mjs"
```

The checker compares accepted and rejected inputs against offline Ajv and
loads the static module in a dependency-free child process with code
generation from strings disabled. Do not set that flag on the generator
or comparator parent; the pinned offline Ajv compiler needs it. Retain the
generated Ajv and fast-deep-equal MIT notices. The exact runtime callback
candidate is `validateComplaintReadStandalone(direction, tool, value)`.
Validation never authorizes a scope or proves a receipt.

Do not check in the generated 1.9 MB module. Any approved runtime integration
must hash-gate that temporary artifact, prove that the final Worker bundle
does not bring in a dynamic compiler, and separately verify its size,
startup, CPU and actual plan limits. The isolated Node check is not a
Workerd acceptance test or a cost guarantee.

## Static App transport smoke check

On a **temporary local copy** of this draft, copy the verified `$OUT/static.mjs`
to `app/forum-control/complaint-read-standalone.mjs` and run:

```sh
node --disallow-code-generation-from-strings scripts/check-complaint-app-static-chain.mjs
```

The script uses the actual static validator, App transport/bridge, ledger and
orchestrator, with synthetic PostgreSQL, bearer/auth, budget counters, domain
data and a fake private App endpoint. There is no live fetch or mount.
It checks cold-start subrequest counts, independent hard stops, lost request
and receipt acknowledgements, and no positive result if the dependency budget
runs out. Remove the temporary copy; do not commit the generated module.
