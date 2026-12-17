'use strict';
// Submit the actual forms. All same-origin requests resolve to the checked-out tree.
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict');
const {chromium}=require('playwright');
const source=path.resolve(__dirname,'..'),origin='https://mathexam.space';
const entry='/books/oge-practice/';
const html=fs.readFileSync(path.join(source,entry,'index.html'),'utf8');
const book=JSON.parse(html.match(/id="bank">([\s\S]*?)<\/script>/)[1]);
book.push({key:'roots',alternate:[31],pages:[31]});
const type={'.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript','.json':'application/json','.webp':'image/webp','.jpg':'image/jpeg','.svg':'image/svg+xml','.png':'image/png','.gif':'image/gif'};
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME75,headless:true});
 try {
  for(const width of [320,390,768,1280]){
    const c=await b.newContext({viewport:{width,height:780},hasTouch:true,locale:'ru-RU',serviceWorkers:'block'});
    const p=await c.newPage(),errors=[];
    p.setDefaultTimeout(5200);
    p.on('pageerror',e=>errors.push(String(e.message)));
    await c.route('**/*',r=>{
      const u=new URL(r.request().url());
      if(u.origin!==origin)return r.abort();
      const f=path.resolve(source,'.'+decodeURIComponent(u.pathname)+(u.pathname.endsWith('/')?'index.html':''));
      if(!f.startsWith(source+path.sep)||!fs.existsSync(f))return r.abort();
      return r.fulfill({body:fs.readFileSync(f),contentType:type[path.extname(f)]||'application/octet-stream'});
    });
    let count=0;
    for(const src of ['/books/','/trainers/oge-course/']){
      const test=async n=>{
        await p.goto(origin+src+'?room=ignore&token=ignore');
        if(src.includes('course'))await p.locator('#book-readers > summary').tap();
        const form=p.locator('.oge-reader-page'),field=form.locator('input[name=p]');
        await field.scrollIntoViewIfNeeded();
        if(process.env.ENTRY_SCREENSHOTS&&width===320)await p.screenshot({path:process.env.ENTRY_SCREENSHOTS+(src.includes('course')?'course':'shelf')+'.png'});
        assert(await form.evaluate(f=>f.scrollWidth<=f.clientWidth+1));
        for(const v of ['','0','76','1.5']){
          await field.fill(v);assert.equal(await field.evaluate(e=>e.checkValidity()),false);
        }
        await field.fill(String(n));
        await Promise.all([p.waitForURL(u=>u.pathname===entry),form.locator('button').tap()]);
        const url=new URL(p.url());
        assert(!url.searchParams.has('room')&&!url.searchParams.has('token'));
        assert.equal(url.searchParams.get('p'),String(n));
        const matched=book.filter(t=>t.pages.includes(n));
        if(matched.length===1){
          assert(await p.locator('#task').isVisible());
          assert.equal(await p.evaluate(()=>active),matched[0].key);
          assert.equal(url.searchParams.has('open'),false);
          assert(await p.locator('#form').isVisible());
          await p.locator('#choose').tap();
          assert.equal(await p.locator('#find').inputValue(),String(n));
        }else{
          assert(await p.locator('#picker').isVisible());
          assert.equal(await p.locator('#find').inputValue(),String(n));
          for(const q of matched)assert(await p.locator('#choices [data-key="'+q.key+'"]').isVisible(),q.key);
        }
        assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
        count++;
      };
      for(const n of [4,5,10,12,31,34,38,51,63,65,75])await test(n);
      for(const [n,lesson] of [[64,'d03'],[66,'d01'],[79,'52']]){
        await p.goto(origin+src+'?room=ignore&token=ignore');
        if(src.includes('course'))await p.locator('#book-readers > summary').tap();
        const edition=p.locator('.oge-reader-page select[name=edition]'),field=p.locator('#oge-reader-p');
        await field.fill('79');
        assert.equal(await field.evaluate(e=>e.checkValidity()),false);
        await edition.selectOption('79');
        assert.equal(await field.evaluate(e=>e.checkValidity()),true);
        await field.fill('80');
        assert.equal(await field.evaluate(e=>e.checkValidity()),false);
        await field.fill(String(n));
        await Promise.all([p.waitForURL(u=>u.pathname===entry),field.press('Enter')]);
        await p.locator('#task').waitFor();
        const url=new URL(p.url());
        assert.equal(url.searchParams.get('edition'),'79');
        assert.equal(url.searchParams.get('p'),String(n));
        assert.equal(url.searchParams.get('t'),lesson);
        assert(!url.searchParams.has('room')&&!url.searchParams.has('token'));
        assert.equal(await p.evaluate(()=>active),lesson);
        count++;
      }
      await p.goto(origin+src);
      if(src.includes('course'))await p.locator('#book-readers > summary').tap();
      await p.locator('a[href="/books/oge-practice/?edition=79"]').tap();
      await p.waitForURL(u=>u.pathname===entry);
      assert.equal(await p.locator('#edition').inputValue(),'79');
    }
    const registry=require('./ege-books-1028/printed-2027.json');
    for(const [book,selector,form] of [['base','#ege-baza','#stepAnswerForm'],['profile','#ege-profil','#current-step']]){
      await p.goto(origin+'/books/');
      const first=p.locator(selector+' .first-lesson');
      assert.equal(await first.getAttribute('href'),registry[book][0]);
      assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
      await first.tap();
      await p.locator(form).waitFor();
      assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
    }
    await p.goto(origin+'/trainers/oge-course/#book-readers');
    assert(await p.locator('#book-readers .oge-reader-page').isVisible());
    await p.goto(origin+entry);
    const next={
      '01':'/trainers/oge-basics/fraction-meaning.html',
      '07':'/oge/skills/?topic=n5&route=task:n5-q-paper-cutting',
      '14':'/trainers/oge-basics/order-of-operations.html',
      '19':'/trainers/oge-basics/order-of-operations.html',
      '42':'/trainers/oge-basics/percentages/percent-of-number-and-whole.html',
      '52':'/oge/skills/?topic=n6&route=task:n6-q-actions',
      d04:'/oge/skills/?topic=n9&route=task:n9-q-linear'
    };
    for(const [k,url] of Object.entries(next)){
      for(const help of [false,true]){
        const report=await p.evaluate(({k,help})=>{
          localStorage.clear();records.clear();
          const c=data.get(k);openCard(k,c.pages[0]);record=blank();save();draw();
          const first=$('more').querySelector('a').href,original=$('course').href;
          for(const q of c.problems){
            if(help)$('help').click();
            $('answer').value=q.answer;$('form').requestSubmit();
            if(record.i!==2)$('next').click();
          }
          // After task 3 the primary link moves next to the result. The old
          // destination remains available below, inside the optional links.
          const complete=$('course').href,secondary=$('deep').href;
          const firstLink=$('task').querySelector('#continueLesson a, #more a').href;
          const primary=$('course').classList.contains('primary') && !$('continueLesson').hidden &&
            $('continueLesson').firstElementChild===$('course') && $('more').querySelector('a')===$('deep') && !$('deep').hidden;
          const overflow=document.documentElement.scrollWidth>innerWidth+1;
          openCard(k,c.pages[0],false,1);
          return {first,original,complete,secondary,firstLink,primary,overflow,later:$('recallFull').href};
        },{k,help});
        assert.equal(report.original,origin+book.find(row=>row.key===k).current,k);
        assert.equal(report.secondary,report.original,k);
        assert(report.primary&&!report.overflow,k);
        for(const target of ['first','firstLink','complete','later'])assert.equal(report[target],origin+url,k+' '+target);
        const dest=new URL(origin+url),file=path.join(source,dest.pathname,dest.pathname.endsWith('/')?'index.html':'');
        assert(fs.existsSync(file),file);
      }
    }
    await p.goto(origin+entry);
    const paperLink=p.locator('.paper-option a');
    assert.equal(await paperLink.getAttribute('href'),origin+entry+'review-sheets.pdf');
    assert(fs.readFileSync(path.join(source,entry,'review-sheets.pdf')).subarray(0,5).toString()==='%PDF-');
    assert.equal(await p.evaluate(()=>all.every(c=>Number.isInteger(paperPages[c.key])&&paperPages[c.key]>=2&&paperPages[c.key]<=24&&paperPages[c.key]%2===0)),true);
    for(let i=1;i<=25;i++){
      await p.locator('#find').fill('№'+i);
      assert(await p.locator('#choices [data-key]').count(),'no results '+i);
    }
    if(width===320){
      await p.setViewportSize({width:320,height:350});
      await p.goto(origin+entry+'?t=01&p=4');
      await p.evaluate(()=>{localStorage.clear();records.clear();openCard('01',4);record=blank();save();draw();});
      for(let i=0;i<2;i++){
        await p.locator('#answer').fill(await p.evaluate(()=>String(item().wrong)));
        await p.locator('#answer').press('Enter');
        const rect=await p.locator('#tip').boundingBox();
        assert(rect.y>=-1&&rect.y+rect.height<=351,'help is off-screen');
      }
      await p.goto(origin+entry+'?t=01&p=4&review=1');
      assert.match(await p.locator('#recallNote').innerText(),/на бумаге/);
      await p.setViewportSize({width:320,height:780});
    }
    const result=await p.evaluate(()=>{
      let single=0,ambiguous=0,other=0;
      for(const e of ['75','79']){
        for(let n=1;n<=Number(e);n++){
          history.replaceState(null,'','?edition='+e+'&open=1&p='+n);routeFromAddress();
          const exact=all.filter(t=>pages(t).includes(n));
          if(exact.length===1){
            if($('task').hidden||active!==exact[0].key||fromPage!==n)throw Error('wrong topic '+e+'/'+n);
            single++;
          }else{
            if($('picker').hidden||$('find').value!==String(n))throw Error('picker '+e+'/'+n);
            if(!$('choices').children.length)throw Error('empty page '+e+'/'+n);
            if(exact.length>1)ambiguous++;else other++;
          }
        }
      }
      return {single,ambiguous,other};
    });
    assert.equal(result.single+result.ambiguous+result.other,154);
    assert.deepEqual(errors,[]);console.log(width,count,result);await c.close();
  }
 }finally{await b.close()}
})().catch(err=>{console.error(err);process.exitCode=1;});
