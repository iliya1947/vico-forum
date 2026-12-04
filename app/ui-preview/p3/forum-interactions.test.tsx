// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { act, cleanup, fireEvent, render, waitFor, within } from "@testing-library/react";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { resolve } from "node:path";
import { File as NativeFile } from "node:buffer";
import type { P2ScenarioProfile } from "../p2/scenario-profile";
import type { P2ComplaintFault } from "../p2/complaints-state";
import { installBrowserAddress, browserAddress } from "../../browser-address";
import { publishedMentionRecipients } from "../../forum/mentions";
import { applyThemePreference } from "../../theme";
import { createMemoryRouter, createPath, RouterContextProvider, RouterProvider } from "react-router";
import routeConfig from "../../routes";
import type { ForumTopicPage } from "../../../db/forum-repository";
import { AttachmentUrlProvider } from "../../forum/attachment-url";
import { forumReaderForRequest } from "../../forum/request-context";
import { createPreviewRouteManifest, type PreviewRouteDescriptor } from "../build/route-manifest";
import { createPreviewResourceRoutes, createPreviewScreenAdapter } from "../p0/route-adapter";
import { installPreviewResourceTransport } from "../p0/resource-transport";
import { createPreviewAttachmentUrls } from "../p0/attachment-urls";
import { assertP2RawBaselineIntegrity, createP2RawBaseline, type PreviewActor } from "../p2/raw-baseline";
import { createP2AuthSessionFlow } from "../p2/session-context";
import { P0_TOPIC_ID } from "../p0/fixture";
import { attachP3RequestLifecycle } from "./request-lifecycle";
import { createPagesAddressCodec } from "../p0/pages-address";
import { installPagesLocationAdapter, previewScreenLinkHref } from "../p0/pages-location";
import { installProviderNavigation } from "../../auth/provider-navigation";
import { completeLocalProviderNavigation } from "./provider-navigation";
import type { P2GoogleScenario } from "../p2/google-auth";
import type { P2LocalizationScenario } from "../p2/localization-state";
import { createPreviewDocumentAdapter } from "../p0/document";
import { createP3ResourceDownload } from "./resource-download";
import { ResourceDownloadProvider } from "../../forum/resource-download-link";
import { MAX_AUTOMATIC_POST_TRANSLATION_SEMANTIC_CHARACTERS } from "../../localization/content-generation-policy";
import { createTranslationRuntime } from "../../localization/runtime";
import { historyPagePath } from "../../admin/history-path";

// Product modules are cached across this jsdom file. Install a stable, fail-closed
// fetch entry before *any* imports can initialize the Better Auth singleton.
// Each mounted test still uses the real resource transport and fresh controller.
const authFetchBridge=vi.hoisted(()=>{
  const original=globalThis.fetch;
  const originalWindow=window.fetch;
  let active:typeof fetch|null=null;
  const bridge:typeof fetch=(input,init)=>{
    if(!active)return Promise.reject(new Error("No mounted P3 resource transport"));
    return active(input,init);
  };
  globalThis.fetch=bridge;
  window.fetch=bridge;
  return {
    activate(fetcher:typeof fetch){
      if(active)throw new Error("P3 resource transport already active");
      if(fetcher===bridge)throw new Error("Missing P3 resource transport");
      active=fetcher;
    },
    deactivate(){active=null;},
    restore(){active=null;globalThis.fetch=original;window.fetch=originalWindow;},
  };
});
afterAll(()=>authFetchBridge.restore());

const manifest=createPreviewRouteManifest(routeConfig,resolve(process.cwd(),"app"));
function flatten(route:PreviewRouteDescriptor):PreviewRouteDescriptor[]{
  return [route,...(route.children??[]).flatMap(flatten)];
}
const imports=import.meta.glob<Record<string,unknown>>(["../../root.tsx","../../routes/*.ts","../../routes/*.tsx"]);
const modules=new Map<string,Record<string,unknown>>();
beforeAll(async()=>{
  for(const route of flatten(manifest)){
    const load=imports["../../"+route.file];
    if(!load)throw new Error("Missing original route "+route.id);
    modules.set(route.id,await load());
  }
},60_000);
let activeMountClose:(()=>void)|undefined;
afterEach(()=>{
  try{activeMountClose?.();}finally{cleanup();}
});

const origin=window.location.origin;
const topicPath=(id:string)=>"/en/topics/"+encodeURIComponent(id);
const reviewPath=topicPath("preview-review-topic");
// Only the DOM query methods are needed here, not the ambient mutation API
// shared with Cloudflare HTMLRewriter.
type QueryRoot=Pick<Document,"querySelector"|"querySelectorAll">;
function element<T extends HTMLElement=HTMLElement>(selector:string,parent:QueryRoot=document):T{
  const node=parent.querySelector<T>(selector);
  if(!node)throw new Error("Missing actual UI control: "+selector);
  return node;
}
async function visible<T extends HTMLElement=HTMLElement>(selector:string){
  return waitFor(()=>{const node=element<T>(selector);expect(node).toBeVisible();return node;},{timeout:10_000});
}
// HTMLSelectElement has its own remove overload; use a real DOM subtype
// check rather than forcing it through the HTMLElement generic constraint.
function selectElement(selector:string,parent:QueryRoot=document):HTMLSelectElement{
  const node=parent.querySelector(selector);
  if(!(node instanceof HTMLSelectElement))throw new Error("Missing actual select control: "+selector);
  return node;
}
async function visibleSelect(selector:string){
  return waitFor(()=>{const node=selectElement(selector);expect(node).toBeVisible();return node;},{timeout:10_000});
}
const submit=(form:HTMLElement,label:string)=>within(form).getByRole("button",{name:label});
const advanced=(form:HTMLElement)=>{
  const editor=element(".markdown-editor",form);
  if(editor.dataset.authoring==="simple")fireEvent.click(within(form).getByRole("button",{name:"Advanced"}));
  expect(editor).toHaveAttribute("data-authoring","advanced");
  return editor;
};
function source(form:HTMLElement,id:string,value:string){
  const input=element<HTMLTextAreaElement>("textarea[id="+JSON.stringify(id)+"]",form);
  fireEvent.change(input,{target:{value}});
  return input;
}
async function pressSubmit(form:HTMLElement,label:string){
  const button=await waitFor(()=>{const node=submit(form,label);expect(node).toBeInTheDocument();expect(node).toBeVisible();expect(node).toBeEnabled();return node;},{timeout:10_000});
  fireEvent.click(button);
}
async function mount(path:string,actor:PreviewActor="member",empty=false,profile:P2ScenarioProfile={},complaintFault?:P2ComplaintFault,
  augmentBaseline?:(baseline:ReturnType<typeof createP2RawBaseline>)=>ReturnType<typeof createP2RawBaseline>,
  authScenario?:{google?:P2GoogleScenario;localization?:P2LocalizationScenario;document?:boolean;downloads?:boolean}){
  const raw=createP2RawBaseline(new Date());
  const baseline=augmentBaseline?augmentBaseline(raw):raw;
  if(augmentBaseline)assertP2RawBaselineIntegrity(baseline);
  const flow=createP2AuthSessionFlow(baseline,actor,authScenario?.google??"existing",complaintFault,authScenario?.localization??"baseline",{...profile,empty,
    ...(authScenario?{deferGoogleRedirect:true}:{})});
  if(activeMountClose)throw new Error("Previous P3 mount still active");
  const releases:(()=>void)[]=[];
  let closed=false;
  function close(){
    if(closed)return;
    closed=true;
    activeMountClose=undefined;
    const errors:unknown[]=[];
    for(const release of releases.reverse()){
      try{release();}catch(error){errors.push(error);}
    }
    if(errors.length)throw new AggregateError(errors,"P3 mount cleanup failed");
  }
  activeMountClose=close;
  try{
    const stores=[window.localStorage,window.sessionStorage].map(storage=>({
      storage,entries:Object.keys(storage).map(key=>[key,storage.getItem(key)!] as const),
    }));
    releases.push(()=>{
      for(const {storage,entries} of stores){
        storage.clear();
        for(const [key,value] of entries)storage.setItem(key,value);
      }
      applyThemePreference();
    });
    const originalFetch=window.fetch;
    const unexpectedFetch=vi.fn(async()=>{throw new Error("Unexpected native network request");});
    window.fetch=unexpectedFetch;
    releases.push(()=>{window.fetch=originalFetch;expect(unexpectedFetch).not.toHaveBeenCalled();});
    const transport=installPreviewResourceTransport({manifest,createContext:()=>new RouterContextProvider()});
    releases.push(()=>transport.dispose());
    const screenAdapter=createPreviewScreenAdapter(manifest,modules,true,()=>origin);
    const routes=attachP3RequestLifecycle(screenAdapter.routes,flow,origin);
    transport.configure(attachP3RequestLifecycle(
      createPreviewResourceRoutes(manifest,modules,true,()=>origin),flow,origin),modules);
    authFetchBridge.activate(window.fetch);
    releases.push(()=>authFetchBridge.deactivate());
    const router=createMemoryRouter(routes,{dataStrategy:screenAdapter.dataStrategy,initialEntries:[path],getContext:()=>new RouterContextProvider()});
    releases.push(()=>router.dispose());
    let blobSequence=0;
    const urls=createPreviewAttachmentUrls(flow.readAttachmentAsset,{
      createObjectURL:()=> "blob:preview/"+(++blobSequence),revokeObjectURL:()=>{},
    });
    releases.push(()=>urls.dispose());
    const nativeAddress=browserAddress();
    const savedAddress=window.location.href,savedHistory=window.history.state;
    const codec=authScenario?createPagesAddressCodec(new URL("/preview/",origin),{actor,scenario:"baseline",initialPath:path}):null;
    if(codec){
      releases.push(()=>window.history.replaceState(savedHistory,"",savedAddress));
      window.history.replaceState(null,"",codec.href(path));
    }
    const pages=codec?installPagesLocationAdapter(router,{codec}):null;
    const previewHref=(path:string)=>"/preview/?"+new URLSearchParams({embed:"1",path,actor,scenario:"baseline"});
    const restoreAddress=pages?()=>pages.dispose()
      :installBrowserAddress({...nativeAddress,href:previewHref,
        linkHref:href=>previewScreenLinkHref(href,new URL(createPath(router.state.location),origin),router.routes,previewHref)});
    releases.push(restoreAddress);
    const restoreProvider=authScenario?installProviderNavigation(target=>completeLocalProviderNavigation(target,origin,
      (input,init)=>window.fetch(input,init),async path=>{await router.navigate(path,{replace:true});router.revalidate();})):()=>{};
    releases.push(restoreProvider);
    const savedLang=document.documentElement.lang,savedDir=document.documentElement.dir;
    if(authScenario?.document)releases.push(()=>{document.documentElement.lang=savedLang;document.documentElement.dir=savedDir;});
    const documentAdapter=authScenario?.document?createPreviewDocumentAdapter(modules):null;
    if(documentAdapter)releases.push(()=>documentAdapter.dispose());
    const syncDocument=()=>{if(router.state.initialized)documentAdapter?.sync(router.state);};
    const unsubscribeDocument=router.subscribe(syncDocument);
    releases.push(unsubscribeDocument);
    syncDocument();
    const downloaded:{blob:Blob;url:string}[]=[];
    const save=vi.fn<(url:string,fileName:string)=>void>();
    const revoked=vi.fn<(url:string)=>void>();
    const download=createP3ResourceDownload(origin,{
      fetch:(input,init)=>window.fetch(input,init),
      createObjectURL:blob=>{
        if(!("size" in blob))throw new Error("Expected a Blob, not a MediaSource");
        const url="blob:download/"+(downloaded.length+1);downloaded.push({blob,url});return url;
      },
      revokeObjectURL:revoked,save,
    },async()=>{
      const {session}=await flow.runtime.getSession(new Headers());
      return session?()=>flow.runtime.isCurrentAuthorizationSession(session):null;
    });
    releases.push(()=>download.dispose());
    const screen=<RouterProvider router={router}/>;
    // Also release a partially rendered tree if render itself throws.
    releases.push(cleanup);
    render(<AttachmentUrlProvider resolve={urls.resolveIfAvailable} drafts={urls.drafts}>
      {authScenario?.downloads?<ResourceDownloadProvider download={download.download}>{screen}</ResourceDownloadProvider>:screen}
    </AttachmentUrlProvider>);
    // Wait for the actual router operation and the asserted committed UI, not a fixed delay.
    function committed<T>(assertion:()=>T){
      return waitFor(()=>{
        expect(router.state.initialized).toBe(true);
        expect(router.state.navigation.state).toBe("idle");
        expect(router.state.revalidation).toBe("idle");
        expect(router.state.errors).toBeNull();
        return assertion();
      },{timeout:10_000});
    }
    async function go(target:string){
      await act(async()=>{await router.navigate(target);});
      expect(router.state.errors).toBeNull();
    }
    async function switchTo(actor:"member"|"moderator"|"owner",destination:string,beforeSignIn?:()=>Promise<void>){
      const auth=(endpoint:string,body:object={})=>window.fetch("/api/auth/"+endpoint,{method:"POST",
        headers:{"Content-Type":"application/json"},body:JSON.stringify(body)});
      // Leave the protected screen before signing out, then commit the guest
      // identity on a public non-home route before installing the next actor.
      const publicPath="/en/sections/sample-section";
      await go(publicPath);
      await visible(".section-heading");
      await waitFor(()=>{
        expect(router.state.navigation.state).toBe("idle");
        expect(router.state.revalidation).toBe("idle");
      },{timeout:10_000});
      await act(async()=>{
        expect((await auth("sign-out")).status).toBe(200);
        expect((await flow.runtime.getSession(new Headers())).session).toBeNull();
        await router.revalidate();
      });
      await waitFor(()=>{
        expect(element('.auth-controls[data-state="guest"]')).toBeVisible();
        expect(router.state.loaderData["routes/locale-boundary"]).toMatchObject({authUser:null});
        expect(router.state.location.pathname).toBe(publicPath);
        expect(router.state.navigation.state).toBe("idle");
        expect(router.state.revalidation).toBe("idle");
      },{timeout:10_000});
      await beforeSignIn?.();
      expect((await flow.runtime.getSession(new Headers())).session).toBeNull();
      await act(async()=>{
        if(actor!=="owner"){
          const member=baseline.users.find(row=>row.identity.id===baseline.actorIds[actor])!;
          expect((await auth("sign-in/email",{email:member.identity.email,password:member.credentialPassword})).status).toBe(200);
        }else{
          const start=await auth("sign-in/social",{provider:"google",callbackURL:destination,errorCallbackURL:"/en/sign-in"});
          expect(start.status).toBe(200);
          const envelope=await start.json() as {url:string};
          const callback=new URL(envelope.url);
          expect(callback.origin).toBe(origin);
          expect(callback.pathname).toBe("/api/auth/callback/google");
          const result=await window.fetch(callback.href,{redirect:"manual"});
          expect(result.status).toBe(302);
          expect(result.headers.get("Location")).toBe(destination);
        }
        expect((await flow.runtime.getSession(new Headers())).session?.user.id).toBe(baseline.actorIds[actor]);
        // Direct local Auth does not mutate HeaderAuthProvider. Reload the
        // actual locale boundary while still on the public route.
        await router.revalidate();
      });
      const actorLink='.auth-controls[data-state="signed-in"] .auth-user[href="/en/users/'+baseline.actorIds[actor]+'"]';
      await waitFor(()=>{
        expect(element(actorLink)).toBeVisible();
        expect(router.state.loaderData["routes/locale-boundary"]).toMatchObject({authUser:{id:baseline.actorIds[actor]}});
        expect(router.state.location.pathname).toBe(publicPath);
        expect(router.state.navigation.state).toBe("idle");
        expect(router.state.revalidation).toBe("idle");
      },{timeout:10_000});
      await go(destination);
      await waitFor(()=>{
        expect(router.state.location.pathname+router.state.location.search+router.state.location.hash).toBe(destination);
        expect(router.state.navigation.state).toBe("idle");
        expect(router.state.revalidation).toBe("idle");
        expect(router.state.errors).toBeNull();
        expect(router.state.loaderData["routes/locale-boundary"]).toMatchObject({authUser:{id:baseline.actorIds[actor]}});
        expect(element(actorLink)).toBeVisible();
      },{timeout:10_000});
    }
    async function read<T>(work:(reader:ReturnType<typeof forumReaderForRequest>)=>Promise<T>){
      return flow.runRequest(new Request(origin+"/en"),async({context})=>work(forumReaderForRequest(context)));
    }
    function currentTopic(){return (router.state.loaderData["routes/topic"] as {topic:ForumTopicPage}).topic;}
    return {baseline,flow,router,go,switchTo,read,currentTopic,close,downloaded,save,revoked,committed};
  }catch(error){
    try{close();}catch(cleanupError){throw new AggregateError([error,cleanupError],"P3 mount and cleanup failed",{cause:cleanupError});}
    throw error;
  }
}

type HistoryData=Awaited<ReturnType<typeof import("../../routes/admin-history").loader>>["data"];
type AuthorizationData=Awaited<ReturnType<typeof import("../../routes/authorization-admin").loader>>;
type CategoryData=Awaited<ReturnType<typeof import("../../routes/admin-category").loader>>["data"];
type SectionData=Awaited<ReturnType<typeof import("../../routes/admin-section").loader>>["data"];

function intentForm(intent:string,parent:QueryRoot=document,fields:Record<string,string>={}){
  const forms=Array.from(parent.querySelectorAll<HTMLFormElement>("form"));
  const form=forms.find(form=>Array.from(form.querySelectorAll<HTMLInputElement>('input[name="intent"]')).some(input=>input.value===intent)
    &&Object.entries(fields).every(([name,value])=>Array.from(form.querySelectorAll<HTMLInputElement>("input"))
      .some(input=>input.name===name&&input.value===value)));
  if(!form)throw new Error("Missing actual form: "+intent+" "+JSON.stringify(fields));
  expect(form).toBeVisible();
  return form;
}
async function clickSubmit(form:HTMLFormElement,selector="button[type=submit]"){
  const button=await waitFor(()=>{const button=element<HTMLButtonElement>(selector,form);expect(button).toBeInTheDocument();expect(button).toBeVisible();expect(button).toBeEnabled();return button;},{timeout:10_000});
  fireEvent.click(button);
}
/** Await the actual router transition inside React act, then let React
 * commit its DOM. RouterProvider can render a later snapshot than the
 * external router state (including keyed form replacement).
 * Observe the navigation rather than replacing its implementation. */
async function clickAndCommitNavigation(router:ReturnType<typeof createMemoryRouter>,selector:string){
  expect(router.state.navigation.state).toBe("idle");
  expect(router.state.revalidation).toBe("idle");
  const previousKey=router.state.location.key;
  let started=false;
  const stop=router.subscribe(state=>{
    if(state.navigation.state!=="idle")started=true;
  });
  try{
    await act(async()=>{
      const target=element<HTMLElement>(selector);
      expect(target).toBeInTheDocument();
      expect(target).toBeVisible();
      expect(target).toBeEnabled();
      fireEvent.click(target);
      // Wait only for the observed router state, not for a DOM commit
      // inside act. The usual bounded assertion also fails if no click
      // reached the router, without leaving an unresolved act promise.
      await waitFor(()=>{
        expect(started).toBe(true);
        expect(router.state.navigation.state).toBe("idle");
        expect(router.state.location.key).not.toBe(previousKey);
      },{timeout:10_000});
    });
    expect(started).toBe(true);
    expect(router.state.location.key).not.toBe(previousKey);
    expect(router.state.navigation.state).toBe("idle");
    expect(router.state.revalidation).toBe("idle");
    expect(router.state.errors).toBeNull();
  }finally{stop();}
}
async function openTools(selector:string){
  const details=await waitFor(()=>{
    const node=element<HTMLDetailsElement>(selector);
    expect(element("summary",node)).toBeVisible();
    return node;
  },{timeout:10_000});
  if(!details.open)fireEvent.click(element("summary",details));
  await waitFor(()=>{expect(details.open).toBe(true);expect(details).toBeVisible();});
  return details;
}

type AttentionData=Awaited<ReturnType<typeof import("../../routes/attention").loader>>;
type ComplaintReviewData=Awaited<ReturnType<typeof import("../../routes/complaint-review").loader>>["data"];
type ComplaintTriageData=Awaited<ReturnType<typeof import("../../routes/complaint-triage").loader>>;
type ComplaintResultData=Awaited<ReturnType<typeof import("../../routes/complaint-result").loader>>;
type AppealReviewData=Awaited<ReturnType<typeof import("../../routes/complaint-appeal-review").loader>>["data"];
type ComplaintHistoryData=Awaited<ReturnType<typeof import("../../routes/complaint-history").loader>>;
type PrioritySettingsData=Awaited<ReturnType<typeof import("../../routes/complaint-priority-settings").loader>>["data"];
type NotificationsData=Awaited<ReturnType<typeof import("../../routes/notifications").loader>>;

const complaintQueue=(group:"group1"|"group2"|"group3"="group1")=>"/en/attention?mode=complaints&group="+group;

