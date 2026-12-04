"""Check both proof courses from the map with no access to the public site."""
from playwright.sync_api import expect


def check_proofs(page, map_url):
    for family, correct in (('geometry','39/5'),('number','(23,22);(9,6);(7,2)')):
        page.goto(map_url)
        student = page.locator(f'a[href*="paired-proofs/index.html?family={family}"]')
        assert student.evaluate("a=>a.protocol==='file:'")
        student.click()
        expect(page.locator('#work')).to_be_hidden()
        page.locator('#idea').fill('Проверю своё предположение')
        page.locator('#ideaForm [type="submit"]').click()
        page.locator('#modelButton').click()
        expect(page.locator('#model svg')).to_be_visible()
        knob=page.locator('#model input[type=range]')
        before=page.locator('#measure').inner_text()
        knob.press('ArrowRight')
        assert page.locator('#measure').inner_text()!=before
        page.locator('#answer').fill(correct)
        page.locator('#proof').fill('Обоснование передаю преподавателю.')
        page.locator('#answerForm button').click()
        expect(page.locator('#feedback')).to_contain_text('для проверки преподавателем')
        page.locator('#stageLinks a[href$="stage=week"]').click()
        expect(page.locator('#work')).to_be_hidden()
        assert not page.locator('a[href*="teacher.html"]').count()
        page.locator('header a').first.click()
        assert page.url==map_url
        teacher=page.locator(f'a[href*="paired-proofs/teacher.html#{family}"]')
        assert teacher.evaluate("a=>a.protocol==='file:'")
        teacher.click()
        expect(page.locator('#'+family+' tbody tr')).to_have_count(6)
        page.locator('header a').first.click()
        assert page.url==map_url
