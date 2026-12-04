# FC-GATE-F03 — Leva execution verification: FAIL / STOP

Assignment: [FINAL-CORRECTION-GATES-R3-VERIFY-TASK.md](FINAL-CORRECTION-GATES-R3-VERIFY-TASK.md), Mira control comment 7392710449. Verification only; no implementation, test or dependency changes.

## Exact candidate and environment

- PR #373 checkout before and after execution: **`15b21a8c808cfadea842b994e43baddf332e6e42`**.
- Parent: `fbea5ba11317b64b62a7316f42cb12161a7a82eb`.
- Real managed Cloud terminal, detached checkout `/workspace/work/verify-fc-gate-f03`.
- **Node v24.21.0, pnpm 12.3.4**, matching project pins; TypeScript **5.9.3**; Wrangler **4.130.0**.
- Existing repository-installed dependencies reused through a node_modules symlink. Package/dependency manifests and lockfile are byte-identical to the earlier installed source; no tracked dependency/source/test files changed.
- Project-pinned Node/pnpm tools were prepared separately under `/workspace/work/verification-tooling`. Official Node archive SHA256 and npm package SHA512 integrity were verified. Corepack's native registry fetch failed; the same official registry artifacts were fetched with the normal inherited-proxy curl client, without disabling TLS or changing network policy.
- Wrangler's supported log directory setting points inside scratch work to avoid the environment's unwritable home log directory. Normal type generation was not skipped or replaced.

## Exact execution and result

From the exact candidate checkout:

```sh
export PATH=/workspace/work/verification-tooling/node-v24.21.0-linux-x64/bin:/workspace/work/verification-tooling/pnpm-12.3.4/package:$PATH
export WRANGLER_LOG_PATH=/workspace/work/verify-fc-gate-f03/work/wrangler-logs
git rev-parse HEAD
pnpm typecheck
```

The package script actually executed:

```text
$ wrangler types && react-router typegen && tsc -b
```

Wrangler completed normal project generation:

```text
wrangler 4.130.0
Generating project types...
✨ Types written to worker-configuration.d.ts
```

Full project `pnpm typecheck` **FAILED, exit 2**, with this compiler diagnostic:

```text
app/ui-preview/p0/action-bridge.ts(52,3): error TS2322: Type 'Request<CfHostMetadata, Cf>' is not assignable to type 'Request<unknown, CfProperties<unknown>>'.
  Type 'Cf' is not assignable to type 'CfProperties<unknown>'.
    Type 'Cf' is not assignable to type 'IncomingRequestCfProperties<unknown>'.
      Type 'Cf' is not assignable to type 'IncomingRequestCfPropertiesBase'.
[ELIFECYCLE] Command failed with exit code 2.
```

Affected source at line 52 is `return clone;` inside the newly annotated `cloneRequest` helper. This is an execution-confirmed candidate typecheck failure, not an unavailable-tooling or registry blocker.

## Targeted tests and boundaries

Selected repository-native follow-up command:

```sh
pnpm exec vitest run app/ui-preview/p0/action-bridge.test.ts app/ui-preview/p0/route-adapter.test.ts
```

**NOT EXECUTED** after the required typecheck failed, following the assignment's FAIL → report and STOP boundary. Those test sources cover clientAction/serverAction and clientLoader/serverLoader delegation, hosted request/URL/pattern/params/context, payload/error/redirect/status semantics; no execution PASS is claimed for them on this head.

After execution, `git diff --exit-code` returned 0; only the untracked dependency symlink and scratch work directory were present. Normal generated Wrangler/router artifacts are ignored repository outputs. No implementation/tests/dependency files were altered, no fix was attempted, no GitHub run:ci/run:acceptance or remote CI-result analysis was performed.

## Handoff

**FAIL / Leva STOP.** Environment verification access is resolved, but the exact candidate does not pass the mandatory full project typecheck. Mira receives this exact failure for the next consolidated correction assignment. No further candidate work or additional verification is authorized to Leva by this task. Coordinator review/fresh gates, Mark's later independent review, owner merge and P6 remain pending.
