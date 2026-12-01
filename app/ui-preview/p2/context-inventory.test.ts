import { ownerSystemMonitoringContext, ownerSa02MonitoringContext, ownerNativeMonitoringContext, ownerDataMonitoringContext, ownerFilesMonitoringContext, ownerLocalizationMonitoringContext, ownerIntegrationsMonitoringContext, ownerOverviewMonitoringContext } from "../../super-admin/request-context";
import { ownerProfileContext, ownerAccountLifecycleContext } from "../../profile/request-context";
import { registryLoaderContext, uiTranslationStoreContext, contentTranslationPresentationContext,
  contentGenerationAdmissionContext, contentGenerationActionContext, contentGenerationStatusReaderContext } from "../../localization/request-context";
import { complaintSubmissionContext } from "../../complaints/request-context";
import { complaintQueueContext } from "../../complaints/queue-context";
import { complaintReviewContext } from "../../complaints/review-context";
import { complaintAppealContext } from "../../complaints/appeal-context";
import { adminForumContext } from "../../admin/forum.server";
import { adminUsersContext } from "../../admin/users.server";
import { adminHistoryContext } from "../../admin/history.server";
import { userMeasureContext } from "../../measures/request-context";
import { authMailRuntimeContext } from "../../auth/auth-mail.server";
import { forumStructureReaderContext } from "../../admin/structure.server";
import { forumStructureWriterContext } from "../../admin/structure-actions.server";
import { topicMoveWriterContext } from "../../forum/topic-move.server";
import { hiddenQueueContext } from "../../admin/visibility-queue.server";
import { createP2AuthSessionFlow } from "./session-context";
import { createP2RawBaseline } from "./raw-baseline";
import { readFileSync } from "node:fs";
import ts from "typescript";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { P2_WORKER_CONTEXTS, P2_AUTH_CONTEXTS, P2_B1_CONFIGURED_CONTEXTS, P2_B2_CONFIGURED_CONTEXTS } from "./context-inventory";

