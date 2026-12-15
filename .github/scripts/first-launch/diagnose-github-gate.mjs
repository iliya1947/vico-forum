import { pathToFileURL } from "node:url";

const root = "https://api.github.com/repos/iliya1947/vico-forum";
const validSha = /^[a-f0-9]{40}$/;
const live = ["queued", "in_progress", "waiting", "pending", "requested"];
const rollout = /^\.github\/workflows\/(?:production-.*worker.*|first-real-forum|initialize-closed-worker)\.ya?ml(?:@.*)?$/;

export async function diagnose({ expectedSha, ownRunId, token, request=fetch }) {
  if (!validSha.test(expectedSha ?? "") || !/^[1-9]\d*$/.test(ownRunId ?? "") ||
      typeof token !== "string" || !token.trim() || /[\r\n]/.test(token)) return [{code:"CONTEXT_INVALID"}];

  async function get(path, scope) {
    try {
      const r=await request(root+path,{method:"GET",redirect:"error",signal:AbortSignal.timeout(12000),
        headers:{Authorization:"Bearer "+token,Accept:"application/vnd.github+json"}});
      if (!r.ok) return {issue:{code:scope+"_HTTP_"+(Number.isInteger(r.status)&&r.status>=100&&r.status<=599?r.status:"UNKNOWN")}};
      try { return {body:await r.json()}; } catch { return {issue:{code:scope+"_INVALID_JSON"}}; }
    } catch { return {issue:{code:scope+"_TRANSPORT_FAILED"}}; }
  }
  async function main(scope) {
    const {issue,body}=await get("/git/ref/heads/main",scope);
    if(issue)return issue;
    if(!validSha.test(body?.object?.sha??"")||body.ref!=="refs/heads/main"||body.object.type!=="commit")
      return {code:scope+"_REF_SHAPE_INVALID"};
    return {code:body.object.sha===expectedSha?scope+"_MATCH":scope+"_SHA_MISMATCH",observed_sha:body.object.sha};
  }
  const first=await main("MAIN_BEFORE");
  if(first.code!=="MAIN_BEFORE_MATCH")return [first];
  const statuses=await Promise.all(live.map(async status=>{
    const {issue,body}=await get("/actions/runs?status="+status+"&per_page=100","QUEUE");
    const result=code=>({status,code});
    if(issue)return {status,...issue};
    const total=body?.total_count, rows=body?.workflow_runs;
    if(!Number.isSafeInteger(total)||total<0||!Array.isArray(rows)||rows.length>100||total<rows.length)
      return result("QUEUE_RESPONSE_SHAPE_INVALID");
    if(total!==rows.length)return {...result("QUEUE_INCOMPLETE_PAGE"),total,returned:rows.length};
    if(rows.some(r=>typeof r?.path!=="string"||!r.path||!Number.isSafeInteger(r.id)||r.id<=0)||
       new Set(rows.map(r=>r.id)).size!==rows.length)
      return result("QUEUE_RUN_SHAPE_INVALID");
    const matches=rows.filter(r=>String(r.id)!==ownRunId&&rollout.test(r.path));
    return matches.length?{...result("QUEUE_COMPETING_ROLLOUT"),run_ids:matches.slice(0,8).map(r=>r.id),count:matches.length}:
      {...result("QUEUE_CLEAR"),checked:rows.length};
  }));
  // Always perform a readback, even if the queue probe fails; it makes concurrent main drift distinguishable.
  const final=await main("MAIN_AFTER");
  return [first,...statuses,final];
}

if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url) {
  const e=process.env;
  if(e.GITHUB_REPOSITORY!=="iliya1947/vico-forum"){console.log('{"code":"REPOSITORY_MISMATCH"}');process.exitCode=1;}
  else {
    const rows=await diagnose({expectedSha:e.EXPECTED_MAIN_SHA,ownRunId:e.GITHUB_RUN_ID,token:e.GITHUB_TOKEN});
    for(const row of rows)console.log(JSON.stringify(row));
    if(rows.length!==7||rows[0]?.code!=="MAIN_BEFORE_MATCH"||rows.at(-1)?.code!=="MAIN_AFTER_MATCH"||
      rows.slice(1,-1).some(r=>r.code!=="QUEUE_CLEAR")) process.exitCode=1;
  }
}
