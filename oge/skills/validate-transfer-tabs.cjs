"use strict";
// Run beside dom-harness.js, or pass the course skills directory explicitly.
// The Map is shared by two isolated DOM views and contains only synthetic data.
const path=require("node:path"),assert=require("node:assert/strict");
const dir=process.argv[2]?path.resolve(process.argv[2]):__dirname;
const {createHarness,DEFAULT_TIME,STORAGE_PROGRESS}=require(path.join(dir,"dom-harness.js"));
const {solutionsFor}=require(path.join(dir,"validate-method-transfer.cjs"));
const key="mathexam.skillLab.transfer.v1.n7",rows=solutionsFor("n7",0).map(r=>r.map(String));
const initial={owner:"test",seed:0,answers:rows.slice(0,-1),draft:[],passed:false,checked:false,
  tip:false,corrected:false,due:DEFAULT_TIME-100,began:0};
const complete={...initial,answers:rows,draft:rows.at(-1),began:DEFAULT_TIME-10,passed:true};
const url="https://mathexam-skill-lab.invalid/oge/skills/?topic=n7";
for(const notify of [false,true]){
  const storage=new Map([[key,JSON.stringify(initial)]]);
  const a=createHarness({url,storage});
  try{
    const latest=JSON.stringify(complete);
    storage.set(key,latest);
    if(notify)a.window.dispatchEvent(new a.window.StorageEvent("storage",{
      key,oldValue:JSON.stringify(initial),newValue:latest
    }));
    a.click('[data-transfer="toggle"]');
    assert.equal(storage.get(key),latest,"A stale tab must never replace the completed check");
    const field=a.document.querySelector("#transfer-field-0");
    if(field){
      field.value="111";
      field.dispatchEvent(new a.window.Event("input",{bubbles:true}));
      assert.equal(storage.get(key),latest,"A stale draft must not overwrite the completed check");
      assert.match(a.document.querySelector(".transfer-box").textContent,/вкладк|обнови|перезагрузи/i);
    }
    assert.equal(storage.get(STORAGE_PROGRESS),undefined);
    const b=createHarness({url:url+"&repeat=1",storage});
    try{
      assert.equal(b.document.querySelector(".transfer-title"),null);
      assert.equal(storage.get(key),latest);
    }finally{b.close();}
  }finally{a.close();}
}
const storage=new Map([[key,JSON.stringify(initial)]]);
const own=createHarness({url:url+"&repeat=1",storage});
try{
  assert.equal(JSON.parse(storage.get(key)).began,DEFAULT_TIME);
  const field=own.query("#transfer-field-0");
  field.value="111";
  field.dispatchEvent(new own.window.Event("input",{bubbles:true}));
  assert.equal(JSON.parse(storage.get(key)).draft[0],"111","Normal subsequent writes must still save");
}finally{own.close();}
console.log("OGE_TRANSFER_TABS_OK");
