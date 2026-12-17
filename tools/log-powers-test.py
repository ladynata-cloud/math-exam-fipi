"""Run with Python Playwright. Set BROWSER_BIN to use a local Chromium binary."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright

source = (Path(__file__).resolve().parents[1] / 'trainers/log-powers/index.html').as_uri()
answers = [[3,1,0,-2],[3,28,25,8,9],[3/2,-1/2,-1/2,2/3,-3,3/2],
           [1,2,-1,3,1],[-3,-1,4,-3,-5/2],[-2,9,-2/3,2,-1,1],
           [3,0,-1,28,9,125,3/2,-3/2,1/2,1,4,-1,-1/2,7/2,-5/6]]
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv('BROWSER_BIN'),args=['--disable-gpu'])
    page = browser.new_page(reduced_motion='reduce')
    errors = []
    page.on('pageerror',lambda e: errors.append(str(e)))
    for width in (360, 1152):
        page.set_viewport_size({'width':width,'height':810})
        page.goto(source+'#homework-15')
        page.wait_for_function('group===6 && index===14')
        assert page.evaluate("parse('−1,5')===-1.5 && parse('-3/2')===-1.5 && parse('2/0')===null && parse('')===null && parse('1 2')===null")
        assert page.evaluate('all.map(a=>a.map(t=>t.answer))')==answers
        result = page.evaluate("""() => {
          function check(ok){if(!ok) throw Error(key()+' step '+at+' '+$('main').innerText)}
          function fit(){check(document.documentElement.scrollWidth<=innerWidth+1)}
          let steps=0;
          for(let g=0;g<all.length;g++) for(let i=0;i<all[g].length;i++){
            start(g,i,false);fit();
            for(let k=0;k<cur().steps.length;k++){
              const s=cur().steps[k];check(k===at);steps++;
              $('hint').click();check($('msg').innerText.length>12);fit();
              function input(x){if(s.opts){document.querySelector('[data-pick="'+x+'"]').click()}
                else {$('ans').value=String(x);$('check').click()}}
              input(s.opts?(s.a+1)%s.opts.length:(s.a===0?1:-s.a));
              check($('msg').querySelector('.warn'));fit();
              $('hint').click();check($('msg').querySelector('.help'));
              input(s.a);check($('next'));fit();
              if(k<cur().steps.length-1)$('next').click();
            }
            check(todo.has(key()));$('again').click();check(solo);
            $('ans').value=String(cur().answer).replace('.',',');$('check').click();
            check(done && !todo.has(key()));fit()
          }
          return [steps,result.size,todo.size]
        }""")
        assert result == [171,46,0], result
        page.evaluate('start(2,1)')
        page.fill('#ans','2')
        page.press('#ans','Enter')
        assert 'обратное' in page.inner_text('#msg')
        page.click('#ref')
        assert page.locator('.rule').count()==6
        page.click('#close')
        page.click('#hw')
        page.click('#learn')
        page.click('#show')
        page.click('#next')
        page.click('#lesson')
        assert page.evaluate('group===2 && index===1')
        print(width,result)
    assert not errors, errors
    browser.close()
