'use strict';
// Generate static, printable chapters from the same records used by browser tests.
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.resolve(__dirname, '../soviet-math/courses');
const base = '/soviet-math/courses/';
const series = 'Математика по советским учебникам';
const data = {titles:{}};
const subjects = ['arithmetic','algebra','geometry','skanavi'];
const firstEditions = ['popova','makarychev','pogorelov'];
const newest = ['pchelko','nikitin','kolmogorov'];
const additions = [...firstEditions,...newest,'larichev','pogorelov-space','berezanskaya'];
data.placement={};
for (const script of ['arithmetic','algebra','geometry','skanavi-1','skanavi-2','skanavi-3','checks',
                      ...subjects.map(id=>id+'-more'),...firstEditions,...newest]) {
  const file = path.join(root, script + '.js');
  vm.runInNewContext(fs.readFileSync(file, 'utf8'), {window:{sovietPaths:data}}, {filename:file});
}
const algebra1958 = require('../soviet-math/courses/larichev.json');
const diagrams = require('./soviet-math-larichev-art.cjs');
data.larichev = algebra1958.flatMap(section=>section.lessons.map(lesson=>({
  ...lesson, diagram:diagrams[lesson.id]
})));
data.placement.larichev = algebra1958.map(section=>section.placement);
data.titles.larichev = ['Буквы и числа со знаком','Выбор преобразования','От условия к уравнению'];
data.checks.larichev = algebra1958.map(section=>section.checks);
data.arguments.larichev = algebra1958.map(section=>section.argument);
const algebra1953 = require('../soviet-math/courses/larichev-ii.json');
const figures1953 = require('./soviet-math-larichev-ii-art.cjs');
data['larichev-ii'] = algebra1953.flatMap(section=>section.lessons.map(lesson=>({
  ...lesson, diagram:figures1953[lesson.id]
})));
data.placement['larichev-ii'] = algebra1953.map(section=>section.placement);
data.titles['larichev-ii'] = algebra1953.map(section=>section.lessons[0].unit);
data.checks['larichev-ii'] = algebra1953.map(section=>section.checks);
data.arguments['larichev-ii'] = algebra1953.map(section=>section.argument);
const space = require('../soviet-math/courses/pogorelov-space.json');
const spaceArt = require('./soviet-math-pogorelov-space-art.cjs');
data['pogorelov-space'] = space.flatMap(section=>section.lessons.map(lesson=>({
  ...lesson, diagram:spaceArt[lesson.id]
})));
data.placement['pogorelov-space'] = space.map(section=>section.placement);
data.titles['pogorelov-space'] = ['Прямые, плоскости и расстояния','Координаты и сечения','От радиуса к площади и объёму'];
data.checks['pogorelov-space'] = space.map(section=>section.checks);
data.arguments['pogorelov-space'] = space.map(section=>section.argument);
const arithmetic1935 = require('../soviet-math/courses/berezanskaya.json');
const arithmeticArt = require('./soviet-math-berezanskaya-art.cjs');
data.berezanskaya = arithmetic1935.flatMap(section=>section.lessons.map(lesson=>({
  ...lesson, diagram:arithmeticArt[lesson.id]
})));
data.placement.berezanskaya = arithmetic1935.map(section=>section.placement);
data.titles.berezanskaya = arithmetic1935.map(section=>section.lessons[0].unit);
data.checks.berezanskaya = arithmetic1935.map(section=>section.checks);
data.arguments.berezanskaya = arithmetic1935.map(section=>section.argument);
// Keep published exercise ids and answers unchanged. Reading assignments
// refer to the numbered pages of the books, not the leaves of the scans.
const {labs,draw} = require('../soviet-math/courses/explore.js');
const starters = {...require('../soviet-math/courses/placement.json'),...data.placement};
const reading = require('../soviet-math/courses/reading.json');
for (const subject of subjects.slice(0,3)) for (const lesson of data[subject].slice(0,18)) {
  const entry=reading[subject][lesson.id];
  if (!entry?.bookTask) throw Error('Reading assignment missing for '+subject+'/'+lesson.id);
  lesson.bookTask=entry.bookTask;
  lesson.bookSteps=entry.bookSteps;
  if(entry.number) {
    const part=entry.part?'Часть '+entry.part+', ':'';
    lesson.source+=' · '+part+'№ '+entry.number+', с. '+entry.page;
  }
}
const editions = {
  arithmetic: {
    label:'Арифметика', author:'Н. А. Принцев, М. И. Ягодовский', year:'1966', level:'5–6 классы',
    book:'«Арифметика». Учебник для 5–6 классов средней школы. М., Просвещение, 1966.',
    topic:'Счёт, дроби и проценты. Практикум по измерениям и задачам в несколько действий.',
    guide:'Начни здесь, если трудно считать без калькулятора. Сначала восстанови смысл действий, затем учись выбирать целое и сравнивать величины.',
    links:[['Оглавление','https://sheba.spb.ru/shkola/arifmetika-56-1966.htm']],
    before:['/soviet-math/#bonds','Счёт с самого начала'], next:'algebra'
  },
  algebra: {
    label:'Алгебра', author:'А. П. Киселёв', year:'1938', level:'7–10 классы',
    book:'«Алгебра» в редакции А. Н. Барсукова (1938). Нумерация по изданиям ФИЗМАТЛИТа. Часть I — ISBN 5-9221-0676-7, часть II — ISBN 5-9221-0533-7.',
    topic:'От буквенных выражений до уравнений с параметром, прогрессий и логарифмов.',
    guide:'Попробуй записать условие с помощью букв. На каждом шаге проверяй, для каких чисел допустимо преобразование. Системы и уравнения можно повторять отдельно.',
    links:[['Часть I','https://sheba.spb.ru/shkola/algebra-kiselev1938-2006-1.htm'],['Часть II','https://sheba.spb.ru/shkola/algebra-kiselev1938-2006-2.htm']],
    before:['../arithmetic/#fraction-division','Деление дробей'], next:'geometry'
  },
  geometry: {
    label:'Геометрия', author:'А. П. Киселёв', year:'1980', level:'7–11 классы',
    book:'«Элементарная геометрия». Планиметрия и стереометрия. Книга для учителя. М., Просвещение, 1980.',
    topic:'Планиметрия и стереометрия. От первых доказательств до сечений и объёмов.',
    guide:'Этот курс можно проходить параллельно с алгеброй. Перенеси рисунок в тетрадь и отметь, что дано. Каждую новую связь обоснуй свойством или теоремой.',
    links:[['Сведения об издании','https://sheba.spb.ru/shkola/geometr-12-1980.htm']],
    before:['../arithmetic/#proportion','Пропорции'], next:'skanavi'
  },
  skanavi: {
    label:'Задачи Сканави', author:'Под ред. М. И. Сканави', year:'1978', level:'10–11 классы',
    book:'«Сборник конкурсных задач по математике для поступающих во втузы». 3-е изд., доп. М., Высшая школа, 1978.',
    topic:'36 номеров из 16 глав. В практикуме — задачи групп Б и В с пошаговым разбором.',
    guide:'Открой указанный номер и попробуй решить его в тетради. Сверь ход мысли с подсказкой к книге. Затем проверь метод на новых условиях. Для старших тем понадобятся основы тригонометрии и функций.',
    links:[['Карточка издания','https://archive.org/details/collection-of-competitive-mathematics-problems-for-applicants-to-technical-highe']],
    before:['../algebra/#quadratic','Квадратные уравнения'], next:'arithmetic'
  },
  popova: {
    label:'Арифметика', author:'Н. С. Попова', year:'1937', level:'3–4 классы',
    book:'«Учебник арифметики для начальной школы». Часть третья. Для 3-го и 4-го классов. 5-е изд. М. — Л., Учпедгиз, 1937.',
    topic:'Как проверить сдачу, прочитать план и найти целое по его части.',
    guide:'Сначала попробуй посчитать в уме или на бумаге. Затем сравни свой способ с примером из книги. Нумерация пунктов начинается заново в разных разделах, поэтому ищи по печатной странице.',
    links:[['Сведения об издании','https://sheba.spb.ru/shkola/arifmetika1937.htm']],
    before:['/soviet-math/#bonds','Состав числа'], next:'arithmetic'
  },
  makarychev: {
    label:'Алгебра', author:'Ю. Н. Макарычев, Н. Г. Миндюк, К. С. Муравин', year:'1974', level:'6 класс',
    book:'«Алгебра». Учебное пособие для 6-го класса средней школы. Под ред. А. И. Маркушевича. 4-е изд. М., Просвещение, 1974.',
    topic:'От пропорций и графиков до многочленов и систем уравнений.',
    guide:'Открой номер в книге и выбери, с чего начать — с преобразования, таблицы или рисунка. Разбор по шагам поможет сравнить способы. После третьей работы можно перейти к квадратным уравнениям у Киселёва.',
    links:[['Сведения об издании','https://sheba.spb.ru/shkola/algebra-06-1974.htm']],
    before:['../arithmetic/#proportion','Пропорции'], next:'algebra'
  },
  pogorelov: {
    label:'Планиметрия', author:'А. В. Погорелов', year:'1982', level:'6–8 классы',
    book:'«Геометрия». Учебное пособие для 6–10 классов средней школы. М., Просвещение, 1982. Для курса выбраны разделы планиметрии.',
    topic:'Построения, движения и векторы. Как решить одну задачу с помощью чертежа и координат?',
    guide:'Обозначь точки и прочитай условие по своему чертежу. Сначала обоснуй расположение точек, затем переходи к длинам и углам. Для работы с векторами вспомни координаты.',
    links:[['Сведения об издании','https://sheba.spb.ru/shkola/geometr-06-10-1982.htm']],
    before:['../geometry/#angles','Смежные и вертикальные углы'], next:'skanavi'
  },
  pchelko: {
    label:'Арифметика', author:'А. С. Пчёлко, Г. Б. Поляк', year:'1964', level:'4 класс',
    book:'«Арифметика». Учебник для 4-го класса. М., Учпедгиз, 1964.',
    topic:'Как учесть вес тары, измерить поле и найти место встречи двух путников.',
    guide:'Сначала выбери единицу измерения. Сделай короткую запись условия или схему. После решения проверь, что означает полученное число. В конце учебника загляни в ответы к задачам.',
    links:[['Сведения об издании','https://sheba.spb.ru/shkola/arifmetika1964.htm']],
    before:['../popova/#thousands','Тысячи и единицы'],next:'arithmetic'
  },
  nikitin: {
    label:'Геометрия',author:'Н. Н. Никитин',year:'1967',level:'6–8 классы',
    book:'«Геометрия». Учебник для 6–8-го классов. 12-е изд. М., Просвещение, 1967.',
    topic:'Построения циркулем и линейкой. Как измерить ширину реки и высоту дерева.',
    guide:'Приготовь циркуль, линейку и лист в клетку. Сначала сделай построение от руки, затем выполни его инструментами и объясни, почему оно верно. На странице издания выбери 1967 год.',
    links:[['Сведения об издании','https://sheba.spb.ru/shkola/geometria-68-1967.htm']],
    before:['../popova/#scale','План и масштаб'],next:'pogorelov'
  },
  kolmogorov: {
    label:'Алгебра и начала анализа',author:'Под ред. А. Н. Колмогорова',year:'1987',level:'9–10 классы',
    book:'«Алгебра и начала анализа». А. Н. Колмогоров, А. М. Абрамов, Б. Е. Вейц, О. С. Ивашев-Мусатов, Б. М. Ивлев, С. И. Шварцбурд. Учебное пособие для 9–10 классов средней школы. 7-е изд. М., Просвещение, 1987.',
    topic:'От периода синуса и наклона касательной до интеграла и логарифмов.',
    guide:'Отметь, где определена функция. Перед вычислениями сделай эскиз графика, после них сравни ответ с рисунком. Обрати внимание на границы промежутков и на знак производной.',
    links:[['Сведения об издании','https://sheba.spb.ru/shkola/algebra-09-1987.htm']],
    before:['../makarychev/#parabola','График параболы'],next:'skanavi'
  },
  larichev: {
    label:'Задачи по алгебре · часть I', author:'П. А. Ларичев', year:'1958', level:'6–7 классы',
    book:'«Сборник задач по алгебре». Часть I. Для 6–7 классов семилетней и средней школы. 10-е изд. М., Учпедгиз, 1958.',
    topic:'Как записать условие задачи, преобразовать выражение и проверить ответ по смыслу.',
    guide:'Сначала попробуй решить номер из книги. Если сборника под рукой нет, начни с примера. Запиши каждый переход на новой строке и проверь его подстановкой.',
    links:[['Оглавление издания','https://sheba.spb.ru/shkola/algebra-zad1-1958.htm']],
    before:['../arithmetic/#order','Порядок действий'], next:'algebra'
  },
  'larichev-ii': {
    label:'Задачи по алгебре · часть II', author:'П. А. Ларичев', year:'1953', level:'8–10 классы',
    book:'«Сборник задач по алгебре». Часть II. Для 8–10 классов средней школы. 4-е изд. М., Учпедгиз, 1953.',
    topic:'Как проверить корни, построить график и понять, при каких значениях параметра меняется число решений.',
    guide:'Открой задание по книге и запиши свой первый шаг. Сравни его с разбором. Затем реши три новые задачи. Через каждые шесть уроков тебя ждёт проверочная работа.',
    links:[['Оглавление издания','https://sheba.spb.ru/shkola/algebra-zad2-1953.htm']],
    before:['../larichev/#story','Задачи на системы из части I'], next:'skanavi'
  },
  'pogorelov-space': {
    label:'Стереометрия', author:'А. В. Погорелов', year:'1982', level:'9–10 классы',
    book:'«Геометрия». Учебное пособие для 6–10 классов средней школы. М., Просвещение, 1982. Стереометрия, §§ 14–21.',
    topic:'Как увидеть плоский треугольник внутри многогранника, найти площадь сечения и вычислить объём тела.',
    guide:'Сначала наметь на чертеже нужное сечение. Перенеси его в тетрадь и отметь прямые углы. Открой задание по книге, сравни свой ход с разбором и реши три новые задачи.',
    links:[['Сведения об издании','https://sheba.spb.ru/shkola/geometr-06-10-1982.htm']],
    before:['../pogorelov/#cosine','Косинус угла'], next:'skanavi'
  },
  berezanskaya: {
    label:'Задачи по арифметике', author:'Е. С. Березанская', year:'1935', level:'5–6 классы',
    book:'«Сборник задач и упражнений по арифметике» для 5–6 классов. 4-е стереотипное издание. М., Учпедгиз, 1935.',
    topic:'Как разбить число на равные части, найти целое по проценту и перейти от схемы к формуле.',
    guide:'Открой задачу из книги и выбери первое действие. Сравни свой ход с разбором. По схеме реши пример и попробуй три новые задачи. В каждой главе нумерация начинается заново. Укажи главу римскими цифрами или добавь к номеру страницу. Попробуй найти «Глава II № 40».',
    links:[['Сведения об издании','https://sheba.spb.ru/shkola/arifmetika-56-zadachi-1935.htm']],
    before:['../pchelko/#six-places','Разряды и классы'], next:'larichev'
  }
};
const ids = Object.keys(editions);
const bySubject={arithmetic:'Арифметика',algebra:'Алгебра',geometry:'Геометрия',skanavi:'Сканави'};
const pairings={popova:'arithmetic',makarychev:'algebra',pogorelov:'geometry',
                  pchelko:'arithmetic',nikitin:'geometry',kolmogorov:'algebra',larichev:'algebra','larichev-ii':'algebra','pogorelov-space':'geometry',berezanskaya:'arithmetic'};
