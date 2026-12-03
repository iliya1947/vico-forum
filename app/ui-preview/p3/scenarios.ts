import { createPagesAddressCodec } from "../p0/pages-address";
import type { PreviewActor } from "../p2/raw-baseline";
import type { P2GoogleScenario } from "../p2/google-auth";
import type { P2ComplaintFault } from "../p2/complaints-state";
import type { P2LocalizationScenario } from "../p2/localization-state";
import type { P2ScenarioProfile } from "../p2/scenario-profile";

interface Scenario {
  readonly google?: P2GoogleScenario;
  readonly complaint?: P2ComplaintFault;
  readonly localization?: P2LocalizationScenario;
  readonly profile?: P2ScenarioProfile;
}
export const P3_ACTORS: readonly PreviewActor[] = ["guest", "member", "moderator", "admin", "owner", "inactive"];
const scenarios: Readonly<Record<string, Scenario>> = {
  baseline: {},
  empty: { profile: { empty: true } },
  measures: { profile: { measures: "active-and-expired" } },
  "google-new": { google: "new-account" },
  "google-denied": { google: "provider-denied" },
  "mail-accepted": { profile: { mail: "accepted" } },
  "mail-rejected": { profile: { mail: "rejected" } },
  "mail-unavailable": { profile: { mail: "unavailable" } },
  "mail-uncertain": { profile: { mail: "uncertain" } },
  "attachment-bucket-unavailable": { profile: { attachments: "bucket-unavailable" } },
  "attachment-storage-unavailable": { profile: { attachments: "storage-unavailable" } },
  "attachment-delayed": { profile: { attachments: "delayed-upload" } },
  "publication-reply-notice": { profile: { publication: "reply-notice" } },
  "publication-conflict": { profile: { publication: "conflict" } },
  "complaint-conflict": { complaint: { operation: "submit", outcome: "conflict" } },
  "complaint-unavailable": { complaint: { operation: "submit", outcome: "unavailable" } },
  "registry-unavailable": { localization: "registry-unavailable" },
  "ui-storage-unavailable": { localization: "ui-storage-unavailable" },
  "content-storage-unavailable": { localization: "content-storage-unavailable" },
  "generation-disabled": { localization: "generation-disabled" },
  "generation-unavailable": { localization: "generation-unavailable" },
  "generation-budget-denied": { localization: "generation-budget-denied" },
  "generation-status-unavailable": { localization: "generation-status-unavailable" },
  "admission-unavailable": { localization: "admission-unavailable" },
};
export const P3_SCENARIOS = Object.keys(scenarios);

export function p3Identity(url: URL) {
  const actor = url.searchParams.get("actor") ?? "member";
  const scenario = url.searchParams.get("scenario") ?? "baseline";
  const selectedActor = P3_ACTORS.find(value => value === actor);
  if (!selectedActor || !Object.hasOwn(scenarios, scenario)) throw new Error("Unknown P3 actor or scenario");
  return { actor: selectedActor, scenario, options: scenarios[scenario]! };
}

/** Decode the public URL without mutating or collapsing its input fields. */
export function parseP3Bootstrap(url: URL, buildKey: string) {
  const identity = p3Identity(url);
  const embedded = url.searchParams.get("embed") === "1";
  const codec = createPagesAddressCodec(url, { ...identity, initialPath: "/en" }, buildKey);
  const path = codec.fromUrl(url, embedded ? "embedded" : "controller");
  return { ...identity, embedded, codec, path };
}
