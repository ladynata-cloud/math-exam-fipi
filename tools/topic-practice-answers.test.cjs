'use strict';
// Run with Node and jsdom 26.1.0 (already used for the learning checks).
const {test} = require('node:test');
const {JSDOM} = require('jsdom');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const read = file => fs.readFileSync(path.join(__dirname, '..', file), 'utf8');
const code = read('assets/live-search-entry.js');
const pages = {
  'topics/procenty/index.html': [250 * 0.12, 45 / 0.15, 18 * 100 / 60, 640 / 0.8],
  'topics/delenie-ugolkom/index.html': [636/3, 624/3, 1005/5, 1232/4],
  'exam-lab/methods/examples.html': [
    n => n >= 10 && n < 100 && n%2 === 1 && n%3 !== 0,
    n => n >= 2 && n <= 50 && n%8 === 4,
    n => n >= 10 && n < 100 && n%10 === 5 && n%3 !== 0,
    n => n === 12 || n === 36
  ]
};
const evaluateSource = code.slice(code.indexOf('function evaluate(key,n)'), code.indexOf('function conclusion(key,n)'));
assert.ok(evaluateSource.startsWith('function evaluate('));
for (const [file, oracle] of Object.entries(pages)) {
  test('check all integers from 0 through 3280, inclusive, for '+file, () => {
    const dom = new JSDOM(read(file));
    try {
      const qs = JSON.parse(dom.window.document.querySelector('#tp-interactive').dataset.questions);
      assert.equal(qs.length, oracle.length);
      for(const [index, wanted] of oracle.entries()) {
        const accepted = vm.runInNewContext(evaluateSource+'\n(n) => evaluate(qs[index].answer, n) === ""', {qs,index});
        for(let n=0; n<=3280; n++) {
          const expected = typeof wanted === 'function' ? wanted(n) : wanted === n;
          assert.equal(accepted(n), expected, 'question '+(index+1)+' input '+n);
        }
      }
    } finally { dom.window.close(); }
  });

  test('real practice distinguishes mistakes, hints, worked solutions and independent work in '+file, () => {
    const dom = new JSDOM(read(file), {runScripts:'outside-only',url:'https://mathexam.space/'+file});
    try {
      const w = dom.window;
      new vm.Script(code).runInContext(dom.getInternalVMContext());
      const field = id => w.document.getElementById('tp-'+id);
      const submit = value => {
        field('answer').value = String(value);
        field('form').dispatchEvent(new w.Event('submit',{bubbles:true,cancelable:true}));
      };
      const answers = file.startsWith('exam-lab') ? [13, 28, 35, 36] : oracle;
      assert.equal(field('interactive').hidden,false);
      for(let i=0; i<4; i++) {
        if (i<=2) {
          submit(0);
          assert.ok(!field('answer').disabled && field('feedback').textContent);
        }
        if (i<=1) {
          field('hint').click();
          assert.equal(field('hint').textContent,'Показать разбор');
          assert.equal(field('answer').disabled,false);
        }
        if(i===0) field('hint').click();
        else {
          submit(answers[i]);
          assert.ok(field('feedback').classList.contains('good'));
        }
        if(i<3) field('next').click();
      }
      assert.match(field('stats').textContent,/1 из 4 .*— 2\..*С разбором — 1\./);
      field('restart').click();
      assert.equal(field('stats').textContent,'');
      assert.equal(field('answer').value,'');
      for (const invalid of ['', '4e1', '-5', '1/2', '15x']) {
        submit(invalid);
        assert.equal(field('answer').disabled, false);
      }
    } finally { dom.window.close(); }
  });
}
