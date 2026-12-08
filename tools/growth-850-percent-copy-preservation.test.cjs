'use strict';
// Run in a full checkout: node --test tools/growth-850-percent-copy-preservation.test.cjs
// No fixture or historical receipt is rewritten.
const assert=require('node:assert/strict');
const test=require('node:test');
const fs=require('node:fs');
const path=require('node:path');
const {execFileSync}=require('node:child_process');
const root=path.resolve(__dirname,'..');
const base="f67a8c423c55d9e54e4c2061d6e590068758127b";
const file="trainers/oge-basics/percentages/percent-of-number-and-whole.html";
const helper="tools/oge-book-corrections.cjs";
const gitRead=name=>execFileSync('git',['show',base+':'+name],{cwd:root,encoding:'utf8'});
const oldModule={exports:{}};
new Function('require','module','exports',gitRead(helper))(require,oldModule,oldModule.exports);
const old=oldModule.exports, current=require('./oge-book-corrections.cjs');
const original=gitRead(file), actual=fs.readFileSync(path.join(root,file),'utf8');
const before="function copyResult(){const l=state.lastCheck;if(!l)return;\n  const txt=TITLE+' — проверка: '+l.score+' из '+l.total+', '+l.at;\n  const done=()=>{$('copy-note').textContent='Скопировано.'};\n  if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(txt).then(done,()=>{});\n  else{const a=document.createElement('textarea');a.value=txt;document.body.appendChild(a);a.select();\n    try{document.execCommand('copy');done()}catch(e){}a.remove()}}\n\n";
const after="async function copyResult(){const l=state.lastCheck;if(!l)return;\n  const txt=TITLE+' — проверка: '+l.score+' из '+l.total+', '+l.at;\n  const note=$('copy-note');\n  note.textContent='';\n  try{\n    if(navigator.clipboard&&typeof navigator.clipboard.writeText==='function'){\n      await navigator.clipboard.writeText(txt);\n      note.textContent='Скопировано.';return;\n    }\n  }catch(e){}\n  let a=null,copied=false;\n  try{\n    a=document.createElement('textarea');a.value=txt;document.body.appendChild(a);a.select();\n    copied=document.execCommand('copy')===true;\n  }catch(e){}finally{if(a)a.remove()}\n  note.textContent=copied?'Скопировано.':'Автоматическое копирование недоступно. Выделите и скопируйте результат: '+txt;\n}\n\n";
const inline=s=>{const m=[...s.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g)].filter(x=>!/\bsrc\s*=/.test(x[0].split('>')[0])&&x[1].includes('function copyResult()'));assert.equal(m.length,1);return m[0][1]};
test('exact copy-result delta and both historical receipts',()=>{
  assert.equal(actual.split(after).length,2);
  assert.equal(actual.replace(after,()=>before),original);
  assert.equal(current.restorePercentPartScript(inline(actual)),old.restorePercentPartScript(inline(original)));
  assert.equal(current.restoreHistoricalBytes(file,actual),old.restoreHistoricalBytes(file,original));
});
test('rollback, duplicate or altered copy routine are rejected',()=>{
  for(const changed of [original,actual.replace(after,after+after),actual.replace("copied=document.execCommand('copy')===true","copied=true"),actual.replace("note.textContent='';","note.textContent='OK';")]){
    assert.notEqual(changed,actual);assert.throws(()=>current.restoreHistoricalBytes(file,changed));
  }
});
test('unrelated HTML and prior teaching changes cannot disappear in the projection',()=>{
  const expected=old.restoreHistoricalBytes(file,original);
  for(const changed of [actual+'\\n<!-- additional -->',actual.replace('<!doctype html>','<!DOCTYPE html>'),actual.replace('if(task.partIntro)state.partIntroDone=true;','if(task.partIntro)state.partIntroDone=false;')]){
    assert.notEqual(changed,actual);
    let restored;try{restored=current.restoreHistoricalBytes(file,changed)}catch(e){assert.equal(e.name,'AssertionError');continue}
    assert.notEqual(restored,expected);
  }
});
