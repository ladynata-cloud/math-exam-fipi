'use strict';
// Run only against the exact main navigator or the in-memory composition.
const assert = require('node:assert/strict'), crypto = require('node:crypto'), fs = require('node:fs');
const {chromium} = require('playwright-core');
const html = fs.readFileSync(process.argv[2]);
const blob = crypto.createHash('sha1').update('blob '+html.length+'\0').update(html).digest('hex');
const combined = blob==='35e4420a532617b9046d5a1a4d3bd4f6b7182f7b';
assert(combined || blob==='06310fb2e8a763e4d2f04ac3c593f663b98e7260','unverified book index');
const source = fs.readFileSync(process.argv[3]);
assert.equal(crypto.createHash('sha256').update(source).digest('hex'),
  '5780960a9cd0f5fb8321cd29f9f075f0fa7dcebe36735ef04ce525c990330f9f');
const rows = JSON.parse(source).rows;
const alternate = new Map([['/b/oge26-2/01/',[4]],['/b/oge26-2/52/',[5,79]],
  ['/geometry-course/trainers/ch2-p1-t3-proof-sas.html',[64]],['/geometry-course/atlas/chords-tangent.html',[66]]]);
const local = s=>s.replace(/^https:\/\/mathexam\.space\//,'/');
const names = rows.map(r=>r.title).sort();
const site = 'https://mathexam.invalid/books/oge-links.html';
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME75,headless:true});
  let queries=0,cards=0,reloads=0;
  try {
    for(const width of [320,390,768,1280]){
      const ctx=await browser.newContext({viewport:{width,height:760},serviceWorkers:'block'});
      await ctx.route('**/*',r=>r.request().url().split('?')[0]===site ?
        r.fulfill({contentType:'text/html; charset=utf-8',body:html}) : r.abort());
      const p=await ctx.newPage();
      const errors=[];
      p.on('pageerror',e=>errors.push(e.message));
      await p.goto(site+'?src=qr#find-topic');
      const input=p.locator('#book-query'), select=p.locator('#book-edition');
      const visible=async()=> (await p.locator('article:visible h3').allTextContents()).sort();
      const verify=async(expected,q)=>{
        await input.fill(q);
        assert.deepEqual(await visible(),expected.sort(),q+' at '+width);
        assert.equal(await p.locator('#book-empty').isVisible(),expected.length===0);
        queries++;
      };
      for(const count of [75,79]){
        await select.selectOption(String(count));
        await p.reload();
        reloads++;
        assert.equal(await select.inputValue(),String(count));
        const url=new URL(p.url());
        assert.equal(url.searchParams.get('src'),'qr');
        assert.equal(url.hash,'#find-topic');
        assert.equal(url.searchParams.get('edition'),count===79?'79':null);
        assert.equal(await p.locator('a[href="/books/oge-reader-guide.pdf"]').count(),1);
        assert.deepEqual(await visible(),names);
        assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'overflow at '+width);
        const links=await p.locator('article').evaluateAll(cards=>Object.fromEntries(cards.map(c=>[
          c.querySelector('h3').textContent,[...c.querySelectorAll('a')].map(a=>a.getAttribute('href'))])));
        for(const r of rows){
          const expected=r.kind==='fixed-alias'?[local(r.recommended),local(r.printed)]:[local(r.printed)];
          if(combined && r.kind==='fixed-alias')expected.push(local(r.expectedFrozen));
          assert.deepEqual(links[r.title],expected,r.title);
          cards++;
        }
        for(let i=1;i<=79;i++){
          const targets=rows.filter(r=>((count===79 && alternate.get(local(r.printed)))||r.pages).includes(i));
          await verify(targets.map(r=>r.title),i%2?'стр. '+i:String(i));
        }
        for(let i=1;i<=25;i++){
          const targets=rows.filter(r=>r.title.includes('№1–5')?i<=5:
            new RegExp('№'+i+'(?![0-9])').test(r.title));
          await verify(targets.map(r=>r.title),'№ '+i);
        }
        await verify(['Дописывание нулей'],'дописывание нулей');
        await verify([],'стр. 99');
        await p.locator('#book-clear').click();
        assert.deepEqual(await visible(),names);
      }
      await input.fill('79');
      await select.selectOption('75');
      assert.deepEqual(await visible(),[]);
      assert.equal(new URL(p.url()).searchParams.get('edition'),null);
      assert.deepEqual(errors,[]);
      await ctx.close();
    }
    console.log(JSON.stringify({pid:process.pid,blob,combined,chromium:browser.version(),queries,cards,reloads}));
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
