"""Local Playwright checks for competing tabs, written drafts and practice scores."""
import os

from playwright.sync_api import expect, sync_playwright
from practice import server


def tabs(a, b, path):
    notebook = path + 'profile-notebook.html'
    key = 'mathExam:ege:profile:proof30:v1'
    a.goto(notebook + '#14.1')
    b.goto(notebook + '#19.1')
    assert a.evaluate('k=>localStorage.getItem(k)', key) is None
    a.locator('#answer').fill('141')
    b.locator('#answer').fill('191')
    a.locator('#answer').fill('142')
    assert a.evaluate('k=>localStorage.getItem(k)', key) is None
    items = a.evaluate("()=>ProfileStore.load('notebook').items")
    assert [items[n]['ans'] for n in ('14.1', '19.1')] == ['142', '191']
    b.goto(notebook + '#14.1')
    expect(b.locator('#answer')).to_have_value('142')
    a.locator('#answer').fill('143')
    b.locator('#answer').fill('144')
    expect(b.locator('#save')).to_contain_text('другой вкладке')
    b.goto(notebook + '#19.1')
    expect(b.locator('#answer')).to_have_value('191')
    b.goto(notebook + '#14.1')
    expect(b.locator('#answer')).to_have_value('144')
    a.reload()
    expect(a.locator('#answer')).to_have_value('143')

    for level in ('base', 'profile'):
        guide = path + level + '.html'
        a.goto(guide + '#try1')
        b.goto(guide + '#try2')
        a.locator('#work-value').fill('111')
        b.goto(guide + '#try1')
        expect(b.locator('#work-value')).to_have_value('111')
        a.locator('#work-value').fill('112')
        b.locator('#work-value').fill('113')
        expect(b.locator('#work .storage')).to_contain_text('другой вкладке')
        b.locator('#work .other-bank').click()
        b.locator('#work .other-bank').click()
        expect(b.locator('#work-value')).to_have_value('113')
        a.reload()
        expect(a.locator('#work-value')).to_have_value('112')


def parallel_labs(ctx, root):
    a, b = ctx.new_page(), ctx.new_page()
    for name, output in [('base-15', '#saved'), ('base-20', '#noSave'),
                         ('profile-13', '#saved'), ('profile-19', '#storageNote')]:
        a.goto(root + name + '.html')
        b.goto(root + name + '.html')
        if name == 'profile-19':
            for _ in range(7):
                a.locator('#skip').click()
            a.locator('#proofText').fill('Сохранить это доказательство.')
            b.locator('#skip').click()
            a.reload()
            expect(a.locator('#proofText')).to_have_value('Сохранить это доказательство.')
        else:
            a.locator('#answer').fill('103')
            b.locator('#answer').fill('205')
            a.reload()
            expect(a.locator('#answer')).to_have_value('103')
            expect(b.locator('#answer')).to_have_value('205')
        expect(b.locator(output)).to_contain_text('другой вкладке')
        if name=='profile-19':
            for _ in range(6):
                b.locator('#skip').click()
            b.locator('#proofText').fill('Отдельная запись второй вкладки.')
        b.reload()
        expect(b.locator(output)).to_contain_text('Своя копия')
        field = '#proofText' if name=='profile-19' else '#answer'
        expect(b.locator(field)).to_have_value('Отдельная запись второй вкладки.' if name=='profile-19' else '205')
        b.once('dialog',lambda d:d.accept())
        b.get_by_role('button',name='Открыть общую запись').click()
        expect(b.locator(field)).to_have_value('Сохранить это доказательство.' if name=='profile-19' else '103')
    # Simulate another writer committing between the read and write of our tab.
    key='mathexam:ege-profil:2027:v1'
    a.locator('#proofText').fill('Оставить в первой вкладке.')
    b.evaluate('''key=>{
      const data=JSON.parse(localStorage.getItem(key));
      data.modules.lab.proof='Запись другого окна.';
      localStorage.setItem(key,JSON.stringify(data));
    }''',key)
    expect(a.locator('#storageNote')).to_contain_text('Своя копия')
    a.reload()
    expect(a.locator('#proofText')).to_have_value('Оставить в первой вкладке.')
    b.reload()
    expect(b.locator('#proofText')).to_have_value('Запись другого окна.')
    a.close()
    b.close()


