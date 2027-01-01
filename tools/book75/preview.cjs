'use strict';
// Produce test copies only. No changes to trainers, the book archive or integrity fixtures.
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const {createHash} = require('node:crypto');
const sources = {
  'percent-change.html': '332d8a6cbfa61f53b72585bd3e7ad19d09976724',
  'percent-choose-question.html': 'a8cf77d20247743fd95d396292ccdb1bde8809e6',
  'percent-final-checkpoint.html': '3737bcf4d194878c710ffffbbf34cb406fa31835',
  'percent-meaning.html': 'bbfdbf15116cc4cf03080c59eafd12298e9d4c99',
  'percent-of-number-and-whole.html': 'd1aaa54664a456a00a194cece96ccc1c95c953d4',
  'proportion.html': 'c00ad666f98101abc329e3363d3c0bea93af65dd',
  'rounding-stepwise.html': '2283b61534f3996d12e0240b64f7d3094179849a'
};
function replaceOnce(source, before, after) {
  assert.equal(source.split(before).length, 2, before);
  return source.replace(before, () => after);
}
function percentage(html) {
  html = replaceOnce(html,
    "function newTask(){const key=mode==='mix'?pick(Object.keys(SKILLS)):mode;\n" +
    "  task=norm(makeTask(key));task.skill=key;tries=0;hint=0;solved=false;done=false;renderPractice()}",
    "let repeatedPrompt=false;\n" +
    "function newTask(follow=false){\n" +
    "  const prev=task;\n" +
    "  const retry=follow && prev && (hint || solved || tries>1 || repeatedPrompt);\n" +
    "  const key=retry?prev.skill:mode==='mix'?pick(Object.keys(SKILLS)):mode;\n" +
    "  for(let attempt=0;attempt<12;attempt++){\n" +
    "    task=norm(makeTask(key));\n" +
    "    if(!prev || task.prompt!==prev.prompt)break;\n" +
    "  }\n" +
    "  repeatedPrompt=!!prev && task.prompt===prev.prompt;\n" +
    "  task.skill=key;tries=0;hint=0;solved=false;done=false;renderPractice();\n" +
    "  if(repeatedPrompt){$('p-fb').className='fb show tip';\n" +
    "    $('p-fb').textContent='Это повтор. Реши для тренировки или выбери следующий пример.';\n" +
    "    $('p-next').disabled=false;}\n" +
    "}");
  html = replaceOnce(html, "$('p-next').onclick=newTask;", "$('p-next').onclick=()=>newTask(true);");
  return replaceOnce(html, 'const solo=tries===1&&!hint&&!solved;',
    'const solo=tries===1&&!hint&&!solved&&!repeatedPrompt;');
}
function rounding(html) {
  const changes = [
    ['var level=', 'var usedHint=false;\nvar level='],
    ['function hint(){', 'function hint(){\n if(!solved)usedHint=true;'],
    ['hadMistake=false;usedSolution=false;render();', 'hadMistake=false;usedSolution=false;usedHint=false;render();'],
    ['var first=!hadMistake&&!usedSolution;', 'var first=!hadMistake&&!usedSolution&&!usedHint;'],
    ["':hadMistake?'Верно!", "':usedHint?'Решено с подсказкой.':hadMistake?'Верно!"],
    ['function check(){', String.raw`function digitsOnly(value){
 var pieces=String(value).trim().replace(',','.').split('.');
 var integer=pieces[0].replace(/^0+(?=\d)/,'');
 var tail=(pieces[1]||'').replace(/0+$/,'');
 return integer+(tail?'.'+tail:'');
}
function check(){`],
    ["if(norm(el('ans').value)!==task.ans){",
     "if(digitsOnly(el('ans').value)!==digitsOnly(task.ansText)){"]
  ];
  return changes.reduce((source, pair) => replaceOnce(source, ...pair), html);
}
function build(root, dest) {
  const base = fs.realpathSync(root);
  const out = path.join(fs.realpathSync(path.dirname(dest)), path.basename(dest));
  assert(!out.startsWith(base + path.sep), 'write outside the repository');
  const outputs = [];
  for (const [file, expected] of Object.entries(sources)) {
    const isRounding = file === 'rounding-stepwise.html';
    const input = path.join(base, 'trainers', isRounding ? '' : 'oge-basics/percentages', file);
    assert.equal(fs.realpathSync(input), input);
    const bytes = fs.readFileSync(input);
    const sha = createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex');
    assert.equal(sha, expected, file);
    outputs.push([file, (isRounding ? rounding : percentage)(bytes.toString('utf8'))]);
  }
  fs.mkdirSync(out, {mode: 0o700});
  for (const [file, body] of outputs) fs.writeFileSync(path.join(out, file), body, {flag:'wx', mode:0o600});
  console.log(JSON.stringify({pid:process.pid, previews:outputs.length}));
}
if (require.main === module) build(process.argv[2], process.argv[3]);
