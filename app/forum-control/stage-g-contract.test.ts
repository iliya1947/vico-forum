import { describe, expect, it } from "vitest";
import { accountWriteTools, type AccountPreparation } from "../../db/account-command";
import { isTopicFlagWriteRequest } from "./pin-command.server";
import { canonicalJson } from "./transport-wire.server";
import { accountReceipt, advanceAccountPreparation, verifyAccountEffect } from "./account-command.server";

const operationId = "4e696203-a6db-441d-b849-6b71e345d13f";
const eventId = "fab91426-65bb-46c2-9cb1-f158eb108a0b";
const request = { version: 1, requestId: operationId, arguments: { taskId: operationId, targetIndex: 0, stepIndex: 0 } };
const registration: AccountPreparation = { accountCommand: true, revision: "3", facts: canonicalJson({ googleRegistrationEnabled: true, emailRegistrationEnabled: true }) };

describe("Stage G closed write and causal receipt contracts", () => {
  it("accepts all thirteen individual operations, rejecting replacement args and unsupported operations", () => {
    expect(accountWriteTools).toHaveLength(13);
    for (const tool of accountWriteTools) {
      expect(isTopicFlagWriteRequest({ ...request, tool })).toBe(true);
      expect(isTopicFlagWriteRequest({ ...request, tool, confirmed: true })).toBe(false);
      expect(isTopicFlagWriteRequest({ ...request, tool, arguments: { ...request.arguments, userId: "another" } })).toBe(false);
    }
    expect(isTopicFlagWriteRequest({ ...request, tool: "reactivate_account" })).toBe(false);
  });
  it("advances a second registration flag only through the proven exact version", () => {
    const receipt = { target: { kind: "registration-settings" as const, id: "registration-settings" }, changed: true, version: "4", eventId };
    expect(verifyAccountEffect("set_google_registration", { enabled: false }, registration, receipt, operationId)).toBe(true);
    const advanced = advanceAccountPreparation("set_email_registration", { enabled: false }, registration, [
      { op: "set_google_registration", args: { enabled: false }, before: registration, receipt, position: "4" },
    ]);
    expect(advanced).toEqual({ accountCommand: true, revision: "4", facts: canonicalJson({ googleRegistrationEnabled: false, emailRegistrationEnabled: true }) });
    expect(verifyAccountEffect("set_google_registration", { enabled: false }, registration, { ...receipt, version: "5" }, operationId)).toBe(false);
    expect(verifyAccountEffect("set_google_registration", { enabled: false }, registration, { ...receipt, target: { ...receipt.target, id: "forged" } }, operationId)).toBe(false);
  });
  it("refuses incomplete measure-appeal and lifecycle receipts", () => {
    expect(accountReceipt("resolve_measure_appeal", { target: { kind: "measure-appeal", id: operationId }, changed: true, version: "1", eventId,
      appealId: operationId, appealOutcome: "rejected" })).not.toBeNull();
    expect(accountReceipt("resolve_measure_appeal", { target: { kind: "measure-appeal", id: operationId }, changed: true, version: "1", eventId,
      appealId: eventId, appealOutcome: "rejected" })).toBeNull();
    expect(accountReceipt("lift_measure", { target: { kind: "measure", id: operationId }, changed: true, version: "2", eventId,
      appealId: null, appealOutcome: "moot" })).toBeNull();
    expect(accountReceipt("deactivate_account", { target: { kind: "user", id: "foreign" }, changed: true, version: "1", eventId })).toBeNull();
    expect(accountReceipt("deactivate_account", { target: { kind: "user", id: "foreign" }, changed: false, version: "1" })).toBeNull();
  });
});
