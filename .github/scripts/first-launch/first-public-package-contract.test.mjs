import assert from "node:assert/strict";
import test from "node:test";
import {firstPublicationPackageContract} from "./first-launch-metadata.mjs";

const fixture=()=>{
  const hyperdrive=[{binding:"HYPERDRIVE",id:"a".repeat(32)},{binding:"WEB_HYPERDRIVE",id:"b".repeat(32)}];
  const observability={enabled:true,head_sampling_rate:1,redact_query_string:true};
  return {raw:{hyperdrive,observability},config:{configPath:"/a/wrangler.jsonc",observability:{...observability},
    assets:{directory:"../client"}},dry:{metadata:{main_module:"index.js",bindings:hyperdrive.map(({binding,id})=>({type:"hyperdrive",name:binding,id}))}},
    snapshot:{manifest:{"/assets/app.js":{hash:"f".repeat(32),size:5}}}};
};
test("the reservation proof binds deploy metadata but not generated absolute paths",()=>{
  const first=fixture(),second=fixture();second.config.configPath="/b/wrangler.jsonc";
  assert.equal(firstPublicationPackageContract(first),firstPublicationPackageContract(second));
  second.config.assets.not_found_handling="none";
  assert.notEqual(firstPublicationPackageContract(first),firstPublicationPackageContract(second));
});
test("reservation refuses unsupported asset type before a write",()=>{
  const f=fixture();f.snapshot.manifest["/unexpected.exe"]={hash:"d".repeat(32),size:1};
  assert.throws(()=>firstPublicationPackageContract(f),/ASSET_TYPE_NOT_REVIEWED/);
});
test("reservation rejects binding drift and missing query redaction",()=>{
  const f=fixture();f.raw.hyperdrive[0].id="c".repeat(32);
  assert.throws(()=>firstPublicationPackageContract(f),/FIRST_PUBLIC_CONFIG_MISMATCH/);
  const g=fixture();g.config.observability.redact_query_string=false;
  assert.throws(()=>firstPublicationPackageContract(g),/FIRST_PUBLIC_OBSERVABILITY_UNVERIFIED/);
});
