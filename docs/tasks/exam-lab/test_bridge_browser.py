from pathlib import Path
from itertools import product
from fractions import Fraction as F
import json, os, re, hashlib
from playwright.sync_api import sync_playwright
p=Path(__file__).with_name('profile-fraction-bridge.html')
b=p.read_bytes(); sha=hashlib.sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest()
assert sha=='52db52a0702b911c96a7bd699aa976a9ea76bd4a',sha
d=json.loads(re.search(r'const data=(.*?);function parse',b.decode())[1])
# Independent rational arithmetic oracle, in displayed order.
expected=[(F(1,6)+F(5,6))/F(3,4),-7+12,F(3,4)-F(5,6),(5+7)/(3-2),F(2)/F(3,5),-8+11,-9+4,-6+15,F(1,3)+F(1,4),F(2,3)-F(5,6),F(5,8)-F(3,4),F(9+5,2),F(10-2,5-3),F(15+3,4-1),F(2)/F(3,4),F(3)/F(2,5),F(2)/F(-4,7),(F(1,6)+F(5,6))/F(3,4),(F(3,4)-F(1,4))/F(2,3),(F(11,12)+F(1,3))/F(-5,6)]
items=[d['start']]+d['probes']+[q for p in d['probes'] for q in p['repair']]+[d['ret']]+d['transfer']
assert len(items)==len(expected)==20
for q,e in zip(items,expected): assert F(*q['a'])==e,(q,e)
checks=0
widths=[320,390,768,1280]
probes=['5','-1/12','12','10/3']; repairs=[['3','-5','9'],['7/12','-1/6','-1/8'],['7','4','6'],['8/3','15/2','-7/2']]
def ck(v,msg):
 global checks
 assert v,msg
 checks+=1
