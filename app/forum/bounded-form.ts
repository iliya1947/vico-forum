// Bound ordinary control forms before delegating decoding to the native parser.
// Attachment uploads use their own streaming path and are not control forms.
import { FORUM_FORM_MAX_BYTES } from "./publication-limits";

export async function readBoundedFormData(request: Pick<Request, "headers" | "body">, maxBytes = FORUM_FORM_MAX_BYTES): Promise<FormData> {
  const type = request.headers.get("content-type") ?? "";
  if (!Number.isSafeInteger(maxBytes) || maxBytes <= 0 ||
      !/^(?:application\/x-www-form-urlencoded|multipart\/form-data)(?:\s*;|$)/iu.test(type)) {
    throw new TypeError("Invalid form");
  }
  const declared = request.headers.get("content-length");
  const reader = request.body?.getReader();
  const chunks: Uint8Array<ArrayBuffer>[] = [];
  let size = 0;
  try {
    if (declared !== null && (!/^\d+$/u.test(declared) || Number(declared) > maxBytes)) {
      throw new RangeError("Form too large");
    }
    if (reader) {
      while (true) {
        const next = await reader.read();
        if (next.done) break;
        if (next.value.byteLength === 0) continue;
        size += next.value.byteLength;
        if (size > maxBytes) throw new RangeError("Form too large");
        // Fixed-size pages keep the number of retained objects bounded too.
        let offset = 0;
        while (offset < next.value.byteLength) {
          const position = size - next.value.byteLength + offset;
          const index = Math.floor(position / 16384);
          const page = chunks[index] ??= new Uint8Array(Math.min(16384, maxBytes - index * 16384));
          const start = position % 16384;
          const count = Math.min(page.length - start, next.value.byteLength - offset);
          page.set(next.value.subarray(offset, offset + count), start);
          offset += count;
        }
      }
    }
  } catch (error) {
    if (reader) void reader.cancel().catch(() => {});
    throw error;
  } finally {
    reader?.releaseLock();
  }
  const bytes = new Uint8Array(size);
  let position = 0;
  for (const page of chunks) {
    const count = Math.min(page.length, size - position);
    bytes.set(page.subarray(0, count), position);
    position += count;
  }
  return new Response(bytes, { headers: { "content-type": type } }).formData();
}
