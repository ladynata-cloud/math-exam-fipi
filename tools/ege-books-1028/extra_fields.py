"""Reproduce the generated condition without reading or writing a pupil's work."""
from playwright.sync_api import expect


def current(page):
    return page.evaluate("""() => ProfileBank.generate(Number(document.querySelector('#jump').value),
        document.querySelector('#difficulty').value,Number(document.querySelector('#task-text').dataset.seed))""")


def solve(page):
    task = current(page)
    if task['id'] <= 12:
        page.fill('#short-answer', task['answer'])
        page.click('#check-short')
    else:
        for field in task['fields']:
            name = field['id']
            value = task['solution'][name]
            selector = f'#answers input[name="{name}"]'
            if field.get('options'):
                page.check(f'{selector}[value="{value}"]')
            else:
                page.fill(selector, value)
        page.click('#check-written')
    expect(page.locator('#feedback')).to_contain_text('Верно.')
