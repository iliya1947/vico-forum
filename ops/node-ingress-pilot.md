# Vico Node ingress pilot

This candidate is **not** a public production release. It binds only to
`127.0.0.1`; a controlled local reverse proxy is required. Do not bind a
container service or the Windows fixture directly to the Internet. The pilot
does not claim working Google login, mail registration, attachments, or
transfer of Cloudflare per-client ingress and abuse protections to Node.

## Build and start

From the repository root, use the pinned Node version in `.node-version`
and pnpm version in `package.json`:

```sh
corepack pnpm install --frozen-lockfile
corepack pnpm exec react-router build --config vite.node.config.ts
NODE_ENV=production node scripts/node-ingress.mjs
```

Set these in process secrets/configuration, never commit them:

- `VICO_PUBLIC_ORIGIN`: canonical HTTPS origin, exactly the address users visit.
- `VICO_INGRESS_TOKEN`: independent random base64url value (at least 32 bytes),
  known only to the local proxy and runner.
- `BETTER_AUTH_SECRET`: independent random auth secret.
- `VICO_NEON_LOCALIZATION_URL`, `VICO_NEON_WEB_URL`: two verified Neon runtime
  roles (not owners/migrators) over TLS with explicit `sslmode=verify-full`
  as the sole DSN query option. The pinned driver does not enforce libpq
  `channel_binding` options from the DSN; this pilot rejects them, rather
  than pretending to enforce an additional policy.
  Check database identity, grants, migration head, and authenticated reads and
  writes on an isolated branch before any production connection. The launcher
  is not a grant or migration verifier. Do not run migrations at startup.
- `PORT`: optional local port (default 47125).
- Diagnostics hook: `handleHttp` in `scripts/node-ingress.mjs` is the entry
  to wrap before `createServer`. The diagnostic implementation is separate.

## Ingress boundary and acceptance

Use an authenticated/allowlisted HTTPS ingress for a private dry run and an
isolated branch with synthetic accounts/data. The local proxy validates the
public Host, strips every client copy of `X-Vico-Ingress-Token` and injects the
configured token only on the loopback hop. Preserve the exact public Host, the
original browser Origin, secure response cookies, transport cancellation and
streaming. Do not include the token in error pages, access logs or browser
configuration. The app ignores forwarded IP headers; the original Worker
platform source evidence is unavailable, so Node is not yet a substitute for
the public authentication abuse boundary.

Verify real browser login, reading, publication and reopening using the public
HTTPS origin, and verify that the ingress does not expose the pilot to
unauthorized users. Treat `/healthz` as process/assets readiness only. Do not
promote a provider which cannot guarantee the ingress checks. A hosted
platform expecting an app on `0.0.0.0` cannot point directly at this runner:
a separately approved local proxy needs to bind and enforce the boundary.
No domain, proxy instance, database or deployment changes are performed by
this patch.
