import { readFileSync } from 'node:fs';

const metadata = JSON.parse(readFileSync(process.argv[2], 'utf8'));
if (!/^[a-f0-9]{40}$/.test(metadata.sourceSha) || metadata.sourceSha !== process.env.EXPECTED_SOURCE_SHA
    || metadata.dirty !== false || !Number.isInteger(metadata.fixtureSchemaVersion) || metadata.fixtureSchemaVersion < 1) {
  throw new Error('Preview artifact must identify this exact clean source checkout and fixture schema');
}
console.log(`Preview source verified: ${metadata.sourceSha}, fixture schema ${metadata.fixtureSchemaVersion}`);