describe("P3 real Complaint and Attention interactions",()=>{
  it("reports a title, follows the reviewer queue, triages, records a note and decision, and opens the reporter appeal result",async()=>{
    // Activity is exercised explicitly below. A hidden jsdom document keeps
    // mount/interval pings from starting a competing background revalidation
    // that can finish with a pre-mutation Case snapshot after a fetcher action.
    // Real visible-document behavior remains covered by Chromium acceptance.
    const visibility=vi.spyOn(document,"visibilityState","get").mockReturnValue("hidden");
    const f=await mount(topicPath(P0_TOPIC_ID)).catch(error=>{visibility.mockRestore();throw error;});
    const attention=()=>f.router.state.loaderData["routes/attention"] as AttentionData;
    const review=()=> (f.router.state.loaderData["routes/complaint-review"] as ComplaintReviewData).item;
    const triage=()=> (f.router.state.loaderData["routes/complaint-triage"] as ComplaintTriageData).item;
    const participant=()=> (f.router.state.loaderData["routes/complaint-result"] as ComplaintResultData).result;
    const appealReview=()=> (f.router.state.loaderData["routes/complaint-appeal-review"] as AppealReviewData).result;
    const switchTo=f.switchTo;
    async function openNotice(caseId:string,kind:"complaint-decision"|"complaint-appeal-result",appealId?:string){
      await f.go("/en/notifications");
      const data=f.router.state.loaderData["routes/notifications"] as NotificationsData;
      const item=data.notifications.find(row=>row.caseId===caseId&&row.kind===kind);
      expect(item).toBeDefined();
      const form=await waitFor(()=>intentForm("open",document,{notificationId:item!.id}),{timeout:10_000});
      expect(element(".notification-card",form)).toHaveClass("is-unread");
      await clickSubmit(form);
      await waitFor(()=>{
        expect(f.router.state.location.pathname).toBe("/en/complaints/"+caseId+"/result");
        expect(f.router.state.location.hash).toBe(appealId?"#appeal-"+appealId:"");
      });
    }
    try{
      const opener=await visible<HTMLButtonElement>("button.complaint-open");
      fireEvent.click(opener);
      const report=await visible<HTMLFormElement>("form.complaint-form");
      expect(element<HTMLInputElement>('input[name="kind"]',report).value).toBe("topic-title");
      expect(element<HTMLInputElement>('input[name="revisionId"]',report).value).toBe(f.currentTopic().title.id);
      fireEvent.change(element('select[name="reason"]',report),{target:{value:"other"}});
      const explanation=element<HTMLTextAreaElement>('textarea[name="explanation"]',report);
      expect(explanation).toBeRequired();
      fireEvent.change(explanation,{target:{value:"P3 title report"}});
      await clickSubmit(report);
      await visible(".complaint-confirmation");
      expect(f.router.state.location.pathname).toBe(topicPath(P0_TOPIC_ID));
      await switchTo("moderator",complaintQueue());
      await visible(".complaint-queue");
      const item=attention().complaintQueue!.cases.find(row=>row.topicId===P0_TOPIC_ID&&row.kind==="topic-title")!;
      expect(item).toMatchObject({reportCount:1,priority:1,version:1});
      const caseId=item.id,casePath="/en/attention/complaints/"+caseId;
      fireEvent.click(await visible('.complaint-case[data-case-id='+JSON.stringify(caseId)+'] .complaint-open-case'));
      await visible(".complaint-review");
      expect(review().reports.items[0]).toMatchObject({explanation:"P3 title report"});
      expect(review().reports.items[0]).not.toHaveProperty("reporter");
      const contextPost=await visible(".complaint-context-post");
      fireEvent.click(element("button",contextPost));
      await waitFor(()=>expect(element(".complaint-review-source pre",contextPost).textContent).toBe(f.baseline.posts[0]!.body));
      fireEvent.click(await visible('a[href='+JSON.stringify(casePath)+']'));
      await visible(".complaint-triage");
      async function priority(value:string,version:number){
        const form=await waitFor(()=>{
          const current=element<HTMLFormElement>(".complaint-priority-form");
          expect(current).toBeVisible();
          expect(element('input[name="expectedVersion"]',current)).toHaveValue(String(version-1));
          expect(element("button[type=submit]",current)).toBeEnabled();
          return current;
        },{timeout:10_000});
        fireEvent.change(element('select[name="priority"]',form),{target:{value}});
        await clickSubmit(form);
        await waitFor(()=>{
          expect(triage()).toMatchObject({version,priorityOverride:value==="auto"?null:Number(value)});
          expect(form).not.toBeInTheDocument();
          const current=element(".complaint-priority-form");
          expect(current).toBeVisible();
          expect(element('input[name="expectedVersion"]',current)).toHaveValue(String(version));
          expect(selectElement('select[name="priority"]',current).value).toBe(value);
          expect(element("button[type=submit]",current)).toBeEnabled();
        },{timeout:10_000});
      }
      await priority("3",2);
      await priority("auto",3);
      expect(triage().priority).toBe(1);
      // Exercise the actual activity resource independent of document visibility in jsdom.
      const activity=()=>window.fetch(casePath+"/activity",{method:"POST",body:new URLSearchParams({active:"true"})});
      expect((await activity()).status).toBe(204);
      expect((await activity()).status).toBe(204);
      fireEvent.click(await visible('a[href='+JSON.stringify(casePath+"/review")+']'));
      const {decision,note}=await waitFor(()=>{
        expect(f.router.state.location.pathname).toBe(casePath+"/review");
        expect(review()).toMatchObject({id:caseId,state:"open",version:3,notes:{total:0}});
        const current=element(".complaint-review");
        const decision=intentForm("decision",current,{expectedVersion:"3"});
        const note=intentForm("note",current);
        expect(element("button[type=submit]",decision)).toBeEnabled();
        expect(element("button[type=submit]",note)).toBeEnabled();
        return {decision,note};
      },{timeout:10_000});
      fireEvent.change(element('select[name="outcome"]',decision),{target:{value:"not-confirmed"}});
      fireEvent.change(element('textarea[name="reasoning"]',decision),{target:{value:"P3 public reasoning"}});
      fireEvent.change(element('textarea[name="body"]',note),{target:{value:"P3 confidential note"}});
      await clickSubmit(note);
      const stale=await waitFor(()=>{
        expect(review()).toMatchObject({id:caseId,state:"open",version:4,
          notes:{total:1,items:[{body:"P3 confidential note"}]}});
        expect(f.router.state.errors).toBeNull();
        const current=element(".complaint-review");
        expect(within(current).getByText("P3 confidential note",{exact:true})).toBeVisible();
        const currentNote=intentForm("note",current);
        expect(element('textarea[name="body"]',currentNote)).toHaveValue("");
        expect(element("button[type=submit]",currentNote)).toBeEnabled();
        const form=intentForm("decision",current,{expectedVersion:"3"});
        expect(element("button[type=submit]",form)).toBeDisabled();
        expect(selectElement('select[name="outcome"]',form).value).toBe("not-confirmed");
        expect(element('textarea[name="reasoning"]',form)).toHaveValue("P3 public reasoning");
        expect(element('[role="alert"] button',form)).toBeVisible();
        return form;
      },{timeout:10_000});
      fireEvent.click(element('[role="alert"] button',stale));
      const recovered=await waitFor(()=>{
        const form=intentForm("decision",element(".complaint-review"),{expectedVersion:"4"});
        expect(element('input[name="expectedVersion"]',form)).toHaveValue("4");
        expect(selectElement('select[name="outcome"]',form).value).toBe("not-confirmed");
        expect(element('textarea[name="reasoning"]',form)).toHaveValue("P3 public reasoning");
        expect(element("button[type=submit]",form)).toBeEnabled();
        expect(form.querySelector('[role="alert"] button')).toBeNull();
        return form;
      });
      await clickSubmit(recovered);
      await waitFor(()=>{
        expect(review()).toMatchObject({id:caseId,state:"resolved",version:5,
          decision:{outcome:"not-confirmed",reasoning:"P3 public reasoning"}});
        expect(f.router.state.errors).toBeNull();
        expect(recovered).not.toBeInTheDocument();
        const current=element(".complaint-review");
        expect(current.querySelector('input[name="intent"][value="decision"]')).toBeNull();
        expect(within(current).getByText("P3 public reasoning",{exact:true})).toBeVisible();
      },{timeout:10_000});
      await f.go(complaintQueue());
      expect(attention().complaintQueue!.cases.some(row=>row.id===caseId)).toBe(false);
      await f.go(complaintQueue("group3"));
      fireEvent.click(await visible('a[href='+JSON.stringify(casePath+"/history")+']'));
      await visible(".complaint-review");
      const timeline=()=> (f.router.state.loaderData["routes/complaint-history"] as ComplaintHistoryData).timeline;
      expect(timeline().events.map(row=>row.kind)).toEqual(expect.arrayContaining(["submitted","priority-changed","review-started","noted","decided"]));
      expect(timeline().events.filter(row=>row.kind==="priority-changed").map(row=>row.priorityOverride)).toEqual([3,null]);
      expect(timeline().events.filter(row=>row.kind==="noted")).toHaveLength(1);
      expect(timeline().events.filter(row=>row.kind==="decided")).toHaveLength(1);
      expect(timeline().events.find(row=>row.kind==="submitted")?.reporterId).toBeNull();
      await switchTo("member","/en/notifications");
      await openNotice(caseId,"complaint-decision");
      await visible(".complaint-review");
      expect(participant()).toMatchObject({initialOutcome:"not-confirmed",effectiveOutcome:"not-confirmed",reporter:true,canAppeal:true});
      expect(element(".complaint-review")).not.toHaveTextContent("P3 confidential note");
      const appeal=intentForm("appeal");
      fireEvent.change(element('textarea[name="argument"]',appeal),{target:{value:"P3 participant appeal"}});
      await clickSubmit(appeal);
      const appealId=await waitFor(()=>{
        const result=participant();
        expect(result).toMatchObject({pending:true,canAppeal:false,appeals:[{ownArgument:"P3 participant appeal"}]});
        const id=result.appeals[0]!.id;
        expect(element("[id="+JSON.stringify("appeal-"+id)+"]")).toHaveTextContent("P3 participant appeal");
        expect(appeal).not.toBeInTheDocument();
        return id;
      },{timeout:10_000});
      await switchTo("moderator",complaintQueue("group2"));
      fireEvent.click(await visible('a[href='+JSON.stringify(casePath+"/appeals/"+appealId)+']'));
      const resolution=await waitFor(()=>{
        expect(f.router.state.location.pathname).toBe(casePath+"/appeals/"+appealId);
        expect(appealReview().appeal).toMatchObject({id:appealId,caseId,status:"pending",argument:"P3 participant appeal"});
        const form=intentForm("resolve",element(".complaint-review"));
        expect(element("button[type=submit]",form)).toBeEnabled();
        return form;
      },{timeout:10_000});
      expect(appealReview().appeal).not.toHaveProperty("appellant");
      const expand=within(await visible(".complaint-review")).getByRole("button",{name:"Show full message"});
      const appealContext=expand.closest("li")!;
      expect(appealContext.querySelector(".complaint-review-source")).toBeNull();
      fireEvent.click(expand);
      await waitFor(()=>expect(element(".complaint-review-source pre",appealContext).textContent).toBe(f.baseline.posts[0]!.body));
      fireEvent.change(element('select[name="outcome"]',resolution),{target:{value:"overturned"}});
      fireEvent.change(element('textarea[name="reasoning"]',resolution),{target:{value:"P3 appeal result"}});
      await clickSubmit(resolution);
      await waitFor(()=>{
        expect(appealReview().appeal).toMatchObject({id:appealId,caseId,status:"resolved",
          outcome:"overturned",reasoning:"P3 appeal result",effectiveOutcome:"confirmed"});
        expect(f.router.state.errors).toBeNull();
        expect(resolution).not.toBeInTheDocument();
        const current=element(".complaint-review");
        expect(current.querySelector('input[name="intent"][value="resolve"]')).toBeNull();
        expect(within(current).getByText("P3 appeal result",{exact:true})).toBeVisible();
      },{timeout:10_000});
      await f.go(complaintQueue("group2"));
      expect(attention().complaintAppeals!.appeals.some(row=>row.id===appealId)).toBe(false);
      await f.go(casePath+"/history");
      expect(timeline().events.map(row=>row.kind)).toEqual(expect.arrayContaining(["appealed","appeal-resolved"]));
      expect(timeline().events.filter(row=>row.kind==="appeal-resolved")).toHaveLength(1);
      await switchTo("member","/en/notifications");
      await openNotice(caseId,"complaint-appeal-result",appealId);
      await visible("[id="+JSON.stringify("appeal-"+appealId)+"]");
      expect(participant()).toMatchObject({initialOutcome:"not-confirmed",effectiveOutcome:"confirmed",canAppeal:false});
      expect(document.querySelector('input[name="intent"][value="appeal"]')).toBeNull();
      await act(async()=>{await f.router.navigate(casePath+"/review");});
      await visible('.system-state[data-status="403"]');
    }finally{try{f.close();}finally{visibility.mockRestore();}}
  },150_000); // Includes the bounded current-form and terminal mutation waits.

  it("updates all-reason priority settings through the real Owner form and re-reads automatic queue priority",async()=>{
    const f=await mount(complaintQueue(),"owner");
    try{
      fireEvent.click(await visible('a[href="/en/attention/complaints/settings"]'));
      const form=await visible<HTMLFormElement>(".complaint-priority-form");
      const settings=()=> (f.router.state.loaderData["routes/complaint-priority-settings"] as PrioritySettingsData).settings;
      const original=settings();
      expect(form.querySelectorAll("select")).toHaveLength(8);
      fireEvent.change(element('select[name="other"]',form),{target:{value:"3"}});
      await clickSubmit(form);
      await f.committed(()=>{
        expect(settings()).toEqual({version:original.version+1,weights:{...original.weights,other:3}});
        expect(selectElement('select[name="other"]',element(".complaint-priority-form")).value).toBe("3");
      });
      fireEvent.click(await visible('a[href='+JSON.stringify(complaintQueue())+']'));
      await visible(".complaint-queue");
      const queue=(f.router.state.loaderData["routes/attention"] as AttentionData).complaintQueue!;
      expect(queue.cases.find(row=>row.id==="preview-case-open")).toMatchObject({automaticPriority:3,priority:3,version:1});
    }finally{f.close();}
  },45_000);

  it.each(["conflict","unavailable"] as const)("retains the actual report form on %s",async outcome=>{
    const f=await mount(topicPath(P0_TOPIC_ID),"member",false,{}, {operation:"submit",outcome});
    try{
      fireEvent.click(await visible("button.complaint-open"));
      const form=await visible<HTMLFormElement>("form.complaint-form");
      const nonce=element<HTMLInputElement>('input[name="operationId"]',form).value;
      fireEvent.change(element('textarea[name="explanation"]',form),{target:{value:"P3 retained report input"}});
      await clickSubmit(form);
      await visible(".complaint-form [role=alert]");
      expect(element('input[name="operationId"]',form)).toHaveValue(nonce);
      expect(element('textarea[name="explanation"]',form)).toHaveValue("P3 retained report input");
      expect(document.querySelector(".complaint-confirmation")).toBeNull();
      expect(f.router.state.location.pathname).toBe(topicPath(P0_TOPIC_ID));
      fireEvent.click(element('.complaint-form-actions button[type="button"]',form));
      await visible("button.complaint-open");
      expect(document.querySelector(".complaint-form")).toBeNull();
    }finally{f.close();}
  },30_000);
});

type OwnMeasureData=Awaited<ReturnType<typeof import("../../routes/account-measure").loader>>["data"];
type AdminMeasureData=Awaited<ReturnType<typeof import("../../routes/admin-measure").loader>>["data"];
type OwnMeasuresData=Awaited<ReturnType<typeof import("../../routes/account-measures").loader>>["data"];

describe("P3 actual measure and appeal controls",()=>{
  it("moves between exact target, own list, pending queue, review and History with independent restrictions",async()=>{
    const f=await mount("/en/admin/measures","owner",false,{measures:"active-and-expired"});
    const member=f.baseline.users.find(row=>row.identity.id===f.baseline.actorIds.member)!;
    const expiredId="ba0869ee-a2a4-4f6a-b133-197e5ae62f3c";
    const activeId="ba0869ee-a2a4-4f6a-b133-197e5ae62f3d";
    const target="/en/admin/measures?target="+encodeURIComponent(member.identity.id);
    const own=(id:string)=>"/en/account/measures/"+id;
    const admin=(id:string)=>"/en/admin/measures/"+id;
    const ownData=()=> (f.router.state.loaderData["routes/account-measure"] as OwnMeasureData).measure;
    const adminData=()=> (f.router.state.loaderData["routes/admin-measure"] as AdminMeasureData).measure;
    const list=()=> (f.router.state.loaderData["routes/account-measures"] as OwnMeasuresData).measures;
    function toggle(form:HTMLFormElement,key:string,checked:boolean){
      const box=element<HTMLInputElement>('input[name="restriction"][value='+JSON.stringify(key)+']',form);
      if(box.checked!==checked)fireEvent.click(box);
      expect(box.checked).toBe(checked);
    }
    const switchTo=f.switchTo;
    try{
      const find=await visible<HTMLFormElement>("form.admin-forum-search");
      fireEvent.change(element("#measure-target",find),{target:{value:member.identity.id}});
      await clickSubmit(find);
      await f.committed(()=>expect(f.router.state.location.search).toBe(new URL(target,origin).search));
      let create=await f.committed(()=>{
        const form=intentForm("create",document,{targetId:member.identity.id});
        expect(element('a[href='+JSON.stringify(admin(expiredId))+']')).toBeVisible();
        expect(element('a[href='+JSON.stringify(admin(activeId))+']')).toBeVisible();
        return form;
      });
      fireEvent.change(element("#measure-create-reason",create),{target:{value:"Missing restriction"}});
      await clickSubmit(create);
      await f.committed(()=>expect(f.router.state.actionData?.["routes/admin-measures"]).toMatchObject({error:"invalid"}));
      create=await f.committed(()=>{
        const form=intentForm("create",document,{targetId:member.identity.id});
        expect(element("button[type=submit]",form)).toBeEnabled();
        return form;
      });
      fireEvent.change(element("#measure-create-reason",create),{target:{value:"P3 publication restriction"}});
      const publication=element<HTMLInputElement>('input[name="restriction"][value="topics.create"]',create).closest("fieldset")!;
      const group=element<HTMLInputElement>('input[type="checkbox"]:not([name])',publication);
      fireEvent.click(group);
      expect(Array.from(publication.querySelectorAll<HTMLInputElement>('input[name="restriction"]')).every(box=>box.checked)).toBe(true);
      toggle(create,"replies.create",false);
      toggle(create,"attachments.upload",false);
      expect(group.indeterminate).toBe(true);
      fireEvent.change(element("[data-measure-expiry-mode]",create),{target:{value:"duration"}});
      fireEvent.change(element("[data-measure-expiry-amount]",create),{target:{value:"2"}});
      fireEvent.change(element("[data-measure-expiry-unit]",create),{target:{value:"hours"}});
      const id=element<HTMLInputElement>('input[name="measureId"]',create).value;
      const before=Date.now();
      await clickSubmit(create);
      await f.committed(()=>expect(f.router.state.location.pathname).toBe(admin(id)));
      expect(adminData()).toMatchObject({id,status:"active",version:1,restrictions:["topics.create"]});
      expect(Date.parse(adminData().expiresAt!)).toBeGreaterThanOrEqual(before+2*60*60*1000-1000);
      await switchTo("member","/en/account/measures");
      expect(list()).toEqual(expect.arrayContaining([
        expect.objectContaining({id,status:"active"}),expect.objectContaining({id:activeId,status:"active"}),
        expect.objectContaining({id:expiredId,status:"expired",pendingAppeal:false})]));
      fireEvent.click(await visible('a[href='+JSON.stringify(own(expiredId))+']'));
      await f.committed(()=>{
        expect(f.router.state.location.pathname).toBe(own(expiredId));
        expect(element("#measure-info-title")).toBeVisible();
        expect(ownData()).toMatchObject({id:expiredId,status:"expired",appeals:[{status:"moot"}]});
      });
      expect(document.querySelector('input[name="intent"][value="appeal"]')).toBeNull();
      expect(ownData()).not.toHaveProperty("issuerId");
      await f.go("/en/sections/sample-section");
      await visible(".section-heading");
      expect(document.querySelector(".section-create-form")).toBeNull();
      await f.go("/en/account/measures");
      fireEvent.click(await visible('a[href='+JSON.stringify(own(id))+']'));
      await visible("#measure-appeal-body");

      async function appeal(ordinal:number){
        const form=await f.committed(()=>{expect(f.router.state.location.pathname).toBe(own(id));return intentForm("appeal");});
        const appealId=element<HTMLInputElement>('input[name="appealId"]',form).value;
        fireEvent.change(element("#measure-appeal-body",form),{target:{value:"P3 appeal "+ordinal}});
        await clickSubmit(form);
        await f.committed(()=>{
          expect(ownData()).toMatchObject({usedAppeals:ordinal,pendingAppeal:true});
          expect(document.querySelector("#measure-appeal-body")).toBeNull();
        });
        return appealId;
      }
      async function review(appealId:string,outcome:"rejected"|"accepted",remedy?:"change"|"lift"){
        await switchTo("owner","/en/admin/measures");
        const link=await visible('a[href='+JSON.stringify(admin(id)+"#measure-review-"+appealId)+']');
        fireEvent.click(link);
        const form=await f.committed(()=>{expect(f.router.state.location.pathname).toBe(admin(id));return intentForm("review",document,{appealId});});
        fireEvent.change(element('select[name="outcome"]',form),{target:{value:outcome}});
        if(remedy){
          fireEvent.change(element('select[name="remedy"]',form),{target:{value:remedy}});
          if(remedy==="change"){
            toggle(form,"topics.create",false);
            toggle(form,"replies.create",true);
            fireEvent.change(element("[data-measure-expiry-mode]",form),{target:{value:"permanent"}});
          }
        }
        fireEvent.change(element('textarea[name="explanation"]',form),{target:{value:"P3 "+outcome+" "+(remedy??"review")}});
        await clickSubmit(form);
        await f.committed(()=>{
          expect(adminData().appeals.find(row=>row.id===appealId)).toMatchObject({status:outcome,remedy:remedy??null});
          expect(document.querySelector("#measure-review-"+appealId)).toBeNull();
        });
      }
      const first=await appeal(1);
      await review(first,"rejected");
      expect(adminData()).toMatchObject({version:1,status:"active",restrictions:["topics.create"]});
      await switchTo("member",own(id));
      const second=await appeal(2);
      await review(second,"accepted","change");
      expect(adminData()).toMatchObject({version:2,status:"active",restrictions:["replies.create"],expiresAt:null});
      const change=await f.committed(()=>intentForm("change",document,{expectedVersion:"2"}));
      toggle(change,"replies.create",false);
      toggle(change,"attachments.upload",true);
      fireEvent.change(element("#measure-change-reason",change),{target:{value:"P3 explicit change"}});
      await clickSubmit(change);
      await f.committed(()=>expect(adminData()).toMatchObject({version:3,restrictions:["attachments.upload"]}));
      await switchTo("member","/en/sections/sample-section");
      await visible(".section-create-form");
      await f.go(own(id));
      const third=await appeal(3);
      await review(third,"accepted","lift");
      expect(adminData()).toMatchObject({version:4,status:"lifted",usedAppeals:3});
      await f.committed(()=>expect(document.querySelector('input[name="intent"][value="change"],input[name="intent"][value="lift"]')).toBeNull());
      await f.go(target);
      fireEvent.click(await visible('a[href='+JSON.stringify(admin(activeId))+']'));
      const lift=await f.committed(()=>{expect(f.router.state.location.pathname).toBe(admin(activeId));expect(adminData().id).toBe(activeId);return intentForm("lift");});
      fireEvent.change(element("#measure-lift-reason",lift),{target:{value:"P3 independent measure lift"}});
      await clickSubmit(lift);
      await f.committed(()=>expect(adminData()).toMatchObject({id:activeId,status:"lifted",version:2}));
      await f.go("/en/admin/history");
      await visible(".admin-history-events");
      const events=(f.router.state.loaderData["routes/admin-history"] as HistoryData).page.events.filter(row=>row.change.targetId===id);
      expect(events.map(row=>row.change.action)).toEqual(["measure.appealResolved","measure.changed","measure.appealResolved","measure.appealResolved","measure.created"]);
      await switchTo("member","/en/account/measures");
      expect(list()).toEqual(expect.arrayContaining([expect.objectContaining({id,status:"lifted"}),
        expect.objectContaining({id:activeId,status:"lifted"}),expect.objectContaining({id:expiredId,status:"expired"})]));
      await f.go(own(id));
      expect(ownData()).toMatchObject({usedAppeals:3,status:"lifted",pendingAppeal:false});
      expect(document.querySelector("#measure-appeal-body")).toBeNull();
      await act(async()=>{await f.router.navigate("/en/admin/measures");});
      await visible('.system-state[data-status="403"]');
    }finally{f.close();}
  },180_000);
});

