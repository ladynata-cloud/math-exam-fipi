'use strict';
// Standalone, offline. Use the public API on the same browser/server data.
const nav = require('../assets/assistant/navigator-data.js');

function checkDiscovery(api) {
  const lessons = new Map(api.catalogue.map(row => [row.id, row.url]));
  const urls = new Set(lessons.values());
  let checks = 0, journeys = 0;
  function check(condition, name) {
    if (!condition) throw Error('Navigator: ' + name);
    checks++;
  }
  check(lessons.size === api.catalogue.length, 'duplicate destination id');
  check(urls.size === api.catalogue.length, 'duplicate destination URL');
  const special=['vilenkin5','vilenkin6-topics','makarychev9','vpr-g5','vpr-g6','vpr-g7','vpr-g7u','vpr-g8','vpr-g8u','vpr-g10'];
  for (const [id,path] of lessons) {
    const u=new URL(path,'https://mathexam.space');
    check(api.publicGradeRoute(u.pathname,u.search)===special.includes(id),'query policy '+id);
    for(const extra of ['&room=abc','&learning=1','&embed=1','&board=1','&preview=1','&route=g5','&t=1']){
      check(!api.publicGradeRoute(u.pathname,u.search+extra),'unexpected parameter '+id);
    }
  }
  function turn(q, pathname = '/', last) {
    const r = api.respond({ text:q, pathname, dialog:last?.dialog,
      difficultyCount:last?.difficultyCount, referralShown:last?.referralShown });
    check(typeof r.text === 'string' && r.text.trim().length, 'empty guidance for ' + q);
    check(r.links.length <= 3 && (!r.actions || r.actions.length <= 3), 'limit ' + q);
    check(new Set(r.links.map(item => item.url)).size === r.links.length, 'repeated URL ' + q);
    check(r.links.every(item => urls.has(item.url)), 'unlisted URL ' + q);
    return r;
  }
  const first = (text, id) => {
    let r;
    for (const t of text.split(' → ')) r = turn(t, '/', r);
    const expected = lessons.get(id);
    check(expected && r.links[0]?.url === expected, text + ' should start with ' + id + ', got ' + r.links[0]?.url);
    journeys++;
  };
  for (const grade of [5,6]) for (const part of [1,2]) {
    const id=part===2?'edition-v'+grade+'-year':grade===5?'vilenkin5-part1':'vilenkin6-textbook';
    const exercise='№ '+(3-part);
    for(const label of [part+'-я часть',part+' часть',part===2?'вторая часть':'первая часть',
                      part===2?'II часть':'I часть','ч. '+part,'часть № '+part]){
      first('Виленкин '+grade+' '+label+' '+exercise,id);
      first('Виленкин '+grade+' '+exercise+' '+label,id);
    }
  }
  for (const row of api.catalogue.filter(row=>row.id.startsWith('web-'))) first(row.title,row.id);
  for (const text of ['как отправить файл учителю','отправить ученику файл с домашним заданием','передать файл с результатами ученика в нейросеть']) {
    const found = turn(text);
    check(!found.links.some(link=>link.url.startsWith('/pedagogam/deepseek/')),text);
  }
  for (const row of api.catalogue.filter(row=>row.id.startsWith('desk-'))) first(row.title,row.id);
  for (const [query,goal] of [
    ['попробовать веб-кодинг','desk-code'],['поменять подсказку','desk-code'],
    ['пятиминутка на проценты','desk-procenty'],['ученик путает скидку и цену','desk-procenty'],
    ['показать на доске обыкновенные дроби','desk-drobi'],
    ['как помочь ученику при делении','desk-delenie'],['ученик пропускает ноль в частном','desk-delenie'],
    ['мини-урок про линейные уравнения','desk-uravneniya'],
    ['показать классу угол между сторонами','desk-treugolniki'],
    ['дать работу классу','teacher-materials'],
    ['я ученица путаю скидку и цену','percent-discount'],
    ['я — ученик, я путаю скидку и цену','percent-discount'],
    ['я ученица 6 класса путаю дроби','ordinary-topic'],
    ['показать классу первый признак подобия треугольников','similarity'],
    ['первый признак подобия','similarity'],
    ['пятиминутка на деление десятичных дробей','decimal-divide'],
    ['пятиминутка по делению с остатком','division-remainder'],
    ['ученик ошибся в делении дробей','ordinary-topic'],
    ['пятиминутка про сложные проценты','ege-profile-finance'],
    ['как создать тренажёр на десятичные дроби','web-first'],
    ['моя ученица путает дроби','desk-drobi'],
    ['мини-урок про системы линейных уравнений','linear-systems']
  ]) first(query,goal);
  for (const text of ['я ученик путаю скидку и цену','ошибся в делении','десятичные дроби','дайте мне урок по квадратным уравнениям']) {
    check(!turn(text).links[0]?.url.includes('/pedagogam/#materialy'),text);
  }
  for(const q of ['Я учитель. Что здесь есть для меня?', 'чем может быть полезен сайт учителю','что на сайте для преподавателя','помощь учителю'])first(q,'teachers');
  first('я ищу готовые тренажёры для учителя','web-samples');
  first('хочу научиться создавать свои задания','desk-code');
  for (const path of ['/pedagogam/','/pedagogam/deepseek/']) {
    const welcome=api.welcome(path);
    check(welcome.links.some(row=>row.url===lessons.get('desk-code')),'editor in teacher welcome');
    check(welcome.actions.length===3,'three teacher routes');
    for(const [n,key] of ['teacher-materials','board','desk-code'].entries()) {
      const answer=turn(welcome.actions[n].text,path);
      check(answer.links[0]?.url===lessons.get(key),'teacher welcome '+key);
    }
    check(turn('Чем мне поможет этот сайт?',path).links[0]?.url===lessons.get('teacher-materials'),'how can this site help a teacher');
  }
  for (const [key,queries] of Object.entries({
    "sheet-percent": [
      "Я педагог, не нужен тренажер по процентам, дайте лист",
      "Лист по процентам вместо интерактивного тренажёра для учителя",
      "Я учитель, лист на проценты без тренажера",
      "Я учитель. Нужен вариант на проценты, а не тренажёр",
      "Мне нужен тренажер на проценты для печати",
      "Тренажер на проценты на бумаге"
    ],
    "percent-intro": [
      "Я учитель хочу интерактивный тренажёр по процентам без печати",
      "Я педагог нужен тренажёр по процентам без принтера",
      "Тренажёр по процентам не для печати",
      "Я учитель, не рабочий лист, а тренажер по процентам"
    ],
    "teachers": [
      "Я учитель математики, с чего мне начать?"
    ],
    "web-first": [
      "Я учитель, как делать классные тренажёры для учеников",
      "Я учитель, хочу сделать интерактивный тренажёр по процентам"
    ]
  })) for (const query of queries) first(query,key);
  for (const [key,queries] of Object.entries({
    'percent-intro':['я учитель, хочу самый новый тренажёр по процентам','я учитель, нужен тренажер по процентам для 6 класса'],
    'percent-discount':['учитель, хочу тренажер по скидкам'],
    'percent-vilenkin':['я учитель, тренажер на проценты по Виленкину 6'],
    'sheet-percent':['учитель тренажёр по процентам для печати'],
    teachers:['как сайт поможет мне как учителю','я учитель по математике, с чего начать?','что вы можете предложить учителю'],
    'web-samples':['шаблоны тренажёров'],
    'web-first':['как делать классные тренажеры для учеников','научите меня делать свои тренажёры'],
    foundations:['с чего начать']
  })) for (const query of queries) first(query,key);
  for(const [path,query,id] of [
    ['/pedagogam/','С чего начать?','teacher-materials'],
    ['/pedagogam/','Зачем мне этот сайт?','teacher-materials'],
    ['/pedagogam/','Я хочу научиться писать код','webcoding'],
    ['/pedagogam/deepseek/','С чего начать?','web-first']
  ])check(turn(query,path).links[0]?.url===lessons.get(id),query+' on '+path);
  for (const q of ['Сколько процентов листа закрашено?','Как вычислить процент закрашенной части листа','Какой процент листа остался пустым?']) first(q,'percent-compare');
  for (const q of ['я ученик как найти процент от листа','найди 20 процентов от листа']) first(q,'percent-part');
  for (const q of ['Тренажёр на проценты, лист не нужен','закрасить лист на 40 процентов','Я учитель. Тренажёр по процентам, лист мне не нужен']) first(q,'percent-intro');
  for (const q of ['лист на проценты','лист по процентам','дайте лист с задачами на проценты']) first(q,'sheet-percent');
  const paths = ['/', '/trainers/', '/foundations/', '/geometry-course/', '/ege-baza/', '/ege-profil/',
    '/oge/', '/school/peterson6/', '/trainers/oge-course/'];
  const goal = ['/trainers/prosto-procenty-6.html','/learning/grade6-percent-proportions/index.html',
    '/trainers/percent-proportion-word-problems-6.html'];
  const questions = ['проценты','проценты 6 класс','проценты без входа','покажите последние тренажёры по теме проценты',
    'ПРОЦЕНТЫ!','Нужен бесплатный тренажер по процентам','мне нужны проценты','задачи 6 класса на проценты',
    'упражнения 6 класс на проценты','ищу занятия на проценты','процнты'];
  for (const path of paths) for (const q of questions) {
    const res = turn(q, path);
    check(res.curated && res.kind === 'percentages', 'use current browser catalogue for ' + q + ' on ' + path);
    check(JSON.stringify(res.links.map(row => row.url)) === JSON.stringify(goal), 'three lessons for ' + q + ' on ' + path);
    check(res.dialog.percentTopic === true, 'missing follow-up for ' + q);
    check(res.actions?.length === 3, 'three quick choices for ' + q);
    journeys++;
  }
  for (const path of paths) for (const grade of [7,8,9,10,11]) {
    const q = 'упражнения ' + grade + ' класс на проценты';
    const reply = turn(q, path);
    const pathsForOlder = ['percent-change','catalog-trainers-oge-basics-percentages-percent-final-checkpoint','percent-words'];
    check(JSON.stringify(reply.links.map(row => row.url)) === JSON.stringify(pathsForOlder.map(id=>lessons.get(id))), q);
    check(reply.dialog.percentTopic && reply.actions.length===3 && reply.curated && reply.kind==='percentages',q);
    journeys++;
  }
  const expected = {
    'geometry-grade7':['геометрия 7 класс','7 класс геометрия','7 кл. геометрия'],
    'geometry-first':['с чего начать геометрию'],
    'atlas-area-triangle':['площадь треугольника'],
    'atlas-right-triangle':['прямоугольный треугольник'],
    'vieta':['теорема Виета'],
    'catalog-geometry-course-trainers-ch2-p1-t2-overlay-sas':['первый признак равенства треугольников'],
    'catalog-geometry-course-trainers-ch2-p3-t1-overlay-asa':['второй признак равенства треугольников'],
    'catalog-geometry-course-trainers-ch2-p4-t1-overlay-sss':['третий признак равенства треугольников'],
    'atlas-parallelogram':['параллелограмм 8 класс'],
    'atlas-trapezoid':['средняя линия трапеции'],
    'atlas-area-trapezoid':['площадь трапеции'],
    'atlas-area-parallelogram':['площадь параллелограмма'],
    'equation-brackets':['уравнения со скобками 7 класс'],
    'equation-fractions':['уравнения с дробями'],
    'equation-rational':['уравнения с переменной в знаменателе'],
    'equation-both':['уравнения с неизвестным с двух сторон'],
    'equation-identity':['сколько корней у уравнения'],
    'equation-quadratic':['хочу решать квадратные уравнения'],
    'catalog-school-makarychev8-topics-koren-iz-kvadrata':['корень из квадрата'],
    'percent-intro': ['Что такое 1%?', 'просто проценты','проценты с шоколадкой', 'Проценты → А есть попроще?', 'Проценты → 6 класс'],
    'percent-guided': ['Проценты и пропорции','проценты по шагам','проценты → через пропорцию'],
    'percent-words': ['Составить пропорцию по задаче на проценты','как составить пропорцию','Текстовые задачи на проценты'],
    'percent-solo': ['Проценты → самостоятельно','Проценты → А дальше?', 'Проценты → контрольная работа',
      'Проценты → самостоятельная работа','Я учитель, нужна работа на проценты, не PDF'],
    'percent-pick': ['Три типа задач на проценты'],
    'percent-part': ['20 % от 80', 'задача 15% от 800', 'процент от целого', 'Как найти 10 процентов от 90?', 'Не понимаю, как найти 20% от 80'],
    'percent-compare': ['Число по его проценту','Проценты → Найти целое','Задачи на проценты в 5 классе','45 это 15% от какого числа','Сколько процентов составляет 45 от 90?'],
    'percent-change': ['На сколько процентов выросла цена?', 'увеличение цены на 20%','наценка 30%'],
    'percent-discount': ['Скидка в 25%','Проценты → Скидки и цены'],
    percentages:['Все разделы по процентам','Проценты → ещё'],
    'percent-oge-course':['ОГЭ проценты','проценты → А для ОГЭ?'],
    'percent-base-15':['ЕГЭ база проценты','Проценты ЕГЭ → база','ЕГЭ база номер 15'],
    'ege-profile-applied':['Проценты на профильном ЕГЭ','ЕГЭ профиль проценты в растворе'],
    'ege-profile-finance':['Проценты по кредиту','Профильный ЕГЭ проценты по вкладу'],
    'vpr-g6':['ВПР 6 класс проценты'],
    'percent-vilenkin':['Проценты Виленкин 6 класс','проценты → Виленкин'],
    'percent-peterson':['Петерсон 6 проценты','проценты → Петерсон'],
    'proportion-step':['Пропорция', 'пропорции 6 класс'],
    'sheet-percent':['Проценты → учителю','мне нужен рабочий лист по процентам','Проценты → для печати'],
    'arithmetic-count':['математика 3 класс'],
    'arzhenikov':['Аржеников'], 'arzhenikov-map':['Город маленьких дел'],
    'fraction-studio':['Мастерская дробей','Половина и треть'],
    'negative-steps':['Отрицательные числа сложение и вычитание'],
    'motion-river':['Задачи на движение по реке'], motion:['Задачи на движение 6 класс'],
    'decimal-place':['Разряды чисел'], units:['Километры и метры'],
    discriminant:['Дискриминант','8 класс дискриминант'],
    'like-terms':['Приведение подобных слагаемых'], 'fraction-domain':['Сокращение алгебраических дробей','Сокращение дробей 8 класс','рациональные дроби 8 класс'],
    'square-roots':['Квадратные корни, 8 класс'], squares:['Пифагор 8 класс','таблица квадратов'],
    'linear-lab':['Линейные уравнения'], 'linear-systems':['Система уравнений'],
    'linear-inequality':['Линейные неравенства'], 'quadratic-inequality':['квадратные неравенства'],
    'triangle-sum':['Сумма углов треугольника 7 класс'], 'geometry-angles':['углы 7 класс'],
    'triangle-isosceles':['Равнобедренный треугольник'], 'cube-section':['сечение куба'], stereo:['геометрия 10'],
    'college-logs':['логарифмы в колледже'], 'college-vectors':['векторы в колледже'],
    'college-stereo':['стереометрия для колледжа'], 'college-functions':['графики функций колледж'],
    'graph-lab':['Рисую график'], 'derivative-lab':['Производная'], 'probability-lab':['Вероятность'],
    'edition-list':['Никольский 11 класс 2011 §3','Мерзляк 7 2019 Поляков','Мерзляк 9 углублённый Поляков','Мерзляк Поляков 2022 алгебра','Мерзляк 2019 проценты','Рубин 8 класс','Мордкович 10'],
    'edition-m8-2013':['Макарычев 8 класс 2013'],
    'edition-merz8':['Алгебра Мерзляк 8 оглавление'],
    'edition-mz8p12':['Алгебра Мерзляк 8 §12','Мерзляк 8 класс с. 94'],
    'edition-t7':['Тюрин 8 класс'],'edition-t10':['Тюрин 11 класс'],
    'vilenkin5-part1':['Виленкин 5 ч. 1','Виленкин 5 часть I','Виленкин 5 часть № 1','Виленкин 5 1-я часть','Виленкин 5 часть 1 № 2'],
    'edition-v5-year':['Виленкин 5 обе части','Виленкин 5 ч. № 2','Виленкин 5 класс вторая часть'],
    'edition-v6-year':['Виленкин 6 часть 2','Виленкин 6 обе части','Виленкин 6 ч. 2','Виленкин 6 ч2','Виленкин 6 часть № 2','Виленкин 6 2-я ч.','Виленкин 6 часть вторая','Учебник 6 класс Виленкин часть II'],
    'edition-v5-pack':['Виленкин 5 53 яблока'],'edition-v6-price':['Виленкин 6 два изменения цены'],
    'statistics':['Тюрин','статистика'], 'random-variable':['Случайная величина'],
    'merzlyak8-algebra':['Алгебра Мерзляк 8 класс самопроверка'], 'merzlyak9-algebra':['Мерзляк 9 алгебра 2014','Мерзляк алгебра 9 2014'],
    'edition-mz8':['Алгебра Мерзляк 8 класс','Мерзляк алгебра 8'], 'edition-mz9':['Мерзляк 9 алгебра'],
    'edition-mz7':['Мерзляк 7 алгебра 2022'], 'edition-n11':['Никольский 11 класс','Никольский алгебра 11','Никольский 11 класс задача 14.3'],
    'edition-n11p40':['Никольский 11 класс площадь криволинейной трапеции'],
    'edition-n11p44':['Никольский 11 класс пункт 6.7 площадь'],
    'edition-mz9p24':['Мерзляк 9 геометрическая прогрессия'],
    'merzlyak':['Мерзляк 8 ромб','Мерзляк 8 четырёхугольники','Мерзляк 7 углы','Мерзляк 7 биссектриса','Мерзляк 9 векторы'],
    'edition-mz5p37':['Мерзляк 5 проценты'], 'edition-mz6p21':['проценты Мерзляк 6','Мерзляк 6 страница 127'],
    'edition-mz9p15':['Мерзляк 9 класс проценты'],
    'makarychev9-2017':['Макарычев 9 класс 2017'], muravin:['Муравин 7 класс'], nelin:['Нелин 10 класс'],
    'space-14':['ЕГЭ профиль №14'], 'numbers-19':['ЕГЭ профиль 19'], logs:['ЕГЭ база задание 16','Логарифмы'],
    'logs-base-18':['ЕГЭ база задание 18 логарифмы'],
    contact:['Хочу на индивидуальные занятия по процентам'],
    cabinet:['Проценты → Где мой кабинет?'],
    'division-stepwise':['Проценты → Деление уголком'],
    'ordinary-topic':['Не проценты, а дроби']
  };
  for (const [id, prompts] of Object.entries(expected)) for (const q of prompts) first(q, id);
  for (const [idx, id] of ['percent-solo','percent-discount','percent-compare'].entries()) {
    const start = turn('Проценты');
    const r = turn(start.actions[idx].text, '/', start);
    check(r.links[0]?.url === lessons.get(id), 'quick choice ' + id);
  }
  const hidden = turn('мой PIN 1234 проценты', '/', turn('проценты'));
  check(hidden.kind === 'privacy' && !hidden.dialog?.percentTopic && !hidden.text.includes('1234'), 'privacy first');
  check(!turn('Геометрия', '/', turn('проценты')).dialog.percentTopic, 'forgot old topic');
  check(!turn('не нужны проценты').links.some(link => /percent|procent/.test(link.url)), 'refused topic');
  first('проценты 8 кл.', 'percent-change');
  first('8кл проценты', 'percent-change');
  first('впр 7кл. базовый', 'vpr-g7');
  const teaching = {
    'graph-lab':['Изменение графика функции тренажёр'],
    'percent-change':['Тренажёр на изменение цены в процентах','на сколько процентов изменилась цена есть тренажёр','тренажёр на изменение величины в процентах'],
    python:['тренажёр по программированию на Python'],
    'teachers':['Учителям','я учитель','я учитель математики','я учитель, что у вас есть?','я педагог','я репетитор','подготовить урок'],
    'webcoding':['вебкодинг','вайбкодинг','DeepSeek','педагогический веб-кодинг'],
    'web-first':['создать свой тренажёр','сделать тренажёр без регистрации','хочу научиться делать тренажеры'],
    'web-adapt':['шаблон тренажёра по процентам','изменить готовый тренажёр','скачать HTML'],
    'sheet-fractions':['материалы к уроку по дробям','подготовить урок о дробях'],
    'sheet-linear':['подготовить урок по линейным уравнениям'],
    'sheet-triangles':['план урока о треугольниках 7 класс'],
    'linear-lab':['подготовиться к уроку по линейным уравнениям'],
    'web-save':['как сохранить файл с тренажёром','как сохранить HTML от DeepSeek','как открыть HTML в браузере','как запустить файл хтмл'],
    'web-source':['как передать файл в нейросеть','как передать нейросети код','как передать код в DeepSeek','как прикрепить HTML к запросу','как загрузить файл в дипсик','TXT вместо HTML'],
    'web-share':['как отправить файл ученику','как передать ученику готовый тренажёр','отправить ученикам тренажер','как дать ребёнку мой тренажер','как поделиться HTML с учениками'],
    'web-check':['как проверить тренажёр перед уроком'],
    'web-example':['Мастерская подсказок'],
    'web-method':['методика','что такое педагогический вебкодинг'],
    'web-samples':['50 тренажёров'],
    'web-prompt':['промпты','промт для нейросети'],
    'teacher-works':['контрольные работы','я педагог хочу контрольную'],
    'teacher-percents':['контрольная по процентам'],
    'sheet-percent':['подготовить урок по процентам','подготовить урок в 6 классе на тему проценты','учитель проценты','карточки по процентам','скачать тренажер по процентам для печати'],
    'teacher-invite':['хочу провести групповой урок','я педагог, проведу групповой урок'],
    'board':['создать урок','как учителю провести урок','доска для урока','для меня и ученика нужна доска'],
    'ege-base-teacher':['учителю ЕГЭ база'],
    'contact':['нужен учитель','Когда проводятся групповые занятия?','Вы проводите групповые занятия?','хочу заниматься в группе','хочу записаться на групповой урок','хочу заниматься с преподавателем'],
    'ordinary-topic':['готовлюсь к уроку по дробям','как дать ученику тренажёр по дробям','сын не может сделать тренажер по дробям','не хочу заниматься с преподавателем, хочу дроби'],
    'percent-solo':['Я ученик, завтра контрольная по процентам, помогите','Хочу подготовиться к контрольной по процентам'],
    'percent-intro':['я учитель, подготовить урок по процентам онлайн','подготовиться к уроку по процентам','учитель сказал подготовиться к уроку по процентам','как отправить ученику тренажёр по процентам','как подготовить урок по процентам без печати','Как сделать задание в тренажёре по процентам?','Я учусь в 6 классе учитель задал проценты','Я не учитель, хочу проценты']
  };
  for(const [id, phrases] of Object.entries(teaching)) for(const q of phrases) {
    first(q,id);
    const reply=turn(q,'/pedagogam/');
    check(reply.links[0]?.url===lessons.get(id), q+' from teachers page');
  }
  const pinned = ['first-point','percent-route','percent-oge','ratios-vilenkin','like-terms-train','geometry-first','transversal','sections','parameters-18'];
  for (const id of new Set(Object.keys(expected).concat(pinned))) {
    const entry = api.catalogue.find(row => row.id === id);
    if (entry && entry.title.length >= 20 && !['contact','cabinet','percentages'].includes(id)) first(entry.title, id);
  }
  console.log('Navigator discovery OK, ' + journeys + ' journeys, ' + checks + ' assertions.');
}

checkDiscovery(nav);