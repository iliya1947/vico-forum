import { expect, it } from "vitest";
import { ProtectedMarkdownTranslationDocument } from "./content-markdown-translation";

it("keeps an authored documentation path literal when prose around it is translated", () => {
  const model = ProtectedMarkdownTranslationDocument.create("Open the folder /prices/$$/today before lunch.");
  const result = model.restore(model.segments.map(segment => ({
    id: segment.id, value: segment.text.replace("Open the folder", "Visit the folder"),
  })));
  expect(result).toContain("Visit the folder /prices/$$/today");
});
