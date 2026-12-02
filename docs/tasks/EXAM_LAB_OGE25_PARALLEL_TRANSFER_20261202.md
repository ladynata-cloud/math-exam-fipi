# EXAM-LAB-852-A01 — поиск вспомогательной параллели

- Owner: MathExam; date: 2026-12-02.
- Base: main @ 13db67037455e3ac5f87e6d0fb9e3f66e8ff83d8.
- Branch: lab/oge25-parallel-transfer-20261202.
- Review level: NEW_ARCHETYPE (experimental standalone interaction).
- Scope: #852 line A, linked #850, #807, #818; existing OGE #557/#636/#644 preserved.
- Release authorization: [standing owner policy](../OWNER_RELEASE_AUTHORIZATION.md). This request authorizes the bounded pilot and draft PR; release only after applicable gates, not in this iteration.

## Goal and context
Teach discovery of an auxiliary parallel in a trapezoid rather than recognition of a pre-drawn line. The known sum of base angles gives a right triangle after moving a lateral side parallel to itself. Existing course already contains trapezoids; this is an isolated methodological prototype, not another course, not an official FIPI item or a claim of full coverage.

## Scope and files
Only docs/exam-lab/oge25-parallel.html, docs/exam-lab/test_oge25.py and this specification. No main, live course, bank, board, assistant, navigation, shared state or release files changed. No data sent outside the browser. Revert the pilot by closing its draft; no migration.

## Teacher protocol (15–20 min)
1. Ask for an idea before the calculation. Do not mention the parallel or right triangle yet. If no idea: offer the hint button only as needed; levels target height, difference of bases, then the exact auxiliary construction.
2. Ask why AE = AD − BC and why the angle at B is 90°, then find the unknown leg and height. Compare the written reasoning with the worked solution.
3. Two near-transfer tasks: the known leg changes, then the base difference and leg ratio change. Keep the auxiliary line hidden until explicitly requested. No prompt from teacher during first attempt.
4. Record correct first numerical attempt and hint use separately from proof. Numeric success is not proof mastery. On paper mark three independent reasoning elements (parallel/parallelogram, angle, area/height) as present or absent; do not call this an official exam rubric.
5. Delayed probe (teacher only, 1–3 days): bases 30 and 13, AB=8, sum of base angles 90°. Derive the auxiliary line independently, without the old drawing. Answer 2580/17: missing leg 15, height 120/17, area 43/2 × 120/17. Do not show the answer beforehand. The two digital transfer tasks are near transfer; delayed probe still same family, not evidence of broad far transfer.

## Math and technical evidence
Exact reference: d = AD−BC, right triangle legs AB and CD, h = AB×CD/d, S = (AD+BC)×h/2. Current fixtures: 48, 312/5, 930/13. The original third fixture was 594/5. Coordinates verify the parallelogram translation, both leg lengths, perpendicular vectors and polygon shoelace area independently. Local command: python docs/exam-lab/test_oge25.py (Python Playwright and /usr/bin/chromium required). 21/21 exact mathematics checks; 72/72 Chromium assertions at 320/390/768/1280 px using page.set_content of the HTML. Browser navigation via file:// blocked in execution environment; in-memory HTML was tested, not public URL. Checks cover malformed denominator, no construction initially, three hints, right-angle mark, no premature reveal without an idea or correct number, resetting state, accepted exact fraction and comma decimal, wrong answer guidance and separate independent transfer count. HTML blob bcac671104c824fee8effa69eff85ef3142fcf45 verified identical to local tested file. Full repo CI and live integration not yet checked; actual pupil proof and retention not measured. No claim of ready release.

## External review
Fable consultation requested: not run; FABLE_API_KEY absent in current execution environment, no authorized terminal in fuzzy space yodel. 0 calls, 0 attributable tokens and spending. No substitute API, no private data. When available: sanitized problem/solution/hint sequence, critique disclosure timing, alternate geometric strategies, check mathematical edge cases and compare prototype with contrasting method. Record actual provider/model/request/usage and review exact candidate; do not call this current pilot externally reviewed.

## Next
Run applicable CI, inspect visual rendering and compare with current #636/#644 route before integration; test actual pupils with teacher and delayed task. Next laboratory topic B (profile second part) unless a release blocker has priority. No new competing course or branch for the same pilot.


## A01-EXTREMUM · самостоятельный перенос: оценка вместо вычисления (02.12.2026)

Авторские задачи для тетради; выдавать только условия, без названия метода. Первая — изменение цели, вторая — обратная проверка существования. Это не официальный вариант и не замена действующего курса. Не подсказывать способ в первой попытке (2–3 минуты); фиксировать идею, ответ, обоснование и максимальный уровень помощи отдельно.

### Условия для ученика

1. В выпуклой трапеции основания равны 18 и 8. Сумма углов при большем основании равна 90°. Какой наибольшей может быть площадь трапеции? Докажите, что такая площадь достижима.
2. У другой выпуклой трапеции основания 22 и 10, сумма углов при большем основании 90°. Возможна ли площадь 97? А площадь 96? Если возможна, найдите боковые стороны и углы при большем основании. Обоснуйте каждый ответ.

### Учителю: эталон и адресные подсказки

