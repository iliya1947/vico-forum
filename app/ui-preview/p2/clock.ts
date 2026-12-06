/** Advance fixture time by elapsed wall-clock time within one preview instance. */
export function createPreviewClock(referenceTime: Date): () => Date {
  const epoch = referenceTime.getTime();
  const started = Date.now();
  return () => new Date(epoch + Math.max(0, Date.now() - started));
}
