"""Check persistence using two independent lesson tabs and the previous storage format."""
from pathlib import Path
from tempfile import TemporaryDirectory


def check_drafts(browser, lesson):
    lesson = Path(lesson)
    url = lesson.as_uri()
    key = {'similarity': 'mx-similarity-route-v1', 'area-symmetry': 'mx-area-symmetry-v1'}[lesson.stem]
    ctx = browser.new_context(viewport={'width': 390, 'height': 844})
    first, transfer = ctx.new_page(), ctx.new_page()
    first.goto(url + '#1')
    transfer.goto(url + '#10')
    first.locator('#proof').fill('Первый вариант: отмечаю общую высоту.')
    transfer.locator('#opening').fill('Десятый вариант: сравниваю отрезки.')
    transfer.locator('#submitOpening').click()
    first.reload()
    transfer.reload()
    assert first.locator('#proof').input_value().startswith('Первый вариант')
    assert transfer.locator('#proof').is_visible()
    assert transfer.evaluate('state().opening').startswith('Десятый вариант')

    second = ctx.new_page()
    second.goto(url + '#1')
    first.locator('#proof').fill('Проверю пропорцию самостоятельно.')
    second.locator('#answer').fill('8')
    first.reload()
    assert first.locator('#proof').input_value().startswith('Проверю пропорцию')
    assert first.locator('#answer').input_value() == '8'

    # A failed write must retain all edits for the next successful save.
    first.evaluate("""() => {
        const original = Storage.prototype.setItem;
        Storage.prototype.setItem = function(key, value) {
            Storage.prototype.setItem = original;
            throw new DOMException('Transient storage failure', 'QuotaExceededError');
        };
    }""")
    first.locator('#proof').fill('Мой набранный текст пережил временный отказ.')
    first.locator('#answer').fill('19')
    first.reload()
    assert first.locator('#proof').input_value().startswith('Мой набранный текст')
    assert first.locator('#answer').input_value() == '19'

    # Seed the prior all-tasks schema and a damaged candidate entry for task 2.
    first.evaluate("""key => {
        localStorage.setItem(key, JSON.stringify({1:{proof:'Моя прежняя запись',answer:'15'}}));
        localStorage.setItem(localPrefix + ':task:1', '{');
    }""", key)
    first.goto(url + '#2')
    first.reload()
    assert first.locator('#proof').input_value() == ''
    assert first.locator('#restore-old-work').is_visible()
    first.locator('#answer').fill('37')
    first.locator('#restore-old-work').click()
    assert first.locator('#proof').input_value() == 'Моя прежняя запись'
    assert first.locator('#answer').input_value() == '37'
    first.reload()
    assert first.locator('#proof').input_value() == 'Моя прежняя запись'
    assert first.locator('#answer').input_value() == '37'
    first.evaluate("history.replaceState({otherLesson: 17}, '')")
    first.locator('#proof').fill('Продолжаю прежнее доказательство.')
    scoped_key = first.evaluate("localPrefix + ':task:1'")
    first.add_init_script("localStorage.removeItem(" + repr(scoped_key) + ")")
    first.reload()
    assert first.locator('#proof').input_value().startswith('Продолжаю прежнее')
    assert first.evaluate('history.state.otherLesson') == 17
    # A fresh history entry has no same-entry fallback.
    separate = ctx.new_page()
    separate.goto(url + '#2')
    assert separate.locator('#proof').input_value() == 'Моя прежняя запись'
    # Different offline folders can share localStorage in Chromium.
    with TemporaryDirectory() as tmp:
        copy = Path(tmp) / lesson.name
        copy.write_bytes(lesson.read_bytes())
        separate.goto(copy.as_uri() + '#1')
        assert separate.locator('#proof').input_value() == ''
        separate.locator('#proof').fill('Работа из другого файла.')
        separate.goto(copy.as_uri() + '#2')
        assert separate.locator('#proof').input_value() == ''
        assert separate.locator('#restore-old-work').is_hidden()
        separate.goto(url + '#1')
        assert separate.locator('#proof').input_value().startswith('Мой набранный текст')
    ctx.close()

    ctx = browser.new_context()
    ctx.add_init_script("Object.defineProperty(window, 'localStorage', {get(){throw Error('blocked')}})")
    tab = ctx.new_page()
    tab.goto(url + '#1')
    tab.locator('#proof').fill('Только в открытом документе')
    assert tab.locator('#proof').input_value().startswith('Только')
    assert tab.evaluate("history.state?.methodTask == null")
    tab.reload()
    assert tab.locator('#proof').input_value() == ''
    ctx.close()
    check_file_return(browser, url)


def check_file_return(browser, url):
    """Compare clearing an open file with losing the file store during navigation."""
    proof = 'Мой довод о равных углах и соответствующих отрезках.'
    cases = (
        ('localStorage.clear()', None, False),
        ('localStorage.clear(); sessionStorage.clear()', None, False),
        (None, 'localStorage.clear()', True),
        (None, 'localStorage.clear(); sessionStorage.clear()', False),
        (None, "Object.defineProperty(window,'localStorage',{get(){throw Error('blocked')}})", False),
    )
    for before_leaving, before_loading, should_restore in cases:
        context = browser.new_context(offline=True)
        pupil = context.new_page()
        pupil.goto(url + '#1')
        pupil.evaluate("history.replaceState({otherLesson:17}, '')")
        pupil.locator('#proof').fill(proof)
        if before_leaving:
            pupil.evaluate(before_leaving)
        if before_loading:
            pupil.add_init_script(before_loading)
        for _ in range(2):
            pupil.reload()
            assert pupil.locator('#proof').input_value() == (proof if should_restore else '')
            assert pupil.evaluate('history.state?.otherLesson') == 17
            assert pupil.evaluate('!!history.state?.methodTask') == should_restore
        context.close()
    # After clearing, a new write by the other tab starts a fresh local generation.
    context = browser.new_context(offline=True)
    earlier = context.new_page()
    later = context.new_page()
    earlier.goto(url + '#1')
    earlier.locator('#proof').fill(proof)
    later.goto(earlier.url)
    later.evaluate('localStorage.clear()')
    later.reload()
    assert later.locator('#proof').input_value() == ''
    later.locator('#answer').fill('19')
    earlier.reload()
    assert earlier.locator('#proof').input_value() == ''
    assert earlier.locator('#answer').input_value() == '19'
    context.close()

    context = browser.new_context(offline=True)
    one, ten = context.new_page(), context.new_page()
    one.goto(url + '#1')
    ten.goto(url + '#10')
    one.locator('#proof').fill(proof)
    ten.locator('#opening').fill('Найду соответствующие отрезки.')
    ten.locator('#submitOpening').click()
    assert one.evaluate('fileEpoch') != ten.evaluate('fileEpoch')
    for page in (one, ten):
        assert page.evaluate("localStorage.getItem(markerFor(fileEpoch)) === '1'")
        page.add_init_script('localStorage.removeItem(' + repr(page.evaluate('taskKey()')) + ')')
    one.reload()
    ten.reload()
    assert one.locator('#proof').input_value() == proof
    assert ten.evaluate('state().opening') == 'Найду соответствующие отрезки.'
    context.close()
