import assert from 'node:assert/strict';
import test from 'node:test';
import {assertExactVersionHyperdrive,openAndSmoke} from './public-route-guard.mjs';

const bindings=[{name:'HYPERDRIVE',type:'hyperdrive',id:'a'.repeat(32)},
  {name:'WEB_HYPERDRIVE',type:'hyperdrive',id:'b'.repeat(32)}];

test('both exact binding ids required; wrong id or duplicate fails closed',()=>{
  assert.doesNotThrow(()=>assertExactVersionHyperdrive({bindings},bindings));
  assert.throws(()=>assertExactVersionHyperdrive({bindings:[bindings[0],{...bindings[1],id:'c'.repeat(32)}]},bindings),/HYPERDRIVE_READBACK/);
  assert.throws(()=>assertExactVersionHyperdrive({bindings:[...bindings,bindings[0]]},bindings),/HYPERDRIVE_READBACK/);
});
function fixture({drift,smokeFail,openUnknown,closeUnknown,closeStaysOpen}={}){
  let route=false,checks=0;
  const writes=[];
  return {writes,route:()=>route,ops:{
    assertCurrentMain:async()=>{},
    assertActive:async()=>{if(++checks===drift)throw Error('ACTIVE_DEPLOYMENT_CHANGED');},
    readRoute:async()=>route,
    setRoute:async(enabled)=>{
      writes.push(enabled);
      if(enabled||!closeStaysOpen)route=enabled;
      if((enabled&&openUnknown)||(!enabled&&closeUnknown))throw Error('receipt unknown');
    },
    smoke:async()=>{if(smokeFail)throw Error('guest smoke failed');},
  }};
}
test('version substitution before opening does not mutate the route',async()=>{
  const f=fixture({drift:1});
  await assert.rejects(openAndSmoke(f.ops),/ACTIVE_DEPLOYMENT_CHANGED/);
  assert.deepEqual(f.writes,[]);
});
test('successful exact version checks open once',async()=>{
  const f=fixture();
  await openAndSmoke(f.ops);
  assert.deepEqual(f.writes,[true]);assert.equal(f.route(),true);
});
test('smoke failure closes only this deployment route and verifies closure',async()=>{
  const f=fixture({smokeFail:true});
  await assert.rejects(openAndSmoke(f.ops),/ROUTE_CONFIRMED_CLOSED_NO_RETRY/);
  assert.deepEqual(f.writes,[true,false]);assert.equal(f.route(),false);
});
test('ambiguous opening reconciles without another open',async()=>{
  const f=fixture({openUnknown:true,closeUnknown:true});
  await assert.rejects(openAndSmoke(f.ops),/ROUTE_CONFIRMED_CLOSED_NO_RETRY/);
  assert.deepEqual(f.writes,[true,false]);assert.equal(f.route(),false);
});
test('unknown closure remains explicit HOLD',async()=>{
  const f=fixture({smokeFail:true,closeStaysOpen:true});
  await assert.rejects(openAndSmoke(f.ops),/HOLD_ROUTE_NOT_CONFIRMED_CLOSED_NO_RETRY/);
  assert.deepEqual(f.writes,[true,false]);
});
test('persistent deployment drift after open is never modified by compensation',async()=>{
  const f=fixture();
  let checks=0;
  f.ops.assertActive=async()=>{if(++checks>=2)throw Error('ACTIVE_DEPLOYMENT_CHANGED');};
  await assert.rejects(openAndSmoke(f.ops),/HOLD_ROUTE_NOT_CONFIRMED_CLOSED_NO_RETRY/);
  assert.deepEqual(f.writes,[true]);
});
