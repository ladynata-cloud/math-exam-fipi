from pathlib import Path
from fractions import Fraction as F
from playwright.sync_api import sync_playwright
import re
html=Path(__file__).with_name('profile-rescue-fractions.html').read_text()
# independent exact calculation for each condition, including both transfers
expected={'entry':(F(1,2)+F(5,8))/F(3,4),'s0':-2+7,'s1':3+4,'s2':2-6,'s3':-5-3,'f0':F(1,3)+F(1,2),'f1':F(1,4)+F(1,2),'f2':F(2,3)-F(1,6),'f3':-F(1,4)+F(1,6),'d0':F(2,3)/F(4,5),'d1':F(3,4)/F(1,2),'d2':F(2,5)/F(3,5),'d3':-F(3,8)/F(3,4),'t1':(-F(1,6)-F(1,4))/F(5,6),'t2':(F(9,10)-F(3,10))/F(2,5)}
items={k:F(int(n),int(d)) for k,n,d in re.findall(r"q\('([^']+)','[^']+',(-?\d+),(\d+),",html)}
assert items==expected
print(f'MATH {len(expected)}/{len(expected)}')
count=0
def ck(v):
 global count
 assert v
 count+=1
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 for w in [320,390,768,1280]:
  page=b.new_page(viewport={'width':w,'height':800});errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.set_content(html)
  def fill(v):page.locator('#answer').fill(str(v));page.locator('#check').click()
  def nxt():page.locator('#next').click()
  def phase(s):ck(s in page.locator('#phase').inner_text());ck(page.evaluate('document.documentElement.scrollWidth <= innerWidth'))
  phase('Попробуй');ck(page.locator('.f').count()==3)
  fill('1/0');ck('Введи' in page.locator('#feedback').inner_text());ck(page.evaluate('attempts')==0)
  fill('1,5');ck(page.evaluate('records[0].first'));nxt();phase('Новая задача');ck(page.locator('#hintbox').is_hidden());fill('-0.5');nxt();fill('3/2');nxt();ck('2 из 2' in page.locator('#summary').inner_text());ck('не выявлены или диагностика не понадобилась' in page.locator('#summary').inner_text())
  page.locator('#restart').click();phase('Попробуй');fill('0');nxt();phase('Ищем пробел');ck(page.locator('#hint').is_hidden());fill('5');nxt();ck('Общий знаменатель' in page.locator('#instruction').inner_text());fill('2/5');nxt();phase('Тренируем');ck('общий знаменатель' in page.locator('#hintbox').inner_text());fill('3/4');nxt();fill('1/2');nxt();fill('-1/12');nxt();phase('Ищем пробел');ck('Деление на дробь' in page.locator('#instruction').inner_text());fill('5/6');nxt();phase('Возвращаемся');fill('3/2');nxt();phase('Новая задача');fill('0');ck(page.locator('#next').is_hidden());page.locator('#hint').click();ck('Вычти' in page.locator('#hintbox').inner_text());fill('-1/2');nxt();fill('1.5');nxt();ck('1 из 2' in page.locator('#summary').inner_text());ck('Общий знаменатель' in page.locator('#summary').inner_text());ck('Знаки при переносе' not in page.locator('#summary').inner_text());ck(page.evaluate('records.filter(r=>r.mode=="drill").length')==3)
  page.locator('#restart').click();page.locator('#hint').click();fill('3/2');nxt();phase('Ищем пробел');fill('0');nxt();phase('Тренируем');fill('7');nxt();fill('-4');nxt();fill('-8');nxt();fill('5/6');nxt();fill('0');nxt();phase('Тренируем');fill('1.5');nxt();fill('2/3');nxt();fill('-0,5');nxt();phase('Возвращаемся');fill('3/2');nxt();page.locator('#hint').click();fill('-0.5');nxt();fill('1,5');nxt();ck('1 из 2' in page.locator('#summary').inner_text());ck('Знаки при переносе; Деление на дробь' in page.locator('#summary').inner_text());ck(page.evaluate('records.filter(r=>r.mode=="drill").length')==6);ck(not errors);page.close()
 b.close()
print(f'BROWSER {count}/{count} assertions at 4 widths')
