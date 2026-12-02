from pathlib import Path
from playwright.sync_api import sync_playwright
html=Path(__file__).with_name('percent-changing-base.html').read_text()
n=0
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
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
 b.close()
print(f'Grid assertions {n}/{n} across 4 widths')
