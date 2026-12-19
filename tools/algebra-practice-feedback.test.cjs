'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const {JSDOM}=require('jsdom');

function open({course,id,variant},saved){
  const dir=path.resolve(__dirname,'../trainers',course);
  const dom=new JSDOM(fs.readFileSync(path.join(dir,'index.html'),'utf8'),{
    runScripts:'outside-only',url:'https://math.test/trainers/'+course+'/index.html#lesson/'+id
  });
  const w=dom.window,d=w.document,key='math:'+course+':v1:'+id;
  w.TextEncoder=TextEncoder;
  w.localStorage.setItem(key,JSON.stringify(saved||{id,variant,stage:'practice',model:0,results:[],draft:'',attempts:0,hint:0,feedback:''}));
  for(const tag of d.querySelectorAll('script[defer][src]')){
    const src=tag.getAttribute('src');
    if(!src.startsWith('/'))w.eval(fs.readFileSync(path.resolve(dir,src.split('?')[0]),'utf8'));
  }
  const feedback=()=>d.getElementById('feedback').textContent;
  return {
    close:()=>w.close(),feedback,read:()=>JSON.parse(w.localStorage.getItem(key)),
    submit(value){
      const field=d.getElementById('answer');
      field.value=String(value);field.dispatchEvent(new w.Event('input',{bubbles:true}));
      field.form.dispatchEvent(new w.Event('submit',{bubbles:true,cancelable:true}));
      return feedback();
    },
    next:()=>d.querySelector('[data-action="next"]').click(),
    make:w.MathExamTopicPractice.lessons.get(id).make
  };
}

const trials=[
  {course:'muravin7',id:'98-1',variant:20,type:1,correct:114,
    wrong:[76,38,38],patterns:[/меньше стоимости одних тетрадей/,/меньше цены папки.*4 × 21/,/обратным действием.*12.*4 × 21/],
    intermediate:[[84,/Стоимость тетрадей верна/],[126,/Сумма до скидки верна/],[78,/на каждую тетрадь/]]},
  {course:'makarychev9-2017',id:'50-1',variant:12,type:2,correct:1,
    wrong:[4,5,5],patterns:[/x = 4 действительно y = 5/,/заданное значение y.*горизонтальную/,/Закрой столбец x.*5 в столбце y/],
    intermediate:[[2,/Проверь высоту самой нижней/],[3,/x = 3.*y = 6/]]},
  {course:'merzlyak9-2014',id:'55-1',variant:4,type:0,correct:-8,
    wrong:[-6,6,6],patterns:[/Знак подходит.*в таблице нет/,/Оба числа.*отрицательные.*правее/,/иди влево.*со знаком/],
    intermediate:[[-12,/число есть в таблице/],[8,/расстояние до нуля/],[4,/разность/]]}
];

for(const trial of trials){
  test(trial.course+' adapts to a different error and a repeat across reload',()=>{
    let page=open(trial);
    try{
      const replies=[];
      for(const [i,value] of trial.wrong.entries()){
        const reply=page.submit(value),record=page.read();
        assert.match(reply,trial.patterns[i]);
        assert.equal(record.draft,String(value));assert.equal(record.attempts,i+1);
        assert.equal(record.hint,0);assert.deepEqual(record.results,[]);
        replies.push(reply);
        if(i===1){
          page.close();page=open(trial,record);
          assert.equal(page.feedback(),reply);
          assert.match(page.submit('5/0'),/Попытка не засчитана/);
          assert.equal(page.read().attempts,2);
        }
      }
      assert.equal(new Set(replies).size,3);
      assert.match(page.submit(trial.correct),/после исправления/);
      page.next();
      assert.equal(page.read().stage,'check');assert.equal(page.read().attempts,0);
      assert.deepEqual(page.read().results,[]);
    }finally{page.close();}
  });
  test(trial.course+' uses the submitted intermediate result only in practice',()=>{
    let page=open(trial);
    try{
      for(const [value,pattern] of trial.intermediate)assert.match(page.submit(value),pattern);
      // The same exercise can occur in a fresh check with another seed.
      const {id,variant,type}=trial;
      const checkSeed=Array.from({length:33},(_,i)=>i).find(i=>i%3===type&&(i+3)%11===(variant+1)%11);
      const q=page.make(1+(variant+1)%11).questions[type];
      assert.equal(q.answer,trial.correct);
      page.close();
      page=open(trial,{id,variant:checkSeed,stage:'check',results:[],model:0,draft:'',attempts:0,feedback:'',hint:0});
      assert.equal(page.submit(trial.wrong[0]),'Проверь ещё раз. '+q.error);
      assert.match(page.submit(trial.correct),/после исправления/);
      page.next();assert.deepEqual(page.read().results,['fixed']);
    }finally{page.close();}
  });
}