Общий эталон: через B провести BE ∥ CD к основанию AD. Поскольку оба угла при большем основании острые, E лежит внутри AD. BCDE — параллелограмм; AE=d=a−b, ∠ABE=90°. Пусть катеты AB=u, BE=v. Тогда u²+v²=d², h=uv/d, S=(a+b)uv/(2d). Из (u−v)²≥0 следует 2uv≤d², значит h≤d/2 и S≤(a+b)d/4. Равенство ровно при u=v, то есть углах 45° и 45°. Достижимость: при A=(0,0), D=(a,0), B=(d/2,d/2), C=(d/2+b,d/2) получаем выпуклую трапецию с требуемыми углами. Доказательство не заменять экспериментом на чертеже.

1. Эталон: d=10, h≤5, S≤65. Равнобедренная трапеция с высотой 5 и углами 45° достигает 65. Если ученик говорит «данных мало», попросить найти не одну площадь, а границу. Если ошибается в гипотенузе, попросить объяснить, почему AE=18−8. Если уже вывел uv, но не находит максимум: уровень 1 — «Чему равно u²+v²?», уровень 2 — «Как знак (u−v)² ограничивает произведение uv?», уровень 3 — показать эталон. Если привёл только пример равнобедренной трапеции, спросить, почему другой вариант не даст больше.
2. Эталон: d=12, S≤96; 97 невозможно. При 96 высота 6, равенство в оценке требует u=v=6√2, углы 45° и 45°. Если ученик просто пишет «97 не получается», спросить об универсальной верхней границе; если нашёл 96, но не доказал уникальность пары боковых сторон, спросить, когда достигается равенство в (u−v)²≥0. Эталон — только после самостоятельной записи.
Рубрика не является экзаменационными баллами: (а) полезное построение, (б) универсальная оценка, (в) достижимость/условие равенства, (г) самостоятельное применение к новой паре оснований. Отметить каждый пункт независимо; уровни помощи 0/1/2/3. Для второй задачи — отсутствие подсказки до попытки. Это ближне-средний перенос цели, не измеренное широкое освоение.

### Воспроизводимая математическая проверка

Python 3, без сторонних библиотек. 6146/6146 точных утверждений на 1020 невырожденных рациональных трапециях (перпендикулярность, площадь через формулу Гаусса, верхняя граница и условие равенства), плюс числовые эталоны и отрицательные контроли. Конечная проверка не заменяет приведённое общее доказательство. HTML и прежние задания не меняются. Новая ученическая проба не проводилась; новый CI требуется.

```python
from fractions import Fraction as F
from math import gcd

checks=0
def check(condition):
    global checks
    assert condition
    checks+=1

def shoelace(poly):
    return abs(sum(x*y1-y*x1 for (x,y),(x1,y1) in zip(poly,poly[1:]+poly[:1])))/2

def verify(a,b,x,h):
    d=a-b
    A=(F(0),F(0)); B=(x,h); C=(x+b,h); D=(F(a),F(0)); E=(F(d),F(0))
    l2=x*x+h*h; r2=(d-x)**2+h*h
    check(0<x<d and h>0)
    check(x*(x-d)+h*h==0)
    check(l2+r2==d*d)
    area=shoelace([A,B,C,D]); bound=F((a+b)*d,4)
    check(area==F(a+b,2)*h)
    check(area<=bound)
    check((area==bound)==(l2==r2))
    return area

check(verify(18,8,F(5),F(5))==65)
check(verify(22,10,F(6),F(6))==96)
check(F(97,16)>6)
check(F(96,16)==6)
check(F(2)*6**2==72)
check(verify(18,8,F(18,5),F(24,5))==F(312,5))
fixtures=0
for a,b in [(18,8),(22,10),(15,5),(30,13)]:
    d=a-b
    for n in range(1,21):
        for m in range(1,21):
            if gcd(n,m)!=1: continue
            t=F(n,m)
            x=d*t*t/(1+t*t); h=d*t/(1+t*t)
            verify(a,b,x,h); fixtures+=1
check(F(66,13)>5)
check(F(312,5)<65)
print(f'{checks}/{checks} exact assertions; {fixtures} rational nondegenerate trapezoids')
```

Fable: вызовов 0, токенов 0, в текущей среде ключ отсутствует, browser connector требует исходного авторизованного контекста. Кредиты не приобретались. Не менять main, не выпускать без #807.

## 3 декабря. Проверка письменных решений на уроке

Перед открытием образца ученик записывает своё рассуждение. После открытия текст остаётся доступен для чтения. В итогах учитель видит все три исходные записи и число открытых подсказок по каждой задаче. Пустая запись обозначена явно. Итог можно распечатать перед перезапуском или закрытием страницы. Новая попытка очищает все записи.

На содержимом, полученном по локальному HTTP, прошли 21 точная математическая проверка и 112 браузерных проверок при ширине 320, 390, 768 и 1280 пикселей. Учительский комплект дополнительно проверен 6146 точными утверждениями. Реальная проба на уроке и включение эксперимента в курс остаются отдельными этапами.

## Контроль переноса на другую тройку длин

В третьей задаче основания равны 22 и 9, AB = 5. Вспомогательный прямоугольный треугольник имеет гипотенузу 13 и катеты 5 и 12. Его высота равна 60/13, искомая площадь равна 930/13. Верный ответ можно сократить или расширить. Приближение 71,53846153846 и ответ прежнего варианта 118,8 не принимаются. Две первые задачи используют тройку 6, 8, 10. Все записи существуют только в текущей открытой странице.

Обе дроби в доказательстве набраны с горизонтальной чертой. При вводе равенство проверяется точным перекрёстным умножением целых чисел. Для близкого округления выводится отдельная подсказка о сохранении обыкновенной дроби.
