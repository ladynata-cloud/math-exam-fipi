(function(root){
 'use strict';
 const esc=s=>String(s||'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const experiments={
  'root-square':'Сравни √(x²) и x для отрицательного, положительного числа и нуля. Посмотри, как каждый результат связан с расстоянием до нуля.',
  numbers:'Поменяй точное и приближённое значения местами. Предскажи, что случится с абсолютной и относительной погрешностью. Сравни расчёт с расстоянием на модели.',
  graph:'Измени только один коэффициент, остальные оставь прежними. Сначала предскажи движение графика; затем сравни формулу, таблицу и рисунок. Проверь также a=0 и запрещённый аргумент.',
  signs:'Сначала предскажи знак на каждом промежутке и выбери границы. Затем открой пробные точки. Объясни, почему нуль знаменателя нельзя включать даже при нестрогом знаке.',
  systems:'Сначала выбери точку и предскажи, выполнит ли она все условия. Проверь каждое условие отдельно, затем точку на границе. Нарисованная область подсказывает, подстановка доказывает.',
  sequence:'Измени только разность или знаменатель. Предскажи следующие два члена и знаки, затем проверь на модели. Сравни прибавление одного числа с умножением; проверь q=0, 1 и −1.'
 };
 // The final question has its own next action. Earlier steps already have
 // answers in the pupil's work, so use them instead of asking for them again.
 function finalAction(t){
  const d=t.data;
  switch(d.key){
   case 'root-square':return 'Найди неотрицательное число, квадрат которого равен '+d.a*d.a+'.';
   case 'root-simplify':return 'Сравни коэффициенты при √'+d.rad+'. Какой знак стоит между двумя корнями?';
   case 'powers':return 'Возведи '+d.a+' в степень с найденным суммарным показателем.';
   case 'root-compare':return 'Сопоставь полученные квадраты. Сохраняется ли порядок для двух положительных чисел?';
   case 'negative-compare':return 'Отрази оба положительных числа относительно нуля. Какое из полученных чисел левее?';
   case 'bounds':return 'Нужны основания двух соседних квадратов. Запиши их по возрастанию.';
   case 'absolute-error':return 'Запиши найденное число сотых в единицах исходной величины.';
   case 'rounding':return 'Оставь два знака после запятой. Используй своё решение о том, менять ли сотые.';
   case 'relative-error':return 'Доля ошибки уже найдена. Сколько сотых в этой доле?';
   case 'standard-form':return 'Посчитай нули после единицы в полученной степени десяти.';
   case 'scale-ratio':return 'Умножь отношение коэффициентов на десять в степени, равной разности показателей.';
   case 'time-units':return 'Скорость дана в км/ч. Подставь найденное время в часах в формулу пути.';
   case 'price-change':return 'Примени множитель снижения к цене после роста. Какая цена стала новыми 100%?';
   case 'weighted-mixture':return 'Раздели массу чистого вещества на массу всей смеси. Переведи долю в проценты.';
   case 'joint-work':case 'work-equation':return 'Умножь своё время на общую долю работы за час. Должна получиться одна работа.';
   case 'error-bound':return 'Отложи допустимую погрешность в обе стороны от '+d.a+'. Начни с нижней границы.';
   case 'pi-approx':return 'Умножь погрешность π на коэффициент при π из формулы длины окружности.';
   case 'precision-choice':return 'Выбери наименьшее число знаков, при котором половина единицы последнего разряда ещё не превышает допуск.';
   case 'even-odd':return 'Подставь −x во всю формулу. Сравни результат сначала с f(x), затем с −f(x).';
   case 'symmetry-value':return 'Примени правило для '+(d.odd?'нечётной':'чётной')+' функции к известному значению f('+d.a+').';
   case 'symmetric-domain':return 'Проверка формулы x² работает только на симметричной области. Проверь отражение правого конца.';
   case 'domain':return 'В ответе нужна граница A. Проверь её подстановкой в выражение под корнем.';
   case 'read-graph':return 'Прибавь к найденному произведению свободный член со своим знаком.';
   case 'inverse':return 'Умножь предложенное y на аргумент. Получается ли '+d.k+'?';
   case 'parabola-value':return 'Умножь квадрат аргумента на коэффициент '+d.aa+'. Проверь знак результата.';
   case 'parabola-coefficient':return 'Раздели ординату данной точки на квадрат её абсциссы.';
   case 'parabola-range':return 'Сравни высоту при x = 0 с высотами по обе стороны вершины.';
   case 'shift-vertex':case 'quadratic-vertex':return 'Подставь абсциссу вершины в формулу. Первым запиши x, вторым полученное значение y.';
   case 'shift-points':return 'Проверь перенос по каждой оси отдельно. Что меняется при движении вправо, а что при движении вниз?';
   case 'shift-zero':return 'Какие два противоположных значения может принимать скобка с известным квадратом?';
   case 'complete-square':return 'Раскрой свой квадрат и прибавь q. Сверь коэффициент при x и свободный член.';
   case 'quadratic-intersections':case 'zero-product':return 'Приравняй к нулю каждый множитель по отдельности. Какие значения x получились?';
   case 'rational-shift':return 'Сначала укажи нуль знаменателя. Затем посмотри, к чему близко y при очень большом x.';
   case 'rational-point':return 'Подели числитель на значение скобки. Какое число нужно прибавить к дроби?';
   case 'hole':return 'Подставь запрещённое x в формулу прямой после сокращения. Это даст высоту выколотой точки.';
   case 'discriminant':return 'Проверь количество корней по знаку D. Если D неотрицателен, проверь найденные числа подстановкой.';
   case 'biquadratic':case 'substitution':return 'Вернись от каждого значения t к исходной переменной. Проверь оба знака квадратного корня.';
   case 'rational-domain':return 'В список входят все нули обоих исходных знаменателей.';
   case 'rational-solve':return 'Проверь решение линейного уравнения по списку запрещённых значений.';
   case 'extraneous':return 'Сравни найденный кандидат с нулём исходного знаменателя. Сколько допустимых корней осталось?';
   case 'motion-equation':return 'Вычти из времени более долгой поездки время более быстрой.';
   case 'rectangle-equation':return 'Проверь каждый корень по смыслу задачи. Может ли ширина быть отрицательной?';
   case 'quadratic-sign':return 'Выбери промежутки с отрицательным произведением. Проверь, допускает ли строгое неравенство нуль.';
   case 'double-root':return 'Рассмотри отдельно точку, где квадрат равен нулю, и все остальные точки. Сверь обе группы со знаком '+d.op+'.';
   case 'no-roots-sign':return 'Сравни минимум левой части с нулём. По какую сторону от нуля лежат все значения?';
   case 'interval-product':return 'Иди по промежуткам справа налево. Меняй знак при каждом простом корне, отмечай положительные участки.';
   case 'interval-rational':return 'Сравни знаки числителя и знаменателя на каждом промежутке. Отдельно проверь обе границы.';
   case 'interval-even':return 'Отметь отдельно нуль квадрата. Какой множитель определяет знак в остальных точках?';
   case 'grouping':return 'К корням разности квадратов добавь нуль линейного множителя. Удали повторения.';
   case 'reciprocal-equation':return 'Для каждого ненулевого кандидата сложи его с обратным числом и сравни с правой частью.';
   case 'point-check':return 'Сравни обе вычисленные части равенства. Выполняется ли оно?';
   case 'circle-graph':return 'Обнули обе скобки для координат центра. Справа стоит квадрат радиуса.';
   case 'graph-intercept':return 'Занули y и найди x. Затем занули x и найди y.';
   case 'system-substitute':return 'Для каждого найденного x вычисли y по линейному уравнению. Запиши пары.';
   case 'system-sum-product':return 'Останутся ли сумма и произведение теми же после перестановки координат?';
   case 'system-circle':return 'Для каждого x запиши пару с заданной ординатой. Проверь сумму квадратов.';
   case 'linear-system-count':return 'Сопоставь наклоны и свободные члены. Прямые совпадают, параллельны или пересекаются в одной точке?';
   case 'linear-system-solve':return 'Подставь найденный x в первое уравнение. Проверь второе уравнение с полученной парой.';
   case 'linear-parameter':return 'Подбери k так, чтобы прямые были параллельны и различны.';
   case 'rectangle-system':return 'Сверь сумму сторон с полупериметром, а произведение с площадью. Большую сторону запиши первой.';
   case 'two-numbers':case 'symmetric-system':return 'Составь квадратное уравнение по сумме и произведению. Начни ответ с меньшего числа.';
   case 'river-system':return 'Раздели сумму скоростей пополам. Что даёт половина их разности?';
   case 'halfplane':case 'disk':case 'parabola-region':return 'Сравни обе части после подстановки координат. Учти, разрешено ли равенство.';
   case 'intersection-regions':return 'Подставь точку сразу во все неравенства. Достаточно ли выполнения только одного из них?';
   case 'integer-region':return 'Сложи числа допустимых значений y от x = 0 до x = '+d.limit+'.';
   case 'bounded-maximum':return 'Сравни значения выражения в вершинах допустимого треугольника.';
   case 'difference-squares-system':return 'Используй найденные сумму и разность. Сложение даст удвоенное первое число.';
   case 'system-zero-factor':return 'Для каждого знака x перебери оба знака y. Проверь суммы квадратов.';
   case 'sequence-formula':return 'Вычти из полученного произведения постоянное число из формулы.';
   case 'sequence-recursion':return 'Примени правило перехода по одному разу для каждого шага от первого члена до нужного.';
   case 'sequence-membership':return 'Проверь, получился ли положительный целый номер. Подставь его в формулу.';
   case 'arithmetic-term':return 'Прибавь суммарное изменение к первому члену. Сохрани знак разности.';
   case 'arithmetic-difference':return 'Раздели изменение значений на число переходов. Соблюдай одинаковый порядок вычитания.';
   case 'arithmetic-index':return 'Сосчитай члены вместе с первым. Чем их количество отличается от числа переходов?';
   case 'arithmetic-sum':case 'arithmetic-slice':case 'arithmetic-story':return 'Умножь среднее арифметическое крайних слагаемых на число слагаемых.';
   case 'geometric-term':return 'Умножь первый член на найденную степень q. Проверь число переходов.';
   case 'geometric-ratio':return 'Умножь последний известный член на отношение соседних членов.';
   case 'geometric-decay':return 'Примени общий множитель всех шагов к начальному количеству.';
   case 'geometric-sum':return 'Умножь первый член на разность qⁿ − 1 и раздели на q − 1. Проверь знаки.';
   case 'geometric-one':return 'Сколько раз повторяется первое слагаемое при q = 1?';
   case 'geometric-alternating':return 'Сложи соседние члены парами. Учти, остался ли член без пары.';
   case 'induction-base':return 'Сложи нечётные числа до найденного последнего слагаемого. Сравни с квадратом номера.';
   case 'induction-step':return 'Найди разность между квадратом следующего номера и квадратом текущего.';
   case 'induction-apply':return 'Из суммы до верхней границы вычти сумму пропущенных в начале чисел.';
   default:return t.steps.at(-1).prompt;
  }
 }
 function finalHints(t){
  let verify;
  if(t.answerFormat==='m9-pairs')verify='Проверь каждую пару в обоих уравнениях. Одна и та же пара засчитывается только один раз.';
  else if(t.answerFormat==='m9-set')verify='Подставь одну точку из каждого промежутка. Затем подставь сами границы.';
  else if(t.answerFormat==='unordered')verify='Проверь каждый кандидат по условию. Все ли возможные случаи учтены?';
  else if(Array.isArray(t.answer))verify='Сверь порядок величин с вопросом. Раздели числа точкой с запятой.';
  else verify='Проверь последний расчёт. '+t.steps.at(-1).prompt;
  return [finalAction(t),verify];
 }
 function feedback(session,value,M){
  const t=session.task,d=t.data;
  if(session.mode==='learn'&&session.step<t.steps.length){
   const part=t.steps[session.step];
   if(d.key==='price-change'&&session.step===0&&M.equal(value,d.price*d.p/100))return 'Это прибавка в рублях. Что нужно сделать с начальной ценой '+d.price+' руб.?';
   if(d.key==='price-change'&&session.step===1&&M.equal(value,M.q(d.p,100)))return 'Это доля скидки. Какую долю цены покупатель заплатит?';
   return part.why;
  }
  const is=x=>M.equal(value,x),fallback=finalAction(t);
  if(d.key==='price-change'){
   if(is(d.price))return 'Получилась исходная цена. Сравни, от какой суммы считались '+d.p+'% при повышении и при снижении.';
   if(is(t.steps[0].answer))return 'Ты нашёл цену после повышения. Найди скидку от этой новой суммы и вычти её.';
  }
  if(d.key==='weighted-mixture'&&d.m1!==d.m2&&is((d.p1+d.p2)/2))return 'Это среднее двух процентов при равных массах. Здесь массы '+d.m1+' и '+d.m2+' г. Сколько граммов вещества в каждой порции?';
  if(d.key==='motion-equation'&&(is(t.steps[0].answer)||is(t.steps[1].answer)))return 'Это время одной поездки. '+fallback;
  if(d.key==='relative-error'&&is(t.steps[0].answer))return 'Получилась доля. Как перейти от неё к процентам?';
  if(d.key==='time-units'&&is(d.speed*d.minutes))return 'Скорость указана за час, а время в минутах. Вырази '+d.minutes+' минут в часах.';
  if(d.key==='absolute-error'&&M.parse(value)?.n<0)return 'Погрешность измеряет расстояние между двумя числами. Проверь знак разности.';
  if(d.key==='powers'&&is(d.c))return 'Это суммарный показатель степени. '+fallback;
  if(d.key==='root-square'&&is(d.a*d.a))return 'Получилось число под знаком корня. '+fallback;
  if(d.key==='arithmetic-term'&&is(d.first+d.index*d.diff))return 'Получился следующий член. Сколько переходов нужно от первого члена до члена с номером '+d.index+'?';
  if(d.key==='arithmetic-index'&&is(d.index-1))return 'Это число переходов. С какого номера начинается последовательность?';
  if(d.key==='geometric-term'&&is(d.first*d.ratio**d.index))return 'Получился следующий член. Сколько раз нужно умножить первый член на q?';
  if(d.key==='geometric-decay'&&d.steps>1&&is(d.first*(1-d.steps/2)))return 'Половина отсчитывается от оставшегося количества. Выпиши, сколько было после каждого шага.';
  if(d.key==='rectangle-equation'&&is(-d.length))return 'Это корень уравнения. Может ли ширина прямоугольника иметь такое значение?';
  if(d.key==='rational-solve'&&(is(d.a)||is(-d.b)))return 'Подставь своё число в оба знаменателя до преобразований. Один из них обращается в нуль.';
  if(t.answerFormat==='m9-set'){
   // Membership via the existing exact interval parser, including singleton sets.
   if(String(value).length>1980)return fallback;
   const contains=x=>root.WorkshopM9Math.acceptsSet(value,String(value)+'∪{'+x+'}',M);
   if(d.key==='interval-rational'&&contains(d.lo))return 'Ты включил точку x = '+d.lo+'. Подставь её в исходный знаменатель. Можно ли выполнить деление?';
   if(d.key==='interval-rational'&&!contains(d.hi))return 'Проверь нуль числителя. Чему равна дробь в этой точке и допускается ли равенство?';
   if(d.key==='interval-even'&&!contains(d.lo))return 'Проверь отдельно нуль квадрата. Знак вокруг него не меняется. Что происходит в самой точке?';
   if(d.key==='quadratic-sign'&&(contains(d.lo)||contains(d.hi)))return 'В ответ вошёл нуль произведения. Проверь, допускает ли знак < равенство.';
   if(d.key==='interval-product'&&d.r.some(contains))return 'Подставь включённые границы в произведение. Строгий знак требует положительного результата.';
  }
  if(t.answerFormat==='m9-pairs'){
   const pairs=Array.from(String(value).matchAll(/\(([^();]+);([^();]+)\)/g),m=>m[1]+';'+m[2]);
   const seen=new Set();
   for(const pair of pairs){
    const index=t.answer.findIndex(answer=>M.equal(pair,answer));
    if(index<0)return 'Подставь пару ('+pair+') по очереди в оба уравнения. Проверь порядок координат и знаки.';
    if(seen.has(index))return 'Одна и та же точка записана дважды. '+fallback;
    seen.add(index);
   }
   if(pairs.length)return 'Записанные пары подходят. Остались ещё решения. '+fallback;
  }else if(Array.isArray(t.answer)){
   const parts=String(value).split(';');
   if(t.answerFormat==='unordered'){
    const seen=new Set();
    for(const part of parts){
     const index=t.answer.findIndex(answer=>M.equal(part,answer));
     if(index<0)return fallback;
     if(seen.has(index))return 'Две записи обозначают одно и то же число. Перечисли разные значения.';
     seen.add(index);
    }
    if(parts.length)return 'Записанные значения подходят. Проверь, все ли случаи разобраны. '+fallback;
   }
   if(d.key==='circle-graph'&&M.equal(parts[2],d.a*d.a))return 'Третье число — квадрат радиуса. Как найти сам радиус?';
   if(t.answer.length===2&&M.equal(parts[0],t.answer[1])&&M.equal(parts[1],t.answer[0]))return 'Числа подходят в обратном порядке. Сверь, что нужно записать первым.';
   if(M.equal(parts[0],t.answer[0]))return 'Первое число подходит. '+fallback;
  }
  return fallback;
 }
 function answerNote(target,task){
  if(task&&!task.steps.includes(target)){
   const special={discriminant:'Запиши корни через точку с запятой. Если корней нет, напиши «нет».','double-root':'Введи число, «нет» или «все».','linear-system-count':'Введи число или слово «бесконечно».'};
   if(special[task.data.key])return special[task.data.key];
  }
  if(target.answerFormat==='m9-set'||target.answerFormat==='m9-pairs'||target.answerFormat==='unordered')return '';
  if(Array.isArray(target.answer))return 'Введи '+target.answer.length+(target.answer.length<5?' числа':' чисел')+' в порядке вопроса через точку с запятой.';
  if(/^(да|нет)$/i.test(target.answer)&&/да или нет/i.test(target.prompt))return 'Напиши «да» или «нет».';
  if(/^[<>]$/.test(target.answer))return 'Введи один знак сравнения.';
  return '';
 }
 function readable(value,target,M,task){
  const s=String(value).trim();if(!s)return false;
  // These prompts allow both words and numbers, whatever variant was drawn.
  if(task&&!task.steps.includes(target)){
   const key=task.data.key;
   if(key==='discriminant')return /^нет$/i.test(s)||s.split(';').every(v=>M.parse(v));
   if(key==='linear-system-count')return /^бесконечно$/i.test(s)||!!M.parse(s);
   if(key==='double-root')return /^(нет|все)$/i.test(s)||!!M.parse(s);
  }
  if(target.answerFormat==='m9-set')return root.WorkshopM9Math.acceptsSet(s,s,M);
  if(target.answerFormat==='m9-pairs'){const re=/\(\s*([^();]+)\s*;\s*([^();]+)\s*\)/g,parts=[...s.matchAll(re)];return parts.length>0&&!s.replace(re,'').replace(/[;\s,]/g,'')&&parts.every(p=>M.parse(p[1])&&M.parse(p[2]));}
  if(target.answerFormat==='prime-factors')return s.split(/\s*[·×*]\s*/).every(v=>/^\d+$/.test(v));
  if(Array.isArray(target.answer)){
   const parts=s.split(';');
   return (target.answerFormat==='unordered'||parts.length===target.answer.length)&&parts.every(v=>M.parse(v));
  }
  if(/^(да|нет)$/i.test(target.answer)&&/да или нет/i.test(target.prompt))return /^(да|нет)$/i.test(s);
  if(/^[<>]$/.test(target.answer))return /^[<>=]$/.test(s);
  if(typeof target.answer==='number'||target.answer&&typeof target.answer==='object'||typeof target.answer==='string'&&M.parse(target.answer))return !!M.parse(s);
  return true;
 }
 function render(lesson,task,draft){
  const inquiry=draft.inquiry||{};
  return '<section class="panel m9-inquiry"><p class="eyebrow">Короткий цикл · 10–15 минут</p><h2>Предскажи → проверь → объясни</h2><label for="m9-prediction">'+esc(lesson.reflect[0])+'</label><textarea id="m9-prediction" maxlength="2000" rows="2" placeholder="Сначала запиши своё предположение">'+esc(inquiry.prediction)+'</textarea><details><summary>Небольшой опыт в лаборатории</summary><p>'+esc(experiments[task.model.key]||experiments[task.model.family])+'</p><p class="tiny">Лаборатория — отдельный опыт; её параметры не заменяют условие задачи.</p></details><label for="m9-explanation">Что подтвердилось? Запиши проверку или контрпример.</label><textarea id="m9-explanation" maxlength="2000" rows="2" placeholder="Например: подставил значение, сравнил стороны…">'+esc(inquiry.explanation)+'</textarea><p class="tiny">Записи сохраняются для обсуждения. Текст объяснения автоматически не оценивается; верный итог сам по себе не подтверждает ход рассуждения.</p></section>';
 }
 function checkpoint(state,session,now){
  if(!session||!session.task.m9Full||session.diagnostic)return;
  state.m9Drafts=state.m9Drafts||{};
  const old=state.m9Drafts[session.id];if(old&&(old.seed!==session.seed||old.mode!==session.mode)&&(old.input||old.attempt||old.inquiry?.prediction||old.inquiry?.explanation)){state.m9History=state.m9History||[];state.m9History.push(JSON.parse(JSON.stringify(old)));if(state.m9History.length>30)state.m9History.shift();}
  state.m9Drafts[session.id]={skill:session.id,mode:session.mode,seed:session.seed,prompt:session.task.prompt,step:session.step,attempt:session.attempt,assisted:session.assisted,exposed:session.exposed,correct:session.correct,input:session.savedInput||'',message:session.message||'',checkIndex:session.checkIndex||0,hintLevels:session.hintLevels||{},inquiry:session.inquiry||{},answers:session.answers||[],attemptLog:session.attemptLog||[],firstAttempt:session.firstAttempt||null,modelState:session.modelState||null,time:now};
 }
 function restore(state,id,M){
  const d=state.m9Drafts&&state.m9Drafts[id];if(!d)return null;
  const task=M.generate(id,d.seed);if(task.prompt!==d.prompt||d.step>task.steps.length)return null;
  const target=d.mode==='learn'?(task.steps[d.step]||task):task;
  return {id,mode:d.mode,seed:d.seed,task,step:d.step,attempt:d.attempt,assisted:d.assisted,exposed:d.exposed,correct:d.correct&&M.accepts(d.input,target),savedInput:d.input,message:d.message,claimAnswered:false,diagnostic:null,checkIndex:d.checkIndex,hintLevels:d.hintLevels,inquiry:d.inquiry,answers:d.answers,attemptLog:d.attemptLog,firstAttempt:d.firstAttempt,modelState:d.modelState};
 }
 // Only change the question on the page. Existing notebooks identify a variant
 // by the generator's original prompt, which must survive notation changes.
 function questionText(t){
  const digits=(n,glyphs)=>Array.from(String(n),c=>glyphs[Number(c)]).join('');
  const exp=n=>digits(n,'⁰¹²³⁴⁵⁶⁷⁸⁹');
  const {a,b,c,key}=t.data;
  switch(key){
   case 'powers':return 'Вычисли '+a+'⁻'+exp(b)+' · '+a+exp(b+c)+'.';
   case 'scale-ratio':return t.prompt.replace(/10\^(\d+)/g,(_,n)=>'10'+exp(n));
   case 'sequence-formula':case 'sequence-recursion':case 'arithmetic-term':
   case 'arithmetic-difference':case 'arithmetic-slice':case 'geometric-term':
    return t.prompt.replace(/([ab])(\d+)/g,(_,letter,n)=>letter+digits(n,'₀₁₂₃₄₅₆₇₈₉'));
   case 'geometric-decay':return t.prompt.replace('после 1 шагов','после одного шага');
   case 'arithmetic-story':return t.prompt.replace(/за ([234]) недель/, 'за $1 недели');
   case 'read-graph':case 'complete-square':case 'quadratic-vertex':
   case 'discriminant':case 'system-substitute':
    return t.prompt.replace(/(^|[^0-9])1x/g,'$1x').replace(/\+0x/g,'').replace(/\+0(?![0-9])/g,'').replace('y=0x','y=0');
   default:return t.prompt;
  }
 }
 function bind(main,lesson,session,save,M,answerText){
  const panel=main.querySelector('#task-panel'),head=main.querySelector('.lesson-head');
  // Keep the course return and mode choice above the problem. Secondary actions
  // follow the task, so the pupil sees the question and answer on a narrow screen.
  main.dataset.m9Lesson='true';
  if(panel&&head){
   head.after(panel);
   const utility=main.ownerDocument.createElement('div');utility.className='row m9-lesson-tools';
   const modes=head.querySelector('[data-cmd="mode"]')?.parentElement;
   if(modes){modes.classList.add('m9-mode-controls');for(const button of modes.querySelectorAll('[data-cmd="mode"]')){const full=button.textContent,short={learn:'Разбор',practice:'Практика',check:'Самому'}[button.dataset.value]||full;button.setAttribute('aria-label',short===full?full:short+' — '+full.toLowerCase());button.title=full;button.textContent=short;}const board=modes.querySelector('a[href*="trainer-board.html?trainer="]');if(board)utility.append(board);}
   const jumps=head.querySelector('.lesson-jumps');if(jumps)utility.append(jumps);
   if(utility.childNodes.length)panel.after(utility);
   const back=head.querySelector('a[href="#course/makarychev9"]');if(back){back.title=back.textContent;back.textContent='← Макарычев 9';}
   const eyebrow=head.querySelector('.eyebrow');if(eyebrow){eyebrow.classList.remove('section');eyebrow.textContent=({learn:'Разбираемся',practice:'Тренировка',check:'Самостоятельная проверка',review:'Повторение',diagnostic:'Диагностика'}[session.mode]||'Занятие')+' · пункт '+lesson.point;}
  }
  const theory=main.querySelector('.v6-theory');if(theory){const details=main.ownerDocument.createElement('details');details.className='panel';details.innerHTML='<summary>Коротко о главном и разобранный пример</summary>';theory.before(details);details.append(theory);}
  if(session.mode==='learn'){
   const model=main.querySelector('#model');if(model){model.insertAdjacentHTML('beforebegin',render(lesson,session.task,session));const details=main.ownerDocument.createElement('details');details.className='panel m9-model-details';details.innerHTML='<summary>Исследовать на модели</summary>';model.before(details);details.append(model);}
   const modelDetails=main.querySelector('.m9-model-details');if(modelDetails)modelDetails.addEventListener('toggle',()=>{if(modelDetails.open&&!session.inquiry?.prediction){const prediction=main.querySelector('#m9-prediction');prediction.placeholder='Перед опытом запиши прогноз — так удобнее сравнить с результатом.';}});
   for(const key of ['prediction','explanation']){const el=main.querySelector('#m9-'+key);if(el)el.oninput=()=>{session.inquiry=session.inquiry||{};session.inquiry[key]=el.value.slice(0,2000);save();};}
  }
  const t=session.task,part=session.mode==='learn'?(t.steps[session.step]||t):t;
  const note=main.querySelector('#format-note');
  const short=answerNote(part,t);
  if(note&&short)note.textContent=short;
  const question=questionText(t);
  if(panel&&question!==t.prompt)panel.querySelector('.question').textContent=question;
  const input=main.querySelector('#answer');
  if(input)input.oninput=()=>{
   if(session.correct)return;
   session.savedInput=input.value.slice(0,2000);
   if(session.message){
    session.message='';
    panel?.querySelector('.feedback.error')?.remove();
   }
   save();
  };
  if(session.mode==='learn'&&session.step){const history=main.querySelector('.v6-history');if(history)history.open=true;}
  const helper=main.querySelector('#help');const level=session.hintLevels&&(session.hintLevels[session.mode==='learn'?session.step:'check']||0);
  if(helper&&level){const part=session.mode==='learn'?(session.task.steps[session.step]||session.task):session.task.steps[0],hints=part===session.task?finalHints(part):part.hints||[part.why,part.prompt];helper.innerHTML='<div class="helper"><b>Сохранённая помощь · уровень '+level+'</b><p>'+esc(hints[0]||part.why)+'</p>'+(level>=2?'<p>'+esc(hints[1]||part.prompt)+'</p>':'')+(level>=3?'<p>Ответ этого шага: <b>'+esc(answerText(part))+'</b></p>':'')+'<p class="tiny">Помощь учтена. Для самостоятельной проверки возьми новое условие.</p></div>';}
  if(session.attempt>=2&&!session.correct&&helper&&!level)helper.innerHTML='<p class="tiny">Две попытки сохранены. Открой подсказку к этому шагу или вернись к основе — потом проверь себя на новом условии.</p>';
  if(panel&&session.firstAttempt){panel.insertAdjacentHTML('beforeend','<details class="m9-attempt-history"><summary>Мои попытки и помощь</summary><p>Первая запись: '+esc(session.firstAttempt.value)+' · '+(session.firstAttempt.assisted?'с помощью':'без помощи')+'</p><ol>'+(session.attemptLog||[]).map(e=>'<li>'+esc(e.value)+' — '+(e.kind==='format'?'уточнение записи':e.correct?'верно':'нужно исправить')+(e.assisted?' · помощь':'')+'</li>').join('')+'</ol><p class="tiny">Показаны последние 20 отправок; первая запись сохранена отдельно. Прежние условия есть в резервной копии (до 30 последних).</p></details>');}
  if(session.correct&&panel){panel.insertAdjacentHTML('beforeend','<p class="tiny">'+(session.mode==='learn'?'Разбор сохраняет все выполненные шаги.':'Проверен ответ; собственное объяснение можно обсудить с преподавателем.')+'</p>'+((session.assisted||session.attempt>1||session.mode==='practice')?'<button type="button" data-cmd="mode" data-value="check">Новое условие без помощи →</button>':''));}
 }
 function summary(state,ids,now){
  const wanted=new Set(ids),events=state.events.filter(e=>wanted.has(e.skill)),due=ids.filter(id=>state.skills[id]&&state.skills[id].nextReview>0&&state.skills[id].nextReview<=now);
  return {independent:events.filter(e=>e.correct&&e.independent).length,assisted:events.filter(e=>e.correct&&e.assisted).length,corrected:events.filter(e=>e.correct&&!e.assisted&&e.attempt>1).length,practice:events.filter(e=>e.correct&&e.mode==='practice').length,due};
 }
 const API={readable,answerNote,feedback,finalHints,render,checkpoint,restore,bind,summary,experiments};root.WorkshopM9Learning=API;if(typeof module!=='undefined')module.exports=API;
})(typeof window!=='undefined'?window:globalThis);
