// @vitest-environment node
import { describe, expect, it, vi } from "vitest";
import { decodeConsultantResult, requestConsultant } from "./client";
import { CONSULTANT_CATALOG_VERSION, CONSULTANT_EXPECTED_ACTOR_HEADER, CONSULTANT_EXPECTED_SESSION_HEADER, type ConsultantRequest } from "./contract";

const request: ConsultantRequest = {
  consultationId: "12345678-1234-4234-8234-123456789abc",
  turnId: "12345678-1234-4234-9234-123456789abc",
  question: "Where is Help?", page: { kind: "none" },
};
const card = { feature: "help", labelKey: "helpSolutionsHeading", instructionKey: "helpSolutionsIntro", href: "/en/categories/help-solutions" };
const valid = { catalogVersion: CONSULTANT_CATALOG_VERSION, consultationId: request.consultationId,
  turnId: request.turnId, kind: "navigation", cards: [card] };
const known = (key: string) => key === card.labelKey || key === card.instructionKey;

it("decodes a bounded grounded answer and rejects nonpublic, wrong-locale or model-shaped citations", () => {
  const topicRequest: ConsultantRequest = { ...request, page: { kind: "topic", topicId: "oauth" } };
  const answer = { text: "OAuth redirect_uri must match.", sources: [{ href: "/en/topics/oauth#post-reply", label: "OAuth" }] };
  expect(decodeConsultantResult({ ...valid, answer }, topicRequest, "en", known)?.answer).toEqual(answer);
  expect(decodeConsultantResult({ ...valid, answer }, request, "en", known)).toBeNull();
  for (const href of ["https://evil.invalid", "/en/admin/history", "/he/topics/oauth", "/en/topics/other#post-reply", "/en/topics/..%2Fprivate", "/en/topics/oauth?fetch=x", "/en/topics/oauth#post-%2Fprivate"]) {
    expect(decodeConsultantResult({ ...valid, answer: { ...answer, sources: [{ href, label: "OAuth" }] } }, topicRequest, "en", known)).toBeNull();
  }
  expect(decodeConsultantResult({ ...valid, answer }, { ...topicRequest, page: { kind: "topic", topicId: "oauth", postId: "other" } }, "en", known)).toBeNull();
  for (const bad of [{ ...answer, sources: [answer.sources[0], answer.sources[0]] }, { ...answer, text: "<script>" }, { ...answer, sources: [] }, { ...answer, text: "x".repeat(801) }, { ...answer, tool: "execute" }]) {
    expect(decodeConsultantResult({ ...valid, answer: bad }, topicRequest, "en", known)).toBeNull();
  }
});

it.each([
  ["topic:legacy", "post:legacy", "/en/topics/topic:legacy#post-post%3Alegacy"],
  ["тема", "ответ", "/en/topics/%D1%82%D0%B5%D0%BC%D0%B0#post-%D0%BE%D1%82%D0%B2%D0%B5%D1%82"],
])("decodes canonical router links and independently encoded post anchors for %s", (topicId, postId, href) => {
  const topicRequest: ConsultantRequest = { ...request, page: { kind: "topic", topicId, postId } };
  const answer = { text: "Public evidence.", sources: [{ href, label: "Public topic" }] };
  expect(decodeConsultantResult({ ...valid, answer }, topicRequest, "en", known)?.answer).toEqual(answer);
  expect(decodeConsultantResult({ ...valid, answer: { ...answer, sources: [
    { href: "/en/topics/" + encodeURIComponent(encodeURIComponent(topicId)), label: "Public topic" },
  ] } }, topicRequest, "en", known)).toBeNull();
  const evidence = { feature: "search", labelKey: "retrievalRelatedTopic", instructionKey: "retrievalMatchBestAnswer",
    href, resourceLabel: "Public topic", evidence: "Public evidence.", isSolved: true, hasBestAnswer: false };
  expect(decodeConsultantResult({ ...valid, cards: [evidence] }, topicRequest, "en", key => known(key) ||
    key === evidence.labelKey || key === evidence.instructionKey)?.cards).toEqual([evidence]);
});

