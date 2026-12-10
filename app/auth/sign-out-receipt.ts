export const retiredSessionStampHeader = "x-vico-retired-session";

export function readRetiredSessionStamp(response: Response): string | undefined {
  const value = response.headers.get(retiredSessionStampHeader);
  return value && /^[0-9a-f]{64}$/.test(value) ? value : undefined;
}
