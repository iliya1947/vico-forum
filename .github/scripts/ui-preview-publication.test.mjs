import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import test from 'node:test';

const workflow = readFileSync(new URL('../workflows/ui-preview-pages.yml', import.meta.url), 'utf8');
const sha = 'a'.repeat(40);
function temporary(callback) {
  const directory = mkdtempSync(join(tmpdir(), 'preview-publish-'));
  try { return callback(directory); } finally { rmSync(directory, { recursive:true, force:true }); }
}

test('publication is restricted to main and deploy depends on the checked build', () => {
  assert.match(workflow, /push:\n {4}branches:\n {6}- main\n {2}workflow_dispatch:/u);
  assert.match(workflow, /build:\n {4}if: github.ref == 'refs\/heads\/main'/u);
  assert.match(workflow, /ref: \$\{\{ github.sha \}\}/u);
  assert.match(workflow, /needs: build/u);
  assert.doesNotMatch(workflow, /^concurrency:/mu);
  assert.match(workflow, / {2}deploy:[\s\S]*? {4}concurrency:\n {6}group: ui-preview-pages\n {6}queue: max\n {6}cancel-in-progress: false/u);
  assert.match(workflow, / {2}deploy:[\s\S]*?Check current main before publication[\s\S]*?Deploy GitHub Pages/u);
  assert.match(workflow, /if: steps.current.outputs.publish == 'true'/u);
});
for (const [name, latest, exit, publish] of [
  ['current main', sha, 0, true], ['superseded source', 'b'.repeat(40), 0, false],
  ['missing main', '', 0, false], ['API failure', sha, 1, false],
]) {
  test(name + ' is handled before publication', () => temporary(directory => {
    const script = workflow.split('        run: |\n')[1].split('      - name: Deploy')[0].replace(/^ {10}/gmu, '');
    writeFileSync(join(directory, 'gh'), '#!/bin/sh\nprintf "%s" "$TEST_LATEST"\nexit "$TEST_EXIT"\n', {mode:0o755});
    const output = join(directory, 'output');
    writeFileSync(output, '');
    const result = spawnSync('bash', ['-e', '-o', 'pipefail', '-c', script], {encoding:'utf8', env:{...process.env,
      PATH:directory + ':' + process.env.PATH, TEST_LATEST:latest, TEST_EXIT:String(exit),
      GH_REPO:'example/forum', SOURCE_SHA:sha, GITHUB_OUTPUT:output}});
    assert.equal(readFileSync(output, 'utf8').includes('publish=true'), publish, result.stderr);
    if (exit || !latest) assert.notEqual(result.status, 0);
    else assert.equal(result.status, 0, result.stderr);
  }));
}
for (const [name, metadata, expected, pass] of [
  ['clean exact source', {sourceSha:sha, dirty:false, fixtureSchemaVersion:1}, sha, true],
  ['different artifact', {sourceSha:sha, dirty:false, fixtureSchemaVersion:1}, 'b'.repeat(40), false],
  ['dirty tree', {sourceSha:sha, dirty:true, fixtureSchemaVersion:1}, sha, false],
  ['unknown schema', {sourceSha:sha, dirty:false}, sha, false],
]) {
  test(name + ' metadata', () => temporary(directory => {
    const file = join(directory, 'source.json');
    writeFileSync(file, JSON.stringify(metadata));
    const result = spawnSync(process.execPath, ['.github/scripts/ui-preview-source.mjs', file], {
      encoding:'utf8', env:{...process.env, EXPECTED_SOURCE_SHA:expected}});
    assert.equal(result.status === 0, pass, result.stderr);
  }));
}