const shortName={arithmetic:'Принцев и Ягодовский',algebra:'Киселёв',geometry:'Киселёв',skanavi:'Сканави',
                 popova:'Попова',makarychev:'Макарычев и др.',pogorelov:'Погорелов',
                 pchelko:'Пчёлко и Поляк',nikitin:'Никитин',kolmogorov:'Колмогоров и др.',larichev:'Ларичев','larichev-ii':'Ларичев','pogorelov-space':'Погорелов',berezanskaya:'Березанская'};
const coauthors={makarychev:'Миндюк Муравин',kolmogorov:'Колмогорова Абрамов Вейц Ивашев-Мусатов Ивлев Шварцбурд'};
const reference=id=>shortName[id]+' · '+editions[id].year;
const unitsIn=id=>additions.includes(id)?3:6;
const pairedTopics=[
  ['berezanskaya','place-value','digits'],['berezanskaya','total-change','transfer'],
  ['berezanskaya','elapsed-time','duration','pchelko'],['berezanskaya','sum-and-difference','sum-difference'],
  ['berezanskaya','common-divisor','prime-factors'],['berezanskaya','whole-from-part','whole','popova'],
  ['berezanskaya','common-parts','fraction-sum'],['berezanskaya','fraction-measure','fraction-division'],
  ['berezanskaya','decimal-columns','decimal-operations'],['berezanskaya','ratio-parts','whole-ratio'],
  ['berezanskaya','percent-part','percent'],['berezanskaya','letter-rule','letters','larichev'],
  ['pogorelov-space','parallel','midline'],['pogorelov-space','dot','dot-product','pogorelov'],
  ['pogorelov-space','prism','prism'],['pogorelov-space','pyramid','pyramid'],
  ['pogorelov-space','cylinder','cylinder'],['pogorelov-space','cone','cone'],
  ['pogorelov-space','sphere','sphere-cut'],['pogorelov-space','surface','sphere'],
  ['popova','place-value','digits'],['popova','order','order'],['popova','percent','percent'],
  ['popova','compare','compare'],['popova','division','remainder'],['popova','scale','ratio'],
  ['makarychev','powers','powers'],['makarychev','squares','identities'],['makarychev','linear','linear'],
  ['makarychev','systems','systems'],['makarychev','model','model'],['makarychev','multiply','polynomials'],
  ['pogorelov','exterior','triangle'],['pogorelov','survey','congruence'],['pogorelov','rays','angles'],
  ['pogorelov','thales','midline'],['pogorelov','homothety','similarity'],['pogorelov','scale-area','areas'],
  ['pchelko','six-places','digits'],['pchelko','heights','measures','popova'],['pchelko','square-law','area','popova'],
  ['pchelko','shares','part','popova'],['pchelko','meeting','speed'],['pchelko','joint','shared-work'],
  ['nikitin','mirror','reflection','pogorelov'],['nikitin','bisector','bisector'],['nikitin','divide','thales','pogorelov'],
  ['nikitin','touch','tangents'],['nikitin','shadow','similarity'],['nikitin','hexagon','regular'],
  ['kolmogorov','sine-roots','trig-equation','skanavi'],['kolmogorov','tangent','analysis','skanavi'],
  ['kolmogorov','log','logarithms'],['kolmogorov','power','exponential'],
  ['kolmogorov','growth','geometric-sequence'],['kolmogorov','radians','sector','geometry'],
  ['larichev','letters','letters'],['larichev','coefficient','terms'],['larichev','powers','powers'],
  ['larichev','values','letters'],['larichev','signed','signs'],['larichev','products','products'],
  ['larichev','terms','terms'],['larichev','brackets','terms'],['larichev','multiply','polynomials'],
  ['larichev','identities','identities'],['larichev','factors','factors'],['larichev','reduce','fractions'],
  ['larichev','linear','equation'],['larichev','denominator','denominators'],['larichev','model','model'],
  ['larichev','inequality','inequalities'],['larichev','systems','systems'],['larichev','story','systems'],
  ['larichev-ii','identities','identities','larichev'],['larichev-ii','line','linear'],
  ['larichev-ii','power','powers'],['larichev-ii','root','roots'],
  ['larichev-ii','radical','roots'],['larichev-ii','conjugate','conjugates'],
  ['larichev-ii','incomplete','quadratic'],['larichev-ii','quadratic','quadratic'],
  ['larichev-ii','vieta','vieta'],['larichev-ii','word','model'],
  ['larichev-ii','biquadratic','biquadratic'],['larichev-ii','irrational','radical-equations'],
  ['larichev-ii','parabola','vertex'],['larichev-ii','shift','vertex'],['larichev-ii','vertex','vertex'],
  ['larichev-ii','pair','systems'],['larichev-ii','rectangle','systems','larichev'],
  ['larichev-ii','progression','arithmetic-sequence'],['larichev-ii','geometric','geometric-sequence'],
  ['larichev-ii','infinite','geometric-sequence'],['larichev-ii','inverse','fractional-powers'],
  ['larichev-ii','fraction','fractional-powers'],['larichev-ii','logarithm','logarithms'],
  ['larichev-ii','logrules','logarithms'],['larichev-ii','exponential','exponential'],
  ['larichev-ii','interest','growth','kolmogorov'],['larichev-ii','counting','counting'],
  ['larichev-ii','binomial','counting'],['larichev-ii','parameter','parameter'],
  ['larichev-ii','signs','quadratic-inequalities'],['larichev-ii','discriminant','quadratic'],
  ['larichev-ii','remainder','polynomial-division']
];
function companion(id,key){
  const links=[];
  for(const [newId,newKey,oldKey,oldId=pairings[newId]] of pairedTopics){
    const other=id===newId && key===newKey?[oldId,oldKey]:id===oldId && key===oldKey?[newId,newKey]:null;
    if(other){
      const [book,hash]=other;
      links.push(`<a href="../${book}/#${hash}">Та же тема · ${reference(book)} · ${escape(getLesson(book,hash).title)} →</a>`);
    }
  }
  return links.join('');
}
const furtherStudy={
  'berezanskaya/mixed-forms':['operations','Найди главную дробную черту. Какие числа удобнее записать обыкновенными дробями?'],
  'berezanskaya/percent-part':['mixture','Выпиши массу каждого раствора. Как вычислить массу вещества в нём по известной доле?'],
  'pogorelov-space/section':['section','Какие грани пересекает плоскость, параллельная основанию пирамиды? Сравни высоту отсечённой части с высотой всей пирамиды.'],
  'pogorelov-space/pyramid':['pyramid-areas','Разбей основание на шесть треугольников. Сопоставь их высоты с высотами боковых граней.'],
  'pogorelov-space/distance':['solid','Запиши квадрат пространственной диагонали как сумму квадратов трёх рёбер. Какие два слагаемых образуют квадрат диагонали грани?'],
  'pogorelov-space/similar':['volume-from-perimeters','Восстанови коэффициент подобия по периметрам. В какой степени он входит в отношение объёмов?'],
  'larichev-ii/radical':['nested-roots','Ищи под внешним корнем квадрат суммы или разности. Как определить знак при извлечении корня?'],
  'larichev-ii/biquadratic':['quartic-center','Найди середину между крайними числами. Какая замена даст уравнение с чётными степенями?'],
  'larichev-ii/pair':['simultaneous','После подстановки проверь все пары по обоим уравнениям.'],
  'larichev-ii/geometric':['gp-middle','Вырази произведение крайних членов через средний член прогрессии.'],
  'larichev-ii/inverse':['inverse-powers','Какой общий вид получат степени, если записать основания через одно и то же число?'],
  'larichev-ii/logrules':['logs','Выпиши ограничения на все аргументы до объединения логарифмов.'],
  'larichev-ii/counting':['marked-choice','Подумай, на каком шаге выбор одного участника нужно отличать от выбора остальных.'],
  'larichev-ii/discriminant':['vieta-range','Убедись, что корни действительны, затем проверь условия на их сумму и произведение.'],
  'larichev/denominator':['equations','Сначала выпиши, при каких значениях знаменатели обращаются в нуль.'],
  'larichev/model':['mixture','Обозначь неизвестную массу буквой и запиши, сколько вещества было и сколько стало.'],
  'larichev/story':['digit-reversal','Обозначь цифры буквами. Какие два условия связывают их?']
};
function extensionLink(id,key){
  const more=furtherStudy[id+'/'+key];
  if(!more)return '';
  const [lesson,prompt]=more;
  const target=getLesson('skanavi',lesson);
  return `<section class="related"><h3>Следующий шаг у Сканави</h3><p>${escape(prompt)}</p><a href="../skanavi/#${lesson}">${escape(target.title)} · ${escape(target.source)} →</a></section>`;
}
const directions = {
  arithmetic:['Натуральные числа и делимость','Части целого и дроби','Отношения и задачи на движение'],
  algebra:['Буквы, знаки и уравнения','Действия с выражениями','Функции, системы и корни'],
  geometry:['Углы и признаки равенства','Подобие, площади и окружность','Объёмы и сечения'],
  skanavi:['Преобразования и модели','Уравнения, неравенства и функции','Задачи на плоскости и в пространстве']
};
for(const id of ids) directions[id]=[...(directions[id]||[]),...data.titles[id]];
const prerequisites = {
  'berezanskaya/place-value':['pchelko','six-places'], 'berezanskaya/total-change':['pchelko','warehouse'],
  'berezanskaya/elapsed-time':['popova','measures'], 'berezanskaya/equal-groups':['popova','division'],
  'berezanskaya/sum-and-difference':['popova','story'], 'berezanskaya/common-divisor':['arithmetic','divisibility'],
  'berezanskaya/equal-shares':['arithmetic','fractions'], 'berezanskaya/whole-from-part':['popova','part'],
  'berezanskaya/common-parts':['arithmetic','compare'], 'berezanskaya/fraction-measure':['pchelko','shares'],
  'berezanskaya/decimal-columns':['popova','decimal'], 'berezanskaya/mixed-forms':['arithmetic','decimals'],
  'berezanskaya/ratio-parts':['arithmetic','ratio'], 'berezanskaya/direct-rate':['pchelko','prices'],
  'berezanskaya/inverse-rate':['arithmetic','product'], 'berezanskaya/percent-part':['popova','percent'],
  'berezanskaya/percent-whole':['popova','whole'], 'berezanskaya/letter-rule':['arithmetic','order'],
  'pogorelov-space/plane':['geometry','space'], 'pogorelov-space/parallel':['pogorelov','thales'],
  'pogorelov-space/trace':['geometry','similarity'], 'pogorelov-space/normal':['geometry','pythagoras'],
  'pogorelov-space/incline':['geometry','altitude'], 'pogorelov-space/skew':['geometry','dihedral'],
  'pogorelov-space/distance':['pogorelov','midpoint'], 'pogorelov-space/projection':['pogorelov','cosine'],
  'pogorelov-space/dot':['pogorelov','vector-sum'], 'pogorelov-space/prism':['geometry','areas'],
  'pogorelov-space/section':['geometry','prism'], 'pogorelov-space/pyramid':['geometry','pythagoras'],
  'pogorelov-space/cylinder':['geometry','disk'], 'pogorelov-space/cone':['geometry','pythagoras'],
  'pogorelov-space/sphere':['geometry','chord'], 'pogorelov-space/volume':['geometry','pyramid'],
  'pogorelov-space/similar':['pogorelov','scale-area'], 'pogorelov-space/surface':['geometry','disk'],
  'larichev-ii/curve':['algebra','roots'], 'larichev-ii/limit':['larichev-ii','geometric'],
  'larichev-ii/complex':['larichev-ii','quadratic'], 'larichev-ii/final':['larichev-ii','progression'],
  'larichev-ii/irrational':['larichev-ii','root'], 'larichev-ii/vertex':['larichev-ii','shift'],
  'larichev-ii/binomial':['larichev-ii','counting'], 'larichev-ii/signs':['larichev-ii','vertex'],
  'geometry/similarity':['arithmetic','ratio'], 'geometry/pythagoras':['algebra','roots'],
  'geometry/areas':['arithmetic','fraction-product'], 'geometry/space':['geometry','pythagoras'],
  'algebra/model':['arithmetic','project'], 'algebra/fractions':['arithmetic','fractions'],
  'algebra/denominators':['arithmetic','fraction-sum'], 'algebra/linear':['arithmetic','proportion'],
  'skanavi/trig-equation':['skanavi','trig'], 'skanavi/mixed':['skanavi','sequence'],
  'skanavi/operations':['arithmetic','order'], 'skanavi/simplify':['algebra','factors'],
  'skanavi/mixture':['arithmetic','percent'], 'skanavi/equations':['algebra','quadratic'],
  'skanavi/inequalities':['algebra','inequalities'], 'skanavi/analysis':['algebra','linear'],
  'skanavi/plane':['geometry','similarity'], 'skanavi/polygons':['geometry','areas'],
  'skanavi/solid':['geometry','prism'], 'skanavi/section':['geometry','space'],
  'skanavi/trig-geometry':['geometry','triangle'], 'skanavi/vectors':['geometry','pythagoras'],
  'skanavi/nested-roots':['algebra','roots'], 'skanavi/trig-pair':['algebra','cubes'],
  'skanavi/gp-middle':['algebra','geometric-sequence'], 'skanavi/digit-reversal':['arithmetic','digits'],
  'skanavi/marked-choice':['algebra','counting'], 'skanavi/exchange-mixtures':['skanavi','mixture'],
  'skanavi/quartic-center':['algebra','biquadratic'], 'skanavi/inverse-powers':['algebra','exponential'],
  'skanavi/reciprocal-bound':['skanavi','inequalities'], 'skanavi/simultaneous':['skanavi','reciprocal-bound'],
  'skanavi/vieta-range':['algebra','vieta'], 'skanavi/modulus-denominator':['algebra','quadratic-inequalities'],
  'skanavi/outer-tangent':['geometry','tangents'], 'skanavi/double-angle':['skanavi','trig-geometry'],
  'skanavi/trapezoid-radius':['geometry','cyclic'], 'skanavi/pyramid-areas':['geometry','pyramid'],
  'skanavi/volume-from-perimeters':['geometry','frustum'], 'skanavi/turned-cubes':['geometry','prism'],
  'algebra/rational-division':['algebra','fractions'], 'algebra/three-unknowns':['algebra','systems'],
  'algebra/radical-equations':['algebra','roots'], 'algebra/quadratic-inequalities':['algebra','vertex'],
  'algebra/exponential':['algebra','fractional-powers'], 'algebra/logarithms':['algebra','exponential'],
  'arithmetic/mixture':['arithmetic','percent'], 'arithmetic/tank':['arithmetic','fraction-division'],
  'algebra/conjugates':['algebra','factors'], 'algebra/vieta':['algebra','quadratic'],
  'algebra/vertex':['algebra','linear'], 'algebra/biquadratic':['algebra','quadratic'],
  'geometry/centroid':['geometry','midline'], 'geometry/altitude':['geometry','similarity'],
  'geometry/sector':['arithmetic','sectors'], 'geometry/regular':['geometry','pythagoras'],
  'geometry/frustum':['geometry','pyramid'], 'geometry/sphere-cut':['geometry','pythagoras'],
  'arithmetic/finite-decimal':['arithmetic','prime-factors'], 'arithmetic/relative-error':['arithmetic','percent']
};
const number = n => String(n).padStart(2,'0');
function escape(value) {
  return String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
}
function page(id,title,description,body) {
  const url = 'https://mathexam.space' + base + (id ? id+'/' : '');
  const prefix = id ? '../' : './';
  const styleVersion = id==='polyhedra'?20:id==='spheres'?19:id==='rotation'?18:id==='angles'?17:id==='coordinates'?16:id==='volumes'?15:!id||id==='berezanskaya'?14:id==='cuts'?13:['geometry','pogorelov'].includes(id) ? 12 :
    !id||['larichev','larichev-ii','bridge','skanavi','pogorelov-space'].includes(id) ? 11 :
    id==='mistakes' ? 7 : 6;
  return `<!doctype html>
<!-- Generated by node tools/soviet-math-books.cjs -->
<html lang="ru"><head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${title} | MathExam</title>
<meta name="description" content="${description}">
<link rel="canonical" href="${url}">
<meta property="og:type" content="website">
<meta property="og:title" content="${title} | MathExam">
<meta property="og:description" content="${description}">
<meta property="og:url" content="${url}">
<meta property="og:site_name" content="MathExam">
<meta property="og:locale" content="ru_RU">
<meta name="theme-color" content="#fbf8ef">
<link rel="stylesheet" href="${prefix}books.css?v=${styleVersion}">
<script defer src="${prefix}practice.js?v=${!id||id==='polyhedra'?26:id==='spheres'||id==='rotation'?25:id==='angles'?23:id==='coordinates'?22:id==='volumes'||id==='cuts'?21:id==='berezanskaya'?19:['larichev','larichev-ii','bridge','skanavi','pogorelov-space','pogorelov','geometry'].includes(id)?17:id==='mistakes'?12:8}"></script>
${id && !['mistakes','bridge',...spacePractices.keys()].includes(id)?`<script defer src="${prefix}explore.js?v=${id==='berezanskaya'?8:id==='pogorelov-space'?7:id==='larichev-ii'?6:id==='larichev'?5:4}"></script>`:''}
<script defer src="/assets/assistant/navigator-data.js?v=20261105-site1"></script>
<script defer src="/assets/assistant/navigator-widget.js?v=20261105-site1"></script>
</head><body data-course="${id}">
<a class="skip" href="#main">Перейти к содержанию</a>
<header class="bar"><div class="wrap"><a class="brand" data-mathexam-home-link target="_self" href="/"><b aria-hidden="true">∑</b> MathExam</a>
<nav aria-label="Разделы сайта"><a href="/courses/">Все курсы</a>${id?'<a href="../">Все 14 курсов</a>':'<a href="/soviet-math/">Тренажёры</a>'}</nav></div></header>
<main class="wrap" id="main">
<p id="storage" role="status" hidden></p>
${body}
</main>
<footer class="wrap"><a href="/courses/">Каталог MathExam</a><a href="/soviet-math/">60 тренажёров по арифметике</a></footer>
</body></html>
`;
}
// Original graphic bookplates, not facsimiles.
function cover(id,i) {
  const plates = [
    '<circle cx="60" cy="54" r="38"/><path d="M60 16V92M22 54H98M33 27L87 81M33 81L87 27"/><path fill="currentColor" d="M60 54V16A38 38 0 0 1 87 81Z"/>',
    '<path d="M16 76H106L100 72M60 96V10L56 16M60 10L64 16M106 76L100 80"/><path stroke-width="3" d="M18 15Q60 169 102 15"/><circle cx="60" cy="92" r="3" fill="currentColor"/>',
    '<circle cx="60" cy="53" r="42"/><path d="M60 11L24 74H96ZM60 11V74M60 67H67V74M24 74L96 32M96 74L24 32"/><circle cx="60" cy="53" r="3" fill="currentColor"/>',
    '<path d="M14 88V18H106V88H34V35H86V70H53V53H70M14 53H34M60 18V35M86 53H106M60 70V88" stroke-width="5"/>',
    '<rect x="14" y="12" width="92" height="82" rx="4"/><path d="M37 12V94M60 12V94M83 12V94"/>'+
      [0,1,2,3].map((k)=>[0,1,2,3,4].map(j=>`<rect x="${k*23+19}" y="${20+j*10+(j<=k?0:22)}" width="13" height="6" rx="3" fill="currentColor"/>`).join('')).join(''),
    '<path d="M12 80H109M26 99V10M10 26L102 90M14 95L102 13M34 75V85M82 75V85M21 40H31"/><circle cx="55" cy="57" r="4" fill="currentColor"/>',
    '<path d="M16 71L42 34L58 89Z M61 39L87 2L103 57Z"/><path d="M16 71L61 39M42 34L87 2M58 89L103 57" stroke-dasharray="4 4"/><path d="M37 56L82 24L71 25M82 24L78 34" stroke-width="3"/>',
    '<path d="M60 7L104 29V77L60 99L16 77V29Z M16 29L60 51L104 29M60 51V99 M38 18L82 40V88M82 18L38 40V88 M16 53L60 75L104 53"/>'+
    '<path d="M60 7L104 29L60 51L16 29Z" fill="currentColor" fill-opacity=".26"/>',
    '<circle cx="60" cy="55" r="44"/><path d="M16 55L38 17H82L104 55L82 93H38Z M16 55H104 M38 17L82 93M82 17L38 93"/>'+
    '<circle cx="60" cy="55" r="4" fill="currentColor"/>',
    '<path d="M8 80H111M19 97V9M13 21Q60 142 107 21M60 96.625L105 38.7"/><circle cx="83.5" cy="66.375" r="4" fill="currentColor"/>',
    '<rect x="16" y="10" width="88" height="88"/><path d="M16 43H104M71 10V98"/>'+
    '<path fill="currentColor" fill-opacity=".25" d="M16 10H71V43H16ZM71 43H104V98H71Z"/>'+
    '<path d="M35 27H51M43 19V35M81 27H94M35 67H51M35 74H51M82 65L94 77M82 77L94 65" stroke-width="3"/>',
    '<path d="M10 81H113M60 100V6M15 15Q60 147 105 15M12 48H108"/>'+
    '<circle cx="28.18" cy="48" r="3" fill="currentColor"/><circle cx="91.82" cy="48" r="3" fill="currentColor"/>',
    '<path d="M60 6L9 72L73 100L111 72Z M60 6L73 100"/>'+
    '<path d="M9 72L47 44L111 72M60 6L47 44M9 72H111" stroke-dasharray="4 4"/>'+
    '<path d="M60 6V72H9ZM51 72V63H60" fill="currentColor" fill-opacity=".12"/>',
    '<path d="M12 20H108V88H12ZM12 54H108M36 20V88M60 20V88M84 20V88"/>'+
    '<path d="M12 20H108V54H60V88H12Z" fill="currentColor" fill-opacity=".4"/>'
  ];
  return `<div class="cover ${id}" aria-hidden="true"><div><small>${['ТОМ I','ТОМ II','ТОМ III','ТОМ IV','СЧЁТ','ГРАФИК','ВЕКТОР','ОБЪЁМ','ДУГА','НАКЛОН','ФОРМУЛА','КОРНИ','СЕЧЕНИЕ','ДОЛИ'][i]}</small><svg viewBox="0 0 120 108" stroke="currentColor" fill="none" stroke-width="1.7">${plates[i]}</svg><b>${editions[id].year}</b></div></div>`;
}
// Consecutive steps deliberately cross books. Each link works on its own,
// including in a printed table of contents or without a browser session.
const trails = [
  ['Смеси и сплавы','Как найти массу порции, когда не даны проценты вещества?',
    'arithmetic/percent','algebra/model','skanavi/mixture','skanavi/exchange-mixtures'],
  ['Площади и объёмы','Почему при уменьшении длины вдвое объём уменьшается в восемь раз?',
    'arithmetic/ratio','geometry/similarity','geometry/frustum','skanavi/volume-from-perimeters'],
  ['От цифр к прогрессиям','Как узнать число, если известна разность с его перевёрнутой записью?',
    'arithmetic/digits','algebra/arithmetic-sequence','algebra/geometric-sequence','skanavi/digit-reversal'],
  ['Корни и модуль','В какой точке при извлечении корня изменится формула?',
    'algebra/identities','algebra/roots','algebra/conjugates','skanavi/nested-roots'],
  ['Вписанная окружность','Как через касательные восстановить длины и радиус?',
    'geometry/pythagoras','geometry/inradius','geometry/tangents','skanavi/plane'],
  ['Число способов','Как посчитать все команды, если у каждой должен быть капитан?',
    'algebra/powers','algebra/counting','skanavi/combinations','skanavi/marked-choice'],
  ['Куб и его сечения','Как найти общую часть куба и его повёрнутой копии?',
    'pchelko/layers','geometry/prism','skanavi/section','skanavi/turned-cubes'],
  ['Две окружности','Как связаны длина общей касательной и радиусы двух окружностей?',
    'nikitin/touch','geometry/pythagoras','geometry/tangents','skanavi/outer-tangent'],
  ['Есть ли горизонтальная касательная?','Как по знаку производной понять, может ли касательная стать горизонтальной?',
    'kolmogorov/secant','kolmogorov/tangent','kolmogorov/intervals','skanavi/analysis']
];
function getLesson(id,key) {
  const lesson=data[id]?.find(item=>item.id===key);
  if (!lesson) throw Error('Missing linked lesson '+id+'/'+key);
  return lesson;
}
function trailLinks(trail,current=''){
  const [name,question,...route]=trail;
  return `<details class="trail"><summary>${escape(name)}<span class="trail-count"></span></summary>
<p>${escape(question)}</p><ol>${route.map((item,i)=>{
    const [id,key]=item.split('/');
    const lesson=getLesson(id,key);
    const label=`<small>${i+1}. ${editions[id].label} · ${reference(id)}</small>${escape(lesson.title)}`;
    return `<li data-step="${id}.${key}">${current===item?`<span aria-current="step">${label}</span>`:
      `<a href="${current?'../':''}${id}/#${key}">${label}</a>`}</li>`;
  }).join('')}</ol></details>`;
}
// The names pupils use to look up a method or an instrument may differ
// from the title of the exercise. Keep these out of the citation index.
const topicsByLesson={
  berezanskaya:{
    'place-value':'разряды классы нули тысячи миллионы', 'total-change':'перекладывание слагаемые',
    'elapsed-time':'часы минуты длительность', 'equal-groups':'деление на равные части по содержанию',
    'sum-and-difference':'сумма разность уравнивание', 'common-divisor':'НОД наибольший общий делитель',
    'equal-shares':'сокращение дроби', 'whole-from-part':'восстановить целое по доле',
    'common-parts':'общий знаменатель сложение вычитание', 'fraction-measure':'деление на дробь мерка',
    'decimal-columns':'десятичные дроби запятая вычитание столбиком', 'mixed-forms':'перевод десятичная обыкновенная дробь',
    'ratio-parts':'пропорциональное деление доли', 'direct-rate':'приведение к единице скорость',
    'inverse-rate':'постоянное произведение', 'percent-part':'проценты часть числа',
    'percent-whole':'число по процентам', 'letter-rule':'буквенное выражение подстановка'
  },
  'pogorelov-space':{
    plane:'аксиомы три точки', parallel:'параллельное проектирование средняя линия',
    trace:'две параллельные плоскости подобие', normal:'расстояние до плоскости',
    incline:'теорема о трёх перпендикулярах', skew:'скрещивающиеся прямые общий перпендикуляр',
    distance:'расстояние между точками координаты', projection:'ортогональная проекция тень',
    dot:'скалярное произведение векторов', prism:'прямая призма развёртка',
    section:'диагональное сечение параллелепипед', pyramid:'высота боковое ребро диагональ',
    cylinder:'осевое сечение цилиндр', cone:'образующая конус', sphere:'шар сфера радиус сечение',
    volume:'объём пирамиды', similar:'коэффициент подобия объёмы тел', surface:'развёртка площадь поверхности цилиндра'
  },
  'larichev-ii':{
    identities:'разность квадратов', line:'линейная функция прямая угловой коэффициент',
    radical:'преобразование корней', conjugate:'иррациональность знаменатель сопряжённое',
    quadratic:'дискриминант формула корней', irrational:'ОДЗ область определения посторонние корни',
    vertex:'выделение полного квадрата парабола', curve:'окружность график уравнения',
    pair:'пересечение графиков система', infinite:'сумма бесконечной геометрической прогрессии',
    interest:'сложные проценты вклад', counting:'сочетания перестановки комбинаторика',
    binomial:'бином Ньютона', complex:'мнимая единица', signs:'метод интервалов',
    remainder:'теорема Безу многочлен'
  },
  larichev:{
    letters:'выражение с переменной', values:'подстановка значения', signed:'числовая прямая знак разность',
    brackets:'минус перед скобками', identities:'квадрат суммы разность квадратов квадрат разности',
    factors:'группировка вынесение общего множителя', reduce:'ОДЗ область определения сокращение дробей',
    denominator:'ОДЗ запрет знаменатель', systems:'график точка пересечения', story:'текстовая задача две неизвестные'
  },
  pchelko:{
    'six-places':'разряды классы чисел', tare:'тара нетто брутто масса груза',
    joint:'совместная работа производительность', meeting:'встречное движение скорость сближения',
    layers:'объём кубические единицы литры', packing:'объём укладка коробок',
    river:'движение по течению и против течения', shares:'деление в данном отношении'
  },
  nikitin:{
    tape:'измерения на местности полевой циркуль', mirror:'осевая симметрия',
    bisect:'серединный перпендикуляр', bisector:'биссектриса угла',
    gauge:'рейсмас рейсмус малка параллельные прямые',
    river:'измерения на местности равенство треугольников', hinge:'параллелограмм',
    divide:'теорема Фалеса', plot:'масштаб плана', 'arc-center':'серединный перпендикуляр хорды',
    touch:'касательная касательные', shadow:'подобие треугольников визирование солнечные тени',
    slope:'тангенс', hexagon:'правильный шестиугольник'
  },
  kolmogorov:{
    parity:'чётная нечётная функция область определения', period:'период синуса',
    'sine-roots':'тригонометрические уравнения', secant:'предел наклон секущей',
    tangent:'угловой коэффициент', optimum:'максимум минимум',
    integral:'формула Ньютона Лейбница', log:'ОДЗ область определения'
  }
};
function topicAttribute(id,key){
  const words=topicsByLesson[id]?.[key];
  const part=id==='larichev'?'i':id==='larichev-ii'?'ii':'';
  return (part?` data-part="${part}"`:'')+(words?` data-topics="${escape(words)}"`:'');
}
// The six-week plans reuse existing lessons. Only their synthesis questions
// have new keys. Reordering the library must not invalidate earlier attempts.
const plans = require('../soviet-math/courses/weeks.json');
const cuts = require('./soviet-math-cuts.cjs');
const volumes = require('./soviet-math-volumes.cjs');
const coordinates = require('./soviet-math-coordinates.cjs');
const angles = require('./soviet-math-angles.cjs');
const rotation = require('./soviet-math-rotation.cjs');
const spheres = require('./soviet-math-spheres.cjs');
const polyhedra = require('./soviet-math-polyhedra.cjs');
const spacePractices = new Map([['cuts',cuts],['volumes',volumes],['coordinates',coordinates],['angles',angles],['rotation',rotation],['spheres',spheres],['polyhedra',polyhedra]]);
const bridge = require('./soviet-math-bridge.cjs');
const groups = require('../soviet-math/courses/mistakes.json');
const cases = new Map(Object.values(groups).flat().map(c=>[c.id,c.title]));
const figures = require('./soviet-math-weeks-art.cjs');
const weeklyBook='/downloads/soviet-math/MathExam-6-nedel.pdf';
const secondBook='/downloads/soviet-math/MathExam-6-nedel-2.pdf';
const continuation={arithmetic:'series',algebra:'shift',geometry:'sections'};
const subjectOf=plan=>Object.keys(continuation).find(id=>continuation[id]===plan.id)||plan.id;
const weekId=(plan,i)=>'week-'+plan.id+'-'+(i+1);
// The input is plain text. Escape first and allow one inner pair of
// parentheses, as in 9^((n − 2)/2). Keep a base and its exponent together.
function weeklyMath(value){
  return escape(value).replace(/(\d+|\(1\/4\))\^\(((?:[^()]|\([^()]*\))*)\)/g,
    '<span class="power">$1<sup>$2</sup></span>');
}
function weeklyLesson(path,index) {
  const [book,key]=path.split('/');
  const l=getLesson(book,key);
  return `<a href="${book}/#${key}" data-reading="${book}.${key}">
<small>${index+1} · ${reference(book)}</small><b>${escape(l.title)}</b>
<span>${escape(l.source)}</span><strong hidden>Пройдено ✓</strong></a>`;
}
function weeklyLinks(id,key){
  const links=[];
  for(const plan of plans)plan.weeks.forEach((week,i)=>{
    if(week.pair.includes(id+'/'+key))
      links.push(`<a href="../#${weekId(plan,i)}">${bySubject[subjectOf(plan)]}${continuation[plan.id]?'':' · вторая ступень'} · к плану на неделю ${i+1} →</a>`);
  });
  return links.join('');
}
function weeklyPlan(plan) {
  const subject=subjectOf(plan);
  const first={arithmetic:3,algebra:16,geometry:29}[subject];
  const next=continuation[plan.id];
  const finish=(next?`<a href="#plan-${next}">Ко второй ступени →</a>`:'')+'<a href="#weeks">К другим планам →</a>';
  const n=plan.weeks.length;
  return `<details class="week-plan" id="plan-${plan.id}">
<summary><span class="kicker">${bySubject[subject]}</span>
<span class="plan-title">${escape(plan.title)}</span><span class="plan-count"></span></summary>
<div class="plan-intro"><p>${escape(plan.intro)}</p>
<div class="resources"><a href="#${weekId(plan,0)}" class="button plan-next">К первой неделе →</a>
<a href="${next?weeklyBook:secondBook}#page=${first}">Тетрадь · с. ${first}–${first+12} · PDF</a></div></div>
${plan.weeks.map((week,i)=>{
  const key=weekId(plan,i);
  return `<details class="week" id="${key}">
<summary><b>Неделя ${i+1}</b><span>${escape(week.title)}</span><span class="week-state"></span></summary>
<div class="week-body">
<div class="week-pair">${week.pair.map(weeklyLesson).join('')}</div>
<p class="week-bridge">${weeklyMath(week.bridge)}</p>
<div class="week-practice"><figure>${figures[plan.id](i)}<figcaption><button type="button" class="week-zoom text-button" aria-haspopup="dialog" hidden>Увеличить схему</button></figcaption></figure>
<div><p class="week-warning" hidden>Браузер не сохраняет ответы. До перехода к уроку запиши ответ в тетради.</p>
<noscript><p>Запиши ответ в тетради и сверь с разбором.</p></noscript>
<p hidden class="format" id="format-${key}">Введи число без единиц измерения. Дробь можно записать через косую черту.</p>
${task({...week,q:week.problem,solution:week.steps.join(' ')},key,0,false)}</div></div>
<nav aria-label="Переходы по плану"><a href="#plan-${plan.id}">В начало плана ↑</a>
${i<n-1?`<a href="#${weekId(plan,i+1)}">Неделя ${i+2} →</a>`:finish}</nav>
</div></details>`;
}).join('\n')}
</details>`;
}
const pictureDialog = `<dialog class="week-picture" aria-labelledby="picture-title">
<form method="dialog"><b id="picture-title"></b><button type="submit" class="button" autofocus>Закрыть</button></form>
<p class="meta">Если схема не помещается, прокрути её в сторону.</p>
<div tabindex="0" role="region" aria-label="Увеличенная схема"></div>
</dialog>`;
function weeklySection(){
  return `<section class="info" id="weeks">
<p class="kicker">Два занятия в неделю</p>
<h2>К задаче Сканави за шесть недель</h2>
<p>Выбери предмет и ступень. Каждую неделю пройди два урока из разных книг, затем примени оба способа в одной задаче MathExam. Можно начать с любой недели.</p>
<p><a href="#weeks-1">Первая ступень</a> · Смеси, функции и окружности<br>
<a href="#weeks-2">Вторая ступень</a> · Прогрессии, замена переменной и сечения пирамиды</p>
<p class="meta">В плане отдельно отмечаются пройденные уроки и решённые задачи недели. Сайт проверяет число. Ход решения сверь с разбором. В тетради разборы даны в конце каждой части.</p>
<h3 id="weeks-1">Первая ступень</h3>
${plans.filter(plan=>continuation[plan.id]).map(weeklyPlan).join('\n')}
<h3 id="weeks-2">Вторая ступень</h3>
${plans.filter(plan=>!continuation[plan.id]).map(weeklyPlan).join('\n')}
${pictureDialog}
</section>`;
}


