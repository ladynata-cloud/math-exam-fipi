// The witness for the two sets must respect the graph on 1,...,8 with step 3.
const test=require('node:test');
const assert=require('node:assert/strict');
const {compareSets}=require('../../assets/profile-workshops/quick-form.js');
const all=Array.from({length:256},(_,m)=>m).filter(m=>!(m&(m<<3)));
const size=m=>m.toString(2).split('1').length-1;
test('№19 · all legal pairs of rows. Recommend replacement exactly when addition cannot suffice',()=>{
  function button(){
    return {value:'false',classList:{remove(){},add(){}},getAttribute(){return this.value;},
      setAttribute(k,v){this.value=String(v);},addEventListener(k,callback){this[k]=callback;}};
  }
  const rows=[0,1].map(()=>Array.from({length:8},button));
  const output={};
  compareSets({querySelector:sel=>sel==='output'?output:button(),
    querySelectorAll:()=>rows.map(row=>({querySelectorAll:()=>row}))});
  assert.equal(all.length,75);
  let tests=0,blocked=0;
  for(const a of all)for(const b of all){
    if(size(a)===size(b))continue;
    const [small,big]=size(a)<size(b)?[a,b]:[b,a];
    const possible=all.some(m=>(m&small)===small&&size(m)===size(big));
    const replacement=all.some(m=>size(m)===size(small)+1&&size(small&~m)===1);
    // A final click toggles one bit, just as in the actual DOM.
    for(const [i,s] of [a^1,b].entries())rows[i].forEach((el,k)=>el.value=String(Boolean(s&(1<<k))));
    rows[0][0].click();
    assert.equal(output.textContent.includes('заменить'),!possible,[a,b,output.textContent].join(' '));
    if(!possible){assert(replacement);blocked++;}
    tests++;
  }
  assert.equal(tests,4074);
  assert.equal(blocked,186);
});
