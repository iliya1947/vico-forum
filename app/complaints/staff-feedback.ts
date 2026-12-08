const invalidKeys = {
  note: "complaintStaffNoteInvalid",
  decision: "complaintStaffDecisionInvalid",
  priority: "complaintStaffPriorityInvalid",
  weights: "complaintStaffWeightsInvalid",
} as const;
const unavailableKeys = {
  note: "complaintStaffNoteUnconfirmed",
  decision: "complaintStaffDecisionUnconfirmed",
  priority: "complaintStaffPriorityUnconfirmed",
  weights: "complaintStaffWeightsUnconfirmed",
} as const;

export function complaintStaffFeedback(
  kind: keyof typeof invalidKeys, error: string,
  conflict: "complaintTriageConflict" | "complaintReviewChanged" | "complaintPrioritySettingsConflict" | "complaintStaffNoteConflict",
) {
  if (error === "invalid") return invalidKeys[kind];
  if (error === "conflict") return conflict;
  if (error === "unauthenticated") return "settingsSecurityUnauthenticated";
  if (error === "forbidden") return "complaintStaffActionForbidden";
  if (error === "notFound") return "complaintStaffActionNotFound";
  // A storage or transport failure does not establish that the write failed.
  return unavailableKeys[kind];
}
