Этот файл хранит coordinator review и runtime checkpoint Stage H.

# Stage H — coordinator review

Implementation PR: **#415**. Exact head: `98b97bf8cb3b9d659f15ce9f72f9e90bf469c36c`.
Accepted Stage G base: `0fb128d554cd22b95ef0f33f71f1a162f4030c97`.

## Exhaustive source/contract review

Мира выполнила whole-Stage source review до CI на всех **19 changed files** и затронутых canonical Complaints paths.

Проверено:

- пять H writes: priority override, private note, initial Decision, exact Appeal resolution, global priority weights;
- closed inspection/write schemas, Unicode/text normalization и PostgreSQL integer bounds;
- immutable preparation, public/private projection split, Case/settings versions и exact pending Appeal;
- dependency graph: Case-local writes, settings write/read dependency для Automatic, compound/bulk ordering;
- caller-owned transaction, native actor/Case/settings locks, late grant/task/baseline admission и user-measure admission;
- canonical ComplaintsService/DrizzleComplaintsRepository effects, immutable events, replay fingerprints и settings semantics;
- Decision/Appeal notification fanout: affected author ∪ actual reporters с native dedupe, transactional rollback и one-time replay;
- causal receipts: note→decision→resolved note, weights→Automatic, Appeal without invented Case-version bump;
- stale/ABA, extra-report invalidation, exact Appeal outcome, rollback, lost COMMIT ACK/reconciliation;
- protected complaint evidence route/membership and absence of storage-key leakage;
- real application routing in browser fixture, not fake service success;
- reverse consumers in Stage E/G contracts and shared write/output/status publication paths.

Отдельно проверены и сняты как не-дефекты кандидаты вокруг public Appeal projection, Automatic priority formula, recipient count, notification failure, version limits и same-reviewer policy: реализация соответствует принятому `PLAN.md` и canonical `docs/moderation/COMPLAINTS.md`.

**SOURCE REVIEW PASS** на exact head `98b97bf8cb3b9d659f15ce9f72f9e90bf469c36c`.

Дополнительных подтверждённых current-Stage-H source blocker'ов после полного доступного прохода нет. Это ещё не runtime PASS; coordinator CI/acceptance разрешены только на этом неизменном exact head.
