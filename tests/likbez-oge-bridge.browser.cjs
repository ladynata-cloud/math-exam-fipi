'use strict';
// Exercise the real answer parser, storage and controls on the smallest course layout.
// The drill unit tests check arithmetic separately. These checks submit the published keys.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {chromium} = require('playwright');
const origin = 'https://mathexam.space';
const root = path.resolve(__dirname, '..');

(async () => {
  const {drills} = await import('../likbez/oge-drills.js');
  const {clusters, tasks, linearNine, quadraticThirteen} = await import('../likbez/oge-content.js');
  const browser = await chromium.launch({executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE || process.env.CHROMIUM_PATH});
  try {
    const errors = [];
    const page = await browser.newPage({viewport:{width:320,height:568}, isMobile:true, hasTouch:true});
    page.on('pageerror', error => errors.push(error.message));
    await page.route('**/*', route => {
      const url = new URL(route.request().url());
      const file = path.join(root, url.pathname);
      if (url.origin !== origin || !file.startsWith(root + path.sep) || !fs.existsSync(file)) return route.abort();
      return route.fulfill({path:file});
    });

    async function check(params, questions) {
      const url = origin + '/likbez/oge.html?' + new URLSearchParams(params);
      await page.goto(url);
      const result = await page.evaluate(({questions, trap}) => {
        const find = selector => document.querySelector('#app ' + selector);
        for (const [index, question] of questions.entries()) {
          if (document.documentElement.scrollWidth > 320) throw new Error('Overflow at ' + location.search);
          if (!find('form') || !find('form').parentElement.textContent.includes(question.prompt)) {
            throw new Error('Unexpected question at ' + location.search + ' step ' + index);
          }
          // One assisted example must precede the requested five clean answers.
          if (trap && !index) find('form .text').click();
          if (question.choices) {
            find('.choices').children[Number(question.answer)-1].click();
          } else {
            const input = find('#answer');
            input.value = question.answer;
            input.dispatchEvent(new Event('input'));
          }
          find('button[type="submit"]').click();
          if (find('#response')?.textContent) throw new Error(find('#response').textContent + ' — ' + question.prompt);
          if (trap && index+1 < questions.length) find('form .button').click();
        }
        return trap ? JSON.parse(localStorage.getItem('mathexam_likbez_v1')).traps[trap] :
          JSON.parse(localStorage.getItem('mathexam_oge_course_v1'));
      }, {questions, trap:params.trap});
      assert.deepEqual(errors, [], url);
      return result;
    }
    for (const [id, cluster] of Object.entries(clusters)) {
      const key = 'cluster-' + id;
      const gate = await check({cluster:id, mode:'gate', context:'oge'}, cluster.gate);
      assert.equal(gate.clusters[key].gateStatus, 'passed');
      for (const n of cluster.numbers) {
        const task = n === 9 && id === 'c' ? linearNine : n === 13 && id === 'd' ? quadraticThirteen : tasks[n];
        const result = await check({cluster:id, task:n}, task.steps);
        assert(result.clusters[key].masteredKimNumbers.includes(n), '№' + n);
      }
    }
    for (const [trap, drill] of Object.entries(drills)) {
      const params = {mode:'pitstop', context:'oge', trap, streak:5, return:'/likbez/oge.html'};
      const state = await check(params, Array.from({length:6}, (_,i) => drill.make(i)));
      assert.equal(state.status, 'repaired', trap);
      assert.equal(state.cleanStreak, 5, trap);
    }
    console.log('OK',Object.keys(clusters).length,'gates,',Object.keys(tasks).length,'tasks,',Object.keys(drills).length,'drills');
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode=1; });
