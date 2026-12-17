'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {makeBook,numeric,near}=require('../../stereo-course/merzlyak/course.js');
const {drawing,labs}=require('../../stereo-course/merzlyak/labs.js');
const {prepare}=require('../../stereo-course/assets/task-scene-viewer.js');
const {respond}=require('../../assets/assistant/navigator-data.js');
const books=[
  ['10-advanced',881,97,33,'scenes10','Мерзляк 10 класс углублённый'],
  ['11-base',963,104,27,'scenes11b','Геометрия Мерзляк 11 базовый уровень'],
  ['11-advanced',985,101,32,'scenes11a','Мерзляк 11 класс Поляков']
];
for(const [slug,count,worked,size,scenes,query] of books){
  const data=require('../../stereo-course/merzlyak-'+slug+'/book.json');
  const {topics,byId,problems,perTopic,find,examples}=makeBook(data);
  const scene=require('../../stereo-course/merzlyak/'+scenes+'.js');
  const actual=[...problems.values()].filter(e=>e.example);
  test(slug+' — the printed number, not a decimal value, identifies each exercise',()=>{
    const url='/stereo-course/merzlyak-'+slug+'/';
    assert.equal(respond({text:query,pathname:'/'}).links[0].url,url);
    assert.equal(data.slug,slug);
    assert.equal(topics.length,size);
    assert.equal(byId.size,size);
    assert.equal(problems.size,count);
    assert.equal(actual.length,worked);
    assert.equal(topics.filter(s=>s.source).length+data.extra.length,worked);
    const regular=topics.filter(t=>t.n<100);
    assert.equal(regular.length,slug.startsWith('10')?23:22);
    assert.equal(regular.length,Object.keys(data.index).length);
    let lastPage=0;
    for(const [i,t] of regular.entries()){
      assert.equal(t.n,i+1);
      assert(t.page>=lastPage,'printed § '+t.n);
      const rec=data.index[t.n];
      assert(examples(t).length>=3);
      assert.equal(problems.get(t.source).example,t);
      assert.equal(rec.pages[0][0],1);
      assert.equal(rec.tips[0][0],1);
      for(const map of [rec.pages,rec.tips])for(const [j,[a,b]] of map.entries()){
        assert(Number.isInteger(a)&&a>0&&a<=rec.last&&(!j||map[j-1][0]<a));
        assert(map===rec.pages?Number.isInteger(b)&&b>=t.page:typeof b==='string'&&b.length>15);
      }
      for(const e of perTopic.get(t.n)){
        assert(e.page>=lastPage);lastPage=e.page;
        assert.equal(e.t,t);
        assert.equal(find('№ '+e.source).items[0],e);
        assert(find('с. '+e.page).items.includes(e));
        assert(find('§ '+t.n).items.includes(e));
        if(e.example)assert.equal(e.example.n,t.n);
      }
    }
    assert.notEqual(find('1.1').items[0],find('1.10').items[0]);
    assert.equal(find('  № 1,10 ').items[0].source,'1.10');
    assert.equal(find('999.999').items.length,0);
    if(slug==='11-base'){
      for(let n=95;n<=106;n++){
        assert.equal(find('22.'+n).gap,true);
        assert.equal(problems.has('22.'+n),false);
      }
      assert.equal(problems.get('22.94').page,174);
      assert.equal(problems.get('22.107').page,176);
    }
  });
  test(slug+' — previews, choices, error recovery and transfer are distinct',()=>{
    for(const c of [...topics,...data.extra]){
      for(const field of ['problem','ask','right','wrong','why','answer','hint']){
        assert(typeof c[field]==='string'&&c[field].trim(),c.source+' '+field);
      }
      assert.notEqual(c.right,c.wrong);
      assert(c.steps.length>=2&&c.steps.every(s=>typeof s==='string'&&s.trim()));
      if(c.source)assert.equal(problems.get(c.source).example,c);
    }
    for(const t of topics){
      assert(labs[t.model]&&t.formula&&t.idea&&t.goal&&t.chapter);
      assert.equal(t.transfer.length,2);
      assert.notEqual(t.transfer[0][0],t.transfer[1][0]);
      for(const [task,good,explain,bad,why] of t.transfer){
        assert(task&&explain&&why&&good!==bad);
        assert.equal(typeof good,typeof bad);
        if(typeof good==='number'){
          assert(near(numeric(String(good).replace('.',',')),good));
          assert(!near(good,bad));
        }else assert(good.length&&bad.length);
      }
    }
  });
  test(slug+' — diagrams match the number of steps and right angles have both rays',()=>{
    let views=0,marked=0,models=0;
    for(const e of actual){
      const source=scene(e.source);
      if(!source)continue;
      models++;
      const built=prepare(source);
      assert(built.views.neutral);
      for(let i=0;i<=e.example.steps.length;i++){
        const key=i?String(i):'neutral';
        const v=source.views[key];
        assert(v&&built.views[key]&&v.label,e.source+' '+key);
        const n=(v.rightAngles||[]).length+(source.rightAngles||[]).length;
        assert.equal(built.views[key].rightAngles.length,n,e.source+' '+key);
        marked+=n;views++;
      }
    }
    assert.equal(models,topics.filter(t=>t.source).length);assert(marked>0);
    assert(scene(byId.get(data.featured).source));
    console.log({slug,models,views,marked});
  });
}
test('each experiment has a reachable observation distinct from its starting state',()=>{
  for(const [k,m] of Object.entries(labs)){
    assert(m.target!==m.start&&m.target>=m.min&&m.target<=m.max&&m.instruction,k);
    assert(Number.isInteger((m.target-m.min)/m.step),k);
  }
});
test('all experiments have finite geometry across views, including endpoints',()=>{
  let count=0;
  for(const [kind,m] of Object.entries(labs)){
    assert(m.yes!==m.no&&m.start>=m.min&&m.start<=m.max);
    for(let x=m.min;x<m.max+.0001;x+=m.step){
      for(const a of [-179,-107,-63,-33,0,53,133,180]){
        const v=drawing(kind,x,a);
        assert(v.reason&&v.reading&&v.svg.length>100);
        assert.doesNotMatch(v.svg+v.reading,/NaN|Infinity|undefined/);
        if(kind==='cube')assert(v.reading.startsWith(x>100/3&&x<200/3?'6':'3'));
        count++;
      }
    }
  }
  assert.match(drawing('sphere',3).reading,/ = 4$/);
  assert.match(drawing('cone',4).reading,/ = 2$/);
  assert.match(drawing('frustum',3).reading,/ = 5$/);
  assert.match(drawing('projection',60).reading,/ = 12$/);
  assert.match(drawing('dihedral',120).reading,/60°/);
  console.log('lab samples',count);
});
test('learner inputs accept exact equivalents, malformed and empty inputs stay ungraded',()=>{
  for(const s of ['',' ','1/0','1 2','1x','0xFF','1e5','Infinity','2/3/4','1,2.3','3,','1/'])assert.equal(numeric(s),null);
  for(const s of ['−2,5','-2.50','−5 / 2','5/-2'])assert.equal(numeric(s),-2.5);
  assert.equal(numeric('0'),0);
});
