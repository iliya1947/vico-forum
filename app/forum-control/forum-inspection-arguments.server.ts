import { normalizeStructureInspectionArguments } from "../../db/forum-structure";
import { normalizeCorrectedSourceLocale, normalizeHelpModerationReason, normalizeVisibilityReason } from "../../db/forum-service";
import type { HelpSolutionModerationStatus } from "../../db/forum-repository";
import { isValidInspectionInput } from "./inspection-tool-contract";
import type { WriteToolName } from "./write-tool-contract";

export class ForumInspectionArgumentError extends Error {
  constructor(readonly code: string, cause?: unknown) {
    super(code, { cause });
  }
}

/** The same domain normalization used by native execution. Input shape is
 * validated by the closed inspection registry before calling this function. */
export function normalizeForumInspectionArguments(op: WriteToolName, args: Record<string, unknown>): Record<string, unknown> {
  switch (op) {
    case "correct_topic_title_locale": case "correct_post_locale": {
      let sourceLocale: string;
      try { sourceLocale = normalizeCorrectedSourceLocale(String(args.sourceLocale)); }
      catch (error) { throw new ForumInspectionArgumentError("invalid-source-locale", error); }
      const normalized = { ...args, sourceLocale };
      // Locale alias expansion must still fit the closed persisted schema.
      if (!isValidInspectionInput(op, normalized)) throw new ForumInspectionArgumentError("invalid-source-locale");
      return normalized;
    }
    case "hide_topic": case "restore_topic": case "hide_post": case "restore_post": {
      if (typeof args.reason === "string" && !args.reason.trim())
        throw new ForumInspectionArgumentError("required-text-empty");
      try { return { ...args, reason: normalizeVisibilityReason(String(args.reason)) }; }
      catch (error) { throw new ForumInspectionArgumentError("invalid-visibility-reason", error); }
    }
    case "set_help_solution_moderation":
      try {
        return { ...args, outdatedReason: normalizeHelpModerationReason(
          args.status as HelpSolutionModerationStatus | null, args.outdatedReason as string | null) };
      } catch (error) { throw new ForumInspectionArgumentError("invalid-outdated-reason", error); }
    default:
      return normalizeStructureInspectionArguments(op, args);
  }
}
