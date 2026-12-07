/** Bounds native OAuth form parsing without importing forum command contracts. */
export const forumControlRequestByteLimit = 65_536;
class InvalidTransportInput extends Error {}

export async function readBoundedBody(message: Request | Response, maxBytes: number): Promise<Uint8Array<ArrayBuffer>> {
  const length = message.headers.get("Content-Length");
  if (length !== null && (!/^\d+$/.test(length) || Number(length) > maxBytes)) throw new InvalidTransportInput();
  const reader = message.body?.getReader();
  if (!reader) throw new InvalidTransportInput();
  try {
    const chunks: Uint8Array[] = [];
    let size = 0;
    for (;;) {
      const chunk = await reader.read();
      if (chunk.done) break;
      size += chunk.value.byteLength;
      if (size > maxBytes) throw new InvalidTransportInput();
      chunks.push(chunk.value);
    }
    const result = new Uint8Array(size);
    let offset = 0;
    for (const chunk of chunks) { result.set(chunk, offset); offset += chunk.byteLength; }
    return result;
  } finally { void reader.cancel().catch(() => {}); }
}