describe("Consultant resource client", () => {
  it("decodes bounded same-locale cards and rejects unknown shapes, mismatched turns and arbitrary links", () => {
    expect(decodeConsultantResult(valid, request, "en", known)).toEqual(valid);
    for (const value of [
      { ...valid, consultationId: "other" }, { ...valid, turnId: "other" }, { ...valid, catalogVersion: 0 },
      { ...valid, cards: [] }, { ...valid, cards: Array(4).fill(card) }, { ...valid, secret: "x" },
      ...["https://evil.invalid/en", "//evil.invalid/en", "/ru/other", "/en/../admin", "/en\\evil", "javascript:alert(1)"].map(href =>
        ({ ...valid, cards: [{ ...card, href }] })),
      { ...valid, cards: [{ ...card, labelKey: "unrecognized" }] },
      { ...valid, cards: [{ ...card, resourceLabel: "x".repeat(201) }] },
      { ...valid, cards: [{ ...card, html: "<img>" }] },
    ]) expect(decodeConsultantResult(value, request, "en", known)).toBeNull();
  });

  it("performs exactly one explicit same-origin JSON POST and never retries or sends previous turns", async () => {
    const transport = vi.fn<typeof fetch>(async () => Response.json(valid));
    const controller = new AbortController();
    await expect(requestConsultant("en", "actor", "binding", request, controller.signal, known, transport))
      .resolves.toEqual({ kind: "result", result: valid });
    expect(transport).toHaveBeenCalledExactlyOnceWith("/en/consultant", expect.objectContaining({
      method: "POST", mode: "same-origin", credentials: "same-origin", redirect: "error",
      cache: "no-store", referrerPolicy: "no-referrer", body: JSON.stringify(request), signal: controller.signal,
      headers: expect.objectContaining({ [CONSULTANT_EXPECTED_ACTOR_HEADER]: "actor", [CONSULTANT_EXPECTED_SESSION_HEADER]: "binding" }),
    }));
    transport.mockResolvedValueOnce(Response.json({ error: "unavailable" }, { status: 503 }));
    await expect(requestConsultant("en", "actor", "binding", request, controller.signal, known, transport)).resolves.toEqual({ kind: "unavailable" });
    expect(transport).toHaveBeenCalledTimes(2);
  });

  it.each([[401, "revoked"], [409, "revoked"], [400, "invalid"], [413, "invalid"], [415, "invalid"],
    [403, "unavailable"], [500, "unavailable"], [503, "unavailable"]] as const)(
    "maps HTTP %s to a safe local outcome", async (status, kind) => {
      const transport = vi.fn<typeof fetch>(async () => new Response("private diagnostic", { status }));
      await expect(requestConsultant("en", "actor", "binding", request, new AbortController().signal, known, transport)).resolves.toEqual({ kind });
    });
  it("does not reflect untrusted HTML, invalid JSON or network exceptions", async () => {
    const transport = vi.fn<typeof fetch>();
    transport.mockResolvedValueOnce(new Response("<html>secret</html>", { headers: { "Content-Type": "text/html" } }));
    transport.mockResolvedValueOnce(new Response("{", { headers: { "Content-Type": "application/json" } }));
    transport.mockRejectedValueOnce(new Error("private token"));
    for (let index = 0; index < 3; index++) {
      await expect(requestConsultant("en", "actor", "binding", request, new AbortController().signal, known, transport))
        .resolves.toEqual({ kind: "unavailable" });
    }
  });
});

