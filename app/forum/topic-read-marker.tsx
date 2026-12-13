import { useEffect, useRef, useState } from "react";
import { useFetcher } from "react-router";
import type { ForumMutationError, TopicReadCoverage } from "./mutations.server";

type ReadProps = { actorId: string; sessionStamp: string; postId: string | undefined };
type ReadResult = TopicReadCoverage | ForumMutationError;
type Attempt = { postId: string; previous: ReadResult | undefined };

/** Its parent keys this component by admitted actor, session and topic. */
export function TopicReadMarker({ windowKey, ...props }: ReadProps & { windowKey: string }) {
  const [covered] = useState(() => new Set<string>());
  // A different committed reader window is a new delivery, not a background
  // reload of the same one. Its fetcher cannot inherit the old window's result.
  return <ReadWindow key={windowKey} {...props} covered={covered} />;
}

function ReadWindow({ actorId, sessionStamp, postId, covered }: ReadProps & { covered: Set<string> }) {
  const { state, submit, data: result } = useFetcher<ReadResult>();
  const flight = useRef<Attempt | null>(null);
  const parked = useRef(new Set<string>());
  const [settled, setSettled] = useState<Attempt | null>(null);

  useEffect(() => {
    if (state !== "idle") return;
    const current = flight.current;
    if (current) {
      const fresh = result !== current.previous && result !== undefined;
      if (!fresh && settled !== current) return;
      if (fresh && result && typeof result === "object" && "operation" in result && result.operation === "topicReadCoverage"
        && result.coveredPostId === current.postId && result.sessionStamp === sessionStamp) {
        covered.add(current.postId);
      } else {
        // A completed fetch with no matching receipt isn't proof of a write.
        parked.current.add(current.postId);
      }
      // Keep the packet until replaced, so a result committed by React just
      // after the submit promise settles can still prove this exact coverage.
    }
    if (!postId || covered.has(postId) || parked.current.has(postId)) return;
    const packet = { postId, previous: result };
    flight.current = packet;
    const finish = () => setSettled(packet);
    void submit({ intent: "markTopicRead", editorActorId: actorId, postId }, { method: "post" }).then(finish, finish);
  }, [state, result, settled, submit, postId, actorId, sessionStamp, covered]);

  return null;
}
