const hold=code=>{throw Error(code);};

export function assertExactVersionHyperdrive(result, expected) {
  if(!Array.isArray(result?.bindings)||!Array.isArray(expected)||expected.length!==2||
     new Set(expected.map(x=>x.name)).size!==2||new Set(expected.map(x=>x.id)).size!==2)
    hold('VERSION_HYPERDRIVE_READBACK_UNVERIFIED');
  const actual=result.bindings.filter(x=>x?.type==='hyperdrive' || expected.some(y=>x?.name===y.name));
  if(actual.length!==2 || !expected.every(binding=>actual.filter(x=>
    x?.type==='hyperdrive'&&x.name===binding.name&&x.id===binding.id).length===1))
    hold('VERSION_HYPERDRIVE_READBACK_UNVERIFIED');
}

// Cloudflare has no compare-and-swap here. This protocol requires one operator,
// no auto-deploy and no concurrent dashboard or API writes to this Worker.
export async function openAndSmoke({assertActive,assertCurrentMain,readRoute,setRoute,smoke}) {
  await assertCurrentMain();
  if(await readRoute()!==false)hold('PRIMARY_ROUTE_NOT_CLOSED_BEFORE_ACTIVATION');
  await assertActive();
  try {
    await setRoute(true);
    await assertActive();
    if(await readRoute()!==true)hold('PRIMARY_ROUTE_READBACK_UNVERIFIED');
    await smoke();
    if(await readRoute()!==true)hold('PRIMARY_ROUTE_CHANGED_AFTER_SMOKE');
    await assertActive();
  } catch {
    // An open POST with an ambiguous receipt is never repeated. Reconcile.
    // If another deployment is now active, do not write to its route.
    try {
      const enabled=await readRoute();
      if(enabled!==false){
        if(enabled!==true)hold('PRIMARY_ROUTE_STATE_UNKNOWN');
        await assertActive();
        try { await setRoute(false); } catch { /* GET may still prove it closed. */ }
        if(await readRoute()!==false)hold('PRIMARY_ROUTE_CLOSURE_UNVERIFIED');
      }
    } catch { hold('PUBLIC_SMOKE_OR_OPEN_HOLD_ROUTE_NOT_CONFIRMED_CLOSED_NO_RETRY'); }
    hold('PUBLIC_SMOKE_OR_OPEN_FAILED_ROUTE_CONFIRMED_CLOSED_NO_RETRY');
  }
}