describe("P3 administrative interactions through original product forms",()=>{
  it("creates, renames, reorders and reparents real containers, moves a topic via its private picker and reads History",async()=>{
    const f=await mount("/en/admin/forum","owner");
    try{
      await visible("#admin-forum-heading");
      const create=intentForm("createCategory");
      const input=element<HTMLInputElement>('input[name="name"]',create);
      expect(element("button[type=submit]",create)).toBeDisabled();
      fireEvent.change(input,{target:{value:"P3 new category"}});
      await clickSubmit(create);
      const categoryLink=await f.committed(()=>within(element(".admin-forum-objects")).getByRole("link",{name:"P3 new category"}));
      const categoryPath=categoryLink.getAttribute("href")!;
      fireEvent.click(categoryLink);
      await f.committed(()=>{expect(f.router.state.location.pathname).toBe(categoryPath);expect(element("#admin-category-heading")).toBeVisible();});
      const category=()=>f.router.state.loaderData["routes/admin-category"] as CategoryData;
      expect(category().structureVersion).toBe("1");
      const structureForm=(intent:string,version:string)=>f.committed(()=>intentForm(intent,document,{expectedStructureVersion:version}));
      async function named(intent:string,name:string,version:string){
        const form=await structureForm(intent,version);
        fireEvent.change(element('input[name="name"]',form),{target:{value:name}});
        await clickSubmit(form);
      }
      await named("renameCategory","P3 renamed category","1");
      await f.committed(()=>{expect(category().category.name).toBe("P3 renamed category");expect(element("#admin-category-heading")).toHaveTextContent("P3 renamed category");});
      await clickSubmit(await structureForm("reorderCategory","2"),'button[value="up"]');
      await f.committed(()=>expect(category().structureVersion).toBe("3"));
      await named("createSection","P3 first section","3");
      await f.committed(()=>expect(category().sections.items).toHaveLength(1));
      const firstId=category().sections.items[0]!.id;
      await f.committed(()=>expect(element('input[name="name"]',intentForm("createSection",document,{expectedStructureVersion:"4"}))).toHaveValue(""));
      await named("createSection","P3 second section","4");
      await f.committed(()=>expect(category().sections.items).toHaveLength(2));
      const firstPath="/en/admin/forum/sections/"+encodeURIComponent(firstId);
      fireEvent.click(await visible('.admin-forum-objects a[href='+JSON.stringify(firstPath)+']'));
      await f.committed(()=>{expect(f.router.state.location.pathname).toBe(firstPath);expect(element("#admin-section-heading")).toBeVisible();});
      const section=()=>f.router.state.loaderData["routes/admin-section"] as SectionData;
      await named("renameSection","P3 renamed section","5");
      await f.committed(()=>{expect(section().section.name).toBe("P3 renamed section");expect(element("#admin-section-heading")).toHaveTextContent("P3 renamed section");});
      await clickSubmit(await structureForm("reorderSection","6"),'button[value="down"]');
      await f.committed(()=>expect(section().structureVersion).toBe("7"));
      const reparent=await structureForm("moveSection","7");
      const select=selectElement('select[name="targetCategoryId"]',reparent);
      await f.committed(()=>expect(Array.from(select.options).map(option=>option.value)).toContain("projects-category"));
      fireEvent.change(select,{target:{value:"projects-category"}});
      await clickSubmit(reparent);
      await f.committed(()=>expect(section().section.category.id).toBe("projects-category"));
      expect(section().structureVersion).toBe("8");
      expect((await f.read(reader=>reader.readCategory("projects-category")))?.sections.map(row=>row.id)).toContain(firstId);
      await f.go("/en/admin/forum/topics/"+P0_TOPIC_ID);
      const tools=await openTools(".topic-admin-tools");
      fireEvent.click(element(".topic-move-control > button",tools));
      const picker=await visibleSelect('.topic-move-form select[name="targetSectionId"]');
      await f.committed(()=>{expect(picker).toBeEnabled();expect(Array.from(picker.options).map(option=>option.value)).toContain(firstId);});
      fireEvent.change(picker,{target:{value:firstId}});
      await clickSubmit(intentForm("moveTopic"));
      await waitFor(async()=>expect((await f.read(reader=>reader.readTopicPage(P0_TOPIC_ID)))?.sectionId).toBe(firstId),{timeout:10_000});
      await f.committed(()=>expect(element(".admin-forum-trail")).toHaveTextContent("P3 renamed section"));
      await f.go(firstPath);
      expect(section().topics.items.map(row=>row.id)).toContain(P0_TOPIC_ID);
      await f.go("/en/admin/history");
      await visible(".admin-history-events");
      const history=()=> (f.router.state.loaderData["routes/admin-history"] as HistoryData).page.events;
      expect(history().map(row=>row.change.action)).toEqual(expect.arrayContaining([
        "category.created","category.renamed","category.reordered","section.created","section.renamed",
        "section.reordered","section.moved","topic.moved"]));
      expect(history().filter(row=>row.change.action==="topic.moved")).toHaveLength(1);
      await f.go("/en/admin/forum");
      const search=await visible<HTMLFormElement>('form.admin-forum-search[method="get"]');
      fireEvent.change(element('input[name="q"]',search),{target:{value:"P3 renamed category"}});
      await clickSubmit(search);
      await f.committed(()=>{
        expect(new URLSearchParams(f.router.state.location.search).get("q")).toBe("P3 renamed category");
        expect(element(".admin-forum-objects")).toHaveTextContent("P3 renamed category");
        expect(element(".admin-forum-objects")).not.toHaveTextContent("Projects");
      });
      await f.go(categoryPath);
      expect(category().sections.items.map(row=>row.id)).not.toContain(firstId);
      expect(f.router.state.errors).toBeNull();
    }finally{f.close();}
  },120_000);

  it("uses shared administrative topic actions and guarded visibility inspection, retaining original post identity",async()=>{
    const f=await mount("/en/admin/forum/topics/"+P0_TOPIC_ID,"owner");
    const adminPath="/en/admin/forum/topics/"+P0_TOPIC_ID;
    const readTopic=()=>f.read(reader=>reader.readTopicPage(P0_TOPIC_ID));
    try{
      await visible(".admin-topic");
      await openTools(".topic-admin-tools");
      await clickSubmit(intentForm("pinTopic"));
      await f.committed(async()=>expect((await readTopic())?.isPinned).toBe(true));
      await f.committed(()=>intentForm("unpinTopic"));
      await clickSubmit(intentForm("unpinTopic"));
      await f.committed(async()=>expect((await readTopic())?.isPinned).toBe(false));
      await clickSubmit(await f.committed(()=>intentForm("closeTopic")));
      await f.committed(async()=>expect(await readTopic()).toMatchObject({isClosed:true,closureVersion:1}));
      await f.go(topicPath(P0_TOPIC_ID));
      await visible("main.topic-shell");
      expect(document.querySelector("form.topic-reply-form")).toBeNull();
      await openTools(".topic-admin-tools");
      await clickSubmit(intentForm("reopenTopic"));
      await f.committed(async()=>expect(await readTopic()).toMatchObject({isClosed:false,closureVersion:2}));
      await visible("form.topic-reply-form");
      await f.go(adminPath);
      await openTools(".topic-admin-tools");
      const titleCorrection=intentForm("correctTitleSourceLocale");
      fireEvent.change(element('input[name="sourceLocale"]',titleCorrection),{target:{value:"ru"}});
      await clickSubmit(titleCorrection);
      await f.committed(async()=>expect((await readTopic())?.title.sourceLocale).toBe("ru"));
      await openTools("#post-p0-first-post .message-admin-tools");
      const correction=intentForm("correctPostSourceLocale");
      fireEvent.change(element('input[name="sourceLocale"]',correction),{target:{value:"ru"}});
      await clickSubmit(correction);
      await f.committed(async()=>expect((await readTopic())?.posts[0]).toMatchObject({body:{sourceLocale:"ru"}}));
      await f.committed(()=>{
        const topic=(f.router.state.loaderData["routes/admin-topic"] as Awaited<ReturnType<typeof import("../../routes/admin-topic").loader>>["data"]).topic;
        expect(topic.posts[0]).toMatchObject({body:{sourceLocale:"ru"}});
      });
      const messages=await openTools("#post-p0-first-post .message-admin-tools");
      fireEvent.click(element(".message-history-action > button",messages));
      const revision=await visible(".message-history-source");
      expect(revision).toHaveTextContent("P0 message rendered by the real forum TopicView");
      await f.go(topicPath(P0_TOPIC_ID));
      await openTools("#post-p0-first-post .message-admin-tools");
      const hide=intentForm("setPostVisibility");
      fireEvent.change(element('textarea[name="reason"]',hide),{target:{value:"P3 visibility verification"}});
      await clickSubmit(hide);
      await f.committed(async()=>expect((await readTopic())?.posts[0]).toMatchObject({id:"p0-first-post",kind:"hidden"}));
      await f.go(adminPath);
      expect(await visible("#post-p0-first-post.moderation-hidden-post")).not.toHaveTextContent("P0 message rendered by the real forum TopicView");
      await f.go("/en/admin/forum/content?kind=post");
      const inspectorPath=adminPath+"/inspect?postId=p0-first-post";
      fireEvent.click(await visible('.admin-forum-objects a[href='+JSON.stringify(inspectorPath)+']'));
      await visible("#admin-hidden-inspector-heading");
      expect(element('[aria-labelledby="admin-hidden-inspector-heading"]')).toHaveTextContent("P3 visibility verification");
      fireEvent.click(await visible('a[href='+JSON.stringify(inspectorPath+"&revisions=1")+']'));
      await visible('[aria-labelledby="admin-hidden-revisions-heading"] pre code');
      const restore=await f.committed(()=>intentForm("setPostVisibility"));
      expect(element<HTMLInputElement>('input[name="hidden"]',restore).value).toBe("false");
      fireEvent.change(element('textarea[name="reason"]',restore),{target:{value:"P3 restored original"}});
      await clickSubmit(restore);
      await f.committed(async()=>expect((await readTopic())?.posts[0]).toMatchObject({id:"p0-first-post",body:{sourceLocale:"ru"}}));
      await f.go("/en/admin/forum/content?kind=post");
      expect(document.querySelector('.admin-forum-objects a[href='+JSON.stringify(inspectorPath)+']')).toBeNull();
      await f.go(topicPath(P0_TOPIC_ID));
      await openTools(".topic-admin-tools");
      const hideTopic=intentForm("setTopicVisibility");
      fireEvent.change(element('textarea[name="reason"]',hideTopic),{target:{value:"P3 hide whole topic"}});
      await clickSubmit(hideTopic);
      await visible("#admin-hidden-inspector-heading");
      expect(f.router.state.location.pathname).toBe(adminPath+"/inspect");
      expect(await readTopic()).toBeUndefined();
      const restoreTopic=intentForm("setTopicVisibility");
      fireEvent.change(element('textarea[name="reason"]',restoreTopic),{target:{value:"P3 restore whole topic"}});
      await clickSubmit(restoreTopic);
      await f.committed(async()=>expect((await readTopic())?.id).toBe(P0_TOPIC_ID));
      await f.go(adminPath);
      await visible("#post-p0-first-post:not(.moderation-hidden-post)");
      await f.go("/en/admin/history");
      await visible(".admin-history-events");
      const events=(f.router.state.loaderData["routes/admin-history"] as HistoryData).page.events;
      expect(events.map(row=>row.change.action)).toEqual(expect.arrayContaining(["topic.pinned","topic.unpinned","topic.closed","topic.reopened",
        "topic.sourceLocaleCorrected","post.sourceLocaleCorrected","post.hidden","post.restored","topic.hidden","topic.restored"]));
      expect(f.router.state.errors).toBeNull();
    }finally{f.close();}
  },120_000);

  it("uses all six Owner authorization forms, rejects deletion while assigned, and shows read-only controls to Admin",async()=>{
    const f=await mount("/en/admin/authorization","owner");
    try{
      await visible(".admin-create-role");
      const snapshot=()=>f.router.state.loaderData["routes/authorization-admin"] as AuthorizationData;
      const role=()=>snapshot().roles.find(row=>row.slug==="p3-reviewer");
      const memberId=f.baseline.actorIds.member;
      const member=()=>snapshot().users.find(row=>row.id===memberId)!;
      const create=intentForm("createRole");
      fireEvent.change(element('input[name="slug"]',create),{target:{value:"p3-reviewer"}});
      fireEvent.change(element('input[name="displayName"]',create),{target:{value:"P3 reviewer"}});
      await clickSubmit(create);
      await f.committed(()=>expect(role()?.displayName).toBe("P3 reviewer"));
      const roleId=role()!.id;
      const rename=await f.committed(()=>intentForm("renameRole",document,{roleId}));
      fireEvent.change(element('input[name="displayName"]',rename),{target:{value:"P3 renamed reviewer"}});
      await clickSubmit(rename);
      await f.committed(()=>{
        expect(role()?.displayName).toBe("P3 renamed reviewer");
        expect(element("h4",intentForm("renameRole",document,{roleId}).closest(".admin-role-card")!)).toHaveTextContent("P3 renamed reviewer");
      });
      const grants=await f.committed(()=>intentForm("roleGrants",document,{roleId}));
      const pin=element<HTMLInputElement>('input[name="permission"][value="forum.topic.pin"]',grants);
      if(!pin.checked)fireEvent.click(pin);
      await clickSubmit(grants);
      await f.committed(()=>expect(role()?.grants).toContain("forum.topic.pin"));
      const assign=await f.committed(()=>{
        const form=intentForm("assignRole",document,{userId:memberId});
        expect(selectElement('select[name="roleId"]',form).querySelector('option[value='+JSON.stringify(roleId)+']')).not.toBeNull();
        return form;
      });
      fireEvent.change(element('select[name="roleId"]',assign),{target:{value:roleId}});
      await clickSubmit(assign);
      await f.committed(()=>{
        expect(member().authorization.role.id).toBe(roleId);
        expect(assign).not.toBeInTheDocument();
        expect(selectElement('select[name="roleId"]',intentForm("assignRole",document,{userId:memberId})).value).toBe(roleId);
      });
      await clickSubmit(intentForm("deleteRole",document,{roleId}));
      await f.committed(()=>expect(f.router.state.actionData?.["routes/authorization-admin"]).toMatchObject({error:"conflict"}));
      expect(role()?.id).toBe(roleId);
      const override=()=>intentForm("override",document,{userId:memberId,permission:"forum.topic.pin"});
      async function currentOverride(effect:"deny"|"allow"|"inherit",previous?:HTMLFormElement){
        return f.committed(()=>{
          expect(member().authorization.overrides["forum.topic.pin"]).toBe(effect==="inherit"?undefined:effect);
          const form=override();
          if(previous)expect(previous).not.toBeInTheDocument();
          expect(selectElement('select[name="effect"]',form).value).toBe(effect);
          expect(element("button[type=submit]",form)).toBeEnabled();
          return form;
        });
      }
      async function changeOverride(from:"deny"|"allow"|"inherit",to:"deny"|"allow"|"inherit"){
        const form=await currentOverride(from);
        fireEvent.change(element('select[name="effect"]',form),{target:{value:to}});
        expect(selectElement('select[name="effect"]',form).value).toBe(to);
        await clickSubmit(form);
        await currentOverride(to,form);
      }
      await changeOverride("inherit","deny");
      expect(member().authorization.effectivePermissions).not.toContain("forum.topic.pin");
      await changeOverride("deny","allow");
      expect(member().authorization.effectivePermissions).toContain("forum.topic.pin");
      await changeOverride("allow","inherit");
      expect(member().authorization.overrides["forum.topic.pin"]).toBeUndefined();
      expect(member().authorization.effectivePermissions).toContain("forum.topic.pin");
      const restore=intentForm("assignRole",document,{userId:memberId});
      fireEvent.change(element('select[name="roleId"]',restore),{target:{value:"builtin-user"}});
      await clickSubmit(restore);
      await f.committed(()=>{
        expect(member().authorization.role.id).toBe("builtin-user");
        expect(restore).not.toBeInTheDocument();
        expect(selectElement('select[name="roleId"]',intentForm("assignRole",document,{userId:memberId})).value).toBe("builtin-user");
      });
      await clickSubmit(intentForm("deleteRole",document,{roleId}));
      await f.committed(()=>{expect(role()).toBeUndefined();expect(document.querySelector('input[name="roleId"][value='+JSON.stringify(roleId)+']')).toBeNull();});
      await f.go("/en/admin/history");
      const events=(f.router.state.loaderData["routes/admin-history"] as HistoryData).page.events;
      expect(events.map(row=>row.change.action)).toEqual(expect.arrayContaining([
        "role.created","role.renamed","role.grantsChanged","role.deleted","user.roleAssigned","user.overrideChanged"]));
      expect(events.filter(row=>row.change.action==="role.deleted"&&row.change.targetId===roleId)).toHaveLength(1);
      await f.go("/en/admin/users");
      const search=await visible<HTMLFormElement>("form.admin-forum-search");
      fireEvent.change(element('input[name="q"]',search),{target:{value:"Preview member"}});
      await clickSubmit(search);
      const profile=await visible('.admin-forum-objects h3 a[href="/en/users/'+memberId+'"]');
      fireEvent.click(profile);
      await visible("#authorization");
      expect(intentForm("assignRole",document,{userId:memberId})).toBeInTheDocument();
    }finally{f.close();}
    const readonly=await mount("/en/admin/authorization","admin");
    try{
      await visible(".admin-role-list");
      expect(document.querySelector(".admin-create-role,.admin-rename-role,.admin-permissions-form,.admin-danger-zone,.admin-role-assignment,form.admin-override-row")).toBeNull();
      expect(document.querySelector(".admin-effective-permissions")).not.toBeNull();
      await readonly.go("/en/admin/users");
      fireEvent.click(await visible('.admin-forum-objects h3 a[href="/en/users/'+readonly.baseline.actorIds.member+'"]'));
      await visible("#authorization");
      expect(document.querySelector(".admin-role-assignment,form.admin-override-row")).toBeNull();
      await act(async()=>{await readonly.router.navigate("/en/settings/forum");});
      await visible('.system-state[data-status="403"]');
    }finally{readonly.close();}
  },120_000);
});

