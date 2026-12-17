'use strict';
// Run with Playwright. Serves only local assets, no board service or external traffic.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {chromium} = require('playwright');
const root = path.resolve(__dirname,'..');
const files = {20:'equations',21:'word-problems',22:'functions-graphs'};
const cards = {
  20:'#body .qbox',
  21:'#content > .card',
  22:'.panel:not(.hidden) .mode-host[data-mode="marathon"]'
};
// Independent expected values for the extra questions. Each incorrect input
// represents a real intermediate value or a specific error in that question.
const fixtures = {
  A:[12,12+2,'a + 4b'], B1:[0,-3-2+2,'x + 3'], B2:[3,-2,'−1'],
  product:[2,[-1,3,-2].length,'x = −1'], squares:[-3,3,'x − 3'], B5:[1,1+1,'знаменатель'],
  BIQ:[6,Math.max(-1,2,-2,3),'x² − x'], SQ:[2,2+2,'дискриминант'], POW:[8,(27-3)/6,'знаменателе'],
  addition:[4,5-4,'x² = 4'], substitution:[8,-1+4,'x = 4'], multiple:[1,33/11,'утроенной'],
  radical:[3,[2,3].length,'0 < 0'], denominator:[3,[-1,0,1,2,3].length,'±2'],
  DR:[6,[-1,0,1,2].length,'−2 и 3'], QI:[6,[-2,-1,0,1].length,'знак <'], DS:[3,[0,1,2,3].length,'≤'],
  SYM:[25,Math.sqrt(13+2*6),'квадрат суммы'],
  t1:[48,132-12*4,'из B'], t2:[1,60*(60/15-60/20),'час'], t3:[40,120/4,'первого'],
  t4:[50,240/(120/40+120/60),'среднее арифметическое'], t5:[12,12-2,'длина круга'],
  t6:[12,12-2,'по течению'], t7:[1080,(76-4)/3.6*15,'м/с'], t8:[52.5,150/(90/45+60/60),'два часа'],
  t9:[10,6*10,'производительность'], t10:[6,30*.2/.75,'75 %'], t11:[10,40-10,'втором сосуде'],
  parline:[2,[-1,1,3].length,'x − 2 = 1'], parhyp:[3,[-1,1].length,'x > 1'],
  absquad:[4,[-Math.sqrt(8),0,Math.sqrt(8)].length,'x² = 0'], xabsx:[4,[-2,0,2].length,'один раз'],
  sqminuslin:[0,[-1,3].length,'2x + 3'], alinplusquad:[2,[-1].length,'x = −1'],
  inv_kx:[2,1/(.5**2),'ордината'], shift_m:[4,3+4,'высота'], parab_kx:[0,4-4-5,'касательных']
};

async function open(browser, n, width) {
  const page = await browser.newPage({viewport:{width,height:880},reducedMotion:'reduce'});
  const errors = [];
  page.on('pageerror',e => errors.push(e.message));
  page.setDefaultTimeout(15000);
  await page.route('**/*', route => {
    const url = new URL(route.request().url());
    const resolved = path.resolve(root, '.' + decodeURIComponent(url.pathname));
    if (url.origin !== 'https://mathexam.test' || !resolved.startsWith(root+path.sep) || !fs.existsSync(resolved) || !fs.statSync(resolved).isFile()) return route.fulfill({status:404,body:''});
    return route.fulfill({path:resolved});
  });
  await page.addInitScript(() => {
    let s = 1234567;
    Math.random = () => { s = (1664525*s+1013904223)>>>0; return s/4294967296; };
  });
  await page.goto('https://mathexam.test/trainers/oge-task'+n+'-'+files[n]+'.html');
  const card = page.locator(cards[n]);
  await card.locator('.oca-format').waitFor({state:'attached'});
  assert.equal(await card.locator('.oca-format').isVisible(),n!==22);
  return {page,card,errors};
}

