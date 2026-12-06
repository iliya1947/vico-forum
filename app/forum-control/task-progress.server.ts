import type { TaskProgress } from "./request-store.server";
import { InvalidReadCursorError, scopedReadCursor } from "./read-cursor.server";
import { InvalidTransportInput } from "./transport-wire.server";
import { maxReceiptGitHubSubrequests } from "./github-transport.server";

// Reserve eight of the plan's 50 external subrequests for non-receipt work.
// Count the worst case even for already published receipts: the comment may
// have disappeared, a token may expire, or publication may race.
export const taskProgressPageSize = Math.floor((50 - 8) / maxReceiptGitHubSubrequests);

/** A target may span pages, but its original step coordinates never change.
 * Receipt-only cursors also bind the exact visible retained sequence. */
export async function taskProgressPage(secret: string, grantId: string, progress: TaskProgress, cursor: unknown) {
  const codec = await scopedReadCursor(secret, [grantId, "task-progress",
    progress.taskId, progress.digest, progress.coverage,
    ...(progress.coverage === "receipts-only" ? [progress.steps.map(step => step.row?.id ?? null)] : [])]);
  let offset = 0;
  if (cursor !== undefined) {
    let decoded: unknown;
    try { decoded = await codec.decode(cursor); }
    catch (error) {
      if (error instanceof InvalidReadCursorError) throw new InvalidTransportInput();
      throw error;
    }
    if (typeof decoded !== "number" || !Number.isSafeInteger(decoded) || decoded < 1 ||
        decoded >= progress.steps.length) throw new InvalidTransportInput();
    offset = decoded;
  }
  const steps = progress.steps.slice(offset, offset + taskProgressPageSize);
  const next = offset + steps.length;
  return { steps, nextCursor: next < progress.steps.length ? await codec.encode(next) : null };
}