describe("P3 original forum screens with P2 controller and real route actions",()=>{

  it("saves personal preferences through the real Settings controls and applies them in editor and privacy views",async()=>{
    const f=await mount("/en/settings/user");
    try{
      const dark=await visible<HTMLInputElement>('input[name="themePreference"][value="dark"]');
      await waitFor(()=>expect(dark).toBeEnabled());
      fireEvent.click(dark);
      expect(document.documentElement.dataset.theme).toBe("dark");
      expect(localStorage.getItem("vico-theme")).toBe("dark");
      const mode=selectElement("#settings-editor-mode");
      await waitFor(()=>expect(mode).toBeEnabled());
      fireEvent.change(mode,{target:{value:"advanced"}});
      fireEvent.change(element("#settings-editor-spellcheck"),{target:{value:"false"}});
      for(const checkbox of document.querySelectorAll<HTMLInputElement>(".settings-editor-checkbox input")){
        if(!checkbox.checked)fireEvent.click(checkbox);
      }
      const accountId=f.baseline.actorIds.member;
      expect(localStorage.getItem("vico:editor:mode:"+accountId)).toBe("advanced");
      expect(localStorage.getItem("vico:editor:spellcheck:"+accountId)).toBe("false");
      expect(localStorage.getItem("vico:editor:code-wrap:"+accountId)).toBe("true");
      expect(localStorage.getItem("vico:editor:code-lines:"+accountId)).toBe("true");
      const locale=selectElement("#settings-preferred-locale");
      fireEvent.change(locale,{target:{value:"he"}});
      fireEvent.click(element(".settings-locale-form button[type=submit]"));
      await waitFor(()=>{
        expect(f.router.state.location.pathname).toBe("/he/settings/user");
        expect(f.router.state.location.search).toBe("?localeSaved=1");
      },{timeout:10_000});
      expect((await f.flow.runtime.getSession(new Headers())).session?.user.locale).toBe("he");
      await f.go(topicPath(P0_TOPIC_ID));
      const editor=await visible(".topic-reply-form .markdown-editor");
      expect(editor.dataset.authoring).toBe("advanced");
      await f.go("/en/settings/privacy");
      const checkbox=await visible<HTMLInputElement>(".settings-privacy-choice input");
      expect(checkbox).not.toBeChecked();
      fireEvent.click(checkbox);
      fireEvent.click(element(".settings-privacy-form button[type=submit]"));
      await waitFor(()=>expect(f.router.state.loaderData["routes/settings-privacy"]).toMatchObject({showOnline:true,accountId}));
      const heartbeat=()=>window.fetch("/en/presence",{method:"POST",
        body:new URLSearchParams({intent:"heartbeat",expectedUserId:accountId})});
      expect((await heartbeat()).status).toBe(204);
      expect((await f.read(reader=>reader.readOnlinePresence())).members.map(row=>row.id)).toContain(accountId);
      const restored=await waitFor(()=>{
        expect(checkbox).not.toBeInTheDocument();
        const current=element<HTMLInputElement>(".settings-privacy-choice input");
        expect(current).toBeVisible();
        expect(current).toBeChecked();
        expect(element(".settings-privacy-form button[type=submit]")).toBeEnabled();
        return current;
      });
      fireEvent.click(restored);
      fireEvent.click(element(".settings-privacy-form button[type=submit]"));
      await waitFor(()=>{
        expect(f.router.state.loaderData["routes/settings-privacy"]).toMatchObject({showOnline:false,accountId});
        expect(element(".settings-privacy > p[role=status]")).toBeInTheDocument();
      },{timeout:10_000});
      expect((await heartbeat()).status).toBe(204);
      await f.go("/en");
      expect((await f.read(reader=>reader.readOnlinePresence())).members.map(row=>row.id)).not.toContain(accountId);
      await f.go("/en/settings/privacy");
      expect(await visible(".settings-privacy-choice input")).not.toBeChecked();
      expect(f.router.state.errors).toBeNull();
    }finally{f.close();}
  },30_000);

  it("uses the real Account session controls for a newly established session and reports wrong-password failure",async()=>{
    const f=await mount("/en/settings/account");
    try{
      await visible(".settings-account");
      const member=f.baseline.users.find(row=>row.identity.id===f.baseline.actorIds.member)!;
      const first=(await f.flow.runtime.getSession(new Headers())).session!;
      await act(async()=>{
        expect((await window.fetch("/api/auth/sign-in/email",{method:"POST",headers:{"Content-Type":"application/json"},
          body:JSON.stringify({email:member.identity.email,password:member.credentialPassword})})).status).toBe(200);
        await f.router.revalidate();
      });
      const current=(await f.flow.runtime.getSession(new Headers())).session!;
      expect(current.session.id).not.toBe(first.session.id);
      const other=await waitFor(()=>element<HTMLInputElement>('.settings-account-revoke-form input[name="sessionId"][value='+JSON.stringify(first.session.id)+']'));
      fireEvent.click(element("button[type=submit]",other.closest("form")!));
      await waitFor(()=>{
        expect(document.querySelector(".settings-account-revoke-form")).toBeNull();
        expect(f.router.state.loaderData["routes/settings-account"]).toMatchObject({sessionId:current.session.id,
          sessions:[expect.objectContaining({id:current.session.id,current:true})]});
      },{timeout:10_000});
      expect(f.flow.runtime.previewSessions().some(row=>row.id===first.session.id)).toBe(false);
      const password=await visible<HTMLFormElement>(".settings-account-form");
      fireEvent.change(element("#settings-current-password",password),{target:{value:"wrong-preview-password"}});
      fireEvent.change(element("#settings-new-password",password),{target:{value:"New-preview-password!"}});
      fireEvent.click(element("button[type=submit]",password));
      await waitFor(()=>expect(f.router.state.actionData?.["routes/settings-account"]).toMatchObject({error:"invalid-password"}));
      expect(f.router.state.errors).toBeNull();
      expect((await f.flow.runtime.getSession(new Headers())).session?.session.id).toBe(current.session.id);
    }finally{f.close();}
  },30_000);

  it("changes Owner registration policy and actual administrator presentation preferences",async()=>{
    const f=await mount("/en/settings/forum","owner");
    try{
      const form=await visible<HTMLFormElement>(".settings-registration-form");
      const version=Number(element<HTMLInputElement>('input[name="expectedVersion"]',form).value);
      for(const name of ["googleRegistrationEnabled","emailRegistrationEnabled"]){
        const checkbox=element<HTMLInputElement>('input[name="'+name+'"]',form);
        expect(checkbox).toBeChecked();
        fireEvent.click(checkbox);
      }
      fireEvent.click(element("button[type=submit]",form));
      await waitFor(()=>{
        expect(f.router.state.loaderData["routes/settings-forum"]).toMatchObject({registration:{
          googleRegistrationEnabled:false,emailRegistrationEnabled:false,version:version+1}});
        expect(element(".settings-registration > p[role=status]")).toBeInTheDocument();
      },{timeout:10_000});
      fireEvent.click(await visible('.settings-panel-nav a[href="/en/settings/administrator"]'));
      const density=await visibleSelect("#settings-admin-density");
      await waitFor(()=>expect(density).toBeEnabled());
      fireEvent.change(density,{target:{value:"compact"}});
      fireEvent.change(element("#settings-admin-entry"),{target:{value:"default"}});
      fireEvent.change(element("#settings-admin-default"),{target:{value:"forum"}});
      const link=element<HTMLAnchorElement>(".settings-workspace-entry");
      expect(link.getAttribute("href")).toBe("/en/admin/forum");
      fireEvent.click(link);
      await visible('.admin-panel[data-density="compact"]');
      expect(f.router.state.location.pathname).toBe("/en/admin/forum");
      expect(f.router.state.errors).toBeNull();
    }finally{f.close();}
  },30_000);
  it("follows actual public discovery links, search form and unread anchor; handles missing topics and recovery", async()=>{
    const f=await mount("/en");
    const topic=topicPath(P0_TOPIC_ID);
    async function click(selector:string,target:string){
      fireEvent.click(await visible(selector));
      await waitFor(()=>{
        expect(f.router.state.location.pathname+f.router.state.location.search+f.router.state.location.hash).toBe(target);
        expect(f.router.state.navigation.state).toBe("idle");
        expect(f.router.state.errors).toBeNull();
      },{timeout:10_000});
    }
    try{
      await visible(".home-forum-categories");
      await click('.home-category-card h2 a[href="/en/categories/sample-category"]',"/en/categories/sample-category");
      await visible(".category-heading");
      await click('.home-section-card h2 a[href="/en/sections/sample-section"]',"/en/sections/sample-section");
      await visible(".section-heading");
      await click('.section-topic-card[href="'+topic+'"]',topic);
      const first=await visible("#post-p0-first-post");
      expect(f.currentTopic().id).toBe(P0_TOPIC_ID);
      const attachment=element(".topic-message-attachments .forum-attachment-display",first);
      const image=element<HTMLImageElement>("a img",attachment);
      const imageLink=element<HTMLAnchorElement>('a[target="_blank"]',attachment);
      const fileLink=element<HTMLAnchorElement>("a[download]",attachment);
      expect(image.src).toMatch(/^blob:preview\//);
      expect(imageLink.href).toBe(image.src);
      expect(fileLink.href).toMatch(/^blob:preview\//);
      expect(fileLink.href).not.toBe(image.src);
      expect(fileLink).toHaveAttribute("download",f.baseline.attachments[0]!.fileName);
      expect(element<HTMLImageElement>("[data-message-body] img",first).src).toBe(image.src);
      await click('#post-p0-first-post a.topic-message-profile-link',"/en/users/sample-author");
      await visible("main.profile-shell");
      await click('.site-primary-nav a[href="/en/tags"]',"/en/tags");
      await click('.tag-card[href="/en/tags/typescript"]',"/en/tags/typescript");
      await click('.tag-topics a[href="'+topic+'"]',topic);
      await click('.site-primary-nav a[href="/en/popular"]',"/en/popular");
      await visible('.popular-topic-card[href="'+topic+'"]');
      await click('.site-primary-nav a[href="/en/unanswered"]',"/en/unanswered");
      await visible('.unanswered-topic-card[href="/en/topics/preview-help-open"]');
      await click('.site-primary-nav a[href="/en/unread"]',"/en/unread");
      const actor=f.baseline.actorIds.member;
      const unreadState=()=>f.read(reader=>reader.readTopicReadState(actor,"preview-help-open"));
      expect(await unreadState()).toMatchObject({state:"new",firstUnreadPostId:"preview-help-open-post"});
      await click('.unread-topic-card[href="/en/topics/preview-help-open#post-preview-help-open-post"]',
        "/en/topics/preview-help-open#post-preview-help-open-post");
      await visible("#post-preview-help-open-post");
      expect(f.currentTopic().id).toBe("preview-help-open");
      await waitFor(async()=>expect(await unreadState()).toMatchObject({
        state:"read",lastReadPostId:"preview-help-open-post",firstUnreadPostId:null,
      }));
      await click('.site-primary-nav a[href="/en/unread"]',"/en/unread");
      await visible("main.unread-shell .unanswered-heading");
      await waitFor(()=>expect(document.querySelector('.unread-topic-card[href*="preview-help-open"]')).toBeNull());
      await click(".site-search","/en/search");
      const search=await visible<HTMLFormElement>(".forum-search-form");
      const query=element<HTMLInputElement>('input[name="q"]',search);
      fireEvent.change(query,{target:{value:"P0 shared forum topic"}});
      fireEvent.click(element("button[type=submit]",search));
      await click('.search-result-card[href="'+topic+'"]',topic);
      expect(f.currentTopic().id).toBe(P0_TOPIC_ID);
      await act(async()=>{await f.router.navigate(-1);});
      await visible('.search-result-card[href="'+topic+'"]');
      expect(new URLSearchParams(f.router.state.location.search).get("q")).toBe("P0 shared forum topic");
      const missing=element<HTMLInputElement>('input[name="q"]');
      fireEvent.change(missing,{target:{value:"no-match-preview-unique-901"}});
      fireEvent.click(element(".forum-search-form button[type=submit]"));
      await waitFor(()=>expect(document.querySelector(".search-result-card")).toBeNull());
      await visible(".search-empty");
      expect(new URLSearchParams(f.router.state.location.search).get("q")).toBe("no-match-preview-unique-901");
      await act(async()=>{await f.router.navigate("/en/topics/not-a-real-preview-topic");});
      await visible('.system-state[data-status="404"]');
      await click(".system-state-action","/en");
      await visible(".home-forum-categories");
    }finally{f.close();}
  },30_000);

  it("opens the newly published notification in the recipient's actual screen using the same controller",async()=>{
    const f=await mount(reviewPath,"moderator",false,{publication:"reply-notice"});
    try{
      const reply=await visible<HTMLFormElement>("form.topic-reply-form");
      advanced(reply);
      source(reply,"reply-body","P3 reply for the real recipient inbox.");
      await pressSubmit(reply,"Post reply");
      await waitFor(()=>expect(f.currentTopic().posts).toHaveLength(3),{timeout:10_000});
      const posted=f.currentTopic().posts.at(-1)!;
      const member=f.baseline.users.find(row=>row.identity.id===f.baseline.actorIds.member)!;
      await f.switchTo("member","/en/notifications");
      const notice=(await f.read(reader=>reader.readNotifications(member.identity.id,0))).items.find(row=>row.postId===posted.id);
      expect(notice).toMatchObject({kind:"reply",readAt:null,topicId:"preview-review-topic"});
      const field=await waitFor(()=>element<HTMLInputElement>('input[name="notificationId"][value='+JSON.stringify(notice!.id)+']'));
      const form=field.closest("form")!;
      expect(element(".notification-card",form)).toHaveClass("is-unread");
      fireEvent.click(element("button[type=submit]",form));
      await waitFor(()=>expect(f.router.state.location.hash).toBe("#post-"+posted.id),{timeout:10_000});
      await visible("[id="+JSON.stringify("post-"+posted.id)+"]");
      expect((await f.read(reader=>reader.readNotifications(member.identity.id,0))).items.find(row=>row.id===notice!.id)?.readAt).not.toBeNull();
      expect(f.router.state.errors).toBeNull();
    }finally{f.close();}
  },30_000);

  it("creates a topic, changes editor presentation without losing Markdown, edits title, quotes, replies and saves an own revision",async()=>{
    const f=await mount("/en/sections/sample-section");
    try{
      const form=await visible<HTMLFormElement>("form.section-create-form");
      const editor=advanced(form);
      const title="P3 interactive publication";
      fireEvent.change(element<HTMLInputElement>("#create-topic-title",form),{target:{value:title}});
      const text="Original P3 message\n\n"+String.fromCharCode(96).repeat(3)+"ts\nconst n = 1;\n"+String.fromCharCode(96).repeat(3)+"\n\n| A | B |\n| --- | --- |\n| 1 | 2 |\n\n:::spoiler\nHidden P3 detail\n:::";
      expect(submit(form,"Create topic")).toBeDisabled();
      const textarea=source(form,"create-topic-body",text);
      function presentation(mode:"Preview"|"Split"|"Markdown"){
        const menu=element<HTMLDetailsElement>(".markdown-editor-preview-menu",form);
        if(!menu.open)fireEvent.click(element("summary",menu));
        fireEvent.click(within(menu).getByRole("button",{name:mode}));
      }
      presentation("Preview");
      expect(editor).toHaveAttribute("data-mode","preview");
      presentation("Split");
      expect(editor).toHaveAttribute("data-mode","split");
      expect(element(".markdown-editor-preview pre code",form)).toHaveTextContent("const n = 1;");
      expect(element(".markdown-editor-preview table",form)).toBeInTheDocument();
      const spoiler=element<HTMLDetailsElement>(".markdown-editor-preview details.forum-markdown-spoiler",form);
      expect(spoiler.open).toBe(false);
      fireEvent.click(element("summary",spoiler));
      expect(spoiler.open).toBe(true);
      presentation("Markdown");
      expect(editor).toHaveAttribute("data-mode","write");
      fireEvent.click(within(form).getByRole("button",{name:"Full screen"}));
      expect(editor).toHaveClass("is-fullscreen");
      fireEvent.keyDown(editor,{key:"Escape"});
      expect(editor).not.toHaveClass("is-fullscreen");
      fireEvent.click(within(form).getByRole("button",{name:"Simple"}));
      expect(editor).toHaveAttribute("data-authoring","simple");
      advanced(form);
      expect(textarea.value).toBe(text);
      await pressSubmit(form,"Create topic");
      await visible("main.topic-shell");
      const created=f.currentTopic();
      expect(created.authorId).toBe(f.baseline.actorIds.member);
      expect(created.title.originalContent).toBe(title);
      const first=created.posts[0]!;
      if(first.kind==="hidden")throw new Error("Unexpected hidden original");
      expect(first.body.originalContent).toBe(text);
      const titleEditor=element(".topic-title-editor");
      fireEvent.click(within(titleEditor).getByRole("button",{name:"Edit topic title"}));
      fireEvent.change(element<HTMLInputElement>('input[name="title"]',titleEditor),{target:{value:"P3 revised title"}});
      await pressSubmit(element("form",titleEditor),"Save changes");
      await waitFor(()=>expect(f.currentTopic().title.originalContent).toBe("P3 revised title"),{timeout:10_000});
      const original=element("[id="+JSON.stringify("post-"+first.id)+"]");
      fireEvent.click(within(original).getByRole("button",{name:"Quote entire message"}));
      const reply=await visible<HTMLFormElement>("form.topic-reply-form");
      advanced(reply);
      const quoted=element<HTMLTextAreaElement>("#reply-body",reply).value;
      expect(quoted).toContain(topicPath(created.id)+"#post-"+encodeURIComponent(first.id));
      expect(quoted).toContain("> Original P3 message");
      expect(element<HTMLInputElement>('input[name="parentPostId"]',reply).value).toBe(first.id);
      source(reply,"reply-body",quoted+"P3 quoted response");
      await pressSubmit(reply,"Post reply");
      await waitFor(()=>expect(f.currentTopic().posts).toHaveLength(2),{timeout:10_000});
      const published=f.currentTopic().posts[1]!;
      if(published.kind==="hidden")throw new Error("Unexpected hidden reply");
      expect(published.parentPostId).toBe(first.id);
      expect(f.router.state.location.hash).toBe("#post-"+encodeURIComponent(published.id));
      expect(published.body.originalContent).toContain("P3 quoted response");
      const publishedPost=await visible("[id="+JSON.stringify("post-"+published.id)+"]");
      fireEvent.click(within(publishedPost).getByRole("button",{name:"Edit"}));
      const edit=await visible<HTMLFormElement>("form.topic-post-edit-form");
      advanced(edit);
      source(edit,"edit-post-"+published.id,"P3 edited response");
      await pressSubmit(edit,"Save changes");
      await waitFor(async()=>expect((await f.read(reader=>reader.readTopicPage(created.id)))?.posts[1]).toMatchObject({body:{originalContent:"P3 edited response"}}),{timeout:10_000});
      await waitFor(()=>{
        expect(f.currentTopic().posts[1]).toMatchObject({body:{originalContent:"P3 edited response"}});
        expect(element("[id="+JSON.stringify("post-"+published.id)+"] [data-message-body]")).toHaveTextContent("P3 edited response");
      },{timeout:10_000});
      expect(await f.read(reader=>reader.readPostHistory(published.id,created.id))).toHaveLength(2);
      expect((await f.read(reader=>reader.search("P3 revised title"))).map(row=>row.id)).toContain(created.id);
      expect(f.router.state.errors).toBeNull();
    }finally{f.close();}
  },30_000);

  it("clicks personal controls, reads and removes entries on their real pages, blocks/reveals a message and opens a notification",async()=>{
    const f=await mount(reviewPath);
    try{
      await visible("main.topic-shell");
      async function toggle(selector:string,value:boolean){
        const button=element<HTMLButtonElement>(selector+" button[type=submit]");
        expect(button).toHaveAttribute("aria-pressed",String(!value));
        fireEvent.click(button);
        await f.committed(()=>expect(element(selector+" button[type=submit]")).toHaveAttribute("aria-pressed",String(value)));
      }
      await toggle(".topic-watch-control",true);
      await toggle(".topic-bookmark-control",true);
      await toggle(".personal-filter-control",true);
      const actor=f.baseline.actorIds.member,id="preview-review-topic";
      expect(await f.read(reader=>reader.readTopicWatch(actor,id))).toBe(true);
      expect(await f.read(reader=>reader.readTopicBookmark(actor,id))).toBe(true);
      expect(await f.read(reader=>reader.readTopicMute(actor,id))).toBe(true);
      await f.go("/en/bookmarks");
      const bookmark=element<HTMLAnchorElement>('a.bookmarks-topic-link[href="'+reviewPath+'"]');
      fireEvent.click(element("button[type=submit]",bookmark.closest("li")!));
      await f.committed(()=>expect(document.querySelector('a.bookmarks-topic-link[href="'+reviewPath+'"]')).toBeNull());
      await f.go("/en/filters?tab=topics");
      const filter=element<HTMLAnchorElement>('a.bookmarks-topic-link[href="'+reviewPath+'"]');
      fireEvent.click(element("button[type=submit]",filter.closest("li")!));
      await f.committed(()=>expect(document.querySelector('a.bookmarks-topic-link[href="'+reviewPath+'"]')).toBeNull());
      await f.go(reviewPath);
      await toggle(".topic-watch-control",false);
      expect(await f.read(reader=>reader.readTopicBookmark(actor,id))).toBe(false);
      expect(await f.read(reader=>reader.readTopicMute(actor,id))).toBe(false);
      expect(await f.read(reader=>reader.readTopicWatch(actor,id))).toBe(false);
      fireEvent.click(element("#post-preview-review-reply a.topic-message-profile-link"));
      await visible("main.profile-shell #profile-name");
      const blockForm=()=>intentForm("setUserBlock",element("main.profile-shell"));
      await f.committed(()=>expect(f.router.state.location.pathname).toBe("/en/users/"+f.baseline.actorIds.moderator));
      const form=await f.committed(blockForm);
      expect(element("button[type=submit]",form)).toHaveAttribute("aria-pressed","false");
      await clickSubmit(form);
      await f.committed(()=>expect(element("button[type=submit]",blockForm())).toHaveAttribute("aria-pressed","true"));
      expect(await f.read(reader=>reader.readUserBlock(actor,f.baseline.actorIds.moderator))).toBe(true);
      await f.go(reviewPath);
      const collapsed=await visible("#post-preview-review-reply [data-filtered-post]");
      fireEvent.click(within(collapsed).getByRole("button",{name:"Show message"}));
      await visible("#post-preview-review-reply [data-message-body]");
      expect(await f.read(reader=>reader.readUserBlock(actor,f.baseline.actorIds.moderator))).toBe(true);
      await f.go("/en/filters?tab=users");
      await visible('.bookmarks-topic-link[href="/en/users/'+f.baseline.actorIds.moderator+'"]');
      await f.go(reviewPath);
      await visible("#post-preview-review-reply [data-filtered-post]");
      expect(document.querySelector("#post-preview-review-reply [data-message-body]")).toBeNull();
      await f.go("/en/notifications");
      const notification=element<HTMLInputElement>('input[name="notificationId"][value="preview-notification-reply"]');
      fireEvent.click(element("button[type=submit]",notification.closest("form")!));
      await f.committed(()=>expect(f.router.state.location.hash).toBe("#post-preview-review-reply"));
      expect((await f.read(reader=>reader.readNotifications(actor,0))).items.find(row=>row.id==="preview-notification-reply")?.readAt).not.toBeNull();
      expect(f.router.state.errors).toBeNull();
    }finally{f.close();}
  },90_000);

  it("does not expose member-only authoring or personal actions to a guest; renders real empty state",async()=>{
    const f=await mount(topicPath(P0_TOPIC_ID),"guest");
    try{
      await visible("main.topic-shell");
      expect(document.querySelector("form.topic-reply-form")).toBeNull();
      expect(document.querySelector(".topic-watch-control,.topic-bookmark-control,.personal-filter-control")).toBeNull();
      await f.go("/en/sections/sample-section");
      expect(document.querySelector("form.section-create-form")).toBeNull();
    }finally{f.close();}
    const empty=await mount("/en/sections/sample-section","guest",true);
    try{
      await visible(".section-empty");
      expect(document.querySelector(".section-topic-card")).toBeNull();
      expect(document.querySelector("form.section-create-form")).toBeNull();
    }finally{empty.close();}
  },30_000);

  it("uses actual mention selection, clipboard commands, upload validation and the selected file in a published reply",async()=>{
    const f=await mount(topicPath(P0_TOPIC_ID),"member",false,{attachments:"delayed-upload"});
    const clipboardText="const preview = 42;";
    const readText=vi.fn(async()=>clipboardText),writeText=vi.fn<(text:string)=>Promise<void>>().mockResolvedValue(undefined);
    const originalClipboard=Object.getOwnPropertyDescriptor(navigator,"clipboard");
    Object.defineProperty(navigator,"clipboard",{configurable:true,value:{readText,writeText}});
    try{
      const reply=await visible<HTMLFormElement>("form.topic-reply-form");
      advanced(reply);
      const input=source(reply,"reply-body","@moderator");
      input.focus();input.setSelectionRange(input.value.length,input.value.length);
      fireEvent.select(input);
      const suggestions=await visible(".markdown-editor-mentions");
      fireEvent.click(within(suggestions).getByRole("button",{name:"Preview moderator"}));
      const mention=element<HTMLInputElement>('input[name="body"]',reply).value;
      expect(publishedMentionRecipients(mention)).toEqual([f.baseline.actorIds.moderator]);
      input.focus();input.setSelectionRange(input.value.length,input.value.length);
      fireEvent.select(input);
      const extra=element<HTMLDetailsElement>('.markdown-editor-extra-menu:has(summary[aria-label="More tools"])',reply);
      if(!extra.open)fireEvent.click(element("summary",extra));
      fireEvent.click(within(extra).getByRole("button",{name:"Paste as code"}));
      await waitFor(()=>expect(element<HTMLInputElement>('input[name="body"]',reply).value).toContain(clipboardText));
      expect(readText).toHaveBeenCalledTimes(1);
      const body=element<HTMLInputElement>('input[name="body"]',reply).value;
      expect(publishedMentionRecipients(body)).toEqual([f.baseline.actorIds.moderator]);
      const fileInput=element<HTMLInputElement>('input[type="file"]',reply);
      await waitFor(()=>expect(fileInput).toBeEnabled());
      const file=new NativeFile(["Preview attachment bytes"],"preview-notes.txt",{type:"text/plain"});
      fireEvent.change(fileInput,{target:{files:[file]}});
      expect(element(".markdown-editor-attachment.is-uploading",reply)).toBeInTheDocument();
      expect(submit(reply,"Post reply")).toBeDisabled();
      await visible(".markdown-editor-attachment.is-stored");
      const selected=JSON.parse(element<HTMLInputElement>('input[name="editorAttachmentIds"]',reply).value) as string[];
      expect(selected).toHaveLength(1);
      const beforeInvalid=element<HTMLInputElement>('input[name="body"]',reply).value;
      const invalid=new NativeFile(["not a PNG"],"invalid.png",{type:"image/png"});
      fireEvent.change(fileInput,{target:{files:[invalid]}});
      const failed=await visible(".markdown-editor-attachment.is-error");
      expect(failed).toHaveTextContent("The file contents do not match a valid supported file of this type.");
      expect(submit(reply,"Post reply")).toBeDisabled();
      fireEvent.click(within(failed).getByRole("button",{name:"Retry"}));
      expect(element(".markdown-editor-attachment.is-uploading",reply)).toBeInTheDocument();
      const again=await visible(".markdown-editor-attachment.is-error");
      expect(element<HTMLInputElement>('input[name="body"]',reply).value).toMatch(/\n\n!\[invalid\.png\]\(vico-attachment:[^)]*\)/u);
      fireEvent.click(within(again).getByRole("button",{name:"Remove"}));
      await waitFor(()=>expect(element<HTMLInputElement>('input[name="body"]',reply).value).toBe(beforeInvalid));
      await pressSubmit(reply,"Post reply");
      await waitFor(()=>expect(f.currentTopic().posts).toHaveLength(2),{timeout:10_000});
      const post=f.currentTopic().posts[1]!;
      if(post.kind==="hidden")throw new Error("Unexpected hidden reply");
      expect(post.body.originalContent).toBe(beforeInvalid);
      expect(post.attachments).toEqual([{id:selected[0],fileName:file.name,byteSize:file.size,detectedType:"text"}]);
      expect(publishedMentionRecipients(post.body.originalContent)).toEqual([f.baseline.actorIds.moderator]);
      const rendered=await visible("[id="+JSON.stringify("post-"+post.id)+"]");
      const link=within(rendered).getByRole("link",{name:"Preview moderator"}) as HTMLAnchorElement;
      expect(new URL(link.href).searchParams.get("path")).toBe("/en/users/"+f.baseline.actorIds.moderator);
      fireEvent.click(within(rendered).getByRole("button",{name:"Copy code"}));
      await waitFor(()=>expect(writeText).toHaveBeenCalledWith(clipboardText));
      const textAttachment=element(".topic-message-attachments .forum-attachment-display",rendered);
      const downloadLink=element<HTMLAnchorElement>("a[download]",textAttachment);
      const previewLink=element<HTMLAnchorElement>('a[target="_blank"]',textAttachment);
      expect(downloadLink).toHaveAttribute("download",file.name);
      expect(downloadLink.href).toMatch(/^blob:preview\//);
      expect(previewLink.href).toMatch(/^blob:preview\//);
      expect(previewLink.href).not.toBe(downloadLink.href);
      const asset=f.flow.readAttachmentAsset({kind:"published",postId:post.id,attachmentId:selected[0]!});
      expect(asset).toBeDefined();
      expect(Array.from(asset!.bytes)).toEqual(Array.from(new TextEncoder().encode("Preview attachment bytes")));
      expect(f.router.state.errors).toBeNull();
    }finally{
      try{f.close();}
      finally{
        if(originalClipboard)Object.defineProperty(navigator,"clipboard",originalClipboard);
        else Reflect.deleteProperty(navigator,"clipboard");
      }
    }
  },30_000);

  it("opens the actual Help form, checks similar questions, publishes and completes the selected-answer confirmation",async()=>{
    const f=await mount("/en/categories/help-solutions");
    try{
      fireEvent.click(await visible(".help-solutions-ask-toggle"));
      const form=await visible<HTMLFormElement>("form.help-question-create-form");
      advanced(form);
      fireEvent.change(element<HTMLInputElement>("#help-question-title",form),{target:{value:"How to handle a failed request?"}});
      source(form,"help-question-body","P3 question about retrying a failed request.");
      fireEvent.change(element<HTMLInputElement>("#help-question-tags",form),{target:{value:"typescript"}});
      await pressSubmit(form,"Check similar questions");
      const publish=await waitFor(()=>{
        expect(f.router.state.navigation.state).toBe("idle");
        expect(f.router.state.revalidation).toBe("idle");
        expect(f.router.state.errors).toBeNull();
        const current=element<HTMLFormElement>("form.help-question-create-form");
        expect(current).toBeVisible();
        expect(current).toHaveAttribute("aria-busy","false");
        const results=element(".help-similar-results",current);
        expect(results).toBeVisible();
        expect(results.querySelector('a[href="/en/topics/preview-help-open"]')).not.toBeNull();
        expect(element<HTMLInputElement>("#help-question-title",current).value).toBe("How to handle a failed request?");
        expect(element('input[name="body"]',current)).toHaveValue("P3 question about retrying a failed request.");
        expect(element<HTMLInputElement>("#help-question-tags",current).value).toBe("typescript");
        const button=submit(current,"Ask question");
        expect(button).toHaveAttribute("name","intent");
        expect(button).toHaveAttribute("value","createHelpQuestion");
        expect(button).toBeInTheDocument();
        expect(button).toBeVisible();
        expect(button).toBeEnabled();
        return button;
      },{timeout:10_000});
      fireEvent.click(publish);
      await visible("main.topic-shell");
      const created=f.currentTopic();
      expect(created.sectionId).toBe(f.baseline.topics.find(row=>row.id==="preview-help-open")!.sectionId);
      expect(created.authorId).toBe(f.baseline.actorIds.member);
      expect((await f.read(reader=>reader.readHelpSolutionsMine(f.baseline.actorIds.member)))?.questions.map(row=>row.id)).toContain(created.id);
      const reply=await visible<HTMLFormElement>("form.topic-reply-form");
      advanced(reply);
      source(reply,"reply-body","A bounded retry solved the issue.");
      await pressSubmit(reply,"Post reply");
      await waitFor(()=>expect(f.currentTopic().posts).toHaveLength(2),{timeout:10_000});
      const answer=f.currentTopic().posts[1]!;
      await visible("#post-"+answer.id);
      await openTools(".topic-best-answer-tools");
      const best=await waitFor(()=>intentForm("selectBestAnswer",element(".topic-best-answer-tools"),{postId:answer.id}));
      expect(within(best).getByRole("button",{name:"Message #2"})).toBeVisible();
      await clickSubmit(best);
      const prompt=await visible(".solution-confirmation");
      expect(f.currentTopic().bestAnswerPostId).toBe(answer.id);
      expect(f.currentTopic().isSolved).toBe(false);
      fireEvent.click(within(prompt).getByRole("button",{name:"Yes, mark as solved"}));
      await waitFor(()=>expect(f.currentTopic().isSolved).toBe(true),{timeout:10_000});
      expect((await f.read(reader=>reader.readHelpSolutionsSolved()))?.questions.map(row=>row.id)).toContain(created.id);
      expect(f.router.state.errors).toBeNull();
    }finally{f.close();}
  },30_000);
});

describe("P3 real Help Signals and Security Attention",()=>{
  const queuePath=(group:string)=>"/en/attention?mode=signals&group="+group;
  const securityPath="/en/attention?mode=security&group=attachments";

  it("reviews all Help queue groups, follows the topic and resolves duplicate appeals through the original controls",async()=>{
    const openId="preview-help-open",solvedId="preview-help-solved";
    const f=await mount(topicPath(openId));
    const attention=()=>f.router.state.loaderData["routes/attention"] as AttentionData;
    const switchTo=f.switchTo;
    // Signal creation/withdrawal are canonical actions without current visible
    // submit controls. Do not invent a preview-only form to seed the real queue.
    async function topicAction(id:string,fields:Record<string,string>){
      const formData=new FormData();
      for(const [key,value] of Object.entries(fields))formData.set(key,value);
      await act(async()=>{await f.router.navigate(topicPath(id),{formMethod:"post",formData});});
      expect(f.router.state.errors).toBeNull();
    }
    const signal=(id:string,kind:string,fields:Record<string,string>={})=>topicAction(id,{
      intent:"submitHelpSignal",kind,explanation:"P3 signal "+kind,...fields
    });
    async function group(id:string){
      const link=await visible('.attention-group-nav a[href="'+queuePath(id)+'"]');
      fireEvent.click(link);
      await waitFor(()=>{
        expect(attention().group).toBe(id);
        expect(element('.attention-group-nav a[href="'+queuePath(id)+'"]')).toHaveAttribute("aria-current","page");
      });
    }
    async function resolveCase(caseId:string,intent:string){
      const form=await waitFor(()=>{
        const form=element<HTMLFormElement>('form.attention-case-actions:has(input[name="caseId"][value="'+caseId+'"])');
        expect(form).toBeVisible();return form;
      });
      await clickSubmit(form,'button[name="intent"][value="'+intent+'"]');
      await waitFor(()=>{
        expect(attention().queue?.cases.some(row=>row.id===caseId)).toBe(false);
        expect(form).not.toBeInTheDocument();
      },{timeout:10_000});
    }
    try{
      await visible("main.topic-shell");
      await signal(openId,"needs-details");
      const visibility={signalKinds:["needs-details" as const],appeals:false};
      const withdrawn=(await f.read(reader=>reader.readHelpAttentionCases("needs-details",visibility))).cases[0]!;
      expect(withdrawn.topicId).toBe(openId);
      await topicAction(openId,{intent:"withdrawHelpSignal",signalId:withdrawn.id});
      expect((await f.read(reader=>reader.readHelpSignal(withdrawn.id)))?.status).toBe("withdrawn");
      await signal(openId,"needs-details");
      await signal(openId,"duplicate",{proposedOriginalTopicId:solvedId});
      await signal(solvedId,"needs-review");
      await signal(solvedId,"solution-outdated");
      expect((await f.read(reader=>reader.readTopicPage(openId)))?.needsDetails).toBe(false);
      expect((await f.read(reader=>reader.readTopicPage(openId)))?.duplicateOf).toBeNull();
      await act(async()=>{await f.router.navigate(queuePath("mixed"));});
      await visible('.system-state[data-status="403"]');

      await switchTo("moderator",queuePath("mixed"));
      await visible(".attention-center-page");
      expect(attention().counts).toMatchObject({"needs-details":1,duplicate:1,"needs-review":1,"solution-outdated":1,mixed:2,appeals:0});
      expect(attention().queue?.cases).toHaveLength(4);
      await group("needs-details");
      const details=attention().queue!.cases[0]!;
      expect(details.kind).toBe("needs-details");
      const card=await waitFor(()=>{
        const node=element('form.attention-case-actions:has(input[name="caseId"][value='+JSON.stringify(details.id)+'])').closest(".attention-case");
        expect(node).toBeVisible();
        if(!node)throw new Error("Missing current details card");
        return node;
      },{timeout:10_000});
      expect(card.querySelector('a[href="'+topicPath(openId)+'"]')).not.toBeNull();
      expect(card.querySelector('a[href="/en/users/'+f.baseline.actorIds.member+'"]')).not.toBeNull();
      await resolveCase(details.id,"acceptHelpSignal");
      expect((await f.read(reader=>reader.readTopicPage(openId)))?.needsDetails).toBe(true);
      const stale=new FormData();
      stale.set("intent","acceptHelpSignal");stale.set("topicId",openId);stale.set("caseId",details.id);
      await act(async()=>{await f.router.navigate(queuePath("needs-details"),{formMethod:"post",formData:stale});});
      await visible(".attention-case-error");
      expect(f.router.state.actionData?.["routes/attention"]).toMatchObject({error:"conflict"});
      expect((await f.read(reader=>reader.readHelpSignal(details.id)))?.status).toBe("accepted");
      await group("solution-outdated");
      const outdated=attention().queue!.cases[0]!;
      await resolveCase(outdated.id,"rejectHelpSignal");
      expect((await f.read(reader=>reader.readHelpSignal(outdated.id)))?.status).toBe("rejected");
      await group("needs-review");
      const review=attention().queue!.cases[0]!;
      expect(review.targetPostId).toBe("preview-help-answer");
      const reviewForm=await waitFor(()=>element<HTMLFormElement>('form.attention-case-actions:has(input[name="caseId"][value='+JSON.stringify(review.id)+'])'));
      await clickSubmit(reviewForm,'button[value="acceptHelpSignal"]');
      await waitFor(()=>expect(attention().queue?.cases.map(row=>row.type)).toEqual(["review-status"]));
      const guidance=await visible(".attention-case-guidance");
      const reviewCard=guidance.closest(".attention-case")!;
      expect(reviewCard.querySelector("form")).toBeNull();
      fireEvent.click(element('a[href="'+topicPath(solvedId)+'#post-preview-help-answer"]',reviewCard));
      await visible("#post-preview-help-answer");
      expect(f.router.state.location.hash).toBe("#post-preview-help-answer");
      await openTools(".topic-admin-tools");
      const answer=()=>f.currentTopic().posts.find(row=>row.id==="preview-help-answer");
      expect(answer()).toMatchObject({solutionModerationStatus:"needs-review"});
      const markOutdated=await waitFor(()=>intentForm("markSolutionOutdated",element(".topic-admin-tools"),{expectedBestAnswerPostId:"preview-help-answer"}),{timeout:10_000});
      fireEvent.change(element('textarea[name="outdatedReason"]',markOutdated),{target:{value:"P3 obsolete answer"}});
      await clickSubmit(markOutdated);
      await waitFor(()=>expect(answer()).toMatchObject({solutionModerationStatus:"outdated",solutionOutdatedReason:"P3 obsolete answer"}));
      await openTools(".topic-admin-tools");
      const clearOutdated=await waitFor(()=>{
        expect(answer()).toMatchObject({solutionModerationStatus:"outdated",solutionOutdatedReason:"P3 obsolete answer"});
        expect(markOutdated).not.toBeInTheDocument();
        expect(element('textarea[name="outdatedReason"]',intentForm("markSolutionOutdated",element(".topic-admin-tools"),{expectedBestAnswerPostId:"preview-help-answer"}))).toHaveValue("P3 obsolete answer");
        return intentForm("clearSolutionModeration",element(".topic-admin-tools"),{expectedBestAnswerPostId:"preview-help-answer"});
      },{timeout:10_000});
      await clickSubmit(clearOutdated);
      await waitFor(()=>{
        expect(answer()).toMatchObject({solutionModerationStatus:null});
        expect(clearOutdated).not.toBeInTheDocument();
      },{timeout:10_000});
      await f.go(queuePath("duplicate"));
      const duplicate=attention().queue!.cases[0]!;
      expect(duplicate.original?.id).toBe(solvedId);
      await resolveCase(duplicate.id,"acceptHelpSignal");
      expect((await f.read(reader=>reader.readTopicPage(openId)))?.duplicateOf?.id).toBe(solvedId);
      for(const intent of ["rejectHelpDuplicateAppeal","acceptHelpDuplicateAppeal"]){
        await switchTo("member",topicPath(openId));
        const appeal=await visible<HTMLFormElement>("form.help-duplicate-appeal-form");
        fireEvent.change(element('textarea[name="explanation"]',appeal),{target:{value:"P3 different question"}});
        await clickSubmit(appeal);
        await visible(".help-duplicate-appeal-pending");
        expect(f.currentTopic().duplicateDisputed).toBe(true);
        await switchTo("moderator",queuePath("appeals"));
        const item=attention().queue!.cases[0]!;
        expect(item).toMatchObject({type:"appeal",topicId:openId});
        await resolveCase(item.id,intent);
        const current=await f.read(reader=>reader.readTopicPage(openId));
        expect(current?.duplicateDisputed).toBe(false);
        if(intent==="acceptHelpDuplicateAppeal")expect(current?.duplicateOf).toBeNull();
        else expect(current?.duplicateOf?.id).toBe(solvedId);
      }
      await f.go(topicPath(openId));
      await openTools(".topic-admin-tools");
      const confirm=await waitFor(()=>intentForm("confirmHelpDuplicate",element(".topic-admin-tools")),{timeout:10_000});
      fireEvent.change(element('input[name="originalTopicId"]',confirm),{target:{value:solvedId}});
      await clickSubmit(confirm);
      await waitFor(()=>expect(f.currentTopic().duplicateOf?.id).toBe(solvedId));
      await openTools(".topic-admin-tools");
      const removeDuplicate=await waitFor(()=>{
        const topic=f.currentTopic();
        expect(topic.duplicateOf?.id).toBe(solvedId);
        expect(topic.duplicateRelationshipId).toBeTruthy();
        return intentForm("removeHelpDuplicate",element(".topic-admin-tools"),{expectedRelationshipId:topic.duplicateRelationshipId!});
      },{timeout:10_000});
      await clickSubmit(removeDuplicate);
      await waitFor(()=>{
        expect(f.currentTopic().duplicateOf).toBeNull();
        expect(removeDuplicate).not.toBeInTheDocument();
      },{timeout:10_000});
      await f.go(topicPath(solvedId));
      await visible("#post-preview-help-answer");
      await openTools(".topic-admin-tools");
      await clickSubmit(await waitFor(()=>intentForm("markSolutionNeedsReview",element(".topic-admin-tools"),{expectedBestAnswerPostId:"preview-help-answer"}),{timeout:10_000}));
      await waitFor(()=>expect(answer()).toMatchObject({solutionModerationStatus:"needs-review"}));
      await openTools(".topic-admin-tools");
      const clearReview=await waitFor(()=>{
        expect(answer()).toMatchObject({solutionModerationStatus:"needs-review"});
        return intentForm("clearSolutionModeration",element(".topic-admin-tools"),{expectedBestAnswerPostId:"preview-help-answer"});
      },{timeout:10_000});
      await clickSubmit(clearReview);
      await waitFor(()=>{
        expect(answer()).toMatchObject({solutionModerationStatus:null});
        expect(clearReview).not.toBeInTheDocument();
      },{timeout:10_000});
      await f.go(queuePath("appeals"));
      await group("mixed");
      expect(attention().queue?.cases).toEqual([]);
      await f.go(queuePath("needs-details")+"&page=1");
      fireEvent.click(await visible('.attention-case-pagination a[href="'+queuePath("needs-details")+'"]'));
      await waitFor(()=>expect(attention().queue?.page).toBe(0));
    }finally{f.close();}
  },90_000);

  it("records a real suspicious upload and exposes only authorized Security event controls",async()=>{
    const f=await mount(topicPath(P0_TOPIC_ID),"owner");
    const attention=()=>f.router.state.loaderData["routes/attention"] as AttentionData;
    try{
      await f.switchTo("member",topicPath(P0_TOPIC_ID));
      const reply=await visible<HTMLFormElement>("form.topic-reply-form");
      advanced(reply);
      const fileInput=element<HTMLInputElement>('input[type="file"]',reply);
      await waitFor(()=>expect(fileInput).toBeEnabled());
      const file=new NativeFile(["not a PNG"],"security-example.png",{type:"image/png"});
      fireEvent.change(fileInput,{target:{files:[file]}});
      const failure=await visible(".markdown-editor-attachment.is-error");
      expect(failure).toHaveTextContent("The file contents do not match a valid supported file of this type.");
      fireEvent.click(within(failure).getByRole("button",{name:"Remove"}));
      await act(async()=>{await f.router.navigate(securityPath);});
      await visible('.system-state[data-status="403"]');
      await f.switchTo("owner",queuePath("needs-details"));
      fireEvent.click(await visible('.attention-mode-nav a[href="/en/attention?mode=security"]'));
      const card=await visible(".attention-security-attachment-event");
      const event=attention().securityQueue!.events[0]!;
      expect(attention().securityQueue!.events).toHaveLength(1);
      expect(event).toMatchObject({fileName:file.name,uploadedByUserId:f.baseline.actorIds.member,
        declaredMime:"image/png",declaredByteSize:file.size,reason:"signature-mismatch"});
      expect(card).toHaveTextContent(file.name);
      expect(card).toHaveTextContent(event.reason);
      const technical=element(".admin-technical-details",card);
      const button=element<HTMLButtonElement>("button",technical);
      await waitFor(()=>expect(button).toBeEnabled());
      if(button.getAttribute("aria-expanded")==="true")fireEvent.click(button);
      expect(element(".admin-technical-content",technical)).not.toBeVisible();
      fireEvent.click(button);
      expect(element(".admin-technical-content",technical)).toBeVisible();
      expect(technical).toHaveTextContent(event.uploadId);
      expect(technical).toHaveTextContent(event.uploadedByUserId);
      fireEvent.click(button);
      expect(element(".admin-technical-content",technical)).not.toBeVisible();
      for(const group of ["group2","group3"]){
        fireEvent.click(await visible('.attention-group-nav a[href="/en/attention?mode=security&group='+group+'"]'));
        await waitFor(()=>{
          expect(attention().group).toBe(group);
          expect(attention().securityQueue).toBeNull();
          expect(element('.attention-group-nav a[href="/en/attention?mode=security&group='+group+'"]')).toHaveAttribute("aria-current","page");
          expect(document.querySelector(".attention-security-attachment-event")).toBeNull();
        });
      }
      fireEvent.click(await visible('.attention-group-nav a[href="'+securityPath+'"]'));
      await visible(".attention-security-attachment-event");
      await f.go(securityPath+"&page=1");
      await waitFor(()=>{
        expect(attention().securityQueue?.events).toEqual([]);
        expect(document.querySelector(".attention-security-attachment-event")).toBeNull();
      },{timeout:10_000});
      fireEvent.click(await visible('.attention-case-pagination a[href="'+securityPath+'"]'));
      await visible(".attention-security-attachment-event");
      expect(attention().securityQueue?.events[0]?.id).toBe(event.id);
      // Security has independent admission: grant only that permission to
      // the member, then verify that the Help queue stays forbidden.
      await f.go("/en/admin/authorization");
      const memberId=f.baseline.actorIds.member;
      const override=await waitFor(()=>intentForm("override",document,{userId:memberId,permission:"forum.attachmentSecurity.read"}));
      fireEvent.change(element('select[name="effect"]',override),{target:{value:"allow"}});
      await clickSubmit(override);
      await waitFor(()=>{
        const snapshot=f.router.state.loaderData["routes/authorization-admin"] as AuthorizationData;
        expect(snapshot.users.find(row=>row.id===memberId)?.authorization.effectivePermissions).toContain("forum.attachmentSecurity.read");
      });
      await f.switchTo("member",securityPath);
      await visible(".attention-security-attachment-event");
      expect(attention().securityQueue?.events[0]?.id).toBe(event.id);
      expect(document.querySelector('.attention-mode-nav a[href="/en/attention?mode=signals"]')).toBeNull();
      await act(async()=>{await f.router.navigate(queuePath("mixed"));});
      await visible('.system-state[data-status="403"]');
    }finally{f.close();}
  },45_000);
});

describe("P3 real Owner interactions",()=>{
  const root="/en/super-admin", monitoring=root+"/monitoring", events=root+"/events";
  const profilePath=(id:string)=>"/en/users/"+encodeURIComponent(id);
  type ProfileData=Awaited<ReturnType<typeof import("../../routes/profile").loader>>["data"];
  type EventData=Awaited<ReturnType<typeof import("../../routes/super-admin-events").loader>>["data"];
  type ScopedData=Awaited<ReturnType<typeof import("../../routes/super-admin-monitor-history").loader>>["data"];
  type OverviewData=Awaited<ReturnType<typeof import("../../routes/super-admin").loader>>["data"];
  async function link(path:string,selector=".super-admin-panel"){
    const target=await visible(selector+' a[href='+JSON.stringify(path)+']');
    await act(async()=>{fireEvent.click(target);});
  }
  function virtualLinkUrl(link:HTMLAnchorElement){
    const outer=new URL(link.href,origin);
    return outer.searchParams.has("path")
      ?new URL(createPagesAddressCodec(new URL("/preview/",origin),{actor:"owner",scenario:"baseline",initialPath:events}).fromUrl(outer),origin)
      :outer;
  }
  function expectRenderedHistory(selector:string,ids:readonly string[]){
    const rows=Array.from(document.querySelectorAll<HTMLElement>(selector));
    expect(rows).toHaveLength(ids.length);
    for(const [index,id] of ids.entries()){
      expect(rows[index]).toBeVisible();
      expect(Array.from(rows[index]!.querySelectorAll("bdi")).some(node=>node.textContent===id)).toBe(true);
    }
  }

  it("navigates the original Overview, all twelve Monitoring areas, adjacent History and canonical contextual links",async()=>{
    const f=await mount("/en/admin","owner");
    const {OWNER_MONITORS}=await import("../../../db/owner-monitor-catalog");
    const overview=()=>f.router.state.loaderData["routes/super-admin"] as OverviewData;
    try{
      fireEvent.click(await visible('a[href="'+root+'"]'));
      await visible("[data-owner-overview]");
      expect(overview().state.areas).toHaveLength(13);
      expect(document.querySelectorAll("[data-overview-area]")).toHaveLength(13);
      const infra=element('[data-overview-area="infrastructure"]');
      expect(infra).toHaveAttribute("data-status","placeholder");
      expect(infra.querySelector("dl,details")).toBeNull();
      fireEvent.click(await visible("[data-overview-refresh]"));
      await waitFor(()=>expect(f.router.state.navigation.state).toBe("idle"));
      const contexts:Record<string,string[]>={
        accounts:[ "/en/admin/users","/en/settings/account","/en/settings/forum"],
        security:["/en/attention?mode=security&group=attachments"],
        forum:["/en/admin/forum"],
        administration:["/en/admin/authorization","/en/admin/measures","/en/settings/forum"],
        moderation:["/en/attention?mode=signals&group=mixed","/en/attention?mode=complaints&group=group1"],
        notifications:["/en/notifications"],
        background:[monitoring+"/localization",monitoring+"/files"],
        files:["/en/attention?mode=security&group=attachments",monitoring+"/background"],
        localization:[monitoring+"/background"],
        integrations:[monitoring+"/system",monitoring+"/accounts",monitoring+"/files",monitoring+"/background"]
      };
      const contextSelectors:Record<string,string>={
        "/en/admin/users":"#admin-users-heading",
        "/en/settings/account":".settings-account",
        "/en/settings/forum":".settings-registration",
        "/en/admin/forum":"#admin-forum-heading",
        "/en/admin/authorization":".admin-role-list",
        "/en/admin/measures":"#measure-target",
        "/en/notifications":".notifications-heading",
      };
      async function contextRendered(destination:string){
        await waitFor(()=>{
          expect(f.router.state.location.pathname+f.router.state.location.search).toBe(destination);
          expect(f.router.state.navigation.state).toBe("idle");
          expect(f.router.state.errors).toBeNull();
          if(destination.startsWith(monitoring+"/")){
            const area=destination.slice(monitoring.length+1);
            const keys=Object.entries(OWNER_MONITORS).find(([name])=>name===area)?.[1];
            if(!keys)throw new Error("Unknown monitoring area: "+area);
            expect(document.querySelector("[data-owner-overview]")).toBeNull();
            expect(document.querySelectorAll(".super-admin-panel .super-admin-monitor")).toHaveLength(keys.length);
            for(const key of keys)expect(element('.super-admin-monitor a[href='+JSON.stringify(destination+"/"+key+"/history")+']')).toBeVisible();
          }else if(destination.startsWith("/en/attention?")){
            expect(element('.attention-group-nav a[href='+JSON.stringify(destination)+']')).toHaveAttribute("aria-current","page");
            expect(element(".attention-center-page")).toBeVisible();
          }else{
            const selector=contextSelectors[destination];
            if(!selector)throw new Error("Missing contextual destination proof: "+destination);
            expect(element(selector)).toBeVisible();
            expect(document.querySelector(".super-admin-panel")).toBeNull();
          }
        },{timeout:10_000});
      }
      for(const [area,keys] of Object.entries(OWNER_MONITORS)){
        const areaPath=monitoring+"/"+area;
        await f.go(root);
        const card=await openTools('[data-overview-area="'+area+'"] details');
        for(const key of keys)expect(element('a[href='+JSON.stringify(areaPath+"/"+key+"/history")+']',card)).toBeVisible();
        const areaRendered=()=>contextRendered(areaPath);
        await link(areaPath,'[data-overview-area="'+area+'"]');
        await areaRendered();
        const selected=keys[0]!;
        await link(areaPath+"/"+selected+"/history");
        const scoped=await visible<HTMLFormElement>("form.super-admin-history-filters");
        const data=f.router.state.loaderData["routes/super-admin-monitor-history"] as ScopedData;
        expect(data).toMatchObject({area,monitorKey:selected});
        expect(scoped.querySelector('select[name="area"],select[name="monitor"]')).toBeNull();
        await link(areaPath);
        await areaRendered();
        // All context links remain real domain destinations; visit each
        // distinct destination rather than inventing a Monitoring mutation.
        for(const destination of contexts[area]??[]){
          await link(destination);
          await contextRendered(destination);
          await f.go(areaPath);
          await areaRendered();
        }
        const disclosure=document.querySelector<HTMLDetailsElement>(".super-admin-monitor details");
        if(disclosure){
          const wasOpen=disclosure.open;
          fireEvent.click(element("summary",disclosure));
          expect(disclosure.open).toBe(!wasOpen);
        }
        await link(areaPath);
        await areaRendered();
      }
      await link(monitoring,".super-admin-panel .admin-panel-nav");
      await visible("#super-admin-monitoring-heading");
      for(const area of Object.keys(OWNER_MONITORS))expect(element('.admin-destination[href="'+monitoring+"/"+area+'"]')).toBeVisible();
      await link(root+"/infrastructure",".super-admin-panel .admin-panel-nav");
      await visible(".super-admin-placeholder");
      expect(document.querySelector(".super-admin-monitor")).toBeNull();
      await link(root,".super-admin-panel .admin-panel-nav");
      await visible("[data-owner-overview]");
      await link(events+"?area=forum",'[data-overview-area="forum"]');
      const filters=await f.committed(()=>{
        expect(f.router.state.location.search).toBe("?area=forum");
        const form=element<HTMLFormElement>("form.super-admin-history-filters");
        expect(form).toBeVisible();
        expect(selectElement('select[name="area"]',form).value).toBe("forum");
        return form;
      });
      fireEvent.change(element('select[name="monitor"]',filters),{target:{value:"forum.content"}});
      expect(selectElement('select[name="monitor"]',filters).value).toBe("forum.content");
      await clickAndCommitNavigation(f.router,"form.super-admin-history-filters button[type=submit]");
      const applied=await f.committed(()=>{
        const data=f.router.state.loaderData["routes/super-admin-events"] as EventData;
        expect(f.router.state.location.search).toBe("?area=forum&monitor=forum.content");
        expect(data.filters).toMatchObject({area:"forum",monitorKey:"forum.content"});
        expect(data.page.entries.every(row=>row.monitorKeys.includes("forum.content"))).toBe(true);
        expectRenderedHistory(".super-admin-timeline > li",data.page.entries.map(row=>row.id));
        const current=element<HTMLFormElement>(".super-admin-history-filters");
        expect(current).toBeVisible();
        // HistoryFilters is keyed by applied filters; the previous form
        // (even with the same controls/values) is not the committed result.
        expect(current).not.toBe(filters);
        expect(filters).not.toBeInTheDocument();
        expect(selectElement('select[name="area"]',current).value).toBe("forum");
        expect(selectElement('select[name="monitor"]',current).value).toBe("forum.content");
        return current;
      });
      await clickAndCommitNavigation(f.router,'.super-admin-history-filters a[href='+JSON.stringify(events)+']');
      await f.committed(()=>{
        expect(f.router.state.location.search).toBe("");
        const data=f.router.state.loaderData["routes/super-admin-events"] as EventData;
        expect(data.filters.area).toBeUndefined();
        expect(data.filters.monitorKey).toBeUndefined();
        const current=element<HTMLFormElement>(".super-admin-history-filters");
        expect(current).not.toBe(applied);
        expect(applied).not.toBeInTheDocument();
        expect(selectElement('select[name="area"]',current).value).toBe("");
        expect(selectElement('select[name="monitor"]',current).value).toBe("");
        expectRenderedHistory(".super-admin-timeline > li",data.page.entries.map(row=>row.id));
      });
      await act(async()=>{await f.router.navigate(monitoring+"/system/forum.content/history");});
      await visible('.system-state[data-status="404"]');
    }finally{f.close();}
  },120_000);

  it("uses the unified profile dialog, reads the same deactivation event in private/scoped/global History and keeps inactive public identity neutral",async()=>{
    const f=await mount(root,"owner");
    const profile=()=>f.router.state.loaderData["routes/profile"] as ProfileData;
    const eventData=()=>f.router.state.loaderData["routes/super-admin-events"] as EventData;
    const target=f.baseline.users.find(row=>row.identity.id===f.baseline.actorIds.moderator)!;
    const id=target.identity.id,path=profilePath(id);
    const self=profilePath(f.baseline.ownerUserId);
    const descriptors=["showModal","close"].map(name=>[name,Object.getOwnPropertyDescriptor(HTMLDialogElement.prototype,name)] as const);
    // jsdom lacks native dialog methods; only the presentation mechanics are
    // shimmed, never the real resource transport, auth or lifecycle handler.
    Object.defineProperty(HTMLDialogElement.prototype,"showModal",{configurable:true,value:function(this:HTMLDialogElement){this.open=true;}});
    Object.defineProperty(HTMLDialogElement.prototype,"close",{configurable:true,value:function(this:HTMLDialogElement){this.open=false;}});
    try{
      await f.go(self);
      await visible("#owner-account");
      expect(document.querySelector(".owner-lifecycle-control")).toBeNull();
      fireEvent.click(await visible('.profile-card a[href="'+root+'"]'));
      await visible("[data-owner-overview]");
      await link(monitoring+"/accounts",'[data-overview-area="accounts"]');
      await visible('[data-monitor-key="accounts.users"]');
      await link("/en/admin/users",'[data-monitor-key="accounts.users"]');
      fireEvent.click(await visible('.admin-forum-objects h3 a[href='+JSON.stringify(path)+']'));
      const account=await visible("#owner-account");
      expect(account).toHaveTextContent(target.identity.email);
      await visible("#owner-sessions");
      await visible("#owner-history");
      const opener=await visible(".owner-lifecycle-control > button");
      fireEvent.click(opener);
      const dialog=await visible<HTMLDialogElement>("dialog.owner-deactivation-dialog[open]");
      expect(dialog).toHaveTextContent(target.identity.email);
      expect(dialog).toHaveTextContent(id);
      fireEvent.click(element('.owner-deactivation-form button[type="button"]',dialog));
      await waitFor(()=>expect(document.querySelector("dialog.owner-deactivation-dialog")).toBeNull());
      expect(profile().privileged.owner?.account).toMatchObject({status:"ready",value:{lifecycle:{status:"active"}}});
      fireEvent.click(await visible(".owner-lifecycle-control > button"));
      const form=await visible<HTMLFormElement>("form.owner-deactivation-form");
      const data=new FormData(form);
      expect(data.get("expectedActorId")).toBe(f.baseline.ownerUserId);
      expect(data.get("targetUserId")).toBe(id);
      expect(data.get("operationId")).toMatch(/^[a-f0-9-]{36}$/);
      fireEvent.submit(form);
      expect(form).toHaveAttribute("aria-busy","true");
      expect(element<HTMLButtonElement>('button[type="submit"]',form)).toBeDisabled();
      fireEvent.submit(form);
      await waitFor(()=>{
        expect(profile().profile.identityKind).toBe("deleted");
        expect(profile().privileged.owner?.account).toMatchObject({status:"ready",value:{lifecycle:{status:"deactivated"}}});
      });
      await waitFor(()=>expect(document.querySelector(".owner-lifecycle-control")).toBeNull());
      const history=profile().privileged.owner?.history;
      if(!history||history.status!=="ready")throw new Error("Owner target History unavailable");
      const deactivation=history.value.entries.filter(row=>row.kind==="account.deactivated"&&row.values.targetUserId===id);
      expect(deactivation).toHaveLength(1);
      const eventId=deactivation[0]!.id;
      expect(await visible('#owner-history [data-history-kind="account.deactivated"]')).toHaveTextContent(eventId);
      await f.go(monitoring+"/accounts");
      const counts=(f.router.state.loaderData["routes/super-admin-accounts"] as Awaited<ReturnType<typeof import("../../routes/super-admin-accounts").loader>>["data"]).state.monitors.find(row=>row.key==="accounts.users");
      expect(counts?.values).toMatchObject({activeUsers:"25",deactivatedUsers:"2"});
      await link(monitoring+"/accounts/accounts.users/history",'[data-monitor-key="accounts.users"]');
      const scoped=await visible<HTMLFormElement>("form.super-admin-history-filters");
      fireEvent.change(element('select[name="origin"]',scoped),{target:{value:"account-event"}});
      fireEvent.change(element('select[name="kind"]',scoped),{target:{value:"account.deactivated"}});
      await clickSubmit(scoped);
      await waitFor(()=>{
        const history=f.router.state.loaderData["routes/super-admin-monitor-history"] as ScopedData;
        expect(history.filters).toMatchObject({origin:"account-event",kind:"account.deactivated"});
        expect(history.page.entries.filter(row=>row.id===eventId)).toHaveLength(1);
      });
      expect(await visible('[data-history-kind="account.deactivated"]')).toHaveTextContent(eventId);
      await link(events,".super-admin-panel .admin-panel-nav");
      // Scoped History and global History share the form class; only the
      // global form contains the area and monitor selectors.
      const filters=await visible<HTMLFormElement>('form.super-admin-history-filters:has(select[name="area"]):has(select[name="monitor"])');
      fireEvent.change(element('select[name="area"]',filters),{target:{value:"accounts"}});
      fireEvent.change(element('select[name="monitor"]',filters),{target:{value:"accounts.users"}});
      fireEvent.change(element('select[name="origin"]',filters),{target:{value:"account-event"}});
      fireEvent.change(element('select[name="kind"]',filters),{target:{value:"account.deactivated"}});
      await clickSubmit(filters);
      await waitFor(()=>{
        expect(eventData().filters).toMatchObject({area:"accounts",monitorKey:"accounts.users",origin:"account-event",kind:"account.deactivated"});
        expect(eventData().page.entries.filter(row=>row.id===eventId)).toHaveLength(1);
        expect(eventData().page.entries.every(row=>row.kind==="account.deactivated")).toBe(true);
        expectRenderedHistory(".super-admin-timeline > li",eventData().page.entries.map(row=>row.id));
      });
      await f.switchTo("member",path,async()=>{
        const response=await window.fetch("/api/auth/sign-in/email",{method:"POST",
          headers:{"Content-Type":"application/json"},body:JSON.stringify({email:target.identity.email,password:target.credentialPassword})});
        expect(response.status).toBe(401);
      });
      await visible(".profile-card");
      expect(profile().profile.identityKind).toBe("deleted");
      expect(profile().privileged.owner).toBeUndefined();
      expect(document.querySelector("#owner-account,#owner-history,.owner-lifecycle-control")).toBeNull();
      expect(document.body).not.toHaveTextContent(target.identity.email);
      await act(async()=>{await f.router.navigate(root);});
      await visible('.system-state[data-status="403"]');
    }finally{
      try{f.close();}
      finally{for(const [name,descriptor] of descriptors){
        if(descriptor)Object.defineProperty(HTMLDialogElement.prototype,name,descriptor);
        else Reflect.deleteProperty(HTMLDialogElement.prototype,name);
      }}
    }
  },90_000);

  it("round-trips Owner target and filtered History cursors over valid multi-page raw facts",async()=>{
    const f=await mount(events,"owner",false,{},undefined,base=>{
      const topic=base.topics.find(row=>row.id==="preview-review-topic")!;
      const target=base.actorIds.member;
      // Valid raw history and session rows, not manufactured view DTOs.
      // This controller selects Owner, not the member with many live sessions.
      const revisions=Array.from({length:26},(_,i)=>({
        id:"p3-owner-title-history-"+i,kind:"topic-title" as const,contentId:topic.id,
        originalContent:"Earlier synthetic title "+i,sourceLocale:"en",
        createdAt:new Date(topic.createdAt.getTime()+(i+1)*1000)
      }));
      const sessions=Array.from({length:26},(_,i)=>({
        id:"p3-owner-target-session-"+i,userId:target,
        issuedAt:new Date(base.referenceTime.getTime()-(i+1)*1000),
        expiresAt:new Date(base.referenceTime.getTime()+86_400_000)
      }));
      return {...base,domains:{...base.domains,revisions:[...base.domains.revisions,...revisions],
        sessions:[...base.domains.sessions,...sessions]}};
    });
    const topic=f.baseline.topics.find(row=>row.id==="preview-review-topic")!;
    const from=new Date(topic.createdAt.getTime()+1000).toISOString();
    const until=new Date(topic.createdAt.getTime()+27000).toISOString();
    const history=()=>f.router.state.loaderData["routes/super-admin-events"] as EventData;
    const profile=()=>f.router.state.loaderData["routes/profile"] as ProfileData;
    const entryIds=(page:{entries:readonly {id:string}[]})=>page.entries.map(row=>row.id);
    try{
      const form=await visible<HTMLFormElement>("form.super-admin-history-filters");
      fireEvent.change(element('select[name="area"]',form),{target:{value:"forum"}});
      fireEvent.change(element('select[name="monitor"]',form),{target:{value:"forum.content"}});
      fireEvent.change(element('select[name="origin"]',form),{target:{value:"forum-title-revision"}});
      fireEvent.change(element('select[name="kind"]',form),{target:{value:"forum.titleRevisionCreated"}});
      fireEvent.change(element('input[name="from"]',form),{target:{value:from}});
      fireEvent.change(element('input[name="until"]',form),{target:{value:until}});
      await clickSubmit(form);
      await waitFor(()=>expect(history().filters).toMatchObject({area:"forum",monitorKey:"forum.content",
        origin:"forum-title-revision",kind:"forum.titleRevisionCreated"}));
      const first=entryIds(history().page);
      expect(first).toHaveLength(25);
      expect(history().page.next).toBeTruthy();
      const next=await waitFor(()=>{
        expectRenderedHistory(".super-admin-timeline > li",first);
        const link=within(element(".admin-history-paging")).getByRole("link",{name:"Older actions"});
        expect(link).toBeVisible();
        if(!(link instanceof HTMLAnchorElement))throw new Error("Missing Owner History link");
        const query=virtualLinkUrl(link).searchParams;
        expect(query.get("area")).toBe("forum");
        expect(query.get("monitor")).toBe("forum.content");
        expect(query.get("before")).toBe(history().page.next);
        return link;
      });
      const nextVirtual=virtualLinkUrl(next);
      const nextQuery=nextVirtual.searchParams;
      expect(nextQuery.get("area")).toBe("forum");
      expect(nextQuery.get("monitor")).toBe("forum.content");
      expect(nextQuery.get("origin")).toBe("forum-title-revision");
      expect(nextQuery.get("kind")).toBe("forum.titleRevisionCreated");
      expect(new Date(nextQuery.get("from")!).getTime()).toBe(new Date(from).getTime());
      expect(new Date(nextQuery.get("until")!).getTime()).toBe(new Date(until).getTime());
      fireEvent.click(next);
      await waitFor(()=>{
        expect(history().page.entries).toHaveLength(1);
        expectRenderedHistory(".super-admin-timeline > li",entryIds(history().page));
      });
      const second=entryIds(history().page);
      expect(new Set([...first,...second]).size).toBe(26);
      expect(history().page.next).toBeNull();
      fireEvent.click(await waitFor(()=>{
        const link=within(element(".admin-history-paging")).getByRole("link",{name:"Newest actions"});
        expect(link).toBeVisible();return link;
      }));
      await waitFor(()=>{
        expect(entryIds(history().page)).toEqual(first);
        expectRenderedHistory(".super-admin-timeline > li",first);
      });
      const bad=new URL(nextVirtual);
      bad.searchParams.set("kind","forum.postRevisionCreated");
      await act(async()=>{await f.router.navigate(bad.pathname+bad.search);});
      await visible('.system-state[data-status="400"]');

      const target=profilePath(f.baseline.actorIds.member);
      await f.go(target);
      await visible("#owner-sessions");
      await visible("#owner-history");
      const account=()=>{const value=profile().privileged.owner?.account;
        if(!value||value.status!=="ready")throw new Error("Owner account unavailable");
        return value.value;};
      const targetHistory=()=>{const value=profile().privileged.owner?.history;
        if(!value||value.status!=="ready")throw new Error("Owner target history unavailable");
        return value.value;};
      const firstSessions=account().sessions.map(row=>row.id);
      const firstHistory=entryIds(targetHistory());
      expect(firstSessions).toHaveLength(25);
      expect(firstHistory).toHaveLength(25);
      const olderSessions=await visible<HTMLAnchorElement>('#owner-sessions a[href*="sessionsBefore="]');
      fireEvent.click(olderSessions);
      await waitFor(()=>{
        expect(account().sessions).toHaveLength(2);
        expectRenderedHistory("#owner-sessions > ol > li",account().sessions.map(row=>row.id));
      });
      expect(new Set([...firstSessions,...account().sessions.map(row=>row.id)]).size).toBe(27);
      expect(account().nextSessionsCursor).toBeNull();
      const sessionQuery=new URLSearchParams(f.router.state.location.search).get("sessionsBefore");
      expect(sessionQuery).toBeTruthy();
      const olderHistory=await waitFor(()=>{
        const link=element<HTMLAnchorElement>('#owner-history a[href*="historyBefore="]');
        expect(link).toBeVisible();
        const query=virtualLinkUrl(link).searchParams;
        expect(query.get("sessionsBefore")).toBe(sessionQuery);
        expect(query.get("historyBefore")).toBe(targetHistory().next);
        return link;
      });
      fireEvent.click(olderHistory);
      await waitFor(()=>{
        expect(new URLSearchParams(f.router.state.location.search).has("historyBefore")).toBe(true);
        expect(new URLSearchParams(f.router.state.location.search).get("sessionsBefore")).toBe(sessionQuery);
        expect(account().sessions).toHaveLength(2);
        const laterHistory=entryIds(targetHistory());
        expect(laterHistory.length).toBeGreaterThan(0);
        expect(laterHistory.every(id=>!firstHistory.includes(id))).toBe(true);
        expectRenderedHistory("#owner-history > ol > li",laterHistory);
        expectRenderedHistory("#owner-sessions > ol > li",account().sessions.map(row=>row.id));
      });
      await act(async()=>{await f.router.navigate(profilePath(f.baseline.actorIds.moderator)+"?sessionsBefore="+encodeURIComponent(sessionQuery!));});
      await visible('.system-state[data-status="400"]');
    }finally{f.close();}
  },60_000);
});

describe("P3 canonical Auth and mail interactions",()=>{
  type AccountData=Awaited<ReturnType<typeof import("../../routes/settings-account").loader>>["data"];
  const accountPath="/en/settings/account";
  const authMount=(path:string,actor:PreviewActor="guest",mail: P2ScenarioProfile["mail"]="accepted",google:P2GoogleScenario="existing")=>
    mount(path,actor,false,{mail},undefined,undefined,{google});
  function fill(form:HTMLElement,fields:Record<string,string>){
    for(const [key,value] of Object.entries(fields))fireEvent.change(element('input[name='+JSON.stringify(key)+']',form),{target:{value}});
  }
  const session=async(f:Awaited<ReturnType<typeof mount>>)=>(await f.flow.runtime.getSession(new Headers())).session;
  async function signOut(f:Awaited<ReturnType<typeof mount>>){
    fireEvent.click(await visible(".auth-sign-out"));
    await waitFor(async()=>expect(await session(f)).toBeNull());
    await visible('.auth-controls[data-state="guest"]');
  }
  async function signIn(email:string,password:string){
    const form=await visible<HTMLFormElement>("form.credential-form");
    fill(form,{email,password});
    await clickSubmit(form);
  }
  function proof(value:string|undefined){
    if(!value)throw new Error("Expected issued synthetic mail proof");
    return value;
  }

  it("registers from the header, refuses unverified sign-in, resends and explicitly confirms, then returns to the original topic",async()=>{
    const target=topicPath(P0_TOPIC_ID), f=await authMount(target);
    const email="p3-register@preview.invalid",password="Preview-register-2026!";
    try{
      fireEvent.click(await visible("a.auth-sign-up"));
      const form=await visible<HTMLFormElement>("form.credential-form");
      fill(form,{name:"P3 registered member",email,password});
      await clickSubmit(form);
      await visible(".credential-page p[role=status]");
      expect(await session(f)).toBeNull();
      const original=proof(f.flow.runtime.verificationProofFor(email));
      await f.go("/en/sign-in?returnTo="+encodeURIComponent(target));
      await signIn(email,password);
      await visible(".credential-error[role=alert]");
      expect(await session(f)).toBeNull();
      const resend=await visible('a[href*="resend-verification"]');
      fireEvent.click(resend);
      await visible("#resend-heading");
      const resendForm=await visible<HTMLFormElement>("form.credential-form");
      fill(resendForm,{email});
      await clickSubmit(resendForm);
      await visible(".credential-page p[role=status]");
      const latest=proof(f.flow.runtime.verificationProofFor(email));
      expect(latest).not.toBe(original);
      const path=(token:string)=>"/en/verify-email?"+new URLSearchParams({token,returnTo:target});
      await f.go(path(original));
      await visible("#verification-heading");
      await visible(".credential-error[role=alert]");
      expect(browserAddress().read().searchParams.has("token")).toBe(false);
      await f.go("/en");
      await f.go(path(latest));
      const confirm=await visible<HTMLButtonElement>("main.credential-page button.credential-submit");
      expect(browserAddress().read().searchParams.has("token")).toBe(false);
      expect(await session(f)).toBeNull();
      expect(f.flow.runtime.verificationProofFor(email)).toBe(latest);
      fireEvent.click(confirm);
      await waitFor(()=>expect(element("main.credential-page p[role=status]")).toHaveTextContent("Email confirmed."));
      expect(f.flow.runtime.verificationProofFor(email)).toBeUndefined();
      expect(await session(f)).toBeNull();
      expect(document.body).not.toHaveTextContent(latest);
      await f.go("/en/sign-in?returnTo="+encodeURIComponent(target));
      await signIn(email,password);
      await waitFor(()=>expect(f.router.state.location.pathname).toBe(target));
      expect((await session(f))?.user).toMatchObject({email,emailVerified:true});
      await visible('.auth-controls[data-state="signed-in"]');
      await signOut(f);
      await act(async()=>{await f.router.navigate(accountPath);});
      await visible('.system-state[data-status="401"]');
    }finally{f.close();}
  },60_000);

  it.each(["disabled","rejected","unavailable","uncertain"] as const)("keeps the neutral public registration/resend/recovery acknowledgement under %s local mail",async mail=>{
    const f=await authMount("/en/sign-up","guest",mail);
    const email="p3-mail-"+mail+"@preview.invalid";
    try{
      const form=await visible<HTMLFormElement>("form.credential-form");
      fill(form,{name:"Synthetic mail outcome",email,password:"Preview-mail-2026!"});
      await clickSubmit(form);
      await visible(".credential-page p[role=status]");
      expect(await session(f)).toBeNull();
      expect(f.flow.runtime.verificationProofFor(email)).toBeTruthy();
      await f.go("/en/resend-verification");
      const resend=await visible<HTMLFormElement>("form.credential-form");
      fill(resend,{email});
      await clickSubmit(resend);
      await visible(".credential-page p[role=status]");
      await f.go("/en/forgot-password");
      const forgot=await visible<HTMLFormElement>("form.credential-form");
      fill(forgot,{email:f.baseline.users.find(row=>row.identity.id===f.baseline.actorIds.member)!.identity.email});
      await clickSubmit(forgot);
      await visible(".credential-page p[role=status]");
      expect(f.flow.runtime.credentialProofFor(f.baseline.actorIds.member,"password-reset")).toBeTruthy();
      expect(await session(f)).toBeNull();
    }finally{f.close();}
  },30_000);

  it("recovers a verified credential through real forgot/reset controls, consumes proof, and uses only the replacement password",async()=>{
    const f=await authMount("/en/sign-in");
    const member=f.baseline.users.find(row=>row.identity.id===f.baseline.actorIds.member)!;
    const email=member.identity.email,newPassword="P3-recovered-2026!";
    try{
      fireEvent.click(await visible('a[href*="forgot-password"]'));
      await visible("#forgot-password-heading");
      const forgot=await visible<HTMLFormElement>("form.credential-form");
      fill(forgot,{email});
      await clickSubmit(forgot);
      await visible(".credential-page p[role=status]");
      const first=proof(f.flow.runtime.credentialProofFor(member.identity.id,"password-reset"));
      await f.go("/en/sign-in");
      await f.go("/en/forgot-password");
      const again=await visible<HTMLFormElement>("form.credential-form");
      fill(again,{email});
      await clickSubmit(again);
      await visible(".credential-page p[role=status]");
      const latest=proof(f.flow.runtime.credentialProofFor(member.identity.id,"password-reset"));
      expect(latest).not.toBe(first);
      await f.go("/en/reset-password#token="+encodeURIComponent(first));
      const stale=await visible<HTMLFormElement>("form.credential-form");
      expect(browserAddress().read().hash).toBe("");
      fill(stale,{newPassword});
      await clickSubmit(stale);
      await visible("main.credential-page [role=alert]");
      // Reopen the newer mail fragment on the already mounted actual page.
      await f.go("/en/reset-password#token="+encodeURIComponent(latest));
      const reset=await visible<HTMLFormElement>("form.credential-form");
      expect(browserAddress().read().hash).toBe("");
      fill(reset,{newPassword});
      await clickSubmit(reset);
      await visible("main.credential-page [role=status]");
      expect(f.flow.runtime.credentialProofFor(member.identity.id,"password-reset")).toBeUndefined();
      expect(f.flow.runtime.previewSessions().filter(row=>row.userId===member.identity.id)).toHaveLength(0);
      expect(await session(f)).toBeNull();
      await f.go("/en/sign-in");
      await signIn(email,member.credentialPassword!);
      await visible(".credential-error[role=alert]");
      await signIn(email,newPassword);
      await visible('.auth-controls[data-state="signed-in"]');
      expect((await session(f))?.user.id).toBe(member.identity.id);
      await signOut(f);
    }finally{f.close();}
  },60_000);

  it.each(["existing","new-account","provider-denied"] as const)("uses real Google signup control and local provider callback for %s",async google=>{
    const f=await authMount("/en/sign-up","guest","accepted",google);
    try{
      fireEvent.click(await visible(".credential-google"));
      if(google==="provider-denied"){
        await visible(".credential-error[role=alert]");
        expect(await session(f)).toBeNull();
        expect(f.router.state.location.pathname).toBe("/en/sign-up");
      }else{
        await visible('.auth-controls[data-state="signed-in"]');
        const user=(await session(f))?.user;
        expect(user?.id).toBe(google==="existing"?"sample-author":"preview-google-registered");
        expect(f.router.state.location.pathname).toBe("/en");
        await signOut(f);
      }
    }finally{f.close();}
  },30_000);

  it("creates the missing password, confirms both email-change phases and unlinks Google through real own-account forms",async()=>{
    const f=await authMount(accountPath,"owner");
    const account=()=>f.router.state.loaderData["routes/settings-account"] as AccountData;
    const id=f.baseline.ownerUserId,email=f.baseline.users.find(row=>row.identity.id===id)!.identity.email;
    const newEmail="p3-owner-new@preview.invalid",password="P3-created-password!";
    try{
      await visible(".settings-account");
      await waitFor(()=>expect(account()).toMatchObject({accountId:id,hasPassword:false,linkedMethods:["google"]}));
      const create=await visible<HTMLFormElement>('section[aria-labelledby="settings-account-methods"] form');
      await clickSubmit(create);
      await waitFor(()=>expect(element('section[aria-labelledby="settings-account-methods"] [role="status"]')).toHaveTextContent("Check your email."));
      expect(f.flow.runtime.credentialProofFor(id,"password-create")).toBeTruthy();
      const token=proof(f.flow.runtime.credentialProofFor(id,"password-create"));
      await f.go(accountPath+"#token="+encodeURIComponent(token));
      const form=await visible<HTMLFormElement>('section[aria-labelledby="settings-account-methods"] form');
      await waitFor(()=>expect(element('input[name="newPassword"]',form)).toBeEnabled());
      expect(browserAddress().read().hash).toBe("");
      fill(form,{newPassword:password});
      await clickSubmit(form);
      await waitFor(()=>expect(account()).toMatchObject({hasPassword:true,linkedMethods:expect.arrayContaining(["google","password"])}));
      const current=account().sessionId;
      const change=await visible<HTMLFormElement>(".settings-email-form");
      fill(change,{newEmail});
      await clickSubmit(change);
      await waitFor(()=>expect(account().pendingEmailChange?.phase).toBe("old-address"));
      expect(account().email).toBe(email);
      for(const phase of ["old-address","new-address"] as const){
        expect(account().pendingEmailChange?.phase).toBe(phase);
        const token=proof(f.flow.runtime.emailChangeProofFor(id));
        await f.go(accountPath+"#"+new URLSearchParams({purpose:"email-change",token}));
        const confirm=await waitFor(()=>within(element('section[aria-labelledby="account-email-heading"]')).getByRole("button",{name:"Confirm email change"}));
        expect(browserAddress().read().hash).toBe("");
        await waitFor(()=>expect(confirm).toBeEnabled());
        fireEvent.click(confirm);
        await waitFor(()=>expect(account().pendingEmailChange?.phase??null).toBe(phase==="old-address"?"new-address":null));
        expect(account().email).toBe(phase==="old-address"?email:newEmail);
        expect(account().sessionId).toBe(current);
      }
      const emailSection=await visible('section[aria-labelledby="account-email-heading"]');
      await waitFor(()=>expect(emailSection).toHaveTextContent(newEmail));
      const unlink=within(emailSection).getByRole("button",{name:"Disconnect Google"});
      await waitFor(()=>expect(unlink).toBeEnabled());
      fireEvent.click(unlink);
      await waitFor(()=>expect(account().linkedMethods).toEqual(["password"]));
      expect(account().sessionId).toBe(current);
      await signOut(f);
      await f.go("/en/sign-in");
      await signIn(newEmail,password);
      await visible('.auth-controls[data-state="signed-in"]');
      expect((await session(f))?.user.id).toBe(id);
    }finally{f.close();}
  },60_000);

  it("links Google explicitly, changes an existing password and revokes all other sessions without ending the current one",async()=>{
    const f=await authMount(accountPath,"member");
    const account=()=>f.router.state.loaderData["routes/settings-account"] as AccountData;
    const member=f.baseline.users.find(row=>row.identity.id===f.baseline.actorIds.member)!;
    try{
      const link=await visible(".auth-google-link");
      fireEvent.click(link);
      await waitFor(()=>expect(account().linkedMethods).toEqual(expect.arrayContaining(["password","google"])));
      const password=intentForm("change-password");
      const updated="P3-changed-password!";
      fill(password,{currentPassword:member.credentialPassword!,newPassword:updated});
      await clickSubmit(password);
      await waitFor(()=>expect(f.router.state.actionData?.["routes/settings-account"]).toMatchObject({saved:"change-password"}));
      await act(async()=>{
        const response=await window.fetch("/api/auth/sign-in/email",{method:"POST",headers:{"Content-Type":"application/json"},
          body:JSON.stringify({email:member.identity.email,password:updated})});
        expect(response.status).toBe(200);
        await f.router.revalidate();
      });
      const id=(await session(f))!.session.id;
      await waitFor(()=>{
        expect(account().sessionId).toBe(id);
        expect(account().sessions.some(row=>!row.current)).toBe(true);
      });
      await clickSubmit(await visible<HTMLFormElement>(".settings-account-revoke-all"));
      await waitFor(()=>expect(account().sessions).toEqual([expect.objectContaining({id,current:true})]));
      expect(f.flow.runtime.previewSessions().filter(row=>row.userId===member.identity.id).map(row=>row.id)).toEqual([id]);
      expect((await session(f))?.session.id).toBe(id);
    }finally{f.close();}
  },45_000);

  it("honors both closed signup flags on real screens without disabling existing sign-in",async()=>{
    const f=await authMount("/en/settings/forum","owner");
    try{
      const flags=["googleRegistrationEnabled","emailRegistrationEnabled"] as const;
      const form=await f.committed(()=>{
        expect(f.router.state.location.pathname).toBe("/en/settings/forum");
        expect(f.router.state.loaderData["routes/settings-forum"]).toMatchObject({registration:{
          googleRegistrationEnabled:true,emailRegistrationEnabled:true}});
        const current=element<HTMLFormElement>(".settings-registration-form");
        expect(current).toBeVisible();
        for(const name of flags){
          const checkbox=element<HTMLInputElement>('input[name='+JSON.stringify(name)+']',current);
          expect(checkbox).toBeEnabled();
          expect(checkbox).toBeChecked();
        }
        return current;
      });
      const version=Number(element<HTMLInputElement>('input[name="expectedVersion"]',form).value);
      expect(version).toBeGreaterThan(0);
      for(const name of flags){
        const checkbox=element<HTMLInputElement>('input[name='+JSON.stringify(name)+']',form);
        fireEvent.click(checkbox);
        expect(checkbox).not.toBeChecked();
      }
      // Check the actual successful controls before the one real submission.
      const payload=new FormData(form);
      expect([...payload.entries()]).toEqual([["expectedVersion",String(version)]]);
      await clickAndCommitNavigation(f.router,".settings-registration-form button[type=submit]");
      await f.committed(()=>{
        expect(f.router.state.actionData?.["routes/settings-forum"]).toMatchObject({ok:true});
        expect(f.router.state.loaderData["routes/settings-forum"]).toMatchObject({registration:{
          googleRegistrationEnabled:false,emailRegistrationEnabled:false,version:version+1}});
        const saved=element<HTMLFormElement>(".settings-registration-form");
        expect(saved).not.toBe(form);
        expect(form).not.toBeInTheDocument();
        expect(element<HTMLInputElement>('input[name="expectedVersion"]',saved).value).toBe(String(version+1));
        for(const name of flags)expect(element<HTMLInputElement>('input[name='+JSON.stringify(name)+']',saved)).not.toBeChecked();
        expect(element(".settings-registration > [role=status]")).toBeVisible();
      });
      await signOut(f);
      await f.go("/en/sign-up");
      await visible("#credential-heading");
      expect(document.querySelector("form.credential-form,.credential-google")).toBeNull();
      await f.go("/en/sign-in");
      await visible("form.credential-form");
      fireEvent.click(await visible(".credential-google"));
      await visible('.auth-controls[data-state="signed-in"]');
      expect((await session(f))?.user.id).toBe(f.baseline.ownerUserId);
      await signOut(f);
      await f.go("/en/sign-in");
      const member=f.baseline.users.find(row=>row.identity.id===f.baseline.actorIds.member)!;
      await signIn(member.identity.email,member.credentialPassword!);
      await visible('.auth-controls[data-state="signed-in"]');
      expect((await session(f))?.user.id).toBe(member.identity.id);
    }finally{f.close();}
  },45_000);

  it("presents password rate-limit failure without changing the active credential or session",async()=>{
    const f=await authMount(accountPath,"member");
    const member=f.baseline.users.find(row=>row.identity.id===f.baseline.actorIds.member)!;
    try{
      await visible(".settings-account");
      const before=(await session(f))!.session.id;
      // Consume the existing local attempt budget through the real form.
      // No fake action result or alternate UI is supplied.
      for(let attempt=0;attempt<4;attempt++){
        const form=intentForm("change-password");
        fill(form,{currentPassword:"Wrong-preview-password!",newPassword:"Unused-preview-password!"});
        const previous=f.router.state.actionData?.["routes/settings-account"];
        await clickSubmit(form);
        await waitFor(()=>{
          expect(f.router.state.navigation.state).toBe("idle");
          expect(f.router.state.actionData?.["routes/settings-account"]).not.toBe(previous);
          expect(f.router.state.actionData?.["routes/settings-account"]).toMatchObject({
            error:attempt===3?"rate-limited":"invalid-password"
          });
        });
      }
      expect((await session(f))?.session.id).toBe(before);
      expect(await visible(".settings-account > [role=alert]")).toBeVisible();
      await signOut(f);
      await f.go("/en/sign-in");
      await signIn(member.identity.email,member.credentialPassword!);
      await visible('.auth-controls[data-state="signed-in"]');
      expect((await session(f))?.user.id).toBe(member.identity.id);
    }finally{f.close();}
  },45_000);
});

describe("P3 cross-cutting original screens",()=>{
  type TopicData=Awaited<ReturnType<typeof import("../../routes/topic").loader>>["data"];
  type LocaleData=Awaited<ReturnType<typeof import("../../routes/locale-boundary").loader>>;
  const topicData=(f:Awaited<ReturnType<typeof mount>>)=>f.router.state.loaderData["routes/topic"] as TopicData;
  const translation=(f:Awaited<ReturnType<typeof mount>>)=>createTranslationRuntime(
    f.router.state.loaderData["routes/locale-boundary"] as LocaleData);
  const reviewTopic="preview-review-topic",postId="preview-review-post";
  const reviewIn=(locale:string)=>"/"+locale+"/topics/"+reviewTopic;
  const generation=(f:Awaited<ReturnType<typeof mount>>,id:string)=>topicData(f).generationUnits.find(row=>row.contentId===id);
  const longBody="word ".repeat(Math.ceil(MAX_AUTOMATIC_POST_TRANSLATION_SEMANTIC_CHARACTERS/5)+2);
  const longFixture=(base:ReturnType<typeof createP2RawBaseline>)=>({...base,
    posts:base.posts.map(row=>row.id===postId?{...row,body:longBody}:row),
    domains:{...base.domains,revisions:base.domains.revisions.map(row=>row.id==="preview-review-body-revision"?{...row,originalContent:longBody}:row)}
  });

  it("changes EN/RU/HE through the real header, preserves the anchor, discloses the original and round-trips Pages history",async()=>{
    const anchor="#post-"+postId;
    const f=await mount(reviewIn("en")+anchor,"guest",false,{},undefined,undefined,{document:true});
    const path=()=>browserAddress().read().pathname+browserAddress().read().hash;
    try{
      await visible("main.topic-shell");
      expect(document.documentElement.lang).toBe("en");
      expect(document.documentElement.dir).toBe("ltr");
      const switchLocale=async(locale:string)=>{
        const select=await visibleSelect(".language-switcher select");
        fireEvent.change(select,{target:{value:locale}});
        await f.committed(()=>{
          expect(f.router.state.location.pathname).toBe(reviewIn(locale));
          expect(f.router.state.location.hash).toBe(anchor);
          expect(document.documentElement.lang).toBe(locale);
          expect(document.documentElement.dir).toBe(locale==="he"?"rtl":"ltr");
          expect(path()).toBe(reviewIn(locale)+anchor);
          expect(selectElement(".language-switcher select").value).toBe(locale);
          expect(element(".topic-question-heading h1")).toHaveTextContent(
            locale==="ru"?"Обратная связь по проекту":"Feedback on a small project");
          expect(element(".topic-question-heading h1")).toHaveAttribute("lang",locale==="ru"?"ru":"en");
        });
      };
      await switchLocale("ru");
      const title=await visible(".topic-question-heading h1");
      expect(title).toHaveTextContent("Обратная связь по проекту");
      expect(title).toHaveAttribute("lang","ru");
      const original=await openTools(".translation-original");
      expect(element(".translation-original-content",original)).toHaveTextContent("Feedback on a small project");
      expect(element(".translation-original-content",original)).toHaveAttribute("lang","en");
      await switchLocale("he");
      expect(document.documentElement.dir).toBe("rtl");
      await f.committed(()=>expect(element(".topic-question-heading h1")).toHaveAttribute("lang","en"));
      await f.committed(()=>expect(element("#post-"+postId+" .content-translation-body")).toHaveAttribute("dir","ltr"));
      await f.committed(()=>expect(selectElement(".language-switcher select").value).toBe("he"));
      const link=element<HTMLAnchorElement>(".topic-breadcrumb-row a[href]");
      const publicUrl=new URL(link.href);
      expect(publicUrl.pathname).toBe("/preview/");
      expect(publicUrl.searchParams.get("actor")).toBe("guest");
      expect(publicUrl.searchParams.get("path")).toBe("/he");
      await act(async()=>{await f.router.navigate(-1);});
      await f.committed(()=>expect(path()).toBe(reviewIn("ru")+anchor));
      expect(document.documentElement.dir).toBe("ltr");
      await act(async()=>{await f.router.navigate(1);});
      await f.committed(()=>expect(path()).toBe(reviewIn("he")+anchor));
      expect(document.documentElement.dir).toBe("rtl");
      await f.go("/iw/topics/"+reviewTopic);
      expect(f.router.state.location.pathname).toBe(reviewIn("he"));
      await f.go("/xx/topics/"+reviewTopic+"?view=latest");
      expect(f.router.state.location.pathname+f.router.state.location.search).toBe(reviewIn("en")+"?view=latest");
      expect(document.documentElement.dir).toBe("ltr");
    }finally{f.close();}
  },90_000);

  it("renders registry and content-storage fallback through the original route and UI",async()=>{
    const degraded=await mount(reviewIn("he"),"guest",false,{},undefined,undefined,{localization:"registry-unavailable",document:true});
    try{
      await visible("main.topic-shell");
      expect(degraded.router.state.location.pathname).toBe(reviewIn("en"));
      expect(document.querySelector(".language-switcher")).toBeNull();
      expect(document.documentElement.lang).toBe("en");
    }finally{degraded.close();}
    const unavailable=await mount(reviewIn("ru"),"guest",false,{},undefined,undefined,{localization:"content-storage-unavailable"});
    try{
      await visible("main.topic-shell");
      expect(topicData(unavailable).titlePresentation).toMatchObject({selected:"original",fallbackReason:"storage-unavailable"});
      expect(element(".topic-question-heading h1")).toHaveTextContent("Feedback on a small project");
      expect(document.querySelector(".translation-original")).toBeNull();
    }finally{unavailable.close();}
  },30_000);

  it.each(["baseline","generation-unavailable","generation-budget-denied","admission-unavailable"] as const)(
    "submits the actual explicit long-post translation form with %s capability",async localization=>{
      const f=await mount(reviewIn("ru"),"member",false,{},undefined,longFixture,{localization});
      try{
        const post=await visible("#post-"+postId);
        const form=await waitFor(()=>intentForm("generateExplicitPostBodyTranslation",post,{postId}));
        expect(generation(f,postId)).toMatchObject({state:"idle",explicitRequired:true,automatic:false});
        await clickSubmit(form);
        if(localization==="baseline"){
          // First observe the real explicit action's queued feedback (or its
          // already refreshed pending snapshot), then the exact fresh loader
          // unit and current rendered status together.
          await waitFor(()=>expect(element(".message-generation-status",element("#post-"+postId))).toHaveTextContent(translation(f).t("translationPending")),{timeout:10_000});
          await waitFor(()=>{
            expect(generation(f,postId)).toMatchObject({state:"pending"});
            expect(f.router.state.navigation.state).toBe("idle");
            expect(f.router.state.revalidation).toBe("idle");
            expect(element(".message-generation-status",element("#post-"+postId))).toHaveTextContent(translation(f).t("translationPending"));
          },{timeout:10_000});
        }else{
          await waitFor(()=>{
            const currentPost=element("#post-"+postId);
            expect(element(".message-generation-status",currentPost)).toHaveTextContent(
              localization==="generation-budget-denied"?translation(f).t("translationRetryAfter",{seconds:60}):translation(f).t("translationUnavailable"));
            expect(generation(f,postId)?.state).toBe("idle");
            expect(element("button[type=submit]",intentForm("generateExplicitPostBodyTranslation",currentPost,{postId}))).toBeEnabled();
          },{timeout:10_000});
        }
        expect(topicData(f).postPresentations.find(row=>row.contentId===postId)?.selected).toBe("original");
      }finally{f.close();}
    },45_000);

  it("queues short translations through the real mounted automatic manager without manufacturing a completed translation",async()=>{
    const f=await mount(reviewIn("ru"),"member",false,{},undefined,undefined,{localization:"baseline"});
    try{
      await visible("main.topic-shell");
      await waitFor(()=>expect(generation(f,postId)?.state).toBe("pending"),{timeout:10_000});
      expect(topicData(f).titlePresentation.selected).toBe("translation");
      expect(topicData(f).postPresentations.find(row=>row.contentId===postId)?.selected).toBe("original");
      await waitFor(()=>expect(element("#post-"+postId+" .message-generation-status")).toHaveTextContent(translation(f).t("translationPending")));
    }finally{f.close();}
  },30_000);

  it.each(["baseline","bucket-unavailable"] as const)("clicks guarded evidence controls on both original Complaint screens (%s)",async scenario=>{
    const f=await mount("/en/attention/complaints/preview-case-resolved/review","owner",false,
      scenario==="baseline"?{}:{attachments:scenario},undefined,undefined,{downloads:true});
    const asset=f.baseline.attachments[0]!;
    try{
      for(const path of ["/en/attention/complaints/preview-case-resolved/review",
        "/en/attention/complaints/preview-case-resolved/appeals/preview-case-appeal"]){
        await f.go(path);
        const button=await visible<HTMLButtonElement>(".virtual-resource-download");
        const previous=f.downloaded.length;
        expect(button).toHaveTextContent(asset.fileName);
        fireEvent.click(button);
        await waitFor(()=>expect(button).toBeEnabled());
        if(scenario==="baseline"){
          await waitFor(()=>expect(f.downloaded).toHaveLength(previous+1));
          expect(f.downloaded[previous]!.blob.type).toBe("application/octet-stream");
          expect(f.downloaded[previous]!.blob.size).toBe(asset.byteSize);
          expect(f.save).toHaveBeenLastCalledWith(f.downloaded[previous]!.url,asset.fileName);
        }else{
          await waitFor(()=>expect(button.parentElement?.querySelector('[role="alert"]')).toBeVisible());
          expect(f.downloaded).toHaveLength(0);
          expect(f.save).not.toHaveBeenCalled();
        }
      }
    }finally{f.close();}
    expect(f.revoked).toHaveBeenCalledTimes(scenario==="baseline"?2:0);
  },45_000);

  it("resets transient publication and actor state by disposing and opening a new controller at the same deep link",async()=>{
    const first=await mount(topicPath(P0_TOPIC_ID),"member",false,{},undefined,undefined,{});
    let postedId:string;
    try{
      const reply=await visible<HTMLFormElement>("form.topic-reply-form");
      advanced(reply);
      source(reply,"reply-body","Transient P3 reset proof");
      await pressSubmit(reply,"Post reply");
      await waitFor(()=>expect(first.currentTopic().posts).toHaveLength(2));
      postedId=first.currentTopic().posts[1]!.id;
      expect(first.router.state.location.hash).toBe("#post-"+postedId);
      expect(browserAddress().read().hash).toBe("#post-"+postedId);
    }finally{first.close();}
    const fresh=await mount(topicPath(P0_TOPIC_ID)+"#post-"+postedId,"inactive",false,{},undefined,undefined,{});
    try{
      await visible("main.topic-shell");
      expect(fresh.currentTopic().posts).toHaveLength(1);
      expect(document.getElementById("post-"+postedId)).toBeNull();
      expect((await fresh.flow.runtime.getSession(new Headers())).session).toBeNull();
      expect(document.querySelector("form.topic-reply-form")).toBeNull();
      await act(async()=>{await fresh.router.navigate("/en/settings/account");});
      await visible('.system-state[data-status="401"]');
    }finally{fresh.close();}
  },45_000);

  it("retains the real reply target, focus and mobile menu state across cancel/resume",async()=>{
    const f=await mount(topicPath(P0_TOPIC_ID),"member");
    try{
      const reply=await visible<HTMLFormElement>("form.topic-reply-form");
      advanced(reply);
      const textarea=element<HTMLTextAreaElement>("#reply-body",reply);
      fireEvent.click(within(reply).getByRole("button",{name:"Cancel"}));
      const resume=await visible<HTMLButtonElement>(".forum-composer-resume");
      expect(resume).toHaveFocus();
      expect(reply).not.toBeVisible();
      fireEvent.click(resume);
      await waitFor(()=>expect(reply).toBeVisible());
      expect(textarea).toHaveFocus();
      const first=element("#post-p0-first-post");
      const toggle=element<HTMLButtonElement>(".topic-message-mobile-actions-toggle",first);
      expect(toggle).toHaveAttribute("aria-expanded","false");
      // jsdom exercises the real responsive branch's event handlers; actual
      // viewport visibility and native keyboard traversal belong to P4.
      fireEvent.click(toggle);
      expect(toggle).toHaveAttribute("aria-expanded","true");
      const menu=element(".topic-message-mobile-actions-menu",first);
      const target=Array.from(menu.querySelectorAll("button")).find(button=>button.textContent==="Reply");
      if(!target)throw new Error("Missing mobile reply action");
      fireEvent.click(target);
      expect(element<HTMLInputElement>('input[name="parentPostId"]',reply).value).toBe("p0-first-post");
      expect(textarea).toHaveFocus();
      fireEvent.click(within(reply).getByRole("button",{name:"Reply to topic instead"}));
      expect(reply.querySelector('input[name="parentPostId"]')).toBeNull();
      expect(textarea).toHaveFocus();
      if(toggle.getAttribute("aria-expanded")==="true")fireEvent.click(toggle);
      expect(toggle).toHaveAttribute("aria-expanded","false");
      expect(first.querySelector(".topic-message-mobile-actions-menu")).toBeNull();
    }finally{f.close();}
  },30_000);

  it.each(["bucket-unavailable","storage-unavailable"] as const)("shows the original attachment failure rather than a successful image or draft (%s)",async attachments=>{
    const f=await mount(topicPath(P0_TOPIC_ID),"member",false,{attachments});
    try{
      const existing=await visible(".topic-message-attachments .forum-attachment-display");
      expect(existing.querySelector("a,img")).toBeNull();
      expect(element('[role="status"]',existing)).toHaveTextContent("Attachment storage is temporarily unavailable.");
      const reply=await visible<HTMLFormElement>("form.topic-reply-form");
      advanced(reply);
      const input=element<HTMLInputElement>('input[type="file"]',reply);
      await waitFor(()=>expect(input).toBeEnabled());
      fireEvent.change(input,{target:{files:[new NativeFile(["P3 outage"],"outage.txt",{type:"text/plain"})]}});
      const error=await visible(".markdown-editor-attachment.is-error");
      expect(error).toHaveTextContent("Attachment storage is temporarily unavailable.");
      expect(submit(reply,"Post reply")).toBeDisabled();
      fireEvent.click(within(error).getByRole("button",{name:"Remove"}));
      await waitFor(()=>expect(reply.querySelector(".markdown-editor-attachment.is-error")).toBeNull());
      source(reply,"reply-body","P3 text remains usable during attachment outage");
      await pressSubmit(reply,"Post reply");
      await waitFor(()=>expect(f.currentTopic().posts).toHaveLength(2));
    }finally{f.close();}
  },30_000);

  it.each(["generation-disabled","generation-status-unavailable"] as const)("renders the actual disabled/unavailable generation presentation (%s)",async localization=>{
    const f=await mount(reviewIn("ru"),"member",false,{},undefined,longFixture,{localization});
    try{
      const post=await visible("#post-"+postId);
      expect(post.querySelector('input[name="intent"][value="generateExplicitPostBodyTranslation"]')).toBeNull();
      if(localization==="generation-disabled"){
        expect(topicData(f).generationUnits).toEqual([]);
        expect(post.querySelector(".message-generation-status")).toBeNull();
      }else{
        expect(generation(f,postId)).toMatchObject({state:"unavailable",automatic:false,explicitRequired:false});
        expect(element(".message-generation-status",post)).toHaveTextContent(translation(f).t("translationUnavailable"));
      }
      expect(topicData(f).postPresentations.find(row=>row.contentId===postId)?.selected).toBe("original");
    }finally{f.close();}
  },30_000);
});

describe("P3 own profile and personal filter controls",()=>{
  it("cancels and validates the original profile editor, saves a valid draft and rereads the public profile",async()=>{
    const f=await mount("/en/users/p0-preview-user","member");
    const path="/en/users/"+f.baseline.actorIds.member;
    type ProfileData=Awaited<ReturnType<typeof import("../../routes/profile").loader>>["data"];
    const data=()=>f.router.state.loaderData["routes/profile"] as ProfileData;
    try{
      await visible(".profile-about");
      const original=data().profile.bio;
      const edit=async()=>{
        fireEvent.click(await visible('a.profile-button[href="'+path+'?edit=1"]'));
        return visible<HTMLFormElement>("form.profile-form");
      };
      let form=await edit();
      fireEvent.change(element("#profile-bio",form),{target:{value:"Discarded P3 biography"}});
      fireEvent.click(element('a[href="'+path+'"]',form));
      await waitFor(()=>expect(document.querySelector("form.profile-form")).toBeNull());
      expect(data().profile.bio).toBe(original);
      expect(await visible(".profile-about")).not.toHaveTextContent("Discarded P3 biography");
      form=await edit();
      const tooLong="x".repeat(501);
      fireEvent.change(element("#profile-bio",form),{target:{value:tooLong}});
      fireEvent.change(element("#profile-github",form),{target:{value:"https://github.com/preview-profile"}});
      fireEvent.change(element("#profile-website",form),{target:{value:"https://example.invalid"}});
      await clickSubmit(form);
      await visible(".profile-feedback.is-error");
      expect(f.router.state.actionData?.["routes/profile"]).toMatchObject({error:"invalid",draft:{bio:tooLong}});
      expect(data().profile.bio).toBe(original);
      form=await visible<HTMLFormElement>("form.profile-form");
      expect(element("#profile-bio",form)).toHaveValue(tooLong);
      const bio="P3 public biography";
      fireEvent.change(element("#profile-bio",form),{target:{value:bio}});
      await clickSubmit(form);
      await waitFor(()=>{
        expect(f.router.state.location.pathname+f.router.state.location.search).toBe(path+"?saved=1");
        expect(data().profile).toMatchObject({bio,githubUrl:"https://github.com/preview-profile",websiteUrl:"https://example.invalid/"});
      });
      await visible(".profile-feedback[role=status]");
      expect(await visible(".profile-bio")).toHaveTextContent(bio);
      expect(element('.profile-links a[href="https://github.com/preview-profile"]')).toHaveAttribute("rel","nofollow ugc noreferrer");
      await f.go(path);
      expect(await visible(".profile-bio")).toHaveTextContent(bio);
      await f.go("/en/users/"+f.baseline.actorIds.moderator);
      expect(document.querySelector("a.profile-button,form.profile-form")).toBeNull();
    }finally{f.close();}
  },30_000);

  it("blocks a user from the actual profile, then removes the block in the Filters user list",async()=>{
    const f=await mount("/en/users/preview-moderator","member");
    const actor=f.baseline.actorIds.member,target=f.baseline.actorIds.moderator;
    try{
      await f.go("/en/users/"+target);
      await visible("main.profile-shell #profile-name");
      const blockForm=await f.committed(()=>intentForm("setUserBlock",element("main.profile-shell")));
      const block=element<HTMLButtonElement>("button[type=submit]",blockForm);
      expect(block).toHaveAttribute("aria-pressed","false");
      fireEvent.click(block);
      await f.committed(()=>expect(element("main.profile-shell .personal-filter-control button[type=submit]")).toHaveAttribute("aria-pressed","true"));
      expect(await f.read(reader=>reader.readUserBlock(actor,target))).toBe(true);
      await f.go("/en/filters?tab=users");
      const link=await visible('.bookmarks-topic-link[href="/en/users/'+target+'"]');
      const item=link.closest("li");
      if(!item)throw new Error("Missing blocked user list entry");
      const button=element<HTMLButtonElement>("button[type=submit]",item);
      fireEvent.click(button);
      await f.committed(()=>expect(document.querySelector('.bookmarks-topic-link[href="/en/users/'+target+'"]')).toBeNull());
      expect(await f.read(reader=>reader.readUserBlock(actor,target))).toBe(false);
    }finally{f.close();}
  },45_000);
});

describe("P3 Help discovery controls",()=>{
  const base="/en/categories/help-solutions";
  const openId="preview-help-open",solvedId="preview-help-solved";
  type CategoryData=Awaited<ReturnType<typeof import("../../routes/category").loader>>["data"];
  function help(f:Awaited<ReturnType<typeof mount>>){
    const data=f.router.state.loaderData["routes/category"] as CategoryData;
    if(data.kind!=="help-solutions")throw new Error("Expected Help loader");
    return data;
  }
  it("follows all seven real Help modes, applies all four filters and resets them",async()=>{
    const f=await mount(base,"member");
    const expectQuestions=(ids:readonly string[])=>{
      expect(Array.from(document.querySelectorAll<HTMLAnchorElement>("a.help-question-card")).map(link=>link.getAttribute("href")).sort()).toEqual(ids.map(topicPath).sort());
    };
    try{
      await visible(".help-solutions-page");
      const expected=[
        ["open",[openId]],
        ["help",[]],
        ["active",[solvedId]],
        ["solutions",[solvedId]],
        ["for-me",[]],
        ["mine",[openId]],
        ["all",[openId,solvedId]],
      ] as const;
      for(const [mode,ids] of expected){
        const path=mode==="all"?base:base+"?mode="+mode;
        fireEvent.click(await visible('.help-solutions-modes a[href='+JSON.stringify(path)+']'));
        await waitFor(()=>{
          expect(help(f).mode).toBe(mode);
          expect(help(f).page.questions.map(row=>row.id).sort()).toEqual([...ids].sort());
          expect(element('.help-solutions-modes a[href='+JSON.stringify(path)+']')).toHaveAttribute("aria-current","page");
          expectQuestions(ids);
        });
      }
      const filter=await visible<HTMLFormElement>("form.help-solutions-filters");
      expect(element('select[name="solution"]',filter).querySelector('option[value="needs-review"]')).toBeNull();
      const apply={solution:"open",answers:"none",quality:"normal",relation:"standalone"};
      for(const [name,value] of Object.entries(apply))fireEvent.change(element('select[name='+JSON.stringify(name)+']',filter),{target:{value}});
      await clickSubmit(filter);
      await waitFor(()=>{
        expect(help(f).filters).toEqual(apply);
        expect(help(f).page.questions.map(row=>row.id)).toEqual([openId]);
        expectQuestions([openId]);
      });
      fireEvent.click(await visible('.help-solutions-filter-actions a[href="'+base+'"]'));
      await waitFor(()=>{
        expect(help(f).filters).toEqual({});
        expect(help(f).page.questions.map(row=>row.id).sort()).toEqual([openId,solvedId].sort());
        expectQuestions([openId,solvedId]);
      });
      fireEvent.click(await visible(".help-solutions-ask-toggle"));
      await visible("#help-question-create-form");
      fireEvent.click(await visible('#help-question-create-form [data-editor-cancel]'));
      await waitFor(()=>expect(document.querySelector("#help-question-create-form")).toBeNull());
      await act(async()=>{await f.router.navigate(base+"?solution=needs-review");});
      await visible('.system-state[data-status="403"]');
    }finally{f.close();}
    const guest=await mount(base,"guest");
    try{
      await visible(".help-solutions-page");
      for(const mode of ["mine","for-me","help"]){
        expect(document.querySelector('.help-solutions-modes a[href="'+base+'?mode='+mode+'"]')).toBeNull();
        await act(async()=>{await guest.router.navigate(base+"?mode="+mode);});
        await visible('.system-state[data-status="401"]');
        await guest.go(base);
        await visible(".help-solutions-page");
      }
    }finally{guest.close();}
  },45_000);
});

describe("P3 positive pagination through actual list controls",()=>{
  type Baseline=ReturnType<typeof createP2RawBaseline>;
  type Mounted=Awaited<ReturnType<typeof mount>>;
  const suffix=(index:number)=>String(index).padStart(3,"0");
  // All added records have unique identities, current revisions and legitimate
  // post/notification relationships. No per-page loader data is fabricated.
  function pagingBaseline(base:Baseline):Baseline{
    const member=base.actorIds.member,moderator=base.actorIds.moderator;
    const template=base.users.find(row=>row.identity.id===moderator)!;
    const original=base.topics.find(row=>row.id===P0_TOPIC_ID)!;
    const users:Baseline["users"][number][]=[],topics:Baseline["topics"][number][]=[];
    const posts:Baseline["posts"][number][]=[],revisions:Baseline["domains"]["revisions"][number][]=[];
    const notifications:Baseline["domains"]["notifications"][number][]=[];
    const at=new Date(base.referenceTime.getTime()-3600_000);
    for(let index=0;index<51;index++){
      const key=suffix(index),userId="p3-paging-user-"+key,topicId="p3-paging-topic-"+key;
      const firstId=topicId+"-first",replyId=topicId+"-reply";
      users.push({...template,identity:{...template.identity,id:userId,name:"P3 paging user "+key,email:userId+"@preview.invalid"},
        state:{status:"active",userId}});
      const title="P3 paging topic "+key;
      topics.push({...original,id:topicId,authorId:member,titleRevisionId:topicId+"-title",
        title,createdAt:at});
      const first:Baseline["posts"][number]={id:firstId,topicId,authorId:member,parentPostId:null,
        visibilityVersion:0,bodyRevisionId:firstId+"-body",body:"P3 question "+key,
        sourceLocale:"en",createdAt:at,solutionModerationStatus:null,solutionOutdatedReason:null,solutionOutdatedReasonKind:null};
      const reply:Baseline["posts"][number]={...first,id:replyId,authorId:moderator,parentPostId:firstId,
        bodyRevisionId:replyId+"-body",body:"P3 answer "+key,createdAt:new Date(at.getTime()+1)};
      posts.push(first,reply);
      revisions.push({id:topicId+"-title",kind:"topic-title",contentId:topicId,originalContent:title,sourceLocale:"en",createdAt:at},
        ...[first,reply].map(post=>({id:post.bodyRevisionId,kind:"post-body" as const,contentId:post.id,
          originalContent:post.body,sourceLocale:post.sourceLocale,createdAt:post.createdAt})));
      notifications.push({id:"p3-paging-notice-"+key,recipientId:member,actorId:moderator,kind:"reply",
        topicId,postId:replyId,caseId:null,createdAt:reply.createdAt,readAt:null});
    }
    return {...base,users:[...base.users,...users],
      sections:[...base.sections,...Array.from({length:26},(_,index)=>({
        id:"p3-paging-section-"+suffix(index),categoryId:"sample-category",name:"P3 paging section "+suffix(index)
      }))],
      assignments:[...base.assignments,...users.map(row=>({userId:row.identity.id,roleId:"user" as const}))],
      topics:[...base.topics,...topics],posts:[...base.posts,...posts],
      bookmarks:[...base.bookmarks,...topics.map(row=>({userId:member,topicId:row.id,savedAt:at}))],
      mutes:[...base.mutes,...topics.map(row=>({userId:member,topicId:row.id}))],
      blocks:[...base.blocks,...users.map(row=>({userId:member,blockedUserId:row.identity.id}))],
      domains:{...base.domains,revisions:[...base.domains.revisions,...revisions],
        notifications:[...base.domains.notifications,...notifications]}};
  }
  async function follow(f:Mounted,selector:string){
    const link=await visible<HTMLAnchorElement>(selector);
    const href=link.getAttribute("href")!;
    const target=new URL(href,origin+f.router.state.location.pathname);
    fireEvent.click(link);
    await waitFor(()=>{
      expect(f.router.state.navigation.state).toBe("idle");
      expect(f.router.state.location.pathname+f.router.state.location.search).toBe(target.pathname+target.search);
      expect(f.router.state.errors).toBeNull();
    });
  }
  async function renderedPaths(selector:string,paths:readonly string[]){
    await waitFor(()=>expect(Array.from(document.querySelectorAll<HTMLAnchorElement>(selector)).map(link=>link.getAttribute("href"))).toEqual(paths),{timeout:10_000});
  }
  async function assertTwoPages(f:Mounted,base:string,paging:string,olderSelector:string,
    read:()=>{ids:string[];next:unknown},total:number){
    await f.go(base);
    const first=read();
    expect(first.ids).toHaveLength(50);
    expect(first.next).toBeTruthy();
    const prefix=base.includes("tab=users")?"/en/users/":"/en/topics/";
    const rendered=(ids:string[])=>renderedPaths(".bookmarks-list-row a.bookmarks-topic-link",ids.map(id=>prefix+encodeURIComponent(id)));
    await rendered(first.ids);
    await follow(f,paging+" "+olderSelector);
    const second=read();
    expect(second.ids).toHaveLength(total-50);
    expect(second.next).toBeNull();
    expect(new Set([...first.ids,...second.ids]).size).toBe(total);
    await rendered(second.ids);
    await follow(f,paging+' a[href='+JSON.stringify(base)+']');
    expect(read().ids).toEqual(first.ids);
    await rendered(first.ids);
  }
  it("pages saved topics and both filter tabs without duplicate rows, and removes a second-page entry",async()=>{
    const f=await mount("/en/bookmarks","member",false,{},undefined,pagingBaseline);
    type Bookmarks=Awaited<ReturnType<typeof import("../../routes/bookmarks").loader>>;
    type Filters=Awaited<ReturnType<typeof import("../../routes/filters").loader>>["data"];
    const bookmarks=()=>f.router.state.loaderData["routes/bookmarks"] as Bookmarks;
    const filters=()=>f.router.state.loaderData["routes/filters"] as Filters;
    try{
      await assertTwoPages(f,"/en/bookmarks",".bookmarks-pagination",'a[href*="beforeSavedAt="]',
        ()=>({ids:bookmarks().items.map(row=>row.id),next:bookmarks().next}),52);
      await assertTwoPages(f,"/en/filters",".bookmarks-pagination",'a[href*="beforeCreatedAt="]',
        ()=>({ids:filters().items.map(row=>row.id),next:filters().next}),51);
      await follow(f,'.bookmarks-pagination a[href="/en/filters?tab=users"]');
      await assertTwoPages(f,"/en/filters?tab=users",".bookmarks-pagination",'a[href*="beforeCreatedAt="]',
        ()=>({ids:filters().items.map(row=>row.id),next:filters().next}),52);
      await follow(f,'.bookmarks-pagination a[href*="beforeCreatedAt="]');
      const target=filters().items[0]!.id;
      const row=await visible<HTMLAnchorElement>('.bookmarks-list-row a[href="/en/users/'+target+'"]');
      await clickSubmit(element("form",row.closest("li")!));
      await f.committed(()=>{
        expect(filters().items.map(item=>item.id)).not.toContain(target);
        expect(document.querySelector('.bookmarks-list-row a[href="/en/users/'+target+'"]')).toBeNull();
      });
      expect(await f.read(reader=>reader.readUserBlock(f.baseline.actorIds.member,target))).toBe(false);
      await act(async()=>{await f.router.navigate("/en/bookmarks?beforeSavedAt=invalid");});
      await visible('.system-state[data-status="400"]');
      await act(async()=>{await f.router.navigate("/en/filters?tab=users&beforeTargetId=broken");});
      await visible('.system-state[data-status="400"]');
    }finally{f.close();}
  },60_000);

  it("opens the actual older notification page and marks its selected notification read at the canonical anchor",async()=>{
    const f=await mount("/en/notifications","member",false,{},undefined,pagingBaseline);
    const data=()=>f.router.state.loaderData["routes/notifications"] as NotificationsData;
    try{
      await visible(".notifications-list");
      const first=data().notifications.map(row=>row.id);
      expect(first).toHaveLength(50);
      expect(data()).toMatchObject({page:0,total:52,hasMore:true});
      const rendered=(ids:string[])=>waitFor(()=>expect(Array.from(document.querySelectorAll<HTMLInputElement>('.notifications-list input[name="notificationId"]')).map(input=>input.value)).toEqual(ids),{timeout:10_000});
      await rendered(first);
      await follow(f,'.attention-case-pagination a[href*="page=1"]');
      expect(data()).toMatchObject({page:1,total:52,hasMore:false});
      const older=data().notifications;
      expect(older).toHaveLength(2);
      expect(new Set([...first,...older.map(row=>row.id)]).size).toBe(52);
      await rendered(older.map(row=>row.id));
      await follow(f,'.attention-case-pagination a[href*="page=0"]');
      expect(data().notifications.map(row=>row.id)).toEqual(first);
      await rendered(first);
      await follow(f,'.attention-case-pagination a[href*="page=1"]');
      const target=data().notifications[0]!;
      const form=await waitFor(()=>intentForm("open",document,{notificationId:target.id}));
      await clickSubmit(form);
      await waitFor(()=>{
        expect(f.router.state.location.pathname).toBe(topicPath(target.topicId!));
        expect(f.router.state.location.hash).toBe("#post-"+target.postId);
      });
      await visible("#post-"+target.postId);
      const read=(await f.read(reader=>reader.readNotifications(f.baseline.actorIds.member,1))).items.find(row=>row.id===target.id);
      expect(read?.readAt).toBeInstanceOf(Date);
    }finally{f.close();}
  },30_000);

  it("pages matching Admin users and topics, and pages real category creation History",async()=>{
    const f=await mount("/en/admin/users","owner",false,{},undefined,pagingBaseline);
    type Users=Awaited<ReturnType<typeof import("../../routes/admin-users").loader>>["data"];
    type Forum=Awaited<ReturnType<typeof import("../../routes/admin-forum").loader>>["data"];
    const users=()=>f.router.state.loaderData["routes/admin-users"] as Users;
    const section=()=>f.router.state.loaderData["routes/admin-section"] as SectionData;
    const forum=()=>f.router.state.loaderData["routes/admin-forum"] as Forum;
    const history=()=>f.router.state.loaderData["routes/admin-history"] as HistoryData;
    async function search(value:string){
      const form=await visible<HTMLFormElement>("form.admin-forum-search");
      fireEvent.change(element('input[name="q"]',form),{target:{value}});
      await clickSubmit(form);
      await f.committed(()=>{
        expect(new URLSearchParams(f.router.state.location.search).get("q")).toBe(value);
        expect(element('form.admin-forum-search input[name="q"]')).toHaveValue(value);
      });
    }
    async function adminPages(read:()=>{items:readonly {id:string}[];total:number;next:string|null},base:string,total:number,prefix:string){
      const rendered=(ids:string[])=>renderedPaths(".admin-forum-objects > li > :is(h3,h4) > a",ids.map(id=>prefix+encodeURIComponent(id)));
      const first=read().items.map(row=>row.id);
      expect(first).toHaveLength(25);
      expect(read().total).toBe(total);
      await rendered(first);
      const seen=[...first];
      while(seen.length<total){
        expect(read().next).toBeTruthy();
        await follow(f,'.admin-forum-paging a[href*="after="]');
        expect(read().total).toBe(total);
        const current=read().items.map(row=>row.id);
        expect(current).toHaveLength(Math.min(total-seen.length,25));
        await rendered(current);
        seen.push(...current);
      }
      expect(new Set(seen).size).toBe(total);
      expect(read().next).toBeNull();
      await follow(f,'.admin-forum-paging a[href='+JSON.stringify(base)+']');
      expect(read().items.map(row=>row.id)).toEqual(first);
      await rendered(first);
    }
    try{
      await search("P3 paging user");
      await adminPages(()=>users().page,"/en/admin/users?q=P3+paging+user",51,"/en/users/");
      const selectedUser=users().page.items[0]!.id;
      await follow(f,'.admin-forum-objects h3 a[href="/en/users/'+selectedUser+'"]');
      await visible("#profile-name");
      await f.go("/en/admin/forum/categories/sample-category");
      await search("P3 paging section");
      await adminPages(()=> (f.router.state.loaderData["routes/admin-category"] as CategoryData).sections,
        "/en/admin/forum/categories/sample-category?q=P3+paging+section",26,"/en/admin/forum/sections/");
      await f.go("/en/admin/forum/sections/sample-section");
      await search("P3 paging topic");
      await adminPages(()=>section().topics,"/en/admin/forum/sections/sample-section?q=P3+paging+topic",51,"/en/admin/forum/topics/");

      // Record the baseline History through its actual loader; it need not be empty.
      await f.go("/en/admin/history");
      const baselineEvents=[...history().page.events];
      while(history().page.next){
        const cursor=history().page.next!;
        await f.go(historyPagePath("en",cursor));
        const page=history().page.events;
        expect(page.length).toBeGreaterThan(0);
        expect(page.every(row=>!baselineEvents.some(previous=>previous.id===row.id))).toBe(true);
        baselineEvents.push(...page);
      }
      // Seed the History through the actual action and capability rather than
      // inventing persisted audit records or mocking loader responses.
      const {action}=await import("../../routes/admin-forum");
      for(let i=0;i<26;i++){
        const request=new Request(origin+"/en/admin/forum",{method:"POST",headers:{Origin:origin,
          "Content-Type":"application/x-www-form-urlencoded"},body:new URLSearchParams({
          intent:"createCategory",editorActorId:f.baseline.ownerUserId,
          expectedStructureVersion:String(i),name:"P3 paging category "+suffix(i)
        })});
        const result=await f.flow.runRequest(request,async({context})=>action({request,context}));
        expect(result.data).toMatchObject({ok:true,changed:true,structureVersion:String(i+1)});
      }
      await f.go("/en/admin/forum");
      await search("P3 paging category");
      await adminPages(()=>forum().page,"/en/admin/forum?q=P3+paging+category",26,"/en/admin/forum/categories/");
      await f.go("/en/admin/history");
      await visible(".admin-history-events");
      const first=history().page.events.map(row=>row.id);
      expect(first).toHaveLength(25);
      const all=[...history().page.events];
      const total=26+baselineEvents.length;
      while(all.length<total){
        const cursor=history().page.next;
        expect(cursor).not.toBeNull();
        await follow(f,'.admin-history-paging a[href='+JSON.stringify(historyPagePath("en",cursor))+']');
        const page=history().page.events;
        expect(page).toHaveLength(Math.min(total-all.length,25));
        expect(page.every(row=>!all.some(previous=>previous.id===row.id))).toBe(true);
        all.push(...page);
      }
      expect(all).toHaveLength(total);
      expect(new Set(all.map(row=>row.id)).size).toBe(total);
      expect(all.slice(0,26).map(row=>({action:row.change.action,targetLabel:row.change.targetLabel})))
        .toEqual(Array.from({length:26},(_,i)=>({action:"category.created",targetLabel:"P3 paging category "+suffix(25-i)})));
      expect(all.slice(26).map(row=>row.id)).toEqual(baselineEvents.map(row=>row.id));
      expect(history().page.next).toBeNull();
      await follow(f,'.admin-history-paging a[href="/en/admin/history"]');
      expect(history().page.events.map(row=>row.id)).toEqual(first);
    }finally{f.close();}
  },90_000);
});

describe("P3 real permalink, selected quote and editor commands",()=>{
  it("copies the permanent preview address, shows clipboard failure and quotes only the selected message text",async()=>{
    const f=await mount(topicPath(P0_TOPIC_ID),"member",false,{},undefined,undefined,{});
    const prior=Object.getOwnPropertyDescriptor(navigator,"clipboard");
    const writeText=vi.fn<(text:string)=>Promise<void>>().mockResolvedValue(undefined);
    Object.defineProperty(navigator,"clipboard",{configurable:true,value:{writeText}});
    try{
      const post=await visible("#post-p0-first-post");
      const desktop=element(".topic-message-desktop-actions",post);
      const copy=element<HTMLButtonElement>(".topic-message-copy-link",desktop);
      fireEvent.click(copy);
      await waitFor(()=>expect(element(".message-link-status",desktop)).toHaveTextContent("Copied"));
      const expected=topicPath(P0_TOPIC_ID)+"#post-p0-first-post";
      const address=new URL(writeText.mock.calls[0]![0]);
      expect(address.origin).toBe(origin);
      expect(address.pathname).toBe("/preview/");
      expect(address.searchParams.get("path")).toBe(expected);
      expect(address.searchParams.get("actor")).toBe("member");
      writeText.mockRejectedValueOnce(new Error("Clipboard denied"));
      fireEvent.click(copy);
      await waitFor(()=>expect(element(".message-link-status.is-error",desktop)).toHaveTextContent("Could not copy link."));
      const reply=await visible<HTMLFormElement>("form.topic-reply-form");
      advanced(reply);
      const quote=within(desktop).getByRole("button",{name:"Quote"});
      const selected=window.getSelection();
      if(!selected)throw new Error("Selection unavailable");
      selected.removeAllRanges();
      fireEvent.click(quote);
      expect(element(".topic-message-quote-feedback",desktop)).toHaveTextContent("Select text in this message to quote it.");
      expect(element<HTMLInputElement>('input[name="body"]',reply).value).toBe("");
      const body=element("[data-message-body] p",post);
      const node=body.firstChild;
      if(!node||node.nodeType!==Node.TEXT_NODE)throw new Error("Expected original message text");
      const range=document.createRange();
      range.setStart(node,0);range.setEnd(node,10);
      selected.addRange(range);
      const expectedQuote=selected.toString();
      expect(expectedQuote).toBe("P0 message");
      fireEvent.click(quote);
      const source=element<HTMLInputElement>('input[name="body"]',reply).value;
      expect(source).toContain("> "+expectedQuote);
      expect(source).toContain(expected);
      expect(source).not.toContain("rendered by the real forum");
      expect(element<HTMLInputElement>('input[name="parentPostId"]',reply).value).toBe("p0-first-post");
      expect(desktop.querySelector(".topic-message-quote-feedback")).toBeNull();
      selected.removeAllRanges();
    }finally{
      window.getSelection()?.removeAllRanges();
      try{f.close();}finally{
        if(prior)Object.defineProperty(navigator,"clipboard",prior);
        else Reflect.deleteProperty(navigator,"clipboard");
      }
    }
  },30_000);

  it("formats actual Markdown through keyboard and toolbar, preserves Undo/Redo across modes and submits through Ctrl+Enter",async()=>{
    const f=await mount(topicPath(P0_TOPIC_ID),"member");
    try{
      const reply=await visible<HTMLFormElement>("form.topic-reply-form");
      const editor=advanced(reply);
      const input=source(reply,"reply-body","alpha alpha");
      const body=()=>element<HTMLInputElement>('input[name="body"]',reply).value;
      input.focus();input.setSelectionRange(0,5);fireEvent.select(input);
      fireEvent.keyDown(input,{key:"b",ctrlKey:true});
      expect(body()).toBe("**alpha** alpha");
      fireEvent.click(within(reply).getByRole("button",{name:"Simple"}));
      expect(editor).toHaveAttribute("data-authoring","simple");
      expect(body()).toBe("**alpha** alpha");
      fireEvent.click(within(reply).getByRole("button",{name:"Undo"}));
      expect(body()).toBe("alpha alpha");
      advanced(reply);
      fireEvent.click(within(reply).getByRole("button",{name:"Redo"}));
      expect(body()).toBe("**alpha** alpha");
      const sourceInput=element<HTMLTextAreaElement>("#reply-body",reply);
      sourceInput.focus();sourceInput.setSelectionRange(0,0);
      fireEvent.keyDown(sourceInput,{key:"f",ctrlKey:true});
      const find=await visible(".markdown-editor-find");
      fireEvent.change(element('input[aria-label="Find"]',find),{target:{value:"alpha"}});
      fireEvent.click(within(find).getByRole("button",{name:"Find next"}));
      expect(sourceInput.value.slice(sourceInput.selectionStart,sourceInput.selectionEnd)).toBe("alpha");
      fireEvent.change(element('input[aria-label="Replace with"]',find),{target:{value:"beta"}});
      fireEvent.click(within(find).getByRole("button",{name:"Replace all"}));
      expect(body()).toBe("**beta** beta");
      fireEvent.click(within(find).getByRole("button",{name:"Cancel"}));
      expect(reply.querySelector(".markdown-editor-find")).toBeNull();
      sourceInput.focus();sourceInput.setSelectionRange(0,0);
      fireEvent.select(sourceInput);
      const tools=element<HTMLDetailsElement>('.markdown-editor-extra-menu:has(summary[aria-label="More tools"])',reply);
      if(!tools.open)fireEvent.click(element("summary",tools));
      fireEvent.click(within(tools).getByRole("button",{name:"Right to left"}));
      expect(body()).toContain("{:vico-dir=rtl}");
      fireEvent.click(within(tools).getByRole("button",{name:"Automatic"}));
      expect(body()).toBe("**beta** beta");
      await waitFor(()=>expect(submit(reply,"Post reply")).toBeEnabled());
      fireEvent.keyDown(sourceInput,{key:"Enter",ctrlKey:true});
      await waitFor(()=>expect(f.currentTopic().posts).toHaveLength(2));
      const post=f.currentTopic().posts[1]!;
      if(post.kind==="hidden")throw new Error("Unexpected hidden reply");
      expect(post.body.originalContent).toBe("**beta** beta");
      expect(f.router.state.location.hash).toBe("#post-"+post.id);
    }finally{f.close();}
  },30_000);
});