// Use the existing pickers and native solution buttons to cover the entire
// bank in one browser. A separate pass exercises keyboard and native grading.
async function allLessons(browser,n) {
  const {page,errors} = await open(browser,n,320);
  const seen = await page.evaluate(({n,selector,fixtures})=>{
    const seen = [];
    const assert = (value,msg) => {if (!value) throw new Error(n+' '+msg);};
    const card = () => document.querySelector(selector);
    const scan = () => window.OgeCourseAlgebraShared.scan();
    const use = (root, label) => {
      const b = [...root.querySelectorAll('button')].find(x=>x.textContent.trim()===label);
      assert(b,'button '+label); b.click(); scan();
    };
    const read = () => card().querySelector('[data-method]').dataset.method;
    const noOverflow = msg => assert(document.documentElement.scrollWidth <= innerWidth + 1, msg+' scrollWidth='+document.documentElement.scrollWidth);
    function checkPreview(key,box = card().querySelector('.oca-format').nextElementSibling) {
      const inputs = box.querySelectorAll('.ivfields .numin');
      ['-2','3'].forEach((v,i)=>{ inputs[i].value=v; inputs[i].dispatchEvent(new Event('input',{bubbles:true})); });
      const preview = () => box.querySelector('.ivpreview').textContent.replace(/\s/g,'');
      const buttons = box.querySelectorAll('.rowset button');
      buttons[0].click(); assert(preview()===(key==='DS'?'[-2;3]':'(-2;3)'),key+' interval '+preview());
      buttons[1].click(); assert(preview()===(key==='DS'?'(−∞;-2]∪[3;+∞)':'(−∞;-2)∪(3;+∞)'),key+' rays '+preview());
    }
    function exercise(key) {
      const host = card();
      const plan = host.querySelector('[data-method]');
      assert(host.querySelectorAll('.minimal-hint > button').length===1,key+' single native hint toggle');
      assert(plan.dataset.method===key,'expected method '+key+' got '+plan.dataset.method);
      assert(!plan.open && host.querySelector('.oca-transfer').hidden,key+' fresh exercise');
      const text = host.querySelector('.oca-work textarea');
      text.value='Моя запись '+key; text.dispatchEvent(new Event('input',{bubbles:true}));
      plan.open=true; const first=plan.querySelector('p').textContent;
      assert(first.endsWith('?'), key+' action question '+first);
      use(plan,'Объяснить первый шаг');
      assert(!plan.querySelectorAll('p')[1].hidden && plan.querySelectorAll('p')[1].textContent.length>40,key+' reasoning');
      use(plan,'Записать свой шаг');
      assert(document.activeElement===text,key+' write focus');
      use(host,'К ответу ↓');
      assert(!host.querySelector('.oca-format').hidden && document.activeElement===host.querySelector('.oca-format'),key+' answer focus');
      if (key==='DS'||key==='QI') checkPreview(key);
      if (key==='t11') assert(/поле а.*поле б.*каждого числа/.test(host.querySelector('.oca-format').textContent),key+' two answers');
      use(host,'Хочешь подсказку?');
      const help=host.querySelector('.minimal-help');
      assert(!help.hidden && help.querySelector('.sstep,.stepcard,.gview'),key+' native same-problem help');
      if (key==='DS' || key==='QI') {
        let active=help.querySelector('.sstep.active');
        for(let i=0;i<15 && active && !active.querySelector('.ivfields');i++) {
          const next = [...active.querySelectorAll('button')].find(b=>/^Показать шаг|^Понятно/.test(b.textContent));
          assert(next,key+' step'); next.click(); scan(); active=help.querySelector('.sstep.active');
        }
        assert(active && active.querySelector('.ivfields'),key+' preview in step');
        checkPreview(key,active);
      }
      const solution=help.querySelector(':scope > details');
      solution.open=true;
      if (n===21) {
        const buttons=[...solution.querySelectorAll('.btnrow .reveal')];
        assert(buttons.length===(key==='t11'?2:1),key+' answer count');
        buttons.forEach((b,i)=>{
          b.click();scan();
          if (!i && key==='t11') assert(host.querySelector('.oca-transfer').textContent.includes('Остался один ответ'),'partial answer');
        });
      } else use(solution,n===20?'Показать ответ и решение':'Показать ответ');
      use(host,'Убрать подсказку');
      const output = host.querySelector('.oca-transfer');
      const before = JSON.stringify(localStorage);
      use(output,'Решить на других числах →');
      const [wrong,correct,cue] = fixtures[key];
      const field = output.querySelector('input');
      const result = () => output.querySelector('.oca-transfer-result').textContent;
      const grade = value => { field.value=String(value).replace('.',','); use(output,'Сверить число'); };
      const proof = output.querySelector('.oca-transfer-proof');
      assert(proof.hidden && !result(),key+' no initial hint');
      grade(''); assert(result().includes('число') && proof.hidden,key+' empty');
      grade(wrong); assert(result().includes(cue) && !field.disabled && proof.hidden,key+' wrong answer '+result());
      noOverflow(key+' retry');
      const specific=result();
      grade(731); assert(result()!==specific && result().length>35 && proof.hidden,key+' second retry');
      grade(correct); assert(result().includes('Число верно') && !proof.hidden && field.disabled,key+' solution '+result());
      assert(proof.querySelector('a').getAttribute('href').startsWith('oge-task'+(n+1)+'-'),key+' next topic');
      assert(text.value==='Моя запись '+key,key+' retained note');
      assert(JSON.stringify(localStorage)===before,key+' independent score unchanged');
      noOverflow(key+' complete'); seen.push(key);
    }
    if (n===20) {
      const topics=[['A'],['B1'],['B2'],['product','squares'],['B5'],['BIQ'],['SQ'],['POW'],['addition','substitution','multiple'],['radical','denominator'],['DR'],['QI','DS'],['SYM']];
      topics.forEach((keys,i)=>{
        document.querySelectorAll('#picker .mcard')[i].click();scan();
        for (let j=0;j<80 && keys.some(k=>!seen.includes(k));j++) {
          const key = read(); assert(keys.includes(key),'unknown type '+key);
          if (!seen.includes(key)) exercise(key);
          use(card(),'Другая задача →');
        }
      });
    } else if (n===21) {
      for(let i=0;i<11;i++) {
        document.querySelector('#rail [data-idx="'+i+'"]').click();scan();exercise('t'+(i+1));
      }
    } else {
      const topics=[['parline','parhyp'],['absquad','xabsx','sqminuslin','alinplusquad'],['inv_kx','shift_m','parab_kx']];
      topics.forEach((keys,i)=>{
        document.querySelectorAll('.mod-btn')[i].click();scan();
        keys.forEach((k,j)=>{card().querySelectorAll('.sub-chips button')[j+1].click();scan();exercise(k);});
      });
    }
    return seen;
  }, {n,selector:cards[n],fixtures});
  assert.deepEqual(errors,[]);
  await page.close();
  return seen;
}

