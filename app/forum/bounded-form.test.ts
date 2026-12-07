// @vitest-environment node
import { expect, it } from "vitest";
import { readBoundedFormData } from "./bounded-form.server";

it("decodes the same ordinary multilingual fields from URL-encoded and multipart forms", async () => {
  const entries = [["title", "Новости"], ["body", "שלום"], ["tag", "en"], ["tag", "he"]];
  const multipart = new FormData();
  const encoded = new URLSearchParams();
  for (const [key, value] of entries) { multipart.append(key!, value!); encoded.append(key!, value!); }
  for (const body of [encoded, multipart]) {
    const request = new Request("https://forum.example/local", { method: "POST", body });
    expect([...(await readBoundedFormData(request)).entries()]).toEqual(entries);
  }
});
