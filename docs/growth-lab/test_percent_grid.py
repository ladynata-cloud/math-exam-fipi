import os
from pathlib import Path
from playwright.sync_api import sync_playwright
html=Path(__file__).with_name('percent-changing-base.html').read_text()
n=0
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE','/usr/bin/chromium'),args=['--no-sandbox'])
 for w in (320,390,768,1280):
  p=b.new_page(viewport={'width':w,'height':900});errs=[];p.on('pageerror',lambda e:errs.append(str(e)));p.set_content(html)
  def ck(v):
   global n
   assert v; n+=1
  def submit(v):
   p.locator('#answer').fill(str(v));p.locator('#check').click()
  def grids(k):
   ck(p.locator('.hundred').count()==k)
   for g in p.locator('.hundred').all():
    ck(g.locator('.cell').count()==100);ck(g.get_attribute('aria-hidden')=='true');r=g.bounding_box();ck(abs(r['width']-r['height'])<1)
   ck(p.evaluate('document.documentElement.scrollWidth<=innerWidth'))
  ck(not p.locator('#model').is_visible());grids(0)
  submit(800);grids(1);ck(p.locator('.keep').count()==80);ck(p.locator('.loss').count()==20);ck('10 ₽' in p.locator('#model').inner_text())
  p.locator('#next').click();grids(1);ck('новые 100%' not in p.locator('#model').inner_text())
  submit(800);grids(2);ck(p.locator('.base').count()==100);ck('8 ₽' in p.locator('#model').inner_text());ck('960' not in p.locator('#model').inner_text())
  p.locator('#next').click();grids(2);ck('160 ₽' not in p.locator('#model').inner_text());ck(p.locator('.add').count()==0)
  submit(960);grids(3);ck(p.locator('.add').count()==20);ck('160 ₽' in p.locator('#model').inner_text());ck('960 ₽' in p.locator('.grid-conclusion').inner_text())
  if w in (390,1280):p.screenshot(path=str(Path(__file__).with_name(f'grid-{w}.png')),full_page=True)
  p.locator('#next').click();grids(0);ck(not p.locator('#model').is_visible());submit(900);grids(0);p.locator('#next').click();submit(1080);grids(0);p.locator('#next').click();submit(1980);grids(0);p.locator('#next').click();submit(25);grids(0);p.locator('#next').click();ck('3 из 3' in p.locator('#score').inner_text());p.locator('#restart').click();grids(0);ck(not errs);p.close()
 # Exercise every combination of independent and assisted control stories.
 # Correct practice values are computed from the prices, independent of the page's answer keys.
 for mask in range(8):
  width=(320,390,768,1280)[mask%4]
  p=b.new_page(viewport={'width':width,'height':860})
  p.set_content(html)
  for raw in ('8 0 0','8\t00','80, 0','800 ₽'):
   p.locator('#answer').fill(raw)
   p.locator('#check').click()
   ck(p.locator('#feedback').get_attribute('class')=='feedback err')
   ck(not p.locator('#next').is_visible())
  submit('800.000000001');ck(not p.locator('#next').is_visible())
  steps=(('800','800,0','960'),('900','1 080,0'),('1\u202f980',),('25',))
  for index,answers in enumerate(steps):
   if index and mask & (1<<(index-1)):
    if index==2:submit('2000')
    else:p.locator('#hint').click()
   for value in answers:
    submit(value)
    ck(p.locator('#feedback').get_attribute('class')=='feedback ok')
    p.locator('#next').click()
  score=p.locator('#score').inner_text()
  ck(str(3-mask.bit_count())+' из 3' in score)
  ck(p.locator('#resultHeading').evaluate('(e)=>e===document.activeElement'))
  ck(p.locator('#practiceChoices button').count()==mask.bit_count())
  expected=(1500*80*110//10000,500*120*80//10000,(700-500)*100//500)
  for index,wrong in enumerate(('1350','500','200')):
   if not mask & (1<<index):continue
   choice=p.locator('[data-skill="'+str(index)+'"]')
   choice.click()
   answer=p.locator('#practiceAnswer')
   ck(answer.evaluate('(e)=>e===document.activeElement'))
   answer.fill(wrong);answer.press('Enter')
   ck(p.locator('#practiceFeedback').get_attribute('class')=='feedback err')
   ck(('1200','Ставки','разница цен')[index] in p.locator('#practiceFeedback').inner_text())
   answer.fill(' '.join(str(expected[index])));answer.press('Enter')
   ck(answer.is_enabled())
   ck('запись' in p.locator('#practiceFeedback').inner_text())
   p.locator('#practiceBack').click()
   ck(choice.evaluate('(e)=>e===document.activeElement'))
   choice.click()
   answer.fill((f'{expected[index]:,}'.replace(',','\u00a0'))+',0');answer.press('Enter')
   ck(p.locator('#practiceFeedback').get_attribute('class')=='feedback ok')
   ck(answer.is_disabled())
   ck(p.locator('#practiceBack').evaluate('(e)=>e===document.activeElement'))
   p.locator('#practiceBack').press('Enter')
   ck('пройдено' in choice.inner_text())
   ck(not p.locator('#practiceForm').is_visible())
   ck(p.locator('#score').inner_text()==score)
   ck(p.evaluate('document.documentElement.scrollWidth<=innerWidth'))
  p.locator('#restart').click()
  ck(p.locator('#practiceChoices button').count()==0)
  ck(not p.locator('#results').is_visible())
  ck(p.locator('#answer').is_enabled())
  p.close()
 b.close()
print(f'Grid assertions {n}/{n} across 4 widths')
