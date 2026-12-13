import { useCallback, useEffect, useRef, useState } from "react";
import { useFetcher } from "react-router";
import type { ForumMutationError, TopicReadCoverage } from "./mutations.server";

type ReadProps = { actorId: string; sessionStamp: string; postId: string | undefined; windowKey: string };
type Attempt = { sequence: number; postId: string };
type Ledger = {
  windowKey: string; postId?: string; attempted: ReadonlySet<string>;
  next: number; pending: Attempt[]; covered: ReadonlySet<string>;
};

// A real presentation may offer an attempt. Rerenders and completing requests
// do not. A new window consumes its opportunity even if the same target is
// already being submitted from the previous window.
function present(ledger: Ledger, windowKey: string, postId: string | undefined): Ledger {
  let attempted = ledger.windowKey === windowKey ? ledger.attempted : new Set<string>();
  let { next, pending } = ledger;
  if (postId && !attempted.has(postId) && !ledger.covered.has(postId)) {
    attempted = new Set([...attempted, postId]);
    if (!pending.some(attempt => attempt.postId === postId)) {
      pending = [...pending, { sequence: next++, postId }];
    }
  }
  return { ...ledger, windowKey, postId, attempted, next, pending };
}

/** Keyed by admitted actor/session/topic. Reader windows are not request owners. */
export function TopicReadMarker({ actorId, sessionStamp, windowKey, postId }: ReadProps) {
  const [ledger, setLedger] = useState(() => present({
    windowKey, attempted: new Set(), next: 0, pending: [], covered: new Set(),
  }, windowKey, postId));
  if (ledger.windowKey !== windowKey || ledger.postId !== postId) {
    // Derive the current delivery before reconciling children. Only a mounted
    // attempt actually submits. The React key is local and never sent.
    setLedger(present(ledger, windowKey, postId));
  }
  const finish = useCallback((attempt: Attempt, matched: boolean) => {
    setLedger(current => {
      if (!current.pending.includes(attempt)) return current;
      return {
        ...current, pending: current.pending.filter(p => p !== attempt),
        covered: matched && current.postId === attempt.postId
          ? new Set([...current.covered, attempt.postId]) : current.covered,
      };
    });
  }, []);
  return <>{ledger.pending.map(attempt => <ReadAttempt key={attempt.sequence}
    attempt={attempt} actorId={actorId} sessionStamp={sessionStamp} finish={finish} />)}</>;
}

function ReadAttempt({ attempt, actorId, sessionStamp, finish }: {
  attempt: Attempt; actorId: string; sessionStamp: string;
  finish: (attempt: Attempt, matched: boolean) => void;
}) {
  const { submit, state, data: result } = useFetcher<TopicReadCoverage | ForumMutationError>();
  const started = useRef(false);
  const [settled, setSettled] = useState(false);
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    const done = () => setSettled(true);
    void submit({ intent: "markTopicRead", editorActorId: actorId, postId: attempt.postId },
      { method: "post" }).then(done, done);
  }, [actorId, attempt, submit]);
  useEffect(() => {
    if (!settled || state !== "idle") return;
    finish(attempt, !!result && typeof result === "object" && "operation" in result
      && result.operation === "topicReadCoverage" && result.coveredPostId === attempt.postId
      && result.sessionStamp === sessionStamp);
  }, [attempt, finish, result, sessionStamp, settled, state]);
  return null;
}
