'use strict';
// Check both public maps with synthetic answers. Run from the repository root.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const {chromium} = require('playwright');
const base = 'https://mathexam.space';
const origins = ['/oge/', '/trainers/oge-course/'];
const answers = {
  order: ['7','4','18','7'], division: ['10','13','4','14'],
  decimals: ['2,39','2,75','3.25','4.25'], fractions: ['5','15','6','12'],
  denominator: ['2/5','10/12','1/2','0,75'], negative: ['−10','4','−2','2'],
  rounding: ['3.4','3,5','6,3','6.2'], units: ['65','90','85','75'],
  area: ['100','10 000','200','20000'], percent: ['1,5','30','1.6','40'],
  equations: ['7','3','1','9'], geometry:['A','В','B','с']
};
(async () => {
  const browser = await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH});
  try {
    for (const route of origins) for (const width of [320,390,768,1280]) {
      const page = await browser.newPage({viewport:{width,height:820}, reducedMotion:'reduce'});
      page.setDefaultTimeout(7000);
      const errors = [];
      page.on('pageerror', e => errors.push(e.message));
      await page.route('**/*', r => {
        const u = new URL(r.request().url());
        if (u.origin !== base) return r.abort();
        const name = u.pathname.slice(1) + (u.pathname.endsWith('/') ? 'index.html' : '');
        return fs.existsSync(name) && fs.statSync(name).isFile() ? r.fulfill({path:name}) : r.abort();
      });
      await page.goto(base + route + '#math-literacy');
      const grid = page.locator('.oge-all-topics-grid a[data-oge-topic]');
      const links = () => grid.evaluateAll(els => els.map(a => a.getAttribute('href')));
      const before = await links();
      assert.equal(before.length,25);
      await page.locator('.qp-mode').last().press('Enter');
      assert.deepEqual(await links(), before.map((_,i) => '/oge/skills/?topic=n'+(i+1)));
      await page.locator('.qp-mode').first().press('Space');
      assert.deepEqual(await links(),before);
      assert.equal(await page.locator('.qp-card').count(),12);
      const total = await page.evaluate(data => {
        let n=0;
        for (const [id,values] of Object.entries(data)) {
          const card = document.querySelector('[data-oge-foundation="'+id+'"]');
          const get = sel => card.querySelector(sel);
          const expect = (ok, text) => {if (!ok) throw Error(id + ' ' + text);};
          const form = get('form'), edit = get('input');
          const submit = value => {
            edit.value=value;
            edit.dispatchEvent(new Event('input',{bubbles:true}));
            form.requestSubmit();
          };
          const fit = () => expect(card.scrollWidth <= card.clientWidth+1 && document.documentElement.scrollWidth <= innerWidth+1,'overflow');
          const first = get('.oge-skill-example').textContent;
          const solution = get('details p').textContent;
          for (const start of [0,2]) {
            expect(!get('details').open && get('.qp-aid').hidden,'premature help');
            fit();
            submit('1/0');
            expect(edit.getAttribute('aria-invalid')==='true','denominator zero');
            submit(values[start]);
            expect(!get('.qp-right') && get('.qp-feedback').textContent.length>12,'missing feedback');
            expect(get('input').value===values[start],'lost attempt');
            get('.qp-help').click();
            expect(!get('.qp-aid').hidden && get('.qp-aid p').textContent.length>12,'missing help');
            fit();
            submit(values[start+1]);
            expect(get('.qp-right') && !get('.qp-right').textContent.includes('без подсказки'),'wrong credit');
            if (!start) {
              get('.qp-action:not([type=submit])').click();
              expect(get('.oge-skill-example').textContent!==first && get('details p').textContent!==solution,'repeated exercise');
              expect(!edit.value && document.activeElement===edit,'draft or focus');
            } else expect(get('.qp-phase').textContent==='Готово','incomplete');
            n++;
          }
        }
        return n;
      },answers);
      assert.equal(total,24);
      await page.reload();
      const input = page.locator('.qp-answer').first();
      await input.fill('4');
      await input.press('Enter');
      await page.getByRole('button',{name:'Ещё пример'}).press('Enter');
      await input.fill('7');
      await input.press('Enter');
      assert.match(await page.locator('.qp-right').innerText(),/без подсказки/);
      assert.deepEqual(errors,[]);
      await page.close();
      console.log(route,width,total);
    }
    console.log('COURSES_PRACTICE_FIRST_OK');
  } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1});
