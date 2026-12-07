const fs=require("node:fs"),path=require("node:path"),{execFileSync}=require("node:child_process"),assert=require("node:assert/strict"),crypto=require("node:crypto");
const [root,ref]=process.argv.slice(2);
const ts=require(path.join(root,"node_modules","typescript"));
const git=(args)=>execFileSync("git",["-C",root,...args],{maxBuffer:256*1024*1024});
const rows=git(["ls-tree","-rz","--full-tree",ref]).toString("utf8").split("\0").filter(Boolean).map(line=>{
 const [mode,type,oid]=line.slice(0,line.indexOf("\t")).split(" "); return {path:line.slice(line.indexOf("\t")+1),mode,type,oid,status:"unreviewed"};
});
const symbols=[],parseIssues=[];let scripts=0;
for(const file of rows){
 if(file.type!=="blob"||file.mode==="120000"||!/[.](?:[cm]?[jt]s|[jt]sx)$/i.test(file.path))continue;
 scripts++;
 const source=ts.createSourceFile(file.path,git(["cat-file","blob",file.oid]).toString("utf8"),ts.ScriptTarget.Latest,true);
 if(source.parseDiagnostics.length) parseIssues.push({path:file.path,count:source.parseDiagnostics.length});
 const visit=node=>{
  if(ts.isFunctionLike(node)&&node.body){
   const start=node.getStart(source),p=source.getLineAndCharacterOfPosition(start);
   const parent=node.parent, name=node.name?.getText(source)??(ts.isVariableDeclaration(parent)||ts.isPropertyAssignment(parent)?parent.name.getText(source):"(anonymous)");
   symbols.push({path:file.path,oid:file.oid,start,line:p.line+1,column:p.character+1,kind:ts.SyntaxKind[node.kind],name,status:"unreviewed"});
  }
  ts.forEachChild(node,visit);
 };
 visit(source);
}
const out1=rows.map(x=>JSON.stringify(x)).join("\n")+"\n",out2=symbols.map(x=>JSON.stringify(x)).join("\n")+"\n";
fs.writeFileSync("FILES.jsonl",out1);fs.writeFileSync("SYMBOLS.jsonl",out2);
const counts={revision:git(["rev-parse",ref]).toString().trim(),tree:git(["rev-parse",ref+"^{tree}"]).toString().trim(),files:rows.length,jsTsFiles:scripts,jsTsFunctionBodies:symbols.length,parseIssues,symlinks:rows.filter(x=>x.mode==="120000").length,submodules:rows.filter(x=>x.type==="commit").length,filesSha256:crypto.createHash("sha256").update(out1).digest("hex"),symbolsSha256:crypto.createHash("sha256").update(out2).digest("hex")};
assert.equal(counts.files,1261);
fs.writeFileSync("INVENTORY.json",JSON.stringify(counts,null,2)+"\n"); console.log(JSON.stringify(counts));
