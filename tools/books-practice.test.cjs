'use strict';
// Check the real generators, including cycles shorter than the seed range.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {JSDOM}=require('jsdom');
const root=path.resolve(__dirname,'..');
let count=0, pairs=0;
const key=({data,question})=>JSON.stringify([data.rows,data.caption,question.prompt]);
for(const course of ['tyurin-statistics','muravin7','merzlyak8-2022','merzlyak9-2014','makarychev9-2017']){
  const dir=path.join(root,'trainers',course);
  const dom=new JSDOM(fs.readFileSync(path.join(dir,'index.html'),'utf8'),{url:'https://mathexam.space/trainers/'+course+'/',runScripts:'outside-only'});
  const w=dom.window,doc=w.document;
  w.Math.random=()=>0;
  for(const script of doc.scripts){
    const file=script.getAttribute('src')?.split('?')[0];
    if(!file||file.startsWith('/')||/condition-|board-bridge/.test(file))continue;
    const js=fs.readFileSync(path.resolve(dir,file),'utf8');
    w.eval(file.endsWith('app.js')?js.replace('  move(location.hash.split','  window.probe={active,demonstrations,firstStep,move,fresh,repeat,get:()=>state};\n  move(location.hash.split'):js);
  }
  const {active,demonstrations,firstStep,move,fresh,get}=w.probe;
  const input=raw=>{
    const box=doc.querySelector('#answer');box.value=String(raw);
    box.dispatchEvent(new w.Event('input',{bubbles:true}));
    doc.querySelector('#work form').dispatchEvent(new w.Event('submit',{bubbles:true,cancelable:true}));
  };
  const click=action=>doc.querySelector('[data-action="'+action+'"]').click();
  for(const lesson of w.MathExamTopicPractice.lessons.values()){
    const id=lesson.id;
    for(let variant=0;variant<33;variant++){
      const sample=w.probe.fresh(id,variant);
      const questions=[active({...sample,stage:'practice'}),...[0,1,2].map(n=>active({...sample,stage:'check',results:Array(n)}))];
      const reserved=new Set(questions.map(key));
      assert.equal(reserved.size,4,id);
      const models=demonstrations(lesson,sample);
      assert.equal(new Set(models.map(key)).size,7,id+' '+variant);
      for(const model of models){assert(!reserved.has(key(model)),id);pairs++;}
      for(const {type,question:q} of questions){
        const hint=firstStep(id,type,q);
        assert(hint?.length>=8&&!/undefined|NaN|Infinity|Ответ[: ]+[0-9]/.test(hint),id);
      }
    }
    if(['113-67','114-23'].includes(id)){
      const set=s=>[active({...s,stage:'practice'}),...[0,1,2].map(n=>active({...s,stage:'check',results:Array(n)}))];
      for(let seed=0;seed<33;seed++){
        let s={...fresh(id),variant:seed}; // including previously saved starts
        const series=new Set();
        for(let i=0;i<10;i++){
          const before=set(s);s=w.probe.repeat(s);
          const after=set(s),ids=after.map(key);
          assert.equal(new Set(ids).size,4);
          assert(!before.some(q=>ids.includes(key(q))),id+' '+seed);
          assert.notDeepEqual(before.map(q=>q.data.rows),after.map(q=>q.data.rows));
          if(i<9)series.add(JSON.stringify(ids));
          else assert.equal(JSON.stringify(ids),[...series][0]);
        }
        assert.equal(series.size,9);
      }
    }
    move(id);click('practice');
    for(const v of ['','1/0','−4 / 0,0','4.2.5','1//2','<3']){
      input(v);assert.equal(get().attempts,0,id+' '+v);assert.equal(get().feedback,'');
    }
    input(active(get()).question.answer);click('next');
    input('1/');assert.equal(get().attempts,0);
    input(active(get()).question.answer);click('next');
    input('987654321');assert.equal(get().feedback,'wrong');
    input(active(get()).question.answer);click('next');
    const {question,type}=active(get());click('hint');
    assert.equal(doc.querySelector('#work ol li').textContent,firstStep(id,type,question));
    click('hint');assert(doc.querySelector('#work ol li:nth-child(2)').textContent.includes(question.calculation));
    input(question.answer);click('next');
    assert.deepEqual([...get().results],['first','fixed','help']);
    assert.equal(doc.querySelectorAll('#work details').length,3);
    assert.equal(doc.querySelector('#work details:last-of-type').open,false);
    assert(doc.querySelector('#work .book-results li:last-child details').textContent.includes(question.prompt));
    count++;
  }
  w.close();
}
assert.equal(count,132);
console.log('BOOK_PRACTICE_OK', {lessons:count, workedExamples:pairs});
