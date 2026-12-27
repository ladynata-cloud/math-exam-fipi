/* Guided justifications for the public task №17. No automatic grading of free text. */
(function(root){
'use strict';
const choose=(ask,answer,wrong,hint,more,why,marks={})=>({ask,answer,wrong,hint,more,why,marks});
const write=(type,...args)=>({...choose(...args),type});
const plans={
 similarity:{
  goal:'Доказать подобие ADE и ABC. Найдём две пары равных углов.',
  steps:[
   write('angle','Угол DAE виден и в большом треугольнике. Назови его буквами A, B, C.','BAC',{
    ABC:'Буква B в середине означает вершину B. Где сходятся лучи AD и AE?',
    BCA:'Это угол при C. Какая вершина у обоих треугольников общая?'
   },'Встань в точке A. Продолжи лучи AD и AE до вершин большого треугольника.',
   'Вершину угла пиши в середине. D лежит на AB, а E на AC. Какими буквами заменить D и E?',
   'Лучи AD и AB совпадают, как и лучи AE и AC. Поэтому ∠DAE = ∠BAC.',{arcs:['DAE']}),
   choose('Зачем дано DE ∥ BC? Как обосновать равенство ∠ADE и ∠ABC?',
   'Это соответственные углы при секущей AB.',{
    'Это вертикальные углы.':'У вертикальных углов общая вершина. Сравни вершины D и B.',
    'Внутренние односторонние углы всегда равны.':'Для внутренних односторонних углов известна сумма. Проследи направление лучей DA и BA.'
   },'Найди прямую, пересекающую DE в точке D, а BC в точке B.',
   'Мысленно сдвинь угол при B вдоль BA к D. Куда теперь направлены его стороны?',
   'При DE ∥ BC и секущей AB соответственные углы ADE и ABC равны. Оба прямые.',{right:['ADE']}),
   write('order','Дополни запись по двум равным углам. △ADE ∼ △… Сохрани порядок вершин.','ABC',{
    ACB:'Второй идёт D с прямым углом. Какая вершина большого треугольника соответствует D?',
    BAC:'В начале записи стоит A. Начни с соответствующей ей вершины.'
   },'Сначала поставь общую вершину. Следом укажи вершину прямого угла.',
   'Сопоставь углы при A и при D. Для вершины E останется одна буква.',
   'По двум углам △ADE ∼ △ABC. Вершинам A, D, E соответствуют A, B, C.',{fill:['ADE']}),
   write('side','Переход к пункту б). Какой стороне большого треугольника соответствует DE?','BC',{
    AB:'AB соответствует AD. Проверь обе буквы в паре DE.',
    AC:'AC соответствует AE. Воспользуйся второй и третьей буквами записи подобия.'
   },'Найди в записи подобия буквы под D и E.',
   'У стороны DE нет вершины A. У сходственной ей стороны тоже не должно быть A.',
   'Сходственные стороны пропорциональны. Значит, DE/BC = AD/AB.',{lines:['DE','BC']})
  ],
  checks:['Указано, какие лучи совпадают.','Второе равенство углов объяснено через параллельность.','Назван признак подобия, вершины записаны в согласованном порядке.'],
  other:'Другую пару дают ∠AED и ∠ACB при секущей AC. Вместе с общим углом A этого достаточно. Для проверки площади можно взять половину произведения катетов AD и DE.'
 },
 tangents:{
  goal:'Доказать, что OP перпендикулярна TU и проходит через середину TU.',
  steps:[
   write('side','Начнём с центра O. Какой ещё радиус на рисунке равен OT?','OU',{
    OP:'Точка P вне окружности. Радиус заканчивается на окружности.',
    PT:'PT касается окружности. Найди отрезок от центра до второй точки касания.'
   },'Найди на окружности другую точку касания и соедини её с O.',
   'Один конец искомого отрезка — центр, другой — точка касания, отличная от T.',
   'OT = OU как радиусы одной окружности. Значит, O равноудалена от T и U.',{ticks:[['OT','OU']]}),
   choose('Что позволяет сравнить PT и PU до доказательства пункта а)?',
   'Это отрезки касательных из одной точки P.',{
    'PT и PU — радиусы.':'Радиус идёт из центра O. Что сказано в условии о прямых PT и PU?',
    'OP уже делит хорду TU пополам и перпендикулярна ей.':'Это наша цель. Возьми свойство, которое следует непосредственно из касания.'
   },'Какая общая внешняя точка есть у двух касательных?',
   'Сравни положение PT и PU относительно окружности. Сколько общих точек с окружностью у каждой из этих прямых?',
   'Отрезки касательных из одной точки равны. PT = PU, поэтому P тоже равноудалена от T и U.',{ticks:[['PT','PU']]}),
   choose('На какой прямой лежат все точки, равноудалённые от T и U?',
   'На серединном перпендикуляре к TU.',{
    'На самой прямой TU.':'На TU только её середина подходит. Нам нужна целая прямая через две другие точки.',
    'На любой прямой через середину TU.':'Одного прохождения через середину мало. Под каким углом надо пересечь хорду?'
   },'Представь, что складываешь лист так, чтобы точки T и U совпали. Где пройдёт сгиб?',
   'Сгиб пересекает отрезок в середине и образует с ним прямой угол. Вспомни название такой прямой.',
   'По обратному свойству серединного перпендикуляра O и P лежат на серединном перпендикуляре к TU.',{lines:['OP']}),
   choose('Почему именно прямая OP совпадает с этим перпендикуляром?',
   'Две различные точки O и P определяют единственную прямую.',{
    'Вполне достаточно того, что O — центр.':'Через O проходит много прямых. Какая вторая точка фиксирует нужную прямую?',
    'Любая прямая через P делит хорду пополам.':'Например, PT пересекает хорду в конце T. Какое свойство у O и P общее?'
   },'Какие две точки мы уже поместили на одну прямую?',
   'O внутри окружности, P вне её. Сколько прямых можно провести через две разные точки?',
   'O и P различны. Значит, OP и есть серединный перпендикуляр. В точке H пересечения с TU получаем OP ⟂ TU и TH = HU.',{right:['THP'],ticks:[['TH','HU']]})
  ],
  checks:['Равенства радиусов и касательных обоснованы отдельно.','Объяснено, почему условие равноудалённости выполнено для двух точек.','Получены и прямой угол, и равенство половин хорды.'],
  other:'Радиусы OT и OU перпендикулярны касательным в точках касания. Прямоугольные треугольники OTP и OUP равны по гипотенузе OP и катету OT = OU. Поэтому OP делит угол TOU пополам. В равнобедренном треугольнике TOU такая биссектриса является высотой и медианой.'
 },
 cyclic:{
  goal:'Доказать, что все четыре вершины трапеции ABCD лежат на одной окружности.',
  steps:[
   choose('Какое равенство гарантирует существование окружности для выпуклого четырёхугольника ABCD?',
   '∠A + ∠C = 180°',{
    '∠B + ∠C = 180°':'Это верно в любой трапеции с AB ∥ CD. Для признака вписанного четырёхугольника нужна другая пара углов.',
    '∠A + ∠B + ∠C + ∠D = 360°':'Это верно для всех выпуклых четырёхугольников. Какое условие отличает вписанный?'
   },'Найди две вершины, соединённые диагональю AC.',
   'Вспомни сумму противоположных углов вписанного четырёхугольника. Здесь используется обратное утверждение.',
   'Достаточно получить в выпуклой трапеции сумму 180° у противоположных углов A и C.',{lines:['AC']}),
   write('point','Углы при одном основании равнобедренной трапеции равны. У какой другой вершины угол равен углу A?','B',{
    C:'C находится у другого основания. Найди второй конец AB.',
    D:'AD — боковая сторона. Проследи именно основание, проходящее через A.'
   },'Из двух параллельных сторон выбери ту, где лежит A.',
   'Проведи пальцем от A вдоль нижнего основания. У какой буквы закончится отрезок?',
   'AD = BC, поэтому трапеция равнобедренная. При основании AB углы DAB и ABC равны.',{arcs:['DAB','ABC']}),
   choose('Почему ∠ABC + ∠BCD = 180°?',
   'Это внутренние односторонние углы при AB ∥ CD и секущей BC.',{
    'Они смежные.':'У смежных углов одна вершина. Здесь вершины разные, B и C.',
    'ABCD уже вписан в окружность.':'Мы ещё доказываем существование окружности. Кроме того, B и C соседние. Найди параллельные стороны.'
   },'Проведи взглядом от B к C. Какие прямые пересекает BC?',
   'Оба внутренних угла лежат с одной стороны от BC. Вспомни их сумму при двух параллельных основаниях.',
   'При AB ∥ CD и секущей BC сумма внутренних односторонних углов ABC и BCD равна 180°.',{lines:['BC']}),
   choose('Как получить нужную пару противоположных углов?',
   'В сумме ∠B + ∠C заменю ∠B на равный ему ∠A.',{
    'Сложу равные углы A и B.':'Два равных угла не всегда дают 180°. Найди уже известную сумму с углом C.',
    'Заменю ∠C на ∠A, поскольку они противоположные.':'Противоположные углы не обязаны быть равны. Какие углы мы действительно сравнили?'
   },'Запиши ∠B + ∠C = 180°. Угол C нужно сохранить.',
   'Замени первое слагаемое углом при том же основании. Проверь, что новые вершины соединены диагональю.',
   'Подставляя ∠A = ∠B, получаем ∠A + ∠C = 180°. По признаку вписанного четырёхугольника около ABCD можно описать окружность.',{lines:['AD','CD']}),
   choose('Переход к пункту б). Как получить прямоугольный треугольник с гипотенузой AC и катетом на AB?',
   'Опустить из C высоту CK на AB.',{
    'Считать AC перпендикулярной AB.':'Тогда AC была бы катетом. Где должен быть прямой угол, если AC — гипотенуза?',
    'Взять готовый треугольник ADH.':'В треугольнике ADH нет точки C. Как провести вторую высоту?'
   },'Одна вершина искомого треугольника — A, другая — C. Найди проекцию C на AB.',
   'На AB нужна точка K, в которой новый отрезок образует прямой угол с AB. Соедини её с верхней вершиной диагонали.',
   'Проведём CK ⟂ AB. Проекцией AC будет AK. В прямоугольнике DHKC отрезок HK равен CD.',{lines:['AK']})
  ],
  checks:['Названо основание, при котором углы равны.','Указаны секущая и две параллельные прямые.','Условие о сумме углов получено именно для противоположных вершин.'],
  other:'Можно начать с другого основания. При CD равны углы C и D. Односторонние углы A и D в сумме дают 180°. Замени D на C и примени тот же признак.'
 },
 bisector:{
  goal:'Доказать через площади, что BD/DC = AB/AC.',
  steps:[
   choose('Какие треугольники лучше сравнить, чтобы получить BD/DC при общей высоте?',
   'ABD и ACD с основаниями BD и DC.',{
    'ABC и ABD с основаниями BC и BD.':'Высота общая, но в сравнении появляется вся сторона BC. Для второго основания нужен только отрезок DC.',
    'ABD и ACD с основаниями AB и AC.':'Тогда высоты проведены к разным прямым. Начни с двух частей одной стороны BC.'
   },'Нужны два основания на одной прямой и общая вершина вне неё.',
   'Найди треугольники по обе стороны от AD. Какие из их сторон лежат на BC?',
   'У треугольников ABD и ACD основания BD и DC лежат на BC. Высота из A одна и та же, поэтому S(ABD)/S(ACD) = BD/DC.',{fill:['ABD','ACD'],lines:['BD','DC']}),
   write('side','Теперь используем площадь через две стороны и синус угла между ними. Какую сторону при A оба треугольника имеют общей?','AD',{
    AB:'AB входит в первый треугольник. Поищи сторону, по которой фигуры соприкасаются.',
    AC:'AC входит во второй треугольник. Где проходит граница двух частей?'
   },'Какая сторона принадлежит и ABD, и ACD?',
   'От общей вершины A проведи отрезок к точке деления стороны BC.',
   'По формуле площади получаем S(ABD) = ½ · AB · AD · sin ∠BAD и S(ACD) = ½ · AC · AD · sin ∠DAC.',{lines:['AD']}),
   write('angle','Какой угол в треугольнике ACD равен ∠BAD по определению биссектрисы?','DAC',{
    ACD:'Здесь вершина C. Какой угол делит пополам биссектриса AD?',
    ADC:'Это угол при D. Биссектриса выходит из другой вершины.',
    BAC:'Это весь исходный угол. Нам нужна только его вторая половина.'
   },'Одна сторона угла — луч AD. Найди второй луч в треугольнике ACD.',
   'Угол при A должен лежать по другую сторону от AD по сравнению с углом BAD.',
   'Поскольку AD — биссектриса, ∠BAD = ∠DAC. Их синусы равны и положительны.',{lines:['AB','AC']}),
   choose('Раздели площадь ABD на площадь ACD. Что останется после сокращения одинаковых множителей при любых длинах сторон?',
   'AB/AC',{
    'AC/AB':'Перепутан порядок деления. Какая из сторон входит в площадь числителя ABD?',
    'AB²/AC²':'Квадрат коэффициента относится к подобным треугольникам. Сколько раз множитель AB входит в формулу площади ABD?'
   },'В каждой площади зачеркни ½, общую сторону и синус половины угла A.',
   'Оставь в числителе сторону первого треугольника, в знаменателе — второго. Сравни с первым шагом.',
   'Сократив ½, AD и равные синусы, получаем S(ABD)/S(ACD) = AB/AC. Вместе с первым равенством это даёт BD/DC = AB/AC.',{fill:['ABD','ACD']})
  ],
  checks:['Указана общая высота из A к основаниям на прямой BC.','Объяснено, как выразить те же площади через AB и AC с общим множителем.','Сопоставлены два выражения для одного отношения. Порядок сохранён.'],
  other:'Другой путь через площади. Точка D на биссектрисе равноудалена от сторон угла A. Поэтому высоты из D к прямым AB и AC равны. Берём AB и AC за основания и сразу получаем S(ABD)/S(ACD) = AB/AC. Сравнение по основаниям BD и DC завершает доказательство.'
 },
 cevians:{
  goal:'Доказать равенство площадей ABG и CBG. Чевиана соединяет вершину с точкой на противоположной стороне.',
  steps:[
   write('side','Чтобы увидеть на чертеже оба треугольника ABG и CBG, какой отрезок надо добавить?','CG',{
    BG:'Отрезок BG уже лежит на BE. Какой стороны ещё нет у треугольника CBG?',
    DG:'DG лежит на AD. Какие две вершины треугольника CBG пока не соединены?',
    AG:'AG уже есть на AD. Проверь треугольник CBG.'
   },'Проследи путь от B к C и далее к G. Где нет линии?',
   'У треугольника CBG уже есть BC и BG. Замкни контур.',
   'Проведём CG. Теперь видны обе фигуры с общей стороной BG.',{lines:['CG']}),
   choose('Какие отрезки равны по условию о середине?',
   'AE и EC.',{
    'BG и GE.':'Медиана BE делит пополам противоположную сторону. Сама медиана не обязана делиться пополам.',
    'BD и DC.':'По условию точка D делит BC в заданном отношении. Какая точка названа серединой?'
   },'Укажи сторону, на которой лежит E.',
   'Вопрос о двух частях AC. Они имеют один общий конец E.',
   'E — середина AC, следовательно, AE = EC.',{lines:['AE','EC']}),
   choose('Какую пару площадей можно сразу приравнять, если взять высоту из B к прямой AC?',
   'S(ABE) и S(CBE).',{
    'S(ABG) и S(CBG).':'У этих треугольников нет оснований на прямой AC. Их равенство предстоит доказать.',
    'S(AGE) и S(CGE).':'Эти площади тоже равны, но к ним нужна высота из G. Выбери пару с вершиной B.'
   },'За основания возьми AE и EC. Вершина напротив каждого основания одна и та же.',
   'Соедини мысленно точку B с обоими концами AE, затем с обоими концами EC.',
   'При равных основаниях AE и EC и общей высоте из B имеем S(ABE) = S(CBE).',{fill:['ABE','CBE']}),
   write('point','Из какой вершины будет общей высота к AC у малых треугольников AGE и CGE?','G',{
    E:'Точка E лежит на прямой оснований. Нужна вершина вне этой прямой.',
    B:'Из B сравнивали большие треугольники. Найди общую вершину малых, которая не лежит на AC.'
   },'Основания AE и EC сохраняются. Какая общая вершина осталась у малых треугольников?',
   'Найди точку пересечения AD и BE. Она лежит вне AC и принадлежит обоим малым треугольникам.',
   'По тем же основаниям и общей высоте из G имеем S(AGE) = S(CGE).',{fill:['AGE','CGE']}),
   choose('Как получить площади ABG и CBG из двух доказанных равенств?',
   'Вычесть из каждой большой площади соответствующую малую.',{
    'Сложить большую и малую площади с каждой стороны.':'Малая фигура уже внутри большой. При сложении она учитывается дважды.',
    'Принять G за середину BE.':'Условие этого не даёт. Перечисли, из каких частей состоит каждый большой треугольник.'
   },'Какую часть ABE надо убрать, чтобы остался ABG? Убери такую же по площади часть из CBE.',
   'Так как G между B и E, имеем S(ABE) = S(ABG) + S(AGE). Запиши аналогичную сумму для CBE.',
   'G лежит на BE. Вычитаем равные малые площади из равных больших. Остаётся S(ABG) = S(CBG).',{fill:['ABG','CBG']})
  ],
  checks:['Проведён CG и использовано условие о середине AC.','Площади сопоставлены по равным основаниям. Оба раза названа общая высота.','Объяснено, какие части вычитаются и почему остаются нужные треугольники.'],
  other:'Более короткий путь. Возьми общее основание BG. При центральной симметрии относительно E точка A переходит в C, а прямая BG проходит через E и переходит в себя. Поэтому расстояния от A и C до BG равны. Получаем равные площади.'
 },
 altitude:{
  goal:'Доказать AH² = BH · HC и AB² = BH · BC. Для каждой формулы выберем свою пару треугольников.',
  steps:[
   write('angle','Какой острый угол треугольника CAH равен ∠ABH?','CAH',{
    ACH:'Угол при C вместе с углом при B даёт 90°. Найди второй острый угол в CAH.',
    AHC:'Это прямой угол. Разыщи острый угол, который вместе с ∠BAH составляет 90°.'
   },'В треугольнике ABH из 90° вычти ∠BAH. Теперь вычти тот же угол из ∠BAC.',
   'Один угол дополняет ∠BAH до 90° в треугольнике ABH. Второй дополняет его внутри прямого угла при A.',
   'В прямоугольном ABH имеем ∠ABH = 90° − ∠BAH. Так как ∠BAC прямой, ∠CAH равен той же разности.',{arcs:['ABH','CAH']}),
   write('order','У обоих малых треугольников прямой угол при H. Сохрани порядок вершин. △ABH ∼ △…','CAH',{
    ACH:'H поставлена верно. Угол при B соответствует какому углу правого треугольника?',
    CHA:'H должна стоять на месте H, ведь оба прямых угла при ней.',
    CBA:'Ты сравниваешь с большим треугольником. Начни со второго малого.'
   },'Поставь H на третье место. На второе место поставь вершину угла, равного ∠ABH.',
   'Сравниваем два малых треугольника. Сопоставь B с A, а H с H. Какая буква ещё не использована?',
   'Так как AH ⟂ BC, оба угла при H прямые. По двум углам △ABH ∼ △CAH.',{fill:['ABH','CAH']}),
   write('side','Дополни равенство отношений сходственных сторон BH/AH = AH/…','HC',{
    BH:'BH лежит в первом треугольнике. Найди сторону второго, соответствующую AH первого.',
    AC:'AC — гипотенуза. Катету AH в первом треугольнике соответствует катет во втором.',
    BC:'BC относится к большому треугольнику. Мы сравниваем два малых.'
   },'В записи △ABH ∼ △CAH отметь первую и третью буквы каждой тройки.',
   'В числителе справа отрезок AH первого треугольника. A переходит в C, а H остаётся на месте.',
   'Из подобия BH/AH = AH/HC. Умножая на AH · HC, получаем AH² = BH · HC.',{lines:['BH','HC']}),
   choose('Для второй формулы сравним ABH с исходным треугольником. Какая пара углов, кроме прямых, совпадает?',
   '∠ABH и ∠ABC, поскольку лучи BH и BC совпадают.',{
    '∠BAH и ∠BAC, поскольку у них общая вершина.':'AH проходит внутри угла BAC. Совпадает только одна сторона этих углов.',
    '∠AHB и ∠ABC, поскольку обе вершины лежат на BC.':'Угол при H прямой, угол B острый. Найди одинаковые лучи из B.'
   },'Найди общую вершину, в которой один луч идёт к A, а другой вдоль гипотенузы.',
   'Точка H между B и C. В каком направлении из B видны H и C?',
   '∠ABH = ∠ABC, так как H лежит на BC. Кроме того, ∠AHB = ∠CAB = 90°.',{lines:['BA','BC']}),
   write('order','Как записать вершины большого треугольника по порядку соответствия? △ABH ∼ △…','CBA',{
    ABC:'Вершина B поставлена верно, но прямому углу при H должен соответствовать прямой угол при A.',
    CAH:'Это второй малый треугольник. Понадобятся все вершины исходного.',
    BCA:'Прямой угол при A стоит на месте. Проверь, где должен быть общий угол B.'
   },'Общий угол даёт B на втором месте. Сопоставь прямые углы.',
   'В исходном треугольнике A — вершина прямого угла. Поставь её на место H, выбери оставшуюся первую букву.',
   'По двум углам △ABH ∼ △CBA. Катет BH первого соответствует AB второго.',{fill:['ABH']}),
   write('side','Какой отрезок поставить в знаменатель? BH/AB = AB/…','BC',{
    AC:'AC — катет большого треугольника. Отрезок AB в малом лежит напротив прямого угла.',
    AH:'AH относится к малому треугольнику. Понадобится гипотенуза большого.',
    HC:'HC — только часть гипотенузы. Запиши всю сторону напротив прямого угла.'
   },'Чему соответствует гипотенуза AB первого треугольника во втором?',
   'В записи △ABH ∼ △CBA возьми первые две буквы каждого треугольника.',
   'Из подобия BH/AB = AB/BC. Перемножаем крест-накрест и получаем AB² = BH · BC.',{lines:['AB','BC']})
  ],
  checks:['Равенство острых углов объяснено, прямые углы указаны.','Из подобия малых треугольников выведена формула для AH².','По подобию ABH и большого треугольника выведена формула для AB².'],
  other:'Алгебраический путь. По теореме Пифагора AB² + AC² = BC². Подставим AB² = AH² + BH², AC² = AH² + HC² и BC = BH + HC. После раскрытия скобок получаем 2AH² = 2BH · HC. Теперь AB² = BH · HC + BH² = BH · BC.'
 }
};

const html=s=>String(s).replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
const formats={angle:'Три буквы, вершина в середине',order:'Три буквы в порядке соответствия',side:'Две буквы в любом порядке',point:'Одна буква'};
const equivalent={А:'A',В:'B',Б:'B',С:'C',Д:'D',Е:'E',Г:'G',Н:'H',О:'O',Р:'P',П:'P',Т:'T',У:'U'};
const letters=raw=>raw.toUpperCase().replace(/\s/g,'').replace(/^[∠△Δ]/,'').replace(/[А-Я]/g,l=>equivalent[l]||l);
function same(s,a,b){
 return a===b||((s.type==='side'||s.type==='angle')&&[...a].reverse().join('')===b);
}
function inputResult(s,raw,names){
 const value=letters(raw);
 if(!value||value.length!==s.answer.length||[...value].some(l=>!names.includes(l))){
  return {format:true,message:formats[s.type]+'. На чертеже есть буквы '+names.join(', ')+'.'};
 }
 if(same(s,value,s.answer))return {ok:true};
 const key=Object.keys(s.wrong).find(k=>same(s,k,value));
 let message=key&&s.wrong[key];
 if(!message){
  if(new Set(value).size!==value.length)message='Буква повторилась. Проверь, разные ли точки ты назвал.';
  else if(s.type==='order'&&[...value].every(x=>s.answer.includes(x)))message='Вершины выбраны верно. Проверь порядок букв по равным углам.';
  else if(s.type==='angle')message=value[1]===s.answer[1]?'Вершина выбрана верно. Проверь стороны угла.':'Пока выбран угол при '+value[1]+'. Проверь среднюю букву.';
  else if(s.type==='side')message=[...value].some(x=>s.answer.includes(x))?'Один конец отрезка выбран верно. Уточни второй.':'Оба конца отрезка требуют проверки.';
  else message='Проверь положение точки '+value+' на чертеже.';
 }
 return {key:key||value,message};
}

// All overlays use the coordinates of the original problem, including changed lengths.
function annotate(svg,steps,count,extra){
 const P={},ns='http://www.w3.org/2000/svg';
 for(const circle of svg.querySelectorAll('circle')){
  const name=circle.nextElementSibling;
  if(name?.localName==='text'&&/^[A-Z]$/.test(name.textContent))
   P[name.textContent]=['cx','cy'].map(k=>Number(circle.getAttribute(k)));
 }
 const put=(tag,attrs,before)=>{
  const e=svg.ownerDocument.createElementNS(ns,tag);
  for(const [k,v] of Object.entries(attrs))e.setAttribute(k,v);
  svg.insertBefore(e,before||null);return e;
 };
 const unit=(p,q,n=1)=>{
  const dx=q[0]-p[0],dy=q[1]-p[1],k=n/Math.hypot(dx,dy);return [dx*k,dy*k];
 };
 const add=([x,y],[a,b])=>[x+a,y+b];
 const mid=([x,y],[a,b])=>[(x+a)/2,(y+b)/2];
 const path=(d,stroke='#087965',width=2,attr={})=>put('path',{d,fill:'none',stroke,'stroke-width':width,...attr});
 const points=k=>[...k].map(l=>P[l]);
 const seen=new Set();
 const given=svg.querySelector('rect')?.nextElementSibling;
 function corner(k){
  if(seen.has(k)||svg.querySelector('[data-right-angle="'+k+'"]'))return;
  seen.add(k);
  const [a,o,b]=points(k),u=unit(o,a,10),v=unit(o,b,10);
  const p=add(o,u);
  put('polyline',{points:[p,add(p,v),add(o,v)].join(' '),'data-right-angle':k,fill:'none',stroke:'#9d431f','stroke-width':2});
 }
 for(const s of steps.slice(0,count)){
  for(const k of s.marks.right||[])corner(k);
  for(const k of s.marks.arcs||[]){
   const [a,o,b]=points(k),u=unit(o,a,17),v=unit(o,b,17);
   path('M'+add(o,u)+'A17 17 0 0 '+(u[0]*v[1]>u[1]*v[0]?1:0)+' '+add(o,v));
  }
  for(const [j,pair] of (s.marks.ticks||[]).entries()){
   const n={OT:1,PT:2,TH:3}[pair[0]]||j+1;
   for(const k of pair){
    const [a,b]=points(k),[x,y]=unit(a,b);
    for(let i=0;i<n;i++){
     const d=4*(i-(n-1)/2),m=add(mid(a,b),[x*d,y*d]);
     path('M'+add(m,[5*y,-5*x])+'L'+add(m,[-5*y,5*x]),'#193f55',2.2,{'data-equal-part':k});
    }
   }
  }
 }
 if(extra)for(const k of extra)corner(k);
 if(count){
  const marks=steps[count-1].marks;
  (marks.fill||[]).forEach((k,i)=>put('polygon',{points:points(k).join(' '),fill:i?'#ffdbab':'#bdebd9'},given));
  for(const k of marks.lines||[]){
   const [a,b]=points(k);
   put('line',{x1:a[0],y1:a[1],x2:b[0],y2:b[1],stroke:'#0b7060','stroke-width':5,opacity:.64},svg.querySelector('polyline, path, circle[r="2.5"]'));
  }
  svg.setAttribute('aria-label',(svg.getAttribute('aria-label')||'')+'. '+steps[count-1].why);
 }
 return Object.keys(P);
}

const styles=`
.pp17{min-width:0;overflow-wrap:anywhere;line-height:1.48;border-top:4px solid #177864}
.pp17 [hidden]{display:none!important}.pp17 h2{margin-bottom:6px}
.pp17 .pp17-top{display:flex;align-items:center;justify-content:space-between;gap:.5rem;flex-wrap:wrap}
.pp17 .pp17-top span{font-size:.84rem;font-weight:700;color:var(--muted)}
.pp17 .pp17-goal{font-size:.94rem;margin:6px 0 12px}
.pp17 .pp17-q{margin:.65rem 0;font-size:1.05rem}
.pp17 .pp17-options{display:grid;grid-template-columns:minmax(0,1fr);gap:8px}
.pp17 .pp17-options button{justify-content:flex-start;font-weight:600;line-height:1.42;text-align:left;padding:.64rem .8rem}
.pp17 .pp17-options button:hover{background:#edf6f1}
.pp17 .pp17-options button[aria-invalid=true]{border-color:#9c302d;background:#fff0ee;color:#8b2b26}
.pp17 .pp17-keys,.pp17 .pp17-bar{display:flex;align-items:center;flex-wrap:wrap;gap:7px;margin:.55rem 0}
.pp17 .pp17-keys button{min-width:44px;padding:.3rem .6rem}
.pp17 .pp17-bar button{max-width:100%;font-size:.93rem;line-height:1.35;padding:7px 11px}
.pp17 .pp17-link{border:0;background:transparent;color:var(--accent);text-decoration:underline;text-underline-offset:3px;padding:3px;text-align:left}
.pp17 .pp17-bar .pp17-link{padding-inline:1px}
.pp17 .pp17-note{line-height:1.4;margin:.65rem 0;color:var(--muted);font-size:.87rem}
.pp17 .pp17-chain{padding-left:1.35rem}.pp17 .pp17-chain li{margin:.5rem 0}
.pp17 details{margin:4px 0}.pp17 summary{color:var(--accent);font-size:.93rem}
.pp17 svg{max-width:100%;max-height:230px;display:block;margin:auto}
.pp17 .pp17-marks{display:flex;gap:5px;margin:6px 0 12px}
.pp17 .pp17-marks i{flex:1;background:#dae7e3;height:5px;border-radius:4px}
.pp17 .pp17-marks .pp17-done{background:#177864}
.pp17 .pp17-marks .pp17-now{background:#ae5d15}
.pp17 .pp17-read{border-left:3px solid #448b7a;padding:0 10px;white-space:pre-wrap}
.pp17 .pp17-focus{scroll-margin:20px;outline-offset:3px}
.pp17 .pp17-mini{display:none}
.pp17 .pp17-mini.pp17-alone{display:block}
.pp17 .pp17-tip{color:#684608}
@media screen and (max-width:760px){
 .task-layout:has(.work .pp17) .condition .diagram{display:none}
 .pp17 .pp17-mini{display:block}.pp17 svg{max-height:212px}
}
@media print{.pp17 button,.pp17 .pp17-mini{display:none!important}}
`;

// Retain the current tab's work across an app rerender if persistence is unavailable.
const unsaved=new Map();
function mount(host,task,options={}){
 const kind=task?.meta?.kind;
 if(!host||!/^p2-18-/.test(task?.id)||!Object.hasOwn(plans,kind))return;
 const plan=plans[kind],{steps}=plan,total=steps.length;
 const condition=host.closest('.task-layout')?.querySelector('.condition .diagram');
 const key='mathExam.planeProof17.v1.'+task.id;
 const seed=Number(task.id.split('-').pop());
 const empty=()=>({n:0,phase:'work',value:'',wrong:'',errors:0,tries:0,hint:0,used:false,typed:'',checked:[],read:[],looked:false});
 let state=empty(),lost=false,conflict=false,previous=null;
 const q=sel=>host.querySelector(sel);
 function warning(){
  const box=q('.pp17-save');
  if(!box)return;
  box.hidden=!lost;
  if(lost)box.textContent=(conflict?
   'В другой вкладке изменили эту тренировку. Та запись сохранена. ':
   'Браузер не сохраняет эту тренировку. ')+
   'Сейчас изменения видны только в этой вкладке. Скопируй свою запись до перезагрузки страницы.';
 }
 const save=()=>{
  const raw=JSON.stringify(state);
  if(!lost)try{
   const current=root.localStorage.getItem(key);
   if(current!==previous&&current!==raw)lost=conflict=true;
   else{root.localStorage.setItem(key,raw);previous=raw;}
  }catch(_){lost=true;}
  if(lost){unsaved.set(key,{raw,conflict});warning();}
 };
 try{
  previous=root.localStorage.getItem(key);
  const v=JSON.parse(previous);
  if(v&&Number.isInteger(v.n)&&v.n>=0&&v.n<=total&&
   ['work','passed','write','compare'].includes(v.phase)&&
   (v.phase!=='work'||v.n<total)&&(v.phase!=='passed'||v.n>0)&&
   ['value','wrong','typed'].every(k=>typeof v[k]==='string')&&v.typed.length<=5000&&
   ['used','looked'].every(k=>typeof v[k]==='boolean')&&
   Array.isArray(v.checked)&&v.checked.length<=3&&v.checked.every(i=>[0,1,2].includes(i))&&
   Array.isArray(v.read)&&v.read.every(i=>Number.isInteger(i)&&i>=0&&i<total)&&
   ['errors','tries','hint'].every(k=>Number.isSafeInteger(v[k])&&v[k]>=0)){
   state={...state,...v};
  }else if(previous!==null)lost=true;
 }catch(_){lost=true;}
 if(unsaved.has(key)){
  const draft=unsaved.get(key);
  state=JSON.parse(draft.raw);conflict=draft.conflict;lost=true;
 }
 function help(){
  const initial=!state.used;state.used=true;
  if(initial&&typeof options?.onHelp==='function')options.onHelp();
 }
 const btn=(action,label,cls='quiet')=>'<button type="button" class="'+cls+'" data-pp17="'+action+'">'+html(label)+'</button>';
 function focus(el){
  if(!el)return;
  el.focus({preventScroll:true});
  el.scrollIntoView?.({block:'nearest'});
  const mini=q('.pp17-mini');
  if(el.matches('.pp17-focus')&&mini?.clientHeight&&mini.getBoundingClientRect().top<0&&
     el.getBoundingClientRect().bottom-mini.getBoundingClientRect().top<root.innerHeight-30)
   mini.scrollIntoView?.({block:'start'});
 }
 function chain(n){
  return '<ol class="pp17-chain">'+steps.slice(0,n).map((s,i)=>'<li>'+(s.ask.startsWith('Переход к пункту б)')?'<strong>К пункту б).</strong> ':'')+html(s.why)+(state.read.includes(i)?' <span class="tag help">Разбор</span>':'')+'</li>').join('')+'</ol>';
 }
 function top(label,n){
  return '<div class="pp17-top"><h2>Пункт а) · доказательство</h2><span>'+label+'</span></div>'+
   '<div class="pp17-marks" aria-hidden="true">'+steps.map((s,i)=>'<i class="'+(i<n?'pp17-done':i===n?'pp17-now':'')+'"></i>').join('')+'</div>'+
   '<p class="pp17-goal">'+html(plan.goal)+'</p>';
 }
 function form(s,names){
  if(!s.type){
   const choices=[s.answer,...Object.keys(s.wrong)];
   const offset=(seed+state.n*2+kind.length)%choices.length;
   const buttons=choices.map((_,i)=>btn('pick'+((i+offset)%3),choices[(i+offset)%3]));
   if((seed+state.n)%2)buttons.reverse();
   return '<div class="pp17-options">'+buttons.join('')+'</div>';
  }
  return '<form class="pp17-form"><label><span class="pp17-note">'+formats[s.type]+'</span>'+
   '<input type="text" aria-label="'+html(s.ask)+'" autocomplete="off" spellcheck="false" maxlength="24" value="'+html(state.value)+'"></label>'+
   '<div class="pp17-keys">'+names.sort().map(l=>btn('put'+l,l)).join('')+btn('erase','Стереть')+'</div>'+
   '<button type="submit">Проверить довод</button></form>';
 }
 function draw(alternate=false){
  const compare=state.phase==='compare',write=state.phase==='write';
  // During recall remove all derived facts, including those from previous steps.
  const count=write?0:compare?total:state.n;
  const built=kind==='cevians'&&count>=1?task.solutionFigures[0]:
   kind==='cyclic'&&count===total?task.solutionFigures[1]:null;
  const temp=host.ownerDocument.createElement('div');temp.innerHTML=built?.diagram||task.diagram;
  const svg=temp.querySelector('svg');
  const extra=kind==='tangents'&&alternate?['OTP','OUP']:null;
  const names=annotate(svg,steps,count,extra);
  if(extra)svg.setAttribute('aria-label',svg.getAttribute('aria-label')+' Углы OTP и OUP прямые по свойству касательной.');
  if(condition)condition.replaceChildren(svg.cloneNode(true));
  return {names,mini:'<div class="pp17-mini'+(!condition?' pp17-alone':'')+'">'+temp.innerHTML+'</div>',svg};
 }
 function render(move=false){
  const {names,mini}=draw(),s=steps[state.n];
  const passed=state.phase==='passed',work=state.phase==='work',writing=state.phase==='write';
  let ui=top(work?'Шаг '+(state.n+1)+' из '+total:passed?'Собрано '+state.n+' из '+total:writing?'Без образца':'Самопроверка',
    writing?0:!work&&!passed?total:state.n);
  if(work){
   ui+=mini+'<h3 class="pp17-q pp17-focus" tabindex="-1">'+html(s.ask)+'</h3>'+form(s,names)+
    '<div class="pp17-message feedback error" role="status" hidden></div>'+
    '<div class="pp17-bar">'+(state.hint<2?btn('hint',state.hint?'Ещё подсказка':'Подсказка к доводу'):'')+
    (state.errors||state.hint?btn('show','Разобрать шаг','pp17-link'):'')+'</div>'+
    (state.hint?'<p class="hint pp17-tip">'+html(state.hint===1?s.hint:s.more)+'</p>':'')+
    (state.n?'<details><summary>Предыдущие доводы</summary>'+chain(state.n)+'</details>':'')+
    btn('write','Записать свой способ','pp17-link');
  }else if(passed){
   const read=state.read.includes(state.n-1);
   ui+=mini+'<div class="feedback '+(read?'':'ok')+' pp17-focus" tabindex="-1"><strong>'+
    (read?'Разбор шага':state.errors?'Исправлено':'Верно')+'</strong><p>'+html(steps[state.n-1].why)+'</p></div>'+
    '<div class="pp17-bar">'+(state.n===total?btn('write','Восстановить без подсказок',''):btn('next','Следующий довод',''))+
    (read?btn('again','Попробовать шаг ещё раз'):'')+'</div>'+
    '<details><summary>Все пройденные шаги</summary>'+chain(state.n)+'</details>';
  }else if(writing){
   ui+=mini+'<h3 class="pp17-q pp17-focus" tabindex="-1">Объясни пункт а) своими словами</h3>'+
    '<p class="pp17-note">Обоснуй каждый переход. Допустим другой верный способ. Запись хранится отдельно от полного решения. Можно проговорить доказательство вслух.</p>'+
    '<label>Моя запись пункта а)<textarea maxlength="5000" rows="5">'+html(state.typed)+'</textarea></label>'+
    '<div class="pp17-message feedback error" role="status" hidden></div>'+
    '<div class="pp17-bar">'+btn('compare','Сверить запись','')+btn('spoken','Объяснил вслух')+'</div>';
  }else{
   ui+='<h3 class="pp17-q pp17-focus" tabindex="-1">Сравни с одним из решений</h3>'+
    (state.typed.trim()?'<p class="pp17-read">'+html(state.typed)+'</p>'+
      '<div class="pp17-bar">'+btn('copy','Скопировать свою запись')+'</div><p class="pp17-note pp17-copied" role="status"></p>':'')+
    '<p class="pp17-note">Свободный ответ оценивает учитель. Если у тебя другой способ, сравни основания и выводы. Галочки служат для самопроверки.</p>'+
    mini+chain(total)+'<details class="pp17-other"><summary>Другой способ</summary><p>'+html(plan.other)+'</p></details>'+
    '<div class="checklist">'+plan.checks.map((t,i)=>'<label><input type="checkbox" data-index="'+i+'"'+(state.checked.includes(i)?' checked':'')+'>'+html(t)+'</label>').join('')+'</div>'+
    '<p class="pp17-note pp17-report" aria-live="polite"></p>'+
    '<div class="pp17-bar">'+btn('write','Уточнить запись')+btn('calc','К вычислениям','')+
      (host.ownerDocument.getElementById('proof-draft')?btn('full','К полному решению'):'')+'</div>';
  }
  if(!work&&!passed&&state.n<total)ui+=btn('resume','Продолжить по шагам','pp17-link');
  ui+='<p class="pp17-note pp17-used"'+(state.used?'':' hidden')+'>Учебная работа с опорой. Для проверки себя возьми новое условие.</p>';
  if(state.n>0||state.looked)ui+='<div>'+btn('restart','Пройти шаги снова','pp17-link')+'</div>';
  ui+='<p class="pp17-save pp17-note" role="status" hidden></p>';
  host.innerHTML='<style>'+styles+'</style>'+ui;
  warning();
  if(state.phase==='compare'){
   report();
   if(kind==='tangents')q('.pp17-other').ontoggle=e=>{
    if(host.contains(e.target))q('.pp17-mini').replaceChildren(draw(e.target.open).svg);
   };
  }
  if(move)focus(q('.pp17-focus'));
 }
 function report(){
  const n=state.checked.length;
  q('.pp17-report').textContent='Отмечено по образцу '+n+' из 3. '+
   (n===3?'Покажи доказательство учителю.':'Если довода не хватает, допиши его или объясни свой способ учителю.');
 }
 function note(message){
  const box=q('.pp17-message');box.hidden=false;box.textContent=message;
  box.scrollIntoView?.({block:'nearest'});
 }
 function pass(read){
  if(read){help();state.read.push(state.n);}
  state.n++;state.phase='passed';state.value='';state.hint=0;
  save();render(true);
 }
 function test(result,control){
  if(result.ok)return pass(false);
  if(result.format)return note(result.message);
  const s=steps[state.n];
  help();state.errors++;
  state.tries=state.wrong===result.key?state.tries+1:1;
  state.wrong=result.key;
  host.querySelectorAll('[aria-invalid]').forEach(x=>x.removeAttribute('aria-invalid'));
  control.setAttribute('aria-invalid','true');
  if(!q('[data-pp17=show]'))q('.pp17-bar').insertAdjacentHTML('beforeend',btn('show','Разобрать шаг','pp17-link'));
  q('.pp17-used').hidden=false;
  let prompt=result.message;
  if(state.tries===2)prompt+=' '+s.hint;
  if(state.tries>=3)prompt=s.more+' Можно открыть разбор только этого шага.';
  save();note(prompt);
 }
 function clearStep(){
  state.value='';state.errors=0;state.tries=0;state.wrong='';state.hint=0;state.phase='work';
 }
 async function copyDraft(){
  const msg=q('.pp17-copied'),read=q('.pp17-read');
  try{
   await root.navigator.clipboard.writeText(state.typed);
   msg.textContent='Скопировано. Теперь можно вставить свой текст в полное решение.';
  }catch(_){
   if(!host.contains(read))return;
   root.getSelection()?.selectAllChildren(read);
   msg.textContent='Текст выделен. Выбери «Копировать» или нажми Ctrl+C.';
  }
 }
 function act(action,button){
  const s=steps[state.n];
  if(action.startsWith('put')||action==='erase'){
   const f=q('.pp17-form input');
   if(action==='erase')f.value='';
   else if(letters(f.value).length<s.answer.length)f.value+=action.slice(3);
   else return note('Чтобы заменить запись, нажми «Стереть» или исправь букву в поле.');
   state.value=f.value;f.removeAttribute('aria-invalid');q('.pp17-message').hidden=true;save();return;
  }
  if(action.startsWith('pick')){
   const n=Number(action.slice(4));
   if(!n)return pass(false);
   const k=Object.keys(s.wrong)[n-1];
   return test({key:k,message:s.wrong[k]},button);
  }
  if(action==='show')return pass(true);
  if(action==='hint'){help();state.hint=Math.min(2,state.hint+1);}
  if(action==='next')clearStep();
  if(action==='again'){state.n--;state.read=state.read.filter(i=>i<state.n);clearStep();}
  if(action==='write')state.phase='write';
  if(action==='resume')state.phase='work';
  if(action==='compare'||action==='spoken'){
   if(action==='compare'&&!state.typed.trim())return note('Введи своё доказательство или выбери «Объяснил вслух».');
   help();state.looked=true;state.phase='compare';
  }
  if(action==='restart'){
   const {used,typed,looked}=state;state={...empty(),used,typed,looked};
  }
  if(action==='copy')return copyDraft();
  if(action==='full')return focus(host.ownerDocument.getElementById('proof-draft'));
  if(action==='calc'){
   const next=host.closest('.work')?.querySelector('#step-answer, #final-0');
   if(next)focus(next);else host.nextElementSibling?.scrollIntoView({block:'nearest'});
   return;
  }
  save();render(action!=='hint');
  if(action==='hint'){
   const tip=q('.pp17-tip');tip.tabIndex=-1;focus(tip);
  }
 }
 host.classList.add('panel','pp17');host.setAttribute('role','region');host.setAttribute('aria-label','Пункт а. Тренировка доказательства');
 host.onclick=e=>{
  const b=e.target.closest('button[data-pp17]');
  if(b&&host.contains(b))act(b.dataset.pp17,b);
 };
 host.oninput=e=>{
  const f=e.target;
  if(f.matches('textarea')){state.typed=f.value;state.checked=[];}
  else if(f.matches('.pp17-form input')){state.value=f.value;f.removeAttribute('aria-invalid');}
  else return;
  q('.pp17-message').hidden=true;save();
 };
 host.onchange=e=>{
  if(!e.target.matches('[data-index]'))return;
  state.checked=Array.from(host.querySelectorAll('input:checked'),x=>Number(x.dataset.index));save();report();
 };
 host.onsubmit=e=>{
  e.preventDefault();
  const field=q('.pp17-form input'),names=Array.from(host.querySelectorAll('.pp17-keys button'),b=>b.textContent).filter(l=>l.length===1);
  test(inputResult(steps[state.n],field.value,names),field);
 };
 render();
}
root.PlaneProof17={mount};
})(typeof globalThis!=='undefined'?globalThis:this);