async function learner(browser, n, width) {
  const {page,card,errors}=await open(browser,n,width);
  const button=(label,root=card)=>root.getByRole('button',{name:label,exact:true});
  const data=card.locator('.oca-transfer');
  const field=card.locator('.oca-work textarea');
  const shot=async name=>{
    if(process.env.OGE_WRITTEN_SHOTS)
      await page.screenshot({path:path.join(process.env.OGE_WRITTEN_SHOTS,'written-'+n+'-'+width+'-'+name+'.png')});
  };
  if (n===22) {
    await card.locator('.minimal-results > summary').click();
    await card.locator('.sub-chips button').nth(1).click();
    await card.locator('[data-method="parline"] > summary').waitFor();
    await card.locator('.minimal-results > summary').click();
  }
  const key=await card.locator('[data-method]').getAttribute('data-method');
  await card.locator('[data-method] summary').click();
  await button('Объяснить первый шаг').click();
  await button('Записать свой шаг').click();
  await field.fill('Рассуждаю. Проверяю условие.');
  await button('К ответу ↓').click();
  await shot('format');
  if(n===20){
    const [wrong,correct]=await card.locator('.prompt').evaluate(el=>{
      const term=x=>Number(x.textContent.match(/\+\s*(\d+)\s*$/)[1]);
      const k=Number(el.textContent.match(/=\s*(\d+)\s*$/)[1]);
      const v=term(el.querySelector('.fnum'))*(1-k);
      return [v,v+term(el.querySelector('b'))];
    });
    const answer=card.locator(':scope > div:not(.minimal-hint) .numin').first();
    await answer.fill(String(wrong));await button('Проверить').click();
    await data.getByText(/значение части с буквами/).waitFor();
    await answer.fill(String(correct));await button('Проверить').click();
  } else if(n===21){
    const [wrong,correct]=await card.locator('.problem').evaluate(el=>{
      const [stop,d,a,b]=[...el.querySelectorAll('b')].map(t=>parseFloat(t.textContent));
      const fromB=Math.round((d+a*stop/60)/(a+b)*b);
      return el.querySelector('.q').textContent.includes('второй') ? [d-fromB,fromB] : [fromB,d-fromB];
    });
    const answer=card.locator(':scope > div:not(.minimal-hint) .af input:visible').first();
    await answer.fill(String(wrong));await button('Проверить').click();
    await data.getByText(/от другого города/).waitFor();
    await answer.fill(String(correct));await button('Проверить').click();
  } else {
    const point=await card.evaluate(host=>host.__problem.atoms.find(a=>a.type==='point')?.v.toString());
    await button('+ отдельное значение').click();
    await card.locator('.ans-host .v-dec').first().fill(point || '0');
    await button('Проверить').click();
    await data.getByText(/одну высоту/).waitFor();
    await card.locator('.ans-host .ab-rm').click();
    const atoms=await card.evaluate(host=>host.__problem.atoms.map(a=>a.type==='point'?[a.v.toString()]:[a.lo.toString(),a.hi.toString(),a.loCl?'[':'(',a.hiCl?']':')']));
    for (const atom of atoms) {
      await button(atom.length===1?'+ отдельное значение':'+ промежуток').click();
      const row=card.locator('.ans-host .ab-row').last();
      for(let i=0;i<Math.min(atom.length,2);i++) await row.locator('.v-dec').nth(i).fill(atom[i]);
      if(atom.length!==1) {
        await row.locator('select').nth(0).selectOption(atom[2]);await row.locator('select').nth(1).selectOption(atom[3]);
      }
    }
    await button('Проверить').click();
  }
  await button('Решить на других числах →').click();
  const item = data.locator('.oca-transfer-row input');
  const [wrong,right,cue]=fixtures[key];
  await item.fill(String(wrong));await item.press('Enter');
  assert.match(await data.locator('.oca-transfer-result').innerText(),new RegExp(cue.replace(/[+]/g,'\\+')));
  await shot('retry');
  await item.fill(String(right));await button('Сверить число',data).click();
  const model=data.locator('.oca-transfer-model');
  await model.waitFor();
  const draw=async(value)=>{
    await model.locator('input[type=range]').evaluate((el,v)=>{el.value=String(v);el.dispatchEvent(new Event('input',{bubbles:true}));},value);
    return model.locator('p').last().innerText();
  };
  if(n===20){
    for(let b=0;b<=4;b++){
      const a=12-4*b, den=a+b-3;
      const caption=await draw(b);
      assert.deepEqual(await model.locator('.oca-model-values span').allTextContents(),['a = '+a,'b = '+b]);
      if (den) assert(caption.includes('равен '+den+'.') && caption.includes('равно 14'));
      else assert.match(caption,/не определена/);
    }
  } else if(n===21) {
    for(const mins of [0,15,30,45,60]) {
      const t=(132+24*mins/60)/36, a=Math.round(24*(t-mins/60)), b=132-a;
      const caption=await draw(mins);
      assert(caption.includes(a+' км') && caption.includes(b+' км'));
      const parts=await model.locator('.oca-model-road span').evaluateAll(list=>list.map(el=>[el.textContent,el.getBoundingClientRect().width]));
      assert.deepEqual(parts.map(pair=>pair[0]),['A · '+a+' км',b+' км · B']);
      assert(Math.abs(parts[0][1]/parts[1][1]-a/b)<.001);
    }
  } else {
    for(const [m,count] of [[-2,0],[-1,0],[-.5,1],[0,2],[.5,3],[1,3],[1.5,2],[2,2]]) {
      assert((await draw(m)).includes('равно '+count+'.'));
      const dots=await model.locator('circle').evaluateAll(list=>list.map(dot=>[Number(dot.getAttribute('cx')),Number(dot.getAttribute('cy')),dot.getAttribute('fill')]));
      assert.deepEqual(dots.slice(0,2),[[138,119,'#236548'],[138,183,'white']]);
      assert.equal(dots.length-2,count,'intersection marks m='+m);
      dots.slice(2).forEach(([cx,cy,fill])=>{
        const u=(cx-106)/32;
        assert(Math.abs((u<=1 ? u*u : u-2)-m)<1e-8);
        assert.equal(cy,151-32*m);
        assert.equal(fill,'#aa4b16');
      });
    }
    await draw(1);
  }
  await model.scrollIntoViewIfNeeded();
  await shot('model');
  assert.equal(await field.inputValue(),'Рассуждаю. Проверяю условие.');
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  const next=await data.locator('.oca-next-topic').getAttribute('href');
  assert(fs.existsSync(path.join(root,'trainers',next)));
  assert.equal(await button('Другая задача →').count(),n===22?1:0,'One action to get the next full task');
  await button(({20:'Дальше →',21:'Следующая задача →',22:'Другая задача →'})[n]).click();
  await card.locator('.oca-transfer[hidden]').waitFor({state:'attached'});
  assert.equal(await card.locator('.oca-transfer').count(),1);
  assert.equal(await card.locator('.oca-format').count(),1);
  assert.deepEqual(errors,[]);
  await page.close();
}

