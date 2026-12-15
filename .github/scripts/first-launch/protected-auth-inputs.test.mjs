import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {assertProtectedAuthInputs, PUBLIC_FORUM_ORIGIN} from './protected-auth-inputs.mjs';

const valid={BETTER_AUTH_SECRET:'s'.repeat(32), BETTER_AUTH_URL:PUBLIC_FORUM_ORIGIN,
  GOOGLE_CLIENT_ID:'fake-client', GOOGLE_CLIENT_SECRET:'fake-secret'};
test('valid inputs and fixed origin accepted',()=>assert.doesNotThrow(()=>assertProtectedAuthInputs(valid)));
for(const name of Object.keys(valid)){
  test(`missing ${name} stops before Cloudflare preflight and reservation`,()=>{
    const inputs={...valid};
    delete inputs[name];
    assert.throws(()=>assertProtectedAuthInputs(inputs),{message:'PROTECTED_AUTH_INPUTS_NOT_READY'});
  });
}
test('reject short secret, whitespace-only input, alternate origin and origin with path',()=>{
  for(const patch of [{BETTER_AUTH_SECRET:'x'},{GOOGLE_CLIENT_SECRET:' '},{BETTER_AUTH_URL:'https://example.test'},{BETTER_AUTH_URL:PUBLIC_FORUM_ORIGIN+'/x'}])
    assert.throws(()=>assertProtectedAuthInputs({...valid,...patch}),{message:'PROTECTED_AUTH_INPUTS_NOT_READY'});
});
test('reject each ASCII control, including DEL, within each protected credential',()=>{
  for(const name of ['BETTER_AUTH_SECRET','GOOGLE_CLIENT_ID','GOOGLE_CLIENT_SECRET']){
    for(const code of [...Array.from({length:32},(_,i)=>i),127]){
      const value=valid[name]+String.fromCharCode(code)+'suffix';
      assert.throws(()=>assertProtectedAuthInputs({...valid,[name]:value}),{message:'PROTECTED_AUTH_INPUTS_NOT_READY'});
    }
  }
});
test('workflow wiring requires successful protected auth check before reserve and repeats at upload',()=>{
  const workflow=readFileSync(new URL('../../workflows/production-first-worker-upload.yml',import.meta.url),'utf8');
  const verify=workflow.split('  verify-cf:')[1].split('  reserve:')[0];
  assert.match(verify,/environment: production-worker/);
  for(const name of Object.keys(valid))assert.match(verify,new RegExp(name+':'));
  assert.match(workflow.split('  reserve:')[1].split('  upload:')[0],/needs: \[verify-db, verify-cf\]/);
  const pre=readFileSync(new URL('./preflight-cf-job.mjs',import.meta.url),'utf8');
  assert.ok(pre.indexOf('assertProtectedAuthInputs(e)')>=0&&pre.indexOf('assertProtectedAuthInputs(e)')<pre.indexOf('await preflightCloudflare('));
  const upload=readFileSync(new URL('./first-launch-job.mjs',import.meta.url),'utf8');
  assert.ok(upload.indexOf('assertProtectedAuthInputs(e)')>=0&&upload.indexOf('assertProtectedAuthInputs(e)')<upload.indexOf('await uploader.run()'));
});
