import { expect, it, vi } from "vitest";
import { completeProviderNavigation, installProviderNavigation } from "../../auth/provider-navigation";
import { completeLocalProviderNavigation } from "./provider-navigation";
import { createP2AuthSessionFlow } from "../p2/session-context";
import { createP2RawBaseline } from "../p2/raw-baseline";
import { action, loader } from "../../routes/auth-api";

const origin="https://vico.test";
const baseline=()=>createP2RawBaseline(new Date("2026-11-24T10:00:00Z"));

it.each(["existing","provider-denied"] as const)("consumes the local provider redirect in the same virtual router (%s)",async scenario=>{
  const flow=createP2AuthSessionFlow(baseline(),"guest",scenario,undefined,"baseline",{deferGoogleRedirect:true});
  const request=new Request(origin+"/api/auth/sign-in/social",{
    method:"POST",headers:{Origin:origin,"Content-Type":"application/json"},
    body:JSON.stringify({provider:"google",callbackURL:"/en",errorCallbackURL:"/en/sign-in"}),
  });
  const response=await flow.runRequest(request,async ({context})=>action({request,context}));
  const data=await response.json() as {redirect:boolean;url:string};
  expect(data.redirect).toBe(false);
  expect(response.headers.has("Location")).toBe(false);
  const fetcher: typeof fetch=async (input,init)=>{
    const callback=new Request(input,init);
    expect(callback.redirect).toBe("manual");
    expect(new URL(callback.url).origin).toBe(origin);
    return flow.runRequest(callback,async ({context})=>loader({request:callback,context}));
  };
  const navigate=vi.fn<(path:string)=>Promise<void>>().mockResolvedValue(undefined);
  const restore=installProviderNavigation(url=>completeLocalProviderNavigation(url,origin,fetcher,navigate));
  try{
    expect(await completeProviderNavigation(data)).toBe(scenario==="existing");
    expect(navigate).toHaveBeenCalledExactlyOnceWith(scenario==="existing"?"/en":"/en/sign-in?error=access_denied");
    const session=(await flow.runtime.getSession(new Headers())).session;
    expect(session?.user.id??null).toBe(scenario==="existing"?"sample-author":null);
    expect(await completeProviderNavigation(data)).toBe(false);
    expect(navigate).toHaveBeenCalledTimes(1);
  }finally{restore();}
  // The production default continues to leave native navigation to Better Auth.
  expect(await completeProviderNavigation(undefined)).toBe(true);
});

it("refuses external callbacks and redirects without invoking virtual navigation",async()=>{
  const navigate=vi.fn<(path:string)=>Promise<void>>().mockResolvedValue(undefined);
  const fetcher=vi.fn(async ()=>new Response(null,{status:302,headers:{Location:"https://foreign.test"}}));
  await expect(completeLocalProviderNavigation("https://foreign.test/api/auth/callback/google",origin,fetcher,navigate)).rejects.toThrow();
  expect(fetcher).not.toHaveBeenCalled();
  expect(await completeLocalProviderNavigation(origin+"/api/auth/callback/google",origin,fetcher,navigate)).toBe(false);
  expect(navigate).not.toHaveBeenCalled();
});
