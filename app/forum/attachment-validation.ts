/**
 * Synchronous, server-side type gate for private attachment ingestion.
 *
 * This is NOT an antivirus scanner or an archive-content validator. The
 * caller must keep every object private until this gate (and any configured
 * future mandatory scanner) has succeeded.
 */
export const DEFAULT_ATTACHMENT_MAX_BYTES = 50_000_000;
export const ATTACHMENT_SNIFF_BYTES = 4096;

export type AttachmentDetection = "png" | "jpeg" | "gif" | "webp" | "pdf"
  | "zip" | "7z" | "gzip" | "tar" | "ole" | "text" | "executable" | "unknown";
export type AttachmentRejection = "empty" | "too-large" | "invalid-name"
  | "forbidden-extension" | "forbidden-mime" | "executable-signature"
  | "unsupported-extension" | "signature-mismatch" | "mime-mismatch"
  | "binary-content" | "insufficient-evidence" | "invalid-structure";

export type AttachmentInspection =
  | { accepted: true; fileName: string; detected: AttachmentDetection;
      responseMime: string; suspicious: false; scanStatus: "type-checked" }
  | { accepted: false; fileName: string; detected: AttachmentDetection;
      reason: AttachmentRejection; suspicious: boolean; scanStatus: "rejected" };

export interface AttachmentCandidate {
  fileName: string;
  declaredMime: string;
  size: number;
  /** Prefix read from the actual object, not client-provided metadata. */
  prefix: Uint8Array;
  maxBytes?: number;
}

type BinaryDetection = Exclude<AttachmentDetection, "text" | "unknown" | "executable">;
const binaryExtensions: Readonly<Record<string, BinaryDetection>> = {
  png: "png", jpg: "jpeg", jpeg: "jpeg", gif: "gif", webp: "webp",
  pdf: "pdf", zip: "zip", "7z": "7z", gz: "gzip", tgz: "gzip",
  tar: "tar", doc: "ole", xls: "ole", ppt: "ole",
  docx: "zip", xlsx: "zip", pptx: "zip", odt: "zip", ods: "zip",
};
const binaryMime: Readonly<Record<BinaryDetection, string>> = {
  png: "image/png", jpeg: "image/jpeg", gif: "image/gif", webp: "image/webp",
  pdf: "application/pdf", zip: "application/zip", "7z": "application/x-7z-compressed",
  gzip: "application/gzip", tar: "application/x-tar", ole: "application/octet-stream",
};
const forbiddenExtensions = new Set([
  "exe", "dll", "msi", "msp", "msix", "scr", "com", "pif", "cpl", "sys",
  "ocx", "app", "dmg", "apk", "jar", "class", "wasm", "vbs", "vbe", "wsf",
]);
const forbiddenMimes = new Set([
  "application/x-msdownload", "application/x-dosexec",
  "application/x-ms-installer", "application/vnd.microsoft.portable-executable",
  "application/x-executable", "application/x-mach-binary", "application/wasm",
]);
const unicodeFormatControl = /\p{Cf}/u;

