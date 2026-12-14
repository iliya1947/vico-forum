import { createHash } from 'node:crypto';

const UUID = /^[a-f\d]{8}(?:-[a-f\d]{4}){3}-[a-f\d]{12}$/i;
const strongDigest = /^[a-f\d]{64}$/i;
const fail = () => { throw new Error('CLOUDFLARE_MODULE_READBACK_NOT_VERIFIED'); };

// Use the full content readback if provided; a version message alone is not proof.
export function assertVersionModules(details, id, expected) {
  if (!UUID.test(id ?? '') || details?.id?.toLowerCase() !== id.toLowerCase() ||
      !Array.isArray(expected) || expected.length === 0 ||
      !Array.isArray(details.modules) || details.modules.length !== expected.length ||
      details.main_module !== 'index.js' || !expected.some(x => x.name === 'index.js')) fail();

  const byName = new Map(expected.map(row => [row.name, row]));
  if (byName.size !== expected.length) fail();
  for (const actual of details.modules) {
    const wanted = byName.get(actual?.name);
    if (!wanted || !strongDigest.test(wanted.sha256 ?? '') || actual.content_type !== wanted.type) fail();
    let sha = actual.content_sha256;
    if (actual.content_base64 != null) {
      if (typeof actual.content_base64 !== 'string') fail();
      const raw = Buffer.from(actual.content_base64, 'base64');
      if (raw.toString('base64') !== actual.content_base64 || raw.length !== wanted.bytes) fail();
      const computed = createHash('sha256').update(raw).digest('hex');
      if (sha != null && (!strongDigest.test(sha) || sha.toLowerCase() !== computed)) fail();
      sha = computed;
    }
    if (!strongDigest.test(sha ?? '') || sha.toLowerCase() !== wanted.sha256.toLowerCase()) fail();
    byName.delete(actual.name);
  }
  if (byName.size !== 0) fail();
}
