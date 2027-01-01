// Open the solutions before printing. A problem sheet must still contain only its prompt.
const assert=require('node:assert/strict'),fs=require('node:fs'),http=require('node:http');
const {chromium}=require('playwright');
const {execFileSync}=require('node:child_process');
const {handler}=require('./preview.cjs');
const {transfer}=require('../../ege-profil/masterskaya/transfer.js');
const {proofs}=require('../../ege-profil/masterskaya/proofs.js');
const {beyond}=require('../../ege-profil/masterskaya/beyond.js');
const server=http.createServer(handler);
const routes=Object.values(transfer).flat().map(c=>'repeat/'+c.code.slice(2));
const {variations}=require('../../ege-profil/masterskaya/variations.js');
routes.push(...Object.keys(variations).map(key=>'beyond/'+key));
for(const n of [14,17,18,19]){
 for(const key of ['solve','again','quick','pair-a','pair-b',...n>=18?['bridge']:[]])routes.push('lesson/'+n+'/'+key);
 routes.push('beyond/'+n);
 for(const step of [1,2,3])routes.push('review/'+n+'/'+step);
}
const norm=t=>t.replace(/\s/g,'').toLowerCase();
async function run(page,url,hash){
 const [section,n,step]=hash.split('/');
 const review=section==='review'?proofs[n][step-1]:null;
 await page.goto(url+'#'+hash);
 const output=await page.locator('.source, .pw-source, .ab-source').first();
 await output.waitFor();
 await page.evaluate(()=>document.fonts.ready);
 const forbidden='mark-private-xyz';
 const {expected,privateText}=await page.evaluate(tag=>{
   document.querySelectorAll('main details').forEach(d=>d.open=true);
   document.querySelectorAll('main textarea, main input[type=text]').forEach(el=>el.value=tag);
   const choice=document.querySelector('main .work .choices button');
   choice?.click();
   const texts=sel=>[...document.querySelectorAll(sel)].map(el=>el.textContent.trim()).filter(Boolean);
   const privateText=texts('main .work .choices button,main .work .response,main .work .model p,main .work .model figcaption,main .extra summary,main .extra h2,main .extra p');
   const solutions=document.querySelectorAll('main .pw-model,main .work .model,main .ab-proof,main .extra');
   if(!solutions.length)throw Error('Missing solution for the print privacy test');
   for(const el of [...solutions,...document.querySelectorAll('main .work')]){
     const note=document.createElement('p');
     note.textContent=tag;
     el.append(note);
   }
   const expected=texts('main .source>p,main .source .sample h3,main .source .sample p,main .pw-source>p,main .ab-source>.ab-stem');
   if(choice)expected.push(...texts('main .source .prompt'));
   return {expected,privateText};
 },forbidden);
 assert(expected.length,hash);
 const added=variations[hash.slice('beyond/'.length)];
 if(section==='beyond'&&added){
   for(const line of added.problem)assert(expected.includes(line),hash+' missing source: '+line);
   for(const line of added.solution)assert(privateText.includes(line),hash+' missing answer: '+line);
 }else if(section==='beyond'){
   const t=beyond[n];
   assert(expected.includes(t.question));
   for(const line of [t.key,...t.solution,t.ask,t.why])assert(privateText.includes(line),hash+' missing answer in the test setup: '+line);
 }
 if(review){
   for(const line of [review.problem,'Из тетради ученика',review.claim])assert(expected.includes(line),hash+' missing source: '+line);
   for(const line of [...review.choices.map(c=>c.text),review.explanation,review.extension,review.extensionAnswer]){
     assert(privateText.includes(line),hash+' missing answer in the test setup: '+line);
   }
 }
 const bytes=await page.pdf({format:'A4',printBackground:true,preferCSSPageSize:true});
 const text=execFileSync('pdftotext',['-','-'],{input:bytes,encoding:'utf8'});
 assert.equal(text.split('\f').length-1,1,hash+' number of sheets');
 assert(!/mark-private-xyz|подсказка|открывались|посмотреть решение|проверить ответ|проверить шаг и ответ/i.test(text),hash);
 for(const line of expected)assert(norm(text).includes(norm(line)),hash+' printed problem differs: '+line);
 for(const line of privateText)assert(!norm(text).includes(norm(line)),hash+' printed private feedback: '+line);
 if(process.env.PRINT_DIR)fs.writeFileSync(process.env.PRINT_DIR+'/'+hash.replaceAll('/','-')+'.pdf',bytes);
}
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium'});
 try{
   const p=await b.newPage({viewport:{width:390,height:850},reducedMotion:'reduce'});
   p.setDefaultTimeout(7000);
   const url='http://127.0.0.1:'+server.address().port+'/ege-profil/masterskaya/';
   const errors=[];
   for(const hash of routes){
     try{await run(p,url,hash);}catch(e){console.error(e.message);errors.push(hash);}
   }
   assert.deepEqual(errors,[]);
   console.log('PASS',routes.length,'A4 sheets. Full conditions, no private draft, help or solution text.');
 }finally{await b.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
