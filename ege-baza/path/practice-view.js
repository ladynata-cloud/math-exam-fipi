(function(root){'use strict';
const E=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
// Format authored mathematical text only; never alter answers or saved work.
function math(text) {
 // This exact historical wording doubles as the identity of a saved score
 // problem. Apply declension only here, wherever its condition is displayed.
 if(typeof text==='string'&&text.startsWith('Ученик ответил на все ')){
  const m=text.match(/^Ученик ответил на все (\d+) вопросов\. За верный ответ дают (\d+) баллов, за неверный снимают (\d+)\. Получено (\d+) баллов\. Сколько ответов были верными\?$/);
  if(m){
   const [,n,reward,penalty,total]=m;
   const points=value=>PathData.counted(+value,'балл','балла','баллов');
   text=`В тесте ${PathData.counted(+n,'вопрос','вопроса','вопросов')}. Ученик ответил на все вопросы. За верный ответ дают ${points(reward)}, за неверный снимают ${points(penalty)}. Итог — ${points(total)}. Сколько ответов были верными?`;
  }
 }
 // An entire parenthesized numerator or x is a single part of the fraction.
 const algebra=String(text).length<500&&String(text).match(/(?<![\p{L}\p{N}_/])(\((?:[−+–. ·,0-9xy-]|\([−0-9/]+\))+\)|x|\d+)\/(\d+|x|\([−0-9]+\))(?![\p{L}\p{N}_/])/u);
 if(algebra&&/[x()]/.test(algebra[0])){
  const [raw,n,d]=algebra;
  return math(String(text).slice(0,algebra.index))+'<span class="math-number" role="math" aria-label="'+E(raw)+'"><span class="math-fraction" aria-hidden="true"><span class="numerator">'+math(n)+'</span><span class="fraction-slash">/</span><span class="denominator">'+math(d)+'</span></span></span>'+math(String(text).slice(algebra.index+raw.length));
 }
 const source=String(text), pattern=/(?<![\p{L}\p{N}_/.:])(?:(\d+)[ \u00a0]+)?(\d+)\/(\d+)(?![\p{L}\p{N}_/])/gu;
 let html='',end=0;
 for(const match of source.matchAll(pattern)) {
  const [raw,whole,num,den]=match;
  html+=E(source.slice(end,match.index));
  html+='<span class="math-number" role="math" aria-label="'+E((whole?whole+' целых, ':'')+num+' / '+den)+'">'+(whole?E(whole)+' ':'')+'<span class="math-fraction" aria-hidden="true"><span class="numerator">'+num+'</span><span class="fraction-slash">/</span><span class="denominator">'+den+'</span></span></span>';
  end=match.index+raw.length;
 }
 return html+E(source.slice(end));
}
const F=PathData.F;
function table(headers,rows,caption='Данные задачи'){
 return `<div class="scroll"><table class="task-table"><caption>${E(caption)}</caption><thead><tr>${headers.map(h=>`<th scope="col">${E(h)}</th>`).join('')}</tr></thead><tbody>${rows.map(r=>`<tr>${r.map((v,i)=>i?`<td>${math(v)}</td>`:`<th scope="row">${math(v)}</th>`).join('')}</tr>`).join('')}</tbody></table></div>`;
}
// Equal time intervals. The letters identify intervals, the numbers identify their endpoints.
function waterChart(d){
 const lo=Math.min(...d.values),hi=Math.max(...d.values),X=i=>28+i*98,Y=v=>202-118*(v-lo)/(hi-lo||1);
 const bands=d.intervals.map((letter,i)=>`<rect x="${X(i)}" y="33" width="98" height="186" fill="${i%2?'#f0f6f3':'#fbfaf4'}"/><text x="${X(i)+49}" y="57" font-weight="700">${E(letter)}</text>`).join('');
 const ticks=d.values.map((v,i)=>`<path d="M${X(i)} 67V219" stroke="#90a99e" stroke-dasharray="4 5"/><text x="${X(i)}" y="244">${E(d.labels[i])}</text>`).join('');
 const plot=d.values.map((v,i)=>`${X(i)},${Y(v)}`).join(' ');
 const points=d.values.map((v,i)=>`<circle cx="${X(i)}" cy="${Y(v)}" r="5.5" fill="#9d472b"/><text x="${X(i)}" y="${Y(v)-10}" font-weight="700" stroke="white" stroke-width="4" paint-order="stroke">${E(F(v))}</text>`).join('');
 const rows=d.intervals.map((letter,i)=>[letter,d.labels[i]+'–'+d.labels[i+1],F(d.values[i]),F(d.values[i+1])]);
 return `<svg class="task-figure" viewBox="0 0 448 254" role="img" aria-label="Уровень воды по часам. Значения в начале и конце каждого участка приведены под графиком."><g font-size="21" fill="#174e39"><text x="5" y="23">Уровень воды, см</text><text x="442" y="23" text-anchor="end">Время, ч</text><g text-anchor="middle">${bands}${ticks}<polyline points="${plot}" fill="none" stroke="#216e56" stroke-width="4"/>${points}</g></g></svg><details class="equivalent-data"><summary>Значения по участкам</summary>${table(['Участок','Время, ч','Начало, см','Конец, см'],rows,'Уровень воды')}</details>`;
}
function chart(d){
 if(d.kind==='graph'&&d.intervals)return waterChart(d);
 const lo=Math.min(0,...d.values),hi=Math.max(1,...d.values),span=hi-lo||1,n=d.values.length;
 const X=i=>65+i*460/Math.max(1,n-1),Y=v=>255-(v-lo)/span*205;
 let g='';for(let i=0;i<=4;i++){let v=lo+span*i/4,y=Y(v);g+=`<path d="M48 ${y}H552" stroke="#dbe5dd"/><text x="42" y="${y+5}" text-anchor="end">${E(F(v))}</text>`;}
 if(d.kind==='bars')g+=d.values.map((v,i)=>`<rect x="${X(i)-18}" y="${Math.min(Y(v),Y(0))}" width="36" height="${Math.abs(Y(0)-Y(v))||1}" fill="#216e56"/><text x="${X(i)}" y="${Y(v)-10}" text-anchor="middle">${E(F(v))}</text>`).join('');
 else g+=`<polyline points="${d.values.map((v,i)=>X(i)+','+Y(v)).join(' ')}" fill="none" stroke="#216e56" stroke-width="4"/>`+d.values.map((v,i)=>`<circle cx="${X(i)}" cy="${Y(v)}" r="5" fill="#9d472b"/>`).join('');
 g+=d.labels.map((s,i)=>`<text x="${X(i)}" y="285" text-anchor="middle">${E(s)}</text>`).join('');
 return `<svg class="task-figure" viewBox="0 0 600 310" role="img" aria-label="${E(d.yLabel)}: график с точными данными в таблице ниже"><text x="50" y="25">${E(d.yLabel)}</text>${g}</svg><details class="equivalent-data"><summary>Точные значения графика в таблице</summary>${table(['Отметка',d.yLabel],d.labels.map((s,i)=>[s,F(d.values[i])]))}</details>`;
}
function polygon(d,construction=false){
 const xs=d.points.map(p=>p[0]),ys=d.points.map(p=>p[1]),w=Math.max(...xs),h=Math.max(...ys),scale=Math.min(450/(w||1),230/(h||1)),X=x=>60+x*scale,Y=y=>280-y*scale;let grid='';
 if(d.grid){for(let x=0;x<=w;x++)grid+=`<path d="M${X(x)} ${Y(0)}V${Y(h)}"/>`;for(let y=0;y<=h;y++)grid+=`<path d="M${X(0)} ${Y(y)}H${X(w)}"/>`;}
 return `<svg class="task-figure" viewBox="0 0 600 330" role="img" aria-label="Фигура на единичной сетке; координаты вершин приведены под рисунком"><g stroke="#c9d9ce" stroke-width="1">${grid}</g><polygon points="${d.points.map(([x,y])=>X(x)+','+Y(y)).join(' ')}" fill="#6caa8870" stroke="#185940" stroke-width="3"/>${construction?`<path d="M${X(0)} ${Y(0)}H${X(w)}V${Y(h)}H${X(0)}Z" fill="none" stroke="#a44629" stroke-width="3" stroke-dasharray="6"/>`:''}${d.points.map(([x,y],i)=>`<circle cx="${X(x)}" cy="${Y(y)}" r="4" fill="#185940"/><text x="${X(x)+8}" y="${Y(y)-9}">${'ABCDEF'[i]}</text>`).join('')}<text x="60" y="318">Сторона клетки = 1</text></svg><details><summary>Координаты вершин по порядку</summary><p>${d.points.map(([x,y],i)=>`${'ABCDEF'[i]}(${x}; ${y})`).join(', ')}</p></details>`;
}
function numberline(d){const lo=Math.floor(Math.min(...d.values))-1,hi=Math.ceil(Math.max(...d.values))+1,X=v=>45+(v-lo)/(hi-lo)*510;let s='';for(let n=lo;n<=hi;n++)s+=`<path d="M${X(n)} 110v12" stroke="#617a6b"/><text x="${X(n)}" y="150" text-anchor="middle">${n}</text>`;return `<svg class="task-figure" viewBox="0 0 600 180" role="img" aria-label="Точки расположены слева направо; интервалы приведены ниже"><path d="M30 116H565" stroke="#617a6b"/>${s}${d.values.map((v,i)=>`<circle cx="${X(v)}" cy="116" r="5" fill="#a44629"/><text x="${X(v)}" y="88" text-anchor="middle">${E(d.names[i])}</text>`).join('')}</svg><p class="muted">${d.values.map((v,i)=>`${d.names[i]}: ${Number.isInteger(v)?'ровно '+v:'между '+Math.floor(v)+' и '+Math.ceil(v)}`).join('; ')}.</p>`;}
function visual(t){
 if(root.PathPlanePractice?.supports(t))return root.PathPlanePractice.frame(t).svg;
 if(t.model?.kind==='grade7-construction'&&root.PathGrade7Construction)return root.PathGrade7Construction.visual(t);if(t.model?.kind==='pre7-lab'&&root.PathPre7Models)return root.PathPre7Models.visual(t);if(t.model?.kind==='grade7-geometry'&&root.PathGrade7Geometry)return root.PathGrade7Geometry.visual(t);const d=t.display;if(!d)return '';if(d.kind==='table')return table(d.headers,d.rows);if(['bars','graph'].includes(d.kind))return chart(d);if(d.kind==='polygon')return polygon(d);if(d.kind==='numberline')return numberline(d);return '';}
function answerChoices(item) {
 return Array.isArray(item?.choices) && item.choices.length && item.choices.every(choice => choice && typeof choice === 'object' && typeof choice.label === 'string' && typeof choice.value === 'string') ? item.choices : null;
}
function answerText(item) {
 const choices=answerChoices(item), value=String(item?.a ?? item?.answer);
 return choices?.find(choice=>choice.value===value)?.label ?? PathData.answerText(item);
}
// Authored plain text for a known choice or canonical finite number; checking stays in PathData.
function wrongFeedback(item,answer,fallback) {
 const input=String(answer).trim(),choices=answerChoices(item),map=item?.feedback;
 if(item?.id==='practice-graph-match'&&item.display?.intervals){
  if(!/^[1-4]{4}$/.test(input)||new Set(input).size!==4)return 'Используй цифры 1, 2, 3 и 4 по одному разу, без пробелов. Первая цифра относится к участку А.';
  const i=[...input].findIndex((digit,index)=>item.answer[index]!==digit);
  if(i>=0){
   const {intervals,values}=item.display;
   return 'Начни с участка '+intervals[i]+'. В начале было '+values[i]+' см, в конце '+values[i+1]+' см. '+(item.params.hours===2?'Как изменился уровень за один час из двух?':'Сравни, на сколько изменился уровень здесь и на других участках.');
  }
 }
 let value=input;
 if(choices){if(!choices.some(choice=>choice.value===value))return fallback;}
 else{const number=PathData.parse(input);if(!input||!Number.isFinite(number))return fallback;value=String(number);}
 if(!map||typeof map!=='object'||Array.isArray(map)||!Object.prototype.hasOwnProperty.call(map,value))return fallback;
 const text=map[value];
 return typeof text==='string'&&text.trim()&&text.length<=4000?text:fallback;
}
const firstQuestions=Object.freeze({
 "grade7-a-expression-structure": "Какое действие в выражении выполняется первым? Обведи отрицательное число вместе со знаком.",
 "grade7-a-opposite-expression": "Как изменится знак каждого слагаемого при раскрытии скобок с минусом?",
 "grade7-a-two-variable-collect": "Собери слагаемые с x, с y и свободные числа отдельно. Какие коэффициенты не записаны?",
 "grade7-a-substitution-negative-fraction": "Как сохранить знак дроби при подстановке? Запиши её в скобках.",
 "grade7-a-equation-two-brackets": "На какие слагаемые в каждой скобке действует множитель перед ней?",
 "grade7-a-equation-denominators": "Каков НОК знаменателей? Умножь на него обе части уравнения.",
 "grade7-a-equation-decimals": "Как сделать коэффициенты целыми одним умножением обеих частей?",
 "grade7-a-equation-word-perimeter": "Если ширина равна x, как выразить длину? Чему равен полупериметр?",
 "grade7-g-segment-order": "Какая точка лежит между двумя другими? Какой отрезок содержит оба меньших?",
 "grade7-g-midpoint-chain": "Какое равенство отрезков даёт каждая середина? Отметь равные части одним штрихом.",
 "grade7-g-angle-naming": "Какая буква в названии угла обозначает вершину? Проверь, откуда выходят оба луча.",
 "grade7-g-angle-addition": "Какой луч проходит внутри угла? Какие два угла вместе составляют исходный?",
 "grade7-g-angle-bisector": "На какие части биссектриса разделила данный угол? Как отметить их равенство?",
 "grade7-g-adjacent-equation": "Какие стороны этих углов вместе образуют прямую? Как записать сумму углов?",
 "grade7-g-vertical-chain": "Какие лучи попарно продолжают друг друга? Сравни углы без общей стороны.",
 "grade7-g-triangle-correspondence": "Сопоставь вершины по порядку в записи равенства. Какие стороны соединяют соответствующие вершины?",
 "grade7-g-core-point-line-ray": "Что именно задано двумя буквами на чертеже? Проверь, есть ли начало и конец.",
 "grade7-g-core-perpendicular": "Какие углы образуют перпендикулярные прямые? Где поставить знак прямого угла?",
 "grade7-g-core-angle-measure": "Где вершина измеряемого угла? С какого луча начинается отсчёт?",
 "grade7-g-core-triangle-elements": "Выпиши вершины треугольника. Сколько разных пар вершин они образуют?",
 "grade7-g-core-triangle-perimeter": "Проведи пальцем по границе треугольника. Все ли три длины учтены ровно один раз?",
 "grade7-g-core-sas": "Между какими равными сторонами должен находиться равный угол?",
 "grade7-g-core-median": "Какую сторону медиана делит на две равные части? Подпиши каждую часть одной буквой.",
 "grade7-g-core-bisector": "У какого угла нужно сравнить две части, чтобы проверить биссектрису?",
 "grade7-g-core-altitude": "К какой прямой перпендикулярна высота? Может ли её основание оказаться за пределами стороны?",
 "grade7-g-core-isosceles-elements": "Какие стороны равны по условию? Отметь вершину, в которой они сходятся.",
 "grade7-g-core-isosceles-base-angles": "Какие углы лежат напротив равных сторон?",
 "grade7-g-core-isosceles-vertex-line": "К какой стороне проведена особая линия из вершины между равными сторонами?",
 "grade7-g-practice-segment-equation": "Как выразить весь отрезок через его части? Назови неизвестную длину.",
 "grade7-g-practice-angle-parts": "Сколько одинаковых долей помещается в целом угле? Как выразить каждую часть через одну долю?",
 "grade7-g-practice-vertical-proof": "Какой угол смежен сразу с двумя сравниваемыми углами?",
 "grade7-g-practice-sas-common-side": "Какая сторона принадлежит сразу двум треугольникам? Где угол между нужными сторонами?",
 "grade7-g-practice-sas-vertical": "Какие углы при пересечении прямых вертикальные? Между какими сторонами они лежат?",
 "grade7-g-practice-cevian-reason": "Какие отметки даны на чертеже — равные отрезки, равные углы или прямой угол?",
 "grade7-g-practice-isosceles-perimeter": "Сколько раз боковая сторона входит в периметр? Какая длина учитывается один раз?",
 "grade7-g-practice-isosceles-proof": "Какие равные элементы позволят доказать равенство сторон или углов у основания?",
 "grade7-r-point-membership": "Какие точки действительно лежат на отмеченной прямой? Проследи её в обе стороны.",
 "grade7-r-segment-names": "Назови только концы отрезка. Изменится ли сам отрезок, если поменять их местами?",
 "grade7-r-segment-count": "Запиши пары концов в порядке слева направо. Как исключить повторный счёт?",
 "grade7-r-ray-start": "Где начало луча и в каком направлении он идёт?",
 "grade7-r-ray-same": "У двух лучей одно начало? По одну ли сторону от него находятся отмеченные точки?",
 "grade7-r-angle-vertex": "Где пересекаются стороны угла? Какая буква в названии стоит в середине?",
 "grade7-r-angle-count": "Сколько разных лучей выходит из вершины? Каждую пару учти один раз.",
 "grade7-r-segment-part": "На какие отрезки внутренняя точка разбивает целый отрезок?",
 "grade7-r-midpoint": "Какие два условия нужно проверить, чтобы назвать точку серединой отрезка?",
 "grade7-r-equal-parts": "Сколько равных промежутков между крайними точками? Считай промежутки, а не метки.",
 "grade7-r-angle-parts": "Какой угол состоит из двух данных частей? Проверь положение внутреннего луча.",
 "grade7-r-angle-bisector": "Какие два угла должны совпасть при сгибе по биссектрисе?",
 "grade7-r-angle-type": "Сравни угол с прямым и развёрнутым. Между какими величинами лежит его мера?",
 "grade7-r-angle-protractor": "Какое нулевое деление транспортира совпало с начальным лучом?",
 "grade7-r-adjacent-identify": "Найди общую сторону углов. Образуют ли две другие стороны прямую?",
 "grade7-r-adjacent-calc": "Чем дополнить данный угол до развёрнутого?",
 "grade7-r-vertical-identify": "Есть ли у углов общая сторона? Проверь обе пары противоположных лучей.",
 "grade7-r-vertical-calc": "Какой угол расположен напротив данного при пересечении прямых?",
 "grade7-r-adjacent-equation": "Как выразить оба смежных угла через одну переменную? Чему равна их сумма?",
 "grade7-r-perpendicular": "Сколько прямых углов видно в точке пересечения перпендикуляров?",
 "grade7-r-triangle-elements": "Какая сторона не содержит выбранную вершину?",
 "grade7-r-triangle-correspondence": "Запиши вершины одного треугольника под соответствующими вершинами другого.",
 "grade7-r-perimeter-sum": "Какие длины надо сложить, чтобы обойти весь треугольник?",
 "grade7-r-perimeter-chain-more-half": "Сначала найди сторону, которая длиннее на указанное число. Половину какой стороны нужно взять?",
 "grade7-r-perimeter-chain-less-double": "От какой длины отсчитывают уменьшение? Какую из полученных сторон затем удваивают?",
 "grade7-r-perimeter-equation-fourfold": "Вырази все стороны через одну неизвестную. Сколько таких частей входит в периметр?",
 "grade7-r-perimeter-equation-threefold": "Как получить периметр из записанных через x сторон? Проверь коэффициент при x.",
 "grade7-r-triangle-included-angle": "Где сходятся две отмеченные стороны? Назови угол с этой вершиной.",
 "grade7-r-triangle-common-side": "У каких двух треугольников один и тот же отрезок входит в границу?",
 "grade7-r-triangle-vertical-angle": "Какие стороны углов лежат на одной прямой и направлены в разные стороны?",
 "grade7-r-triangle-proof-correspondence": "По каким признакам можно составить пары вершин до записи равенства треугольников?",
 "grade7-r-triangle-proof-reasons": "Для каждого равенства укажи основание. Что дано и что следует из построения?",
 "grade7-r-triangle-sas-common": "Какую пару равных сторон даёт общий отрезок? Где угол между сторонами?",
 "grade7-r-triangle-sas-cross": "Где точка пересечения прямых? Отметь вертикальные углы между равными отрезками.",
 "grade7-r-triangle-sas-insufficient": "Уточни, лежит ли указанный угол именно между двумя известными сторонами.",
 "grade7-r-triangle-median": "На какой стороне нужно отметить середину, чтобы провести медиану?",
 "grade7-r-triangle-bisector": "Какой угол делится пополам? Обозначь дугами получившиеся равные части.",
 "grade7-r-triangle-altitude": "На какую прямую нужно опустить перпендикуляр из вершины?",
 "grade7-r-triangle-cevian-choice": "Что гарантирует условие — середину стороны, деление угла пополам или перпендикуляр?",
 "grade7-r-triangle-isosceles-base": "Какая сторона осталась после выделения двух равных боковых сторон?",
 "grade7-r-triangle-isosceles-angle": "Назови углы, лежащие напротив равных боковых сторон.",
 "grade7-r-triangle-isosceles-cevian": "Куда проведён отрезок из вершины равнобедренного треугольника? На какое свойство можно сослаться?",
 "grade7-r-triangle-asa-adjacent": "Какие углы прилежат к двум концам выбранной стороны?",
 "grade7-r-triangle-asa-proof": "Для второго признака выпиши сторону и два прилежащих к ней угла в каждом треугольнике.",
 "grade7-r-triangle-asa-consequence": "Сначала установи соответствие вершин. Какие ещё элементы равны после применения второго признака?",
 "grade7-r-triangle-sss-proof": "Какие три пары сторон можно сопоставить? Проверь, есть ли общая сторона.",
 "grade7-r-triangle-congruence-choice": "Что уже известно о сторонах и углах? Сверь набор с условиями каждого признака.",
 "grade7-r-triangle-congruence-consequence": "Какие вершины соответствуют друг другу? Какую пару элементов осталось сравнить?",
 "grade7-r-circle-elements": "Где центр окружности и где концы каждого отмеченного отрезка?",
 "grade7-r-circle-radius-diameter": "Проходит ли хорда через центр? Сколько радиусов укладывается в её длине в этом случае?",
 "grade7-r-circle-isosceles": "Какие стороны треугольника соединяют центр с точками одной окружности?",
 "grade7-r-circle-congruent-chords": "Соедини концы хорд с центром. Какие пары равных сторон появились?",
 "grade7-r-parallel-pairs": "Какие две прямые пересекает секущая? Отметь обе точки пересечения.",
 "grade7-r-parallel-alternate": "Найди внутренние углы по разные стороны секущей. Что нужно проверить для параллельности?",
 "grade7-r-parallel-corresponding": "Какие углы занимают одинаковое положение у двух пересечений?",
 "grade7-r-parallel-sameside": "Где внутренние углы по одну сторону секущей? Какую сумму нужно проверить?",
 "grade7-r-parallel-equal-angles": "Какие углы при параллельных прямых можно сравнить без вычисления?",
 "grade7-r-parallel-supplement": "С какой стороны секущей находятся оба угла? Что известно об их сумме?",
 "grade7-r-angle-parallel-sides": "Проверь направления соответствующих сторон углов. Поменялось направление одной стороны или обеих?",
 "grade7-r-triangle-angle-sum": "Какая часть суммы углов треугольника уже известна?",
 "grade7-r-triangle-angle-type": "Что можно сказать о самом большом угле после нахождения недостающего?",
 "grade7-r-triangle-isosceles-angles": "Какие два угла равны? Сколько остаётся на них после вычитания угла при вершине?",
 "grade7-r-triangle-exterior-angle": "Какие внутренние углы не смежны с данным внешним углом?",
 "grade7-r-triangle-side-angle-order": "Против какой стороны лежит каждый угол? Расставь пары до сравнения.",
 "grade7-r-triangle-inequality": "Какую сторону достаточно сравнить с суммой двух других? Что будет при равенстве?",
 "grade7-r-triangle-third-side": "Между какими двумя строгими границами должна находиться третья сторона?",
 "grade7-r-right-acute-angles": "Сколько градусов остаётся на два острых угла после учёта прямого?",
 "grade7-r-right-thirty": "Какой катет не касается вершины угла в 30°? С какой стороной его удобно сравнить?",
 "grade7-r-right-median": "Где середина гипотенузы? Какими отрезками она соединена со всеми вершинами?",
 "grade7-r-right-equal-legs": "Между какими сторонами расположен прямой угол в каждом треугольнике?",
 "grade7-r-right-leg-angle": "К какому катету прилежит отмеченный острый угол? Где второй известный угол?",
 "grade7-r-right-hypotenuse-angle": "Выпиши гипотенузы и соответствующие острые углы. Какие ещё углы можно сравнить?",
 "grade7-r-right-hypotenuse-leg": "Какая сторона лежит против прямого угла? Какому катету соответствует данный катет?",
 "grade7-r-symbol-language": "Разбей условие на короткие утверждения. Как записать принадлежность точки прямой?",
 "grade7-r-segment-network": "Для каждой точки перечисли только концы, расположенные дальше по прямой.",
 "grade7-r-construct-incidence": "Какие две крайние точки надо соединить? Проверь, не попала ли на отрезок лишняя точка.",
 "grade7-r-ray-count": "Сколько разных направлений от одного начала задают отмеченные точки?",
 "grade7-r-angle-region": "Где находятся граничные лучи? Отдели точку на луче от точки внутри угла.",
 "grade7-r-angle-minutes": "Сколько угловых минут в одном градусе? Нужен ли размен градуса?",
 "grade7-r-construct-midpoint-bisector": "Какие две длины и какие два угла нужно сравнить после построения?",
 "grade7-r-construct-triangle-lines": "Что требуется отметить на противоположной стороне или при выбранной вершине?",
 "grade7-r-construct-secant": "Через какие две разные точки должна пройти секущая, чтобы пересечь обе прямые?",
 "grade7-r-construct-exterior": "Какую сторону продлевают за выбранную вершину? С каким углом новый угол смежный?",
 "grade7-r-proof-builder-sas": "Подчеркни две пары равных сторон. Где равный угол между ними?",
 "grade7-r-proof-builder-asa": "Отметь сторону и два прилежащих к ней угла. В каком порядке записать вершины?",
 "grade7-r-proof-builder-sss": "Где третья пара равных сторон? Может ли одна сторона принадлежать обоим треугольникам?",
 "grade7-r-review-1": "Какие данные однозначно задают прямую? Попробуй изменить рисунок, сохранив условие.",
 "grade7-r-review-2": "Проверь вершину и направление каждого луча. Меняет ли перестановка букв объект?",
 "grade7-r-review-3": "Можно ли сложить данные части без пропуска и наложения? В каких они единицах?",
 "grade7-r-review-4": "Есть ли общая сторона или две пары противоположных лучей? Назови вид углов.",
 "grade7-r-review-5": "Проверь, какие вершины соединяет каждая названная сторона.",
 "grade7-r-review-6": "Какой угол нужен для первого признака? Найди его между выбранными сторонами.",
 "grade7-r-review-7": "Какая отметка должна следовать из определения названной линии?",
 "grade7-r-review-8": "От каких равных сторон или углов зависит вывод о равнобедренном треугольнике?",
 "grade7-r-review-9": "Входит ли отмеченная сторона в оба указанных угла, как требует второй признак?",
 "grade7-r-review-10": "Указаны ли три пары равных сторон? Проверь соответствие их концов.",
 "grade7-r-review-11": "Проверь, где находятся концы отрезка и проходит ли он через центр.",
 "grade7-r-review-12": "Что здесь дано про углы и что ещё нужно доказать о прямых?",
 "grade7-r-review-13": "Параллельность уже установлена? Какое свойство нужной пары углов тогда применимо?",
 "grade7-r-review-14": "Допускает ли сумма углов треугольника такую комбинацию углов?",
 "grade7-r-review-15": "Укажи напротив каждого угла его сторону. Согласуется ли порядок величин?",
 "grade7-r-review-16": "Как прямой угол ограничивает два других угла треугольника?",
 "grade7-r-review-17": "Какие катеты и углы соответствуют друг другу? Вспомни условия равенства прямоугольных треугольников.",
 "grade7-r-photo-proof-1": "Какая сторона общая? Отметь угол между ней и каждой из равных сторон.",
 "grade7-r-photo-proof-2": "Какую пару равных сторон к двум данным парам добавляет общий отрезок?",
 "grade7-r-photo-proof-3": "Какие две прямые пересекаются в точке F? Отметь равные углы при пересечении.",
 "grade7-b-mixed-borrow": "Сравни дробные части после приведения к НОК знаменателей. Нужно ли занять единицу у целой части?",
 "grade7-b-fraction-product-cancel": "Какие множители числителя и знаменателя можно сократить до умножения?",
 "grade7-b-fraction-division-meaning": "Сколько раз делитель помещается в делимом? Какая дробь обратна делителю?",
 "grade7-b-decimal-place-align": "Как выровнять запятые, чтобы единицы стояли под единицами?",
 "grade7-b-decimal-divisor-scale": "На сколько разрядов нужно сдвинуть обе запятые до целого делителя?",
 "grade7-b-signed-fraction-sum": "Каков НОК знаменателей и какой знак стоит перед каждой дробью?",
 "grade7-b-ratio-units": "В каких единицах нужно записать обе величины, чтобы сравнить их отношением?",
 "grade7-b-percent-proportion": "Что соответствует 100%? Поставь x слева и величины одного вида друг под другом.",
 "pre7-place-value": "Назови разряд каждой цифры. Какое место сохраняет ноль?",
 "pre7-natural-compare": "У какого числа больше разрядов? Если их поровну, где первое различие слева?",
 "pre7-add-carry": "В каком столбце сумма достигает десяти? Куда перейдёт десяток?",
 "pre7-subtract-borrow": "В каком ближайшем старшем разряде есть что разменять?",
 "pre7-smart-calculation": "Какие числа удобно объединить, сохранив знаки и порядок зависимых действий?",
 "pre7-inverse-components": "Назови неизвестный компонент. Каким действием можно проверить найденное число?",
 "pre7-divisibility": "На какие цифры числа нужно смотреть для выбранного признака делимости?",
 "pre7-scale-reading": "Между подписанными отметками сколько равных промежутков? Как найти цену деления?",
 "pre7-comparison-stories": "Что нужно узнать — разницу величин или число раз, во сколько одна больше?",
 "pre7-fraction-line": "На сколько равных промежутков разделена единица? Сколько пройдено от нуля?",
 "pre7-equivalent-fractions": "На какое общее число можно разделить числитель и знаменатель?",
 "pre7-fraction-compare": "Можно ли сравнить дроби сразу? Если нет, найди НОК знаменателей.",
 "pre7-fraction-part-whole": "Что здесь целое? Сколько одинаковых долей в нём и сколько взято?",
 "pre7-decimal-compare": "Какой первый разряд после выравнивания запятых отличается?",
 "pre7-mass-capacity": "Какие величины сравниваются и в какие общие единицы их можно перевести?",
 "pre7-ruler-length": "С какой отметки начинается предмет? Как учесть ненулевое начало линейки?",
 "pre7-perimeter": "Проведи пальцем по границе. Какие отрезки нужно включить в сумму?",
 "pre7-grid-area": "Сколько полных клеток внутри контура? Можно ли собрать целые из неполных?"
});
// Pick a stable button order for a given seed. Keys, progress and labels
// always use the author's original choice values, including restored drafts.
function displayedChoices(item,seed){
 const choices=answerChoices(item);
 if(!choices||!Number.isSafeInteger(seed))return choices;
 const ordered=choices.slice();
 let x=(seed+1)>>>0;
 for(const ch of String(item.q||''))x=Math.imul(x^ch.codePointAt(0),16777619)>>>0;
 for(let i=ordered.length-1;i>0;i--){
  x=(Math.imul(x,1664525)+1013904223)>>>0;
  const j=Math.floor((x/4294967296)*(i+1));
  [ordered[i],ordered[j]]=[ordered[j],ordered[i]];
 }
 return ordered;
}

// Keep the same task, answer fields and storage on the public page and in the classroom.
function study(t){
 const family=[PathData.grade7Algebra,PathData.grade7Foundations].find(f=>f?.has(t?.id));
 if(!family?.guide || !t.params)return null;
 const g=family.guide(t);
 return g?.rows.length===t.steps.length?g:null;
}
function entry(t,g){
 const options=[g.right,g.wrong];
 if((Number(t.seed)+t.id.length)%2)options.reverse();
 return `<div class="decide"><h2>Выбери первый ход</h2><p>${math(g.question)}</p><div class="actions">${options.map(label=>`<button type="button" data-method="${label===g.right?'yes':'no'}" aria-pressed="false">${math(label)}</button>`).join('')}</div><p role="status" data-reason></p></div>`;
}
function bindEntry(box,g){
 const buttons=[...box.querySelectorAll('[data-method]')];
 for(const button of buttons)button.onclick=()=>{
  if(button.closest('[inert]'))return;
  for(const other of buttons)other.setAttribute('aria-pressed',String(button===other));
  const ok=button.dataset.method==='yes';
  box.querySelector('[data-reason]').innerHTML=math(ok?`Этот ход подходит. ${g.reason}`:`${g.reason} Попробуй выбрать ещё раз.`);
 };
}
function diagnosis(t,i,value){
 const row=study(t)?.rows[i];
 if(!row)return '';
 const s=t.steps[i],raw=String(value).trim();
 if(s.choices){
  const opt=s.choices.find(o=>o.value===raw);
  return opt?`Проверь вариант «${opt.label}». ${row.ask}`:'Выбери один из вариантов.';
 }
 const parts=PathData.rationalParts?.(raw);
 if(!parts)return 'Проверь запись. Введи число, например −3 или 0,5, либо дробь 3/4. Под чертой не может стоять ноль.';
 if(s.form&&PathData.correct({...s,form:null},raw))return s.form==='decimal'?'Значение верное. Запиши его с десятичной запятой или целым числом.':'Значение верное. Раздели верх и низ на их наибольший общий делитель. Введи несократимую дробь или целое число.';
 const x=Number(parts[0])/Number(parts[1]);
 const trap=row.errors.find(([bad])=>bad===x);
 if(trap)return trap[1]+' '+row.ask;
 if(x===-PathData.parse(s.a)&&x!==0)return 'Модуль совпал. Проверь знак в своей последней строке. '+row.ask;
 if(s.exactValue&&Math.abs(x-PathData.parse(s.a))<1e-6)return 'Значения близки. Вернись к точной записи до округления. Можно ввести дробь через косую черту.';
 return `Сверь с последней строкой. ${row.ask}`;
}
// For topics that only had a list of solutions, let pupils change ONE quantity.
// "revealed" already round-trips between the two participants of the lesson.
function explore(el,t,session){
 const p=t.params,{a,b,c,d,e,mode:m}=p;
 const dec=n=>String(+n.toFixed(6)).replace('.',',').replace('-','−');
 const fmt=(n,h)=>PathData.practice.fraction(n,h);
 const line=(n,h)=>Array.from({length:h},(_,i)=>`<span class="${i<n?'filled':''}"></span>`).join('');
 const tile=(n,h)=>`<div class="study-strip" aria-hidden="true">${line(n,h)}</div>`;
 const formula=s=>`<div class="try-work">${math(s)}</div>`;
 let prompt,labels,draw;
 switch(t.id){
 case 'grade7-b-signed-fraction-sum':{
  prompt='Сначала предскажи направление движения от первого числа. Что изменит знак между дробями?';
  const start=p.leftSign*2*a,amount=m===2?-b:b;
  labels=['Старт','Прибавить вторую дробь','Вычесть вторую дробь'];
  draw=i=>{
   const move=[0,amount,-amount][i],lo=Math.min(start-b,0),hi=Math.max(start+b,0),point=start+move;
   const place=n=>6+88*(n-lo)/(hi-lo);
   return formula(`Считаем доли 1/${e}`)+`<div class="study-axis" aria-hidden="true"><span style="left:${place(0)}%">0</span><b style="left:${place(start)}%">●</b><i style="left:${place(Math.min(start,point))}%;width:${Math.abs(place(start)-place(point))}%"></i><strong style="left:${place(point)}%">${move===0?'●':move>0?'▶':'◀'}</strong></div>`+math(`Старт ${start}. ${move?`Сдвиг на ${b} ${move<0?'влево':'вправо'}. Теперь ${point}.`:'Выбери действие и сравни две конечные точки.'}`);
  };break;
 }
 case 'grade7-b-percent-proportion':{
  const whole=m===1?100:p.whole;
  prompt=m===1?'Проверь идею на сумме 100 рублей. Что меняется, когда увеличивается процент?':'Как меняется часть при одном и том же целом? Сначала предскажи, затем проверь.';
  labels=['10%','25%','50%'];
  draw=i=>{const n=[10,25,50][i];return tile(n/5,20)+formula(`${n}% от ${whole} руб. = ${whole*n/100} руб.`)+`Одна клетка — 5% от ${whole} рублей.`;};break;
 }
 case 'grade7-b-ratio-units':{
  const u=m===0?'см':'г',v=m===0?'м':'кг',factor=m===0?100:1000;
  prompt='В какой записи можно сравнить две величины делением чисел?';
  labels=['Как в условии',`Обе в ${u}`,`Обе в ${v}`];
  draw=i=>formula(i===0?(m===0?`${dec(p.first/factor)} м и ${p.second} см`:`${p.first} г и ${dec(p.second/factor)} кг`):i===1?`${p.first} ${u} и ${p.second} ${u}`:`${dec(p.first/factor)} ${v} и ${dec(p.second/factor)} ${v}`)+(i?'Сравни числа в том же порядке. Что произойдёт с отношением?':'Проверь единицы измерения.');
  break;
 }
 case 'grade7-b-decimal-place-align':{
  prompt='Можно ли дописать нули и сохранить значение? Проверь, где стоят запятые.';
  labels=['Как в условии','Уравнять разряды','Считать доли'];
  draw=i=>{
   const written=t.q.match(/\d+(?:,\d+)?/g);
   const val=(n,index)=>i===2?String(n):i===1?(n/p.scale).toFixed(p.digits).replace('.',','):written[index];
   const nums=[['',p.A],[p.sign===1?'+':'−',p.B],...(p.C?[['−',p.C]]:[])];
   return `<div class="try-column">${nums.map(([op,n],index)=>`<div>${op} ${val(n,index)}</div>`).join('')}</div>`+['Сравни позиции запятых.','Запятые друг под другом. Нули справа не меняют число.',`В одной единице ${p.scale} таких долей.`][i];
  };break;
 }
 case 'grade7-b-decimal-divisor-scale':{
  prompt='Увеличь оба числа в одно и то же число раз. Когда делитель станет целым?';
  labels=['Как записано','Оба × 10','Оба × 100'];
  draw=i=>formula(i===0?t.q.replace(/^Вычисли |\.$/g,''):`${dec(p.A*10**i/10**p.ad)} : ${dec(b*10**i/10**p.bd)}`)+(i>=p.bd?'В делителе нет запятой. Можно делить уголком.':'Посмотри на число справа от знака деления.');
  break;
 }
 case 'grade7-b-fraction-product-cancel':{
  prompt='Что изменится, если записать целое число дробью и сократить общий множитель?';
  labels=['Исходная запись','Найти пару','Сократить'];
  draw=i=>formula([`${c} · ${a}/${c*d}`,`${c}/1 · ${a}/${c*d}`,`1/1 · ${a}/${d}`][i])+math(i===2?`Верх и низ произведения разделены на ${c}.`:`Проверь, делится ли ${c*d} на ${c}.`);
  break;
 }
 case 'grade7-b-fraction-division-meaning':{
  prompt='Раздели каждую долю ещё на равные части. Измени число частей и сравни знаменатели.';
  labels=['Без деления','На 2',`На ${b+1}`];if(b===1)labels[2]='На 3';
  draw=i=>{const k=[1,2,b===1?3:b+1][i];return tile(1,c*k)+formula(`1/${c} : ${k} = 1/${c*k}`)+`Возьми по одной новой доле от каждой из ${a} исходных.`;};break;
 }
 case 'grade7-a-expression-structure':
 case 'grade7-a-opposite-expression':
 case 'grade7-a-two-variable-collect':
 case 'grade7-a-substitution-negative-fraction':{
  const sub=t.id.endsWith('negative-fraction'),two=t.id.endsWith('collect');
  const q=sub?p.den:1;
  prompt=two?`Оставь y = ${p.y}. Измени x. Какие слагаемые будут меняться?`:'Предскажи, что станет с выражением при другом x. Затем подставь число и проверь.';
  labels=[-1,0,1].map(n=>`x = ${fmt(n,q)}`);
  draw=i=>{
   const n=i-1,x=fmt(n,q),y=p.y;
   let first,val;
   if(sub){
    first=[`${a} · (${x}) + ${b}`,`${a} − ${b} · (${x})`,`((${x}) − ${b}) : ${a}`][m];
    val=[fmt(a*n+b*q,q),fmt(a*q-b*n,q),fmt(n-b*q,q*a)][m];
   }else if(two){
    const K=[a-c,a-b,c-a][m],L=[b+d,a+b,b-c][m];
    first=`(${K}) · (${x}) + (${L}) · ${y} + (${e})`;val=K*n+L*y+e;
   }else if(t.id.endsWith('opposite-expression')){
    first=t.q.split('.')[0].replace(/(\d*)x/g,(_,k)=>k?`${k} · (${x})`:`(${x})`);val=[a*n-(b*n-c),-(a*n-b)+c*n,a-(b*n-(c*n+d))][m];
   }else{
    first=[`${a} · (${x}) + ${b}`,`${a} · ((${x}) + ${b})`,`((${x}) + ${b}) : ${a}`][m];
    val=[a*n+b,a*(n+b),fmt(n+b,a)][m];
   }
   return formula(first+' = '+val)+math(two?`Меняется только значение x. Коэффициенты и y не меняются.`:'Выбери другое значение x и сравни результат.');
  };break;
 }
 default:return false;
 }
 const v=session.value;
 v.revealed=Math.min(v.revealed||0,labels.length-1);
 el.innerHTML=`<div class="study-lab"><p>${math(prompt)}</p><div class="actions">${labels.map((label,i)=>`<button type="button" data-experiment="${i}">${math(label)}</button>`).join('')}</div><div class="study-observation" role="status"></div></div>`;
 const buttons=el.querySelectorAll('[data-experiment]');
 function show(){
  buttons.forEach((button,i)=>button.setAttribute('aria-pressed',String(v.revealed===i)));
  el.querySelector('.study-observation').innerHTML=draw(v.revealed);
 }
 buttons.forEach((button,i)=>button.onclick=()=>{if(!button.closest('[inert]')){v.revealed=i;show();session.changed();}});
 show();
 return true;
}


function stepQuestion(task,i){
 const guide=study(task);
 if(guide?.rows[i])return guide.rows[i].ask;
 if(!i&&firstQuestions[task.id])return firstQuestions[task.id];
 const q=String(task.steps[i]?.q||'');
 if(/уг[ло]|градус|°/i.test(q))return 'Назови угол по вершине и лучам. Какое свойство связывает его с уже найденным углом?';
 if(/длин|отрез|сторон|периметр/i.test(q))return 'Отметь на чертеже найденные длины. Что из них входит в искомый отрезок или в сумму?';
 if(/уравн|коэффиц|[xyх]/i.test(q))return 'Перепиши предыдущую строку. Какие слагаемые можно объединить и с какими знаками?';
 if(/дроб|знаменат|числител/i.test(q))return 'Сравни знаменатели и посмотри на знак действия. Нужны ли одинаковые доли?';
 if(/\%|процент/i.test(q))return 'С какой величиной здесь сравнивают часть? Подпиши, что соответствует 100%.';
 if(answerChoices(task.steps[i]))return 'Закрой варианты рукой. Каким фактом из условия можно исключить один из них?';
 return 'Посмотри на последний найденный результат. В каких единицах он записан и что ещё надо узнать?';
}
function guidedHint(task,i,why=task.steps[i].why){
 const row=study(task)?.rows[i];
 if(row)return `<p data-method-question>${math(row.ask)}</p><details class="study-frame"><summary>Как записать этот шаг?</summary><p class="try-work">${math(row.work)}</p><details><summary>Разобрать этот шаг</summary><p>${math(why)}</p></details></details>`;
 return '<p data-method-question>'+math(stepQuestion(task,i))+'</p><details><summary>Показать объяснение шага</summary><p>'+math(why)+'</p></details>';
}
function answerForm(item,limit=4000,seed) {
 const choices=displayedChoices(item,seed);
 if(choices)return `<form id="answerForm"><fieldset><legend>Твой ответ: выбери вариант</legend><input id="answer" type="hidden" value=""><div class="actions answer-choices">${choices.map((choice,index)=>`<button type="button" id="answer-choice-${index}" data-answer-choice="${E(choice.value)}" aria-pressed="false">${math(choice.label)}</button>`).join('')}</div></fieldset><button class="primary" type="submit">Проверить</button></form>`;
 const placeholder=item?.answerKind==='match'?'Четыре цифры, например 2413':item?.answerKind==='multi'?'Номера, например 134':item?.answerKind==='solutions'?'Любое подходящее число':'Введи число или дробь';
 return `<form id="answerForm"><label for="answer">Твой ответ</label><div class="actions"><input id="answer" maxlength="${limit}" autocomplete="off" placeholder="${placeholder}" aria-describedby="fraction-input-help"><button class="primary" type="submit">Проверить</button></div><p id="fraction-input-help" class="muted">${item.exactValue&&item.id==='grade7-b-mixed-borrow'?'Смешанное число вводи через пробел, например <code>2 1/3</code>. ':''}Дробь ${math("2/3")} вводи с клавиатуры как <code>2/3</code>.</p></form>`;
}
function bindChoices(host,onChange) {
 const input=host.querySelector('#answer');if(!input)return;
 const buttons=[...host.querySelectorAll('[data-answer-choice]')];
 const draw=()=>buttons.forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.answerChoice===input.value)));
 buttons.forEach(button=>button.onclick=()=>{if(host.inert)return;input.value=button.dataset.answerChoice;draw();onChange(input.value);});draw();
}
function markup(t,omitVisual=false){return `<div class="task-support">${omitVisual?'':visual(t)}${t.labels&&(!t.display?.intervals||omitVisual)&&(t.id!=='practice-number-match'||omitVisual||t.display?.kind!=='numberline')?`<ol class="match-labels" type="A">${t.labels.map((x,i)=>`<li>${t.id==='practice-units-match'?'<b>'+'АБВГ'[i]+'.</b> ':''}${math(x)}</li>`).join('')}</ol>`:''}${t.choices&&!answerChoices(t)?`<ol class="task-choices">${t.choices.map(x=>`<li>${t.id==='practice-number-match'?math(x).replace('log_2(','log<sub>2</sub>('):math(x)}</li>`).join('')}</ol>`:''}</div>`;}
root.PathPracticeView={study,entry,bindEntry,diagnosis,displayedChoices,stepQuestion,guidedHint,math,markup,visual,polygon,answerChoices,answerText,answerForm,bindChoices,wrongFeedback};
if(!root.PathModels)return;
const previous=PathModels.mount;
PathModels.mount=function(el,t,options={}){
 const m=t.model,session=PathModels.session(el,m.kind,options),v=session.value,changed=session.changed;
 if(m.kind==='plan'&&study(t)&&explore(el,t,session))return session;
 if(m.kind==='fraction-bars'){
  const [num,den]=m.fractions[0];v.selected=v.selected||[];v.checked=!!v.checked;
  el.innerHTML=`<p>Построй ${math(num+"/"+den)} одного целого. Выбирай доли кнопками — мышью, касанием или клавишей пробела.</p><div class="fraction-builder">${Array.from({length:den},(_,i)=>`<button aria-label="Доля ${i+1} из ${den}" aria-pressed="false" data-share="${i}">${i+1}</button>`).join('')}</div><button id="checkShares">Проверить модель</button><p id="modelFeedback" role="status"></p><p>Знаменатель сообщает, на сколько равных частей разделено целое. Числитель — сколько таких частей взято.</p>`;
  const draw=()=>{el.querySelectorAll('[data-share]').forEach(b=>b.setAttribute('aria-pressed',String(v.selected.includes(+b.dataset.share))));el.querySelector('#modelFeedback').innerHTML=math(!v.checked?'':v.checkedCount===num?`Построено верно: ${num} из ${den} равных долей.`:`Выбрано ${v.checkedCount} долей. Нужно ${num}; размер одной доли остаётся 1/${den}.`);};
  el.querySelectorAll('[data-share]').forEach(b=>b.onclick=()=>{const n=+b.dataset.share;v.selected=v.selected.includes(n)?v.selected.filter(x=>x!==n):[...v.selected,n];v.checked=false;draw();changed();});
  el.querySelector('#checkShares').onclick=()=>{v.checked=true;v.checkedCount=v.selected.length;draw();changed();};draw();return session;
 }
 if(m.kind==='percent-base'){
  const learningDiscovery=options.learningDiscovery===true;
  const part=m.whole*m.p/100;v.base=v.base||'';v.experiment=!!v.experiment;v.percent=v.percent??m.p;
  el.innerHTML=`<p>В этой модели ${m.p}% — это ${F(part)}. Какое число принимаем за 100%?</p><div class="actions"><button data-base="part">${F(part)}</button><button data-base="whole">${m.whole}</button></div><p id="baseFeedback" role="status"></p><div id="percentExperiment"></div>`;
  const draw=()=>{
   el.querySelector('#baseFeedback').textContent=!v.base?'':v.base==='whole'?'Верно: всё количество — 100%. Часть сравниваем с этим целым.':'Это только часть. Вопрос: каково всё количество, от которого взяты проценты?';
   if(v.experiment){el.querySelector('#percentExperiment').innerHTML=(learningDiscovery?PathModels.discoveryMarkup(`Сколько составляет 50% от ${m.whole}? Целое остаётся тем же. После проверки попробуй 0%, 100% и процент из условия.`, 'Мой прогноз: половина целого'):'')+`<label>Процент <input id="percentSlide" type="range" min="0" max="100" value="${v.percent}" step="1"></label><div class="percent-bar"><span></span></div><p id="percentRead" aria-live="polite"></p>`;const show=()=>{el.querySelector('.percent-bar span').style.width=v.percent+'%';el.querySelector('#percentRead').textContent=`${v.percent}% от ${m.whole} = ${F(m.whole*v.percent/100)}. Целое остаётся тем же.`;};el.querySelector('#percentSlide').oninput=e=>{v.percent=+e.target.value;if(v.discovery)v.discovery.checkedAnswer=null;const read=el.querySelector('#predictionRead');if(read)read.textContent='';show();changed();};show();
    if(learningDiscovery)PathModels.discovery(el,session,{answer:m.whole/2,apply:()=>{v.percent=50;el.querySelector('#percentSlide').value=50;show();},explain:(n,ok)=>ok?`Для 50%: половина целого ${m.whole} : 2 = ${F(m.whole/2)}. При движении ползунка меняется часть, а 100% остаётся ${m.whole}.`:n===50?`50 — число процентов, а нужен размер части. Половина целого ${m.whole} равна ${F(m.whole/2)}.`:`Сначала найди 1%: ${m.whole} : 100 = ${F(m.whole/100)}. Для 50% умножь эту долю на 50 и сравни с половиной полосы.`});
   }
  };
  el.querySelectorAll('[data-base]').forEach(b=>b.onclick=()=>{v.base=b.dataset.base;if(v.base==='whole'&&!v.experiment){v.experiment=true;v.percent=m.p;}draw();changed();});draw();return session;
 }
 if(m.kind==='ratio-parts'){
  const n=m.a+m.b;v.chosen=v.chosen||[];v.checked=!!v.checked;
  el.innerHTML=`<p>Собери отношение ${m.a}:${m.b}. Первой группе нужны ${m.a} равных долей, второй — ${m.b}. Все ${n} долей составляют ${m.total}${m.unit?' '+E(m.unit):''}.</p><div class="fraction-builder">${Array.from({length:n},(_,i)=>`<button data-ratio="${i}" aria-pressed="false">${i+1}</button>`).join('')}</div><button id="checkRatio">Проверить первую группу</button><p id="ratioRead" role="status"></p>`;
  const draw=()=>{el.querySelectorAll('[data-ratio]').forEach(b=>b.setAttribute('aria-pressed',String(v.chosen.includes(+b.dataset.ratio))));el.querySelector('#ratioRead').innerHTML=math(!v.checked?'':v.checkedCount===m.a?`Первая группа ${m.a}/${n} целого. Одна доля — ${F(m.total/n)}${m.unit?' '+m.unit:''}. Теперь вычисли вторую группу.`:`Выбрано ${v.checkedCount}. Первой группе нужны ${m.a} долей из ${n}, а не из ${m.b}.`);};
  el.querySelectorAll('[data-ratio]').forEach(b=>b.onclick=()=>{const n=+b.dataset.ratio;v.chosen=v.chosen.includes(n)?v.chosen.filter(x=>x!==n):[...v.chosen,n];v.checked=false;draw();changed();});el.querySelector('#checkRatio').onclick=()=>{v.checked=true;v.checkedCount=v.chosen.length;draw();changed();};draw();return session;
 }
 if(m.kind==='polygon-build'){
  v.constructed=!!v.constructed;v.choice=v.choice||'';
  el.innerHTML='<p>Выбери вспомогательное построение, которое помогает найти площадь.</p><div class="actions"><button id="auxRect">Достроить до прямоугольника</button><button id="auxDiagonal">Провести произвольную диагональ</button></div><div id="construction"></div><p id="constructionRead" role="status"></p>';
  const draw=()=>{el.querySelector('#construction').innerHTML=polygon(t.display,v.constructed);el.querySelector('#constructionRead').textContent=v.choice==='rectangle'?'Теперь можно вычесть лишние части. У параллелограмма их можно перенести, сохранив основание и высоту. Найди нужные длины по клеткам.':v.choice==='diagonal'?'Диагональ разделяет фигуру, но площади получившихся частей ещё нужно найти. Попробуй построение по линиям сетки.':'';};
  el.querySelector('#auxRect').onclick=()=>{v.constructed=true;v.choice='rectangle';draw();changed();};el.querySelector('#auxDiagonal').onclick=()=>{v.choice='diagonal';draw();changed();};draw();return session;
 }
 if(m.kind==='interval-signs'){
  const {a,b}=m;v.x=v.x??a;
  el.innerHTML=`<p>Проверь точки на промежутках и сами границы. Знаменатель x−${b} не может равняться нулю.</p><label>Проверяемая точка <input id="testPoint" type="range" min="${a-3}" max="${b+3}" step="0.5" value="${v.x}"></label><p id="pointRead" role="status"></p>`;
  const draw=()=>{const x=v.x,p=(x-a)*(x-b);el.querySelector('#pointRead').textContent=`x=${F(x)}. (x−${a})(x−${b}) ${p<0?'отрицательно':p>0?'положительно':'равно нулю'}. Дробь (x−${a})/(x−${b}) ${x===b?'не определена':(x-a)/(x-b)>0?'положительна':(x-a)/(x-b)<0?'отрицательна':'равна нулю'}.`;};el.querySelector('#testPoint').oninput=e=>{v.x=+e.target.value;draw();changed();};draw();return session;
 }
 if(m.kind==='digit-work'){
  v.digits=v.digits||[0,0,0,0];
  el.innerHTML=`<p>Собери четырёхзначное число и проверь все условия.</p><div class="digit-row">${Array.from({length:4},(_,i)=>`<label>Цифра ${i+1}<select data-place="${i}">${Array.from({length:10},(_,n)=>`<option>${n}</option>`).join('')}</select></label>`).join('')}</div><button id="checkDigits">Проверить число</button><p id="digitRead" role="status"></p>`;
  const draw=()=>{if(!v.checkedDigits){el.querySelector('#digitRead').textContent='';return;}const s=v.checkedDigits.join(''),sum=v.checkedDigits.reduce((a,x)=>a+x,0),product=v.checkedDigits.reduce((a,x)=>a*x,1);el.querySelector('#digitRead').textContent=`${s}: сумма цифр ${sum}, произведение ${product}. ${s[0]==='0'?'Запись начинается с нуля, это не четырёхзначное число.':PathData.correct(t,s)?'Все условия выполнены. Возможны и другие ответы.':'Проверь делимость и ограничения на цифры.'}`;};
  el.querySelectorAll('[data-place]').forEach(input=>{input.value=v.digits[+input.dataset.place];input.onchange=()=>{v.digits[+input.dataset.place]=+input.value;delete v.checkedDigits;draw();changed();};});el.querySelector('#checkDigits').onclick=()=>{v.checkedDigits=[...v.digits];draw();changed();};draw();return session;
 }
 if(m.kind==='data-read'&&t.display){
  const d=t.display,labels=d.kind==='table'?d.rows.map(r=>r[0]):d.labels||d.names;v.item=v.item??null;
  el.innerHTML='<p>Выбери строку или отметку, чтобы прочитать её отдельно.</p><div class="actions" id="dataSelect"></div><p id="dataRead" role="status"></p>';
  const draw=()=>{const i=v.item;el.querySelector('#dataRead').textContent=i===null?'':d.kind==='table'?d.headers.map((h,j)=>h+': '+d.rows[i][j]).join('; '):labels[i]+': '+F(d.values[i]);};
  el.querySelector('#dataSelect').innerHTML=labels.map((label,i)=>`<button data-item="${i}">${E(label)}</button>`).join('');el.querySelectorAll('[data-item]').forEach(b=>b.onclick=()=>{v.item=+b.dataset.item;draw();changed();});draw();return session;
 }
 if(m.kind==='statements'){
  v.open=v.open||[];el.innerHTML='<p>Для каждого утверждения попробуй построить контрпример. Если хотя бы один пример удовлетворяет условию и опровергает утверждение, оно не обязательно верно.</p>'+t.choices.map((s,i)=>`<details data-statement="${i}" ${v.open.includes(i)?'open':''}><summary>Проверяем: ${E(s)}</summary><p>${E(t.steps[i].why)}</p><p>${t.steps[i].a?'Следует из условия.':'Не обязательно верно. В условии недостаточно такой связи.'}</p></details>`).join('');
  el.querySelectorAll('details').forEach((d,i)=>d.ontoggle=()=>{const before=v.open.includes(i);if(before===d.open)return;v.open=d.open?[...v.open,i]:v.open.filter(x=>x!==i);changed();});return session;
 }
 return previous(el,t,options);
};
root.PathPracticeView={study,entry,bindEntry,diagnosis,displayedChoices,stepQuestion,guidedHint,math,markup,visual,polygon,answerChoices,answerText,answerForm,bindChoices,wrongFeedback};
})(window);

