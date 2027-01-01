"""Playwright regression for all 80 A/B routes. Run beside practice.py.

The exercise banks provide UI fixtures, not an independent mathematical review.
Set EGE_BOOK_LIVE=1 after deployment. The external lesson links are inspected in place.
"""
from contextlib import nullcontext
from decimal import Decimal
import json
import os
import re
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright
from practice import answers, open_practice, button, check_answer, fit, server
from routes import ROOT


LEVELS = (('base', 21), ('profile', 19))
STEPS = ('Первая попытка', 'Другая задача', 'Повторение')


def repair_bank():
    js = (ROOT / 'books/ege/book-practice.js').read_text(encoding='utf-8')
    match = re.search(r'const repairs = .*?\|\| (\{[\s\S]*?^  \});', js, re.M)
    basic=(ROOT/'books/ege/base-practice-data.js').read_text(encoding='utf-8')
    basic_data=json.loads(re.search(r'repairs: (\{[\s\S]*?^  \}),', basic, re.M)[1])
    assert match, 'Missing repairs bank'
    data = {**basic_data,**json.loads(match[1])}
    expected = {f'{level[0]}{n}-{bank}' for level, count in LEVELS
                for n in range(1, count + 1) for bank in (0, 1)}
    assert set(data) == expected, set(data) ^ expected
    for key, pair in data.items():
        assert len(pair) == 2 and all(len(item) == 4 for item in pair), key
    return data


def stored(page, key):
    return page.evaluate('key => JSON.parse(window.ProfileStore?.load(key,null)??localStorage.getItem(key))', key)


def wrong(answer):
    value = Decimal(str(answer).strip().replace('−', '-').replace(',', '.'))
    return '87654321' if value != 87654321 else '87654322'


def lesson_link(work):
    link = work.locator('a[data-repair-lesson]')
    expect(link).to_be_visible()
    href = link.get_attribute('href')
    assert href, 'Missing lesson URL'
    url = urlsplit(href)
    assert url.scheme == 'https' and url.netloc == 'mathexam.space', href
    path = url.path.strip('/').split('/')
    named = len(path) >= 2 and path[-1] not in ('index.html', 'path', 'start', 'part-two')
    assert named or re.fullmatch(r'lesson[=/].+', url.fragment), href
    return href


def assisted_step(page, key, label, row, pair, step):
    work = page.locator('#work')
    field = work.locator('#work-value')
    profile=':profile:' in key
    title = label + (('Самостоятельно','Перенос','Через 3 дня') if profile else STEPS)[step]
    problem, answer = row[(0, 8, 12)[step]], row[(1, 9, 13)[step]]
    question, mini_answer = (row[4], row[5]) if step == 0 else pair[step - 1][:2]
    expect(work.locator('.kicker')).to_have_text(title)
    expect(work.locator('.problem')).to_have_text(problem)
    expect(field).to_have_value('')
    draft = row[2] if step == 0 else ('988' if profile else wrong(answer))
    if profile and step:
        draft={13:'π/12',15:'[20;30]',18:'{999}' if answer.startswith('{') or answer=='∅' else '(−5;−4)',19:'7;9'}.get(int(key.split(':')[-1]),'988')
    check_answer(page, draft)
    expect(work.locator('#work-feedback')).not_to_be_empty()
    before = stored(page, key)
    assert before['step'] == step and before['retry'] and not before['correct'], before
    assert not before['record'][step] and not before['shown'], before
    if step:
        assert not before['hints'], before
        # Keep an edited, not-yet-submitted value distinct from the rejected answer.
        draft += ',5'
        field.fill(draft)

    work.locator('#work-repair').click()
    expect(work.locator('[data-repair-question]')).to_have_text(question)
    href = lesson_link(work)
    fit(page)
    mini = work.locator('#repair-value')
    status = work.locator('#repair-status')
    mini.fill(wrong(mini_answer))
    mini.press('Enter')
    expect(status).not_to_be_empty()
    expect(mini).to_be_visible()
    rejected = status.text_content()
    mini.fill(str(mini_answer))
    mini.press('Enter')
    expect(status).not_to_be_empty()
    expect(status).not_to_have_text(rejected)
    button(work, 'К моей попытке').click()
    expect(mini).to_be_hidden()
    expect(work.locator('.kicker')).to_have_text(title)
    expect(work.locator('.problem')).to_have_text(problem)
    expect(field).to_have_value(draft)
    expect(work.locator('.comparison')).to_be_empty()
    after = stored(page, key)
    assert after['step'] == step and after['input'] == draft, after
    assert after['record'] == before['record'] and after['due'] == before['due'], after
    assert after['hints'] and not after['correct'] and not after['shown'], after

    check_answer(page, str(answer))
    expect(work.locator('#work-feedback')).to_contain_text('с помощью')
    completed = stored(page, key)
    assert completed['correct'] and completed['record'][step].startswith('с помощью'), completed
    return href


