"""Exercise both standalone book samples offline and decode their printed QR."""
from pathlib import Path
import os,fitz,zxingcpp
from PIL import Image
from playwright.sync_api import sync_playwright
base=Path(__file__).resolve().parents[2] / 'books' / 'ege'
def run(p,file,w):
 p.set_default_timeout(3500)
 errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.goto(file.resolve().as_uri());p.evaluate('localStorage.clear()');p.reload()
 pro='13' in file.name
 def el(k):return p.locator('#'+k)
 def fit():
  assert p.evaluate('document.documentElement.scrollWidth<=innerWidth'),(w,file)
 def step(n):p.locator(f'button[data-step="{n}"]').click()
 def send(value,ok):
  el('answer').fill(value);el('answer').press('Enter')
  msg=el('reply').inner_text()
  assert bool('good' in (el('reply').get_attribute('class') or ''))==ok and msg,(file,w,value,msg)
  fit()
 assert el('lab').is_visible()
 fit()
 if pro:
  el('pi').click();assert el('answer').input_value()=='π';el('answer').fill('')
 send('' ,False);send('1+1',False)
 send('3π/2' if pro else '200',False)
 if pro:
  assert 'один нуль косинуса' in el('reply').inner_text()
  assert p.locator('.sheet:visible').count()==0
 el('repair').click();assert el('partial').is_visible()
 el('partial').fill('0');el('mini').click();assert 'ещё раз' in el('feedback').inner_text()
 el('partial').fill('2' if pro else '80');el('mini').click();assert 'Верно' in el('feedback').inner_text()
 el('ret').click();p.locator('#model summary').click();assert el('range').is_visible()
 el('range').press('ArrowRight');el('return').click()
 assert el('answer').input_value()==('3π/2' if pro else '200')
 el('hint').click();assert el('guidance').is_visible()
 send('5pi/2;9π/6' if pro else '800,0',True);el('next').click()
 send('2π' if pro else '1000',False);send('π' if pro else '960',True);el('next').click()
 send('19π/12;23π/12;3π/2' if pro else '192',False)
 if pro:
  for s in ['-π/2;π/2;19π/12;23π/12','3π/2;5π/2;19π/12;23π/12;1 0π/2','3π/2;5π/2;19π/12;23π/12;3π/2','π/0','9'*36+'π']:send(s,False)
 send('19π/12;23π/12;3π/2;5π/2' if pro else '160',True);el('next').click()
 assert el('hint').is_hidden() and el('model').is_hidden() and el('solution').is_hidden() and el('key').is_hidden()
 el('proof').fill('Запись для теста');send('π' if pro else '9',False)
 p.reload();assert el('proof').input_value()=='Запись для теста' and el('answer').input_value()==('π' if pro else '9')
 assert el('key').is_visible();el('key').click()
 assert 'с опорой' in el('status').inner_text()
 send('2π;π;4pi/3;2/3π;0' if pro else '24',True)
 assert el('checkproof').is_visible()
 el('checkproof').click();assert '4 — с опорой' in el('progress').inner_text()
 el('next').click();assert el('solution').is_hidden()
 send('−2pi; -4π/3; 0; 2π/3; -2π/3' if pro else '20',True);el('key').click();el('checkproof').click()
 assert '5 — с первой попытки' in el('progress').inner_text()
 el('next').click()
 if pro:
  assert el('answer').is_hidden() and 'Откроется через' in el('timer').inner_text()
  el('early').click()
  assert 'Досрочная' in el('status').inner_text()
  send('3π/2;π/6;π/2;5π/6',False)
 send('−π/2;π/6;π/2;5π/6' if pro else '100',True)
 el('key').click();el('checkproof').click();fit()
 assert el('revisit').is_visible()
 assert not errors,errors
 print(file,w,'OK')
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM'))
 for file in [base/'base-15.html',base/'profile-13.html']:
  for w in [320,360,768,1280]:
   ctx=b.new_context(viewport={'width':w,'height':780},offline=True)
   run(ctx.new_page(),file,w);ctx.close()
  p=b.new_page();p.add_init_script("Object.defineProperty(window,'localStorage',{get(){throw new Error('blocked')}})")
  p.goto(file.resolve().as_uri());p.locator('#answer').fill('5');assert 'недоступна' in p.locator('#saved').inner_text();p.close()
  p=b.new_page();p.goto(file.resolve().as_uri());p.emulate_media(media='print')
  pdf=fitz.open(stream=p.pdf(print_background=True,prefer_css_page_size=True),filetype='pdf');assert len(pdf)==2
  p.close()
  for dpi in (150,300):
   pm=pdf[0].get_pixmap(dpi=dpi,colorspace=fitz.csGRAY);q=zxingcpp.read_barcodes(Image.frombytes('L',(pm.width,pm.height),pm.samples))
   assert len(q)==1 and q[0].text in [link.get('uri') for link in pdf[0].get_links()]
   print(file,dpi,q[0].text)
 b.close()
