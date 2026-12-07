import {beforeEach, describe, expect, it, vi} from "vitest";
import {attributedQuoteMarkdown} from "../app/forum/quote-markdown";
import {hasMarkdownTranslationSegments, protectMarkdownForTranslation} from "../app/localization/content-markdown-translation";
import {OwnerLocalizationUnavailableError, readLocalizationWeb} from "./owner-localization-monitoring";

vi.mock("../app/localization/content-markdown-translation", async (load) => {
  const actual = await load<typeof import("../app/localization/content-markdown-translation")>();
  return {...actual, hasMarkdownTranslationSegments: vi.fn(actual.hasMarkdownTranslationSegments)};
});

const at = "2026-01-01T00:00:00.000000Z";
const body = (text: string, id="1") => ({
  contentType: "post-body", contentId: id, revisionId: `r${id}`, sourceLocale: "en", originalContent: text,
});
function read(revisions: ReturnType<typeof body>[], locales: string[], stored: object[] = []) {
  const rows: object[][] = [[{at}], revisions, stored, [], [], [{windowGroups:"0"}], []];
  const query = vi.fn(async () => {
    const next = rows.shift();
    if (!next) throw new Error("unexpected query");
    return {rows: next};
  });
  return readLocalizationWeb({query} as unknown as Parameters<typeof readLocalizationWeb>[0], locales, Infinity);
}

describe("Owner content coverage", () => {
  beforeEach(() => { vi.mocked(hasMarkdownTranslationSegments).mockClear(); });
  it("uses the same segment decision as generation for ordinary authored documents", () => {
    const cited = (content: string) => attributedQuoteMarkdown({
      author: "Ольга", messageNumber: 7, permalink: "/en/topics/t#post-p", content,
    });
    for (const [text, eligible] of [
      ["",false], ["`pwd`",false], ["https://example.com/docs",false],
      [cited("`pwd`"),false], [cited("שלום"),true], ["Перевести **текст**",true],
    ] as const) {
      expect(protectMarkdownForTranslation(text).segments.length>0).toBe(eligible);
      expect(hasMarkdownTranslationSegments(text)).toBe(eligible);
    }
  });
  it("does not parse when the active set is empty or only contains the source locale", async () => {
    const rows = [body("Ordinary body")];
    expect((await read(rows,[])).contentValues).toMatchObject({bodyRevisions:"1",sameLocale:"0",eligiblePairs:"0"});
    expect((await read(rows,["en"])).contentValues).toMatchObject({bodyRevisions:"1",sameLocale:"1",eligiblePairs:"0"});
    expect(hasMarkdownTranslationSegments).not.toHaveBeenCalled();
  });
  it("checks each relevant revision once and reports actual gaps with generation off", async () => {
    const result = await read([body("Hello world!"), body("`pwd`","2")],["en","ru","he"]);
    expect(result.contentValues).toMatchObject({runtimeEnabled:false,bodyRevisions:"2",sameLocale:"2",eligiblePairs:"2",missingPairs:"2",noTranslatableContent:"2"});
    expect(hasMarkdownTranslationSegments).toHaveBeenCalledTimes(2);
  });
  it("reports unavailable, not partial counts, for a historical revision exceeding the analysis budget", async () => {
    await expect(read([body("a".repeat(1024*1024+1))],["ru"])).rejects.toBeInstanceOf(OwnerLocalizationUnavailableError);
    expect(hasMarkdownTranslationSegments).not.toHaveBeenCalled();
  });
  it("accounts for validation of stored translated bodies before parsing or reporting metrics", async () => {
    const cite = (content:string) => attributedQuoteMarkdown({
      author:"Ольга",messageNumber:7,permalink:"/en/topics/t#post-p",content,
    });
    const revision = body(cite("Hello world"));
    const row = {contentType:"post-body",contentId:"1",revisionId:"r1",sourceLocale:"en",
      targetLocale:"ru",translatedContent:cite("Перевод"),origin:"persistent_manual",provider:null,providerModel:null,attribution:null};
    expect((await read([revision],["ru"],[row])).contentValues)
      .toMatchObject({currentManual:"1",eligiblePairs:"1",missingPairs:"0"});
    await expect(read([revision],["ru"],[{...row,translatedContent:cite("а".repeat(1024*1024+1))}]))
      .rejects.toBeInstanceOf(OwnerLocalizationUnavailableError);
  });
  it("bounds total source units analyzed per snapshot without charging once per target", async () => {
    const source = "a".repeat(1024*1024);
    // The parser's content decision is orthogonal to the snapshot admission limit.
    vi.mocked(hasMarkdownTranslationSegments).mockReturnValueOnce(true).mockReturnValueOnce(true)
      .mockReturnValueOnce(true).mockReturnValueOnce(true).mockReturnValueOnce(true)
      .mockReturnValueOnce(true).mockReturnValueOnce(true).mockReturnValueOnce(true);
    await expect(read(Array.from({length:9}, (_,i)=>body(source,String(i))),["ru","he"])).rejects.toBeInstanceOf(OwnerLocalizationUnavailableError);
    expect(hasMarkdownTranslationSegments).toHaveBeenCalledTimes(8);
  });
});
