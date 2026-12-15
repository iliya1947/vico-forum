import {createHash} from "node:crypto";
import {createRequire} from "node:module";
import {lstat,readdir,readFile,realpath} from "node:fs/promises";
import {dirname,extname,isAbsolute,join,relative,resolve,sep} from "node:path";

const SHA=/^[a-f0-9]{40}$/;
const MAX_FILE=25*1024*1024;
const MAX_FILES=20000;
const MAX_TOTAL=256*1024*1024;
const digest = x => createHash("sha256").update(x).digest("hex");

export async function snapshotViteAssets({projectRoot,configPath,sha}) {
  if(!SHA.test(sha??"")) throw Error("EXACT_BUILD_SHA_REQUIRED");
  const root=await realpath(projectRoot);
  const expectedConfig=join(root,"build","server","wrangler.json");
  if(resolve(configPath)!==expectedConfig||await realpath(configPath)!==expectedConfig) throw Error("UNEXPECTED_VITE_CONFIG");
  const req=createRequire(join(root,"package.json"));
  const wrangler=req.resolve("wrangler/package.json");
  if(req(wrangler).version!=="4.130.0") throw Error("WRANGLER_PIN_MISMATCH");
  const wranglerRequire=createRequire(wrangler);
  const ignore=wranglerRequire("ignore");
  const {hash}=wranglerRequire("blake3-wasm");
  const configRaw=await readFile(configPath);
  const config=JSON.parse(configRaw);
  if(config.name!=="vico-forum"||!config.assets||typeof config.assets.directory!=="string") throw Error("WRONG_BUILD_CONFIG");
  const dir=resolve(dirname(configPath),config.assets.directory);
  if(dir!==join(root,"build","client")||await realpath(dir)!==dir) throw Error("UNEXPECTED_ASSET_DIRECTORY");
  const safeRelative = p => {
    // eslint-disable-next-line no-control-regex -- Reject the exact ASCII control range and backslash before using a filesystem path.
    if(!p||isAbsolute(p)||p.split(sep).some(x=>!x||x==="."||x==="..")||/[\\\x00-\x1f]/.test(p)) throw Error("UNSAFE_ASSET_PATH");
    return p.split(sep).join("/");
  };
  const fileCache=new Map(), manifest=Object.create(null);
  const exclusions=["/.assetsignore","/_redirects","/_headers"];
  let extra="";
  try {
    if(!(await lstat(join(dir,".assetsignore"))).isFile()) throw Error("INVALID_ASSETSIGNORE");
    extra=await readFile(join(dir,".assetsignore"),"utf8");
  } catch(e) { if(e.code!=="ENOENT")throw e; }
  const ignorer=ignore().add([...exclusions,...extra.split("\n")]);
  const ifExists=async path=>{try{return await lstat(path);}catch(e){if(e.code==="ENOENT")return null;throw e;}};
  const redirects=await ifExists(join(dir,"_redirects"));
  const headers=await ifExists(join(dir,"_headers"));
  if(redirects||headers) throw Error("UNSUPPORTED_SPECIAL_ASSET_ROUTING");
  const hashAsset=(path,data)=>hash(data.toString("base64")+extname(path).slice(1)).toString("hex").slice(0,32);
  let total=0, files=0;
  async function visit(current) {
    for(const entry of (await readdir(current,{withFileTypes:true})).sort((a,b)=>a.name<b.name?-1:a.name>b.name?1:0)){
      const full=join(current,entry.name), rel=safeRelative(relative(dir,full));
      if(entry.isSymbolicLink()) throw Error("SYMLINK_IN_ASSET_BUILD");
      if(ignorer.test(rel+(entry.isDirectory()?"/":"")).ignored) continue;
      if(entry.name==="_worker.js"||rel.startsWith("_worker.js/")) throw Error("SERVER_CODE_IN_ASSET_BUILD");
      if(entry.isDirectory()) {await visit(full);continue;}
      if(!entry.isFile()) throw Error("NON_REGULAR_ASSET");
      const stat=await lstat(full);
      if(!stat.isFile()||stat.size>MAX_FILE||++files>MAX_FILES||total+stat.size>MAX_TOTAL) throw Error("ASSET_SIZE_OR_TYPE_LIMIT");
      if(await realpath(full)!==full) throw Error("ASSET_PATH_CHANGED");
      const bytes=await readFile(full);
      if(bytes.length!==stat.size) throw Error("ASSET_CHANGED_DURING_SNAPSHOT");
      total+=bytes.length;
      const path="/"+rel;
      fileCache.set(path,bytes);
      manifest[path]=Object.freeze({hash:hashAsset(path,bytes),size:bytes.length});
    }
  }
  await visit(dir);
  if(!files) throw Error("EMPTY_ASSET_SNAPSHOT");
  Object.freeze(manifest);
  const entries=Object.entries(manifest).sort(([a],[b])=>a<b?-1:a>b?1:0);
  return Object.freeze({sha,files,total,manifest,hashAsset,configDigest:digest(configRaw),manifestDigest:digest(JSON.stringify(entries)),
    listAssetPaths:()=>[...fileCache.keys()],
    readAsset:(p)=>{if(!fileCache.has(p))throw Error("UNKNOWN_ASSET");return Buffer.from(fileCache.get(p));}});
}
