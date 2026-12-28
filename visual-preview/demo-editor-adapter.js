// Demo-only SPA lifecycle; no network or session state.
const root=document.getElementById('root'),bridge=window.vicoPublicationEditor;
if(bridge&&root){let scheduled=false;const run=()=>{scheduled=false;bridge.mount(root)};
 const schedule=()=>{if(scheduled)return;scheduled=true;requestAnimationFrame(run)};
 window.vicoDemoEditorRefresh=schedule;
 new MutationObserver(schedule).observe(root,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:['disabled','readonly','aria-busy','data-vico-publication-frozen']});
 new MutationObserver(schedule).observe(document.documentElement,{attributes:true,attributeFilter:['lang','dir','data-theme']});schedule();
}
