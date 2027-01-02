"""Exercise the full OGE lessons in clean local Chromium profiles."""
import os
from pathlib import Path
from urllib.parse import urlsplit

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
BASE = "https://mathexam.space/trainers/"
DIV = "oge-basics/multiplication-division/"


def local(route):
    u = urlsplit(route.request.url)
    f = ROOT / u.path.lstrip("/")
    if u.hostname == "mathexam.space" and f.is_file() and ROOT in f.resolve().parents:
        route.fulfill(path=f)
    else:
        route.abort()


def load(page, name):
    page.goto(BASE + name + ".html", wait_until="load")
    page.wait_for_timeout(100)


def enter(page, selector, raw):
    a = page.locator(selector).first
    a.fill(str(raw))
    a.press("Enter")


def practice(page):
    if page.locator('#view-practice').is_hidden():
        page.locator('[data-route="practice"]:visible').first.click()


def fractions(page):
    load(page, "oge-task6-fractions")
    page.wait_for_selector("#task6-credit", state="attached")
    assert page.locator("#ans").input_value() == ""
    enter(page, "#ans", "0,62")
    assert "Пока неверно" in page.locator("#mark").inner_text()
    assert page.locator("#task6-advice").count() == 0
    enter(page, "#ans", "-0,62")
    assert page.locator("#task6-advice").count() == 0
    # The established score includes an unassisted correction; the first-try
    # count remains separate. Extra advice must not modify either record.
    assert page.evaluate("streak===1 && currentRecord().status==='solved-retry'")
    assert page.locator(".state-first").text_content() == "0"
    assert page.locator(".state-retry").text_content() == "1"
    page.click("#settings summary")
    page.click("#restart")
    page.click("#settings summary")
    enter(page, "#ans", "0,62")
    page.locator("#hintToggle").click()
    assert "знак" in page.locator("#task6-advice").inner_text()
    enter(page, "#stepAnswer", 55)
    assert "делит" in page.locator("#task6-step-advice").inner_text().lower()
    page.reload()
    page.wait_for_timeout(200)
    enter(page, "#ans", "-0,62")
    assert "помощ" in page.locator("#mark").inner_text()
    assert page.locator(".state-first").text_content() == "0"
    assert page.locator(".state-supported").text_content() == "1"
    # Exercise the actual event handlers and both layers of feedback for every
    # task and every step. Do not export private advice functions for a test.
    count = page.evaluate("""async () => {
      const el=id=>document.getElementById(id);
      let n=0;
      cat='all'; startSet();
      for(pos=0;pos<order.length;pos++){
        renderTask();
        el('ans').value='9271291003';
        el('check').click();
        await Promise.resolve();
        if(el('task6-advice'))throw Error('Unrequested advice '+pos);
        el('hintToggle').click();
        if(!el('task6-advice')?.textContent)throw Error('Missing task advice '+pos);
        const session=hintSession();
        for(const step of session.plan.steps){
          el('stepAnswer').value='9271291003';
          el('stepCheck').click();
          await Promise.resolve();
          const hint=el('task6-step-advice')?.textContent;
          if(!hint||hint.includes('undefined'))throw Error(step.prompt);
          el('stepAnswer').value=step.expected.join('/');
          el('stepCheck').click();
          await Promise.resolve();
          if(el('task6-step-advice'))throw Error('Stale advice '+pos);
          n++;
        }
        const t=TASKS[order[pos]];
        el('ans').value=t.mode==='numerator'?String(t.n):t.n+'/'+t.d;
        el('check').click();
        await Promise.resolve();
        if(currentRecord().status!=='supported'||streak!==0)throw Error('Credit '+pos);
      }
      return n;
    }""")
    assert count >= 1000
    print("№6", count, "steps, help survives reload and correction keeps credit")


