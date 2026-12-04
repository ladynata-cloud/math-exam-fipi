from pathlib import Path
from playwright.sync_api import sync_playwright
import sys
F=Path(sys.argv[1]) if len(sys.argv)>1 else Path(__file__).with_name('profile18-critical-levels.html')
checks=0
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
    for width in (320,390,768,1280):
        page=b.new_page(viewport={'width':width,'height':900});errors=[]
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.set_content(F.read_text())
        def ck(condition,label):
            global checks
            assert condition,(width,label,page.locator('#progress').inner_text())
            checks+=1
        def status(i):return page.locator('#progress').inner_text().splitlines()[i]
        def solve(i):
            t=page.evaluate('tasks')[i]
            page.locator('#levels').fill(';'.join(map(str,t['crit'])))
            page.locator('#checkLevels').click()
            for j,n in enumerate(t['expected']):page.locator('#r'+str(j)).fill(str(n))
            page.locator('#checkCounts').click()
        page.locator('#nav button').nth(2).click();solve(2)
        ck('Числа и уровни: верно с первой содержательной попытки без запроса подсказки' in status(2),'numeric result')
        ck('Обоснование: не написано' in status(2),'empty proof not solved')
        page.locator('#proof').fill('   ');ck('Обоснование: не написано' in status(2),'whitespace')
        page.locator('#proof').fill('Мой черновик');ck('черновик, нужна проверка учителя' in status(2),'draft not auto graded')
        page.locator('#solutionBtn').click()
        ck('верно с первой содержательной попытки без запроса подсказки' in status(2),'numeric history stays independent')
        ck('эталон открыт; самостоятельность не подтверждена' in status(2),'proof assistance recorded')
        ck('подсказок/разборов: 1' in status(2),'one reveal')
        page.locator('#solutionBtn').click();ck('подсказок/разборов: 1' in status(2),'idempotent reveal')
        page.locator('#nav button').nth(1).click();page.locator('#hintBtn').click();solve(1)
        ck('Числа и уровни: решено с помощью' in status(1),'pre-answer hint')
        ck('Обоснование: не написано' in status(1),'separate status')
        page.locator('#nav button').nth(0).click();page.locator('#levels').fill('0');page.locator('#checkLevels').click();solve(0)
        ck('исправлено после обратной связи' in status(0),'corrected numeric')
        page.locator('#proof').fill('Моё решение');page.locator('#proof').fill('');ck('Обоснование: не написано' in status(0),'clear draft')
        page.locator('#nav button').nth(2).click();ck(page.locator('#proof').input_value()=='Мой черновик','saved draft')
        ck('эталон открыт' in status(2),'saved reveal');ck(not errors,'no JS errors')
        ck(page.evaluate('document.documentElement.scrollWidth <= innerWidth'),'no overflow')
        page.close()
    b.close()
print(f'PROOF STATUS: {checks} assertions on 4 widths')
