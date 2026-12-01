/** Synthetic vectors only: no network, model, text logging or provider binding. */
import type { RetrievalQueryFixture } from "../../../db/forum-retrieval-index";
import type { RetrievalFixtureProvider } from "../../../db/forum-retrieval-document";

const modelId = "fixture:u4-browser";
const basis = (index: number) => Array.from({ length: 256 }, (_, i) => i === index ? 1 : 0);
export const browserDocumentFixture: RetrievalFixtureProvider = {
  modelId,
  async embed(parts) {
    const title = parts.find(part => part.kind === "title")?.text ?? "";
    return basis(["EPIPE", "Broken stream transport", "Broken pipe in Help"].includes(title) ? 0 : 1);
  },
};
export const browserQueryFixture: RetrievalQueryFixture = {
  modelId,
  async embedQuery(query, signal) {
    if (signal.aborted || query === "fixture outage") throw new Error("Synthetic lookup failure");
    const value = query.normalize("NFKC").toLowerCase();
    return basis(["epipe", "обрыв потока", "צינור שבור"].includes(value) ? 0 : 2);
  },
};