function has(bytes: Uint8Array, position: number, signature: readonly number[]): boolean {
  return position + signature.length <= bytes.length
    && signature.every((byte, index) => bytes[position + index] === byte);
}
function ascii(bytes: Uint8Array, at: number, text: string): boolean {
  return [...text].every((value, index) => bytes[at + index] === value.charCodeAt(0));
}
export function detectAttachmentContent(
  bytes: Uint8Array,
  sampleMayContinue = false,
): AttachmentDetection {
  if (has(bytes, 0, [0x4d, 0x5a]) || has(bytes, 0, [0x7f, 0x45, 0x4c, 0x46])
    || [[0xfe, 0xed, 0xfa, 0xce], [0xce, 0xfa, 0xed, 0xfe],
      [0xfe, 0xed, 0xfa, 0xcf], [0xcf, 0xfa, 0xed, 0xfe],
      [0xca, 0xfe, 0xba, 0xbe]].some((sig) => has(bytes, 0, sig))) return "executable";
  if (has(bytes, 0, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return "png";
  if (has(bytes, 0, [0xff, 0xd8, 0xff])) return "jpeg";
  if (ascii(bytes, 0, "GIF87a") || ascii(bytes, 0, "GIF89a")) return "gif";
  if (ascii(bytes, 0, "RIFF") && ascii(bytes, 8, "WEBP")) return "webp";
  if (ascii(bytes, 0, "%PDF-")) return "pdf";
  if (has(bytes, 0, [0x50, 0x4b, 0x03, 0x04])
    || has(bytes, 0, [0x50, 0x4b, 0x05, 0x06])
    || has(bytes, 0, [0x50, 0x4b, 0x07, 0x08])) return "zip";
  if (has(bytes, 0, [0x37, 0x7a, 0xbc, 0xaf, 0x27, 0x1c])) return "7z";
  if (has(bytes, 0, [0x1f, 0x8b])) return "gzip";
  // Empty TAR archives contain two 512-byte zero end markers, with no ustar header.
  // The separate TAR structural validator verifies the complete object after storage.
  if (ascii(bytes, 257, "ustar")
    || (bytes.length >= 1024 && bytes.subarray(0, 1024).every((byte) => byte === 0))) return "tar";
  if (has(bytes, 0, [0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1])) return "ole";
  if (bytes.length === 0) return "unknown";
  for (const byte of bytes) {
    if (byte < 32 && byte !== 9 && byte !== 10 && byte !== 13) return "unknown";
  }
  // Validate every sampled byte. Streaming mode is used only when this is a
  // real prefix of a larger file: it tolerates an incomplete UTF-8 code point
  // at the boundary, but still rejects malformed bytes inside the sample.
  try {
    new TextDecoder("utf-8", { fatal: true }).decode(bytes, { stream: sampleMayContinue });
  } catch {
    return "unknown";
  }
  return "text";
}

type DeclaredMimeExpectation = {
  detected: AttachmentDetection;
  /** Specific semantic claim; absent means a deliberately generic family MIME. */
  semantic?: string;
};
const declaredMimeExpectations: Readonly<Record<string, DeclaredMimeExpectation>> = {
  "image/png": { detected: "png", semantic: "png" },
  "image/jpeg": { detected: "jpeg", semantic: "jpeg" },
  "image/jpg": { detected: "jpeg", semantic: "jpeg" },
  "image/gif": { detected: "gif", semantic: "gif" },
  "image/webp": { detected: "webp", semantic: "webp" },
  "application/pdf": { detected: "pdf", semantic: "pdf" },
  "application/zip": { detected: "zip" },
  "application/x-zip-compressed": { detected: "zip" },
  "application/x-7z-compressed": { detected: "7z", semantic: "7z" },
  "application/gzip": { detected: "gzip", semantic: "gzip" },
  "application/x-gzip": { detected: "gzip", semantic: "gzip" },
  "application/x-tar": { detected: "tar", semantic: "tar" },
  "application/msword": { detected: "ole", semantic: "doc" },
  "application/vnd.ms-excel": { detected: "ole", semantic: "xls" },
  "application/vnd.ms-powerpoint": { detected: "ole", semantic: "ppt" },
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": {
    detected: "zip", semantic: "docx",
  },
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": {
    detected: "zip", semantic: "xlsx",
  },
  "application/vnd.openxmlformats-officedocument.presentationml.presentation": {
    detected: "zip", semantic: "pptx",
  },
  "application/vnd.oasis.opendocument.text": { detected: "zip", semantic: "odt" },
  "application/vnd.oasis.opendocument.spreadsheet": { detected: "zip", semantic: "ods" },
  "text/plain": { detected: "text" },
  "text/html": { detected: "text", semantic: "html" },
  "text/css": { detected: "text", semantic: "css" },
  "text/csv": { detected: "text", semantic: "csv" },
  "text/xml": { detected: "text", semantic: "xml" },
  "image/svg+xml": { detected: "text", semantic: "svg" },
  "application/json": { detected: "text", semantic: "json" },
  "application/xml": { detected: "text", semantic: "xml" },
  "application/javascript": { detected: "text", semantic: "javascript" },
  "text/javascript": { detected: "text", semantic: "javascript" },
};
const extensionSemantics: Readonly<Record<string, string>> = {
  png: "png", jpg: "jpeg", jpeg: "jpeg", gif: "gif", webp: "webp", pdf: "pdf",
  zip: "zip", "7z": "7z", gz: "gzip", tgz: "gzip", tar: "tar",
  doc: "doc", xls: "xls", ppt: "ppt", docx: "docx", xlsx: "xlsx", pptx: "pptx",
  odt: "odt", ods: "ods", html: "html", htm: "html", css: "css", csv: "csv",
  xml: "xml", svg: "svg", json: "json", js: "javascript", mjs: "javascript",
  cjs: "javascript",
};

