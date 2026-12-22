/* Task-first presentation for the existing EGE bank. Grade 7, managed lessons,
   checks and exam sessions retain their own controllers. */
(function (root) {
 'use strict';
 const E=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const bounded=(value,max)=>typeof value==='string'&&value.length<=max;
 const plain=value=>!!value&&typeof value==='object'&&!Array.isArray(value);
 function valid(value) {
  if(value===undefined)return true;
  return plain(value)&&value.version===1&&Number.isSafeInteger(value.seed)&&value.seed>=0&&
   bounded(value.finalDraft,10000)&&bounded(value.stepDraft,10000)&&(value.legacyDraft===undefined||bounded(value.legacyDraft,10000))&&bounded(value.feedback,4000)&&
   bounded(value.stepFeedback,4000)&&Array.isArray(value.stepAnswers)&&value.stepAnswers.length<=20&&value.stepAnswers.every(x=>bounded(x,10000))&&['','good','bad'].includes(value.feedbackKind)&&
   ['helpOpen','modelOpen','stepsOpen','whyOpen','noteOpen'].every(k=>typeof value[k]==='boolean')&&
   (value.model===null||plain(value.model)&&JSON.stringify(value.model).length<=16000)&&
   (value.mistakes===undefined||Number.isInteger(value.mistakes)&&value.mistakes>=0&&value.mistakes<=1000)&&
   ['constructionDone','ideaOpen','repeatedVariant'].every(k=>value[k]===undefined||typeof value[k]==='boolean');
 }
 function question(task) {
  // The final input label comes only from the condition. A worked step may ask
  // for a different quantity, or reveal an answer that belongs inside help.
  const source=String(task.q),matches=[...source.matchAll(/(?:Найд(?:и|ите)|Вычисл(?:и|ите)|Реш(?:и|ите)|Упрост(?:и|ите)|Сколько|Как(?:ов|ова|ово|ой|ая|ое|ую)|На какой|Во сколько|За сколько|Через сколько|Укаж(?:и|ите)|Запиш(?:и|ите)|Чему)(?=[\s:])/giu)];
  return matches.length?source.slice(matches.at(-1).index):source;
 }
const firstQuestions=Object.freeze({
 "round": "Что показывает целая часть частного? Хватит ли этих упаковок, если остаток больше нуля?",
 "units": "Сколько кубических сантиметров занимает куб с ребром в один дециметр? Как это связано с литром?",
 "data": "Какие дни входят в вопрос? Закрой пальцем числа за остальные дни.",
 "formulas": "Какая величина в формуле возводится в квадрат? Подпиши единицы перед подстановкой.",
 "probability": "Какие исходы подходят? Сколько всего равновозможных исходов?",
 "choice": "Что входит в стоимость заказа один раз, сколько бы наборов ни купили?",
 "graphs": "Как по наклону касательной заранее определить знак производной?",
 "logic": "Кто уже входит в группу изучающих алгебру? Какие две части вместе дают всю группу?",
 "grid": "Как достроить фигуру до прямоугольника по линиям сетки?",
 "practical": "Как связаны длины на плане и на местности?",
 "box": "Сколько кубиков помещается в одном слое и сколько таких слоёв в коробке?",
 "triangle": "На какие части высота разделит основание равнобедренного треугольника?",
 "quadrilateral": "Как найти длину средней линии трапеции по двум основаниям?",
 "circle": "Куда попадёт перпендикуляр из центра к хорде? Отметь радиус и половину хорды.",
 "roundbody": "Чему равна площадь основания цилиндра? Какую часть объёма просят в ответе?",
 "pyramid": "Чему равна площадь квадрата в основании? Сравни пирамиду с призмой такой же высоты.",
 "scale": "Во сколько раз отличаются высоты подобных конусов? Сколько измерений имеет объём?",
 "fractions": "Какие действия выполняются раньше сложения? Найди делитель и запиши обратную дробь.",
 "percent": "Какая цена принимается за 100% при втором изменении?",
 "powers": "Какой знак может иметь арифметический квадратный корень? Отдельно собери степени с общим основанием.",
 "expressions": "При каком x знаменатель равен нулю? Как разложить числитель на множители?",
 "functions": "В какую степень надо возвести основание логарифма, чтобы получить его аргумент?",
 "equations": "Как вычесть одно и то же выражение из обеих частей, чтобы x остался с одной стороны?",
 "numberline": "Какое первое целое число подходит слева? Включена ли правая граница?",
 "integers": "На какие два взаимно простых множителя раскладывается 22? Что это даёт для последней цифры?",
 "motion": "Что войдёт в знаменатель средней скорости? Подпиши время под каждым участком.",
 "mixtures": "Что останется неизменным при добавлении воды? Подпиши массу соли или другого растворённого вещества.",
 "reasoning": "По одну или по разные стороны от A могут находиться точки? Сравни возможные длины дуг.",
 "practice-change": "Сколько стоит вся покупка? Что нужно вычесть из переданной кассиру суммы?",
 "practice-afford": "Что проверишь умножением, чтобы убедиться, что ещё одна покупка превысит бюджет?",
 "practice-transport": "Какие пассажиры займут места? Что делать, если для последнего автобуса осталось мало людей?",
 "practice-units-match": "Что длиннее метра, а что короче? Сравни размеры предметов от самого маленького до самого большого.",
 "practice-time": "Сколько минут в одном часе? Сначала вырази в минутах целые часы.",
 "practice-area-units": "Если каждую сторону квадрата выразить в более мелких единицах, как изменится число квадратов?",
 "practice-chart": "Что показывает одно деление вертикальной шкалы? Откуда начинается отсчёт?",
 "practice-ranking": "Сколько команд набрало больше баллов, чем команда из вопроса?",
 "practice-interval-data": "Включены ли оба крайних дня? Отметь весь промежуток до сложения.",
 "practice-electric": "Какая буква в формуле отвечает за искомую величину? Выпиши значения остальных с единицами.",
 "practice-temperature": "Каким знаком обладает C? Сначала найди произведение 1,8 и C.",
 "practice-inverse-formula": "Какое последнее действие с неизвестной величиной можно отменить сразу в обеих частях формулы?",
 "practice-probability-draw": "Все ли жетоны равновозможны? Сколько из них нужного цвета?",
 "practice-probability-opposite": "Какое событие противоположно требуемому и проще ли найти его вероятность?",
 "practice-delivery": "Проверь, когда доставка бесплатна. К какой сумме относится ограничение?",
 "practice-luggage": "Проверь по очереди все размеры и массу. Что означает «не больше» на самой границе?",
 "practice-rental": "Какие расходы зависят от времени или расстояния, а какие нужно внести один раз?",
 "practice-graph-match": "Что меняется на каждом участке? Посмотри на начало и конец, а затем на длительность.",
 "practice-graph-slope": "Сколько единиц по вертикали приходится на одну единицу вправо? Сохрани знак изменения.",
 "practice-logic-order": "Начерти цепочку сравнений. Какие соседние места в ней всё ещё можно поменять?",
 "practice-logic-all": "Можно ли придумать хотя бы один случай, когда условие верно, а вывод ложен?",
 "practice-grid-cut": "До какой простой фигуры можно достроить контур? Какие части потом придётся убрать?",
 "practice-grid-parallelogram": "Какая высота перпендикулярна выбранному основанию? Считай клетки вдоль перпендикуляра.",
 "practice-free-area": "Что входит в общую площадь и какую часть нужно оставить свободной?",
 "practice-fence": "Все ли стороны участка требуют ограды? Отметь проёмы до вычисления длины.",
 "practice-spokes": "На сколько равных промежутков спицы делят полный оборот? Проверь промежуток у первой спицы.",
 "practice-displacement": "Какой слой воды добавился по высоте? Сравни объём этого слоя с объёмом погружённой детали.",
 "practice-pour": "Что сохраняется при переливании? Во сколько раз изменилась площадь дна?",
 "practice-joined-surface": "Какие грани оказались внутри после соединения тел? Сколько раз их площадь уже посчитана?",
 "practice-faces": "Какие грани после склеивания стали внутренними? Посчитай отдельно оставшиеся грани обоих тел.",
 "practice-right-ratio": "У какой вершины стоит знак прямого угла?",
 "practice-triangle-angle": "Какие углы в треугольнике уже известны? Что осталось до суммы трёх углов?",
 "practice-parallelogram": "К какой стороне проведена высота? Можно ли взять другую сторону с этой же высотой?",
 "practice-diameter-chord": "На какую дугу опирается угол с вершиной C? Какую сторону треугольника можно найти по радиусу?",
 "practice-cone-area": "Что требуется для площади поверхности конуса? Не перепутаны ли высота и образующая?",
 "practice-pyramid-lateral": "Сколько боковых граней? Как найти высоту одной грани по её сторонам?",
 "practice-box-diagonal": "На какой грани известна диагональ? Как из неё получить высоту параллелепипеда?",
 "practice-similar-volume": "Чему равен коэффициент подобия по длинам? Как меняется каждая из трёх длин при вычислении объёма?",
 "practice-fraction-add": "Каков НОК знаменателей? Во сколько раз нужно увеличить числитель каждой дроби?",
 "practice-fraction-divide": "Какая дробь служит делителем? Чем заменить деление, сохранив значение выражения?",
 "practice-fraction-expression": "Разметь порядок действий. Какое вычисление можно закончить первым?",
 "practice-decimals": "Какое действие идёт первым? Посчитай знаки после запятой в обоих множителях.",
 "practice-decimal-division": "На сколько знаков нужно сдвинуть запятую в обоих числах, чтобы делитель стал целым?",
 "practice-fraction-percent": "Как выразить долю в сотых частях целого?",
 "practice-percent-part": "Все книги или только научные составляют 100%?",
 "practice-percent-whole": "Скольким процентам соответствует известная часть? Как узнать, сколько саженцев приходится на 1%?",
 "practice-percent-rate": "Что принимается за целое? С какой величиной сравниваешь часть?",
 "practice-ratio-parts": "Сколько равных долей содержат обе части вместе? Чему равна одна доля?",
 "practice-direct-proportion": "Что останется постоянным при увеличении обеих величин в одинаковое число раз?",
 "practice-inverse-proportion": "Если насосов станет больше, как изменится время? Что остаётся постоянным для одного бассейна?",
 "practice-percent-change": "От какой величины считают процент изменения? Это увеличение или уменьшение?",
 "practice-percent-reverse": "Скольким процентам исходной величины соответствует новое значение?",
 "practice-percent-chain": "Как изменится величина, которую принимают за 100%, после первого действия?",
 "practice-root-product": "Можно ли объединить корни под одним знаком? Проверь знаки подкоренных чисел.",
 "practice-power-rules": "Какие степени имеют общее основание? Что происходит с показателем при делении?",
 "practice-log-value": "Как записать аргумент в виде степени основания логарифма?",
 "practice-identity-product": "Какое тождество узнаёшь по двум множителям? Сравни их знаки.",
 "practice-trig-angle": "Сколько полных оборотов можно убрать без изменения значения функции?",
 "practice-quadratic": "Как проверить сумму и произведение предполагаемых корней?",
 "practice-radical-equation": "Какой знак должна иметь вторая часть, если первая равна квадратному корню?",
 "practice-log-equation": "Когда аргумент логарифма положителен? Сохрани это условие до проверки корня.",
 "practice-exponential-equation": "Можно ли обе части записать как степени с одним основанием?",
 "practice-rational-equation": "Какие значения обращают знаменатель в нуль? Выпиши их до умножения на знаменатель.",
 "practice-number-match": "Между какими соседними целыми расположена каждая точка на оси?",
 "practice-inequality-match": "Где граница решения и входит ли она в ответ? В какую сторону идёт луч?",
 "practice-digits-multiple": "Какие ограничения на последнюю цифру дают чётность и делимость на 5 вместе?",
 "practice-digits-product": "Как разложить произведение на множители, каждый из которых может быть цифрой?",
 "practice-meeting": "На сколько уменьшается расстояние за один час движения навстречу?",
 "practice-river": "Когда течение помогает, а когда мешает? Запиши обе скорости относительно берега.",
 "practice-work": "Если вся работа равна единице, какую её часть каждый выполняет за час?",
 "practice-mixture-water": "Какая масса не изменяется при разбавлении? Какая масса становится новой основой для процентов?",
 "practice-average-speed": "Одинаковы ли времена в пути при равных расстояниях? Сначала найди каждое время.",
 "practice-sets": "Кого посчитаешь дважды, если просто сложишь количества в двух группах?",
 "practice-integer-budget": "Как изменится сумма баллов, если один верный ответ заменить неверным? Учти и потерю, и штраф.",
 "practice-whole-count": "Какие границы для числа участников следуют из минимального и максимального результата?",
 "practice-digits-delete": "Какие цифры могут остаться последними? Помни о порядке невычеркнутых цифр.",
 "practice-average-three": "Сколько времени заняли все три участка вместе? Сохраняй точные дроби до последнего действия.",
 "practice-ring-route": "Какие две дуги соединяют выбранные точки? Где проходит более короткий путь?",
 "practice-ring-meeting": "Как меняется расстояние между участниками за минуту при указанных направлениях движения?",
 "practice-mushroom-count": "Сколько грибов одного вида можно взять, пока второй вид ещё не встретился?",
 "practice-vase-order": "Какое сравнение числа роз сразу исключает один порядок ваз?",
 "equations-linear": "Как убрать свободное слагаемое из обеих частей уравнения?",
 "equations-signs": "С каким знаком останется коэффициент при x после переноса слагаемых?",
 "equations-fractions": "Собери слагаемые с x слева. Что делать, если при делении не получается целое число?",
 "equations-brackets": "Какой множитель относится ко всем слагаемым в скобках?"
});
// A single lesson ID can produce several different conditions.
function openingQuestion(t){
 if(t.id==='roundbody'){
  if(t.model.body==='sphere')return 'В какую степень возводят радиус в формуле объёма шара? Что сократится при делении на π?';
  if(t.model.body==='cone')return 'Как связаны объёмы конуса и цилиндра с одинаковыми основанием и высотой?';
 }
 if(t.id==='box' && /поверхности/.test(t.q))return 'Какие грани закрытой коробки одинаковы? Сколько разных пар нужно учесть?';
 if(t.id==='functions' && t.q.includes('sin(150°)'))return 'Есть ли в 150° хотя бы один полный оборот? Вспомни, как связаны синусы углов 150° и 180° − 150°.';
 if(t.id==='functions' && t.q.includes('sin'))return 'На сколько полных оборотов можно уменьшить угол? Как это повлияет на синус?';
 if(t.id==='equations'){
  if(t.q.includes('x²'))return 'Какие коэффициенты у квадратного уравнения? Какой из двух корней нужен?';
  if(t.q.includes('√'))return 'Как узнать подкоренное выражение, если известно значение квадратного корня?';
  if(t.q.includes('log'))return 'Как записать это равенство в виде степени двойки?';
  if(t.q.includes('^'))return 'Как представить правую часть в виде степени с тем же основанием, что и слева?';
 }
 if(t.id==='practice-ranking')return 'Сложи баллы команды «'+t.params.rows[t.params.target][0]+'» за три тура. Сколько команд набрало больше?';
 if(t.id==='practice-chart')return t.params.ask?'Какой столбец самый высокий? Прочитай его высоту.':'Какой столбец самый низкий? Где записан номер дня?';
 if(t.id==='practice-percent-chain')return 'От какой цены считают скидку после повышения?';
 return firstQuestions[t.id];
}

// An optional method rehearsal inside help. A choice never checks an answer.
// The incorrect strategy gets its own counterargument and can be revised.
const strategies={
 round:['Как поступить с остатком при покупке упаковок?','Если остаток есть, взять ещё одну','Округлить по обычному правилу','Да. Даже для одной недостающей тетради понадобится целая упаковка.','Представь, что не хватает всего одной тетради. Округление вниз оставит кого-то без неё.'],
 'practice-afford':['Как выбрать число билетов при ограниченном бюджете?','Оставить только целую часть частного','При любом остатке купить ещё билет','Да. Сравни оставшиеся деньги со стоимостью ещё одного билета.','Остаток от деления меньше цены билета. Хватит ли этих денег на ещё один?'],
 'practice-transport':['Если при делении числа пассажиров на вместимость есть остаток, как его учесть?','Выделить ещё один автобус','Округлить до ближайшего целого','Да. Даже одному пассажиру необходимо место.','Если остаток равен одному, кто повезёт последнего пассажира?'],
 'practice-average-speed':['Как найти среднюю скорость на всём пути?','Весь путь разделить на всё время','Взять среднее двух скоростей','Да. Найди время каждого участка и сложи времена.','Среднее двух скоростей подходит при равном времени движения. А здесь что одинаково?'],
 'practice-work':['Что можно сложить, если два землекопа работают одновременно?','Доли огорода за час','Часы на весь огород','Да. Прими весь огород за единицу и найди долю каждого за час.','Если сложить часы, работа вдвоём займёт больше времени, чем поодиночке. Сравни, сколько каждый сделает за один час.'],
 'practice-ratio-parts':['Каким частям отношения соответствует общее число луковиц?','Сумме обеих частей','Только второй части','Да. Раздели общее число луковиц на количество долей.','Вторая часть описывает только нарциссы. В общее число входят и тюльпаны.'],
 'practice-probability-opposite':['Известна доля неисправных насосов. Как найти долю исправных?','Вычесть эту долю из единицы','Взять эту же долю','Да. Вместе обе группы составляют все насосы.','Тогда ты найдёшь вероятность протечки. Какое событие требуется в вопросе?'],
 'practice-meeting':['Как узнать, на сколько километров за час сближаются машины?','Сложить скорости','Вычесть меньшую скорость из большей','Да. За каждый час расстояние сокращается за счёт обеих машин.','При одинаковых скоростях разность равна нулю. Разве машины не встретятся, если едут навстречу?'],
 'practice-percent-reverse':['Какую цену принимаем за 100% при скидке?','Цену до скидки','Цену после скидки','Да. Определи, сколько процентов старой цены осталось.','Цена после скидки составляет только часть старой. От какой цены вычитали скидку?'],
 'practice-percent-chain':['От какой цены считают скидку после повышения?','От выросшей','От первоначальной','Да. Рассчитай новую цену. Она станет следующими 100%.','Покупатель видит уже повышенную цену. Именно к ней применяют скидку.'],
 percent:['От какой цены считают повышение после скидки?','От сниженной','От первоначальной','Да. Сначала узнай цену после скидки. Именно её затем повышают.','После скидки изменилась сама цена. Какая сумма теперь составляет 100%?'],
 'practice-sets':['Что происходит при сложении численностей двух кружков?','Участники обоих кружков считаются дважды','У каждого ученика остаётся одна запись','Да. Сравни количество записей с общим числом учеников.','Представь, что ты ходишь в оба кружка. В скольких списках будет твоё имя?']
};
function offerMethod(host,task,seed){
 const item=strategies[task.id];
 if(!host||!item)return;
 const [question,yes,no,why,retry]=item;
 const buttons=[yes,no].map((label,i)=>{
  const b=document.createElement('button');
  b.type='button';b.textContent=label;b.setAttribute('aria-pressed','false');
  b.onclick=()=>{
   buttons.forEach(other=>other.setAttribute('aria-pressed',String(other===b)));
   note.className='feedback '+(i?'bad':'good');
   note.textContent=i?retry:why;
  };
  return b;
 });
 const panel=document.createElement('span'),note=document.createElement('span');
 panel.className='desk-options';panel.setAttribute('role','group');panel.setAttribute('aria-label',question);
 note.setAttribute('role','status');
 if(seed%2)buttons.reverse();
 panel.append(...buttons);
 host.replaceChildren(question,panel,note);
}

// Compare only numbers from the current problem or from completed steps.
function retryMessage(t,value,index){
 const x=root.PathData.parse(value);
 if(!Number.isFinite(x))return '';
 const same=n=>Math.abs(n-x)<1e-8,p=t.params||{};
 if(t.id==='round' && p.pack){
  if(index===0 && same(Math.floor(p.total/p.pack)+1))return 'Сейчас нужно целое частное. Умножь свой ответ на число тетрадей в упаковке. Получится больше, чем нужно. Сколько полных упаковок укладывается в это число?';
  if(index===1 && same(Math.floor(p.total/p.pack)*p.pack))return 'Столько тетрадей уже есть в полных упаковках. Сколько ещё нужно до '+p.total+'?';
  if(index===2 && same(Math.floor(p.total/p.pack)))return 'Эти упаковки уже учтены. Как поступить с оставшимися тетрадями?';
 }
 if(t.id==='practice-percent-chain'){
  const increase=p.price*p.p/100;
  if(index===0&&same(increase))return 'Это прибавка в рублях. Как получить цену после повышения?';
  if(index===1&&same(increase))return 'Это процент от первой цены. Возьми тот же процент от цены после роста.';
  if(index>=2&&same(p.price))return 'Увеличение считали от первой цены, скидку от выросшей. Сравни эти две суммы в рублях.';
 }
 if(t.id==='practice-percent-reverse'){
  if(index===0&&same(p.p))return 'Это размер скидки в процентах. Сколько процентов осталось от 100%?';
  if(index===1&&same(p.after/100))return 'Получилась сотая часть цены после скидки. Сколько процентов старой цены заплатили?';
  if(index>=2&&same(p.after*(1+p.p/100)))return 'Прибавка к сниженной цене считается от другой суммы. Найди 1% прежней цены и восстанови все 100%.';
 }
 if(t.id==='practice-average-speed'&&index>=2&&same((p.slow+p.fast)/2))return 'Получилось среднее арифметическое скоростей. На медленном участке времени ушло больше. Раздели весь путь на всё время.';
 if(t.id==='practice-transport'&&index>=1&&same(Math.floor((p.children+p.adults)/p.seats)))return 'Мест для всех не хватает. Умножь это число автобусов на число мест и сравни с числом пассажиров.';
 if(t.id==='practice-fraction-add'&&index===0&&same(6+4))return 'Сумма знаменателей не делится ни на 6, ни на 4. Найди наименьшее общее кратное этих чисел.';
 if(t.id==='practice-percent-change'&&index>=1&&same(p.price*p.p/100))return 'Это величина изменения. По условию её нужно '+(p.up?'прибавить к старой цене.':'вычесть из старой цены.');
 if(t.id==='practice-probability-opposite'&&index>=1&&same(p.bad/p.n))return 'Это вероятность протечки. Вычти её из единицы, чтобы найти вероятность противоположного события.';
 if(t.id==='practice-quadratic'&&index>=1&&same(p.sum-t.answer))return 'Это меньший корень. Проверь, какой из двух корней требуется выбрать.';
 return '';
}

// Short, ungraded retrieval practice. No write to a lesson, exam or shared session.
function morePractice(host,rows){
 if(!host||!rows||host.querySelector('[data-after-practice]'))return;
 const panel=document.createElement('details');
 panel.dataset.afterPractice='';panel.className='callout';
 panel.innerHTML='<summary>Проверить себя на других данных</summary><p>Пять коротких задач без отметки в журнале. Запиши решение на бумаге.</p><form><p><label><span></span><br><input type="text" inputmode="decimal" maxlength="24" autocomplete="off" placeholder="Ответ числом"></label></p><button type="submit">Проверить</button> <button type="button" data-why>Показать разбор</button><p role="status"></p><button type="button" data-next hidden>Следующая задача</button></form>';
 const $=s=>panel.querySelector(s),field=$('input'),note=$('[role=status]'),next=$('[data-next]');
 let i=0;
 function draw(){
  $('span').textContent=(i+1)+' из '+rows.length+'. '+rows[i][0];
  field.value='';note.textContent='';next.hidden=true;
  next.textContent=i+1<rows.length?'Следующая задача':'Повторить сначала';
 }
 function explain(){
  note.textContent=rows[i][3];next.hidden=false;
 }
 $('form').onsubmit=e=>{
  e.preventDefault();
  const raw=field.value.trim().replace(',','.').replace('−','-');
  if(!/^[+-]?(?:\d+(?:\.\d+)?|\.\d+)$/.test(raw)){
   note.textContent='Введи одно число. Десятичную часть можно отделить запятой.';return;
  }
  if(Number(raw)===rows[i][1]){
   explain();note.textContent='Верно. '+note.textContent;
  }else{
   note.textContent='Попробуй ещё раз. '+rows[i][2];next.hidden=true;
  }
 };
 $('[data-why]').onclick=explain;
 next.onclick=()=>{i=(i+1)%rows.length;draw();field.focus();};
 draw();host.append(panel);
}
function practiceRows(id){
 const fmt=n=>String(n).replace('.',',');
 const build={
  logic(i){
   const total=18+3*i,both=4+i,left=total-both;
   if(i%2)return [`Все ${total} участников изучают алгебру. Только алгебру изучают ${left} человек. Остальные изучают ещё геометрию. Сколько человек изучают оба предмета?`,both,'Раздели группу на две непересекающиеся части.',`Проверка сложением. ${left} + ${both} = ${total}.`];
   return [`Все ${total} участников изучают алгебру. Из них ${both} изучают ещё геометрию. Сколько изучают алгебру без геометрии?`,left,'Участники второй группы уже входят в первую.',`Вычитаем пересечение один раз. ${total} − ${both} = ${left}.`];
  },
  probability(i){
   const total=20*(i+1),bad=(i+1)*(i+3),goal=i%2?bad:total-bad;
   return [`Ламп в коробке — ${total}, из них неисправных — ${bad}. Каждая лампа может быть выбрана с одинаковой вероятностью. Какова вероятность выбрать ${i%2?'неисправную':'исправную'} лампу?`,goal/total,'Отметь, о каком событии спрашивают. Какую часть всех ламп оно охватывает?',`Подходят ${goal} из ${total}. Вероятность равна ${goal}/${total} = ${fmt(goal/total)}. Для противоположного события получится ${fmt((total-goal)/total)}.`];
  },
  mixtures(i){
   const before=2*(i+2),water=(i+2),rate=[18,24,12,30,21][i],result=rate*2/3;
   return [`В ${before} кг раствора содержится ${rate}% соли. Добавили ${water} кг чистой воды. Сколько процентов соли теперь в растворе?`,result,'Соль не добавляли. Меняется масса, которую принимают за 100%.',`Новая масса ${before+water} кг. Масса соли та же, но теперь её делим на новую массу. Получаем ${rate} · ${before} / ${before+water} = ${result}%.`];
  },
  motion(i){
   const speed=40+5*i,d=[speed,2*(speed+15),speed+50],sum=d[0]+d[1]+d[2];
   return [`Автомобиль проехал ${d[0]} км со скоростью ${speed} км/ч, ${d[1]} км со скоростью ${speed+15} км/ч и ${d[2]} км со скоростью ${speed+50} км/ч. Остановок не было. Найди среднюю скорость в км/ч.`,sum/4,'Сколько часов машина ехала на каждом участке?',`Времена равны 1 ч, 2 ч и 1 ч. За 4 ч пройдено ${sum} км. Средняя скорость равна ${sum} / 4 = ${sum/4} км/ч.`];
  },
  'practice-units-match'(i){
   const unit=['м','кг','ч','м²','л'][i],small=['см','г','мин','см²','мл'][i],k=[100,1000,60,10000,1000][i],n=[2.6,1.25,1.5,0.12,0.35][i];
   return [`Вырази ${fmt(n)} ${unit} в более мелких единицах (${small}).`,Math.round(n*k),'Сколько мелких единиц содержится в одной крупной? Для площади учитывай оба измерения.',`В 1 ${unit} содержится ${k} ${small}. Получаем ${fmt(n)} · ${k} = ${Math.round(n*k)}.`];
  },
  'equations-linear'(i){
   const x=2*i+1,k=i+2,b=i+5;
   return [`Найди корень уравнения ${k}x + ${b} = ${k*x+b}.`,x,'Как убрать слагаемое без переменной с обеих сторон?',`После вычитания ${b} получаем ${k}x = ${k*x}, откуда x = ${x}.`];
  },
  'equations-signs'(i){
   const x=i+2,b=3*i+9;
   return [`Реши уравнение ${b} − 4x = ${b-4*x}.`,x,'Сохрани знак минус перед коэффициентом.',`−4x = ${-4*x}. Обе части делим на −4, получаем ${x}.`];
  },
  'equations-brackets'(i){
   const x=i+6,b=2*i+3;
   return [`Реши уравнение 3(x + ${b}) = ${3*(x+b)}.`,x,'Можно ли сначала разделить обе части целиком на одно число?',`x + ${b} = ${x+b}, поэтому x = ${x}.`];
  },
  'equations-fractions'(i){
   const x=i+5,b=i+2;
   return [`Реши уравнение (x + ${b}) / 3 = ${x+b} / 3.`,x,'У дробей одинаковые ненулевые знаменатели. Что можно сказать о числителях?',`x + ${b} = ${x+b}, поэтому x = ${x}.`];
  }
 }[id];
 return typeof build==='function'?Array.from({length:5},(_,i)=>build(i)):null;
}
 function inputMarkup(item,prefix,label,formatOverride,seed) {
  const view=root.PathPracticeView;
  const choices=view.displayedChoices?view.displayedChoices(item,seed):view.answerChoices(item);
  const format=formatOverride||(choices?'Выбери вариант ответа.':item.id==='round'?'Введи целое число упаковок.':item.answerKind==='match'?'Введи соответствующие цифры подряд, без пробелов.':item.answerKind==='multi'?'Введи номера подходящих утверждений подряд, без пробелов.':item.answerKind==='solutions'?'Введи любое число, которое удовлетворяет всем условиям.':'Введи число без единиц измерения. Десятичную дробь можно записать с запятой; обычную дробь — как 2/3.');
  return `<form id="${prefix}Form" class="task-first-form"><label for="${prefix}">${root.PathPracticeView.math(label)}</label><p id="${prefix}Format" class="muted">${format}</p><div class="actions"><input id="${prefix}" ${choices?'type="hidden"':''} maxlength="10000" autocomplete="off" aria-describedby="${prefix}Format" value="">${choices?`<div class="actions">${choices.map((choice,i)=>`<button type="button" data-${prefix}-choice="${E(choice.value)}" aria-pressed="false">${root.PathPracticeView.math(choice.label)}</button>`).join('')}</div>`:''}<button class="primary" type="submit">${prefix==='answer'?'Проверить ответ':'Проверить этот шаг'}</button></div></form>`;
 }
 // Explain a recognizable number in this condition, without asserting how it
 // was obtained. On steps ask for the current quantity, not the final result.
 const planeTasks=new Set(['grid','practical','quadrilateral','practice-right-ratio']);
 function planeFeedback(t,value,step=t.steps.length-1){
  if(!planeTasks.has(t.id))return '';
  const x=root.PathData.parse(value);
  if(!Number.isFinite(x))return 'Введи число без единиц измерения. Дробь можно записать через черту с ненулевым знаменателем или через запятую.';
  const {a,b,c,h,ask}=t.params||t.model;
  const same=n=>Math.abs(x-n)<1e-8;
  if(t.id==='grid'){
   if(!step&&same(a*b/2))return 'Это площадь треугольника. На этом шаге найди площадь всего прямоугольника.';
   if(step&&same(a*b))return 'Это площадь всего прямоугольника. Сколько равных треугольников в нём получилось?';
   if(same(a+b))return 'Это сумма длин катетов. Сколько клеток в каждом ряду достроенного прямоугольника?';
  }
  if(t.id==='practical'){
   if(!step&&same(1000))return 'Это расстояние в сантиметрах. Сколько раз в нём помещается по 100 см?';
   if(step===1&&same(10))return `Это число метров в одном сантиметре плана. Найди длину для ${a} см.`;
   if(step===2){
    if(same(a*b))return 'Это площадь на плане в см². Найди обе длины на местности в метрах.';
    if(same(a*b*10))return 'Проверь оба множителя. Каждый сантиметр плана соответствует 10 м по каждой стороне участка.';
    if(same(2*(a+b)*10))return 'Это периметр участка в метрах. Как из двух длин получить площадь в м²?';
    if(same(a*10)||same(b*10))return 'Это длина одной стороны в метрах. Используй и вторую сторону.';
   }
  }
  if(t.id==='quadrilateral'){
   if(same(a+b))return 'Это сумма оснований. Средняя линия должна быть короче большего основания. Как получить среднее?';
   if(!step&&same((a+b)*h/2))return 'Это площадь трапеции. На этом шаге нужна длина средней линии.';
   if(step&&same((a+b)/2))return 'Это длина средней линии. Используй ещё высоту, отмеченную двумя прямыми углами.';
   if(step&&same((a+b)*h))return 'Такую площадь имеют две одинаковые трапеции вместе. Найди площадь одной.';
  }
  if(t.id==='practice-right-ratio'){
   const leg=ask?b:a, other=ask?a:b;
   if(!step&&(same(a)||same(b)))return 'Это катет. Найди сторону, у которой нет конца в вершине C.';
   if(step===1&&same(c))return 'Это гипотенуза. Ищи один из двух катетов с концом в точке C.';
   if((step===1&&same(other))||(step>=2&&same(other/c)))return ask?
    'AC прилежит к углу A. Для синуса выбери катет напротив вершины A.':
    'BC лежит напротив угла A. Для косинуса выбери катет, который образует угол A вместе с AB.';
   if(step>=2){
    if(same(c))return 'Это длина гипотенузы. Какой катет нужно разделить на неё?';
    if(same(leg))return 'Это длина нужного катета. На какую длину её надо разделить?';
    if(same(c/leg))return 'Получилось обратное отношение. Где в дроби должна стоять длина гипотенузы?';
    if(same(leg/other))return 'Это отношение двух катетов. Проверь, какая сторона нужна в знаменателе.';
    if(x<=0||x>=1)return 'Для острого угла и синус, и косинус больше 0 и меньше 1. Сравни длины числителя и знаменателя.';
   }
  }
  return '';
 }
 function learningFeedback(task,value) {
  const message=planeFeedback(task,value);
  if(message)return message;
  const D=root.PathData,kind=task.answerKind;
  if(task.id==='probability'&&task.params?.ratio){
   const p=task.params,x=D.parse(value);
   if(x!==null&&Math.abs(x-1/p.ratio)<1e-8)return 'Ты разделил число зелёных частей на число белых. В мешке есть шары обоих цветов. Сколько частей всего?';
   if(x!==null&&Math.abs(x-(1-task.answer))<1e-8)return 'Получилась вероятность вынуть шар другого цвета. Проверь, о каком цвете спрашивают.';
  }
  if(task.id==='round') {
   const count=D.parse(String(value));
   if(task.params && Number.isFinite(count)) {
    const {total, pack}=task.params;
    const notebooks=n=>D.counted(n,'тетрадь','тетради','тетрадей');
    if(count===total)return `Это число тетрадей. Сколько нужно упаковок, если в каждой по ${pack}?`;
    if(count<0)return 'Количество упаковок не может быть отрицательным.';
    if(!Number.isInteger(count))return 'Упаковки продают целиком. Проверь, хватит ли тетрадей, если взять только целую часть этого числа упаковок.';
    if(count<=1000000) {
     const supplied=count*pack, result=`В ${D.counted(count,'упаковке','упаковках','упаковках')} ${notebooks(supplied)}`;
     if(supplied<total)return `${result}, а нужно ${total}. Не хватает ${total-supplied}. Увеличь число упаковок и проверь ещё раз.`;
     if(count>task.answer)return `${result} — хватит. Проверь, хватило бы тетрадей, если бы упаковок было на одну меньше.`;
    }
   }
  }
  if(!['match','multi','solutions'].includes(kind)&&!task.rule&&!root.PathPracticeView.answerChoices(task)) {
   const number=D.parse(String(value));
   if(!Number.isFinite(number))return 'Не удалось прочитать число. Запиши десятичную дробь с запятой или точкой, либо обычную дробь, например 2/3. Единицы в поле не нужны.';
   const step=task.steps.slice(0,-1).find(s=>Number.isFinite(s.a)&&!root.PathPracticeView.answerChoices(s)&&D.correct(s,value));
   if(step)return 'Это совпадает с ответом на промежуточный вопрос: «'+step.q+'». Вернись к тому, что требуется в условии: '+question(task);
  }
  if(kind==='match')return 'Проверь каждое соответствие отдельно. Цифры записываются в порядке букв из условия, без пробелов.';
  if(kind==='multi')return 'Проверь каждое утверждение по условию. В ответ запиши только номера подходящих утверждений.';
  return 'Пока не получилось. Начни с вопроса: '+(task.steps[0]?.q||question(task))+' Сохрани свой ответ и проверь этот шаг.';
 }
 // One coordinate system per family. Only constructions reached by the learner
 // appear in the guided sketch. Lengths come from the current variant.
 const constructions={
  triangle:{at:0,action:'Провести высоту BH к основанию AC',reason:'BH ⟂ AC. Высота к основанию равнобедренного треугольника делит AC пополам, поэтому AH = HC.'},
  circle:{at:0,action:'Провести радиус OA и опустить OM на хорду AB',reason:'OM ⟂ AB. Перпендикуляр из центра делит хорду пополам, значит AM = MB.'},
  'practice-diameter-chord':{at:1,action:'Почему угол ACB прямой?',reason:'Вписанный угол ACB опирается на диаметр AB, поэтому ∠ACB = 90°.'}
 };
 function planeFigure(t,stage=-1,built=false) {
  const m=t.model, stroke=(d,extra='')=>`<path d="${d}" ${extra}/>`;
  const label=(x,y,text)=>`<text x="${x}" y="${y}">${E(text)}</text>`;
  const ring=(x,y,r)=>`<circle cx="${x}" cy="${y}" r="${r}" class="outline"/>`;
  const dot=(x,y)=>`<circle cx="${x}" cy="${y}" r="2.7" fill="currentColor"/>`;
  let drawing,marks='',labels,caption;
  if(t.id==='triangle'){
   drawing=stroke('M64 182L154 62L244 182Z','class="outline"');
   labels=label(51,186,'A')+label(154,49,'B')+label(258,186,'C')+label(93,116,m.b)+label(216,116,m.b)+label(154,216,'AC = '+2*m.a);
   caption=`Треугольник ABC, AB = BC = ${m.b}, AC = ${2*m.a}.`;
   if(built){
    if(stage===1||stage===2)drawing+=stroke('M64 182L154 62V182Z','class="active-plane"');
    marks=stroke('M154 62V182 M154 171H165V182 M107 178l4 8 M197 178l4 8','class="construction"')+dot(154,182);
    labels+=label(154,200,'H');
    if(stage>=1)labels+=label(112,173,m.a)+label(201,173,m.a);
    if(stage>=3)labels+=label(168,127,m.h);
   }
  } else if(t.id==='circle'){
   drawing=ring(153,113,85)+stroke('M85 164H221')+dot(153,113);
   labels=label(153,104,'O')+label(70,172,'A')+label(234,172,'B');
   caption=`Окружность с центром O и хордой AB. Радиус ${m.r}, расстояние до хорды ${m.d}.`;
   if(built){
    if(stage>=0&&stage<=1)drawing+=stroke('M85 164L153 113V164Z','class="active-plane"');
    marks=stroke('M85 164L153 113V164 M153 154H163V164 M117 160l4 8 M186 160l4 8','class="construction"');
    labels+=label(153,185,'M')+label(113,131,m.r)+label(168,142,m.d);
    if(stage>=2)labels+=label(122,157,t.answer/2);
   }
  } else {
   const {r,chord}=t.params;
   drawing=ring(155,120,90)+stroke('M65 120H245L129.8 33.6Z')+dot(155,120);
   labels=label(52,125,'A')+label(258,125,'B')+label(129,22,'C')+label(155,140,'O')+label(84,73,chord)+label(111,139,r);
   caption=`Треугольник ABC вписан в окружность с диаметром AB. AO = ${r}, AC = ${chord}.`;
   if(stage>=1)labels+=label(155,183,'AB = '+2*r);
   if(built)marks=stroke('M123.8 41.6l8 6 6-8','class="construction"');
  }
  if(built)caption+=' '+constructions[t.id].reason;
  return `<svg class="task-figure plane-figure" viewBox="0 0 310 225" role="img" aria-label="${E(caption)}"><title>${E(caption)}</title><g class="plane-lines">${drawing}${marks}</g><g class="plane-labels">${labels}</g></svg>`;
 }
 function workingEquation(t,step){
  if(t.id==='triangle'){
   const {a,b,h}=t.model;
   return [`AH = AC / 2 = ${2*a} / 2`,`BH² = AB² − AH² = ${b}² − ${a}²`,`BH = √${h*h}`,`S = AC · BH / 2 = ${2*a} · ${h} / 2`][step];
  }
  if(t.id==='circle'){
   const {r,d}=t.model,m=t.answer/2;
   return [`AM² = OA² − OM² = ${r}² − ${d}²`,`AM = √${m*m}`,`AB = 2 · AM = 2 · ${m}`][step];
  }
  const {r,chord}=t.params;
  return [`AB = 2 · AO = 2 · ${r}`,`BC² = AB² − AC² = ${2*r}² − ${chord}²`,`BC = √${t.answer*t.answer}`][step];
 }
 function primaryVisual(task) {
  if(constructions[task.id])return planeFigure(task);
  if(root.PathStereoFigures?.supports(task))return root.PathStereoFigures.visual(task);
  return '';
 }
 function mount(host,context) {
  const {meta,task:t,lesson:l,save,seen,expose,fresh}=context,D=root.PathData,M=root.PathPracticeView.math;
  const learningCycle=context.learningCycle===true;
  const construction=constructions[t.id];
  const practiceFigure=root.PathPlanePractice?.supports(t);
  const besideFigure=Boolean(construction||practiceFigure);
  let skillMap=null;
  let u=l.taskFirst;
  // An empty final form from an earlier visit is not an independent attempt.
  const query=new URLSearchParams(root.location?.search);
  const desk=learningCycle && root.self===root.top && !['board','learning','embed','embedded','groupLesson','room','exam'].some(key=>query.has(key)) && query.get('mode')!=='exam';
  const studyLink=learningCycle && root.self===root.top && query.get('guide')==='steps' &&
   !query.has('learning') && !query.has('practice') && !meta.grade7 && !meta.pre7;
  // fresh() starts an independent variant at stage 3 before its UI exists.
  const newlyIndependent=!u && l.stage===3;
  if(!valid(u)||!u||u.seed!==l.seed) {
   const resumed=!!(l.help||l.step||l.draft||l.note||l.done||l.attempted);
   u=l.taskFirst={version:1,seed:l.seed,finalDraft:[3,4].includes(l.stage)?l.draft:'',stepDraft:l.stage===2?l.draft:'',legacyDraft:l.stage<2?l.draft:'',feedback:'',stepFeedback:'',stepAnswers:t.steps.slice(0,l.step).map(s=>s.a===undefined?'Условия выполнены':root.PathPracticeView.answerText(s)),feedbackKind:'',helpOpen:resumed&&l.stage<3,modelOpen:resumed&&l.stage===1,stepsOpen:resumed&&l.stage===2,whyOpen:false,noteOpen:resumed&&l.stage===4,model:null};
  }
  if(learningCycle){if(u.mistakes===undefined)u.mistakes=0;if(u.ideaOpen===undefined)u.ideaOpen=false;if(u.repeatedVariant===undefined)u.repeatedVariant=seen(t)&&!l.attempted&&!l.help&&!l.done;}
  // Opening support marks a variant as assisted. Only resume steps automatically
  // if there is no final draft, note-only independent work or submitted answer.
  const unfinished=studyLink && !newlyIndependent && !l.done && l.step<t.steps.length;
  let guiding=unfinished && !l.attempted && !u.finalDraft && !u.legacyDraft && (!l.note || l.help);
  if(guiding)u.helpOpen=u.stepsOpen=true;
  // A legacy draft belongs to the stage where it was written. Do not promote a
  // guided answer to a final answer when converting the presentation.
  l.stage=3;l.draft=u.finalDraft;
  if(u.helpOpen||u.modelOpen||u.stepsOpen){l.help=true;expose(t);}
  const markHelp=()=>{if(!root.document||!host.isConnected)return;l.help=true;expose(t);save();};
  const currentIndex=D.meta.filter(m=>!m.grade7&&!m.pre7&&m.pos===meta.pos);
  const journey=context.journey?.line?context.journey:null;
  const lineNav=journey?`<nav class="journey-lesson-nav" aria-label="${journey.line.pos?'Задание ЕГЭ':'Учебная линия'}"><a class="back" href="${E(journey.line.href)}">← ${E(journey.line.title)}</a><a class="back" href="#map">Поиск по темам</a></nav>`:'<a class="back" href="#map">← Поиск по темам</a>';
  const nextLink=journey?`<a class="btn" data-journey-next href="${E(journey.next?.href||journey.line.href)}" ${l.done?'':'hidden'}>${journey.next?'Дальше: '+E(journey.next.title):journey.line.pos?'К темам задания №'+journey.line.pos:'К результатам линии'}</a>`:'';
  const hintText=()=>l.step>=t.steps.length?'Все шаги пройдены. Запиши ответ на вопрос задачи.':root.PathTaskHints?.hint(t,l.step)||t.steps[l.step].q;
  const idea=`<p id="taskHint" class="task-first-start" aria-live="polite">${M(hintText())}</p>`+(learningCycle?`<details id="taskIdea"><summary>Короткое правило</summary><p class="task-first-idea">${M(meta.idea)}</p></details>`:'');
  const learningActions=learningCycle?'<button id="repairStep" type="button" hidden>Разобрать первый трудный шаг</button><p id="variantStatus" class="task-first-variant muted" role="status"></p>':'';
  const statement=`<p class="task">${M(t.q)}</p>`;
  const support=planeTasks.has(t.id)&&!practiceFigure
   ? '<p role="status">Чтобы увидеть чертёж, обнови страницу. Все размеры есть в условии.</p>'
   : `<div class="task-support">${root.PathPracticeView.markup(t)}${primaryVisual(t)}</div>`;
  const opening=practiceFigure ? support+statement : statement+support;
  host.innerHTML=`<div class="task-first-course">${lineNav}<div class="task-first-heading"><span class="eyebrow">ЕГЭ 2027 · Базовый уровень · Задание ${meta.pos}</span><h1>${E(meta.title)}</h1></div><section class="panel task-first-problem${besideFigure?' plane-problem':''}" aria-label="Условие и ответ">${opening}${inputMarkup(t,'answer',question(t),undefined,l.seed)}<p id="feedback" class="feedback" role="status"></p>${learningCycle?'<div id="completionAction" hidden></div>':''}${learningActions}<div class="actions task-first-help-actions"><button id="startSteps" type="button">Решать по шагам</button></div><details id="taskHelp" class="task-first-help"><summary>Подсказка к задаче</summary><div class="task-first-help-body">${u.legacyDraft?`<aside class="callout"><strong>Ранее записано</strong><p>${E(u.legacyDraft)}</p><p class="muted">Эта запись сохранена из прежнего урока. Проверь, к какому шагу она относится; в ответ задачи она не подставляется.</p></aside>`:''}${learningCycle && firstQuestions[t.id]?`<p id="methodOpening" data-method-question>${M(openingQuestion(t))}</p>${besideFigure?idea:`<details id="methodDetails"><summary>Как выполнить шаг</summary>${idea}</details>`}`:idea}<details id="taskModel"><summary>Как это увидеть на модели?</summary>${t.model.expansion?`<p>${M(t.model.expansion)}</p>`:''}<div id="model"></div></details><details id="taskSteps"><summary>Помочь решить по шагам?</summary><div id="taskStepsBody"></div>${meta.id==='equations'||D.equationPractice?.has(meta.id)?'<button type="button" id="moreGuided">Ещё похожее уравнение по шагам</button>':''}</details><button type="button" id="returnToAnswer">Вернуться к моему ответу</button></div></details><div class="actions task-first-next">${nextLink}<button id="new" type="button">Ещё задача этого типа</button><a class="btn" href="#map">Выбрать задание</a></div></section><div class="task-first-skill-map"></div><details id="taskNote" class="task-first-note"><summary>Хочешь объяснить своё решение?</summary><label for="note">Как ты получил ответ и как его проверил?</label><textarea id="note" rows="4"></textarea><p class="muted">Запись сохранится для обсуждения с преподавателем. Автоматическая проверка не оценивает рассуждение.</p></details><details class="task-first-options"><summary>Другие типы и результаты</summary><label for="typeSelect">Какой тип задачи разобрать?</label><select id="typeSelect">${currentIndex.map(m=>`<option value="${m.id}" ${m.id===meta.id?'selected':''}>${E(m.title)}</option>`).join('')}</select><p><a href="#report">Мой отчёт</a> · <a href="../sources/index.html#p${meta.pos}">Источники и границы покрытия</a></p><p class="muted">Это авторские учебные задачи. Помощь, исправление и самостоятельное решение нового условия учитываются отдельно.</p>${context.equationPracticeLinks(meta.id)}${context.fractionPracticeLink(meta.id)}</details></div>`;
  if(learningCycle && root.self===root.top && new URLSearchParams(root.location.search).get('learning')!=='1' &&
     Number.isInteger(meta.pos) && meta.pos>=1 && meta.pos<=21){
   const lab=meta.pos===20?'<a href="/books/ege/base-20.html">Средняя скорость по часам</a>':
    meta.pos===15?'<a href="/books/ege/base-15.html">Как найти 100%</a>':'';
   host.querySelector('.task-first-course').insertAdjacentHTML('beforeend',
    `<p class="callout" data-ege-book><a href="/books/ege/base.html#try${meta.pos}">Книга · самостоятельная попытка №${meta.pos}</a>${lab?' · '+lab:''}</p>`);
  }
  // Keep the current draft and link back to the exact guided lesson.
  if(studyLink && /^https?:$/.test(root.location.protocol)){
   const experiments={
    1:['Места в автобусе','practice-change','practice-transport'],
    3:['Дни на диаграмме','data','practice-interval-data'],
    5:['Выбор билета','probability','practice-probability-opposite'],
    6:['Два тарифа','choice','practice-rental'],
    7:['Изменение за час','practice-graph-match','practice-graph-slope'],
    11:['Вытеснение воды','practice-pour','practice-displacement'],
    14:['Деление на дробь','fractions','practice-fraction-divide'],
    15:['Восстановить целое','percent','practice-percent-reverse'],
    20:['Вода и соль','motion','practice-mixture-water'],
    21:['Баллы за ответы','practice-integer-budget']
   };
   const lab=experiments[meta.pos];
   if(lab && lab.slice(1).includes(meta.id)){
    const href='../experiments/index.html?from='+encodeURIComponent(meta.id)+'#'+meta.pos;
    host.querySelector('.task-first-heading').insertAdjacentHTML('beforeend',
     `<a data-base-experiment href="${href}">Наглядный опыт · ${lab[0]}</a>`);
   }
  }
  const $=selector=>host.querySelector(selector),help=$('#taskHelp'),model=$('#taskModel'),steps=$('#taskSteps'),note=$('#taskNote');
  const answer=$('#answer');answer.value=u.finalDraft;
  // Supplementary work counts as help, never as completion of the exam lesson.
  if(learningCycle && root.self===root.top && /^https?:$/.test(root.location.protocol) &&
     !['board','learning','practice','embed','embedded','groupLesson','room','exam'].some(key=>query.has(key)) &&
     query.get('mode')!=='exam' && meta.pos===15 &&
     /^(?:percent|practice-fraction-percent|practice-percent-(?:part|whole|rate|change|reverse|chain))$/.test(meta.id)){
   const intro=root.document.createElement('a');
   intro.className='btn';
   intro.href='/trainers/prosto-procenty-6.html?from=ege-lesson&lesson='+meta.id+(studyLink?'&guide=steps':'');
   intro.textContent='Просто проценты с нуля';
   const noteVisit=()=>{
    if(!l.done)markHelp();
    // With no writable progress, keep the current draft open in this tab.
    if(root.document.getElementById('storage')?.hidden===false){
     intro.target='_blank';intro.rel='noopener';
    }
   };
   intro.addEventListener('click',noteVisit);
   intro.addEventListener('auxclick',event=>{if(event.button===1)noteVisit();});
   $('.task-first-help-actions').append(intro);
  }
  const studyButton=$('#new'),helpLabel=help.querySelector('summary'),stepsLabel=steps.querySelector('summary');
  if(desk){
   $('.task-first-course').classList.add('study-desk');
   offerMethod($('#methodOpening'),t,l.seed);
   stepsLabel.textContent='Разобрать по шагам';
   // Keep the active question near the condition. The rule and model stay optional.
   model.before(steps,$('#returnToAnswer'));
   if($('#taskIdea'))model.before($('#taskIdea'));
   const format='Введи число без единиц измерения. Десятичную дробь можно записать с запятой; обычную дробь — как 2/3.';
   if($('#answerFormat').textContent===format)$('#answerFormat').textContent='Число без единиц. Можно ввести дробь через / или с запятой.';
  }
  if(studyLink && journey?.next && $('[data-journey-next]')?.hash.startsWith('#lesson=')){
   $('[data-journey-next]').search='?guide=steps';
  }
  if(unfinished && !guiding){
   const helpActions=$('.task-first-help-actions');
   $('#answerForm').before(helpActions);
   const resume=$('#startSteps');
   resume.classList.add('primary');
   const info=root.document.createElement('p');
   info.id='bookResumeInfo';info.className='muted';
   info.textContent=l.help?'Записи к задаче сохранены. Можно продолжить разбор.':
     'Твоя запись сохранена. Если открыть шаги, эта попытка будет с помощью.';
   helpActions.before(info);
   resume.before($('#repairStep'));
  }
  if(guiding){
   // Use the original step checker and model. Keep a single input in view.
   $('.task-first-heading').append(studyButton);
   studyButton.style.marginBottom='.65rem';
   help.style.marginTop='.6rem';
   $('.task-first-help-body').prepend(steps);
   helpLabel.hidden=stepsLabel.hidden=$('#answerForm').hidden=true;
   $('#returnToAnswer').textContent='Ввести итог после разбора';
  }
  function finishGuide(){
   if(!guiding)return;
   guiding=false;
   $('.task-first-next').prepend(studyButton);
   studyButton.style.marginBottom=help.style.marginTop='';
   helpLabel.hidden=stepsLabel.hidden=$('#answerForm').hidden=false;
   $('#returnToAnswer').textContent='К итоговому ответу';
   refreshLearning();
  }
  if(learningCycle && root.self===root.top && new URLSearchParams(root.location.search).get('learning')!=='1') root.MathExamCourseExamples?.mount(host.querySelector('.task-first-problem'),'ege-baza',meta.id,markHelp);
  function refreshLearning() {
   if(!learningCycle)return;
   $('#repairStep').hidden=l.done||u.mistakes<2;
   $('#repairStep').textContent=l.step>=t.steps.length?'Вернуться к разобранным шагам':l.step?'Продолжить с шага '+(l.step+1):'Разобрать первый трудный шаг';
   const retry=$('#new'), next=$('[data-journey-next]');
   const repeatNotice=$('#variantStatus');
   repeatNotice.textContent=!l.done && u.repeatedVariant?'Сейчас доступен знакомый вариант. Повтор полезен, но не добавит новое самостоятельное решение.':'';
   repeatNotice.hidden=!repeatNotice.textContent;
   retry.textContent=u.repeatedVariant?'Повторить задачу этого типа':'Ещё задача этого типа';
   if(guiding)retry.textContent='Новая задача самостоятельно';
   $('#startSteps').hidden=guiding || l.done || !$('#repairStep').hidden;
   const info=$('#bookResumeInfo');
   if(info)info.hidden=l.done||u.helpOpen;
   if(!l.done)return;
   if($('#bookReplaceQuestion')){$('#bookReplaceQuestion').remove();studyButton.hidden=false;}
   const check=(l.checks||[]).findLast(c=>c && c.seed===l.seed && c.correct);
   const independent=check?.independent===true;
   const action=independent && next?next:retry;
   if(!independent && !u.repeatedVariant)retry.textContent='Решить похожую без подсказки';
   $('#answerForm').hidden=true;
   for(const control of $('#answerForm').elements)control.disabled=true;
   if(next)next.hidden=false;
   const slot=$('#completionAction');
   if(desk && $('#answerForm').previousElementSibling===help)slot.before($('#answerForm'),$('#feedback'));
   slot.hidden=false;
   slot.append(action);
   if(root.self===root.top)morePractice(slot,practiceRows(t.id));
   action.classList.add('primary');
   action.setAttribute('aria-describedby','feedback');
   $('#returnToAnswer').textContent='К результату задачи';
   const prompt=$('#guidedFinalPrompt');if(prompt)prompt.hidden=true;
   // Recreate the result for older completed lessons too. A saved draft may
   // belong to a much earlier renderer, so only echo a mathematically valid one.
   const lead=independent?'Верно с первой попытки.':'Верно.';
   if(t.id==='round' && t.params){
    const packs=D.counted(t.answer,'упаковке','упаковках','упаковках');
    const amount=D.counted(t.answer*t.params.pack,'тетрадь','тетради','тетрадей');
    u.feedback=`${lead} В ${packs} ${amount} — этого хватит.`;
   }else{
    const draft=u.finalDraft.trim();
    const accepted=root.PathPracticeView.answerChoices(t)?.find(choice=>choice.value===draft)?.label
     || (draft.length<=80 && D.correct(t,draft)?draft:root.PathPracticeView.answerText(t));
    u.feedback=`${lead} Ответ: ${accepted}.`;
   }
   u.feedbackKind='good';
   $('#feedback').innerHTML=M(u.feedback);
   $('#feedback').className='feedback good';
  }
  const feedback=(text,bad=false)=>{u.feedback=text;u.feedbackKind=bad?'bad':'good';$('#feedback').innerHTML=M(text);$('#feedback').className='feedback '+u.feedbackKind;refreshLearning();save();skillMap?.refresh();};
  $('#feedback').innerHTML=M(u.feedback);$('#feedback').className='feedback '+u.feedbackKind;
  function bindChoices(prefix,change) {
   const input=$('#'+prefix),buttons=host.querySelectorAll('[data-'+prefix+'-choice]');
   const redraw=()=>buttons.forEach(b=>b.setAttribute('aria-pressed',String(b.getAttribute('data-'+prefix+'-choice')===input.value)));
   buttons.forEach(b=>b.onclick=()=>{input.value=b.getAttribute('data-'+prefix+'-choice');change(input.value);redraw();});redraw();
  }
  const writeFinal=value=>{if(learningCycle && l.done)return;u.finalDraft=value.slice(0,10000);l.draft=u.finalDraft;save();};
  answer.oninput=()=>writeFinal(answer.value);bindChoices('answer',writeFinal);
  $('#answerForm').onsubmit=event=>{
   event.preventDefault();const value=answer.value;
   if(learningCycle && l.done)return;
   if(!value.trim())return feedback('Сначала запиши ответ на вопрос задачи.',true);
   if(l.done)return feedback('Этот вариант уже проверен. Нажми «Ещё задача этого типа».');
   const ok=D.correct(t,value),independent=!l.attempted&&!l.help&&!seen(t);
   l.attempted=true;expose(t);
   if(ok){
    root.EgeRemediation.clear?.();l.done=true;
    if(independent)l.independent++;
    l.checks=(l.checks||[]).concat({seed:l.seed,correct:true,independent}).slice(-100);
    if(learningCycle){
     refreshLearning();
     skillMap?.refresh();
     $('#completionAction .primary').focus();
    }else{
     feedback(independent?'Верно с первой попытки на новом варианте.':'Верно после помощи, повторного показа или исправления.');
    }
   }
   else{l.help=true;if(learningCycle)u.mistakes=Math.min(1000,u.mistakes+1);feedback(root.PathPracticeView.wrongFeedback(t,value,learningCycle?(desk&&t.id!=='round'&&retryMessage(t,value,t.steps.length)||learningFeedback(t,value)):'Пока неверно. Проверь, что нужно найти, знак и единицы. Если трудно, открой подсказку.'),true);root.EgeRemediation.show({id:meta.id,meta,task:t,value,expected:t.answer,openSteps});}
   save();
  };
  let mountedModel=false;
  function mountModel(){
   if(mountedModel)return;
   // An older cached validator rejects personal forecasts. Keep the saved
   // model intact until the matching scripts arrive instead of resetting it.
   const discoveryModel=t.model.kind==='percent-base'||t.model.kind==='solid'&&t.model.section;
   const discoveryReady=root.PathManagedState.supportsLearningDiscovery===true&&typeof root.PathModels.discovery==='function'&&typeof root.PathModels.discoveryMarkup==='function';
   const missingPlane=planeTasks.has(t.id)&&!root.PathPlanePractice?.supportsModel?.(t);
   if(missingPlane||(learningCycle&&discoveryModel&&!discoveryReady)){
    $('#model').innerHTML='<p role="status">Перезагрузи страницу, чтобы продолжить работу с моделью. Твоя работа сохранена.</p>';
    return;
   }
   // Reuse the existing strict model-state validator before returning any saved
   // value to an interactive model. Malformed optional UI state is not executed.
   let saved=null;try{saved=root.PathManagedState.model(u.model,t);}catch{u.model=null;}
   // Personal forecasts are opt-in: shared classrooms must keep the model
   // state accepted by the server and participants from the previous release.
   root.PathModels.mount($('#model'),t,{state:saved,learningDiscovery:learningCycle,onChange:value=>{u.model=value;markHelp();}});
   mountedModel=true;u.model=$('#model').pathModel?.getState()||null;save();
  }
  function refreshReasoningMap() {
   const map = $('#reasoningSkillMap');
   if (!map) return;
   map.querySelectorAll('[data-skill-state]').forEach((status, index) => {
    status.textContent = index < l.step ? '· проверено в разборе' : index === l.step ? '· следующий шаг' : '';
    if (index === l.step) status.parentElement.setAttribute('aria-current', 'step');
    else status.parentElement.removeAttribute('aria-current');
   });
   map.querySelector('#reasoningContinue').textContent = l.step >= t.steps.length ? 'Посмотреть разбор' : l.step ? 'Продолжить разбор' : 'Начать разбор';
  }
  function completedStepAnswer(step,index){
   const stored=u.stepAnswers[index];
   const choice=root.PathPracticeView.answerChoices(step)?.find(item=>item.value===stored);
   return choice?.label??stored??(step.a===undefined?'Условия выполнены':root.PathPracticeView.answerText(step));
  }
  // In a chain the second percentage is a fraction of a different amount.
  // Bars share one scale. Only givens and already verified amounts are shown.
  function priceBars(){
   const chain=t.id==='practice-percent-chain';
   if(!chain&&t.id!=='percent')return '';
   const price=chain?t.params.price:t.model.k*100;
   const rate=chain?t.params.p:Number(t.q.match(/(\d+)%/)?.[1]);
   if(!Number.isFinite(rate))return '';
   const next=price*(100+(chain?rate:-rate))/100;
   const max=l.step?Math.max(price,next):price;
   const bar=(name,n,active)=>`<div class="desk-price${active?' current':''}"><div>${name} · ${M(D.F(n))} ₽ ${active?'<b>100%</b>':''}</div><div aria-hidden="true"><span style="width:${100*n/max}%"></span></div></div>`;
   return `<div class="desk-bars">${bar('Сначала',price,!l.step)}${l.step?bar(chain?'После роста':'После скидки',next,true):''}</div>`;
  }
  function refreshDesk(body,step){
   const heading=body.querySelector('h2');
   heading.setAttribute('aria-live','polite');
   const rail=t.steps.map((_,i)=>`<i class="${i<l.step?'done':i===l.step?'now':''}"></i>`).join('');
   const bars=step?priceBars():'';
   const previous=step && l.step && !besideFigure && !bars
    ? `<p class="desk-previous">✓ ${M(t.steps[l.step-1].q)} <strong>${M(completedStepAnswer(t.steps[l.step-1],l.step-1))}</strong></p>`:'';
   heading.insertAdjacentHTML('afterend',`<div class="desk-rail" aria-hidden="true">${rail}</div>${step?bars+previous:''}`);
   if(!step){
    const final=$('#guidedFinalPrompt');
    final.textContent='Теперь запиши итоговый ответ на вопрос задачи. Черновик остался в поле ответа.';
    if(!u.finalDraft)final.textContent='Теперь запиши итоговый ответ на вопрос задачи.';
    $('#returnToAnswer').textContent=l.done?'К результату задачи':'Перейти к итоговому ответу';
    return;
   }
   if(!$('#stepAnswerForm'))return;
   const stepFormat=$('#stepAnswerFormat');
   if(stepFormat.textContent.startsWith('Введи число без единиц измерения.'))stepFormat.textContent='Число без единиц. Дробь можно ввести через / или с запятой.';
   $('#stepAnswerForm').append(stepFormat);
   $('#stepWhy').before($('#stepFeedback'));
   $('#stepWhy>summary').textContent='Подсказка к этому шагу';
   if(u.stepFeedback)$('#stepFeedback').classList.add('bad');
  }
  function renderSteps(){
   const step=t.steps[l.step],body=$('#taskStepsBody');
   if(studyLink)$('#startSteps').textContent=!step?'Посмотреть решение по шагам':
    l.step?'Продолжить с шага '+(l.step+1):'Начать с первого шага';
   $('#taskHint').innerHTML=M(hintText());
   if($('#methodOpening')){
    $('#methodOpening').hidden=guiding || l.step!==0;
    if(!guiding&&l.step!==0&&$('#methodDetails'))$('#methodDetails').open=true;
   }
   const history=`<ol class="steps">${t.steps.slice(0,l.step).map((s,index)=>`<li>${M(s.q)} <strong>${M(completedStepAnswer(s,index))}</strong><p>${M(s.why)}</p></li>`).join('')}</ol>`;
   const current=`${step?`${besideFigure?'':`<h2>Шаг ${l.step+1} из ${t.steps.length}</h2>`}${inputMarkup(step,'stepAnswer',step.q,meta.id==='round'?'Введи целое число.':besideFigure?'Введи число.':undefined,l.seed)}<details id="stepWhy"><summary>Почему именно так?</summary><p>${M(hintText())}</p><details><summary>Показать объяснение шага</summary><p>${M(step.why)}</p></details></details><p id="stepFeedback" class="feedback" role="status">${M(u.stepFeedback)}</p>`:`<h2>Разбор завершён</h2><p id="guidedFinalPrompt" ${learningCycle&&l.done?'hidden':''}>Запиши ответ в поле задачи выше.</p>`}`;
   if(besideFigure){
    const built=construction && (l.step>construction.at || (l.step===construction.at&&u.constructionDone===true));
    const waiting=construction && l.step===construction.at&&!built;
    const frame=practiceFigure ? root.PathPlanePractice.frame(t,l.step) : {svg:planeFigure(t,l.step,built),equation:step?workingEquation(t,l.step):''};
    const theorem=t.id==='practice-diameter-chord';
    const build=waiting?(theorem?`<p>${construction.action}</p><div class="actions"><button type="button" data-construct="yes">Он опирается на диаметр AB</button><button type="button" data-construct="no">Хорды AC и BC равны</button></div><p id="angleFeedback" role="status"></p>`:`<button type="button" data-construct="yes">${construction.action}</button>`):'';
    const previous=l.step?`<details class="plane-history"${step?'':' open'}><summary>Решение в тетради</summary>${built?`<p>${construction.reason}</p>`:''}${history}</details>`:'';
    body.innerHTML=`${step?`<h2 class="plane-step-title">Шаг ${l.step+1} из ${t.steps.length}</h2>`:''}${built&&l.step===construction.at?`<p>${construction.reason}</p>`:''}<div class="plane-work"><div>${frame.svg}</div><div>${build}${!waiting&&step?`<p class="working-equation">${M(frame.equation)}</p>`:''}${waiting?'':current}</div></div>${previous}`;
    if(waiting){
     body.querySelector('[data-construct="yes"]').onclick=()=>{markHelp();u.constructionDone=true;save();renderSteps();$('#stepAnswer')?.focus({preventScroll:true});};
     const other=body.querySelector('[data-construct="no"]');
     if(other)other.onclick=()=>{body.querySelector('#angleFeedback').textContent='Сравни стороны по условию. На какой отрезок опирается угол ACB?';};
    }
   } else if(desk){
    body.innerHTML=current+(l.step?'<details class="desk-record"><summary>Моё решение · '+l.step+' из '+t.steps.length+'</summary>'+history+'</details>':'');
   } else body.innerHTML=guiding && step ? current+(l.step?'<details><summary>Пройденные шаги</summary>'+history+'</details>':'') : history+current;
   if(desk)refreshDesk(body,step);
   if(guiding && step){
    const title=body.querySelector('h2'),form=$('#stepAnswerForm');
    if(title)title.classList.add('plane-step-title');
    if(form){
     form.querySelector('label').style.marginTop='.3rem';
     form.append($('#stepAnswerFormat'));
    }
   }
   if(guiding && !step){
    finishGuide();
    if(!desk)($('[data-answer-choice]')||answer).focus();
   }
   refreshReasoningMap();
   skillMap?.refresh();
   if(!step||!$('#stepAnswer'))return;
   const field=$('#stepAnswer');field.value=u.stepDraft;
   const writeStep=value=>{u.stepDraft=value.slice(0,10000);save();};field.oninput=()=>writeStep(field.value);bindChoices('stepAnswer',writeStep);
   $('#stepAnswerForm').onsubmit=event=>{
    event.preventDefault();
    const value=field.value;
    if(!value.trim()){
     $('#stepFeedback').textContent='Сначала ответь на вопрос этого шага.';
     return;
    }
    markHelp();
    if(D.correct(step,value)){
     root.EgeRemediation.clear?.();
     u.stepAnswers[l.step]=value;
     l.step++;
     u.stepDraft='';u.stepFeedback='';u.whyOpen=false;
     if(l.step===t.steps.length)l.guided++;
     save();
     renderSteps();
     const control=$('#taskStepsBody [data-stepAnswer-choice]')||$('#stepAnswer')||$('#taskStepsBody [data-construct]');
     if(control){
      control.focus({preventScroll:true});
      if(desk)control.scrollIntoView?.({block:'nearest'});
     }else if(desk && help.open && steps.open){
      const final=$('#completionAction .primary')||$('[data-answer-choice]')||answer;
      final.focus();
      final.scrollIntoView?.({block:'center'});
     }
    }else{
     const fallback=desk
      ? retryMessage(t,value,l.step)||'Проверь этот шаг. '+hintText()
      : 'Проверь этот шаг. '+(route||planeTasks.has(t.id) ? hintText() : step.why);
     u.stepFeedback=root.PathPracticeView.wrongFeedback(step,value,planeFeedback(t,value,l.step)||fallback);
     $('#stepFeedback').innerHTML=M(u.stepFeedback);
     $('#stepFeedback').className='feedback bad';
     root.EgeRemediation.show({id:meta.id,meta,task:t,stepIndex:l.step,value,expected:step.a,feedback:$('#stepFeedback')});
     if(desk){
      const reminder=$('#stepFeedback + #ege-remediation');
      const repeated=reminder?.querySelector('p');
      if(repeated?.textContent===hintText())repeated.hidden=true;
      $('#stepFeedback').scrollIntoView?.({block:'nearest'});
     }
     save();
    }
   };
   const why=$('#stepWhy');why.open=u.whyOpen;why.querySelector('summary').addEventListener('click',()=>{if(!why.open)markHelp();});why.ontoggle=()=>{if(!root.document||!why.isConnected)return;u.whyOpen=why.open;if(why.open)markHelp();else save();};
  }
  renderSteps();
  const bindDisclosure=(element,key,onOpen)=>{
   element.open=u[key];
   element.querySelector('summary').addEventListener('click',()=>{u[key]=!element.open;if(u[key])markHelp();else save();});
   element.ontoggle=()=>{if(!root.document||!element.isConnected)return;u[key]=element.open;if(element.open){markHelp();onOpen?.();}else save();if(element===help)element.querySelector('summary').textContent=element.open?'Скрыть подсказку':'Подсказка к задаче';};
   if(element.open)onOpen?.();
  };
  bindDisclosure(help,'helpOpen');bindDisclosure(model,'modelOpen',mountModel);bindDisclosure(steps,'stepsOpen',()=>{
   // Asking for the guided solution also asks for the concrete instruction.
   if(!guiding&&!desk&&$('#methodDetails'))$('#methodDetails').open=true;
   if(desk && root.document.activeElement===stepsLabel){
    ($('#taskStepsBody [data-stepAnswer-choice]')||$('#stepAnswer')||$('#taskStepsBody [data-construct]')||$('#returnToAnswer')).focus();
   }
  });
  // Only an explicit guided session hides the final form. If a learner
  // resumes two drafts or expands help manually, keep both answers editable
  // and place the saved final answer below the current step.
  if(desk){
   const problem=$('.task-first-problem'),form=$('#answerForm'),result=$('#feedback');
   const restoreLayout=()=>{
    if(!problem.isConnected)return;
    const expanded=help.open && steps.open;
    if(!expanded)problem.classList.remove('focus-steps');
    const dual=expanded && !guiding && !problem.classList.contains('focus-steps') && !l.done;
    if(dual && form.previousElementSibling!==help)help.after(form,result);
    if(!dual && form.previousElementSibling===help)$('#completionAction').before(form,result);
   };
   help.addEventListener('toggle',restoreLayout);
   steps.addEventListener('toggle',restoreLayout);
   restoreLayout();
  }
  const openSteps=()=>{
   if(desk)$('.task-first-problem').classList.add('focus-steps');
   root.EgeRemediation.clear?.();
   $('#bookResumeInfo')?.remove();
   help.open=true;u.helpOpen=true;steps.open=true;u.stepsOpen=true;
   markHelp();
   const field=$('#taskStepsBody [data-stepAnswer-choice]')||$('#stepAnswer')||$('#taskStepsBody [data-construct]');
   field?.focus({preventScroll:true});
   const start=desk?$('.task-first-problem'):steps;
   const compact=desk && field && field.getBoundingClientRect().bottom-start.getBoundingClientRect().top<root.innerHeight-110;
   (compact?start:steps).scrollIntoView?.({block:compact?'start':'center',behavior:desk||besideFigure||root.matchMedia?.('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
  };
  $('#startSteps').onclick=openSteps;
  // The route describes the guided steps of this variant. Exam and board modes
  // keep using their existing renderer and progress rules.
  const route = learningCycle && root.self === root.top && new URLSearchParams(root.location.search).get('learning') !== '1'
    ? root.PathTaskHints?.reasoningRoute?.(meta.id) : null;
  if (route?.length === t.steps.length) {
   const prerequisite = {
    'practice-mushroom-count': ['logic', 'Повторить контрпримеры в №8'],
    'practice-vase-order': ['practice-sets', 'Потренировать подсчёт общих элементов']
   }[meta.id];
   const skills = root.EgeBazaSkillMaps?.forLesson(meta.id)?.skills || [];
   const skillsMarkup = skills.map(skill => `<p data-skill-node="${E(skill.id)}"><strong>${E(skill.title)}</strong><br>${E(skill.description)}</p>`).join('');
   const link = prerequisite ? `<p><a href="#lesson=${prerequisite[0]}" target="_blank" rel="noopener">${prerequisite[1]} (новая вкладка)</a></p>` : '';
   host.querySelector('.task-first-problem').insertAdjacentHTML('afterend', `<details id="reasoningSkillMap" class="panel" data-ege-skill-map="${E(meta.id)}">
    <summary>Карта навыков</summary>
    ${skillsMarkup}
    <ol class="steps">${route.map(skill => `<li>${E(skill)} <small class="muted" data-skill-state></small></li>`).join('')}</ol>
    <button id="reasoningContinue" type="button"></button>${link}
   </details>`);
   const reasoningMap = $('#reasoningSkillMap');
   const reveal = () => { if (!l.help) markHelp(); };
   reasoningMap.querySelector('summary').addEventListener('click', () => { if (!reasoningMap.open) reveal(); });
   reasoningMap.addEventListener('toggle', () => { if (reasoningMap.open && reasoningMap.isConnected) reveal(); });
   $('#reasoningContinue').onclick = openSteps;
   refreshReasoningMap();
  }
  if(learningCycle){bindDisclosure($('#taskIdea'),'ideaOpen');$('#repairStep').onclick=openSteps;refreshLearning();}
  help.querySelector('summary').textContent=help.open?'Скрыть подсказку':'Подсказка к задаче';
  $('#returnToAnswer').onclick=()=>{
   finishGuide();
   if(desk){$('.task-first-problem').classList.remove('focus-steps');steps.open=false;u.stepsOpen=false;}
   help.open=false;u.helpOpen=false;save();
   const target=$('#completionAction .primary')||$('[data-answer-choice]')||answer;
   target.focus();
  };
  note.open=u.noteOpen;note.ontoggle=()=>{if(!root.document||!note.isConnected)return;u.noteOpen=note.open;save();};$('#note').value=l.note;$('#note').oninput=event=>{l.note=event.target.value.slice(0,10000);save();};
  $('#typeSelect').onchange=event=>context.setHash('lesson='+event.target.value);
  function startIndependent(){
   if(studyLink && /^https?:$/.test(root.location.protocol)){
    // Explicitly switching to a new independent task must survive a reload.
    const entry=new URL(root.location.href);
    entry.searchParams.delete('guide');
    root.history.replaceState(root.history.state,'',entry.href);
   }
   fresh(meta.id);
   if(learningCycle) {
    const heading=host.querySelector('.task-first-problem>.task');
    if(heading){heading.tabIndex=-1;heading.focus();}
   }
  }
  studyButton.onclick=()=>{
   if(!studyLink || l.done || !(u.finalDraft || u.legacyDraft || u.stepDraft || l.step))return startIndependent();
   // A fresh seed replaces both input buffers. Give the learner a way back.
   const question=root.document.createElement('div');
   question.className='callout';
   question.id='bookReplaceQuestion';
   question.innerHTML='<p>В новой задаче будут другие числа. Текущий черновик и шаги этого решения сотрутся.</p><div class="actions"><button type="button" id="bookStay">Продолжить эту задачу</button><button type="button" id="bookReplace">Начать новую</button></div>';
   studyButton.hidden=true;
   studyButton.after(question);
   $('#bookStay').onclick=()=>{question.remove();studyButton.hidden=false;studyButton.focus();};
   $('#bookReplace').onclick=startIndependent;
   $('#bookStay').focus();
  };
  if($('#moreGuided'))$('#moreGuided').onclick=()=>{const target=meta.id==='equations'?'equations-linear':meta.id;context.setHash('lesson='+target);fresh(target);host.querySelector('#taskHelp>summary')?.click();host.querySelector('#taskSteps>summary')?.click();};
  if(root.EgeReferenceUI){
   const ids=root.EgeReferenceData.sheetsForTask?.(t)||root.EgeReferenceUI.forLesson(meta.id);
   root.EgeReferenceUI.attach(host.querySelector('.task-first-problem'),{sheetIds:ids,lessonId:meta.id,referenceBase:'../reference/',onReveal:markHelp});
  }

  if(learningCycle&&root.self===root.top&&new URLSearchParams(root.location.search).get('learning')!=='1'){
   const reasoningMap=$('#reasoningSkillMap');
   if(reasoningMap){
    root.EgeBazaSkillMap?.attachSelfCheck(reasoningMap,meta.id);
   }else{
    const target=$('.task-first-skill-map');
    skillMap=root.EgeBazaSkillMap?.attach(target,{lessonId:meta.id,lesson:l,task:t,onReveal:markHelp,onSteps:openSteps})||null;
   }
  }
  save();
 }
 root.PathTaskFirst={mount,valid,question,learningFeedback};
})(window);
