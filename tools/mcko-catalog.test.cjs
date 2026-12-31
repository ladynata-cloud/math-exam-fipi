const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const html = fs.readFileSync('mcko/index.html','utf8');

test('Public MCKO selections by grade, standard parts before advanced parts', () => {
  const groups = [...html.matchAll(/<article id="class(\d+)">([\s\S]*?)<\/article>/g)];
  assert.deepEqual(groups.map(m=>Number(m[1])), [4,5,6,7,8,9,10,11]);
  const expected = [[23844],[41986],[41987],[41985,41988,41989,41965],
    [41997,41999,41994,41995],[43103],[41993,42001,41996,41990],[43113]];
  groups.forEach(([,grade,body],i)=>{
    assert.ok(body.includes('method="post" action="https://demo.mcko.ru/test/"'));
    const current = body.split('<details>')[0];
    assert.deepEqual([...current.matchAll(/name="login" value="test_(\d+)"/g)].map(m=>Number(m[1])),expected[i]);
    if (expected[i].length === 4) assert.match(current,/Базовый уровень[\s\S]+Углублённый уровень/);
    if (['9','11'].includes(grade)) assert.match(current,/Вероятность и статистика/);
  });
  assert.equal(new Set([...html.matchAll(/name="login" value="([^"]+)"/g)].map(m=>m[1])).size,58);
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