const contextRegistrations = (source: string) =>
  [...source.matchAll(/context\.set\s*\(\s*([A-Za-z_][A-Za-z_0-9]*)\s*,/g)]
    .map((match) => match[1]!);

function contractMethods(path: string, interfaces: readonly string[]): string[] {
  const source = ts.createSourceFile(path, readFileSync(resolve(process.cwd(), path), "utf8"), ts.ScriptTarget.Latest, true);
  return interfaces.flatMap(name => {
    const declaration = source.statements.find((node): node is ts.InterfaceDeclaration =>
      ts.isInterfaceDeclaration(node) && node.name.text === name);
    if (!declaration) throw new Error("Missing production interface: " + name);
    return declaration.members.map(member => {
      if (!ts.isMethodSignature(member) || !ts.isIdentifier(member.name)) throw new Error("Unexpected capability member: " + member.getText(source));
      return member.name.text;
    });
  });
}

describe("P2 production context contract inventory", () => {
  it("tracks every Worker request context registration exactly once", () => {
    const worker = readFileSync(resolve(process.cwd(), "workers/app.ts"), "utf8");
    const discovered = contextRegistrations(worker);
    expect(new Set(discovered).size).toBe(discovered.length);
    expect([...discovered].sort()).toEqual([...P2_WORKER_CONTEXTS].sort());
  });

  it("tracks both session initialization contexts without assuming a session", () => {
    const auth = readFileSync(resolve(process.cwd(), "app/auth/session-context.ts"), "utf8");
    const registered = contextRegistrations(auth);
    expect([...new Set(registered)].sort()).toEqual([...P2_AUTH_CONTEXTS].sort());
    // Guest verification requests initialize a null session without lookup;
    // ordinary requests initialize the resolved session in the other branch.
    expect(registered.filter(name => name === "authRuntimeContext")).toHaveLength(1);
    expect(registered.filter(name => name === "authSessionContext")).toHaveLength(2);
  });

  it("defines a bounded B1 subset rather than asserting all capabilities are wired", () => {
    expect(P2_WORKER_CONTEXTS).toHaveLength(38);
    expect(P2_AUTH_CONTEXTS).toHaveLength(2);
    expect(P2_B1_CONFIGURED_CONTEXTS).toEqual([
      "forumReaderContext", "registryLoaderContext",
    ]);
    expect(P2_B2_CONFIGURED_CONTEXTS).toEqual([
      "forumReaderContext", "registryLoaderContext",
      "authRuntimeContext", "authSessionContext",
    ]);
  });
  it("checks the typed production capabilities", async () => {
    const flow = createP2AuthSessionFlow(createP2RawBaseline(new Date("2026-11-24T10:00:00Z")), "owner");
    const { context } = await flow.createRequestContext(new Request("https://vico.test/en"));
    const mail = context.get(authMailRuntimeContext);
    for (const method of contractMethods("app/auth/auth-mail.server.ts", ["AuthMailRuntime"])) {
      expect(Reflect.get(mail, method)).toBeTypeOf("function");
    }
    const registry = context.get(registryLoaderContext);
    expect(registry).toBeTypeOf("function");
    expect((await registry()).health.status).toBe("healthy");
    expect(context.get(contentTranslationPresentationContext).readCurrent).toBeTypeOf("function");
    const ui = context.get(uiTranslationStoreContext);
    const uiMethods = [
      ...contractMethods("app/localization/persistent-sources.ts", ["UiTranslationStore"]),
      ...contractMethods("app/localization/bundles.ts", ["TranslationBundleReader"]),
    ];
    expect(Object.keys(ui).sort()).toEqual(uiMethods.sort());
    for (const method of uiMethods) expect(Reflect.get(ui, method)).toBeTypeOf("function");
    const generation = context.get(contentGenerationActionContext);
    if (!generation.enabled) throw new Error("B13 enabled generation scenario is missing");
    const admission = context.get(contentGenerationAdmissionContext);
    if (!admission) throw new Error("B13 generation admission is missing");
    const capabilities = [
      [generation.capability, "app/localization/content-generation-action.server.ts", ["ContentGenerationActionCapability"]],
      [admission, "app/localization/request-context.ts", ["ContentGenerationAdmission"]],
      [context.get(contentGenerationStatusReaderContext), "app/localization/content-generation-status.ts", ["ContentGenerationStatusReader"]],
      [context.get(complaintSubmissionContext), "app/complaints/request-context.ts", ["ComplaintSubmission"]],
      [context.get(complaintQueueContext), "app/complaints/queue-context.ts", ["ComplaintQueue"]],
      [context.get(complaintReviewContext), "app/complaints/review-context.ts", ["ComplaintReview"]],
      [context.get(complaintAppealContext), "app/complaints/appeal-context.ts", ["ComplaintAppeal"]],
      [context.get(adminForumContext), "db/admin-forum.ts", ["AdminForumReader"]],
      [context.get(adminUsersContext), "db/admin-users.ts", ["AdminUsersReader"]],
      [context.get(adminHistoryContext), "db/admin-history.ts", ["AdminHistoryReader"]],
      [context.get(forumStructureReaderContext), "db/forum-structure-reader.ts", ["TopicMoveContextReader", "ForumStructureReader"]],
      [context.get(forumStructureWriterContext), "db/forum-structure.ts", ["StructureWriter"]],
      [context.get(topicMoveWriterContext), "db/topic-move.ts", ["TopicMoveWriter"]],
      [context.get(hiddenQueueContext), "db/private-visibility-queue.ts", ["HiddenQueueReader"]],
      [context.get(userMeasureContext), "app/measures/request-context.ts", ["UserMeasureCapability"]],
    ] as const;
    for (const [capability, path, interfaces] of capabilities) {
      const methods = contractMethods(path, interfaces);
      expect(Object.keys(capability).sort()).toEqual([...methods].sort());
      for (const method of methods) expect(Reflect.get(capability, method)).toBeTypeOf("function");
    }
  });
});

it("binds all ten B14 Owner contexts and sixteen production methods", async () => {
  const flow = createP2AuthSessionFlow(createP2RawBaseline(new Date("2026-11-24T10:00:00Z")),"owner");
  const {context} = await flow.createRequestContext(new Request("https://vico.test/en"));
  const capabilities = [
    [context.get(ownerSystemMonitoringContext), "db/owner-system-monitoring.ts", ["OwnerSystemMonitoring"]],
    [context.get(ownerSa02MonitoringContext), "db/hyperdrive-owner-system.ts", ["OwnerSa02Monitoring"]],
    [context.get(ownerNativeMonitoringContext), "db/hyperdrive-owner-system.ts", ["OwnerNativeMonitoring"]],
    [context.get(ownerDataMonitoringContext), "db/hyperdrive-owner-data.ts", ["OwnerDataMonitoring"]],
    [context.get(ownerFilesMonitoringContext), "db/hyperdrive-owner-files.ts", ["OwnerFilesMonitoring"]],
    [context.get(ownerLocalizationMonitoringContext), "db/hyperdrive-owner-localization.ts", ["OwnerLocalizationMonitoring"]],
    [context.get(ownerIntegrationsMonitoringContext), "db/hyperdrive-owner-integrations.ts", ["OwnerIntegrationsMonitoring"]],
    [context.get(ownerOverviewMonitoringContext), "db/hyperdrive-owner-overview.ts", ["OwnerOverviewMonitoring"]],
    [context.get(ownerAccountLifecycleContext), "db/owner-account-lifecycle-contract.ts", ["OwnerAccountLifecycleCommand"]],
  ] as const;
  let count = 0;
  for (const [capability,path,interfaces] of capabilities) {
    const methods = contractMethods(path,interfaces);
    count += methods.length;
    for (const method of methods) expect(Reflect.get(capability,method)).toBeTypeOf("function");
  }
  const profile = context.get(ownerProfileContext);
  for (const [path,name] of [["db/owner-user-profile.ts","OwnerUserProfileReader"],["db/owner-user-history.ts","OwnerUserHistoryReader"]] as const) {
    const methods = contractMethods(path,[name]);
    count += methods.length;
    for (const method of methods) expect(Reflect.get(profile,method)).toBeTypeOf("function");
  }
  expect(capabilities.length+1).toBe(10);
  expect(count).toBe(16);
});