function finder(){
  return `<section class="info finder" id="finder" hidden aria-labelledby="finder-title">
<h2 id="finder-title">Поиск по ${ids.length} курсам и семи практикумам по стереометрии</h2>
<div class="find-tools"><label>Тема, страница или номер упражнения
<input type="search" id="find-all" placeholder="Попова, 1937, с. 3 или № 4.036"></label>
<label>Курс<select id="pick-book"><option value="">Все курсы</option>${ids.map(id=>
    `<option value="${id}">${editions[id].label} · ${reference(id)}</option>`).join('')}<option value="cuts">Сечения и расстояния · Погорелов · 1982</option><option value="volumes">Объёмы и площади поверхностей · Погорелов · 1982</option><option value="coordinates">Координаты и векторы в пространстве · Погорелов · 1982</option><option value="angles">Углы в пространстве · Погорелов · 1982</option><option value="rotation">Тела вращения · Погорелов · 1982</option><option value="spheres">Сфера и многогранники · Погорелов · 1982</option><option value="polyhedra">Призмы и пирамиды · Погорелов · 1982</option></select></label></div>
<p role="status" id="find-count" hidden></p><div class="hits" hidden>
${ids.map(id=>data[id].map(l=>`<a class="hit" data-volume="${id}"${topicAttribute(id,l.id)} data-source="${escape(l.source)}" href="${id}/#${l.id}"><b>${editions[id].label} · ${reference(id)} · ${escape(l.title)}</b><small>${escape(l.source)}</small></a>`).join('\n')).join('\n')}
${cuts.hits(escape)}
${volumes.hits(escape)}
${coordinates.hits(escape)}
${angles.hits(escape)}
${rotation.hits(escape)}
${spheres.hits(escape)}
${polyhedra.hits(escape)}
</div><button type="button" class="secondary" id="all-hits" hidden>Показать все совпадения</button></section>`;
}
const arithmeticPrint='<a href="/downloads/soviet-math/MathExam-Berezanskaya.pdf">Тетрадь · PDF, 24 с.</a>'+
  '<a href="/downloads/soviet-math/MathExam-Berezanskaya-solutions.pdf">Подсказки и решения · PDF, 29 с.</a>';
