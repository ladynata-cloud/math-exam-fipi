# GROWTH-850-PERCENT-COPY · SMALL

Owner: MathExam. Date: 08.12.2026. Base: main `f67a8c423c55d9e54e4c2061d6e590068758127b`. Branch: `growth/850-percent-copy-20261208`. Issue #850. Standing authorization: [OWNER_RELEASE_AUTHORIZATION](../OWNER_RELEASE_AUTHORIZATION.md).

## Goal and scope
Restore a reliable way to send the self-check result to a teacher from the existing percent route linked on the home page. No new course, no board changes, no scoring/lesson changes, no URL changes. Only replace copyResult in `trainers/oge-basics/percentages/percent-of-number-and-whole.html`. Source blob d1aaa54664a456a00a194cece96ccc1c95c953d4, implementation commit 894ed9fa3d9cb1adc175e233836d88196c814fb3, readback blob d5654da6d06b7921c04d3877e1431aad4fe0fb90.

## Evidence and acceptance
Original function silently ignores a rejected modern clipboard call, falsely reports success if execCommand returns false, and may throw synchronously. Modern success, legacy success and manual selectable text fallback; do not show success after failure. Clean up temporary textarea. Keep exact result, existing aria-live region and scoring. The fallback text is an implementation decision, not new pedagogical content.

Before implementation 40/40 V8 assertions on 10 mocked clipboard scenarios passed for candidate; baseline shows 7 defective scenarios. Candidate round-trip source replacement exactly matches original. Readback equals candidate. These are function-level simulations, not live browser/real clipboard acceptance. Source of home index 5cfc2d966aa886fbc35ecdf384e7fa28deab779e: fraction-meaning, percent-of-number-and-whole?start=part and geometry-7/control-work; all three fetched in repository. 100 recent open PRs examined; 16 plausible overlapping PRs (#812, #644, #782, #988, #785, #552, #863, #530, #795, #805, #755, #383, #995, #979, #978, #969) inspected for exact changed paths, no overlap found; not exhaustive. #807/#818/center checked. Fable unavailable (key absent and Browser requires originating context); 0 calls/0 tokens, no external review. Public URL query not readable via web; not proof of 404.

## Reproduction
From repository root on candidate branch, run Node with this script (paste as `node <<'NODE'` ... `NODE` or save outside repo). This is a portable equivalent of the executed V8 simulation, not yet run in Node. It extracts both actual functions from base and checked-out source. 
```js
const fs=require('node:fs'),{execFileSync}=require('node:child_process'),assert=require('node:assert/strict');
const path='trainers/oge-basics/percentages/percent-of-number-and-whole.html';
const base=execFileSync('git',['show','f67a8c423c55d9e54e4c2061d6e590068758127b:'+path],{encoding:'utf8'});
const candidate=fs.readFileSync(path,'utf8');
const extract=s=>s.slice(s.search(/(?:async )?function copyResult\(\)\{/),s.indexOf('\n\nfunction boot()'));
const old=extract(base),fixed=extract(candidate);
assert.ok(old.startsWith('function copyResult'));
assert.ok(fixed.startsWith('async function copyResult'));
assert.equal(candidate.replace(fixed,old),base);
const cases=[["modern-ok","ok","false"],["modern-denied-legacy-ok","reject","true"],["modern-denied-legacy-false","reject","false"],["modern-denied-legacy-throw","reject","throw"],["modern-sync-throw","throw","false"],["legacy-ok","absent","true"],["legacy-false","absent","false"],["legacy-throw","absent","throw"],["legacy-unavailable","absent","absent"],["no-check","ok","true"]];
async function run(src,name,modern,legacy){
 let note={textContent:""},calls=0,removed=0,appended=0,actual="",errors=0;
 const state={lastCheck:name==="no-check"?null:{score:4,total:5,at:"2026-12-08"}};
 const nav=modern==="absent"?{}:{clipboard:{writeText(t){calls++;actual=t;if(modern==="throw")throw Error("blocked");return modern==="reject"?Promise.reject(Error("denied")):Promise.resolve()}}};
 const doc={createElement:()=>({value:"",select(){actual=this.value},remove(){removed++}}),body:{appendChild(){appended++}}};
 if(legacy!=="absent")doc.execCommand=()=>{calls++;if(legacy==="throw")throw Error("blocked");return legacy==="true"};
 try{const fn=new Function("state","TITLE","$","navigator","document",src+";return copyResult;")(state,"Проценты",()=>note,nav,doc);await fn();await Promise.resolve()}catch(e){errors++}
 return {note:note.textContent,calls,removed,appended,actual,errors};
}
(async()=>{let count=0;for(const [name,modern,legacy] of cases){
 const before=await run(old,name,modern,legacy),after=await run(fixed,name,modern,legacy);
 const success=name!=="no-check"&&(modern==="ok"||legacy==="true");
 const expected="Проценты — проверка: 4 из 5, 2026-12-08";
 assert.equal(after.errors,0,name);assert.equal(after.removed,after.appended,name);
 assert.equal(after.note,name==="no-check"?"":success?"Скопировано.":"Автоматическое копирование недоступно. Выделите и скопируйте результат: "+expected,name);
 assert.equal(name==="no-check"?after.calls:after.actual,name==="no-check"?0:expected,name);
 count+=4;console.log(name,JSON.stringify({before,after}));
 }console.log(count+"/40 scenario assertions PASS + 3 source guards");})().catch(e=>{console.error(e);process.exitCode=1});
```

## Gates, rollback
Before merge: exact diff and current base/head, required CI, actual browser clipboard grant/reject/absence and manual selection, verify entry and return, check generated offline copies if applicable. No weakened tests. No publication until deploy and live check. Rollback by ordinary revert of source change. No personal data in test, no external calls. Owner's current task grants scoped implementation, branch/commit and draft PR. Do not merge without all applicable checks.