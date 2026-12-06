import type { PreparedStep } from "./prepared-task.server";

const nonblank = (value: unknown): value is string => typeof value === "string" && value.trim().length > 0;

export function parseAffectedSignals(value: unknown): string[] | null {
  if (typeof value !== "string") return null;
  try {
    const parsed: unknown = JSON.parse(value);
    if (!Array.isArray(parsed) || parsed.length > 100 || !parsed.every(nonblank) ||
        new Set(parsed).size !== parsed.length || JSON.stringify(parsed) !== value) return null;
    return parsed;
  } catch { return null; }
}

/** A frozen Help signal claim cannot be applied twice in one ordered target.
 * Check each step against earlier steps only: a superseded review may include
 * its own direct signal in the affected set. Native validators still own the
 * individual baselines and the writer still reports the actual effects. */
export function hasOverlappingHelpTerminalClaims(steps: readonly PreparedStep[]): boolean {
  const terminal = new Set<string>();
  for (const { op, args, preconditions } of steps) {
    if (op !== "resolve_help_signal" && op !== "set_topic_solved" && op !== "set_best_answer" &&
        op !== "set_help_solution_moderation" && op !== "confirm_help_duplicate") continue;
    const direct = op === "resolve_help_signal" && typeof args.signalId === "string" ? args.signalId : undefined;
    const affected = parseAffectedSignals(preconditions.find(({ name }) => name === "affectedSignalIds")?.value) ?? [];
    if ((direct !== undefined && terminal.has(direct)) || affected.some(id => terminal.has(id))) return true;
    if (direct !== undefined) terminal.add(direct);
    for (const id of affected) terminal.add(id);
  }
  return false;
}