/* Presentation only: the saved photo task and its answer values stay intact. */
(function(root){'use strict';
const E=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function supports(task){return /^grade7-r-photo-proof-[123]$/.test(task?.id||'')&&task.params?.kind==='photo-proof'&&task.steps?.length===6&&task.steps.every(s=>Array.isArray(s.choices))&&!!root.PathGrade7Construction;}
function lesson(task){
 const cross=task.params.problem===3,sss=task.params.problem===2;
 const pair=cross?'△DFE и △HFG':'△ABC и △ADC',equal=cross?'△DFE = △HFG':'△ABC = △ADC';
 const first=cross?'DF = FH':sss?'AB = AD':'BC = CD';
 const second=cross?'EF = FG':sss?'BC = CD':'AC — общая сторона';
 const angles=cross?'∠DFE = ∠HFG':'∠BCA = ∠ACD';
 const law=sss?'По трём сторонам — третий признак.':'По двум сторонам и углу между ними — первый признак.';
 const reasons=[
  cross?'Рассмотрим верхний △DFE и нижний △HFG.':'Рассмотрим △ABC и △ADC. У них есть общая сторона.',
  first+' — по условию.',
  cross?'EF = FG — по условию.':sss?'BC = CD — по условию.':'AC входит и в △ABC, и в △ADC. Это одна и та же сторона.',
  sss?'AC входит в оба треугольника. Теперь есть три пары равных сторон.':cross?'Эти углы вертикальные, поэтому они равны. Каждый лежит между выбранными сторонами.':'Равенство углов дано. Они лежат между BC и AC, CD и AC.',
  law,
  equal+'. '+law
 ];
 return {
  title:sss?'Третий признак равенства треугольников':'Первый признак равенства треугольников',pair,equal,law,
  given:cross?'DF = FH, EF = FG. Точки D, F, H лежат на одной прямой; E, F, G — на другой.':sss?'AB = AD, BC = CD.':'BC = CD, ∠BCA = ∠ACD.',
  questions:[
   'Какие треугольники будем сравнивать?',
   sss?'Какие стороны отмечены двумя штрихами?':'Какие стороны отмечены одним штрихом?',
   cross?'Какие стороны отмечены двумя штрихами?':sss?'Какие стороны отмечены одним штрихом?':'Назови общую сторону треугольников ABC и ADC.',
   sss?'Назови общую сторону треугольников ABC и ADC.':'Почему '+angles+'?',
   'Какой признак равенства можно применить?',
   'Выбери запись равенства треугольников.'
  ],
  reasons,
  hints:[
   cross?'Нужны треугольники по разные стороны от точки F.':'Найди верхний и нижний треугольники с вершинами A и C.',
   'Посмотри на одинаковые штрихи на сторонах.',
   cross||sss?'Найди стороны с одинаковым числом штрихов.':'Какая сторона принадлежит обоим треугольникам?',
   sss?'Какая сторона принадлежит обоим треугольникам?':cross?'Углы образованы двумя пересекающимися прямыми.':'Посмотри, какие равенства записаны в условии.',
   sss?'Мы нашли три пары равных сторон.':'Мы нашли две стороны и угол между ними.',
   cross?'D соответствует H, F — F, E — G.':'A соответствует A, B — D, C — C.'
  ],
  wrong:[
   cross?'Точки D, F, H лежат на одной прямой. Они не образуют треугольник.':'Нужны верхний △ABC и нижний △ADC.',
   'Равенство этих сторон не дано. Найди одинаковые штрихи.',
   cross||sss?'У этих сторон разные отметки. Найди одинаковые штрихи.':'AB есть только у △ABC. Найди сторону, которая есть и у △ADC.',
   sss?'Равенство углов не дано. Здесь нам нужна общая сторона.':'Равенство треугольников мы ещё доказываем. Его пока нельзя использовать.',
   sss?'Здесь известны три пары равных сторон. Углы в условии не даны.':'Для первого признака нужны две стороны и угол между ними. Три равных угла не гарантируют равенства треугольников.',
   cross?'Проверь порядок: D ↔ H, F ↔ F, E ↔ G.':'Проверь порядок: A ↔ A, B ↔ D, C ↔ C.'
  ],
  lines:['Рассмотрим '+pair+'.',first+' (по условию).',second+(cross||sss?' (по условию).':'.'),sss?'AC — общая сторона.':angles+(cross?' (вертикальные).':' (по условию).')],
  triangles:cross?['DFE','HFG']:['ABC','ADC']
 };
}
function choices(task,index){
 return task.steps[index].choices.map(choice=>{
  let label=choice.label.replace(/Δ/g,'△').replace(/\.$/,'');
  const common=task.params.problem===1&&index===2||task.params.problem===2&&index===3;
  if(common){label=label.startsWith('AC = AC')?'AC':label.startsWith('AB = AC')?'AB':label;}
  else if(index===1||index===2)label=label.split(' — ')[0];
  else if(index===3&&task.params.problem!==2){
   if(label.includes('вертикальные'))label='Это вертикальные углы';
   else if(label.includes('дано'))label='Их равенство дано в условии';
   else label='Потому что треугольники равны';
  }
  return {...choice,label};
 });
}
function proof(task,count){
 const data=lesson(task),lines=data.lines.slice(0,Math.min(count,4));
 if(count===5)lines.push(data.law);
 if(count>=6)lines.push(data.equal+'. '+data.law);
 return lines.length?`<section class="photo-proof-record" aria-label="Наше доказательство"><h2>${count>=6?'Доказательство собрано':'Наше доказательство'}</h2><ol>${lines.map(line=>`<li>${E(line)}</li>`).join('')}</ol></section>`:'';
}
function markup(task,work){
 const data=lesson(task),finished=work.step>=6,solving=work.stage===2&&!finished;
 const pane=finished?`<p class="photo-proof-progress">6 из 6 шагов</p><h2 id="photo-question" tabindex="-1">Доказательство собрано</h2><p class="photo-proof-conclusion">${E(data.equal)}</p><p>${E(data.law)}</p>`:
 solving?`<p class="photo-proof-progress">Шаг ${work.step+1} из 6</p><h2 id="photo-question" tabindex="-1">${E(data.questions[work.step])}</h2><form id="answerForm"><input id="answer" type="hidden"><div class="photo-proof-choices" role="group" aria-labelledby="photo-question">${choices(task,work.step).map((choice,i)=>`<button type="button" id="answer-choice-${i}" data-answer-choice="${E(choice.value)}" aria-pressed="false">${E(choice.label)}</button>`).join('')}</div><button class="primary" type="submit">Проверить</button></form><button type="button" id="hint" class="photo-proof-hint">Подсказка</button><div id="hintText" class="photo-proof-hint-text"></div>`:
 `<h2 id="photo-question" tabindex="-1">Докажи, что треугольники равны</h2><p class="photo-proof-conclusion">${E(data.pair)}</p><p>Рассмотри рисунок. Будем собирать доказательство по одному шагу.</p><button type="button" class="primary" data-proof-start>${work.step?'Продолжить доказательство':'Начать доказательство'}</button>`;
 return `<article class="photo-proof"><header class="photo-proof-heading"><p>Геометрия · рисунок ${task.params.problem}</p><h1>${E(data.title)}</h1></header><div class="photo-proof-layout"><div class="photo-proof-left"><div class="photo-proof-given"><strong>Дано:</strong> ${E(data.given)}</div><div class="photo-proof-drawing" data-proof-drawing></div>${proof(task,work.step)}</div><section class="photo-proof-step" aria-label="Текущий шаг">${pane}<p id="feedback" class="feedback" role="status"></p></section></div></article>`;
}
function diagram(host,task,step,draft){
 const box=host.querySelector('[data-proof-drawing]');if(!box)return;
 box.innerHTML=root.PathGrade7Construction.svg(task);
 const svg=box.querySelector('svg'),points=task.model.diagram.points,values=Object.values(points),xs=values.map(p=>p.x),ys=values.map(p=>p.y);
 svg.setAttribute('viewBox',[Math.min(...xs)-50,Math.min(...ys)-64,Math.max(...xs)-Math.min(...xs)+100,Math.max(...ys)-Math.min(...ys)+120].join(' '));
 svg.style.maxWidth='none';svg.querySelectorAll('text').forEach(label=>label.setAttribute('font-size','36'));
 const ns='http://www.w3.org/2000/svg',data=lesson(task),fills=document.createElementNS(ns,'g');fills.setAttribute('aria-hidden','true');fills.setAttribute('pointer-events','none');
 for(const [i,names]of data.triangles.entries()){
  const p=document.createElementNS(ns,'polygon');p.setAttribute('points',names.split('').map(name=>points[name].x+','+points[name].y).join(' '));p.setAttribute('fill',i?'#f1e6cc':'#deedf5');fills.append(p);
 }
 svg.prepend(fills);
 const active=step<6?task.steps[step].choices.find(choice=>choice.value===draft)?.label||'':'';
 const ids=new Set((active.match(/[A-Z]{2,3}/g)||[]));
 if(step===3&&task.params.problem!==2&&draft){(task.params.problem===3?['DFE','HFG']:['BCA','ACD']).forEach(id=>ids.add(id));}
 for(const group of svg.querySelectorAll('[data-core-part]'))group.classList.toggle('photo-proof-focus',ids.has(group.getAttribute('data-core-part')));
 const triangles=[...active.matchAll(/[Δ△]([A-Z]{3})/g)].map(m=>m[1]);
 for(const names of triangles){
  if(!names.split('').every(name=>points[name]))continue;
  const p=document.createElementNS(ns,'polygon');p.setAttribute('points',names.split('').map(name=>points[name].x+','+points[name].y).join(' '));p.setAttribute('fill','#d9892722');p.setAttribute('stroke','#a34d15');p.setAttribute('stroke-width','5');p.setAttribute('pointer-events','none');fills.append(p);
 }
}
function bind(host,task,work,callbacks){
 const locked=()=>host.inert||!!host.closest('[inert]');
 const input=host.querySelector('#answer');if(input)input.value=work.draft||'';
 function select(value){
  if(locked())return;
  input.value=value;
  host.querySelectorAll('[data-answer-choice]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.answerChoice===value)));
  diagram(host,task,work.step,value);callbacks.select?.(value);
 }
 host.querySelectorAll('[data-answer-choice]').forEach(b=>{b.setAttribute('aria-pressed',String(b.dataset.answerChoice===work.draft));b.onclick=()=>select(b.dataset.answerChoice);});
 host.querySelector('[data-proof-drawing]').onclick=event=>{
  if(!input||locked())return;
  const id=event.target.closest('[data-core-part]')?.getAttribute('data-core-part');if(!id||id.length===1)return;
  const options=choices(task,work.step).filter(c=>(c.label.match(/[A-Z]{2,3}/g)||[]).includes(id));
  if(options.length===1)select(options[0].value);
 };
 const form=host.querySelector('#answerForm');
 if(form){const check=event=>{event.preventDefault();if(!locked())callbacks.check?.(input.value);};form.onsubmit=check;const b=form.querySelector('[type=submit]');b.type='button';b.onclick=check;}
 host.querySelector('[data-proof-start]')?.addEventListener('click',()=>{if(!locked())callbacks.start?.();});
 host.querySelector('#hint')?.addEventListener('click',()=>{if(!locked())callbacks.hint?.();});
 diagram(host,task,work.step,work.draft);
}
root.PathPracticeView.photoProof=Object.freeze({supports,lesson,choices,markup,bind});
})(window);
