'use strict';
// Keys are the existing profile number / zero-based variant. Extra practice is never a fourth scheduled variant.
globalThis.MEProfileExamples = {
  "1/0": {
    "q": "В равнобедренной трапеции основания равны 24 и 14, а боковая сторона равна 13. Найди площадь трапеции.",
    "a": "228",
    "hint": "Опусти две высоты на большее основание. Раздели разность 24 − 14 между двумя равными отрезками по краям.",
    "why": "На каждый край приходится (24 − 14) ÷ 2 = 5. По теореме Пифагора высота равна √(13² − 5²) = 12. Площадь равна (24 + 14) ÷ 2 · 12 = 228.",
    "errors": {
      "247": "Так получится, если умножить среднюю линию на боковую сторону. Найди высоту как катет прямоугольного треугольника с гипотенузой 13.",
      "12": "Это высота. Умножь её на полусумму оснований 24 и 14."
    },
    "svg": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 320 200\" role=\"img\" aria-label=\"Равнобедренная трапеция с основаниями 24 и 14 и боковыми сторонами 13.\" font-family=\"DejaVu Sans,Arial,sans-serif\" font-size=\"17\"><rect width=\"320\" height=\"200\" fill=\"white\"/><path d=\"M25.6,165.2 L81.6,30.8 L238.4,30.8 L294.4,165.2 Z\" fill=\"#edf4ff\" stroke=\"#182f4c\" stroke-width=\"2.2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M59.14,100.31 L48.06,95.69\" fill=\"none\" stroke=\"#174c9e\" stroke-width=\"2.4\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M260.86,100.31 L271.94,95.69\" fill=\"none\" stroke=\"#174c9e\" stroke-width=\"2.4\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><text x=\"160\" y=\"23\" fill=\"#182f4c\" font-size=\"18\" text-anchor=\"middle\" font-weight=\"700\">14</text><text x=\"160\" y=\"189\" fill=\"#182f4c\" font-size=\"18\" text-anchor=\"middle\" font-weight=\"700\">24</text><text x=\"30\" y=\"98\" fill=\"#174c9e\" font-size=\"18\" text-anchor=\"middle\" font-weight=\"700\">13</text></svg>"
  },
  "1/1": {
    "q": "O — центр окружности, A и B лежат на ней. Угол OAB равен 31°. Точка C лежит на большей дуге AB между A и B. Найди угол ACB в градусах.",
    "a": "59",
    "hint": "Радиусы OA и OB равны. Вычти из 180° два угла по 31°, чтобы найти угол AOB.",
    "why": "Угол AOB равен 180° − 2 · 31° = 118°. Точка C находится на большей дуге, поэтому угол ACB опирается на меньшую. Он равен половине 118°, то есть 59°.",
    "errors": {
      "118": "Это центральный угол AOB. Как связан с ним вписанный угол, опирающийся на ту же дугу?",
      "121": "Такой угол опирался бы на большую дугу. Выбери дугу AB, на которой нет вершины C."
    },
    "svg": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 320 200\" role=\"img\" aria-label=\"Точка C на большей дуге AB. Показаны радиусы OA и OB, угол OAB равен 31°.\" font-family=\"DejaVu Sans,Arial,sans-serif\" font-size=\"17\"><rect width=\"320\" height=\"200\" fill=\"white\"/><circle cx=\"160\" cy=\"98\" r=\"76\" stroke=\"#182f4c\" stroke-width=\"2.2\" fill=\"none\"/><path d=\"M94.86,137.14 L225.14,137.14 L160,22 Z\" fill=\"#edf4ff\" stroke=\"#182f4c\" stroke-width=\"2.2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M94.86,137.14 L160,98 L225.14,137.14\" fill=\"none\" stroke=\"#174c9e\" stroke-width=\"2.2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M119.71,122.21 A29 29 0 0 1 123.86,137.14\" fill=\"none\" stroke=\"#a63813\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M148.18,42.89 A24 24 0 0 0 171.82,42.89\" fill=\"none\" stroke=\"#006c60\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><circle cx=\"160\" cy=\"98\" r=\"3\" stroke=\"#174c9e\" stroke-width=\"0.4\" fill=\"#174c9e\"/><circle cx=\"94.86\" cy=\"137.14\" r=\"3\" stroke=\"#182f4c\" stroke-width=\"0.4\" fill=\"#182f4c\"/><circle cx=\"225.14\" cy=\"137.14\" r=\"3\" stroke=\"#182f4c\" stroke-width=\"0.4\" fill=\"#182f4c\"/><circle cx=\"160\" cy=\"22\" r=\"3\" stroke=\"#182f4c\" stroke-width=\"0.4\" fill=\"#182f4c\"/><text x=\"75\" y=\"150\" fill=\"#182f4c\" font-size=\"18\" text-anchor=\"middle\" font-weight=\"700\">A</text><text x=\"245\" y=\"150\" fill=\"#182f4c\" font-size=\"18\" text-anchor=\"middle\" font-weight=\"700\">B</text><text x=\"170\" y=\"16\" fill=\"#182f4c\" font-size=\"18\" text-anchor=\"middle\" font-weight=\"700\">C</text><text x=\"160\" y=\"90\" fill=\"#174c9e\" font-size=\"18\" text-anchor=\"middle\" font-weight=\"700\">O</text><text x=\"149\" y=\"128\" fill=\"#a63813\" font-size=\"16\" text-anchor=\"middle\" font-weight=\"700\">31°</text><text x=\"160\" y=\"65\" fill=\"#006c60\" font-size=\"18\" text-anchor=\"middle\" font-weight=\"700\">?</text></svg>"
  },
  "1/2": {
    "q": "В треугольнике ABC биссектриса AD пересекает сторону BC в точке D. Известно, что AB = 9, AC = 12. Площадь ABC равна 49. Найди площадь ABD.",
    "a": "21",
    "hint": "По теореме о биссектрисе BD относится к DC так же, как 9 к 12. Сократи это отношение.",
    "why": "Основания BD и DC относятся как 3 к 4. Высота из A общая, поэтому площади относятся так же. На ABD приходятся 3 части из 7. Его площадь равна 49 ÷ 7 · 3 = 21.",
    "errors": {
      "28": "Это площадь ACD. Вопрос о треугольнике с основанием BD. Вычти свой результат из 49.",
      "24,5": "Пополам делится угол A. Для площадей с общей высотой сравни отрезки BD и DC по теореме о биссектрисе."
    },
    "svg": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 320 200\" role=\"img\" aria-label=\"Биссектриса AD делит угол A пополам. Выделен треугольник ABD. Стороны AB и AC равны 9 и 12.\" font-family=\"DejaVu Sans,Arial,sans-serif\" font-size=\"17\"><rect width=\"320\" height=\"200\" fill=\"white\"/><path d=\"M113.51,23.35 L60.94,168 L259.06,168 Z\" fill=\"#edf4ff\" stroke=\"#182f4c\" stroke-width=\"2.2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M113.51,23.35 L60.94,168 L145.85,168 Z\" fill=\"#e2f6ef\" stroke=\"#182f4c\" stroke-width=\"2.2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M113.51,23.35 L145.85,168\" fill=\"none\" stroke=\"#006c60\" stroke-width=\"2.2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M101.89,55.31 A34 34 0 0 0 120.93,56.54\" fill=\"none\" stroke=\"#a63813\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M120.93,56.54 A34 34 0 0 0 137.62,47.32\" fill=\"none\" stroke=\"#a63813\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M111.58,53.29 L111.07,61.28\" fill=\"none\" stroke=\"#a63813\" stroke-width=\"1.7\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M128,49.62 L131.87,56.63\" fill=\"none\" stroke=\"#a63813\" stroke-width=\"1.7\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><text x=\"113.51\" y=\"17.35\" fill=\"#182f4c\" font-size=\"18\" text-anchor=\"middle\" font-weight=\"700\">A</text><text x=\"53.94\" y=\"191\" fill=\"#182f4c\" font-size=\"18\" text-anchor=\"middle\" font-weight=\"700\">B</text><text x=\"265.06\" y=\"191\" fill=\"#182f4c\" font-size=\"18\" text-anchor=\"middle\" font-weight=\"700\">C</text><text x=\"145.85\" y=\"191\" fill=\"#006c60\" font-size=\"18\" text-anchor=\"middle\" font-weight=\"700\">D</text><text x=\"71.23\" y=\"95\" fill=\"#174c9e\" font-size=\"18\" text-anchor=\"middle\" font-weight=\"700\">9</text><text x=\"204.28\" y=\"89\" fill=\"#174c9e\" font-size=\"18\" text-anchor=\"middle\" font-weight=\"700\">12</text><text x=\"106.77\" y=\"132\" fill=\"#006c60\" font-size=\"18\" text-anchor=\"middle\" font-weight=\"700\">?</text></svg>"
  },
  "2/0": {
    "q": "Даны векторы <b>u</b> = (−3; 8) и <b>v</b> = (−5; −2). Найди длину вектора <b>u</b> + <b>v</b>.",
    "a": "10",
    "hint": "Сложи отдельно первые координаты −3 и −5, затем вторые координаты 8 и −2.",
    "why": "Вектор суммы имеет координаты (−8; 6). Его длина равна √((−8)² + 6²) = √100 = 10.",
    "errors": {
      "100": "Ты получил квадрат длины. Извлеки из него неотрицательный квадратный корень.",
      "14": "Так получится при сложении модулей координат. Считай их катетами прямоугольного треугольника и найди гипотенузу."
    },
    "svg": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 320 200\" role=\"img\" aria-label=\"Из начала координат отложены векторы u с координатами (−3; 8) и v с координатами (−5; −2). Сторона клетки равна единице.\" font-family=\"DejaVu Sans,Arial,sans-serif\" font-size=\"17\"><rect width=\"320\" height=\"200\" fill=\"white\"/><g transform=\"translate(-24 0)\"><path d=\"M109,12 L109,180\" fill=\"none\" stroke=\"#d5deec\" stroke-width=\"0.85\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M123,12 L123,180\" fill=\"none\" stroke=\"#d5deec\" stroke-width=\"0.85\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M137,12 L137,180\" fill=\"none\" stroke=\"#d5deec\" stroke-width=\"0.85\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M151,12 L151,180\" fill=\"none\" stroke=\"#d5deec\" stroke-width=\"0.85\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M165,12 L165,180\" fill=\"none\" stroke=\"#d5deec\" stroke-width=\"0.85\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M179,12 L179,180\" fill=\"none\" stroke=\"#d5deec\" stroke-width=\"0.85\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M193,12 L193,180\" fill=\"none\" stroke=\"#d5deec\" stroke-width=\"0.85\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M207,12 L207,180\" fill=\"none\" stroke=\"#d5deec\" stroke-width=\"0.85\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M221,12 L221,180\" fill=\"none\" stroke=\"#d5deec\" stroke-width=\"0.85\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M235,12 L235,180\" fill=\"none\" stroke=\"#d5deec\" stroke-width=\"0.85\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M249,12 L249,180\" fill=\"none\" stroke=\"#d5deec\" stroke-width=\"0.85\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M109,12 L249,12\" fill=\"none\" stroke=\"#d5deec\" stroke-width=\"0.85\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M109,26 L249,26\" fill=\"none\" stroke=\"#d5deec\" stroke-width=\"0.85\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M109,40 L249,40\" fill=\"none\" stroke=\"#d5deec\" stroke-width=\"0.85\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M109,54 L249,54\" fill=\"none\" stroke=\"#d5deec\" stroke-width=\"0.85\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M109,68 L249,68\" fill=\"none\" stroke=\"#d5deec\" stroke-width=\"0.85\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M109,82 L249,82\" fill=\"none\" stroke=\"#d5deec\" stroke-width=\"0.85\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M109,96 L249,96\" fill=\"none\" stroke=\"#d5deec\" stroke-width=\"0.85\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M109,110 L249,110\" fill=\"none\" stroke=\"#d5deec\" stroke-width=\"0.85\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M109,124 L249,124\" fill=\"none\" stroke=\"#d5deec\" stroke-width=\"0.85\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M109,138 L249,138\" fill=\"none\" stroke=\"#d5deec\" stroke-width=\"0.85\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M109,152 L249,152\" fill=\"none\" stroke=\"#d5deec\" stroke-width=\"0.85\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M109,166 L249,166\" fill=\"none\" stroke=\"#d5deec\" stroke-width=\"0.85\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M109,180 L249,180\" fill=\"none\" stroke=\"#d5deec\" stroke-width=\"0.85\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M104,138 L262.8,138\" fill=\"none\" stroke=\"#182f4c\" stroke-width=\"1.7\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M268,138 L260,141.44 L260,134.56 Z\" fill=\"#182f4c\" stroke=\"#182f4c\" stroke-width=\"1\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M207,186 L207,11.2\" fill=\"none\" stroke=\"#182f4c\" stroke-width=\"1.7\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M207,6 L210.44,14 L203.56,14 Z\" fill=\"#182f4c\" stroke=\"#182f4c\" stroke-width=\"1\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M221,135 L221,141\" fill=\"none\" stroke=\"#182f4c\" stroke-width=\"1.4\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M204,124 L210,124\" fill=\"none\" stroke=\"#182f4c\" stroke-width=\"1.4\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><text x=\"278\" y=\"143\" fill=\"#182f4c\" font-size=\"16\" text-anchor=\"middle\" font-weight=\"700\">x</text><text x=\"218\" y=\"15\" fill=\"#182f4c\" font-size=\"16\" text-anchor=\"middle\" font-weight=\"700\">y</text><text x=\"199\" y=\"155\" fill=\"#182f4c\" font-size=\"13\" text-anchor=\"middle\" font-weight=\"700\">0</text><text x=\"221\" y=\"155\" fill=\"#182f4c\" font-size=\"13\" text-anchor=\"middle\" font-weight=\"700\">1</text><text x=\"215\" y=\"128\" fill=\"#182f4c\" font-size=\"13\" text-anchor=\"middle\" font-weight=\"700\">1</text><path d=\"M207,138 L167.28,32.09\" fill=\"none\" stroke=\"#174c9e\" stroke-width=\"2.9\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M165,26 L172.54,33.85 L164.49,36.87 Z\" fill=\"#174c9e\" stroke=\"#174c9e\" stroke-width=\"1\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M207,138 L143.04,163.59\" fill=\"none\" stroke=\"#006c60\" stroke-width=\"2.9\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M137,166 L144.69,158.29 L147.88,166.28 Z\" fill=\"#006c60\" stroke=\"#006c60\" stroke-width=\"1\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><circle cx=\"207\" cy=\"138\" r=\"3\" stroke=\"#182f4c\" stroke-width=\"0.4\" fill=\"#182f4c\"/><text x=\"149\" y=\"32\" fill=\"#174c9e\" font-size=\"18\" text-anchor=\"middle\" font-weight=\"700\">u</text><text x=\"122\" y=\"174\" fill=\"#006c60\" font-size=\"18\" text-anchor=\"middle\" font-weight=\"700\">v</text></g></svg>"
  },
  "2/1": {
    "q": "Два вектора <b>u</b> и <b>v</b> отложены от одной точки. Их длины равны 5 и 8, а расстояние между их концами равно 7. Найди скалярное произведение <b>u</b> · <b>v</b>.",
    "a": "20",
    "hint": "Расстояние 7 равно длине разности векторов. Подставь 7, 5 и 8 в формулу квадрата длины разности.",
    "why": "Из равенства 7² = 5² + 8² − 2 · (<b>u</b> · <b>v</b>) получаем 2 · (<b>u</b> · <b>v</b>) = 89 − 49 = 40. Скалярное произведение равно 20.",
    "errors": {
      "40": "Разность 5² + 8² − 7² даёт удвоенное скалярное произведение. Что осталось сделать?",
      "-20": "В квадрате разности перед удвоенным скалярным произведением стоит минус. Вычти 7² из суммы 5² и 8²."
    },
    "svg": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 320 200\" role=\"img\" aria-label=\"Из общей точки отложены два вектора длины 5 и 8. Концы векторов соединены отрезком длины 7.\" font-family=\"DejaVu Sans,Arial,sans-serif\" font-size=\"17\"><rect width=\"320\" height=\"200\" fill=\"white\"/><path d=\"M115,30.1 L280,160\" fill=\"none\" stroke=\"#182f4c\" stroke-width=\"2.1\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M40,160 L111.1,36.85\" fill=\"none\" stroke=\"#174c9e\" stroke-width=\"3.2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M115,30.1 L113.47,43.07 L104.53,37.91 Z\" fill=\"#174c9e\" stroke=\"#174c9e\" stroke-width=\"1\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M40,160 L272.2,160\" fill=\"none\" stroke=\"#006c60\" stroke-width=\"3.2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M280,160 L268,165.16 L268,154.84 Z\" fill=\"#006c60\" stroke=\"#006c60\" stroke-width=\"1\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><circle cx=\"40\" cy=\"160\" r=\"3\" stroke=\"#182f4c\" stroke-width=\"0.4\" fill=\"#182f4c\"/><text x=\"61\" y=\"94\" fill=\"#174c9e\" font-size=\"18\" text-anchor=\"middle\" font-weight=\"700\">5</text><text x=\"160\" y=\"184\" fill=\"#006c60\" font-size=\"18\" text-anchor=\"middle\" font-weight=\"700\">8</text><text x=\"208\" y=\"83\" fill=\"#182f4c\" font-size=\"18\" text-anchor=\"middle\" font-weight=\"700\">7</text><text x=\"114\" y=\"21\" fill=\"#174c9e\" font-size=\"18\" text-anchor=\"middle\" font-weight=\"700\">u</text><text x=\"291\" y=\"166\" fill=\"#006c60\" font-size=\"18\" text-anchor=\"middle\" font-weight=\"700\">v</text></svg>"
  },
  "2/2": {
    "q": "Даны точки A(−1; 1), B(2; 3) и C(t; −6). Угол ABC прямой. Найди t.",
    "a": "8",
    "hint": "Вычти из координат A и C координаты B, чтобы получить два вектора с началом в вершине прямого угла.",
    "why": "Векторы BA и BC имеют координаты (−3; −2) и (t − 2; −9). Они перпендикулярны, поэтому −3(t − 2) + 18 = 0. Отсюда t − 2 = 6 и t = 8.",
    "errors": {
      "6": "Это первая координата вектора BC. Она равна t − 2. Прибавь абсциссу B, чтобы получить абсциссу C.",
      "-4": "Проверь знак произведения вторых координат векторов BA и BC. Обе координаты отрицательны."
    },
    "svg": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 320 200\" role=\"img\" aria-label=\"Точки A, B и C образуют ломаную. Прямой угол ABC отмечен квадратиком у точки B.\" font-family=\"DejaVu Sans,Arial,sans-serif\" font-size=\"17\"><rect width=\"320\" height=\"200\" fill=\"white\"/><path d=\"M80,62 L125,32 L215,167\" fill=\"none\" stroke=\"#174c9e\" stroke-width=\"2.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M114.18,39.21 L121.39,50.03 L132.21,42.82\" fill=\"none\" stroke=\"#a63813\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><circle cx=\"80\" cy=\"62\" r=\"3\" stroke=\"#182f4c\" stroke-width=\"0.4\" fill=\"#182f4c\"/><circle cx=\"125\" cy=\"32\" r=\"3\" stroke=\"#182f4c\" stroke-width=\"0.4\" fill=\"#182f4c\"/><circle cx=\"215\" cy=\"167\" r=\"3\" stroke=\"#182f4c\" stroke-width=\"0.4\" fill=\"#182f4c\"/><text x=\"66\" y=\"87\" fill=\"#182f4c\" font-size=\"17\" text-anchor=\"middle\" font-weight=\"700\">A(−1; 1)</text><text x=\"125\" y=\"21\" fill=\"#182f4c\" font-size=\"17\" text-anchor=\"middle\" font-weight=\"700\">B(2; 3)</text><text x=\"246\" y=\"190\" fill=\"#182f4c\" font-size=\"17\" text-anchor=\"middle\" font-weight=\"700\">C(t; −6)</text></svg>"
  },
  "3/0": {
    "q": "У прямоугольного параллелепипеда стороны основания равны 4 и 8, а пространственная диагональ равна 12. Найди объём.",
    "a": "256",
    "hint": "Чтобы найти квадрат высоты, вычти из 12² квадраты обеих сторон основания.",
    "why": "Квадрат высоты равен 12² − 4² − 8² = 64. Значит, высота равна 8. Объём равен 4 · 8 · 8 = 256.",
    "errors": {
      "384": "В этом произведении 12 принято за высоту. Диагональ длиннее высоты. Используй сумму квадратов трёх рёбер.",
      "64": "Это квадрат высоты. Найди саму высоту и умножь её на площадь основания."
    },
    "svg": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 320 200\" role=\"img\" aria-label=\"Прямоугольный параллелепипед. Соседние рёбра основания равны 8 и 4. Пространственная диагональ равна 12.\" font-family=\"DejaVu Sans,Arial,sans-serif\" font-size=\"17\"><rect width=\"320\" height=\"200\" fill=\"white\"/><path d=\"M68,171 L191.2,171 L191.2,47.8 L68,47.8 Z\" fill=\"#f8fbff\" stroke=\"#182f4c\" stroke-width=\"2.2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M191.2,171 L238.94,147.9 L238.94,24.7 L191.2,47.8 Z\" fill=\"#dfebfd\" stroke=\"#182f4c\" stroke-width=\"2.2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M68,47.8 L191.2,47.8 L238.94,24.7 L115.74,24.7 Z\" fill=\"#edf4ff\" stroke=\"#182f4c\" stroke-width=\"2.2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M68,171 L115.74,147.9 L238.94,147.9\" fill=\"none\" stroke=\"#64768b\" stroke-width=\"1.65\" stroke-linecap=\"round\" stroke-linejoin=\"round\" stroke-dasharray=\"5 4\"/><path d=\"M115.74,24.7 L115.74,147.9\" fill=\"none\" stroke=\"#64768b\" stroke-width=\"1.65\" stroke-linecap=\"round\" stroke-linejoin=\"round\" stroke-dasharray=\"5 4\"/><path d=\"M68,171 L238.94,24.7\" fill=\"none\" stroke=\"#006c60\" stroke-width=\"2.7\" stroke-linecap=\"round\" stroke-linejoin=\"round\" stroke-dasharray=\"7 4\"/><path d=\"M68,61.8 L82,61.8 L82,47.8\" fill=\"none\" stroke=\"#a63813\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M172.2,171 L189.3,162.72 L208.3,162.72\" fill=\"none\" stroke=\"#a63813\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M225.44,154.43 L225.44,139.43 L238.94,132.9\" fill=\"none\" stroke=\"#a63813\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><text x=\"130\" y=\"194\" fill=\"#174c9e\" font-size=\"18\" text-anchor=\"middle\" font-weight=\"700\">8</text><text x=\"230\" y=\"182\" fill=\"#174c9e\" font-size=\"18\" text-anchor=\"middle\" font-weight=\"700\">4</text><text x=\"172\" y=\"118\" fill=\"#006c60\" font-size=\"18\" text-anchor=\"middle\" font-weight=\"700\">12</text></svg>"
  },
  "3/1": {
    "q": "Конический сосуд высотой 12 см стоит вершиной вниз, его ось вертикальна. В нём 64 см³ воды. Высота слоя воды от вершины равна 8 см. Сколько ещё кубических сантиметров можно долить?",
    "a": "152",
    "hint": "Вода и весь сосуд образуют подобные конусы. Узнай, во сколько раз высота всего сосуда больше 8 см.",
    "why": "Отношение высот равно 12 ÷ 8 = 1,5. Объёмы подобных конусов относятся как кубы высот. Вместимость равна 64 · 1,5³ = 216 см³. Долить можно 216 − 64 = 152 см³.",
    "errors": {
      "216": "Это вместимость сосуда. Из неё нужно вычесть объём уже налитой воды.",
      "32": "Такой результат даёт линейная зависимость от высоты. Радиус тоже меняется. Возведи отношение высот в куб."
    },
    "svg": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 320 200\" role=\"img\" aria-label=\"Осевое сечение конического сосуда высотой 12 см. Вода выделена цветом от вершины до уровня 8 см.\" font-family=\"DejaVu Sans,Arial,sans-serif\" font-size=\"17\"><rect width=\"320\" height=\"200\" fill=\"white\"/><path d=\"M160,179 L106.1,23 L213.9,23 Z\" fill=\"#f8fbff\" stroke=\"#182f4c\" stroke-width=\"2.2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M160,179 L124.07,75 L195.93,75 Z\" fill=\"#c2eee5\" stroke=\"#006c60\" stroke-width=\"2.2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M106.1,23 L160,179 L213.9,23\" fill=\"none\" stroke=\"#182f4c\" stroke-width=\"2.2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M124.07,75 L195.93,75\" fill=\"none\" stroke=\"#006c60\" stroke-width=\"2.4\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M71,23 L106.1,23\" fill=\"none\" stroke=\"#64768b\" stroke-width=\"1\" stroke-linecap=\"round\" stroke-linejoin=\"round\" stroke-dasharray=\"3 3\"/><path d=\"M71,179 L248,179\" fill=\"none\" stroke=\"#64768b\" stroke-width=\"1\" stroke-linecap=\"round\" stroke-linejoin=\"round\" stroke-dasharray=\"3 3\"/><path d=\"M195.93,75 L248,75\" fill=\"none\" stroke=\"#64768b\" stroke-width=\"1\" stroke-linecap=\"round\" stroke-linejoin=\"round\" stroke-dasharray=\"3 3\"/><path d=\"M78,23 L78,175.1\" fill=\"none\" stroke=\"#182f4c\" stroke-width=\"1.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M78,179 L75.42,173 L80.58,173 Z\" fill=\"#182f4c\" stroke=\"#182f4c\" stroke-width=\"1\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M78,179 L78,26.9\" fill=\"none\" stroke=\"#182f4c\" stroke-width=\"1.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M78,23 L80.58,29 L75.42,29 Z\" fill=\"#182f4c\" stroke=\"#182f4c\" stroke-width=\"1\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M241,75 L241,175.1\" fill=\"none\" stroke=\"#182f4c\" stroke-width=\"1.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M241,179 L238.42,173 L243.58,173 Z\" fill=\"#182f4c\" stroke=\"#182f4c\" stroke-width=\"1\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M241,179 L241,78.9\" fill=\"none\" stroke=\"#182f4c\" stroke-width=\"1.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M241,75 L243.58,81 L238.42,81 Z\" fill=\"#182f4c\" stroke=\"#182f4c\" stroke-width=\"1\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><text x=\"41\" y=\"107\" fill=\"#182f4c\" font-size=\"17\" text-anchor=\"middle\" font-weight=\"700\">12 см</text><text x=\"275\" y=\"132\" fill=\"#182f4c\" font-size=\"17\" text-anchor=\"middle\" font-weight=\"700\">8 см</text></svg>"
  },
  "3/2": {
    "q": "В цилиндр вписан шар. Площадь полной поверхности цилиндра равна 54π. Найди объём шара, делённый на π.",
    "a": "36",
    "hint": "Нарисуй осевое сечение цилиндра с вписанной окружностью. Вырази высоту цилиндра через радиус шара r.",
    "why": "Радиус цилиндра равен r, высота равна 2r. Два основания и боковая поверхность дают 2πr² + 2πr · 2r = 6πr². Значит, r² = 9 и r = 3. Делим объём шара на π и получаем <span class=\"frac\"><span>4</span><span>3</span></span> · 3³ = 36.",
    "errors": {
      "3": "Ты нашёл радиус. Подставь его в формулу объёма шара и сократи π.",
      "27": "Это куб радиуса. Проверь, какой множитель остаётся перед ним в формуле объёма шара после сокращения π."
    },
    "svg": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 320 200\" role=\"img\" aria-label=\"Шар вписан в прямой круговой цилиндр. Показаны основания и боковая поверхность цилиндра.\" font-family=\"DejaVu Sans,Arial,sans-serif\" font-size=\"17\"><rect width=\"320\" height=\"200\" fill=\"white\"/><circle cx=\"160\" cy=\"100\" r=\"71\" stroke=\"#174c9e\" stroke-width=\"2.3\" fill=\"#edf4ff\"/><path d=\"M89,30.74 L89,169.26\" fill=\"none\" stroke=\"#182f4c\" stroke-width=\"2.2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M231,30.74 L231,169.26\" fill=\"none\" stroke=\"#182f4c\" stroke-width=\"2.2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><ellipse cx=\"160\" cy=\"30.74\" rx=\"71\" ry=\"15.62\" stroke=\"#182f4c\" stroke-width=\"2.2\" fill=\"none\"/><path d=\"M89,169.26 A71 15.62 0 0 1 231,169.26\" fill=\"none\" stroke=\"#182f4c\" stroke-width=\"1.6\" stroke-linecap=\"round\" stroke-linejoin=\"round\" stroke-dasharray=\"5 4\"/><path d=\"M89,169.26 A71 15.62 0 0 0 231,169.26\" fill=\"none\" stroke=\"#182f4c\" stroke-width=\"2.2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></svg>"
  },
  "4/0": {
    "q": "Порядок 20 докладов определяют жеребьёвкой. На видео запишут первые девять докладов и каждый четвёртый. Какова вероятность, что единственный доклад Лены запишут?",
    "a": "0,6",
    "hint": "Выпиши номера докладов, кратные четырём. Отметь среди них те, что уже входят в первую девятку.",
    "why": "Из номеров 4, 8, 12, 16, 20 первые два уже учтены. Запишут 9 + 5 − 2 = 12 докладов. Все позиции Лены равновероятны, поэтому вероятность равна 12 ÷ 20 = 0,6.",
    "errors": {
      "0,7": "В сумме 9 + 5 некоторые номера встречаются дважды. Какие из первых девяти делятся на четыре?",
      "0,65": "Ты убрал одно совпадение. Проверь, есть ли среди первых девяти ещё один номер, кратный четырём."
    }
  },
  "4/1": {
    "q": "В лотерее по одному билету с каждым номером от 10 до 59 включительно. Выбирают один билет наугад. Какова вероятность, что в его номере есть цифра 3?",
    "a": "0,28",
    "hint": "Сначала выпиши номера от 30 до 39. Затем ищи номера с тройкой в единицах только вне этой десятки.",
    "why": "Тройку в десятках имеют 10 номеров. Ещё четыре номера — 13, 23, 43 и 53. Всего билетов 59 − 10 + 1 = 50. Вероятность равна 14 ÷ 50 = 0,28.",
    "errors": {
      "0,3": "Проверь, сколько раз ты учёл билет 33. Он один, хотя троек в нём две.",
      "0,2": "Учтены только номера с тройкой в десятках. Проверь остальные номера, которые оканчиваются на 3."
    }
  },
  "4/2": {
    "q": "Из 50 школьников 31 ходит в бассейн, 23 занимаются теннисом. Вероятность того, что случайно выбранный школьник посещает ровно одно из этих двух занятий, равна 0,64. Какова вероятность, что он не посещает ни одно из них?",
    "a": "0,14",
    "hint": "Умножь 0,64 на 50. Столько человек учтено ровно один раз в сумме 31 + 23.",
    "why": "Ровно одно занятие посещают 32 человека. В сумме 31 + 23 те, кто ходит на оба занятия, учтены по два раза. Оба занятия посещают (54 − 32) ÷ 2 = 11 человек. Не ходят ни на одно 50 − 32 − 11 = 7 человек. Искомая вероятность равна 7 ÷ 50 = 0,14.",
    "errors": {
      "0,36": "Среди тех, кто не выбрал ровно одно занятие, есть и участники обоих занятий. Найди, сколько человек входят в оба списка.",
      "0,22": "Это вероятность посещать оба занятия. Вычти из единицы её и вероятность посещать ровно одно."
    }
  },
  "5/0": {
    "q": "Три датчика срабатывают при движении независимо друг от друга с вероятностями 0,5, 0,6 и 0,7. Какова вероятность, что при движении сработает хотя бы один датчик?",
    "a": "0,94",
    "hint": "Запиши вероятность отказа каждого датчика, вычитая вероятность его срабатывания из единицы.",
    "why": "По независимости вероятность трёх отказов равна 0,5 · 0,4 · 0,3 = 0,06. Подходит любой другой исход. Искомая вероятность равна 1 − 0,06 = 0,94.",
    "errors": {
      "0,06": "Это вероятность, что не сработает ни один датчик. Перейди к противоположному событию.",
      "0,21": "Это вероятность срабатывания всех трёх. Подойдут и один, и два датчика. Какое единственное сочетание не подходит?"
    }
  },
  "5/1": {
    "q": "В мешке 3 чёрных и 2 белых шара. Наугад вынимают два шара подряд без возвращения. Какова вероятность получить шары разных цветов?",
    "a": "0,6",
    "hint": "Начни с порядка «чёрный, затем белый». Сколько всего шаров останется в мешке после первого извлечения?",
    "why": "Вероятность порядка «чёрный, затем белый» равна <span class=\"frac\"><span>3</span><span>5</span></span> · <span class=\"frac\"><span>2</span><span>4</span></span> = 0,3. В обратном порядке получаем ту же вероятность. Порядки несовместны, поэтому складываем 0,3 + 0,3 = 0,6.",
    "errors": {
      "0,3": "Это вероятность одного порядка цветов. Посчитай вероятность обратного порядка и сложи результаты.",
      "0,48": "Проверь знаменатель второй дроби. Первый шар в мешок не вернули, поэтому при втором выборе шаров меньше."
    }
  },
  "5/2": {
    "q": "Первый цех выпускает 75% всех деталей, второй — остальные. В первом цехе проверку не проходят 4% деталей, во втором — 3%. Из деталей, не прошедших проверку, наугад выбрали одну. Какова вероятность, что её выпустил первый цех?",
    "a": "0,8",
    "hint": "Возьми для расчёта 400 деталей. Раздели их между цехами в соответствии с долями выпуска.",
    "why": "Из 400 деталей первый цех выпускает 300, второй — 100. Проверку не проходят 12 деталей первого цеха и 3 второго. Среди этих 15 деталей доля первого цеха равна 12 ÷ 15 = 0,8.",
    "errors": {
      "0,75": "Это доля первого цеха во всём выпуске. Оставь в выборке только детали, которые не прошли проверку.",
      "0,03": "В знаменателе у тебя весь выпуск. Оставь там только детали обоих цехов, которые не прошли проверку."
    }
  },
  "6/0": {
    "q": "Найди корень уравнения 8<sup>x + 2</sup> = (<span class=\"frac\"><span>1</span><span>4</span></span>)<sup>x − 1</sup>.",
    "a": "-0,8",
    "hint": "Запиши 8 и четверть в виде степеней двойки. Какой знак должен быть у показателя, чтобы получить четверть?",
    "why": "Получаем степени двойки с показателями 3(x + 2) и −2(x − 1). Приравниваем их. Из 3x + 6 = −2x + 2 следует 5x = −4, значит, x = −0,8.",
    "errors": {
      "-8": "Так получится, если заменить четверть четвёркой. Проверь знак показателя в записи четверти как степени двойки.",
      "-1,6": "Проверь раскрытие скобок в −2(x − 1). Какой знак у произведения двух отрицательных чисел?"
    }
  },
  "6/1": {
    "q": "Реши уравнение √(12 − x) = x.",
    "a": "3",
    "hint": "Прежде чем возводить обе части в квадрат, определи, какие значения x возможны по знаку левой части.",
    "why": "Требуется x ≥ 0. После возведения в квадрат имеем x² + x − 12 = 0, то есть (x − 3)(x + 4) = 0. Корень −4 отрицателен, а для x = 3 получаем √9 = 3.",
    "errors": {
      "-4": "Подставь −4 в исходное уравнение. Может ли арифметический квадратный корень равняться отрицательному числу?",
      "4": "Подставь 4 вместо x. Сравни 12 − 4 с квадратом правой части."
    }
  },
  "6/2": {
    "q": "Найди произведение всех корней уравнения log<sub>3</sub>(x² − 8x + 16) = 3.",
    "a": "-11",
    "hint": "Возведи основание логарифма в степень, указанную справа. Полученное число приравняй к выражению в скобках.",
    "why": "Получаем (x − 4)² = 27. Есть два разных корня, и аргумент логарифма у обоих положителен. В уравнении x² − 8x − 11 = 0 произведение корней по теореме Виета равно −11.",
    "errors": {
      "16": "Это свободный член аргумента логарифма. Сначала перенеси влево число, которому равен аргумент.",
      "8": "Это сумма корней. В приведённом квадратном уравнении произведение корней равно свободному члену."
    }
  },
  "7/0": {
    "q": "Вычисли <span class=\"frac\"><span>7⁷ − 7⁵</span><span>16 · 49²</span></span>.",
    "a": "21",
    "hint": "Вынеси 7⁵ за скобки в числителе.",
    "why": "Числитель равен 7⁵ · (7² − 1) = 48 · 7⁵. Знаменатель равен 16 · 7⁴. После сокращения остаётся 3 · 7 = 21.",
    "errors": {
      "3": "Такое частное дают числовые множители. Проверь, сколько семёрок останется при сокращении 7⁵ и 49².",
      "7": "Это частное степеней семёрки. Учти ещё множитель в скобках после вынесения 7⁵ и число 16 в знаменателе."
    }
  },
  "7/1": {
    "q": "Вычисли √(15 + 6√6) + √(15 − 6√6).",
    "a": "6",
    "hint": "Раскрой квадрат (3 + √6)² и сравни с первым подкоренным выражением.",
    "why": "Под корнями стоят (3 + √6)² и (3 − √6)². Поскольку 3 &gt; √6, оба выражения в скобках положительны. Получаем (3 + √6) + (3 − √6) = 6.",
    "errors": {
      "36": "Проверь, не нашёл ли ты квадрат всей суммы. Сама сумма корней положительна.",
      "30": "Так складываются числа под корнями. Сначала представь каждое из них как квадрат суммы или разности."
    }
  },
  "7/2": {
    "q": "Известно, что tg α = 5. Вычисли <span class=\"frac\"><span>cos 2α</span><span>1 − sin 2α</span></span>.",
    "a": "-1,5",
    "hint": "Вырази sin 2α через тангенс по формуле <span class=\"frac\"><span>2 tg α</span><span>1 + tg² α</span></span> и подставь 5.",
    "why": "По формулам двойного угла sin 2α = <span class=\"frac\"><span>10</span><span>26</span></span>, а cos 2α = <span class=\"frac\"><span>1 − 25</span><span>26</span></span>. Умножаем числитель и знаменатель исходной дроби на 26. Получаем <span class=\"frac\"><span>−24</span><span>26 − 10</span></span> = −1,5.",
    "errors": {
      "1,5": "Знаменатель положителен. Проверь знак разности 1 − 5² в формуле для cos 2α."
    }
  },
  "8/0": {
    "q": "Касательная к графику функции f в точке с абсциссой 2 проходит через A(−2; −4) и B(6; 2). Найди f′(2).",
    "a": "0,75",
    "hint": "Запиши наклон касательной как дробь с разностью ординат B и A в числителе и разностью абсцисс в том же порядке в знаменателе.",
    "why": "Производная равна наклону касательной. При движении от A к B значение y растёт на 2 − (−4) = 6, а x растёт на 6 − (−2) = 8. Поэтому f′(2) = <span class=\"frac\"><span>6</span><span>8</span></span> = 0,75.",
    "errors": {
      "-0,75": "От A к B обе координаты растут. Проверь, в одном ли порядке ты вычитаешь координаты.",
      "6": "Это приращение y на всём участке AB. Раздели его на приращение x."
    }
  },
  "8/1": {
    "q": "Для всех действительных x производная функции f равна (x + 5)(x + 1)²(x − 2)(x − 6). Найди расстояние на оси x между двумя точками локального минимума функции f.",
    "a": "11",
    "hint": "Расставь знаки f′ по обе стороны от каждого из чисел −5, −1, 2 и 6.",
    "why": "На пяти промежутках слева направо производная имеет знаки «−, +, +, −, +». Переход от минуса к плюсу происходит при x = −5 и x = 6. Между ними 6 − (−5) = 11 единиц.",
    "errors": {
      "4": "В точке −1 квадрат (x + 1)² обращается в ноль. Проверь, меняет ли он знак при переходе через эту точку.",
      "1": "Если ты сложил абсциссы минимумов, отметь их на оси. Для расстояния вычти меньшую абсциссу из большей."
    }
  },
  "8/2": {
    "q": "График f на отрезке [0; 7] — ломаная с последовательными вершинами (0; 0), (1; −2), (3; 0), (5; 4), (7; 0). Функция F — первообразная f, причём F(7) = −1. Найди F(0).",
    "a": "-6",
    "hint": "Найди изменение F от 0 до 3 по площади треугольника под осью x, учитывая знак f.",
    "why": "Под осью лежит треугольник с основанием 3 и высотой 2, над осью — с основанием 4 и высотой 4. Поэтому F(7) − F(0) = −3 + 8 = 5. Отсюда F(0) = −1 − 5 = −6.",
    "errors": {
      "4": "Приращение от 0 до 7 прибавляют к F(0). Чтобы вернуться от F(7) к F(0), это приращение нужно вычесть.",
      "-12": "Проверь знак вклада первой фигуры. На интервале (0; 3) функция f отрицательна, поэтому F убывает."
    }
  },
  "9/0": {
    "q": "Объём аудиофайла в мегабайтах вычисляют по формуле V = <span class=\"frac\"><span>60bt</span><span>8000</span></span>, где t — длительность в минутах, b — скорость записи в килобитах в секунду. На носителе свободно 77 МБ. Какое наибольшее число файлов по 5 минут при b = 160 можно сохранить целиком?",
    "a": "12",
    "hint": "Подставь t = 5 и b = 160 в формулу объёма одного файла.",
    "why": "Один файл занимает <span class=\"frac\"><span>60 · 160 · 5</span><span>8000</span></span> = 6 МБ. Для 12 файлов потребуется 72 МБ, а для 13 уже 78 МБ. Поместятся только 12.",
    "errors": {
      "13": "Умножь объём одного файла на 13 и сравни результат с 77 МБ. Последняя запись должна поместиться целиком.",
      "6": "Это объём одной записи в мегабайтах. Определи, сколько раз такой объём укладывается в 77 МБ."
    }
  },
  "9/1": {
    "q": "Температура жидкости в градусах Цельсия через t минут после начала охлаждения равна T = 14 + 48 · 2<sup>−0,2t</sup>. Через сколько минут температура достигнет 17 °C?",
    "a": "20",
    "hint": "Вычти из требуемой температуры 17 °C постоянную часть формулы 14 °C.",
    "why": "Получаем 48 · 2<sup>−0,2t</sup> = 3. Значит, 2<sup>−0,2t</sup> = <span class=\"frac\"><span>1</span><span>16</span></span> = 2⁻⁴. Из −0,2t = −4 находим t = 20 минут.",
    "errors": {
      "4": "Столько раз вдвое уменьшается разность T − 14. Проверь, сколько минут нужно для одного такого уменьшения при показателе −0,2t.",
      "15": "Подставь t = 15. Показатель станет равен −3. Сравни полученную температуру с 17 °C."
    }
  },
  "9/2": {
    "q": "Высота арочного потолка в метрах равна h = 7,5 − 0,1x², где x — расстояние по горизонтали от середины зала в метрах. По центру зала ставят прямоугольный стенд высотой 2,2 м. Над всем горизонтальным верхом стенда нужен зазор не менее 0,4 м по вертикали. Какова наибольшая ширина стенда в метрах?",
    "a": "14",
    "hint": "Составь неравенство для высоты потолка над краем стенда, учитывая высоту 2,2 м и зазор 0,4 м.",
    "why": "Потолок ниже всего над краями стенда. Там нужно 7,5 − 0,1x² ≥ 2,6, откуда x² ≤ 49. До каждого края может быть по 7 м, поэтому ширина достигает 14 м.",
    "errors": {
      "7": "Это расстояние от середины до одного края. Стенд занимает столько же места по другую сторону от середины.",
      "49": "Это верхняя граница квадрата расстояния x. Найди само расстояние и учти оба края."
    }
  },
  "10/0": {
    "q": "Катер прошёл 30 км против течения, простоял 40 минут и вернулся тем же путём. Вся поездка заняла 5 часов 40 минут. Скорость течения равна 2,5 км в час, собственная скорость катера постоянна. Найди скорость катера по течению в километрах в час.",
    "a": "15",
    "hint": "Найди разность скоростей по течению и против него. В одном случае к собственной скорости прибавляют 2,5 км в час, в другом столько же вычитают.",
    "why": "В движении катер был 5 часов. Если против течения скорость равна x, то по течению она равна x + 5. Получаем <span class=\"frac\"><span>30</span><span>x</span></span> + <span class=\"frac\"><span>30</span><span>x + 5</span></span> = 5. После упрощения (x − 10)(x + 3) = 0. Подходит x = 10. На обратном пути скорость равна 15 км в час.",
    "errors": {
      "10": "Столько километров в час катер проходит против течения. На обратном пути течение помогает вместо того, чтобы замедлять катер.",
      "12,5": "Получилась собственная скорость катера. Для движения по течению прибавь скорость воды."
    }
  },
  "10/1": {
    "q": "Пустой бассейн первый насос заполняет за 8 часов, второй за 12 часов. Оба насоса включили одновременно, через 3 часа первый выключили. Расход воды у каждого насоса постоянный. Сколько ещё часов нужно второму насосу, чтобы заполнить бассейн?",
    "a": "4,5",
    "hint": "Представь объём бассейна как 24 равные части и найди, сколько частей оба насоса заполняют вместе за час.",
    "why": "Первый насос за час заполняет 3 части из 24, второй — 2. За 3 часа вместе они заполнят 15 частей. Остальные 9 частей второй насос заполнит за 4,5 часа.",
    "errors": {
      "7,5": "Это всё время работы второго насоса с момента включения. Вычти время, которое он уже работал вместе с первым.",
      "9": "После совместной работы осталось 9 частей из 24. Уточни, сколько таких частей второй насос заполняет за час."
    }
  },
  "10/2": {
    "q": "В два бака разлили 40 кг раствора с массовой долей соли 10%. Из первого бака выпарили 4 кг воды, а во втором растворили ещё 4 кг соли. Массовые доли соли сравнялись. Сколько килограммов раствора было во втором баке до изменений?",
    "a": "32",
    "hint": "Вычисли общую массу соли в двух баках после добавления 4 кг соли.",
    "why": "Соли стало 0,1 · 40 + 4 = 8 кг. Общая масса раствора осталась равной 40 кг. Доли одинаковы, поэтому в каждом баке теперь 20% соли. Если во втором было x кг раствора, то 0,1x + 4 = 0,2(x + 4). Отсюда 0,1x = 3,2 и x = 32 кг.",
    "errors": {
      "36": "Такова масса во втором баке после добавления соли. Вернись к моменту, когда раствор только разлили.",
      "8": "Если ты нашёл массу раствора в первом баке, вычти её из 40. Если это масса соли, найди её конечную долю и составь уравнение для второго бака."
    }
  },
  "11/0": {
    "q": "График линейной функции f проходит через точки (−2; 8) и (4; −1). Найди f(9).",
    "a": "-8,5",
    "hint": "Найди, на сколько меняется f при увеличении x на единицу, если от −2 до 4 значение функции падает с 8 до −1.",
    "why": "За 6 единиц по оси x функция убывает на 9, то есть на 1,5 за единицу. От 4 до 9 ещё 5 единиц, поэтому f(9) = −1 − 5 · 1,5 = −8,5.",
    "errors": {
      "-7,5": "Это изменение функции от 4 до 9. Прибавь его к значению f(4).",
      "6,5": "По двум заданным точкам видно, что прямая убывает. Проверь знак изменения при движении вправо от x = 4."
    }
  },
  "11/1": {
    "q": "Вершина графика квадратичной функции — точка (−2; 5). Парабола проходит через точку (0; −3). Найди расстояние между точками её пересечения с прямой y = −27.",
    "a": "8",
    "hint": "Подставь координаты (0; −3) в формулу y = a(x + 2)² + 5.",
    "why": "Получаем −3 = 4a + 5, значит, a = −2. На уровне y = −27 имеем −2(x + 2)² + 5 = −27, откуда (x + 2)² = 16. Абсциссы равны −6 и 2, ординаты одинаковы. Расстояние равно 2 − (−6) = 8.",
    "errors": {
      "4": "Это расстояние от оси симметрии до одной из точек. Вторая точка расположена так же далеко с другой стороны оси.",
      "16": "Таково значение квадрата (x + 2)². Найди обе абсциссы с учётом двух знаков корня."
    }
  },
  "11/2": {
    "q": "Гипербола y = <span class=\"frac\"><span>k</span><span>x + 1</span></span> + 2 и прямая y = x + 1 пересекаются в точке (3; 4) и ещё одной точке. Найди ординату второй точки.",
    "a": "-2",
    "hint": "Подставь x = 3 и y = 4 в уравнение гиперболы, чтобы определить k.",
    "why": "Из 4 = <span class=\"frac\"><span>k</span><span>4</span></span> + 2 следует k = 8. При x ≠ −1 уравнение пересечения даёт (x − 1)(x + 1) = 8, то есть x² = 9. Кроме известной абсциссы 3 есть x = −3. На прямой ей соответствует y = −3 + 1 = −2.",
    "errors": {
      "-3": "Это абсцисса второй точки. Подставь её в уравнение прямой, чтобы найти ординату.",
      "4": "Это ордината уже известной точки. У квадратного уравнения для x есть ещё один корень."
    }
  },
  "12/0": {
    "q": "Найди наименьшее значение функции f(x) = 3x² − 12x + 5 на отрезке [−1; 4].",
    "a": "-7",
    "hint": "Найди точку внутри отрезка, где производная 6x − 12 обращается в ноль.",
    "why": "При x = 2 производная меняет минус на плюс. Значения для сравнения равны f(−1) = 20, f(2) = −7 и f(4) = 5. Наименьшее из них равно −7.",
    "errors": {
      "2": "Это абсцисса вершины. Подставь её в исходную функцию, чтобы найти значение.",
      "5": "Это меньшее из значений на концах отрезка. Проверь ещё точку внутри отрезка, в которой f′(x) = 0."
    }
  },
  "12/1": {
    "q": "Найди наибольшее значение функции f(x) = x³ − 12x + 7 на отрезке [−3; 5].",
    "a": "72",
    "hint": "Найди оба нуля производной 3x² − 12 внутри отрезка.",
    "why": "Имеем f′(x) = 3(x − 2)(x + 2). Проверяем концы отрезка и оба нуля производной. Получаем f(−3) = 16, f(−2) = 23, f(2) = −9 и f(5) = 72. Наибольшее значение равно 72.",
    "errors": {
      "23": "Это локальный максимум. После x = 2 функция снова растёт. Сравни найденное значение с f(5).",
      "5": "Это абсцисса правого конца. Вычисли значение функции в этой точке."
    }
  },
  "12/2": {
    "q": "При каком x функция f(x) = (x² + 1)e<sup>−x</sup> принимает наибольшее значение на отрезке [−5; 2]?",
    "a": "-5",
    "hint": "Примени правило производной произведения, учитывая, что производная e<sup>−x</sup> равна −e<sup>−x</sup>.",
    "why": "Производная равна (2x − x² − 1)e<sup>−x</sup> = −(x − 1)²e<sup>−x</sup>. С обеих сторон от x = 1 она отрицательна. Функция убывает на всём отрезке, поэтому максимум достигается при x = −5.",
    "errors": {
      "1": "Здесь производная равна нулю. Подставь в неё 0 и 2, чтобы проверить, меняется ли знак при переходе через 1.",
      "2": "Проверь знак производной e в степени −x. Из-за внутренней функции −x у второй части производной произведения появляется минус."
    }
  },
  "13/0": {
    "q": "Реши уравнение sin 3x + sin x = cos x на отрезке [0; π]. Введи коэффициенты при π у всех корней через точку с запятой.",
    "kind": "list",
    "a": "1/12;5/12;1/2",
    "hint": "Преобразуй сумму синусов в произведение. Какой множитель есть и в правой части?",
    "why": "Получаем cos x · (2 sin 2x − 1) = 0. На отрезке [0; π] косинус равен нулю при x = <span class=\"frac\"><span>π</span><span>2</span></span>. Для второго множителя на обороте от 0 до 2π подходят 2x = <span class=\"frac\"><span>π</span><span>6</span></span> и 2x = <span class=\"frac\"><span>5π</span><span>6</span></span>. Делим углы пополам и получаем ещё два корня.",
    "errors": {
      "1/12;5/12": "Эти корни даёт второй множитель. При каком угле на отрезке обе части равны нулю из-за множителя cos x?",
      "1/6;5/6;1/2": "Углы <span class=\"frac\"><span>π</span><span>6</span></span> и <span class=\"frac\"><span>5π</span><span>6</span></span> относятся к 2x. Как получить из них углы для x?",
      "1/2": "Ты нашёл нуль косинуса. Приравняй к нулю ещё и второй множитель."
    },
    "proofCheck": "Проверь, что в решении есть оба случая обращения произведения в нуль."
  },
  "13/1": {
    "q": "Реши уравнение log₂(2 cos x − 1) + log₂(2 cos x + 1) = 0 на промежутке [0; 2π). Введи коэффициенты при π у всех корней через точку с запятой.",
    "kind": "list",
    "a": "1/4;7/4",
    "hint": "До объединения логарифмов запиши, при каких значениях cos x оба аргумента положительны.",
    "why": "Нужно 2 cos x &gt; 1. На этой области произведение аргументов равно 2⁰ = 1, поэтому 4 cos²x − 1 = 1. Из двух знаков подходит только cos x = <span class=\"frac\"><span>√2</span><span>2</span></span>. На одном обороте получаем <span class=\"frac\"><span>π</span><span>4</span></span> и <span class=\"frac\"><span>7π</span><span>4</span></span>.",
    "errors": {
      "1/4;3/4;5/4;7/4": "В двух четвертях косинус отрицателен. Проверь там знак аргумента первого логарифма.",
      "1/4": "Первый угол подходит. Отрази его точку на окружности относительно горизонтальной оси.",
      "1/6;11/6": "Проверь правую часть. Чему равно произведение аргументов, если его логарифм равен нулю?"
    },
    "proofCheck": "Проверь, что отрицательный косинус исключён по условию существования логарифмов."
  },
  "13/2": {
    "q": "Найди сумму корней уравнения √(1 + sin x) = cos x на промежутке [0; 2π). Введи коэффициент при π в этой сумме.",
    "a": "3/2",
    "hint": "До возведения в квадрат отметь, на какой половине окружности cos x неотрицателен.",
    "why": "При cos x ≥ 0 можно перейти к равенству 1 + sin x = 1 − sin²x. Отсюда sin x = 0 или sin x = −1. Из углов 0, π и <span class=\"frac\"><span>3π</span><span>2</span></span> исключаем π, где косинус отрицателен. Сумма двух оставшихся углов равна <span class=\"frac\"><span>3π</span><span>2</span></span>.",
    "errors": {
      "0": "Проверь угол, при котором подкоренное выражение равно нулю. Чему равен косинус в этой точке?",
      "2": "Если ты посчитал корни, теперь сложи сами углы и вынеси π за скобки.",
      "5/2": "В сумму попал угол π. Сравни знак его косинуса со знаком квадратного корня."
    },
    "proofCheck": "Проверь, что после возведения в квадрат ты сверил кандидатов со знаком правой части."
  },
  "14/0": {
    "q": "В тетраэдре SABC даны SA = SB = CA = CB = 13, AB = 24 и SC = 6. Точка M — середина AB. Обоснуй, почему AB ⟂ (SMC), и найди объём тетраэдра. Введи объём.",
    "a": "96",
    "hint": "В треугольниках SAB и CAB проведи медианы к AB. Что можно сказать об обеих медианах по отношению к AB?",
    "why": "В равнобедренных треугольниках SM и CM — высоты. Они пересекаются в M, поэтому AB ⟂ (SMC). По теореме Пифагора SM = CM = √(13² − 12²) = 5. Высота к SC равна √(5² − 3²) = 4. Площадь SMC равна 12. У двух пирамид общее основание SMC, а сумма высот AM + BM = 24. Объём равен <span class=\"frac\"><span>12 · 24</span><span>3</span></span> = 96.",
    "errors": {
      "12": "Это площадь сечения SMC. Найди сумму расстояний от A и B до его плоскости.",
      "48": "Получился объём одной пирамиды. По разные стороны от сечения SMC лежат вершины A и B. Учти обе высоты.",
      "288": "Ты умножил площадь сечения на сумму высот. Какая доля этого произведения даёт сумму объёмов двух пирамид?"
    },
    "proofCheck": "Проверь, что ты назвал две пересекающиеся прямые в плоскости SMC и учёл объёмы обеих пирамид.",
    "svg": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 320 200\" role=\"img\" aria-label=\"Тетраэдр SABC. Точка M в середине ребра AB. Одной чертой отмечены равные рёбра SA, SB, CA и CB.\" text-anchor=\"middle\" font-family=\"Arial, sans-serif\" font-size=\"17\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><rect width=\"320\" height=\"200\" fill=\"white\"/><path d=\"M170 25 L215 171\" fill=\"none\" stroke=\"#182f4c\" stroke-width=\"1.8\" stroke-dasharray=\"5 5\"/><path d=\"M170 25 L28 109 L215 171 L290 102 L170 25\" fill=\"none\" stroke=\"#182f4c\" stroke-width=\"2.2\"/><path d=\"M28 109 L290 102\" fill=\"none\" stroke=\"#174c9e\" stroke-width=\"2.2\"/><circle cx=\"159.000\" cy=\"105.500\" r=\"3.000\" fill=\"#174c9e\" stroke=\"#174c9e\" stroke-width=\"1.5\"/><path d=\"M101.24 70.79 L96.76 63.21\" fill=\"none\" stroke=\"#174c9e\" stroke-width=\"2.15\"/><path d=\"M232.38 59.8 L227.62 67.2\" fill=\"none\" stroke=\"#174c9e\" stroke-width=\"2.15\"/><path d=\"M120.12 144.18 L122.88 135.82\" fill=\"none\" stroke=\"#174c9e\" stroke-width=\"2.15\"/><path d=\"M249.52 133.26 L255.48 139.74\" fill=\"none\" stroke=\"#174c9e\" stroke-width=\"2.15\"/><path d=\"M91.03 102.91 L91.27 111.71\" fill=\"none\" stroke=\"#174c9e\" stroke-width=\"2.15\"/><path d=\"M95.73 102.79 L95.97 111.59\" fill=\"none\" stroke=\"#174c9e\" stroke-width=\"2.15\"/><path d=\"M230.03 99.2 L230.27 108\" fill=\"none\" stroke=\"#174c9e\" stroke-width=\"2.15\"/><path d=\"M234.73 99.08 L234.96 107.87\" fill=\"none\" stroke=\"#174c9e\" stroke-width=\"2.15\"/><text x=\"15.000\" y=\"115.000\" fill=\"#182f4c\" font-size=\"17\" stroke=\"white\" paint-order=\"stroke\" stroke-width=\"3\" stroke-linejoin=\"round\">A</text><text x=\"303.000\" y=\"107.000\" fill=\"#182f4c\" font-size=\"17\" stroke=\"white\" paint-order=\"stroke\" stroke-width=\"3\" stroke-linejoin=\"round\">B</text><text x=\"215.000\" y=\"190.000\" fill=\"#182f4c\" font-size=\"17\" stroke=\"white\" paint-order=\"stroke\" stroke-width=\"3\" stroke-linejoin=\"round\">C</text><text x=\"170.000\" y=\"18.000\" fill=\"#182f4c\" font-size=\"17\" stroke=\"white\" paint-order=\"stroke\" stroke-width=\"3\" stroke-linejoin=\"round\">S</text><text x=\"159.000\" y=\"126.500\" fill=\"#174c9e\" font-size=\"17\" stroke=\"white\" paint-order=\"stroke\" stroke-width=\"3\" stroke-linejoin=\"round\">M</text><text x=\"89.000\" y=\"60.000\" fill=\"#182f4c\" font-size=\"17\" stroke=\"white\" paint-order=\"stroke\" stroke-width=\"3\" stroke-linejoin=\"round\">13</text><text x=\"203.500\" y=\"91.000\" fill=\"#182f4c\" font-size=\"17\" stroke=\"white\" paint-order=\"stroke\" stroke-width=\"3\" stroke-linejoin=\"round\">6</text><text x=\"159.000\" y=\"95.500\" fill=\"#174c9e\" font-size=\"17\" stroke=\"white\" paint-order=\"stroke\" stroke-width=\"3\" stroke-linejoin=\"round\">24</text></svg>"
  },
  "14/1": {
    "q": "Основание пирамиды SABCD — квадрат со стороной 12, SA ⟂ (ABCD), SA = 16. Точка M — середина SC. Найди площадь сечения плоскостью ABM.",
    "a": "90",
    "hint": "В грани SCD проведи через M прямую, параллельную AB. Где она пересечёт SD?",
    "why": "Так как AB ∥ CD, линия сечения MN в грани SCD — средняя линия треугольника SCD. Значит, N — середина SD и MN = 6. Из AB ⟂ AD и AB ⟂ SA следует AB ⟂ (SAD). Высота трапеции ABMN равна AN. Это медиана к гипотенузе SD прямоугольного треугольника SAD, поэтому AN = <span class=\"frac\"><span>√(12² + 16²)</span><span>2</span></span> = 10. Площадь равна <span class=\"frac\"><span>12 + 6</span><span>2</span></span> · 10 = 90.",
    "errors": {
      "72": "Число 8 даёт расстояние от середины SD до плоскости основания. Высоту трапеции ищи в плоскости сечения, от A до середины SD.",
      "120": "Такую площадь дал бы прямоугольник со сторонами 12 и 10. Сравни второе основание сечения со стороной CD.",
      "180": "Ты умножил сумму оснований на высоту. Какая часть суммы оснований входит в формулу площади трапеции?"
    },
    "proofCheck": "Убедись, что в записи обоснованы параллельность оснований трапеции и выбор её высоты.",
    "svg": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 320 200\" role=\"img\" aria-label=\"Пирамида SABCD с квадратом ABCD в основании. Ребро SA перпендикулярно основанию, M — середина SC.\" text-anchor=\"middle\" font-family=\"Arial, sans-serif\" font-size=\"17\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><rect width=\"320\" height=\"200\" fill=\"white\"/><path d=\"M115 24 L195 127\" fill=\"none\" stroke=\"#182f4c\" stroke-width=\"1.8\" stroke-dasharray=\"5 5\"/><path d=\"M47 127 L195 127 L263 168\" fill=\"none\" stroke=\"#182f4c\" stroke-width=\"1.8\" stroke-dasharray=\"5 5\"/><path d=\"M115 168 L263 168 L115 24 L47 127 L115 168\" fill=\"none\" stroke=\"#182f4c\" stroke-width=\"2.2\"/><path d=\"M115 168 L115 24\" fill=\"none\" stroke=\"#174c9e\" stroke-width=\"2.2\"/><path d=\"M115 155.85 L131.65 155.85 L131.65 168\" fill=\"none\" stroke=\"#174c9e\" stroke-width=\"1.7\"/><path d=\"M115 155.85 L107.35 151.24 L107.35 163.39\" fill=\"none\" stroke=\"#174c9e\" stroke-width=\"1.7\"/><path d=\"M57.77 133.49 L81.2 133.49 L70.43 127\" fill=\"none\" stroke=\"#182f4c\" stroke-width=\"1.7\" stroke-dasharray=\"3 2\"/><circle cx=\"155.000\" cy=\"75.500\" r=\"3.000\" fill=\"#174c9e\" stroke=\"#174c9e\" stroke-width=\"1.5\"/><text x=\"115.000\" y=\"187.000\" fill=\"#182f4c\" font-size=\"17\" stroke=\"white\" paint-order=\"stroke\" stroke-width=\"3\" stroke-linejoin=\"round\">A</text><text x=\"272.000\" y=\"186.000\" fill=\"#182f4c\" font-size=\"17\" stroke=\"white\" paint-order=\"stroke\" stroke-width=\"3\" stroke-linejoin=\"round\">B</text><text x=\"195.000\" y=\"147.000\" fill=\"#182f4c\" font-size=\"17\" stroke=\"white\" paint-order=\"stroke\" stroke-width=\"3\" stroke-linejoin=\"round\">C</text><text x=\"35.000\" y=\"133.000\" fill=\"#182f4c\" font-size=\"17\" stroke=\"white\" paint-order=\"stroke\" stroke-width=\"3\" stroke-linejoin=\"round\">D</text><text x=\"115.000\" y=\"17.000\" fill=\"#182f4c\" font-size=\"17\" stroke=\"white\" paint-order=\"stroke\" stroke-width=\"3\" stroke-linejoin=\"round\">S</text><text x=\"140.000\" y=\"80.500\" fill=\"#174c9e\" font-size=\"17\" stroke=\"white\" paint-order=\"stroke\" stroke-width=\"3\" stroke-linejoin=\"round\">M</text><text x=\"98.000\" y=\"101.000\" fill=\"#174c9e\" font-size=\"17\" stroke=\"white\" paint-order=\"stroke\" stroke-width=\"3\" stroke-linejoin=\"round\">16</text><text x=\"189.000\" y=\"188.000\" fill=\"#182f4c\" font-size=\"17\" stroke=\"white\" paint-order=\"stroke\" stroke-width=\"3\" stroke-linejoin=\"round\">12</text></svg>"
  },
  "14/2": {
    "q": "В прямой призме ABCA₁B₁C₁ даны AB = BC = 10, AC = 12 и BB₁ = 11. На ребре BB₁ взята точка P, BP = 6. Точка M — середина AC. Найди расстояние от B₁ до плоскости ACP.",
    "a": "4",
    "hint": "В плоскости BB₁M проведи из B₁ перпендикуляр к прямой MP. Как выразить площадь треугольника MPB₁ через эту высоту?",
    "why": "AC перпендикулярна медиане BM и вертикали через M, значит, AC ⟂ (BB₁M). Плоскости ACP и BB₁M перпендикулярны и пересекаются по MP. Поэтому расстояние от B₁ до прямой MP равно искомому. Имеем BM = √(10² − 6²) = 8, MP = √(8² + 6²) = 10 и PB₁ = 5. По двум выражениям площади треугольника MPB₁ расстояние равно <span class=\"frac\"><span>5 · 8</span><span>10</span></span> = 4.",
    "errors": {
      "5": "Это отрезок B₁P. Проверь, перпендикулярен ли он прямой MP. Основание перпендикуляра может лежать за точкой P.",
      "8": "BM даёт высоту к прямой PB₁. Приравняй произведение BM · PB₁ произведению MP на высоту из B₁.",
      "4,8": "Проверь, какая часть ребра BB₁ служит основанием треугольника MPB₁. Вычти BP из всей длины ребра."
    },
    "proofCheck": "Проверь, что ты обосновал переход от расстояния до плоскости к расстоянию до прямой MP.",
    "svg": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 320 200\" role=\"img\" aria-label=\"Прямая призма ABCA₁B₁C₁. Точка M — середина AC, точка P лежит на ребре BB₁.\" text-anchor=\"middle\" font-family=\"Arial, sans-serif\" font-size=\"17\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><rect width=\"320\" height=\"200\" fill=\"white\"/><path d=\"M52 128 L258 128\" fill=\"none\" stroke=\"#182f4c\" stroke-width=\"1.8\" stroke-dasharray=\"5 5\"/><path d=\"M52 26 L193 71 L258 26 L52 26 L52 128 L193 173 L258 128 L258 26\" fill=\"none\" stroke=\"#182f4c\" stroke-width=\"2.2\"/><path d=\"M193 71 L193 173\" fill=\"none\" stroke=\"#174c9e\" stroke-width=\"2.2\"/><path d=\"M193 161.5 L175.52 155.92 L175.52 167.42\" fill=\"none\" stroke=\"#174c9e\" stroke-width=\"1.7\"/><path d=\"M193 82.5 L175.52 76.92 L175.52 65.42\" fill=\"none\" stroke=\"#174c9e\" stroke-width=\"1.7\"/><circle cx=\"193.000\" cy=\"117.364\" r=\"3.000\" fill=\"#174c9e\" stroke=\"#174c9e\" stroke-width=\"1.5\"/><circle cx=\"155.000\" cy=\"128.000\" r=\"3.000\" fill=\"#174c9e\" stroke=\"#174c9e\" stroke-width=\"1.5\"/><text x=\"40.000\" y=\"134.000\" fill=\"#182f4c\" font-size=\"17\" stroke=\"white\" paint-order=\"stroke\" stroke-width=\"3\" stroke-linejoin=\"round\">A</text><text x=\"193.000\" y=\"192.000\" fill=\"#182f4c\" font-size=\"17\" stroke=\"white\" paint-order=\"stroke\" stroke-width=\"3\" stroke-linejoin=\"round\">B</text><text x=\"270.000\" y=\"134.000\" fill=\"#182f4c\" font-size=\"17\" stroke=\"white\" paint-order=\"stroke\" stroke-width=\"3\" stroke-linejoin=\"round\">C</text><text x=\"41.000\" y=\"20.000\" fill=\"#182f4c\" font-size=\"17\" stroke=\"white\" paint-order=\"stroke\" stroke-width=\"3\" stroke-linejoin=\"round\">A₁</text><text x=\"189.000\" y=\"58.000\" fill=\"#182f4c\" font-size=\"17\" stroke=\"white\" paint-order=\"stroke\" stroke-width=\"3\" stroke-linejoin=\"round\">B₁</text><text x=\"270.000\" y=\"20.000\" fill=\"#182f4c\" font-size=\"17\" stroke=\"white\" paint-order=\"stroke\" stroke-width=\"3\" stroke-linejoin=\"round\">C₁</text><text x=\"205.000\" y=\"120.364\" fill=\"#174c9e\" font-size=\"17\" stroke=\"white\" paint-order=\"stroke\" stroke-width=\"3\" stroke-linejoin=\"round\">P</text><text x=\"155.000\" y=\"148.000\" fill=\"#174c9e\" font-size=\"17\" stroke=\"white\" paint-order=\"stroke\" stroke-width=\"3\" stroke-linejoin=\"round\">M</text><text x=\"206.000\" y=\"142.182\" fill=\"#174c9e\" font-size=\"17\" stroke=\"white\" paint-order=\"stroke\" stroke-width=\"3\" stroke-linejoin=\"round\">6</text></svg>"
  },
  "15/0": {
    "q": "Реши неравенство log<sub>x − 2</sub>(2x − 5) ≥ 1. Запиши множество решений.",
    "kind": "set",
    "a": "(5/2;3)U(3;+∞)",
    "hint": "Найди, при каких x основание x − 2 строго между нулём и единицей. На этом участке логарифм убывает.",
    "why": "Из условий на аргумент и основание получаем x &gt; 2,5 и x ≠ 3. При 2,5 &lt; x &lt; 3 нужно 2x − 5 ≤ x − 2, то есть x ≤ 3. При x &gt; 3 нужно 2x − 5 ≥ x − 2, то есть x ≥ 3. Оба участка подходят целиком.",
    "errors": {
      "(3;+∞)": "На участке от 2,5 до 3 основание меньше единицы. Сравни аргумент с основанием, учитывая убывание логарифма.",
      "(5/2;+∞)": "В ответ попало x = 3. Подставь это число в основание логарифма.",
      "[5/2;3)U(3;+∞)": "Проверь аргумент 2x − 5 в левой граничной точке. Есть ли логарифм нуля?"
    },
    "proofCheck": "Проверь, что ты объяснил смену знака сравнения и исключил единицу из допустимых оснований."
  },
  "15/1": {
    "q": "Пусть t = 3<sup>x</sup>. Реши относительно x неравенство <span class=\"frac\"><span>(t − 3)²(t − 27)</span><span>(t − 9)(t − 27)</span></span> ≥ 0. Запиши множество решений.",
    "kind": "set",
    "a": "{1}U(2;3)U(3;+∞)",
    "hint": "Перед сокращением выпиши оба значения t, при которых исходный знаменатель равен нулю.",
    "why": "При t &gt; 0 исключаем 9 и 27. Сокращаем t − 27. При t &lt; 9 дробь <span class=\"frac\"><span>(t − 3)²</span><span>t − 9</span></span> неотрицательна только в нуле числителя t = 3. При t &gt; 9 подходят все t, кроме 27. Поскольку 3<sup>x</sup> возрастает, получаем точку x = 1 и все x &gt; 2, кроме 3.",
    "errors": {
      "{1}U(2;+∞)": "При x = 3 проверь значение t − 27 в знаменателе до сокращения.",
      "(2;3)U(3;+∞)": "Проверь t = 3. Когда квадрат равен нулю, сохраняется ли нестрогое неравенство при отрицательном знаменателе?",
      "{3}U(9;27)U(27;+∞)": "Ты записал ответ для t. Представь каждую конечную границу как степень тройки и выпиши показатели."
    },
    "proofCheck": "Проверь, что при возврате к x сохранились отдельная точка и оба запрета исходной дроби."
  },
  "15/2": {
    "q": "Реши неравенство √(7 − 2 log₃ x) ≥ log₃ x − 2. Запиши множество решений.",
    "kind": "set",
    "a": "(0;27]",
    "hint": "Положи t = log₃ x и отметь те допустимые t, при которых t − 2 ≤ 0. На них сравнивать квадраты не нужно.",
    "why": "Для x &gt; 0 подстановка t = log₃ x даёт t ≤ 3,5 из условия под корнем. При t ≤ 2 неравенство верно. При 2 &lt; t ≤ 3,5 возводим в квадрат и получаем (t − 3)(t + 1) ≤ 0, откуда 2 &lt; t ≤ 3. Вместе t ≤ 3. Функция 3<sup>t</sup> возрастает, поэтому 0 &lt; x ≤ 27.",
    "errors": {
      "[1/3;27]": "Такой отрезок получается при сравнении квадратов на всей области. Подставь t = −2 в исходное неравенство и проверь знак правой части.",
      "(9;27]": "Ты рассмотрел только положительную правую часть. Проверь, что происходит при log₃ x ≤ 2.",
      "[0;27]": "При x = 0 сначала проверь, существует ли log₃ x."
    },
    "proofCheck": "Проверь, что ты отдельно разобрал неположительную правую часть и вернулся к положительным x."
  },
  "16/0": {
    "q": "Кредит погасили за три года равными частями основного долга. Перед каждым ежегодным платежом на остаток начисляли проценты. В первый год ставка составляла 20 %, в следующие два года — по 10 %. Других операций нет. Сумма платежей равна 780 тыс. рублей. Сколько тысяч рублей взяли в кредит?",
    "a": "600",
    "hint": "Обозначь одну часть основного долга через d. Запиши в долях d три остатка перед начислением процентов.",
    "why": "Остатки перед начислением равны 3d, 2d и d. Проценты составили 0,2 · 3d + 0,1 · (2d + d) = 0,9d. Значит, 3,9d = 780, откуда d = 200. Первоначальный долг равен 3 · 200 = 600 тыс. рублей.",
    "errors": {
      "180": "Это сумма процентов. Вычти её из всей суммы платежей.",
      "200": "Ты нашёл одну часть основного долга. Сколько таких частей вернули за весь срок?",
      "780": "В эту сумму вошли проценты. Отдели три равные части основного долга от начислений."
    },
    "proofCheck": "Сверь, что в каждый год ставка применена к долгу перед соответствующим платежом."
  },
  "16/1": {
    "q": "На вклад положили 500 тыс. рублей. В конце каждого из двух лет банк начисляет 10 % на остаток, затем вкладчик снимает одну и ту же целую сумму в тысячах рублей. Других операций нет. После второго снятия должно остаться не менее 425 тыс. рублей. Какую наибольшую сумму в тысячах рублей можно снимать каждый год?",
    "a": "85",
    "hint": "Обозначь снятие через S и запиши, на какую сумму банк начислит проценты во второй год.",
    "why": "После первого снятия останется 550 − S, после второго 1,1(550 − S) − S = 605 − 2,1S. Остаток убывает с ростом S. При S = 85 он равен 426,5, а при S = 86 всего 424,4. Оба снятия по 85 возможны, и больше снимать нельзя.",
    "errors": {
      "86": "Проверь округление. Вычти из 605 произведение 2,1 · 86 и сравни остаток с 425.",
      "90": "Эта сумма делит разницу 605 − 425 поровну. Сколько процентов перестанет приносить первое снятие за второй год?",
      "180": "Это разница между вкладом без снятий и требуемым остатком. Учти два снятия и потерянные проценты за второй год."
    },
    "proofCheck": "Проверь, что ты сравнил остатки при выбранном снятии и при снятии на тысячу больше."
  },
  "16/2": {
    "q": "Кредит 500 тыс. рублей погасили за два года. Каждый год сначала начисляли проценты на остаток, затем вносили платёж. Первый платёж составил 250 тыс. рублей, второй — 440 тыс. рублей. Ставка второго года на 20 процентных пунктов ниже первой. Других операций нет. Найди ставку первого года в процентах.",
    "a": "30",
    "hint": "Пусть q — коэффициент роста долга за первый год. Запиши, на какой коэффициент нужно умножить остаток 500q − 250 во второй год.",
    "why": "Второй коэффициент равен q − 0,2. По условию (500q − 250)(q − 0,2) = 440. Получаем (q − 1,3)(q + 0,6) = 0. Отрицательный коэффициент не подходит. Рост в 1,3 раза означает ставку 30 %. Проверка даёт остаток 650 − 250 = 400, затем 400 · 1,1 = 440.",
    "errors": {
      "10": "При такой ставке за второй год остаток 400 вырастает до 440. Найди ставку за первый год, учитывая разницу в процентных пунктах.",
      "130": "Это долг после начисления в процентах от начального долга. Вычти долю самой суммы кредита.",
      "1,3": "Это коэффициент роста. Вычти единицу и вырази прирост в процентах."
    },
    "proofCheck": "Проверь, что разность ставок в процентных пунктах учтена в коэффициенте второго года и долг полностью погашен."
  },
  "17/0": {
    "q": "В остроугольном треугольнике KLM угол K равен 60°, а площадь треугольника равна 84. Проведены высоты LP и MQ, где P лежит на KM, а Q на KL. Найди площадь четырёхугольника LMPQ.",
    "a": "63",
    "hint": "В прямоугольных треугольниках KPL и KQM вырази катеты KP и KQ через гипотенузы с помощью косинуса 60°.",
    "why": "KP составляет половину KL, а KQ — половину KM. Угол между этими сторонами общий, поэтому △KPQ ∼ △KLM с коэффициентом 0,5. Площадь KPQ равна 84 · 0,5² = 21. Остаётся 84 − 21 = 63.",
    "errors": {
      "21": "Это площадь треугольника у вершины K. Вычти её из площади KLM.",
      "42": "Вдвое уменьшились и основание, и соответствующая высота. Во сколько раз уменьшилась площадь треугольника у вершины K?"
    },
    "proofCheck": "Проверь, что ты сопоставил KP с KL, KQ с KM и возвёл коэффициент подобия в квадрат.",
    "svg": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 320 200\" role=\"img\" aria-label=\"Остроугольный треугольник KLM с высотами LP и MQ. Закрашен четырёхугольник LMPQ.\" text-anchor=\"middle\" font-family=\"Arial, sans-serif\" font-size=\"17\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><rect width=\"320\" height=\"200\" fill=\"white\"/><path d=\"M273 168 L132 29.44 L107.25 72.3 L132 168 L273 168\" fill=\"#d8efe9\" stroke=\"#006c60\" stroke-width=\"1.8\"/><path d=\"M52 168 L273 168 L132 29.44 L52 168\" fill=\"none\" stroke=\"#182f4c\" stroke-width=\"2.2\"/><path d=\"M273 168 L107.25 72.3\" fill=\"none\" stroke=\"#174c9e\" stroke-width=\"2.2\"/><path d=\"M132 29.44 L132 168\" fill=\"none\" stroke=\"#174c9e\" stroke-width=\"2.2\"/><path d=\"M112.25 63.64 L120.91 68.64 L115.91 77.3\" fill=\"none\" stroke=\"#174c9e\" stroke-width=\"1.7\"/><path d=\"M132 157 L143 157 L143 168\" fill=\"none\" stroke=\"#174c9e\" stroke-width=\"1.7\"/><path d=\"M64 147.22 A24 24 0 0 1 76 168\" stroke=\"#a63813\" stroke-width=\"1.9\" fill=\"none\"/><text x=\"39.000\" y=\"176.000\" fill=\"#182f4c\" font-size=\"17\" stroke=\"white\" paint-order=\"stroke\" stroke-width=\"3\" stroke-linejoin=\"round\">K</text><text x=\"286.000\" y=\"176.000\" fill=\"#182f4c\" font-size=\"17\" stroke=\"white\" paint-order=\"stroke\" stroke-width=\"3\" stroke-linejoin=\"round\">L</text><text x=\"132.000\" y=\"20.436\" fill=\"#182f4c\" font-size=\"17\" stroke=\"white\" paint-order=\"stroke\" stroke-width=\"3\" stroke-linejoin=\"round\">M</text><text x=\"95.250\" y=\"71.304\" fill=\"#174c9e\" font-size=\"17\" stroke=\"white\" paint-order=\"stroke\" stroke-width=\"3\" stroke-linejoin=\"round\">P</text><text x=\"132.000\" y=\"188.000\" fill=\"#174c9e\" font-size=\"17\" stroke=\"white\" paint-order=\"stroke\" stroke-width=\"3\" stroke-linejoin=\"round\">Q</text><text x=\"91.000\" y=\"152.000\" fill=\"#a63813\" font-size=\"15\" stroke=\"white\" paint-order=\"stroke\" stroke-width=\"3\" stroke-linejoin=\"round\">60°</text></svg>"
  },
  "17/1": {
    "q": "В трапеции KLMN основания KN и LM равны 27 и 9 соответственно. Диагонали пересекаются в точке O. Площадь треугольника LOM равна 11. Найди площадь всей трапеции.",
    "a": "176",
    "hint": "Из подобия треугольников KON и MOL найди, во сколько раз KO больше OM, если KN = 27 и LM = 9.",
    "why": "Из параллельности оснований и равенства вертикальных углов следует △KON ∼ △MOL. Коэффициент подобия равен 3, поэтому площадь KON равна 11 · 3² = 99. Треугольники KOL и MOL имеют общую высоту из L, а KO втрое больше OM. Значит, площадь KOL равна 33. Аналогично, ON втрое больше OL, и по общей высоте из M площадь MON равна 33. Всего 11 + 99 + 33 + 33 = 176.",
    "errors": {
      "110": "Учтены только треугольники при основаниях. Сравни площади KOL и MOL по общей высоте из L, а MON и MOL по общей высоте из M.",
      "308": "Сравни KOL и MOL. У них общая высота из L, поэтому отношение площадей равно отношению KO к OM. Здесь возводить его в квадрат не нужно.",
      "99": "Это площадь треугольника KON. Какие ещё три треугольника получились при пересечении диагоналей?"
    },
    "proofCheck": "Проверь, что для подобных треугольников ты сравнил квадраты сторон, а для треугольников с общей высотой сравнил основания.",
    "svg": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 320 200\" role=\"img\" aria-label=\"Трапеция KLMN. Диагонали KM и LN пересекаются в точке O. Выделен треугольник LOM.\" text-anchor=\"middle\" font-family=\"Arial, sans-serif\" font-size=\"17\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><rect width=\"320\" height=\"200\" fill=\"white\"/><path d=\"M90 59.22 L141.25 83.67 L180 59.22 L90 59.22\" fill=\"#d8efe9\" stroke=\"#006c60\" stroke-width=\"1.8\"/><path d=\"M25 157 L90 59.22 L180 59.22 L295 157 L25 157\" fill=\"none\" stroke=\"#182f4c\" stroke-width=\"2.2\"/><path d=\"M25 157 L180 59.22\" fill=\"none\" stroke=\"#174c9e\" stroke-width=\"2.2\"/><path d=\"M90 59.22 L295 157\" fill=\"none\" stroke=\"#174c9e\" stroke-width=\"2.2\"/><circle cx=\"141.250\" cy=\"83.667\" r=\"2.600\" fill=\"#174c9e\" stroke=\"#174c9e\" stroke-width=\"1.5\"/><text x=\"15.000\" y=\"169.000\" fill=\"#182f4c\" font-size=\"17\" stroke=\"white\" paint-order=\"stroke\" stroke-width=\"3\" stroke-linejoin=\"round\">K</text><text x=\"305.000\" y=\"169.000\" fill=\"#182f4c\" font-size=\"17\" stroke=\"white\" paint-order=\"stroke\" stroke-width=\"3\" stroke-linejoin=\"round\">N</text><text x=\"81.000\" y=\"52.222\" fill=\"#182f4c\" font-size=\"17\" stroke=\"white\" paint-order=\"stroke\" stroke-width=\"3\" stroke-linejoin=\"round\">L</text><text x=\"188.000\" y=\"52.222\" fill=\"#182f4c\" font-size=\"17\" stroke=\"white\" paint-order=\"stroke\" stroke-width=\"3\" stroke-linejoin=\"round\">M</text><text x=\"141.250\" y=\"104.667\" fill=\"#174c9e\" font-size=\"17\" stroke=\"white\" paint-order=\"stroke\" stroke-width=\"3\" stroke-linejoin=\"round\">O</text><text x=\"160.000\" y=\"179.000\" fill=\"#182f4c\" font-size=\"17\" stroke=\"white\" paint-order=\"stroke\" stroke-width=\"3\" stroke-linejoin=\"round\">27</text><text x=\"135.000\" y=\"52.222\" fill=\"#182f4c\" font-size=\"17\" stroke=\"white\" paint-order=\"stroke\" stroke-width=\"3\" stroke-linejoin=\"round\">9</text><text x=\"139.000\" y=\"74.222\" fill=\"#006c60\" font-size=\"14\" stroke=\"white\" paint-order=\"stroke\" stroke-width=\"3\" stroke-linejoin=\"round\">11</text></svg>"
  },
  "17/2": {
    "q": "Из точки A проведены касательная AT к окружности и секущая, на которой точки идут в порядке A, B, C. Точки B и C лежат на окружности. Биссектриса угла BTC пересекает BC в точке D. Известно, что AB = 27, а BD составляет три пятых DC. Найди длину хорды BC.",
    "a": "48",
    "hint": "По теореме о биссектрисе вырази отношение BT к TC через известное отношение BD к DC.",
    "why": "По теореме о биссектрисе BT составляет три пятых TC. По теореме об угле между касательной и хордой ∠ATB = ∠ACT. Угол при A общий, поэтому △ATB ∼ △ACT. Отношения AB к AT и AT к AC оба равны <span class=\"frac\"><span>3</span><span>5</span></span>. Значит, AT = 45, AC = 75 и BC = 75 − 27 = 48.",
    "errors": {
      "45": "Такова длина касательной AT. Примени то же отношение к AT и AC, затем отдели от AC внешний отрезок AB.",
      "75": "Ты нашёл всю секущую от A до C. Какая её часть расположена за пределами окружности?"
    },
    "proofCheck": "Проверь, что ты обосновал подобие по двум углам и отличил хорду BC от всей секущей AC.",
    "svg": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 320 200\" role=\"img\" aria-label=\"Из A проведены касательная AT и секущая ABC. Биссектриса TD делит угол BTC пополам.\" text-anchor=\"middle\" font-family=\"Arial, sans-serif\" font-size=\"17\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><rect width=\"320\" height=\"200\" fill=\"white\"/><circle cx=\"186.000\" cy=\"99.000\" r=\"78.239\" fill=\"none\" stroke=\"#182f4c\" stroke-width=\"2.1\"/><path d=\"M134.25 40.32 L33 129.62 L258 129.62\" fill=\"none\" stroke=\"#174c9e\" stroke-width=\"2.2\"/><path d=\"M114 129.62 L134.25 40.32 L258 129.62\" fill=\"none\" stroke=\"#182f4c\" stroke-width=\"2.2\"/><path d=\"M134.25 40.32 L168 129.62\" fill=\"none\" stroke=\"#006c60\" stroke-width=\"2.2\"/><path d=\"M151.28 52.61 A21 21 0 0 1 141.67 59.96\" stroke=\"#006c60\" stroke-width=\"1.9\" fill=\"none\"/><path d=\"M141.67 59.96 A21 21 0 0 1 129.61 60.8\" stroke=\"#006c60\" stroke-width=\"1.9\" fill=\"none\"/><path d=\"M135.49 58.28 L135.91 64.26\" fill=\"none\" stroke=\"#006c60\" stroke-width=\"1.7\"/><path d=\"M145.19 54.61 L148.84 59.38\" fill=\"none\" stroke=\"#006c60\" stroke-width=\"1.7\"/><circle cx=\"33.000\" cy=\"129.615\" r=\"2.400\" fill=\"#174c9e\" stroke=\"#174c9e\" stroke-width=\"1.5\"/><circle cx=\"114.000\" cy=\"129.615\" r=\"2.400\" fill=\"#174c9e\" stroke=\"#174c9e\" stroke-width=\"1.5\"/><circle cx=\"258.000\" cy=\"129.615\" r=\"2.400\" fill=\"#174c9e\" stroke=\"#174c9e\" stroke-width=\"1.5\"/><circle cx=\"134.250\" cy=\"40.321\" r=\"2.400\" fill=\"#174c9e\" stroke=\"#174c9e\" stroke-width=\"1.5\"/><circle cx=\"168.000\" cy=\"129.615\" r=\"2.400\" fill=\"#006c60\" stroke=\"#006c60\" stroke-width=\"1.5\"/><text x=\"25.000\" y=\"148.615\" fill=\"#174c9e\" font-size=\"17\" stroke=\"white\" paint-order=\"stroke\" stroke-width=\"3\" stroke-linejoin=\"round\">A</text><text x=\"105.000\" y=\"150.615\" fill=\"#182f4c\" font-size=\"17\" stroke=\"white\" paint-order=\"stroke\" stroke-width=\"3\" stroke-linejoin=\"round\">B</text><text x=\"265.000\" y=\"150.615\" fill=\"#182f4c\" font-size=\"17\" stroke=\"white\" paint-order=\"stroke\" stroke-width=\"3\" stroke-linejoin=\"round\">C</text><text x=\"168.000\" y=\"150.615\" fill=\"#006c60\" font-size=\"17\" stroke=\"white\" paint-order=\"stroke\" stroke-width=\"3\" stroke-linejoin=\"round\">D</text><text x=\"130.250\" y=\"29.321\" fill=\"#182f4c\" font-size=\"17\" stroke=\"white\" paint-order=\"stroke\" stroke-width=\"3\" stroke-linejoin=\"round\">T</text><text x=\"73.500\" y=\"121.615\" fill=\"#174c9e\" font-size=\"17\" stroke=\"white\" paint-order=\"stroke\" stroke-width=\"3\" stroke-linejoin=\"round\">27</text></svg>"
  },
  "18/0": {
    "q": "Найди сумму всех целых значений a, при которых уравнение |(x + 3)(x − 5)| = a(x + 3) имеет ровно три различных действительных корня.",
    "a": "28",
    "hint": "Перед делением на x + 3 проверь, при каких a число −3 является корнем.",
    "why": "Корень −3 есть всегда. При x &lt; −3 уравнение сводится к 5 − x = −a, а при x &gt; −3 к |x − 5| = a. При отрицательном a возможен лишь один дополнительный корень слева, при a = 0 добавляется только 5. При a &gt; 0 нужны оба числа 5 − a и 5 + a справа от −3. Это равносильно 0 &lt; a &lt; 8. Сумма целых чисел от 1 до 7 равна 28.",
    "errors": {
      "36": "При a = 8 сравни число 5 − a с постоянным корнем. Сколько различных корней останется?",
      "7": "Проверь, что ты сложил подходящие целые значения параметра, а не просто посчитал их."
    },
    "proofCheck": "Проверь, что постоянный корень учтён один раз и отдельно рассмотрены неположительные значения параметра."
  },
  "18/1": {
    "q": "Найди сумму всех целых значений a, при которых система y = x², x² + (y − a)² = 9 имеет ровно четыре различных решения (x, y) в действительных числах.",
    "a": "39",
    "hint": "Подставь y вместо x² во второе уравнение и запиши квадратное уравнение относительно y.",
    "why": "Получаем y² + (1 − 2a)y + a² − 9 = 0. Нужны два различных положительных корня, поскольку каждый даёт два значения x, а нуль даёт одно. Дискриминант 37 − 4a, сумма корней 2a − 1 и произведение a² − 9 должны быть положительны. Отсюда 3 &lt; a &lt; 9,25. Складываем 4 + 5 + 6 + 7 + 8 + 9 = 39.",
    "errors": {
      "42": "Проверь a = 3. Один из корней по y равен нулю. Сколько различных значений x он даёт?",
      "6": "Если ты нашёл количество подходящих параметров, осталось сложить их значения."
    },
    "proofCheck": "Проверь, что ты обосновал необходимость и достаточность двух разных положительных корней по y."
  },
  "18/2": {
    "q": "Найди сумму всех целых значений a, при которых уравнение (|x − 8| − a)(√(x + 4) − a) = 0 имеет ровно три различных действительных корня.",
    "a": "71",
    "hint": "При a &gt; 0 подставь меньший корень x = 8 − a в условие x + 4 ≥ 0.",
    "why": "Для трёх корней нужны оба числа 8 − a и 8 + a, поэтому a &gt; 0 и 8 − a ≥ −4. Получаем 0 &lt; a ≤ 12. Третий кандидат x = a² − 4 совпадает с первым при a² + a − 12 = 0 и со вторым при a² − a − 12 = 0. Из положительных a это 3 и 4 соответственно. Сумма от 1 до 12 без этих двух чисел равна 78 − 3 − 4 = 71.",
    "errors": {
      "78": "Условия на область определения выполнены. Теперь приравняй a² − 4 по очереди к 8 − a и к 8 + a.",
      "59": "Проверь a = 12. Выражение под корнем может равняться нулю, поэтому подставь x = −4 в исходное произведение.",
      "10": "Ты мог получить количество подходящих значений. Сложи все оставшиеся целые параметры."
    },
    "proofCheck": "Проверь, что ты сохранил допустимую границу области определения и исключил оба совпадения корней."
  },
  "19/0": {
    "q": "Найди сумму всех натуральных чисел n ≥ 1, для которых дробь <span class=\"frac\"><span>n² + 1</span><span>2n − 7</span></span> принимает целое значение.",
    "a": "37",
    "hint": "Вычти из 4(n² + 1) произведение (2n − 7)(2n + 7).",
    "why": "Пусть d = 2n − 7. Число d нечётно и взаимно просто с 4. Из равенства 4(n² + 1) = d(2n + 7) + 53 следует, что дробь целая тогда и только тогда, когда d делит 53. Число 53 простое, а d ≥ −5. Подходят −1, 1 и 53. Получаем n = 3, 4, 30, их сумма равна 37.",
    "errors": {
      "34": "Знаменатель может быть отрицательным. Проверь, даёт ли 2n − 7 = −1 натуральное n.",
      "53": "Это постоянная часть после вычитания. Найди её делители обоих знаков и для каждого восстанови n."
    },
    "proofCheck": "Проверь, что ты объяснил допустимость умножения числителя на 4 и учёл отрицательные делители."
  },
  "19/1": {
    "q": "В три коробки раскладывают 36 фишек. В А кладут две фишки, в Б по выбору от 3 до 16 включительно, в В все остальные. За ход из двух разных непустых коробок берут по одной фишке и кладут обе в третью. Какое наименьшее число ходов нужно, чтобы при удачном выборе начальной раскладки фишек во всех коробках стало поровну?",
    "a": "8",
    "hint": "Обозначь число фишек в Б через b и проследи, как за ход меняется разность количеств в Б и А, равная вначале b − 2.",
    "why": "Разность за ход меняется на 0 или на ±3. Чтобы получить нуль, нужно, чтобы b − 2 делилось на 3. Значит, b ≤ 14 и в В изначально не меньше 20 фишек. Цель — по 12. Из В за ход уходит не больше одной, поэтому нужно хотя бы 8 ходов. Из (2, 14, 20) за шесть ходов в А получаем (14, 8, 14), затем за два хода в Б получаем (12, 12, 12).",
    "errors": {
      "6": "При таком расчёте в Б изначально 16 фишек. Сможет ли разность 16 − 2 дойти до нуля, меняясь на 0 или на ±3?",
      "7": "Чтобы уменьшить число фишек в В до 12 за семь ходов, в Б нужно положить хотя бы 15. Проверь делимость b − 2 на 3 для обоих оставшихся вариантов."
    },
    "proofCheck": "Проверь, что ограничение доказано для всех успешных раскладок и есть допустимая последовательность ходов, достигающая цели."
  },
  "19/2": {
    "q": "На доске выписаны все целые числа от 1 до 42. Сколько чисел нужно стереть как минимум, чтобы среди оставшихся не было двух чисел, одно из которых в 3 или в 9 раз больше другого?",
    "a": "13",
    "hint": "Для каждого m, не делящегося на 3, выпиши ряд m, 3m, 9m, 27m, … до 42 включительно.",
    "why": "У каждого числа после удаления всех множителей 3 остаётся единственное начало ряда m. Таких начал 42 − 14 = 28. Из первой тройки каждого ряда можно оставить не более одного числа, ведь любая пара в ней запрещена. То же верно для рядов короче трёх чисел. Четвёртый член 27m есть только при m = 1, пятых членов нет. Поэтому останется не более 29 чисел. Оставим все 28 начал и число 27. В его ряду сохранены только 1 и 27, а между разными рядами запрещённых пар нет. Стираем 42 − 29 = 13.",
    "errors": {
      "14": "После удаления всех кратных 3 попробуй вернуть число 27. Какие два меньших числа несовместимы с ним и остались ли они на доске?",
      "29": "Столько чисел удаётся оставить. Сколько из исходных 42 при этом стёрто?"
    },
    "proofCheck": "Проверь, что ты обосновал верхнюю границу числа оставшихся записей и предъявил набор, достигающий этой границы."
  }
};
