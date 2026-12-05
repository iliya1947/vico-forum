import {
  CONSULTANT_MAX_BODY_BYTES, CONSULTANT_MAX_QUESTION_LENGTH,
  type ConsultantPage, type ConsultantRequest, type ConsultantResult, type ConsultantReplayStatus,
} from "./contract";
import { isRetrievalTopicHref } from "../forum/retrieval-presentation";

const MAX_TURNS = 12;
const none = (): ConsultantPage => ({ kind: "none" });

/** Extract only the bounded identity of one canonical topic card. The server
 * still rehydrates this hint; no href or transcript is sent as authority. */
function topicCardId(card: ConsultantResult["cards"][number]): string | undefined {
  if (card.feature !== "search" || !["retrievalRelatedTopic", "topicLabel"].includes(card.labelKey)) return undefined;
  const path = /^\/([^/?#]+)\/topics\/([^/?#]+)(?:#[^?]*)?$/u.exec(card.href);
  if (!path || !isRetrievalTopicHref(path[1], card.href)) return undefined;
  return decodeURIComponent(path[2]);
}

function cleanText(value: string, limit: number): string | undefined {
  if (value.length > limit || Array.from(value).some(char => {
    const code = char.charCodeAt(0);
    return (code < 32 && code !== 9 && code !== 10 && code !== 13) || code === 127;
  })) return undefined;
  return value;
}
function safeId(value: string): string | undefined {
  return value && value.trim() === value && value !== "." && value !== ".." && !/[\r\n\t]/u.test(value)
    ? cleanText(value, 200) : undefined;
}

/** Reconstruct the allowlisted DTO. Never spread a view model, form or editor state into a request. */
export function boundedConsultantPage(page: ConsultantPage): ConsultantPage {
  switch (page.kind) {
    case "none": return none();
    case "search": return { kind: "search", term: cleanText(page.term, 200) ?? "" };
    case "topic": {
      const topicId = safeId(page.topicId);
      const postId = page.postId === undefined ? undefined : safeId(page.postId);
      return topicId && (page.postId === undefined || postId !== undefined)
        ? { kind: "topic", topicId, ...(postId === undefined ? {} : { postId }) } : none();
    }
    case "category": {
      const categoryId = safeId(page.categoryId);
      return categoryId ? { kind: "category", categoryId } : none();
    }
    case "section": {
      const sectionId = safeId(page.sectionId);
      return sectionId ? { kind: "section", sectionId } : none();
    }
    case "editor": {
      const tagIds = page.tagIds?.map(safeId);
      // An explicitly empty selection is known; an omitted, invalid or
      // over-cap selection is unknown. Never turn clipping into completeness.
      const tags = tagIds && tagIds.length <= 8 && tagIds.every((id): id is string => id !== undefined) ? { tagIds } : {};
      if (page.destination === "help") return { kind: "editor", destination: "help", ...tags };
      const sectionId = safeId(page.sectionId);
      return sectionId ? { kind: "editor", destination: "section", sectionId, ...tags } : none();
    }
  }
}

export interface ConsultantTurn {
  readonly id: string;
  readonly question: string;
}
interface Consultation {
  readonly id: string;
  readonly draft: string;
  readonly page: ConsultantPage;
  readonly turns: readonly ConsultantTurn[];
  readonly result: ConsultantResult | null;
  readonly pending: boolean;
  readonly replayStatus: ConsultantReplayStatus | null;
  readonly error: "invalid" | "unavailable" | "changed" | null;
}
export interface ConsultantSession {
  readonly actor: string | null;
  readonly binding: string | null;
  readonly suspended: boolean;
  readonly revoked: boolean;
  readonly consultation: Consultation | null;
}
export interface PendingConsultantTurn {
  readonly actor: string;
  readonly binding: string;
  readonly generation: number;
  readonly request: ConsultantRequest;
  readonly signal: AbortSignal;
}

/** A replaceable, instance-local memory boundary; not a browser or server persistence layer.
 * A single instance lives inside the mounted locale shell, never a module singleton. */
export function createConsultantStore(randomId: () => string = () => crypto.randomUUID()) {
  let state: ConsultantSession = { actor: null, binding: null, suspended: false, revoked: false, consultation: null };
  let generation = 0;
  let pending: { turn: PendingConsultantTurn; controller: AbortController } | null = null;
  const subscribers = new Set<() => void>();
  const publish = (next: ConsultantSession) => {
    state = next;
    subscribers.forEach(listener => listener());
  };
  const update = (next: Consultation) => publish({ ...state, consultation: next });
  function cancel() {
    generation++;
    const old = pending;
    pending = null;
    old?.controller.abort();
  }
  function reset(actor: string | null, binding: string | null = null) {
    cancel();
    publish({ actor, binding, suspended: state.suspended, revoked: false, consultation: null });
  }
  function end() {
    cancel();
    publish({ ...state, consultation: null });
  }
  function observeIdentity(actor: string | null, binding: string | null) {
    if (!actor || !binding) { actor = null; binding = null; }
    if (state.actor !== actor || state.binding !== binding) reset(actor, binding);
  }
  function suspend() {
    if (state.suspended) return;
    cancel();
    const current = state.consultation;
    publish({ ...state, suspended: true, consultation: current ? {
      ...current, result: null, pending: false, replayStatus: null,
      error: current.pending || current.result || current.replayStatus ? "changed" : current.error,
    } : null });
  }
  function resume() {
    if (state.suspended) publish({ ...state, suspended: false });
  }
  function start(actor: string, page?: ConsultantPage) {
    if (state.actor !== actor || !state.binding || state.suspended || state.revoked) return;
    if (state.consultation) {
      if (page) {
        const nextPage = boundedConsultantPage(page);
        if (JSON.stringify(nextPage) !== JSON.stringify(state.consultation.page)) {
          cancel();
          update({ ...state.consultation, page: nextPage, pending: false, result: null, replayStatus: null,
            error: state.consultation.pending || state.consultation.result || state.consultation.replayStatus ? "changed" : state.consultation.error });
        }
      }
      return;
    }
    update({ id: randomId(), draft: "", page: page ? boundedConsultantPage(page) : none(),
      turns: [], result: null, pending: false, replayStatus: null, error: null });
  }
  function invalidateObservation(pageChanged: boolean) {
    const current = state.consultation;
    if (!current) return;
    // No permission inventory is mirrored in the browser. Conservatively drop
    // all cards (including public ones) when their authorization observation
    // becomes stale. Keep the consultation ID, questions and unsent draft.
    cancel();
    update({ ...current, page: pageChanged ? none() : current.page, result: null, pending: false, replayStatus: null,
      error: current.pending || current.result || current.replayStatus ? "changed" : current.error });
  }
  function setDraft(actor: string, value: string) {
    const current = state.consultation;
    if (state.actor === actor && state.binding && !state.suspended && !state.revoked && current) {
      update({ ...current, draft: value.slice(0, CONSULTANT_MAX_QUESTION_LENGTH), error: null });
    }
  }
  function prepare(actor: string): PendingConsultantTurn | null {
    const current = state.consultation;
    if (state.actor !== actor || !state.binding || state.suspended || state.revoked || !current || pending) return null;
    const question = cleanText(current.draft.trim(), CONSULTANT_MAX_QUESTION_LENGTH);
    if (!question) { update({ ...current, replayStatus: null, error: "invalid" }); return null; }
    const last = current.result?.cards.length === 1 ? current.result.cards[0] : undefined;
    const selectedTopicId = last?.feature === "search" ? topicCardId(last)
      : current.page.kind === "topic" ? current.page.topicId : undefined;
    const request: ConsultantRequest = {
      consultationId: current.id, turnId: randomId(), question, page: boundedConsultantPage(current.page),
      ...(last || current.result?.clarification ? { continuation: {
        ...(last ? { selectedFeature: last.feature } : {}),
        ...(selectedTopicId ? { selectedTopicId } : {}),
        ...(current.result?.clarification ? { clarifyIntent: current.result.clarification } : {}) } } : {}),
    };
    if (new TextEncoder().encode(JSON.stringify(request)).byteLength > CONSULTANT_MAX_BODY_BYTES) {
      update({ ...current, replayStatus: null, error: "invalid" }); return null;
    }
    const controller = new AbortController();
    const turn: PendingConsultantTurn = { actor, binding: state.binding, generation, request, signal: controller.signal };
    pending = { turn, controller };
    update({ ...current, draft: "", result: null, pending: true, replayStatus: null, error: null,
      turns: [...current.turns, { id: request.turnId, question }].slice(-MAX_TURNS) });
    return turn;
  }
  function accepts(turn: PendingConsultantTurn): boolean {
    return pending?.turn === turn && !turn.signal.aborted && state.actor === turn.actor && state.binding === turn.binding && !state.suspended && !state.revoked
      && generation === turn.generation && state.consultation?.id === turn.request.consultationId;
  }
  function append(turn: PendingConsultantTurn, result: ConsultantResult): boolean {
    if (!accepts(turn) || result.consultationId !== turn.request.consultationId ||
        result.turnId !== turn.request.turnId || !state.consultation) return false;
    pending = null;
    update({ ...state.consultation, result, pending: false, replayStatus: null, error: null });
    return true;
  }
  function fail(turn: PendingConsultantTurn, error: "invalid" | "unavailable"): boolean {
    if (!accepts(turn) || !state.consultation) return false;
    pending = null;
    update({ ...state.consultation, result: null, pending: false, replayStatus: null, error });
    return true;
  }
  function settleReplay(turn: PendingConsultantTurn, status: ConsultantReplayStatus): boolean {
    if (!accepts(turn) || !state.consultation) return false;
    pending = null;
    // The marker is not a recoverable answer and never starts another request.
    update({ ...state.consultation, result: null, pending: false, replayStatus: status, error: null });
    return true;
  }
  function revoke(turn: PendingConsultantTurn): boolean {
    if (!accepts(turn)) return false;
    cancel();
    publish({ ...state, revoked: true, consultation: null });
    return true;
  }
  return {
    get: () => state,
    subscribe(listener: () => void) { subscribers.add(listener); return () => { subscribers.delete(listener); }; },
    start, setDraft, prepare, append, fail, settleReplay, revoke, end, reset, observeIdentity, suspend, resume, invalidateObservation,
  };
}
export type ConsultantStore = ReturnType<typeof createConsultantStore>;
