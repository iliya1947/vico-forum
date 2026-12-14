import {createHash} from 'node:crypto';

const keys = ['annotations','bindings','compatibility_date','compatibility_flags','keep_bindings','main_module'].sort();
const flags = 'application/javascript+module';
const hex = /^[a-f0-9]{32}$/;
const goodName = /^(?:index\.js|assets\/[A-Za-z0-9_.-]+\.js)$/;
const fail = (why) => { throw Error(why); };
const digest = (bytes) => createHash('sha256').update(bytes).digest('hex');

export async function decodeDryRunPacket(bytes, config, sha) {
  if(!Buffer.isBuffer(bytes)|| bytes.length>32*1024*1024 || !/^[a-f0-9]{40}$/.test(sha)) fail('INVALID_PACKET_INPUT');
  const line = bytes.indexOf('\r\n');
  const first = line > 0 && line <= 102 ? bytes.subarray(0,line).toString('ascii') : '';
  if(!/^--[a-zA-Z0-9-]{10,100}$/.test(first)) fail('INVALID_PACKET_BOUNDARY');
  const form = await new Request('http://localhost/', {method:'POST',headers:{'content-type':'multipart/form-data; boundary='+first.slice(2)},body:bytes}).formData();
  const metadataParts=form.getAll('metadata');
  if(metadataParts.length!==1 || typeof metadataParts[0] !== 'string') fail('INVALID_METADATA_PART');
  const m=JSON.parse(metadataParts[0]);
  if(!m||JSON.stringify(Object.keys(m).sort())!==JSON.stringify(keys)||m.main_module!=='index.js'||config.main!==m.main_module||config.name!=='vico-forum'||
    m.compatibility_date!==config.compatibility_date||JSON.stringify(m.compatibility_flags)!==JSON.stringify(config.compatibility_flags)||
    Object.keys(m.annotations??{}).join(',')!=='workers/message'||m.annotations['workers/message']!=='Stage 6 exact '+sha||
    JSON.stringify(m.keep_bindings)!==JSON.stringify(['secret_text','secret_key'])) fail('UNDOCUMENTED_DRY_RUN_METADATA');
  const normalize=(list)=>list.map(x=>[x.name??x.binding,x.id]).sort();
  if(!Array.isArray(m.bindings)||m.bindings.length!==2||
    m.bindings.some(x=>x.type!=='hyperdrive'||!hex.test(x.id)||!['HYPERDRIVE','WEB_HYPERDRIVE'].includes(x.name)||Object.keys(x).sort().join(',')!=='id,name,type')||
    new Set(m.bindings.map(x=>x.name)).size!==2||
    JSON.stringify(normalize(m.bindings))!==JSON.stringify(normalize(config.hyperdrive))) fail('HYPERDRIVE_CHANGED');
  const modules=[], proof=[], seen=new Set();
  for(const [name,data] of form){
    if(name==='metadata')continue;
    if(seen.has(name)||!goodName.test(name)||!(data instanceof Blob)||data.name!==name||data.type!==flags||!data.size) fail('BAD_MODULE_PART');
    seen.add(name);modules.push({name,data});
    proof.push({name,type:data.type,bytes:data.size,sha256:digest(Buffer.from(await data.arrayBuffer()))});
  }
  if(!seen.has(m.main_module)||seen.size<2) fail('INCOMPLETE_MODULE_SET');
  return {metadata:m,modules,proof};
}
