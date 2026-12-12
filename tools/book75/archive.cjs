'use strict';
// Compare old and candidate flows. Only the short redirect bytes differ.
// The registry, previews and all 65 old redirects are verified by contract.py.
const fs=require('node:fs'), path=require('node:path'), assert=require('node:assert/strict');
const crypto=require('node:crypto'), {execFileSync}=require('node:child_process');
const {chromium}=require('playwright-core');
const [source,dest]=process.argv.slice(2), root=fs.realpathSync(source);
const git=(...args)=>execFileSync('git',['-C',root,...args],{encoding:'utf8'}).trim();
assert.equal(git('rev-parse','HEAD'),'a39d026a464919dddc87fa199415171bcf670b82');
assert.equal(git('status','--porcelain'),'');
const entries=JSON.parse(execFileSync('python3',['-c',
  'import json,sys;sys.path.insert(0,sys.argv[1]);import contract;print(json.dumps(contract.entries(sys.argv[2])))',
  __dirname,root])).filter(r=>r.archive);
const manifest=JSON.parse(fs.readFileSync(path.join(root,'book/oge/2026-10-31/v2/manifest.json')));
const original=new Map(manifest.files.map(f=>[f.path,f.sha256]));
const prefix='/'+manifest.prefix, origin='https://mathexam.invalid';
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const mime={html:'text/html; charset=utf-8',js:'text/javascript',mjs:'text/javascript',css:'text/css',
  json:'application/json',svg:'image/svg+xml',png:'image/png',jpg:'image/jpeg',webp:'image/webp',
  woff2:'font/woff2',woff:'font/woff',gif:'image/gif',jpeg:'image/jpeg'};
const compound='?v=3&src=book&a=1&a=2&text=%D0%BE%D0%B3%D1%8D#step-2';
const inputs={plain:'',specific:compound,hash:'#step-2',noscript:''};
const out=path.resolve(dest);
fs.mkdirSync(out,{recursive:true,mode:0o700});
assert(!fs.realpathSync(out).startsWith(root+'/') && fs.realpathSync(out)!==root);
const version=sha(fs.readFileSync(__filename));
function fileFor(row,url,before){
  const name=before && url===row.printed?'docs/book-archive/oge26-2-original/'+row.key+'.html.txt':
    decodeURIComponent(url.slice(1))+(url.endsWith('/')?'index.html':'');
  if(name.split('/').some(p=>p.startsWith('.')||p.includes('\\')))return;
  const file=path.resolve(root,name);
  if(!fs.existsSync(file) || !fs.realpathSync(file).startsWith(root+'/') || !fs.statSync(file).isFile())return;
  const type=url===row.printed?mime.html:mime[path.extname(file).slice(1)];
  if(!type)return;
  const body=fs.readFileSync(file);
  if(url.startsWith(prefix) && original.has(name))assert.equal(sha(body),original.get(name),name);
  return {body,contentType:type};
}
async function walk(browser,row,scenario,before){
  const ctx=await browser.newContext({viewport:{width:390,height:760},serviceWorkers:'block',
    javaScriptEnabled:scenario!=='noscript'});
  const docs=[],errors=[];
  await ctx.routeWebSocket('**/*',ws=>ws.close());
  await ctx.route('**/*',route=>{
    const request=route.request(), u=new URL(request.url());
    if(u.origin!==origin || request.method()!=='GET')return route.abort();
    if(request.resourceType()==='document')docs.push(u.pathname+u.search);
    let data;
    try{data=fileFor(row,u.pathname,before);}
    catch{errors.push('integrity');}
    return route.fulfill(data||{status:404,body:'missing resource'});
  });
  const p=await ctx.newPage();
  p.on('pageerror',e=>errors.push(e.name));
  p.setDefaultTimeout(9000);
  const first=row.archive, query=inputs[scenario];
  const downstream=row.key==='56' ? (scenario==='noscript'?row.current:prefix+'trainers/oge13-inequalities-series.html') : first;
  try{
    await p.goto(origin+row.printed+query,{waitUntil:'commit'});
    if(!before && !query)await p.locator('#archive').click();
    await p.waitForURL(u=>u.pathname===downstream,{waitUntil:'load'});
    const url=new URL(p.url());
    const final=url.pathname+url.search+url.hash;
    const arrival=docs[1]===first+query.split('#')[0];
    return {docs,arrival,final,inside:url.pathname.startsWith(prefix),exact:final===first+query,
      variant:url.searchParams.get('v'),errors,title:(await p.title()).slice(0,90)};
  }catch(e){return {docs,errors:[...errors,e.name],final:p.url().slice(origin.length)};}
  finally{await ctx.close();}
}
async function pair(browser,row,scenario){
  const file=path.join(out,scenario+'-'+row.key+'.json');
  if(fs.existsSync(file)){
    const saved=JSON.parse(fs.readFileSync(file));
    assert.equal(saved.version,version);
    assert.equal(saved.key,row.key);
    assert.equal(saved.scenario,scenario);
    return saved;
  }
  const old=await walk(browser,row,scenario,true);
  const next=await walk(browser,row,scenario,false);
  const ok=r=>r.arrival && !r.errors.length && r.title && !/404|not found/i.test(r.title);
  const match=!!(ok(old) && ok(next) && old.final===next.final && old.title===next.title);
  const result={key:row.key,version,scenario,old,next,match};
  fs.writeFileSync(file+'.tmp',JSON.stringify(result),{mode:0o600});
  fs.renameSync(file+'.tmp',file);
  return result;
}
(async()=>{
  const jobs=Object.keys(inputs).flatMap(s=>entries.map(r=>[r,s]));
  const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME75});
  const results=[];
  let i=0;
  console.log(JSON.stringify({pid:process.pid,jobs:jobs.length,version,chromium:browser.version()}));
  try{
    await Promise.all(Array.from({length:3},async()=>{
      while(i<jobs.length)results.push(await pair(browser,...jobs[i++]));
    }));
  }finally{await browser.close();}
  for(const s of Object.keys(inputs)){
    const all=results.filter(r=>r.scenario===s);
    const keys=fn=>all.filter(fn).map(r=>r.key).sort();
    console.log(JSON.stringify({s,matching:all.filter(r=>r.match).length,
      differs:keys(r=>!r.match),outside:keys(r=>!r.next.inside),changed:keys(r=>!r.next.exact),
      variantLost:keys(r=>s==='specific' && r.next.variant!=='3')}));
  }
  if(results.some(r=>!r.match || !r.next.inside || (r.scenario==='specific' && r.next.variant!=='3')))
    process.exitCode=1;
})().catch(e=>{console.error(e);process.exitCode=2;});