const spacePrint='<a href="/downloads/soviet-math/MathExam-Pogorelov-space.pdf">Тетрадь · PDF, 24 с.</a>'+
  '<a href="/downloads/soviet-math/MathExam-Pogorelov-space-solutions.pdf">Подсказки и решения · PDF, 29 с.</a>';
const secondPrint='<a href="/downloads/soviet-math/MathExam-Larichev-II-1953.pdf">Тетрадь · PDF, 48 с.</a>'+
  '<a href="/downloads/soviet-math/MathExam-Larichev-II-1953-solutions.pdf">Подсказки и решения · PDF, 46 с.</a>';
function shelf() {
  const card=id=>{
    const e=editions[id];
    return `<a href="${id}/" class="volume" data-book="${id}"${coauthors[id]?` data-coauthors="${coauthors[id]}"`:''} data-subject="${pairings[id]||id}" data-total="${data[id].length}" data-grades="${e.level.match(/\d+/g).join('-')}">
<div class="plate">${cover(id,ids.indexOf(id))}</div>
<div class="caption"><p class="kicker">${e.level} · ${data[id].length} уроков</p><h2>${e.label}</h2>
<p class="author">${reference(id)}</p><p>${e.topic}</p>
<span class="open">К оглавлению <span aria-hidden="true">→</span></span>
<span class="tally" hidden></span></div></a>`;
  };
  return page('',series+' · 14 курсов',
    'Четырнадцать курсов для 3–11 классов. Арифметика, алгебра, начала анализа, геометрия и задачи Сканави. 342 урока с указателями на страницы книг.',
    `<section class="intro"><div><p class="kicker">Библиотека MathExam &nbsp; / &nbsp; 3–11 классы</p>
<h1>Математика по советским учебникам</h1>
<p>Выбери учебник по предмету и классу или найди задачу по номеру. В каждом курсе есть задания для начала, пошаговые решения и проверочные работы.</p></div>
<a id="resume" class="button" hidden></a></section>
<noscript><p class="meta"><a href="#weeks">Планы на шесть недель ↓</a> · Раскрой предмет, затем выбери неделю. Задачи и разборы доступны без автоматической проверки.</p></noscript>
<div class="shelf-tools" hidden>
<div role="group" aria-label="Выбрать предмет">
<button data-show="" aria-pressed="true">Все курсы</button>${Object.entries(bySubject).map(([id,label])=>`<button data-show="${id}" aria-pressed="false">${label}</button>`).join('')}
</div>
<label class="class-choice"><span>Класс</span><select id="pick-grade"><option value="">Все классы</option>${Array.from({length:9},(_,i)=>`<option value="${i+3}">${i+3} класс</option>`).join('')}</select></label>
<div><a href="#finder">Найти номер ↓</a><a href="#weeks">План на 6 недель ↓</a></div></div>
<div class="shelf-results" hidden><span role="status" id="shelf-count"></span><button type="button" class="text-button" id="reset-shelf">Сбросить выбор</button></div>
<section class="shelf volumes" aria-label="Две части задачника Ларичева">${['larichev','larichev-ii'].map(card).join('\n')}</section>
<section class="shelf" aria-label="Четыре курса по 18 уроков">${['berezanskaya',...newest].map(card).join('\n')}</section>
<section class="shelf" aria-label="Четыре курса по 18 уроков">${[...firstEditions,'pogorelov-space'].map(card).join('\n')}</section>
<section class="shelf originals" aria-label="Основные курсы">${subjects.map(card).join('\n')}</section>
${finder()}
<section class="info" id="rotation"><h2>Тела вращения</h2>
<p>Как разрезать цилиндр, чтобы получить квадрат? На какой высоте площадь сечения конуса уменьшится вдвое? Разбери 12 задач из § 19 учебника Погорелова 1982 года. К каждой есть чертёж в три шага и три задачи для самостоятельной работы.</p>
<div class="resources"><a class="button" href="rotation/">Открыть практикум о телах вращения</a>
<a href="rotation/#axial-diagonal">От цилиндра к конусу</a><a href="rotation/#half-area">Радиус и площадь сечения</a><a href="rotation/#latitude">От параллели к двум сферам</a></div>
</section>
<section class="info" id="polyhedra"><h2>Призмы и пирамиды</h2>
<p>Какой отрезок на чертеже нужен для решения? Научись отличать ребро от высоты, диагональ грани от диагонали тела, а апофему от бокового ребра. В § 18 Погорелова на страницах 234–237 мы выбрали 12 задач. После каждого разбора реши ещё три самостоятельно.</p>
<div class="resources"><a class="button" href="polyhedra/">Открыть практикум о многогранниках</a>
<a href="polyhedra/#tilted-height">Высота призмы</a><a href="polyhedra/#box-length">Параллелепипед</a><a href="polyhedra/#equal-edges">Пирамида</a></div>
</section>
<section class="info" id="spheres"><h2>Сфера и многогранники</h2>
<p>Как восстановить центр сферы по точкам? Может ли он оказаться вне пирамиды? Выбери сечение для 12 задач из § 19 Погорелова (с. 251–252). Проверь построение по шагам и реши ещё 36 задач самостоятельно.</p>
<div class="resources"><a class="button" href="spheres/">Открыть практикум о сфере</a>
<a href="spheres/#equal-chords">Хорда и касание</a><a href="spheres/#twin-sections">Где центр сферы?</a><a href="spheres/#tetra-sphere">Призмы и пирамиды</a></div>
</section>
<section class="info" id="angles"><h2>Углы в пространстве</h2>
<p>Как узнать угол наклона лестницы к полу? Где на чертеже пирамиды виден угол между гранью и основанием? Разбери 12 задач из §§ 17–18 учебника Погорелова 1982 года. В каждом занятии есть пошаговый чертёж и три задачи для самостоятельной работы.</p>
<div class="resources"><a class="button" href="angles/">Открыть практикум об углах</a>
<a href="angles/#slope-length">Наклонная и её проекция</a><a href="angles/#perpendicular-slopes">От двух наклонных к двум плоскостям</a><a href="angles/#plane-ratio">Линейный угол и грани</a></div>
</section>
<section class="info" id="coordinates"><h2>Координаты и векторы в пространстве</h2>
<p>Как восстановить конец вектора? Как проверить по координатам, что прямые перпендикулярны? В каждом из 12 занятий сначала разбери задачу из § 17 «Геометрии» Погорелова, затем реши три новые задачи.</p>
<div class="resources"><a class="button" href="coordinates/">Открыть практикум по координатам и векторам</a>
<a href="coordinates/#axis-point">Точки и перемещения</a><a href="coordinates/#equal-vectors">Направление и длина вектора</a><a href="coordinates/#dot-zero">Угол и плоскость</a></div>
</section>
<section class="info" id="volumes"><h2>Объёмы и площади поверхностей</h2>
<p>Как узнать массу метра трубы или площадь конической крыши? Восстанови размеры по чертежу и проверь единицы ответа. В §§ 20–21 «Геометрии» Погорелова мы выбрали 12 задач для разбора. Ещё 36 задач ты решишь самостоятельно.</p>
<div class="resources"><a class="button" href="volumes/">Открыть практикум об объёмах и площадях</a>
<a href="volumes/#tank">Многогранники</a><a href="volumes/#hex-cylinder">Тела вращения</a><a href="volumes/#cylinder-net">Площади поверхностей</a></div>
</section>
<section class="info" id="cuts"><h2>Сечения и расстояния</h2>
<p>Построй сечение по шагам и проверь себя на трёх новых задачах. В практикуме разобраны ещё 12 упражнений из «Геометрии» Погорелова 1982 года.</p>
<div class="resources"><a class="button" href="cuts/">Открыть практикум по стереометрии</a>
<a href="cuts/#slab">Проекции</a><a href="cuts/#prism-altitude">Многогранники</a><a href="cuts/#cylinder-chord">Круглые тела</a></div>
<p class="meta">9–10 классы · 36 авторских задач · Задания и решения для печати</p></section>
<section class="info" id="bridge"><h2>От Ларичева к Сканави</h2>
<p>Пройди путь от простого действия к задаче вступительного уровня. В каждом занятии три задачи и ссылки на обе части Ларичева и сборник Сканави.</p>
<div class="resources"><a class="button" href="bridge/">Открыть практикум по алгебре</a>
<a href="bridge/#square">Степени и корни</a><a href="bridge/#sum">Прогрессии и выбор</a><a href="bridge/#solution">От условия к уравнению</a></div>
<p class="meta">12 занятий · 36 авторских задач · Листы для печати с отдельными решениями</p></section>
<section class="info" id="mistakes"><h2>Найди первую ошибку</h2>
<p>Проверь четыре строки чужого решения. В какой строке впервые появилась ошибка? Исправь ответ и реши новую задачу тем же способом.</p>
<div class="resources"><a class="button" href="mistakes/">Открыть практикум к Сканави</a>
<a href="mistakes/#operations">Арифметика</a><a href="mistakes/#simplify">Алгебра</a><a href="mistakes/#plane">Геометрия</a></div>
<p class="meta">18 разборов · 54 авторских задания · Сборник под редакцией М. И. Сканави, 1978 год</p></section>
${weeklySection()}
<section class="info" id="paths"><h2>От школьной темы к задаче Сканави</h2>
<p>Девять маршрутов по четыре занятия. Сначала освой приём на школьной задаче, затем попробуй применить его в сборнике. Можно начать с любого шага.</p>
<div class="paths">${trails.map(route=>trailLinks(route)).join('\n')}</div></section>
<section class="info" id="examples"><h2>Примеры, в которых можно менять данные</h2>
<p>Выбери пример. Предскажи, что произойдёт при изменении одной величины, и проверь догадку с помощью ползунка или кнопок «−» и «+».</p>
<div class="examples-grid">${ids.map(id=>`<div><h3>${editions[id].label} · ${reference(id)}</h3>
${data[id].filter(l=>labs[id+'/'+l.id]).map(l=>`<a href="${id}/#${l.id}">${escape(labs[id+'/'+l.id].title)}</a>`).join('\n')}
</div>`).join('\n')}</div></section>
<section class="info" id="offline"><h2>Для печати и занятий без интернета</h2>
<p>Скачай одну из тетрадей или весь комплект из четырнадцати курсов, девяти практикумов и 41 PDF. Чтобы заниматься без интернета, распакуй архив и открой <b>index.html</b>.</p>
<div class="resources"><a class="button" href="/downloads/soviet-math/MathExam-offline.zip?v=31" download>Скачать комплект · ZIP</a></div>
<div class="resources"><a href="/downloads/soviet-math/MathExam-Larichev-1958.pdf">Ларичев · Часть I · Задачи и решения · PDF, 46 с.</a></div>
<h3>Березанская · Арифметика · 1935</h3>
<div class="resources">${arithmeticPrint}</div>
<h3>Погорелов · Стереометрия · 1982</h3>
<div class="resources">${spacePrint}</div>
<h3>Тела вращения · Погорелов · 1982</h3>
<div class="resources"><a href="/downloads/soviet-math/MathExam-Rotation.pdf">Листы заданий · PDF, 12 с.</a>
<a href="/downloads/soviet-math/MathExam-Rotation-solutions.pdf">Решения и разбор ошибок · PDF, 12 с.</a></div>
<h3>Призмы и пирамиды · Погорелов · 1982</h3>
<div class="resources"><a href="/downloads/soviet-math/MathExam-Polyhedra.pdf">Листы заданий · PDF, 12 с.</a>
<a href="/downloads/soviet-math/MathExam-Polyhedra-solutions.pdf">Решения и разбор ошибок · PDF, 12 с.</a></div>
<h3>Сфера и многогранники · Погорелов · 1982</h3>
<div class="resources"><a href="/downloads/soviet-math/MathExam-Spheres.pdf">Листы заданий · PDF, 12 с.</a>
<a href="/downloads/soviet-math/MathExam-Spheres-solutions.pdf">Решения и разбор ошибок · PDF, 12 с.</a></div>
<h3>Углы в пространстве · Погорелов · 1982</h3>
<div class="resources"><a href="/downloads/soviet-math/MathExam-Angles.pdf">Листы заданий · PDF, 12 с.</a>
<a href="/downloads/soviet-math/MathExam-Angles-solutions.pdf">Решения и разбор ошибок · PDF, 12 с.</a></div>
<h3>Координаты и векторы в пространстве · Погорелов · 1982</h3>
<div class="resources"><a href="/downloads/soviet-math/MathExam-Coordinates.pdf">Листы заданий · PDF, 12 с.</a>
<a href="/downloads/soviet-math/MathExam-Coordinates-solutions.pdf">Решения и разбор ошибок · PDF, 12 с.</a></div>
<h3>Объёмы и площади поверхностей · Погорелов · 1982</h3>
<div class="resources"><a href="/downloads/soviet-math/MathExam-Volumes.pdf">Листы заданий · PDF, 12 с.</a>
<a href="/downloads/soviet-math/MathExam-Volumes-solutions.pdf">Решения и разбор ошибок · PDF, 12 с.</a></div>
<h3>Сечения и расстояния · Погорелов · 1982</h3>
<div class="resources"><a href="/downloads/soviet-math/MathExam-Cuts.pdf">Листы заданий · PDF, 12 с.</a>
<a href="/downloads/soviet-math/MathExam-Cuts-solutions.pdf">Решения и разбор ошибок · PDF, 12 с.</a></div>
<h3>Ларичев · Часть II · 1953</h3>
<div class="resources">${secondPrint}</div>
<h3>От Ларичева к Сканави</h3>
<div class="resources"><a href="/downloads/soviet-math/MathExam-Bridge.pdf">Задания · PDF, 12 с.</a>
<a href="/downloads/soviet-math/MathExam-Bridge-solutions.pdf">Решения и разбор ошибок · PDF, 12 с.</a></div>
<h3>Для других курсов</h3>
<div class="resources"><a href="/downloads/soviet-math/MathExam-journal-252.pdf">Журнал по десяти книгам · 252 урока и 42 проверочные работы · PDF, 44 с.</a></div>
<p class="meta">Выбери книгу на первом листе. Нажми на название урока, чтобы открыть его на сайте. Отметки можно вести на бумаге или в своей копии PDF. Результаты с сайта в журнал не переносятся.</p>
<div class="resources"><a href="${weeklyBook}">К Сканави за шесть недель · первая ступень · PDF</a>
<a href="${secondBook}">К Сканави за шесть недель · вторая ступень · PDF</a></div>
<h3>Пчёлко и Поляк, Никитин, Колмогоров и соавторы</h3>
<div class="resources"><a href="/downloads/soviet-math/MathExam-54-uroka.pdf">Книга занятий и решений · PDF</a>
<a href="/downloads/soviet-math/MathExam-1964-1967-1987.pdf">Планы и проверочные работы · PDF</a></div>
<h3>Сборник Сканави</h3>
<p>В указателе найди страницу условия и страницу ответа. Нажми на тему, чтобы открыть соответствующий урок.</p>
<div class="resources"><a href="/downloads/soviet-math/MathExam-Skanavi-1978.pdf">Указатель 36 задач · PDF</a>
<a href="/downloads/soviet-math/MathExam-Skanavi-practice.pdf">Найди первую ошибку · 18 разборов · PDF</a></div>
<p>В архив также входят тетрадь по учебникам Поповой, Макарычева и Погорелова, планы и разборы для четырёх первых курсов по 36 уроков, листы с рисунками и тетрадь «Шесть маршрутов к задачам Сканави».</p>
</section>
<section class="info"><h2>Как работать с книгой</h2>
<p>В оглавлении каждого курса есть указатели на конкретное издание. Найди параграф или номер, прочитай задание и запиши решение в тетради. Объяснения и тренировочные задачи подготовлены для MathExam. Их можно проходить и без книги.</p>
<p>Выбери короткий курс из 18 уроков или пройди две ступени по 18 уроков. Класс на обложке указан по программе соответствующих лет. В конце некоторых занятий есть переход к той же теме у другого автора. Раздел «С чего начать» поможет выбрать тему. После каждых шести уроков — проверочная работа. Прогресс сохраняется в этом браузере.</p>
<details><summary>Какие издания выбраны</summary><ol>${ids.map(id=>`<li><a href="${id}/">${editions[id].author}</a>. ${editions[id].book}</li>`).join('')}</ol></details></section>`);
}
function task(item,lesson,index,review,caption,figure='') {
  const {q,a,hint,wrong,feedback,solution}=item;
  for(const value of [q,a,hint,wrong,feedback,solution]) {
    if(typeof value!=='string' || !value.trim()) throw Error(lesson+' / '+index+' missing content');
  }
  const id = lesson+'-'+index;
  const formula = item.steps ? weeklyMath : escape;
  const label = caption || (item.steps?'Задача недели':review ? 'Задача '+(index+1) : ['Потренируйся','Реши самостоятельно','Примени в новой ситуации'][index]);
  return `<section class="task" data-key="${id}"${item.reduced?' data-reduced':''} data-answer="${escape(a)}" data-wrong="${escape(wrong)}">
<h3>${item.steps?'':`<span>${index+1}</span> `}${label}</h3>
<p id="q-${id}">${formula(q)}</p>${figure}
<form hidden><label for="a-${id}">Ответ</label>
<div class="input-row"><input id="a-${id}" type="text" maxlength="48" autocomplete="off" spellcheck="false" aria-describedby="q-${id} format-${lesson} f-${id}"><button class="button">Проверить</button></div></form>
<p class="feedback" role="status" tabindex="-1" id="f-${id}"></p>
<p class="specific" hidden>${formula(feedback)}</p>
<details class="hint"><summary>Подсказка</summary><p>${formula(hint)}</p></details>
<details class="answer"><summary>Разбор решения</summary>${item.steps?
  `<ol>${item.steps.map(step=>`<li>${weeklyMath(step)}</li>`).join('')}</ol><p>${weeklyMath(item.why)}</p>`:
  `<p>${escape(solution)}</p>`}</details>
${review?`<a class="repeat" href="#${item.retry}">Повторить тему →</a>`:''}
</section>`;
}
function exampleModel(id,l){
  const key=id+'/'+l.id;
  const model=labs[key];
  if(!model)return '';
  const {value,image,note}=draw(model,model.at);
  return `<details class="explore" open data-model="${key}">
<summary>Исследуй пример · ${escape(model.title)}</summary>
<div class="model-body">
<div><p id="ask-${l.id}">${escape(model.prompt)}</p>
<div class="model-controls" hidden>
<div class="row"><label for="move-${l.id}">${escape(model.label)}</label><b class="model-value">${escape(value)}</b></div>
<div class="model-track">
<button type="button" class="one-less secondary" aria-label="На один шаг меньше">−</button>
<input id="move-${l.id}" aria-describedby="ask-${l.id}" type="range" min="${model.min}" max="${model.max}" value="${model.at}" step="1">
<button type="button" class="one-more secondary" aria-label="На один шаг больше">+</button>
</div><button type="button" class="text-button model-reset">Вернуть начальное значение</button>
</div></div>
<div><div class="model-art">${image}</div>
<p class="model-note" aria-live="polite" aria-atomic="true">${escape(note)}</p></div>
<details class="model-reason"><summary>Проверить наблюдение</summary><p>${escape(model.why)}</p></details>
</div></details>`;
}
function lessonPanel(id,l,i,panels) {
  const e = editions[id];
  const review = !!l.review;
  const next = panels[i+1], back=panels[i-1];
  const more = prerequisites[id+'/'+l.id];
  const repeat = more && getLesson(...more);
  const related = trails.filter(t=>t.slice(2).includes(id+'/'+l.id));
  const before = more ? `<a href="../${more[0]}/#${repeat.id}">Вспомнить · ${repeat.title}</a>` : '';
  const source = review ? 'Авторская работа MathExam · '+l.unit : escape(l.source);
  return `<article class="lesson" id="${l.id}" aria-labelledby="heading-${l.id}">
<nav class="crumbs" aria-label="Навигация по книге"><a href="#program">← Оглавление</a><span>${e.label} &nbsp; / &nbsp; ${l.position}</span></nav>
<h2 id="heading-${l.id}" tabindex="-1">${escape(l.title)}</h2>
<p class="source">${source}</p>
${review ? `<p>Реши три задачи в тетради. Подсказки и разборы отмечаются отдельно. После проверки можно вернуться к нужному уроку.</p>` :
`<div class="study">
<section class="concept">
<p class="kicker">Главная мысль</p><p>${escape(l.theory)}</p>
${l.bookTask?`<details class="book-task"><summary>${id==='skanavi'?'Подсказка к номеру в сборнике':'Задание по книге'}</summary><p>${escape(l.bookTask)}</p></details>${l.bookSteps?`<details class="book-task proof"><summary>${['geometry','pogorelov','popova','nikitin'].includes(id)?'Сверить рассуждение по книге':id==='skanavi'?'Сверить решение номера из сборника':'Сверить решение упражнения'}</summary><ol>${l.bookSteps.map(s=>`<li>${escape(s)}</li>`).join('')}</ol></details>`:''}`:''}
${['pogorelov-space','berezanskaya'].includes(id)?`<figure class="case-figure">${l.diagram}<figcaption>Схема к примеру · <button class="week-zoom text-button" type="button" aria-haspopup="dialog" hidden>Увеличить схему</button></figcaption></figure>`:l.diagram?`<figure>${l.initialDiagram||l.diagram}<figcaption>К примеру · схема</figcaption></figure>`:''}
</section>
<section class="example"><p class="kicker">Пример с решением</p>
<p><strong>${escape(l.example)}</strong></p>
<ol>${l.steps.map(s=>`<li>${escape(s)}</li>`).join('')}</ol>
${l.initialDiagram?`<figure>${l.diagram}<figcaption>После доказательства</figcaption></figure>`:''}<p class="why">${escape(l.why)}</p></section>
</div>
${exampleModel(id,l)}`}
<section class="practice" aria-label="Задачи">
<div class="row"><h2>${review?'Проверочная работа':'Три задачи для тебя'}</h2><span class="score" aria-live="polite"></span></div>
<p class="format" id="format-${l.id}" hidden>Введи число без единиц измерения. ${l.tasks.some(t=>t.reduced)?'Если требуется несократимая дробь, сократи её и запиши через косую черту, например 3/4.':'Можно записать дробь, например 3/4, или десятичное число 0,75.'}</p>
<div class="tasks">${l.tasks.map((item,j)=>task(item,l.id,j,review)).join('\n')}</div>
</section>
${review?`<section class="reason"><h3>Объясни в тетради</h3><p>${escape(l.argument[0])}</p>
<details><summary>Сравнить рассуждения</summary><p>${escape(l.argument[1])}</p></details></section>`:''}
${related.length?`<section class="related"><h3>Маршрут по книгам</h3>${related.map(t=>trailLinks(t,id+'/'+l.id)).join('')}</section>`:''}
${extensionLink(id,l.id)}<div class="resources">${id==='skanavi' && cases.has(l.id)?`<a href="../mistakes/#${l.id}">Найди первую ошибку · ${escape(cases.get(l.id))}</a>`:''}${bridge.related(id,l.id,escape)}${Array.from(spacePractices.values(),practice=>practice.related(id,l.id,escape)).join('')}${weeklyLinks(id,l.id)}${companion(id,l.id)}${before}${l.drill?`<a href="/soviet-math/#${l.drill}">Дополнительный тренажёр и видео →</a>`:''}
<button type="button" class="print" hidden>Распечатать занятие</button></div>
<nav class="pager" aria-label="Соседние занятия">
<a href="#${back?back.id:'program'}">← ${back?back.position:'Оглавление'}</a>
${next?`<a class="button" href="#${next.id}">${next.review?'К проверочной работе':next.position} →</a>`:
`<a class="button" href="../">К выбору книги →</a>`}</nav>
</article>`;
}
function placement(id){
  const tasks=starters[id];
  if(tasks.length!==unitsIn(id))throw Error('Expected one starting question per unit in '+id);
  const list=tasks.map(({lesson,q,a,hint,wrong,feedback,solution},i)=>{
    const l=getLesson(id,lesson);
    if(!data[id].slice(6*i,6*i+6).includes(l))throw Error('Check start lesson '+lesson);
    return `<section class="try" data-answer="${escape(a)}" data-wrong="${escape(wrong)}"${i?' hidden':''}>
<p class="kicker">Задача ${i+1} из ${tasks.length} · ${escape(l.unit)}</p>
<p class="prompt" id="start-q-${i}" tabindex="-1">${escape(q)}</p>
<form><label for="start-a-${i}">Ответ без единиц измерения</label>
<div class="input-row"><input type="text" id="start-a-${i}" aria-describedby="start-q-${i} start-result-${i}" maxlength="48" autocomplete="off" spellcheck="false">
<button class="button">Проверить</button><button type="button" class="text-button omit">Пока не знаю</button></div></form>
<p class="feedback" tabindex="-1" role="status" id="start-result-${i}"></p><p class="specific" hidden>${escape(feedback)}</p>
<details class="tip"><summary>Подсказка</summary><p>${escape(hint)}</p></details>
<div class="explain" hidden><p>${escape(solution)}</p><a href="#${lesson}">Урок ${data[id].indexOf(l)+1} · ${escape(l.title)}</a><small>${escape(l.source)}</small>
<button type="button" class="secondary next">${i<tasks.length-1?'Следующая задача →':'Получить рекомендации →'}</button></div>
</section>`;
  });
  return `<details class="placement" hidden>
<summary>С чего начать <span>· ${tasks.length===3?'3 короткие задачи':'6 коротких задач'}</span></summary>
<p class="meta">Проверь по одному навыку из каждой части. В конце появятся ссылки на уроки. Ответы не влияют на прогресс курса и хранятся только до перезагрузки страницы.</p>
${list.join('\n')}
<div class="advice" hidden><h2 tabindex="-1"></h2><p></p><ol></ol><a class="last-check" href="#check-${tasks.length}" hidden>К последней проверочной работе →</a>
<button type="button" class="text-button restart">Пройти ещё раз</button></div>
</details>`;
}
function course(id) {
  const e=editions[id];
  const panels=[],units=[];
  const count=unitsIn(id), short=count===3;
  const summary=short?'18 уроков · 3 проверочные работы':'36 уроков · 6 проверочных работ';
  if(data[id].length!==6*count || data.checks[id].length!==count || data.arguments[id].length!==count || directions[id].length!==count)throw Error('Incomplete course '+id);
  for(let i=0;i<count;i++){
    const group=data[id].slice(6*i,6*i+6).map((l,j)=>({...l,position:'Урок '+(6*i+j+1), num:number(6*i+j+1)}));
    const unit=group[0].unit;
    if(group.some(l=>!l.source||!l.bookTask||l.bookSteps?.length!==3||!l.theory||!l.example||!l.why||l.tasks.length!==3||l.steps.length<2||l.unit!==unit))throw Error('Check unit '+unit);
    const test={id:'check-'+(i+1),review:true,unit,position:'Проверочная '+(i+1),title:directions[id][i],argument:data.arguments[id][i],tasks:data.checks[id][i]};
    if(test.tasks.some(t=>!group.find(l=>l.id===t.retry)))throw Error('Missing return link for '+unit);
    group.push(test);
    panels.push(...group);
    units.push(`<section class="unit">
<p class="kicker">${id==='larichev-ii'?'Раздел':'Часть'} ${i+1}</p><h2>${escape(unit)}</h2>
${group.map(l=>`<a${topicAttribute(id,l.id)} data-source="${l.review?'':escape(l.source)}" class="toc-link${labs[id+'/'+l.id]?' with-model':''}${l.review?' review':''}" href="#${l.id}"><span class="n">${l.num||'✎'}</span><span>${l.review?l.position:escape(l.title)}<small>${l.review?escape(l.title):escape(l.source)}</small>${labs[id+'/'+l.id]?'<small class="model-mark">Интерактивный пример</small>':''}</span></a>`).join('\n')}
</section>`);
  }
  const stages=short?[['Основной курс','После каждых шести занятий проверь себя']]:[['Базовый курс','Освой основные способы решения'],['Практикум','Примени знакомые способы в новых условиях']];
  const title = id==='berezanskaya'?'Арифметика · Березанская · курс к сборнику задач 1935 года':id==='larichev-ii'?'Алгебра · Ларичев · часть II · курс к сборнику задач 1953 года':id==='larichev'?'Алгебра · Ларичев · курс к сборнику задач 1958 года':id==='skanavi'?'Сканави · курс к сборнику конкурсных задач 1978 года':e.label+' · '+e.author+' · курс к учебнику'+(short?' '+e.year+' года':'');
  const desc = `${e.level}. ${e.topic} ${summary}.`;
  return page(id,title,desc,`<section id="program">
<div class="book-intro">${cover(id,ids.indexOf(id))}<div>
<p class="kicker">${e.level} &nbsp; / &nbsp; ${e.author}${short?' · '+e.year:''}</p>
<h1 tabindex="-1">${e.label}</h1>
<p class="edition">${e.book}</p><p>${e.guide}</p>
<div class="actions"><a class="button" id="start" href="#${panels[0].id}">Начать курс →</a>${short?'<a class="secondary" href="#base">К программе</a>':'<a class="secondary" href="#advanced">К практикуму</a>'}
${e.links.map(([title,url])=>`<a href="${url}" target="_blank" rel="noopener noreferrer">${title} ↗</a>`).join('')}</div></div></div>
${id==='pogorelov'?'<div class="resources print-links"><a href="../pogorelov-space/">Продолжить · Стереометрия · 9–10 классы →</a></div>':''}
${id==='berezanskaya'?`<div class="resources print-links">${arithmeticPrint}</div>`:''}${id==='pogorelov-space'?`<div class="resources print-links">${spacePrint}<a href="../cuts/">Сечения и расстояния · 12 новых разборов →</a><a href="../volumes/">Объёмы и площади поверхностей · 12 разборов →</a><a href="../coordinates/">Координаты и векторы в пространстве · 12 разборов →</a><a href="../angles/">Углы в пространстве · 12 разборов →</a><a href="../rotation/">Тела вращения · 12 разборов →</a><a href="../spheres/">Сфера и многогранники · 12 разборов →</a><a href="../polyhedra/">Призмы и пирамиды · 12 разборов →</a><a href="../pogorelov/">К планиметрии · 6–8 классы</a></div>`:''}
${id==='larichev-ii'?`<div class="resources print-links">${secondPrint}<a href="../larichev/">К части I · 1958</a></div>`:''}
${id==='larichev'?'<div class="resources print-links"><a href="../larichev-ii/">Продолжить · Часть II · 8–10 классы →</a><a href="/downloads/soviet-math/MathExam-Larichev-1958.pdf">Тетрадь с решениями · PDF, 46 с.</a></div>':newest.includes(id)?`<div class="resources print-links"><a href="/downloads/soviet-math/MathExam-54-uroka.pdf#page=${1+newest.indexOf(id)*37}">Занятия и решения · PDF</a><a href="/downloads/soviet-math/MathExam-1964-1967-1987.pdf#page=${6+newest.indexOf(id)*3}">План курса и проверочные · PDF</a></div>`:id==='skanavi'?'<div class="resources print-links"><a href="/downloads/soviet-math/MathExam-Skanavi-1978.pdf">Страницы условий и ответов к 36 задачам · PDF</a></div>':''}
${id==='skanavi'?'<div class="resources print-links"><a href="../mistakes/">Найди первую ошибку · 18 разборов к сборнику</a></div>':''}${placement(id)}
<div class="overview"><div><h2>Программа курса</h2>
<p class="meta">${summary}</p>
<progress aria-label="Пройдено занятий" max="${panels.length}" value="0" hidden></progress><p id="progress" hidden></p></div>
<div hidden class="filter find-tools"><label>Тема, ${['geometry','popova','pogorelov','nikitin'].includes(id)?'пункт':'номер'} или страница
<input id="search" type="search" autocomplete="off" placeholder="${id==='skanavi'?'Например, № 6.005':id==='algebra'?'Часть II № 103':'Название или с. '+data[id][0].source.match(/(?:^|\s)с\. (\d+)/)[1]}"></label>
<label>Показать<select id="filter-kind">
<option value="all">Все занятия</option>${short?'<option value="lessons">Уроки</option>':'<option value="base">Базовый курс</option><option value="advanced">Практикум</option>'}
<option value="checks">Проверочные</option><option value="models">С интерактивным примером</option><option value="started">Начатые</option><option value="todo">Непройденные</option><option value="repeat">На повторение</option>
</select></label></div></div>
<div class="review-panel" id="revisit" hidden><p role="status"></p><button type="button" id="again" class="secondary">Повторить задачи</button></div>
<div id="matches" hidden><span role="status"></span> <button class="text-button" type="button" id="clear-search">Сбросить фильтры</button></div>
${stages.map(([name,note],s)=>`<section class="stage" id="${s?'advanced':'base'}" aria-labelledby="stage-${s}">
<div class="stage-heading"><div><p class="kicker">${short?'':'Ступень '+(s+1)+' · '}Уроки ${s?19:1}–${s?36:18}</p><h2 id="stage-${s}" tabindex="-1">${name}</h2></div><p class="meta">${note}</p></div>
<div class="units">${units.slice(3*s,3*s+3).join('\n')}</div></section>`).join('\n')}
<section class="info"><h2>Как заниматься</h2><p>Курс охватывает выбранные разделы книги. Ссылки на главы и страницы относятся к указанному изданию. Порядок занятий подобран для постепенного усложнения. Примеры и задания для ввода ответа составлены для MathExam.</p>
<p>Урок считается пройденным, когда решены все три задачи. Отдельно отмечены решения без помощи с первой попытки. Если ответ получился после ошибки или с подсказкой, попробуй задачу ещё раз из раздела повторения. Первая попытка останется в статистике. Записи хранятся в этом браузере.</p>
<div class="resources"><a href="${e.before[0]}">Повторить · ${e.before[1]}</a><a href="../${e.next}/">${id==='skanavi'?'К основам':'Следующий курс'} · ${editions[e.next].label} · ${reference(e.next)} →</a></div></section></section>
<noscript><p>Можно читать уроки и открывать решения. Чтобы менять данные на рисунках, проверять ввод и сохранять прогресс, включи JavaScript.</p></noscript>
${panels.map((l,i)=>lessonPanel(id,l,i,panels)).join('\n')}${['pogorelov-space','berezanskaya'].includes(id)?pictureDialog:''}`);
}
function workshop(){
  return bridge.render({page,task,escape,getLesson,pictureDialog});
}
function mistakes(){
  return require('./soviet-math-mistakes.cjs').render(groups,{
    page,task,escape,reference,getLesson,cover,editions,pictureDialog
  });
}
if (require.main===module) for (const id of ['',...ids,'mistakes','bridge',...spacePractices.keys()]) {
  const dir=path.join(root,id);
  const html=spacePractices.has(id)?spacePractices.get(id).render({page,task,escape,getLesson,pictureDialog,spacePractices}):id==='bridge'?workshop():id==='mistakes'?mistakes():id?course(id):shelf();
  const file=path.join(dir,'index.html');
  if(process.argv.includes('--check')) {
    if(fs.readFileSync(file,'utf8')!==html)throw Error('Stale '+id+'/index.html');
  } else {
    fs.mkdirSync(dir,{recursive:true});
    fs.writeFileSync(file,html);
  }
}
module.exports={data,editions,course,shelf,directions,trails,starters,plans,mistakes,workshop};
