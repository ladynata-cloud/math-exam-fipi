"""Seed the real generator to exercise the public form. Independent recalculation is in generator.cjs."""


def answer(page, n, seed=None):
    if seed is None:
        seed = int(page.locator('#task-text').get_attribute('data-seed'))
    task = page.evaluate('([n,seed])=>ProfileBank.generate(n,document.querySelector("#difficulty").value,seed)', [n,seed])
    assert page.locator('#task-text').inner_html() == task['text'].replace(' < ', ' &lt; ')
    if n <= 12:
        page.locator('#short-answer').fill(task['answer'])
        page.locator('#check-short').click()
    else:
        for f in task['fields']:
            el = page.locator('#answer-' + f['id'])
            if f['mode'] == 'choice':
                el.select_option(f['answer'])
            else:
                el.fill(f['answer'])
        page.locator('#check-written').click()
