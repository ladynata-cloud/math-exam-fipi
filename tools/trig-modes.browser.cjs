'use strict';
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const path = require('node:path');
const { openLocal } = require('./trainer-quality/screen.cjs');

async function check(browser, url) {
  const { page, issues } = await openLocal(browser, path.resolve(__dirname, '..'), url);
  let count = 0;
  try {
    for (const width of [320, 360, 600, 768, 1280]) {
      await page.setViewportSize({width, height:760});
      count += await page.evaluate(() => {
        let runs = 0;
        const list = sel => Array.from(document.querySelectorAll(sel));
        const inspect = () => {
          const spill = document.documentElement.scrollWidth - innerWidth;
          const edge = list('.modes button, .section-btn').some(b =>
            b.getBoundingClientRect().left < -1 || b.getBoundingClientRect().right > innerWidth + 1);
          if (spill > 1 || edge || !document.querySelector('#right-panel').innerText.trim()) {
            const detail = list('body *').filter(el => el.clientWidth && el.getBoundingClientRect().right > innerWidth + 1).slice(0,6).map(e => e.className);
            throw Error([location.pathname,innerWidth,spill,detail].join(' '));
          }
          runs++;
        };
        for (const mode of list('.mode-btn')) {
          mode.click();
          if (!mode.classList.contains('active')) throw Error(mode.dataset.mode);
          for (const tab of list('.section-btn')) {
            tab.click();
            if (!tab.classList.contains('active')) throw Error(tab.dataset.section);
            inspect();
            const nf = list('.formula-tab').length;
            for (let i = 0; i < nf; ++i) {
              list('.formula-tab')[i].click();
              inspect();
            }
          }
        }
        return runs;
      });
    }
    assert.deepEqual([...issues],[]);
    const checked = await page.evaluate(() => {
      // Every original option 0 is valid. These alternatives are equal by
      // commutativity, or by distributing the minus in front of parentheses.
      const alternate = [[1,-1,-1,2,-1,-1,-1],[-1,-1,-1,2,-1,-1,-1,-1],
                         [1,-1,-1,2,-1,-1,1],[-1,-1,-1,2,-1,-1,-1,-1]];
      let choices = 0;
      for (const [i, steps] of alternate.entries()) {
        for (const [j, extra] of steps.entries()) {
          for (let option=0; option<3; ++option) {
            Object.assign(STATE, {mode:'learn',section:'derive',formulaIdx:i,stepIdx:j,
              builderActive:false,stepRevealed:false,selectedOpt:null,attemptedWrong:new Set()});
            render();
            const item = document.querySelector('#options [data-idx="'+option+'"]');
            if (!item) throw Error('Missing answer '+[i,j,option]);
            item.click();
            document.querySelector('#check-btn').click();
            if (STATE.stepRevealed !== (option===0 || option===extra)) throw Error('Incorrect mark '+[i,j,option]);
            if (!STATE.stepRevealed && !document.querySelector('#feedback').innerText.trim()) throw Error('No help');
            choices++;
          }
        }
      }
      for (const [i,j,ids,ok] of [[0,1,[1,2,0],true],[0,2,[1,3,0],false],[0,4,[2,1],true],
                                  [2,2,[1,4,0],true],[2,1,[1,5,0],false],[2,4,[2,1],true]]) {
        Object.assign(STATE,{formulaIdx:i,stepIdx:j,builderActive:true,builderBuild:ids,stepRevealed:false});
        render();
        checkStep();
        if (STATE.stepRevealed!==ok) throw Error('Wrong mark in builder '+[i,j,ids]);
        choices++;
      }
      return choices;
    });
    assert.equal(checked,96);
    assert.deepEqual([...issues],[]);
    console.log('TRIG_MODES_OK',url,count);
  } finally { await page.context().close(); }
}
(async () => {
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH || undefined});
  try {
    for (const url of ['trainers/trig-sum-to-product-trainer-updated.html','trig-sum-to-product-trainer(2).html',
      'trainers/trig-sum-to-product-trainer.html.html','trainers/trig-sum-to-product-trainer.html']) await check(browser,url);
  } finally { await browser.close(); }
})().catch(e => {console.error(e);process.exitCode=1;});
