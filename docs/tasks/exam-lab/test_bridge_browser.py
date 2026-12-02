from pathlib import Path
from itertools import product
import hashlib
from playwright.sync_api import sync_playwright
p=Path(__file__).with_name('profile-fraction-bridge.html')
b=p.read_bytes(); sha=hashlib.sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest()
assert sha=='9bdede593d551fb6761575772b4f156ec2c7dded', sha
checks=0
widths=[320,390,768,1280]
probes=['5','-1/12','12']; repairs=[['3','-5','9'],['7/12','-1/6','-1/8'],['7','4','6']]
def ck(v,msg):
 global checks
 assert v,msg
 checks+=1
with sync_playwright() as pw:
 browser=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 for width in widths:
  page=browser.new_page(viewport={'width':width,'height':850}); errors=[]; page.on('pageerror',lambda e:errors.append(str(e)))
  page.set_content(b.decode("utf-8")); stage=page.locator('#stage'); ans=page.locator('#answer'); hint=page.locator('#hint'); feedback=page.locator('#feedback'); result=page.locator('#result')
  def submit(a):
   ans.fill(a); ans.press('Enter')
   ck(page.evaluate('document.documentElement.scrollWidth <= innerWidth'),('horizontal overflow',width,stage.inner_text()))
  def restart():
   page.locator('#restart').click(); ck(stage.inner_text()=='Входная задача','restart'); ck(hint.is_hidden(),'start hint hidden')
  ck(page.locator('.frac').count()==3,'fraction layout'); submit('1/0'); ck('Введи' in feedback.inner_text(),'invalid denominator'); ck(stage.inner_text()=='Входная задача','invalid not counted'); submit('8/6'); ck('Новая задача 1' in stage.inner_text(),'equivalent input'); submit('0,75'); submit('1'); ck('2 из 2' in result.inner_text(),'direct independent'); ck(page.locator('#form').is_hidden(),'done form')
  for mask in product([False,True],repeat=3):
   restart(); submit('0')
   for i,fail in enumerate(mask):
    ck(stage.inner_text()==f'Диагностика {i+1} из 3',('probe index',mask,i)); ck(hint.is_hidden(),'diagnosis no help')
    submit('0' if fail else probes[i]);
    if fail:
     for j,a in enumerate(repairs[i]):
      ck('Восстановление:' in stage.inner_text() and f'{j+1} из 3' in stage.inner_text(),'repair stage')
      ck(hint.is_visible(),'repair hint'); hint.click(); ck(bool(feedback.inner_text()),'hint text'); submit(a)
   ck('Возвращаемся' in stage.inner_text(),'return'); submit('4/3'); ck('Новая задача 1' in stage.inner_text(),'transfer one'); hint.click(); submit('3/4'); ck('Новая задача 2' in stage.inner_text(),'transfer two'); submit('0'); ck('Проверь' in feedback.inner_text(),'wrong feedback'); submit('1'); ck('0 из 2' in result.inner_text(),'assisted and retry not independent');
   for i,name in enumerate(['Знак','Общий знаменатель','Линейное уравнение']):ck((name in result.inner_text())==mask[i],('reported skills',mask,name))
  ck(not errors,errors); page.close()
 browser.close()
print(f'{checks} browser assertions passed, {len(widths)} widths, exact blob {sha}')
