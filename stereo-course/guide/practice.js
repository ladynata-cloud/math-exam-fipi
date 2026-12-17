/* A first unaided answer, a correction, a worked example and a later
   attempt are different evidence. No other course's keys are read. */
(function(root){
'use strict';
const DAY=86400000,prefix='mathExam.stereometry.practice.v1.';
const labels={first:'С первой попытки',fixed:'После исправления',help:'С помощью',shown:'Разбор открыт',repeat:'Повторная попытка'};
function number(raw){
  const s=String(raw).trim().replace(/−/g,'-').replace(/,/g,'.');
  const m=s.match(/^([+-]?(?:\d{1,14}(?:\.\d{1,12})?|\.\d{1,12}))(?:\s*\/\s*([+-]?\d{1,14}))?$/);
  if(!m)return null;
  const d=Number(m[2]||1);
  return d?Number(m[1])/d:null;
}
function assess(item,value){
  const isNumber=typeof item.answer==='number',x=isNumber?number(value):value;
  if(x===null)return 'format';
  const equal=v=>isNumber?Math.abs(v-x)<1e-9:v===x;
  if(equal(item.answer))return 'correct';
  const index=item.errors.findIndex(([v])=>equal(v));
  return index===-1?'other':String(index);
}
function grade(row,verdict,time=Date.now()){
  if(row.outcome)return row;
  if(verdict==='format')return {...row,issue:verdict};
  if(!['correct','reveal'].includes(verdict))return {...row,missed:true,issue:verdict};
  const outcome=verdict==='reveal'?'shown':row.evidence?'repeat':row.help?'help':row.missed?'fixed':'first';
  return {...row,issue:'',outcome,evidence:row.evidence||outcome,at:row.at||time};
}
function retry(row){
  return {note:row.note,evidence:row.evidence,at:row.at,opened:row.opened};
}
function summary(rows,now=Date.now()){
  const first=rows.filter(row=>row.evidence==='first').length;
  const done=rows.filter(row=>row.evidence).length;
  const later=rows[2].at&&rows[3].opened>=rows[2].at+DAY&&rows[3].evidence;
  const due=!!rows[2].at&&now>=rows[2].at+DAY&&!rows[3].opened;
  const need=rows.findIndex(r=>!r.outcome&&(r.help||r.missed));
  const open=rows.findIndex(r=>!r.outcome);
  const revisit=rows.findIndex(r=>r.evidence&&r.evidence!=='first');
  const next=due?3:need!==-1?need:open!==-1?open:revisit!==-1?revisit:0;
  return {first,done,later,due,need,next,revisit};
}
function memory(){
  const records=new Map();let local=true;
  function get(id){
    if(local)try{
      const value=JSON.parse(root.localStorage.getItem(prefix+id)||'{}');
      if(value&&typeof value==='object'&&!Array.isArray(value))return value;
    }catch(e){if(!(e instanceof SyntaxError))local=false;}
    return records.get(id)||{};
  }
  function put(id,data){
    records.set(id,data);
    if(local)try{root.localStorage.setItem(prefix+id,JSON.stringify(data));}catch{local=false;}
    return data;
  }
  return {get,put,isLocal:()=>local};
}
const api={labels,number,assess,grade,retry,summary,memory,DAY};
if(typeof module==='object'&&module.exports)module.exports=api;
else root.StereoPractice=api;
})(typeof window==='object'?window:globalThis);