def mobile(ctx, root):
    page=ctx.new_page()
    page.set_viewport_size({'width':320,'height':640})
    page.goto(root+'profile-19.html')
    page.locator('#progress button').nth(7).click()
    box=page.locator('#proofText')
    box.fill('Мой черновик с узкого экрана.')
    box.focus()
    # Resized viewport approximates a soft keyboard. No physical phone is claimed.
    for h in (250,640):
        page.set_viewport_size({'width':320,'height':h})
        box.scroll_into_view_if_needed()
        expect(box).to_be_in_viewport(ratio=0.95)
        expect(box).to_have_value('Мой черновик с узкого экрана.')
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
        for id_ in ('progressCount','back','reset'):
            item=page.locator('#'+id_)
            item.scroll_into_view_if_needed()
            expect(item).to_be_in_viewport(ratio=0.9)
    page.close()


def extra(page, path):
    from extra_helpers import answer
    page.add_init_script('Math.random = () => 0')
    page.goto(path + 'profile-extra.html?m=14')
    get = page.locator

    def jump(n):
        if get('#jump').is_visible():
            get('#jump').select_option(str(n))
        else:
            get('#modules .module').nth(n-1).click()
    task = get('#task-text').inner_html()
    previous = {14: task}
    get('#written-solution').fill('Запись 14')
    get('#hint').click()
    jump(19)
    get('#written-solution').fill('Запись 19')
    jump(14)
    expect(get('#written-solution')).to_have_value('Запись 14')
    assert get('#task-text').inner_html() == task
    get('#show-model').click()
    expect(get('[data-grade]')).to_have_count(0)
    get('#on-paper').check()
    expect(get('#topic-score')).to_have_text('Попыток 1 · баллов за самостоятельные решения 0')
    jump(19)
    expect(get('#written-solution')).to_have_value('Запись 19')

    get('[data-mode="variant"]').click()
    expect(get('#difficulty')).to_have_value('exam')
    expect(get('#difficulty')).to_be_disabled()
    previous[1] = get('#task-text').inner_html()
    answer(page, 1)
    get('#next').click()
    expect(get('#variant-score')).to_have_text('1 из 32 первичных баллов')
    page.once('dialog', lambda dialog: dialog.accept())
    get('#reset-progress').click()
    expect(get('#variant-step')).to_have_text('Задание 1 из 19')
    expect(get('#variant-score')).to_have_text('0 из 32 первичных баллов')
    for n in range(1, 20):
        if n == 1:
            get('#hint').click()
        elif n == 2:
            get('#short-answer').fill('99999999')
            get('#check-short').click()
        if n in (3, 13):
            get('#show-model').click()
        else:
            # Seed 0 was already solved in №1 and revealed in №14. The new
            # variant must select different conditions even after a stats reset.
            expected_seed = {1: 3, 14: 1}.get(n, 0)
            if n in previous:
                assert get('#task-text').inner_html() != previous[n]
            expect(get('#task-text')).to_have_attribute('data-seed',str(expected_seed))
            answer(page,n,expected_seed)
            expect(get('#feedback')).to_contain_text('Верно.')
        if n in (1, 2, 3, 13):
            expect(get('#feedback')).to_contain_text('В зачёт 0')
        get('#next').click()
    expect(get('#feedback')).to_contain_text('27 из 32 первичных баллов')
    expect(get('#feedback')).to_contain_text('97 из 100')
    expect(get('#next')).to_be_disabled()


if __name__ == '__main__':
    with server() as site, sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.environ.get('CHROMIUM'))
        for blocked in (False, True):
            ctx = browser.new_context(service_workers='block', locale='ru-RU')
            ctx.set_default_timeout(5000)
            ctx.route('**/*', lambda r: r.continue_() if r.request.url.startswith(site + '/') else r.abort())
            errors = []
            ctx.on('page', lambda p: p.on('pageerror', lambda e: errors.append(str(e))))
            root = site + '/books/ege/'
            if blocked:
                ctx.add_init_script("Object.defineProperty(window, 'localStorage', {get(){throw Error('blocked')}})")
            else:
                tabs(ctx.new_page(), ctx.new_page(), root)
                parallel_labs(ctx, root)
            mobile(ctx,root)
            for width in (390,1280):
                with browser.new_context(service_workers='block',locale='ru-RU',
                                         viewport={'width':width,'height':820}) as work:
                    work.set_default_timeout(5000)
                    work.route('**/*', lambda r: r.continue_() if r.request.url.startswith(site + '/') else r.abort())
                    work.on('page', lambda p: p.on('pageerror', lambda e: errors.append(str(e))))
                    if blocked:
                        work.add_init_script("Object.defineProperty(window, 'localStorage', {get(){throw Error('blocked')}})")
                    extra(work.new_page(), root)
            assert not errors, errors
            ctx.close()
        browser.close()
    print('Two tabs, drafts, assisted answers and variant reset OK')
