import { ForumStorageUnavailableError } from "../../../db/forum-storage-error";
import type { ForumReader, ForumHelpSolutionsFilters, ForumHelpAttentionVisibility, ForumHelpQuestionSummary,
  ForumAttentionQueueCase, ForumAttentionQueueCounts, ForumHelpAttentionState, ForumHelpSimilarMatchSource,
} from "../../../db/forum-repository";
import { HELP_SOLUTIONS_CATEGORY_ID, HELP_SOLUTIONS_SERVICE_SECTION_ID } from "../../../db/forum-identifiers";
import type { P2ForumState, Topic } from "./forum-state";

export type HelpReader = Pick<ForumReader, "readHelpSolutionsAll" | "readHelpSolutionsOpen" | "readHelpSolutionsActive"
  | "readHelpSolutionsNeedsAttention" | "readHelpAttentionCases" | "readHelpAttentionCounts" | "readHelpSolutionsSolved"
  | "readHelpSolutionsMine" | "readHelpSolutionsWantToHelp" | "readHelpSolutionsForMe"
  | "searchHelpSolutionsSimilar" | "readPendingHelpDuplicateAppeal" | "readHelpSignal">;

export function createP2HelpReader(state: P2ForumState, fault?: "searchHelpSolutionsSimilar" | "readHelpSignal"): HelpReader {
  const help = () => [...state.topics.values()].filter(row => !row.hidden && row.sectionId === HELP_SOLUTIONS_SERVICE_SECTION_ID);
  const order = (a: Topic, b: Topic) => state.activity(b).getTime() - state.activity(a).getTime() || b.id.localeCompare(a.id);
  const original = (id: string | null) => {
    const topic = id ? state.visibleTopic(id) : undefined;
    return topic ? { id: topic.id, title: topic.title } : null;
  };
  const best = (topic: Topic) => topic.bestAnswerPostId ? state.visiblePost(topic.bestAnswerPostId) : undefined;
  const pendingSignals = (visibility: ForumHelpAttentionVisibility) => [...state.signals.values()].filter(row =>
    row.status === "pending" && visibility.signalKinds.includes(row.kind)
    && state.visibleTopic(row.topicId)?.sectionId === HELP_SOLUTIONS_SERVICE_SECTION_ID
    && (!row.targetPostId || state.visiblePost(row.targetPostId)?.topicId === row.topicId));
  const attention = (topic: Topic, visibility: ForumHelpAttentionVisibility): ForumHelpAttentionState => {
    const rows = pendingSignals(visibility).filter(row => row.topicId === topic.id);
    const signals: ForumHelpAttentionState["signals"] = {};
    for (const row of rows) signals[row.kind] = (signals[row.kind] ?? 0) + 1;
    return { signals, totalSignals: rows.length, appeal: visibility.appeals && Boolean(state.duplicates.get(topic.id)?.appeal),
      ...(visibility.signalKinds.includes("needs-review") && topic.isSolved && best(topic)?.solutionModerationStatus === "needs-review"
        ? { reviewRequired: true } : {}) };
  };
  const question = (topic: Topic): ForumHelpQuestionSummary => {
    const answer = best(topic);
    const duplicateId = state.duplicates.get(topic.id)?.originalId ?? topic.duplicateOf;
    return { id: topic.id, title: topic.title, ...state.author(topic.authorId), replyCount: state.replyCount(topic.id),
      isSolved: topic.isSolved, hasBestAnswer: Boolean(topic.bestAnswerPostId),
      solutionModerationStatus: answer?.solutionModerationStatus ?? null, solutionOutdatedReason: answer?.solutionOutdatedReason ?? null,
      solutionOutdatedReasonKind: answer?.solutionOutdatedReasonKind ?? null, needsDetails: topic.needsDetails,
      duplicateOf: duplicateId ? original(duplicateId) ?? { id: "", title: "", unavailable: true } : null,
      duplicateDisputed: Boolean(state.duplicates.get(topic.id)?.appeal), createdAt: topic.createdAt, activityAt: state.activity(topic),
      tags: state.topicTags(topic) };
  };
  function page(filters: ForumHelpSolutionsFilters = {}, filter: (topic: Topic) => boolean = () => true,
    limit?: number, visibility?: ForumHelpAttentionVisibility, rank?: (topic: Topic) => number) {
    const category = state.categories.find(row => row.id === HELP_SOLUTIONS_CATEGORY_ID);
    if (!category) return undefined;
    const questions = help().filter(filter).sort((a, b) => (rank ? rank(b) - rank(a) : 0) || order(a, b))
      .map(topic => ({ ...question(topic), ...(visibility ? { attention: attention(topic, visibility) } : {}) }))
      .filter(row => (!filters.solution || (filters.solution === "open" ? !row.isSolved : filters.solution === "solved" ? row.isSolved : row.solutionModerationStatus === filters.solution))
        && (!filters.answers || (filters.answers === "none" ? row.replyCount === 0 : row.replyCount > 0))
        && (!filters.quality || row.needsDetails === (filters.quality === "needs-details"))
        && (!filters.relation || Boolean(row.duplicateOf) === (filters.relation === "duplicate"))
        && (!visibility || row.attention?.totalSignals || row.attention?.appeal || row.attention?.reviewRequired));
    return { id: category.id, name: category.name, questions: limit === undefined ? questions : questions.slice(0, limit) };
  }
  const cases = (visibility: ForumHelpAttentionVisibility) => {
    const signals: ForumAttentionQueueCase[] = pendingSignals(visibility).map(row => ({
      type: "signal", id: row.id, kind: row.kind, topicId: row.topicId, topicTitle: state.topic(row.topicId).title,
      submittedByUserId: row.submittedByUserId, submittedByName: state.publicUser(row.submittedByUserId).name,
      explanation: row.explanation, createdAt: row.createdAt, targetPostId: row.targetPostId, original: original(row.proposedOriginalTopicId),
    }));
    const appeals: ForumAttentionQueueCase[] = visibility.appeals ? [...state.duplicates.values()].flatMap(row => {
      const topic = state.topics.get(row.topicId);
      const appeal = row.appeal;
      if (!topic || !appeal) return [];
      return [{ type: "appeal" as const, id: appeal.id, kind: "appeal" as const, topicId: topic.id,
        topicTitle: topic.hidden ? "" : topic.title, ...(topic.hidden ? { topicUnavailable: true } : {}),
        submittedByUserId: topic.authorId, submittedByName: state.publicUser(topic.authorId).name,
        explanation: appeal.explanation, createdAt: appeal.createdAt, targetPostId: null, original: original(row.originalId) }];
    }) : [];
    const reviews: ForumAttentionQueueCase[] = visibility.signalKinds.includes("needs-review") ? help().flatMap(topic => {
      const answer = best(topic);
      if (!topic.isSolved || answer?.solutionModerationStatus !== "needs-review") return [];
      return [{ type: "review-status" as const, kind: "review-status" as const, id: answer.id, topicId: topic.id, topicTitle: topic.title,
        submittedByUserId: null, submittedByName: null, explanation: null, createdAt: answer.createdAt, targetPostId: answer.id, original: null }];
    }) : [];
    return { signals, appeals, reviews };
  };
  const caseOrder = (a: ForumAttentionQueueCase, b: ForumAttentionQueueCase) =>
    a.createdAt.getTime() - b.createdAt.getTime() || (a.type + ":" + a.id).localeCompare(b.type + ":" + b.id, "en");
  const mixedGroups = (rows: ForumAttentionQueueCase[]) => {
    const groups = new Map<string, ForumAttentionQueueCase[]>();
    for (const row of rows.sort(caseOrder)) groups.set(row.topicId, [...(groups.get(row.topicId) ?? []), row]);
    return [...groups.values()].filter(group => group.length > 1)
      .sort((a, b) => a[0]!.createdAt.getTime() - b[0]!.createdAt.getTime() || a[0]!.topicId.localeCompare(b[0]!.topicId));
  };
  const normalize = (value: string) => value.normalize("NFKC").trim().replace(/\s+/gu, " ").toLowerCase();
  return {
    async readHelpSolutionsAll(filters) { return page(filters); },
    async readHelpSolutionsOpen(filters) { return page(filters, row => !row.isSolved); },
    async readHelpSolutionsActive(filters) { return page(filters, row => state.replyCount(row.id) > 0, 100); },
    async readHelpSolutionsSolved(filters) { return page(filters, row => row.isSolved); },
    async readHelpSolutionsMine(id, filters) { return page(filters, row => row.authorId === id, 100); },
    async readHelpSolutionsWantToHelp(id, filters) { return page(filters, row => row.authorId !== id && !row.isSolved, 100); },
    async readHelpSolutionsForMe(id, filters) {
      const interests = new Set([...new Set(help().filter(row => row.authorId === id || state.visibleThread(row.id).some(post => post.authorId === id))
        .flatMap(row => [...row.tags]))].sort().slice(0, 100));
      const rank = (row: Topic) => row.tags.filter(key => interests.has(key)).length;
      return page(filters, row => row.authorId !== id && !row.isSolved && rank(row) > 0, 100, undefined, rank);
    },
    async readHelpSolutionsNeedsAttention(filters, visibility) { return page(filters, undefined, 100, visibility); },
    async readHelpAttentionCounts(visibility) {
      const data = cases(visibility);
      const result: ForumAttentionQueueCounts = { "needs-details": 0, "needs-review": data.reviews.length,
        "solution-outdated": 0, duplicate: 0, appeals: data.appeals.length, mixed: mixedGroups(data.signals).length };
      for (const row of pendingSignals(visibility)) result[row.kind]++;
      return result;
    },
    async readHelpAttentionCases(group, visibility, page = 0) {
      if (!Number.isSafeInteger(page) || page < 0 || page > 10000) throw new RangeError("invalid attention queue page");
      const data = cases(visibility);
      if (group === "mixed") {
        const groups = mixedGroups(data.signals);
        return { cases: groups.slice(page * 50, (page + 1) * 50).flat().sort(caseOrder), page, hasMore: groups.length > (page + 1) * 50 };
      }
      const rows = (group === "appeals" ? data.appeals : [
        ...data.signals.filter(row => row.kind === group), ...(group === "needs-review" ? data.reviews : []),
      ]).sort(caseOrder);
      return { cases: rows.slice(page * 50, (page + 1) * 50), page, hasMore: rows.length > (page + 1) * 50 };
    },
    async searchHelpSolutionsSimilar(query, limit = 5) {
      if (fault === "searchHelpSolutionsSimilar") throw new ForumStorageUnavailableError();
      const title = normalize(query.title);
      if (!title) return [];
      if (title.length > 200 || !Number.isInteger(limit) || limit < 1 || limit > 10) throw new RangeError("invalid similar question query");
      const tags = new Set(query.tags.map(normalize));
      // Representative ranking of the raw fixture corpus, not a copy of SQL search.
      const words = new Set(normalize(title + " " + query.body).match(/[\p{L}\p{N}]{3,}/gu) ?? []);
      return help().map(row => {
        const exactTitle = normalize(row.title) === title;
        const tagMatches = state.topicTags(row).filter(tag => tags.has(normalize(tag.name))).length;
        const titleMatches = [...words].filter(word => normalize(row.title).includes(word)).length;
        const bodyMatches = [...words].filter(word => state.visibleThread(row.id).some(post => normalize(post.body).includes(word))).length;
        const matchSource: ForumHelpSimilarMatchSource = exactTitle ? "title" : tagMatches ? "tags" : titleMatches ? "title" : "body";
        return { row, score: Number(exactTitle) * 100 + tagMatches * 40 + titleMatches * 20 + bodyMatches * 2, matchSource };
      }).filter(row => row.score > 0).sort((a, b) => b.score - a.score || order(a.row, b.row)).slice(0, limit)
        .map(({ row, matchSource }) => ({ id: row.id, title: row.title, replyCount: state.replyCount(row.id), isSolved: row.isSolved,
          tags: state.topicTags(row), matchSource }));
    },
    async readPendingHelpDuplicateAppeal(topicId) {
      const appeal = state.duplicates.get(topicId)?.appeal;
      return appeal ? { ...appeal } : undefined;
    },
    async readHelpSignal(id) {
      if (fault === "readHelpSignal") throw new ForumStorageUnavailableError();
      const signal = state.signals.get(id);
      return signal ? { ...signal } : undefined;
    },
  };
}