def common(page):
    path = "oge-basics/fraction-common-denominator"
    load(page, path)
    practice(page)
    page.locator("#fg-short").click()
    enter(page, "#fg-fast",16)
    page.locator("#fg-m").fill("1")
    enter(page, "#fg-k",1)
    assert "другой дроби" in page.locator("#fg-feedback").text_content()
    enter(page, "#fg-k",2)
    page.locator("#fg-u").fill("7")
    enter(page, "#fg-v",2)
    assert "дополнительный множитель" in page.locator("#fg-feedback").text_content()
    page.locator("#fg-help").click()
    enter(page, "#fg-v",6)
    enter(page, "#fg-n",13)
    assert "с помощью" in page.locator(".fg-mark").text_content()
    page.locator("#fg-toggle").click()
    field = "#practiceAnswer input"
    enter(page, field, "1 2")
    assert "одно число" in page.locator("#practiceFeedback").inner_text()
    enter(page, field, "24")
    assert "меньшее" in page.locator("#practiceFeedback").inner_text()
    enter(page, field, "10")
    assert "Сумма знаменателей" in page.locator("#practiceFeedback").inner_text()
    page.reload()
    page.wait_for_timeout(200)
    practice(page)
    if page.locator("#fg-toggle:visible").count():
        page.locator("#fg-toggle").click()
    enter(page, field, "12")
    assert page.locator("#supportedCount").text_content() == "1", page.evaluate("()=>__trainerDebug.state()")
    for value in [3, 2, "5/12"]:
        page.locator("#nextTask").click()
        enter(page, field, value)
    assert page.locator("#independentCount").text_content() == "3"
    page.goto(BASE + path + ".html?start=strips")
    enter(page, "#fs-parts", 12)
    page.locator("#fs-left").fill("3")
    enter(page, "#fs-right", 3)
    assert "другой полоске" in page.locator(".fs-feedback").inner_text()
    page.locator(".fs-hint").click()
    assert "= 2" not in page.locator(".fs-feedback").inner_text()
    enter(page, "#fs-right", 2)
    page.locator("#fs-top").fill("5")
    enter(page, "#fs-bottom", 24)
    assert "одну полоску" in page.locator(".fs-feedback").inner_text()
    print("LCD practice, reload and strip feedback")


def equations(page):
    load(page, "oge-task9-equations")
    messages = page.evaluate("""()=>{
      const task=illus('LB',{Lt:[{br:{k:F(4),inner:[T(1,1),T(-3)]}}],Rt:[T(20)]});
      return ['','5','2','7','8'].map(x=>checkFinal(task,x));
    }""")
    assert messages[0]["need"] and "скобки" in messages[1]["msg"]
    assert "обратное действие" in messages[2]["msg"]
    assert "16" in messages[3]["msg"] and messages[4]["ok"]
    runs = page.evaluate("""()=>{
      let checks=0;
      for(const t of [...BANK,...Object.keys(GENS).flatMap(k=>Array.from({length:5},()=>genTask(k)))]){
        if(!checkFinal(t,decStr(taskKey(t))).ok)throw Error(t.fam);
        for(const raw of ['-2','0','4','103','7/9']){
          const response=checkFinal(t,raw);
          if(!response.ok&&(!response.msg||response.msg.includes('undefined')))throw Error(t.fam);
          checks++;
        }
      }
      return checks;
    }""")
    field = "#mara-list .task-card:visible input.ans"
    assert page.locator(field).first.input_value() == ""
    enter(page, field, "")
    assert "Сначала" in page.locator(".task-card:visible > .fb").first.inner_text()
    enter(page, field, 1001)
    assert "слева" in page.locator(".task-card:visible > .fb").first.inner_text()
    page.reload()
    page.wait_for_timeout(200)
    answer = page.evaluate("()=>decStr(taskKey(EXAM_BANK[0]))")
    enter(page, field, answer)
    assert "Исправлено" in page.locator(".task-card:visible > .fb").first.inner_text()
    assert page.evaluate("()=>maraState.clean.size") == 0
    page.locator("#mara-list + .minimal-task-nav .minimal-next").click()
    page.locator(".task-card:visible .minimal-hint").first.click()
    page.locator(".task-card:visible .step button").filter(has_text="Подсказка").first.click()
    page.reload()
    page.wait_for_timeout(200)
    page.locator("#mara-list + .minimal-task-nav .minimal-next").click()
    enter(page, field, page.evaluate("()=>decStr(taskKey(EXAM_BANK[1]))"))
    assert "с подсказкой" in page.locator(".task-card:visible > .fb").first.inner_text()
    assert page.evaluate("()=>maraState.clean.size") == 0
    print("№9", runs, "checks and recovery")