function declaredMimeExpectation(mime: string): DeclaredMimeExpectation | "generic" | "unknown" {
  if (!mime || mime === "application/octet-stream") return "generic";
  const known = declaredMimeExpectations[mime];
  if (known) return known;
  return "unknown";
}

export function inspectAttachment(candidate: AttachmentCandidate): AttachmentInspection {
  const hasPath = /[/\\]/u.test(candidate.fileName);
  const name = candidate.fileName.split(/[/\\]/u).pop()?.trim() ?? "";
  const extension = name.toLowerCase().split(".").pop() ?? "";
  const mime = candidate.declaredMime.split(";")[0]!.trim().toLowerCase();
  const detected = detectAttachmentContent(
    candidate.prefix,
    candidate.size > candidate.prefix.length,
  );
  const reject = (reason: AttachmentRejection, suspicious = true): AttachmentInspection =>
    ({ accepted: false, fileName: name, detected, reason, suspicious, scanStatus: "rejected" });
  const maxBytes = candidate.maxBytes ?? DEFAULT_ATTACHMENT_MAX_BYTES;
  if (hasPath) return reject("invalid-name");
  if (!name || name === "." || name === ".." || name.length > 255
    || [...name].some((character) => character.charCodeAt(0) < 32 || character.charCodeAt(0) === 127)
    || unicodeFormatControl.test(name)) return reject("invalid-name");
  if (!Number.isSafeInteger(candidate.size) || candidate.size <= 0) return reject("empty", false);
  if (!Number.isSafeInteger(maxBytes) || maxBytes <= 0 || candidate.size > maxBytes) return reject("too-large", false);
  if (candidate.prefix.length < Math.min(candidate.size, ATTACHMENT_SNIFF_BYTES)) return reject("insufficient-evidence", false);
  if (forbiddenExtensions.has(extension)) return reject("forbidden-extension");
  if (forbiddenMimes.has(mime)) return reject("forbidden-mime");
  if (detected === "executable") return reject("executable-signature");
  const binaryExpected = binaryExtensions[extension];
  // Text/source/config formats are intentionally not extension-allowlisted:
  // any non-forbidden name may pass when the actual sampled content is valid text.
  // Recognized binary formats still require their matching extension/signature pair.
  if (binaryExpected ? detected !== binaryExpected : detected !== "text") {
    return reject(detected === "unknown" && !binaryExpected ? "binary-content" : "signature-mismatch");
  }
  // Some clients send text CSV with the legacy Excel MIME. Allow that alias
  // only for .csv, after independently requiring text. .xls retains its OLE checks.
  const mimeExpected = declaredMimeExpectation(
    name.toLowerCase().endsWith(".csv") && mime === "application/vnd.ms-excel" ? "text/csv" : mime,
  );
  if (mimeExpected !== "generic") {
    if (mimeExpected === "unknown") {
      // Unknown application/* is tolerated only for broad text/source names where
      // neither extension nor content claims a known semantic file format.
      const broadTextMime = mime.startsWith("text/") || mime.startsWith("application/");
      if (detected !== "text" || extensionSemantics[extension] || !broadTextMime) {
        return reject("mime-mismatch");
      }
    } else {
      if (mimeExpected.detected !== detected) return reject("mime-mismatch");
      const extensionSemantic = extensionSemantics[extension];
      if (mimeExpected.semantic && extensionSemantic && mimeExpected.semantic !== extensionSemantic) {
        return reject("mime-mismatch");
      }
    }
  }
  return {
    accepted: true, fileName: name, detected, scanStatus: "type-checked", suspicious: false,
    // Never render uploaded HTML/SVG/scripts in the forum's origin.
    responseMime: detected === "text" ? "text/plain; charset=utf-8" : binaryMime[binaryExpected!],
  };
}