with sync_playwright() as pw:
 browser=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH', '/usr/bin/chromium'),args=['--no-sandbox'])
 for width in widths:
  page=browser.new_page(viewport={'width':width,'height':850}); errors=[]; page.on('pageerror',lambda e:errors.append(str(e)))
  page.set_content(b.decode()); stage=page.locator('#stage'); hint=page.locator('#hint'); feedback=page.locator('#feedback'); result=page.locator('#result')
  def submit(a):
   page.evaluate('(a)=>{document.querySelector("#answer").value=a;document.querySelector("#form").requestSubmit()}',a)
   ck(page.evaluate('document.documentElement.scrollWidth <= innerWidth'),('overflow',width,stage.inner_text()))
  def restart():
   page.evaluate('document.querySelector("#restart").click()'); ck(stage.inner_text()=='Входная задача','restart')
  ck(page.locator('.frac').count()==3,'fraction layout'); submit('1/0'); ck('Введи' in feedback.inner_text(),'invalid denominator'); ck(stage.inner_text()=='Входная задача','invalid not counted'); submit('8/6'); submit('0,75'); submit('-1,5'); ck('2 из 2' in result.inner_text(),'direct independent')
  for mask in product([False,True],repeat=4):
   restart(); submit('0')
   for i,fail in enumerate(mask):
    ck(stage.inner_text()==f'Диагностика {i+1} из 4',('probe index',mask,i)); ck(hint.is_hidden(),'diagnosis no help'); submit('0' if fail else probes[i])
    if fail:
     for j,a in enumerate(repairs[i]):
      ck('Восстановление:' in stage.inner_text() and f'{j+1} из 3' in stage.inner_text(),'repair stage'); ck(hint.is_visible(),'repair hint'); page.evaluate('document.querySelector("#hint").click()'); ck(bool(feedback.inner_text()),'hint text'); submit(a)
   ck('Возвращаемся' in stage.inner_text(),'return'); submit('4/3'); ck('Новая задача 1' in stage.inner_text(),'transfer one'); page.evaluate('document.querySelector("#hint").click()'); submit('3/4'); ck('Новая задача 2' in stage.inner_text(),'transfer two'); submit('0'); ck('Проверь' in feedback.inner_text(),'wrong feedback'); submit('-3/2'); ck('0 из 2' in result.inner_text(),'assisted/retry not independent')
   for i,name in enumerate([q['name'] for q in d['probes']]):ck((name in result.inner_text())==mask[i],('reported skills',mask,name))
  ck(not errors,errors); page.close()
 # Real navigation on a stable origin exercises reloads and reopening in the same browser.
 context = browser.new_context(viewport={'width': 390, 'height': 850})
 url = 'https://bridge.test/profile-fraction-bridge.html'
 context.route(url, lambda route: route.fulfill(content_type='text/html; charset=utf-8', body=b))
 page = context.new_page()
 page.goto(url)

 def enter(value):
  page.locator('#answer').fill(value)
  page.locator('#answer').press('Enter')

 def snapshot():
  return [page.locator(selector).text_content() for selector in ('#stage', '#question', '#feedback', '#result')] + [page.locator('#answer').input_value()]

 def reload_step():
  expected_state = snapshot()
  page.reload()
  ck(snapshot() == expected_state, ('exactly restore', expected_state))
  ck(page.locator('#resume').is_visible(), 'visible resume message')

 page.locator('#answer').fill('0')
 reload_step()
 enter('0')
 reload_step()  # diagnosis
 enter('5')
 enter('0')  # target the denominator skill
 page.locator('#hint').click()
 page.locator('#answer').fill('7/')
 reload_step()
 page.locator('#hint').click()
 ck('4/12 + 3/12' in page.locator('#feedback').inner_text(), 'second hint follows the restored first hint')
 enter('7/12')
 ck(page.locator('#answer').input_value() == '', 'previous draft cleared on transition')
 reload_step()
 enter('-1/6')
 enter('-1/8')
 enter('12')
 enter('10/3')
 reload_step()  # return to starting equation
 enter('4/3')
 page.locator('#hint').click()
 reload_step()
 enter('3/4')  # correct, but with help
 enter('0')    # incorrect first attempt
 reload_step()
 enter('-3/2')
 reload_step()
 ck('0 из 2' in page.locator('#result').inner_text(), 'reload preserves first attempts and hints')
 ck('Общий знаменатель' in page.locator('#result').inner_text(), 'reload preserves diagnosed skill')
 page.evaluate("localStorage.setItem('another-lesson','keep')")
 page.locator('#restart').click()
 page.reload()
 ck(page.locator('#stage').inner_text() == 'Входная задача' and page.locator('#resume').is_hidden(), 'restart clears saved attempt')
 ck(page.evaluate("localStorage.getItem('another-lesson')") == 'keep', 'restart only clears this lesson')

 enter('4/3')
 enter('3/4')
 page.locator('#answer').fill('-1,')
 page.close()
 page = context.new_page()
 page.goto(url)
 ck('Новая задача 2' in page.locator('#stage').inner_text() and page.locator('#answer').input_value() == '-1,', 'reopen a tab with partial input')
 enter('-1,5')
 ck('2 из 2' in page.locator('#result').inner_text(), 'independent results survive reopening')
 key = 'mathexam:profile-fraction-bridge:v1'
 for invalid in ('not JSON', '{"state":{"phase":"repair","i":99},"answer":"7"}'):
  page.evaluate('([key, value]) => localStorage.setItem(key, value)', [key, invalid])
  page.reload()
  ck(page.locator('#stage').inner_text() == 'Входная задача', 'malformed storage opens a fresh attempt')
 context.close()

 blocked = browser.new_context()
 blocked.add_init_script("Object.defineProperty(window, 'localStorage', {get() { throw new Error('blocked') }})")
 blocked.route(url, lambda route: route.fulfill(content_type='text/html; charset=utf-8', body=b))
 page = blocked.new_page()
 page.goto(url)
 ck('недоступно' in page.locator('#storage-note').inner_text(), 'blocked storage is explained')
 enter('4/3')
 enter('3/4')
 enter('-3/2')
 ck('2 из 2' in page.locator('#result').inner_text(), 'blocked storage leaves the lesson usable')
 blocked.close()
 browser.close()
print(f'20 mathematical oracles; {checks} browser assertions; 16 combinations x 4 widths; exact blob {sha}')
