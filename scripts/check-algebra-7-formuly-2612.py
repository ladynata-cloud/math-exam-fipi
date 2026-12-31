"""Run with Python, playwright and Chromium. CHROMIUM may point to a local binary."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright

PAGE = (Path(__file__).resolve().parents[1] / "trainers/algebra-7-formuly-2612.html").as_uri()
# Independent input values in worksheet order. Exact text checks for the choices.
samples = [
    [[50],[3],"50² − 3²",[9,2491]],
    [[100],[3],"100² − 3²",[9,9991]],
    [[6],["0.2"],"6² − 0,2²",["0,04","35,96"]],
    [[1],["0,04"],"1² − 0,04²",["0.0016","0.9984"]],
    ["x² − 3x",[-15],[2]],
    ["12m − 15m²",[-8,10],[22]],
    ["2a² + 2ab²","−ab − b³","Подобных слагаемых нет"],
    ["2x⁴ − 5x³","−6x³ + 15x²",[-11]],
    [[9,4],[12],"9a² + 12ab + 4b²"],
    ["(3a − 2b)(3a − 2b)",[-12,4],"9a² − 12ab + 4b²"],
    [[6,-6],"В пункте в) они противоположны","9a² − 4b²"],
    ["24b","24bc",[121,97,121]],
    ["2¹¹ · 3¹¹",[10,10],[1,1],[6]],
    ["2¹² · 7¹²",[10,10],[2,2],[196]],
    ["3¹⁴ · 5¹⁴",[12,14],[2,0],[9]],
    ["3¹⁰ · 7¹⁰",[9,8],[1,2],[147]],
    ["2¹⁵ · 5¹⁵",[15,12],[0,3],[125]],
    ["2¹² · 3¹²",[12,12],[0,0],[1]],
    ["(3x + y)²","(9x² − y²)²",[81,-18,1],"−18x²y²",[1,4,-72]]
]
check_all = r"""
(samples)=>{
  const $=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)];
  const click=s=>$(s).click();
  const fill=(f,val)=>{f.value=String(val); f.dispatchEvent(new Event('input'))};
  const text=o=>o.innerHTML.replace(/<sup>(\d+)<\/sup>/g,(_,n)=>[...n].map(k=>'⁰¹²³⁴⁵⁶⁷⁸⁹'[k]).join('')).replace(/<[^>]*>/g,'').trim();
  let i=0,k=0,n=0;
  function verify(test,label){if(!test)throw Error([i,k,label].join(' / '))}
  function layout(){
    verify(document.body.scrollWidth<=innerWidth+1,'page overflow');
    for(let o of all('.sheet,.solve,.question,.formula,.field,.actions,.choice,.msg:not([hidden]),.work,.lines,.tags,.card')){
      verify(o.scrollWidth<=o.clientWidth+1,'overflow '+o.className+' '+o.innerText)
    }
  }
  for(const sample of samples){
    for(const answer of sample){
      n++;const step=$('.step').textContent;
      verify(step==='Шаг '+(k+1)+' из '+sample.length,'step '+step);
      layout(); click('#check');
      verify(!$('#feedback').hidden,'empty input');
      const fields=all('.fields input'),opts=all('.choice');
      if(fields.length){
        verify(fields.length===answer.length,'field count');
        fields.forEach((f,j)=>fill(f,j?answer[j]:i===0&&k===0?100:909));
      }else{
        const wrong=opts.find(b=>text(b)!==answer);
        verify(wrong,'wrong choice unavailable');wrong.click()
      }
      click('#check');
      verify(!$('#feedback').hidden&&$('#feedback').textContent.length>15,'diagnosis');
      if(i===0&&k===0)verify($('#feedback').textContent.includes('сумма'),'sum');
      if(fields.length>1)verify(fields[1].classList.contains('good'),'lost partial response');
      click('#help');verify(!$('#hint').hidden&&$('#hint').textContent.length>30,'hint');layout();
      click('#help');click('#check');click('#more');
      verify($('#hint').textContent.includes('Разбор шага'),'solution');
      layout();
      if(fields.length)fields.forEach((f,j)=>fill(f,answer[j]));
      else {
        const correct=opts.filter(b=>text(b)===answer);
        verify(correct.length===1,'choice '+answer+' in '+opts.map(text));correct[0].click();
      }
      click('#check'); k++;
    }
    verify($('#finished'),'not finished');layout();
    verify($('#score').textContent===Math.min(18,i+1)+' из 18','wrong score');
    if(i===17)click('#bonus');else if(i<17) click('#next');
    i++; k=0;
  }
  click('#results');verify($('#summary').textContent.includes('Решено 18 из 18'),'summary');
  verify($('#summary').textContent.includes('без подсказок в основной части — 0'),'assistance');
  verify($('#report').scrollWidth<=$('#report').clientWidth+1,'dialog overflow');
  return n
}
"""
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM"))
    errors, requests = [], []
    for width in (320,390,820,1366):
        page = browser.new_page(viewport={"width":width,"height":800})
        page.set_default_timeout(3000)
        page.on("pageerror",lambda e: errors.append(str(e)))
        page.on("request",lambda req: requests.append(req.url))
        page.goto(PAGE)
        home=page.locator('[data-mathexam-home-link]')
        assert home.get_attribute('href')=='/' and home.get_attribute('target')=='_self'
        assert home.bounding_box()['height']>=44
        home.click(trial=True)
        assert page.evaluate(check_all,samples)==69
        page.reload()
        assert page.inner_text('#score')=='18 из 18'
        page.click('#results')
        page.click('#reset')
        page.click('#cancel')
        page.click('#close')
        assert page.inner_text('#score')=='18 из 18'
        page.click('#results')
        page.click('#reset')
        page.click('#clear')
        assert page.inner_text('#score')=='0 из 18'
        page.fill('#f0','50')
        page.press('#f0','Enter')
        page.fill('#f0','3')
        page.reload()
        assert page.input_value('#f0')=='3'
        if width<801:
            page.click('#toggle')
        page.click('[data-section="2"]')
        page.get_by_text("x² − 3x",exact=True).click()
        page.click('#check')
        page.fill('#f0','15')
        page.click('.sign')
        page.click('#check')
        assert 'Шаг 3 из 3' in page.inner_text('.step')
        page.close()
        print(width, "px OK")
    page=browser.new_page()
    page.add_init_script("Object.defineProperty(window,'localStorage',{get(){throw Error('disabled')}})")
    page.goto(PAGE)
    assert 'запретил' in page.inner_text('#local')
    page.fill('#f0','50')
    page.click('#check')
    assert 'Шаг 2' in page.inner_text('.step')
    assert not errors, errors
    assert all(url==PAGE for url in requests), requests
    browser.close()
    print("ALGEBRA_7_STEPS_OK")