def triangles(page):
    load(page, "oge-task15-triangles")
    assert page.evaluate("()=>Number.isNaN(parseAns('1 2'))&&parseAns('1 / 2')===0.5")
    page.wait_for_timeout(450)
    enter(page, "#ans", -100)
    assert "знак" in page.locator("#fb").inner_text()
    enter(page, "#ans", page.evaluate("()=>fmtNum(tr.t.ans)"))
    assert "с подсказкой" in page.locator("#fb").inner_text()
    assert page.evaluate("()=>tr.missed&&tr.hinted&&tr.done&&streak===0")
    assert "ничего не отнимают" not in page.locator(".pnote").first.text_content()
    print("№15 signed answer and accounting")


def division(page, name):
    load(page, DIV + name)
    page.wait_for_selector("html[data-division-support]", state="attached")
    practice(page)
    state = "()=>{let {task,stepIndex,phase}=__trainerDebug.state();return {s:task.steps[stepIndex],t:task,p:phase}}"
    checked = False
    for _ in range(55):
        args = page.evaluate(state)
        phase, step, task = args["p"], args["s"], args["t"]
        if phase == "done":
            break
        if phase == "digit":
            if not checked:
                if not page.locator("#hint2").is_visible():
                    page.get_by_text('Нужна помощь?',exact=True).first.click()
                page.locator("#hint2").click()
                assert not page.locator("#multiples .reveal").count()
                assert "граница:" not in page.locator("#hintStack").text_content()
                checked = True
            page.locator("#multiples .multiple").nth(step["qd"]).click()
        elif phase in ("product", "remainder"):
            field = "#answerArea input"
            n = step["prod" if phase == "product" else "rem"]
            if n == 0:
                for bad in ["", "0 0", "0,0000000001"]:
                    enter(page, field, bad)
                    assert page.evaluate(state)["p"] == phase
            if args["s"]["sourceIndex"] < 2:
                enter(page, field, n+1)
                assert page.locator("#feedback.bad").is_visible()
            enter(page, field, n)
        elif phase in ("comma", "bring"):
            page.locator("#"+phase+"Btn").click()
        else:
            enter(page, "#answerArea input", task[{"shiftCount":"shift","shiftDividend":"display","shiftDivisor":"d"}[phase]])
    assert page.evaluate(state)["p"] == "done"
    assert page.locator("#supported").text_content() == "1"
    assert page.locator("#independent").text_content() == "0"
    if name.endswith("checkpoint"):
        page.locator("#nextBtn").click()
        if not page.locator("#solution").is_visible():
            page.get_by_text('Нужна помощь?',exact=True).first.click()
        page.locator("#solution").click()
        page.wait_for_function("document.getElementById('reviewed').textContent === '1'")
        assert page.locator("#multiplesWrap").is_hidden()
        assert page.locator("#independent").text_content() == "0"
        if page.locator('.bs-navigation').count():
            page.locator('.bs-navigation > summary').first.click()
        page.locator('[data-route="check"]:visible').first.click()
        for i in range(3):
            mode=page.evaluate("()=>__trainerDebug.state().check.tasks[__trainerDebug.state().check.i].mode")
            enter(page, "#checkAnswer input", '999,99' if mode=='remainder' else '999999')
        assert page.locator("#resultScore").text_content() == "0/3"
        assert page.locator("#reviewList details:not([open])").count() == 3
        first=page.evaluate("()=>__trainerDebug.state().check.tasks[0].expected")
        enter(page,"#reviewList input",first)
        assert "Первоначальный балл сохранён" in page.locator("#reviewList").inner_text()
        assert page.locator("#resultScore").text_content() == "0/3"
    print(name, task["original"], "ok")


if __name__ == "__main__":
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.environ.get("PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH"))
        for width in (360, 1366):
            ctx = browser.new_context(viewport={"width": width, "height":800}, is_mobile=width < 500)
            page = ctx.new_page()
            page.route("**/*",local)
            page.set_default_timeout(5000)
            errors = []
            page.on("pageerror",lambda error:errors.append(str(error)))
            print("Width",width)
            fractions(page)
            common(page)
            equations(page)
            triangles(page)
            for slug in ("long-division-zero-in-quotient","long-division-mixed-checkpoint",
                         "long-division-one-digit","long-division-two-digit","long-division-with-remainder",
                         "decimal-division-natural","decimal-divisor-shift","long-division-quotient-digit","division-append-zeros"):
                division(page,slug)
            assert not errors, errors
            ctx.close()
        browser.close()
