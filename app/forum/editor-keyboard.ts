export function isEditorCompositionKey(event: Pick<KeyboardEvent, "isComposing" | "keyCode">): boolean {
  // A composition-confirming key can still report the legacy IME code after compositionend.
  return event.isComposing || event.keyCode === 229;
}
