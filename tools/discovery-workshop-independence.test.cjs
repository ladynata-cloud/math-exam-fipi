// Regression for #850: node tools/discovery-workshop-independence.test.cjs [source]
const fs=require('node:fs');
function regression(source,legacy=false){
 const mod={exports:{}};new Function("module",source)(mod);const core=mod.exports;
 class E{constructor(){this.children=[];this.style={};this.hidden=false;this.value="";this.textContent="";this.disabled=false;this.className="";}append(...a){this.children.push(...a)}appendChild(a){this.append(a);return a}replaceChildren(...a){this.children=a}setAttribute(){}focus(){}querySelector(){return this.children[0]||new E()}}
 class Params{constructor(s){this.p=Object.fromEntries(s.slice(1).split("&").map(x=>x.split("=")))}get(k){return this.p[k]??null}}
 function harness(topic){const els=new Map();const $=id=>{if(!els.has(id))els.set(id,new E());return els.get(id)};new Function("document","location","module","URLSearchParams",source)({getElementById:$,createElement:()=>new E(),createElementNS:()=>new E()},{search:"?topic="+topic+"&start=practice"},undefined,Params);return $}
 let count=0;const assert=(ok,tag)=>{if(!ok)throw Error(tag);count++};
 const ev={preventDefault(){}};
 function submit($,s){$("answer").value=String(s);$("answer-form").onsubmit(ev);return $("feedback").className}
 function complete($,topic,i,{hint=-1,wrong=-1,model=-1,malformed=-1}={}){
 const c=core.config[topic],steps=c.steps(c.cases[i]);for(let j=0;j<steps.length;j++){if(j===hint)$("hint").onclick();if(j===model)$("show-model").onclick();if(j===wrong)assert(submit($,steps[j].a+123)==="feedback error",topic+" reject wrong");if(j===malformed)assert(submit($,"1 2 0")==="feedback error",topic+" reject invalid");assert(submit($,steps[j].a)==="feedback ok",topic+" accept correct");$("next-step").onclick()}return $("summary-text").textContent.match(/\d+/g).map(Number).join()}
 if(legacy){for(const topic of ["percent","pythagoras"]){const $=harness(topic);assert(complete($,topic,1)==="4,0",topic+" old guided defect");$("retry").onclick();assert(complete($,topic,1)==="8,0",topic+" old retry defect")}assert(core.parse("1 2 0")===120,"old parse defect");assert(core.parse("6 4")===64,"old parse defect 2");return count}
 const malformed=["1 2 0","6 4","1 2","1 20","12 34","1  200","1\t200","1\n200","1, 5","1 .5","1. 5","- 2","− 2","1 / 2 0","1/0","1/−0","1/2/3","1 2000","1234 567","1 2 345","1,2,3","1e2","0x10",""," ","Infinity"];
 const valid=[[" 3 / 5 ",.6],["−3 / 5",-.6],["3 / −5",-.6],["1 200",1200],["1\u00a0200",1200],["1\u202f200",1200],["1 234 567,5",1234567.5],["−1 200,5",-1200.5],["1 200 / 2 000",.6],["0,5",.5],[".5",.5],["1.",1],["+12",12],["-0",0],["1,25",1.25]];
 for(const s of malformed)assert(Number.isNaN(core.parse(s)),"reject "+s);
 for(const [s,a] of valid)assert(core.parse(s)===a,"parse "+s);
 // Exact rational acceptance: no implicit rounding of an exact exercise.
 for(const [raw,target] of [["119,999999999",120],["63,999999999",64],["1/"+"9".repeat(310),0],["1.000000000000000000000000001",1]])assert(!core.matchesExact(raw,target),"reject near/overflow "+raw);
 for(const [raw,target] of valid)assert(core.matchesExact(raw,target),"accept equivalent "+raw);
 for(const raw of malformed)assert(!core.matchesExact(raw,0),"invalid is not zero");
 for(const [topic,c] of Object.entries(core.config))for(const ca of c.cases)for(const {a} of c.steps(ca)){
  const s=String(a),k=10n**BigInt(s.split(".")[1]?.length||0),n=BigInt(s.replace(".",""));
  assert(core.matchesExact(s,a),topic+" exact decimal");
  assert(core.matchesExact(s.replace(".",","),a),topic+" exact comma");
  assert(core.matchesExact((n*7n)+"/"+(k*7n),a),topic+" equivalent fraction");
  assert(core.matchesExact((-n*7n)+"/"+(-k*7n),a),topic+" signed equivalent fraction");
  for(const sign of [-1n,1n])assert(!core.matchesExact((n*1000000000n+sign)+"/"+(k*1000000000n),a),topic+" near miss");
  assert(!core.matchesExact((n*100000000000000000000n+1n)+"/"+(k*100000000000000000000n),a),topic+" beyond float");
 }
 for(const [topic,first,near,exact] of [["percent","8","119,999999999","120"],["pythagoras","36","63,999999999","64"]]){
  const $=harness(topic);assert(submit($,first)==="feedback ok",topic+" first");$("next-step").onclick();
  assert(submit($,near)==="feedback error",topic+" near miss form");assert($("next-step").hidden,topic+" no progression");
  assert(submit($,exact)==="feedback ok",topic+" exact form");assert(!$("next-step").hidden,topic+" progression");
 }
 for(const [topic,c] of Object.entries(core.config)){
 for(const ca of c.cases)for(const step of c.steps(ca)){const a=step.a,s=String(a);assert(core.parse(s)===a,topic+" plain");assert(core.parse(s.replace(".",","))===a,topic+" comma");assert(core.parse(" "+s+" ")===a,topic+" trim");if(Number.isInteger(a)){assert(core.parse(a*2+" / 2")===a,topic+" fraction");if(a>=10&&a<1000)assert(Number.isNaN(core.parse(s.split("").join(" "))),topic+" broken")}}
 const $=harness(topic);
 assert(complete($,topic,1)==="0,4",topic+" guided not independent");
 $("retry").onclick();assert(complete($,topic,1)==="0,4",topic+" retry guided");
 $("next-example").onclick();assert(complete($,topic,2)==="4,4",topic+" solo");
 $("retry").onclick();assert(complete($,topic,2)==="4,4",topic+" retry solo");
 $("next-example").onclick();assert(complete($,topic,3,{hint:0,wrong:1,model:2})==="4,8",topic+" help classification");
 $("retry").onclick();assert(complete($,topic,3)==="4,8",topic+" no retro credit");
 $("next-example").onclick();assert(complete($,topic,4,{model:1})==="5,11",topic+" model persistence");
 for(let k=5;k<=c.cases.length+1;k++){$("next-example").onclick();complete($,topic,k%c.cases.length)}
 assert($("summary-text").textContent.match(/\d+/g).map(Number).join()===(4*c.cases.length-11)+",11",topic+" cycle");
 $("restart").onclick();$("to-practice").onclick();assert(complete($,topic,0)==="0,4",topic+" explicit reset");
 }
 return count;
}
const source=fs.readFileSync(process.argv[2]||'trainers/discovery-workshop.js','utf8');
console.log(regression(source)+' regression assertions passed');