def route(page, url, level, bank, n, row, repairs):
    row=answers(level,n,bank,row)
    ref = f'{level[0]}{n}-{bank}'
    key = f'mathExam:book:practice:{bank + 1}:{level}:{n}'
    label = f'№{n} · {"АБ"[bank]} · '
    page.goto(url + f'#practice-{"ab"[bank]}-{n}')
    work = page.locator('#work')
    chapter = page.locator(f'#n{n}')
    links = [assisted_step(page, key, label, row, repairs[ref], 0)]
    work.locator('#work-next').click()
    links.append(assisted_step(page, key, label, row, repairs[ref], 1))
    work.locator('#work-compare').click()
    button(work, 'Всё обосновал').click()
    expect(work.locator('.comparison')).to_contain_text('Повторение с')
    scheduled = stored(page, key)
    assert scheduled['due'] > page.evaluate('Date.now()') and not scheduled['record'][2]

    button(work, 'Потренироваться сейчас').click()
    check_answer(page, str(row[13]))
    expect(work.locator('.comparison')).to_contain_text('Досрочная попытка не засчитана')
    early = stored(page, key)
    assert early['early'] and early['correct'] and early['record'] == scheduled['record'], early
    button(work, 'К главе').click()
    page.evaluate('window.practiceDays = 4')
    open_practice(chapter)
    expect(chapter.locator('.result-label')).to_contain_text('Пора повторить')
    links.append(assisted_step(page, key, label, row, repairs[ref], 2))
    result = stored(page, key)
    assert not result['early'] and result['prior'] and result['record'][:2] == scheduled['record'][:2]
    expect(chapter.locator('.result-label')).to_contain_text('Повторение · с помощью')
    button(work, 'К главе').click()
    expect(work).to_be_hidden()
    assert page.url.endswith(f'#n{n}')
    page.evaluate('window.practiceDays = 0')
    return links


def run(browser, site):
    repairs = repair_bank()
    links = set()
    with browser.new_context(viewport={'width': 360, 'height': 780},
                             locale='ru-RU', service_workers='block') as ctx:
        ctx.add_init_script('''{
            const now = Date.now;
            Date.now = () => now() + (window.practiceDays || 0) * 86400000;
        }''')
        ctx.route('**/*', lambda r: r.continue_() if r.request.url.startswith(site + '/') else r.abort())
        page = ctx.new_page()
        page.set_default_timeout(5000)
        errors = []
        page.on('pageerror', lambda err: errors.append(str(err)))
        for level, count in LEVELS:
            url = f'{site}/books/ege/{level}.html'
            page.goto(url)
            expect(page.locator('[data-try]')).to_have_count(count)
            for bank, element in enumerate(('chapter-questions', 'chapter-b')):
                rows = json.loads(page.locator('#' + element).text_content())
                assert len(rows) == count
                for n, row in enumerate(rows, 1):
                    try:
                        links.update(route(page, url, level, bank, n, row, repairs))
                        assert not errors, errors
                    except Exception as exc:
                        raise AssertionError(f'{level} №{n} · {"АБ"[bank]} · {page.url}') from exc
                print(f'{level} {"АБ"[bank]} · {count} routes OK', flush=True)
    print(f'360 px · 80 routes · 240 assisted steps · 80 early reviews excluded · {len(links)} lesson URLs')


if __name__ == '__main__':
    live = os.environ.get('EGE_BOOK_LIVE') == '1'
    target = nullcontext('https://mathexam.space') if live else server()
    with target as site, sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.environ.get('CHROMIUM'))
        try:
            run(browser, site)
        finally:
            browser.close()
