import { describe, expect, it } from "vitest";
import { authMailPurposes, type AuthMailInput, type AuthMailPurpose } from "../../auth/auth-mail-contract.server";
import { buildAuthMailActionURL } from "../../auth/auth-mail-urls.server";
import { localeRegistry } from "../../localization/registry";
import { containsMailProof, createPreviewMailInbox, previewMailLabels } from "./preview-mail";

const origin = "https://preview.test";
function mail(purpose: AuthMailPurpose, recipient = "sample@preview.invalid"): AuthMailInput {
  const operationId = crypto.randomUUID();
  const token = "preview-proof-" + operationId;
  return { purpose, recipient, operationId, locale: "en",
    actionURL: buildAuthMailActionURL(origin, localeRegistry, { purpose, locale: "en", token, returnTo: "/en" }) };
}

describe("shared accepted synthetic mail inbox", () => {
  it("keeps all canonical mail purposes distinct, without exposing proof URLs or issuance IDs", () => {
    const inbox = createPreviewMailInbox(origin);
    const messages = authMailPurposes.map(purpose => mail(purpose));
    for (const message of messages) expect(inbox.accept(message)).toBe(true);
    const summaries = inbox.list();
    expect(summaries.map(value => value.purpose)).toEqual(authMailPurposes);
    for (const message of messages) {
      const summary = summaries.find(value => value.purpose === message.purpose)!;
      expect(summary).toEqual({ id: expect.any(String), recipient: message.recipient, purpose: message.purpose });
      expect(summary.id).not.toBe(message.operationId);
      expect(JSON.stringify(summaries)).not.toContain(message.operationId);
      expect(previewMailLabels[message.purpose]).toBeTruthy();
      const url = new URL(message.actionURL);
      expect(inbox.path(summary.id)).toBe(url.pathname + url.search + url.hash);
      expect(containsMailProof(inbox.path(summary.id)!, origin)).toBe(true);
    }
    const previous = summaries.find(value => value.purpose === "email-verification")!;
    const replacement = mail("email-verification");
    expect(inbox.accept(replacement)).toBe(true);
    expect(inbox.path(previous.id)).toBeUndefined();
    expect(inbox.list()).toHaveLength(authMailPurposes.length);
    expect(inbox.accept(mail("email-verification", "second@preview.invalid"))).toBe(true);
    expect(inbox.list()).toHaveLength(authMailPurposes.length + 1);
    expect(() => inbox.accept({ ...replacement, actionURL: "https://other.invalid/en/verify-email?token=fixture" })).toThrow();
    inbox.clear();
    expect(inbox.list()).toEqual([]);
    expect(inbox.path(previous.id)).toBeUndefined();
  });

  it("publishes clean credential paths and leaves ordinary query and anchor navigation alone", () => {
    for (const path of ["/en/verify-email?returnTo=%2Fen", "/en/reset-password?returnTo=%2Fen",
      "/en/settings/account?returnTo=%2Fen", "/en/topics/sample#post-1", "/en/search?q=token"]) {
      expect(containsMailProof(path, origin)).toBe(false);
    }
    expect(containsMailProof("/en/verify-email?token=fixture&returnTo=%2Fen", origin)).toBe(true);
    expect(containsMailProof("/en/settings/account?returnTo=%2Fen#purpose=email-change&token=fixture", origin)).toBe(true);
  });
});
