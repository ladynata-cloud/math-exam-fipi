'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const {JSDOM}=require('jsdom');

test('concrete bracket and transfer cues match wrong roots on both sides, with the original traps intact',async()=>{
  const {loadTrainer}=await import('./oge-algebra-contract.lib.mjs');
  const trainer=loadTrainer('trainers/oge-task9-equations.html');
  const check=trainer.run('checkFinal'),demo=trainer.run('EXAM_BANK[0]');
  for(const [input,cue] of [
    ['0',/знак произведения −2 · \(−8\)/],
    ['−16',/3 · 8/],['-8',/второе произведение −2 · \(−8\)/],
    ['48',/Вычти это число из обеих частей/]
  ]){
    const res=check(demo,input);
    assert.equal(res.ok,false);
    assert.match(res.msg,cue);
    assert.doesNotMatch(res.msg,/−32|Подставим/);
  }
  assert.equal(check(demo,'32',true).trap,true);
  assert.equal(check(demo,'−64/2',true).ok,true);
  assert.equal(check(demo,'1/0',true).need,true);
  // 2(x−7) = x+7, moving +x without changing its sign gives 3x=21.
  assert.match(check(trainer.run('BANK.find(t=>t.id==="d92-1")'),'7').msg,/Вычти это слагаемое из обеих частей/);
  // 7 = −3(x+2), dropping the multiplier on +2 gives 7=−3x+2.
  const right=trainer.run('mkPoly("LB",[T(7)],[BR(-3,[X(1),N(2)])])');
  assert.match(check(right,'-5/3').msg,/второе произведение −3 · 2/);
  assert.match(check(right,'1/2',true).msg,/Слева получится 7, справа −7,5/);
  assert.equal(check(right,'-13/3',true).ok,true);
  assert.doesNotMatch(check(trainer.run('BANK[0]'),'123',true).msg,/Подставим|скобк/);
});

for(const file of ['trainers/oge-task9-equations.html','downloads/trainers/oge-task9-equations/oge-task9-equations.html']){
  test(file+' · only a second numeric miss triggers exact substitution and the journal counts once',async()=>{
    const dom=new JSDOM(fs.readFileSync(path.resolve(__dirname,'..',file),'utf8'),{url:'https://mathexam.space/'+file,runScripts:'dangerously'});
    const w=dom.window;
    try{
      await new Promise(resolve=>w.addEventListener('load',resolve,{once:true}));
      const d=w.document,key='mathExamCourseProgress.v1';
      const card=d.querySelector('#mara-list>.task-card:not([hidden])');
      const input=card.querySelector('input'),send=raw=>{
        input.value=raw;
        input.dispatchEvent(new w.KeyboardEvent('keydown',{key:'Enter',bubbles:true}));
        return card.querySelector('.fb').textContent;
      };
      assert.match(send('1/0'),/Не разобрала/);
      assert.equal(w.localStorage.getItem(key),null);
      const first=send('0');
      assert.match(first,/знак произведения −2 · \(−8\)/);
      assert.doesNotMatch(first,/Подставим/);
      const missed=w.localStorage.getItem(key);
      assert.ok(missed);
      assert.match(send('0'),/Слева получится 40, справа 8/);
      assert.match(send('-1,5'),/Слева получится 38,5, справа 8/);
      assert.equal(w.localStorage.getItem(key),missed);
      assert.match(send('-32'),/✓ верно/);
      assert.equal(input.readOnly,true);
      const solved=w.localStorage.getItem(key);
      assert.notEqual(solved,missed);
      send('-32');
      assert.equal(w.localStorage.getItem(key),solved);

      const generated=d.createElement('div');
      w.renderGenTask({gid:'g_lb'},generated);
      const submit=()=>{
        generated.querySelector('.generated-answer').value='999999';
        generated.querySelector('.generated-check').click();
        return generated.querySelector('.generated-feedback').textContent;
      };
      assert.doesNotMatch(submit(),/Подставим/);
      assert.match(submit(),/Подставим.*исходное уравнение/);
      w.renderGenTask({gid:'g_lb'},generated);
      assert.doesNotMatch(submit(),/Подставим/);
    }finally{w.close();}
  });
}
