import { buildRetrievalIndexDocument, unsuitableText } from "../../db/forum-retrieval-document";
import { forumTopicPath } from "../forum/paths";
import { boundedRetrievalLabel, isRetrievalRouteId } from "../forum/retrieval-presentation";
import type { ConsultantAnswer, ConsultantRequest } from "./contract";
import type { ConsultantDependencies } from "./dependencies.server";
import { utf8Prefix } from "./workers-ai.server";
import type { ForumOutputSnapshot } from "../../db/forum-output-snapshot";

/** No new mode or autonomous intent. Only an explicit explanation of the
 * current public topic/post can invoke generation. Private navigation stays local. */
function explanationIntent(input: ConsultantRequest): { language?: string } | null {
  if (input.page.kind !== "topic") return null;
  const text = input.question.normalize("NFKC").trim().replace(/[.!?؟]$/u, "");
  const summary = /^(?:what (?:is this (?:topic|discussion|answer) about|are the (?:main|key) points)|summari[sz]e(?: this (?:topic|discussion|answer))?|explain (?:this )?(?:topic|answer)|о ч[её]м (?:эта )?тема|(?:кратко )?(?:объясни|суммируй)(?: эту)? (?:тему|ответ)|к чему (?:здесь )?пришли|что (?:здесь )?главное|על מה (?:הנושא|הדיון)(?: הזה)?|סכם(?: את)? (?:הנושא|הדיון)|הסבר(?: את)? (?:הנושא|התשובה))$/iu;
  if (summary.test(text)) return {};
  const qualified = /^(.+?)(?:\s+(?:in|на)\s+|\s+ב)(.{1,80})$/iu.exec(text);
  return qualified && summary.test(qualified[1]) ? { language: qualified[2] } : null;
}
export function wantsTopicExplanation(input: ConsultantRequest): boolean {
  return explanationIntent(input) !== null;
}

export async function explainCurrentTopic(input: ConsultantRequest, deps: ConsultantDependencies): Promise<{
  answer: ConsultantAnswer;
  revalidate: (snapshot?: ForumOutputSnapshot) => Promise<boolean>;
} | null> {
  const provider = deps.provider();
  const retrieval = deps.retrieval();
  const intent = explanationIntent(input);
  if (!provider || !retrieval || !intent || input.page.kind !== "topic" ||
      unsuitableText(input.question) || !isRetrievalRouteId(input.page.topicId) ||
      (input.page.postId !== undefined && !isRetrievalRouteId(input.page.postId))) return null;
  const page = input.page;
  try {
    // Only generation uses the explicit response locale. UI and all server
    // citations retain the request locale; unknown/ambiguous qualifiers stop.
    const responseLocale = intent.language === undefined ? deps.locale() : await deps.responseLocale(intent.language);
    if (!responseLocale) return null;
    const sources = await retrieval.publicSources([page.topicId]);
    if (sources.length !== 1 || sources[0].id !== page.topicId) return null;
    const source = sources[0];
    const document = await buildRetrievalIndexDocument(source);
    if (!document || !source.posts.length || page.postId && !source.posts.some(p => p.id === page.postId)) return null;
    const candidates = page.postId ? source.posts.filter(p => p.id === page.postId)
      : [...source.posts.filter(p => p.kind === "question" || p.kind === "best-answer"),
        ...source.posts.filter(p => p.kind === "reply")];
    const posts = candidates.filter(p => p.excerpt.trim()).slice(0, 2);
    if (!posts.length) return null;
    if (posts.some(post => !isRetrievalRouteId(post.id))) return null;
    const href = forumTopicPath(deps.locale(), source.id);
    const evidence = [
      { id: "e0", text: utf8Prefix(source.title, 140), href },
      ...posts.map((p, i) => ({ id: "e" + (i + 1), text: utf8Prefix(p.excerpt, 180), href: href + "#post-" + encodeURIComponent(p.id) })),
    ].filter(e => e.text.trim());
    const currentSource = async (snapshot: ForumOutputSnapshot) => {
      const current = await snapshot.publicSources([page.topicId]);
      if (current.length !== 1) return false;
      const next = await buildRetrievalIndexDocument(current[0]);
      return !!next && next.sourceSignature === document.sourceSignature && next.inputDigest === document.inputDigest &&
        source.isSolved === current[0].isSolved && source.bestAnswerPostId === current[0].bestAnswerPostId;
    };
    const revalidate = async (snapshot?: ForumOutputSnapshot) => {
      if (snapshot) return currentSource(snapshot);
      const session = deps.session(), boundary = deps.outputBoundary();
      return !!session && !!boundary && await boundary(session, currentSource);
    };
    const result = await provider.generate({ locale: responseLocale, question: input.question,
      evidence: evidence.map(e => ({ id: e.id, text: e.text })) }, revalidate);
    if (!result || !await revalidate()) return null;
    return { answer: { text: result.text, sources: result.evidenceIds.map(id => {
      const item = evidence.find(e => e.id === id)!;
      return { href: item.href, label: boundedRetrievalLabel(source.title, 200) };
    }) }, revalidate };
  } catch { return null; }
}
