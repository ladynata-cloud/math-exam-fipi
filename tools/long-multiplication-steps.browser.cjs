const { chromium }=require('playwright'), fs=require('fs'), path=require('path'), assert=require('assert/strict');
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH || undefined});
  try {
  const root=path.resolve(__dirname,'..');
  const page=await browser.newPage({viewport:{width:360,height:750}});
  const errors=[];
  page.on('pageerror', e=>errors.push(String(e)));
  await page.route('**/*', async r=>{
    const u=new URL(r.request().url());
    if(u.origin!=='https://mathexam.space')return r.abort();
    const file=path.resolve(root,'.'+u.pathname);
    if(file.startsWith(root+'/')&&fs.existsSync(file)&&fs.statSync(file).isFile())return r.fulfill({path:file});
    return r.abort()
  });
  const url='https://mathexam.space/trainers/trainers/long-multiplication.html';
  await page.goto(url);
  await page.reload();
  await page.locator('#startBtn').click();
  await page.locator('#digitAns').fill('2');
  await page.locator('#carryAns').fill('4');
  await page.locator('#carryAns').press('Enter');
  assert((await page.locator('#colOut').innerText()).includes('…2'));
  await page.locator('#resetBtn').click();
  for (const width of [320,360,390,820,830,1280]) {
    await page.setViewportSize({width,height:720});
    const res=await page.evaluate(()=>{
      const id=s=>document.getElementById(s);
      const col=id('colOut'),status=id('status');
      let count=0,steps=0;
      const check=(ok,msg)=>{if (!ok)throw Error(msg+' '+status.innerText+'\n'+col.textContent)};
      const widthOk=()=>check(document.documentElement.scrollWidth<=innerWidth,'page overflow '+document.documentElement.scrollWidth);
      function start(a,b,strict=true,need=true) {
        id('aIn').value=a;id('bIn').value=b;id('strictMode').checked=strict;id('needFinal').checked=need;
        id('startBtn').click();
      }
      function answer(a,b,incorrect) {
        id('digitAns').value=a;id('carryAns').value=b;
        id('checkBtn').click();
        check(status.classList.contains(incorrect?'bad':'ok'),'expected '+a+','+b+' '+incorrect);
        steps++;
      }
      function lite(a,b,incorrect) {
        id('digitControl').value=a;id('partAns').value=b;
        id('checkBtn').click();
        check(status.classList.contains(incorrect?'bad':'ok'),'expected lite '+a+','+b+' '+incorrect);
        steps++;
      }
      function final(a,incorrect) {
        id('finalAns').value=a;
        id('checkBtn').click();
        check(status.classList.contains(incorrect?'bad':'ok'),'expected product '+a+' '+incorrect);
        steps++;
      }
      widthOk();
      start(0.3,9);check(status.classList.contains('bad'),'0.3 accepted');
      start(105,9);answer(5.9,4,true);answer(5,3,true);check(status.innerText.includes('45'),'bad carry hint');
      answer(5,4);answer(0,0,true);check(status.innerText.includes('перенос 4'),'missing carry hint');
      answer(4,0);answer(9,0);final(945.2,true);final(945);
      check(id('logOut').textContent.includes('0 × 9 + 4 = 4'),'missing carry in log');
      start(107,105,false);lite(5,535);lite(1,107,true);check(status.innerText.includes('Ноль'),'skipped zero');
      lite(0,107,true);check(status.innerText.includes('нулю'),'zero hint');lite(0,0);lite(1,10700,true);check(status.innerText.includes('без сдвига'),'shift hint');lite(1,107);
      final(1605,true);check(status.innerText.includes('535 + 0 + 10700'),'incorrect shifted sum');
      id('needFinal').click();check(status.innerText.includes('11235'),'failed auto');
      start(307,29,true,false);answer(3,6);id('strictMode').click();lite(9,2763);id('strictMode').click();answer(4,1);answer(1,0);answer(6,0);
      check(status.innerText.includes('8903'),'bad mode transition');
      function run(a,b,strict,need){
        start(a,b,strict,need);widthOk();
        const rows=[];
        for(const [i,d] of [...String(b)].reverse().entries()){
          const row=BigInt(a)*BigInt(d);
          if(strict){
            let c=0;
            for(const [j,v] of [...String(a)].reverse().entries()) {
              const total=Number(v)*Number(d)+c;
              const digit=Number(row/(10n**BigInt(j))%10n);
              c=Math.floor(total/10);
              answer(digit,c);
            }
          } else lite(d,String(row));
          rows.push(String(row*10n**BigInt(i)));
        }
        const product=String(BigInt(a)*BigInt(b));
        if(need)final(product);
        check(status.innerText.includes('Готово!')&&status.innerText.includes('= '+product+'.'),'final product wrong');
        const printed=col.textContent.split('\n').map(s=>s.trim());
        check(printed.at(-1)===product,'wrong display');
        check(printed.slice(3,-2).join('|')===rows.join('|'),'wrong rows '+rows+' vs '+printed);
        check(id('actions').style.display==='none','submit visible');
        widthOk();count++;
      }
      for(const [a,b] of [[107,105],[407,20],[120,30],[999,0],[0,101],[105,9],[347,56],[1,1],[9999,909],[1001,1010],['9999999999999999',99]]) {
        for(const strict of [true,false])for(const need of [true,false])run(a,b,strict,need);
      }
      run('1234567890123456789012345678901234567890',309,false,true);
      check(col.scrollWidth>col.clientWidth,'no local scroll');
      check(col.scrollLeft>0,'wrong default scroll');
      col.scrollLeft=0;check(col.scrollLeft===0,'cannot scroll to left');
      const dims=[innerWidth,document.documentElement.scrollWidth,col.clientWidth,col.scrollWidth];
      id('resetBtn').click();widthOk();
      id('randomBtn').click();widthOk();
      return {count,steps,dims};
    });
    console.log(width, res);
  }
  assert.deepEqual(errors,[]);
  } finally {await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});