it("decodes current public evidence and rejects oversized or incomplete evidence and unsafe full-result links", () => {
  const evidence = { feature: "search", labelKey: "retrievalRelatedTopic", instructionKey: "helpSolutionsSimilarMatchTitle",
    href: "/en/topics/epipe", resourceLabel: "EPIPE", evidence: "EPIPE", isSolved: false, hasBestAnswer: false };
  const messages = (key: string) => known(key) || key === evidence.labelKey || key === evidence.instructionKey;
  const result = { ...valid, cards: [evidence], moreHref: "/en/search?q=EPIPE" };
  expect(decodeConsultantResult(result, request, "en", messages)).toEqual(result);
  for (const invalid of [
    { ...result, moreHref: "https://other.invalid/en/search" },
    { ...result, moreHref: "/en/admin/history?q=EPIPE" },
    { ...result, moreHref: "/en/search?q=EPIPE&other=x" },
    { ...result, cards: [{ ...evidence, href: "/en/settings" }] },
    { ...result, cards: [{ ...evidence, href: "/en/topics/..%2Fhidden" }] },
    { ...result, cards: [{ ...evidence, evidence: "x".repeat(1281) }] },
    { ...result, cards: [{ ...evidence, isSolved: undefined }] },
    { ...result, cards: [{ ...evidence, feature: "help" }] },
    { ...result, cards: [{ ...evidence, evidence: undefined }] },
  ]) expect(decodeConsultantResult(invalid, request, "en", messages)).toBeNull();
});

it("accepts only the closed local notice and clarification intent enums", () => {
  const request = { consultationId: "c", turnId: "t", question: "Where to ask?", page: { kind: "none" as const } };
  const response = { catalogVersion: 1, consultationId: "c", turnId: "t", kind: "navigation", cards: [
    { feature: "help", labelKey: "helpSolutionsHeading", instructionKey: "helpSolutionsIntro", href: "/en/categories/help-solutions" }],
    notice: "clarify", clarification: "placement" };
  expect(decodeConsultantResult(response, request, "en", () => true)).toMatchObject({ notice: "clarify", clarification: "placement" });
  for (const invalid of [ { ...response, notice: ["clarify"] }, { ...response, notice: "unknown" },
    { ...response, clarification: "admin" }, { ...response, notice: undefined }, { ...response, clarification: undefined } ]) {
    expect(decodeConsultantResult(invalid, request, "en", () => true)).toBeNull();
  }
});

it.each(["in-progress", "completed"] as const)("decodes only the safe 202 %s marker without retry", async status => {
  const transport = vi.fn<typeof fetch>(async () => Response.json({ status }, { status: 202 }));
  expect(await requestConsultant("en", "actor", "binding", request, new AbortController().signal, known, transport))
    .toEqual({ kind: "replay", status });
  expect(transport).toHaveBeenCalledTimes(1);
});

it("rejects unknown and malformed replay responses, including a result on 202 and a marker on 200", async () => {
  const responses = [
    Response.json({ status: "unknown" }, { status: 202 }),
    Response.json({ status: "completed", answer: "private" }, { status: 202 }),
    Response.json({ status: ["completed"] }, { status: 202 }),
    Response.json({}, { status: 202 }),
    Response.json(valid, { status: 202 }),
    Response.json({ status: "completed" }),
    new Response("{", { status: 202, headers: { "Content-Type": "application/json" } }),
    new Response('{"status":"completed"}', { status: 202, headers: { "Content-Type": "text/html" } }),
  ];
  const transport = vi.fn<typeof fetch>();
  for (const response of responses) {
    transport.mockResolvedValueOnce(response);
    expect(await requestConsultant("en", "actor", "binding", request, new AbortController().signal, known, transport))
      .toEqual({ kind: "unavailable" });
  }
  expect(transport).toHaveBeenCalledTimes(responses.length);
});

it("decodes an unverified-search limitation without presenting a verified miss", () => {
  const value = { ...valid, kind: "fallback", notice: "search-unverified", moreHref: "/en/search?q=EPIPE" };
  expect(decodeConsultantResult(value, request, "en", known)).toEqual(value);
});
