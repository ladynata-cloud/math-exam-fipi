const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const bank = require('../mcko/bank.js');
const html = fs.readFileSync('mcko/index.html','utf8');

test('Public MCKO selections by grade, standard parts before advanced parts', () => {
  const groups = [...html.matchAll(/<article id="class(\d+)">([\s\S]*?)<\/article>/g)];
  assert.deepEqual(groups.map(m=>Number(m[1])), [4,5,6,7,8,9,10,11]);
  const expected = [[23844],[41986],[41987],[41985,41988,41989,41965],
    [41997,41999,41994,41995],[43103],[41993,42001,41996,41990],[43113]];
  groups.forEach(([,grade,body],i)=>{
    assert.doesNotMatch(body,/demo\.mcko\.ru|<form|name="login"/);
    const current = body.split('<details>')[0];
    assert.deepEqual([...current.matchAll(/href="\?work=(\d+)"/g)].map(m=>Number(m[1])),expected[i]);
    if (expected[i].length === 4) assert.match(current,/Базовый уровень[\s\S]+Углублённый уровень/);
    if (['9','11'].includes(grade)) assert.match(current,/Вероятность и статистика/);
  });
  const keys=[...html.matchAll(/href="\?work=([^"]+)"/g)].map(m=>m[1]);
  assert.equal(keys.length,63);
  assert.equal(new Set(keys).size,63);
  assert.equal(new Set(keys.map(x=>x.split('-')[0])).size,58);
  const pdfs = [...html.matchAll(/href="(https:\/\/co8a.ru\/[^"]+tasks.pdf)"/g)];
  assert.equal(pdfs.length,11);
  for (const [,url] of pdfs) assert.ok(html.includes(url.replace('tasks.pdf','answers.pdf')));
});

test('MCKO grade queries reach the catalogue', () => {
  const nav = require('../assets/assistant/navigator-data.js');
  for (let grade=4;grade<=11;grade++) {
    const reply = nav.respond({text:'МЦКО '+grade+' класс',pathname:'/'});
    assert.equal(reply.links[0].url,'/mcko/',String(grade));
  }
});

test('All study sets have a step, prompt and valid answer at each position',()=>{
  const routes=[...html.matchAll(/href="\?work=([^"]+)" data-plan="([^"]+)" data-size="(\d+)" data-seed="([\d ]+)"[^>]*>[^<]*<span>(\d+) заданий/g)];
  assert.equal(routes.length,63);
  const sets=new Set(), questions=new Set();
  let count=0;
  for(const [,id,plan,size,seed,label] of routes){
    const tasks=bank.build({plan,size,seed});
    assert.equal(tasks.length,Number(label),id);
    assert.equal(new Set(tasks.map(t=>t.id)).size,Number(size));
    sets.add(JSON.stringify(tasks.map(t=>[t.question,t.figure])));
    for(const t of tasks){
      for(const key of ['topic','question','prompt','hint','next']){
        assert.ok(t[key],id+' '+key);
        assert.doesNotMatch(t[key],/undefined|NaN|Infinity/);
      }
      for(const key of ['step','answer']){
        assert.ok(bank.matches(bank.show(t[key]),t[key]),id+' '+t.id);
        assert.equal(bank.matches('-9999999',t[key]),false);
      }
      assert.equal(bank.matches(bank.show(t.step),t.answer),false);
      questions.add(JSON.stringify([t.question,t.figure]));count++;
    }
  }
  assert.equal(sets.size,63);
  assert.equal(count,644);assert.equal(questions.size,count);
});

test('Exact comparison accepts equivalent numbers but never evaluates code',()=>{
  for(const s of ['0,75','0.75','3/4',' +6 / 8 ']) assert.ok(bank.matches(s,[3,4]));
  assert.ok(bank.matches('−1 2/3',[-5,3]));
  assert.ok(bank.matches('-.25',[-1,4]));
  for(const s of ['1/0','5 мм','','3+2','1e3','1.2,3','2 6/4','NaN','0/0','1/2/3']) assert.equal(bank.matches(s,5),null);
  assert.equal(bank.matches('0.33333333333333333',[1,3]),false);
});
