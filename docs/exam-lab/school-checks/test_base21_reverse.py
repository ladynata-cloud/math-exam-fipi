"""Static arithmetic oracle and offline browser acceptance for the digit-reversal lab."""
import itertools
import os
import sys
from pathlib import Path
from playwright.sync_api import expect, sync_playwright

html = Path(sys.argv[1] if len(sys.argv)>1 else Path(__file__).with_name('base21.html')).resolve()
phases = ('lesson','transfer','later','week')
def rev(n):
    digits = []
    while n:
        digits.append(n%10)
        n //= 10
    out = 0
    for x in digits:
        out = out*10+x
    return out

# Compute the rotation oracles from strings, independently of the lesson's formula.
rotation_groups = {}
for n in range(100, 1000):
    digits = str(n)
    if digits[-1] == '0':
        continue
    gain = int(digits[-1] + digits[:2]) - n
    rotation_groups.setdefault(gain, []).append(n)
assert rotation_groups[216] == [204, 315, 426, 537, 648, 759]
max_pair = max(gain for gain, values in rotation_groups.items() if gain > 0 and len(values) == 2)
assert max_pair == 702 and rotation_groups[max_pair] == [108, 219]
assert rotation_groups[612] == [208, 319]

three = [n for n in range(100,1000) if n%10]
lesson = [n for n in three if n-rev(n)==396 and sum(map(int,str(n)))==16 and n//10%10==2*(n%10)]
later = [n for n in three if n-rev(n)==198 and sum(map(int,str(n)))==15]
two = [n for n in range(10,100) if n%10 and n>rev(n)]
delta = sorted(set(n-rev(n) for n in two))
four = [n for n in range(1000,10000) if n//1000>n%10>0]
minimum = min(n-rev(n) for n in four)
winners = [n for n in four if n-rev(n)==minimum]
assert lesson==[763]
assert later==[492,573,654,735,816]
assert delta==list(range(9,73,9))
assert not [n for n in range(10,100) if n-rev(n)==54 and n//10-n%10==2]
assert [n for n in range(10,100) if n-rev(n)==27 and n//10==2*(n%10)]==[63]
assert minimum==189 and winners==[2091,3092,4093,5094,6095,7096,8097,9098]
for n in [*three,*two,*four]:
    d = list(map(int,str(n)))
    if len(d)==3: assert n-rev(n)==99*(d[0]-d[2])
    elif len(d)==4: assert n-rev(n)==999*(d[0]-d[3])+90*(d[1]-d[2])
    else: assert n-rev(n)==9*(d[0]-d[1])
print('Arithmetic: checked',len(three),'three-digit candidates,',len(two),'positive two-digit pairs,',len(four),'four-digit candidates and all eight optimal examples.')
def dial(page,n):
    for i,d in enumerate(str(n)):
        page.locator(f'#d{i}').select_option(d)
def click(page,id): page.locator('#'+id).click()
def answer(page,value): page.locator('#answer').fill(value);click(page,'check')
def first(page):
    page.locator('#first').fill('Сравню разрядные записи чисел.')
    click(page,'commit')
    assert page.locator('#first').get_attribute('readonly') is not None
def feedback(page,text): expect(page.locator('#feedback')).to_contain_text(text)
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM','/usr/bin/chromium'),args=['--no-sandbox'])
    for width in (320,390,1280):
        context=browser.new_context(offline=True,viewport={'width':width,'height':820})
        page=context.new_page(); errors=[]; network=[]
        page.on('pageerror',lambda exc:errors.append(str(exc)))
        page.on('request',lambda req:network.append(req.url) if req.url.startswith(('http:','https:')) else None)
        url=html.as_uri()
        page.goto(url+'#lesson')
        expect(page.locator('#audit')).to_be_hidden()
        if width == 320:
            click(page,'hint');assert 'цифру десятков' in page.locator('#hmsg').inner_text()
        first(page)
        dial(page,763);click(page,'trial');assert '763 − 367 = 396' in page.locator('#trials').inner_text()
        expect(page.locator('#audit')).to_be_hidden()
        answer(page,'763');feedback(page,'Числовая часть верна')
        page.locator('#audit summary').click()
        expect(page.locator('#repairForm')).to_be_hidden()
        for field, value in [('gapFromNumbers','54'),('gapFromDigits','2'),('candidateCount','3')]:
            page.locator('#'+field).fill(value)
        audit = page.get_by_role('button',name='Проверить совместимость')
        audit.click()
        expect(page.locator('#auditResult')).to_contain_text('Распишите число')
        page.locator('#gapFromNumbers').fill('6'); audit.click()
        expect(page.locator('#auditResult')).to_contain_text('Возможны ли они одновременно')
        page.locator('#candidateCount').fill('0'); audit.click()
        expect(page.locator('#auditResult')).to_contain_text('противоречат друг другу')
        expect(page.locator('#repairForm')).to_be_visible()
        repair = page.get_by_role('button',name='Проверить исправленный вариант')
        page.locator('#repaired').fill('42'); repair.click()
        expect(page.locator('#repairResult')).to_contain_text('Проверьте разность')
        page.locator('#repaired').fill('63'); repair.click()
        expect(page.locator('#repairResult')).to_contain_text('Решение единственно')
        expect(page.locator('#progress')).to_contain_text('Проверок: 1')
        page.locator('#gapFromDigits').fill('4');expect(page.locator('#repairForm')).to_be_hidden()
        page.locator('#gapFromDigits').fill('2');audit.click();repair.click()
        page.locator('#audit summary').click()
        expect(page.locator('#progress')).to_contain_text('Числовая часть: с помощью' if width == 320 else 'самостоятельно с первой попытки')
        page.locator('#teacher summary').click()
        expect(page.locator('#progress')).to_contain_text('Ключ открывался')
        page.locator('#assessment').select_option(index=3)
        page.reload();expect(page.locator('#progress')).to_contain_text('проверены все случаи')
        click(page,'next');expect(page).to_have_url(url+'#transfer');expect(page.locator('#bench')).to_be_hidden();expect(page.locator('#audit')).to_be_hidden()
        first(page);dial(page,91)
        answer(page,'0, 9');feedback(page,'получается ли каждое')
        answer(page,'9 18 27');feedback(page,'есть пропуск')
        answer(page,'9,9,18');feedback(page,'дважды')
        answer(page,';9aa');feedback(page,'Используйте целые')
        answer(page,'72; 63, 54 45 36 27 18 9');feedback(page,'Пример на модели подходит')
        dial(page,81);assert not page.locator('#next').is_visible()
        click(page,'check');feedback(page,'Список верен')
        dial(page,91);click(page,'check');click(page,'next')
        expect(page).to_have_url(url+'#later');expect(page.locator('#bench')).to_be_hidden()
        first(page);click(page,'hint');click(page,'hint');click(page,'hint')
        assert page.locator('#hint').is_disabled()
        dial(page,654);click(page,'collect');click(page,'check');feedback(page,'Все названные числа подходят')
        answer(page,'654 492 573 735 816');feedback(page,'Числовая часть верна')
        expect(page.locator('#progress')).to_contain_text('Числовая часть: с помощью')
        click(page,'next');expect(page).to_have_url(url+'#week');expect(page.locator('#bench')).to_be_hidden()
        first(page);dial(page,2111);answer(page,'999');feedback(page,'попробуйте уменьшить'.capitalize())
        dial(page,2091);answer(page,'189');feedback(page,'Пример на модели подходит')
        dial(page,9098);click(page,'check');feedback(page,'Пример на модели подходит')
        page.locator('#proof').fill('Вклад крайних цифр не меньше 999, вклад внутренних не меньше −810.')
        page.reload();expect(page.locator('#proof')).to_have_value('Вклад крайних цифр не меньше 999, вклад внутренних не меньше −810.')
        page.locator('#board summary').click()
        assert 'Какой наименьший результат' in page.locator('#boardText').inner_text()
        assert page.evaluate('document.documentElement.scrollWidth === innerWidth')
        page.emulate_media(media='print');assert page.locator('#boardText').is_visible() and not page.locator('#teacher').is_visible()
        page.emulate_media(media='screen')
        click(page,'next');expect(page).to_have_url(url+'#rotation');expect(page.locator('#bench')).to_be_hidden()
        first(page);dial(page,204);click(page,'trial')
        expect(page.locator('#visual')).to_have_text('204 → 420; разность 216')
        page.emulate_media(reduced_motion='reduce')
        click(page,'moveDigit');expect(page.locator('#moveDigit')).to_have_attribute('aria-pressed','true')
        shown = page.locator('#tiles span').evaluate_all("tiles=>tiles.sort((a,b)=>a.getBoundingClientRect().left-b.getBoundingClientRect().left).map(t=>t.textContent).join('')")
        assert shown=='420'
        click(page,'moveDigit');expect(page.locator('#moveDigit')).to_have_attribute('aria-pressed','false')
        answer(page,'204 204');feedback(page,'дважды')
        answer(page,'204 315');feedback(page,'каждое'.capitalize())
        answer(page,'204 315 427');feedback(page,'427 превращается в 742')
        answer(page,'420');feedback(page,'ненулевой')
        answer(page,'759 648 537 426 315 204');feedback(page,'все шесть чисел')
        page.reload();expect(page.locator('#progress')).to_contain_text('Первый ответ: 204 204')
        click(page,'next');expect(page).to_have_url(url+'#two-starts');expect(page.locator('#bench')).to_be_hidden()
        expect(page.locator('#boardText')).not_to_contain_text('702')
        first(page);answer(page,'216 204 315');feedback(page,'ещё одна последняя цифра')
        answer(page,'612 319 208');feedback(page,'можно ли увеличить')
        answer(page,'711 209 209');feedback(page,'Дважды')
        answer(page,'702 219');feedback(page,'три числа')
        click(page,'hint');answer(page,'702;219;108');feedback(page,'Прибавка и оба примера верны')
        expect(page.locator('#progress')).to_contain_text('Числовая часть: с помощью')
        before=page.locator('#progress').inner_text();click(page,'check');assert page.locator('#progress').inner_text()==before
        page.locator('#proof').fill('При фиксированном конце начало единственно. Из двух концов меньший не больше 8.')
        page.reload();expect(page.locator('#first')).to_have_value('Сравню разрядные записи чисел.')
        expect(page.locator('#proof')).to_have_value('При фиксированном конце начало единственно. Из двух концов меньший не больше 8.')
        expect(page.locator('#next')).to_be_hidden();page.locator('#teacher summary').click();expect(page.locator('#rotationGuide')).to_be_visible()
        expect(page.locator('#solution')).to_contain_text('ровно два числа')
        assert page.evaluate('document.documentElement.scrollWidth === innerWidth')
        # A first response after seeing the key must stay distinguishable from a blind attempt.
        assert not errors and not network,(errors,network)
        context.close()
        context=browser.new_context(offline=True,viewport={'width':width,'height':820})
        page=context.new_page();page.on('pageerror',lambda exc:errors.append(str(exc)))
        page.goto(url+'#two-starts')
        page.locator('#teacher summary').click();expect(page.locator('#progress')).to_contain_text('Ключ открывался')
        first(page);expect(page.locator('#progress')).to_contain_text('после открытия ключа')
        answer(page,'702 108 219');expect(page.locator('#progress')).to_contain_text('с открытым ключом')
        assert not errors and not network,(errors,network)
        context.close();print('Offline Chromium: all phases, recorded hints, wrong answers, alternatives, teacher rubric and print;',width,'px')
    browser.close()