async function isolatedModes(browser,n) {
  const {page,errors} = await open(browser,n,390);
  const url = page.url();
  const absent = async host => {
    await host.locator('html[data-oge-algebra-experience="ready"]').waitFor({state:'attached'});
    assert.equal(await host.locator('.oca-format,.oca-transfer,.oca-personal,.oca-jump').count(),0);
  };
  for (const query of ['board=1','learning=1','groupLesson=1','embed=1','mode=exam']) {
    await page.goto(url+'?'+query);
    await absent(page);
  }
  await page.setContent('<iframe src="'+url+'"></iframe>');
  await absent(page.frameLocator('iframe'));
  assert.deepEqual(errors,[]);
  await page.close();
  console.log('Passed isolated classroom modes and frame '+n);
}

async function extraFigures(browser,n,width) {
  const {page,card,errors} = await open(browser,n,width);
  const button = label=>card.getByRole('button',{name:label,exact:true});
  const key = n===20 ? 'DS' : 'parab_kx';
  await page.evaluate(({n,selector})=>{
    const scan = () => window.OgeCourseAlgebraShared.scan();
    if (n===20) {
      document.querySelectorAll('#picker .mcard')[11].click();scan();
      for (let i=0;i<30 && !document.querySelector(selector+' [data-method="DS"]');i++) {
        document.querySelector(selector+' .minimal-new').click();scan();
      }
    } else {
      document.querySelectorAll('.mod-btn')[2].click();scan();
      document.querySelectorAll(selector+' .sub-chips button')[3].click();scan();
    }
  },{n,selector:cards[n]});
  await card.locator('[data-method="'+key+'"] > summary').waitFor();
  await button('Хочешь подсказку?').click();
  await card.locator('.minimal-help > details > summary').first().click();
  await button(n===20 ? 'Показать ответ и решение' : 'Показать ответ').click();
  await card.locator('.minimal-hint > button').first().click();
  await button('Решить на других числах →').click();
  const item=card.locator('.oca-transfer-row input');
  const [wrong,,cue]=fixtures[key];
  await item.fill(String(wrong));await item.press('Enter');
  assert((await card.locator('.oca-transfer-result').innerText()).includes(cue));
  await button('Как оформить решение?').click();
  assert.match(await card.locator('.oca-transfer-result').innerText(),/Разбор открыт/);
  assert(await item.isDisabled());
  const model=card.locator('.oca-transfer-model');
  const slider=model.getByRole('slider');
  await slider.press('Home');
  for (let t=n===20 ? -1 : -5;t<=(n===20 ? 4 : 5);t++) {
    assert.equal(await slider.inputValue(),String(t));
    const caption=await model.locator('p').last().innerText();
    const graph=await model.locator('svg').evaluate(svg=>({
      labels:[...svg.querySelectorAll('text')].map(el=>el.textContent),
      nodes:[...svg.querySelectorAll('circle')].map(el=>[Number(el.getAttribute('cx')),Number(el.getAttribute('cy')),el.getAttribute('fill')]),
      arrow:svg.querySelector('.oca-selected')?.getAttribute('transform')
    }));
    if (n===20) {
      const delta=(2*t-1)**2-(t+2)**2;
      assert(caption.includes('равно '+delta+'.'));
      assert(caption.includes(t===3?'Оба конца входят':delta>0?'не подходит':'число подходит'));
      assert.deepEqual(graph.labels,['-1','0','1','2','3','4','+','−','+','−1/3']);
      assert.deepEqual(graph.nodes,[[56,52,'#216342'],[216,52,'#216342']]);
      assert.equal(graph.arrow,'translate('+(72+48*t)+' 0)');
    } else {
      // Directly substitute every possible integer x on this graph. At
      // these eleven k values all real roots are integral or absent.
      const roots=[-4,-3,-2,-1,0,2,3,4].filter(x=>-x*x-4===t*x);
      assert(caption.includes('дискриминант равен '+(t*t-16)+'.'));
      assert(caption.includes(t===-5?'точка выколота':Math.abs(t)===4?'касается':t===5?'Два пересечения':'Нет действительных'));
      assert.deepEqual(graph.labels,['x','y','−10','−20','-4','-1','1','4']);
      assert.deepEqual(graph.nodes,[[177,78,'white'],...roots.map(x=>[150+27*x,23+11*(x*x+4),'#aa4b16'])]);
    }
    if(process.env.OGE_WRITTEN_SHOTS) await model.screenshot({path:path.join(process.env.OGE_WRITTEN_SHOTS,'written-'+n+'-'+width+'-'+key+t+'.png')});
    await slider.press('ArrowRight');
  }
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  assert.deepEqual(errors,[]);
  await page.close();
  console.log('Passed '+key+' boundary labels, markers and explanations at every slider position @ '+width);
}

(async()=>{
  const browser=await chromium.launch({headless:true});
  try {
    for(const n of [20,21,22]) await isolatedModes(browser,n);
    for(const width of [320,390,1280]) for (const n of [20,22]) await extraFigures(browser,n,width);
    const seen=[];
    for (const n of [20,21,22]) {
      const methods=await allLessons(browser,n);
      seen.push(...methods);
      console.log(n+': '+methods.join(', '));
    }
    assert.deepEqual(seen.sort(),Object.keys(fixtures).sort());
    for(const width of [320,390,1280]) for(const n of [20,21,22]) {
      await learner(browser,n,width);
      console.log('Passed keyboard, native correction, working notes, model and next task '+n+' @ '+width);
    }
    console.log('OGE_WRITTEN_ALGEBRA_OK '+seen.length+' contextual tasks, typed errors, corrections and written solutions');
  } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1;});
