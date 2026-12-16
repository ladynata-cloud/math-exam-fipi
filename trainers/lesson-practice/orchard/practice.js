'use strict';
(() => {
const cover='orchard/orchard.svg';
const files=['orchard/practice-a.pdf','orchard/practice-b.pdf'];
const paths={
 left:'M20 12H4m7-7-7 7 7 7',right:'M4 12h16m-7-7 7 7-7 7',up:'m7 16 9-9m-9 0h9v9',
 check:'m5 12 4.6 4.6L19 7',close:'m6 6 12 12M18 6 6 18',
 book:'M12 6C10 4 5 4 2 5v14c3-1 8-1 10 1 2-2 7-2 10-1V5c-3-1-8-1-10 1Zm0 0v14',
 again:'M3 10a9 9 0 1 1 1 7M3 4v6h6',
 bulb:'M9 17c0-4-4-4-4-9a7 7 0 0 1 14 0c0 5-4 5-4 9zM10 21h4',
 circle:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0m-13 0 3 3 5-6',
 download:'M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4',
 help:'M21.5 12a9.5 9.5 0 1 1-19 0 9.5 9.5 0 1 1 19 0M9 9a3 3 0 1 1 4 3c-1 .4-1 1-1 2m0 2.8v.2',
 save:'M3.5 6v12A2 2 0 0 0 5.5 20h13a2 2 0 0 0 2-2V8L16 4H5.5a2 2 0 0 0-2 2ZM8 4v6h8V4M8 20v-6h8v6',
 blossom:'M12 3v18M3 12h18M6 6l12 12M18 6 6 18',
 report:'M4 20V9m8 11V4m8 16v-7',plus:'M5 12h14m-7-7v14',minus:'M5 12h14'
};
function icon(key,size=20){return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[key]}"/></svg>`}
function fruit(who,size=28){return `<svg width="${size}" height="${size}" viewBox="0 0 44 44" aria-hidden="true">${who===0?
 '<path fill="#f96b4a" d="M22 13C1 2-4 30 14 41c3 2 7-1 8-1s6 3 9 1C47 28 43 3 22 13"/><path d="M24 13C25 9 32 4 38 6c-3 7-9 7-14 7" fill="#188464"/><path d="M22 15q0-10-6-12" stroke="#163f3a" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M13 17q-5 2-4 9" fill="none" stroke-width="3" stroke="#fff3df" stroke-linecap="round"/>':
 '<path d="M21 8c-8 0-8 9-12 14C-5 40 13 43 22 43s26-5 12-21C29 16 31 8 21 8" fill="#ffcd52"/><path d="M22 10C20 4 13 1 7 3c3 6 9 7 15 7" fill="#188464"/><path d="M22 11q1-7 5-9" stroke="#163f3a" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M13 23q-5 5-3 9" fill="none" stroke-width="3" stroke="#fffaed" stroke-linecap="round"/><g fill="#ae6617"><circle cx="27" cy="32" r="1.4"/><circle cx="31" cy="29" r="1.4"/><circle cx="30" cy="35" r="1.1"/></g>'} </svg>`}
const drawings=[
 '<path d="M26 6v20h20A20 20 0 1 1 26 6" fill="#fd7753"/><path d="M30 3v19h19A20 20 0 0 0 30 3" fill="#ffbb5f"/><path d="M20 13a14 14 0 0 0-7 9" stroke="#ffeed3" fill="none" stroke-width="3" stroke-linecap="round"/>',
 '<g transform="rotate(-11 26 26)"><rect x="5" y="8" width="41" height="37" rx="6" fill="#207a65"/><path d="M7 20h37M7 33h37M18 10v33M32 10v33" stroke="#ebf7d8" stroke-width="2.4"/><path d="M19 9h12v10H19zM33 21h12v11H33zM6 21h11v11H6zM19 34h12v10H19z" fill="#e1ed60"/><path d="M25 23v7m-3-3h6" stroke="#fff" stroke-linecap="round" stroke-width="2"/></g>',
 '<path d="m4 27 3-17a4 4 0 0 1 4-4l16-2q3 0 5 2l16 17q3 3 0 6L29 48q-3 3-6 0L6 31q-2-2-2-4" fill="#ffb13e"/><circle cx="13" cy="14" r="3.5" fill="#fff9ed"/><path d="m19 38 16-20" stroke="#6c421e" stroke-width="3.6" stroke-linecap="round"/><g fill="none" stroke="#6c421e" stroke-width="3"><circle cx="21" cy="23" r="3"/><circle cx="34" cy="33" r="3"/></g>',
 '<g transform="rotate(8 26 26)"><rect x="6" y="5" width="40" height="43" rx="9" fill="#8a78c9"/><path d="M13 26h13m-6.5-6.5v13M32 14h4v6m-4 0h8m-9 6h10m-9 6q9-4 5 2l-5 5h8" stroke="#fffdf5" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" fill="none"/></g>'];
const dicon=(i,size=42)=>`<span class="drawing color${i}"><svg width="${size}" height="${size}" viewBox="0 0 52 52" aria-hidden="true">${drawings[i]}</svg></span>`;


const groups=[
 {title:'Части целого',short:'Части целого',about:'Найди остаток по схеме и по условию.',ids:[0,1],theme:'melon'},
 {title:'Доля от числа',short:'Доля от числа',about:'Узнай, сколько предметов в каждой части.',ids:[2,3],theme:'pear'},
 {title:'Проценты и цены',short:'Проценты и цены',about:'Найди прибавку и новую цену покупки.',ids:[4,5,6,7],theme:'orange'},
 {title:'Смешанные числа',short:'Смешанные числа',about:'Сложи, вычти и сократи дроби.',ids:[8,9,10,11],theme:'plum'}
];
const idxs=groups.flatMap(g=>g.ids);
const group=i=>groups.findIndex(g=>g.ids.includes(i));
const gcd=(a,b)=>b?gcd(b,a%b):a;
const num=n=>String(n).replace(/\B(?=(\d{3})+(?!\d))/g,'\u202f');
const rub=n=>num(n)+'&nbsp;₽';
const F=(n,d)=>`<span class="frac" aria-label="${n} из ${d}"><span>${n}</span><span>${d}</span></span>`;
const M=(a,n,d)=>`<span class="mx">${a||''}${n?F(n,d):''}</span>`;
function simple(n,d){
 const a=Math.floor(n/d), b=n%d, g=gcd(b,d);
 return b?M(a,b/g,d/g):String(a);
}
function reduceLine(n,d){
 const a=Math.floor(n/d),b=n%d;
 return b===0?' = '+a:gcd(b,d)>1?' = '+simple(n,d):'';
}
const intField=(label,n,unit='')=>({type:'int',label,n,d:1,unit});
const fracField=(label,n,d,type='frac')=>({type,label,n,d});
const answerField=(n,d)=>fracField('Ответ',n,d,'mixed');
const addExplain=(n,d)=>`${F(n,d)} = 1 + ${F(n-d,d)}`;
const expr=s=>`<div class="formula">${s}<span class="eq">=</span><span class="mystery">?</span></div>`;
function lesson(id,seed){
 const pick=arr=>arr[(seed+(id*3))%arr.length];

 if(id===0){
   const [d,a,b]=pick([[12,5,3],[10,2,5],[12,3,4],[10,4,4],[12,6,3],[10,2,4],[12,5,2],[10,3,5]]);
   const n=d-a-b;
   return {title:'Сколько места для слив?',prompt:`Сад разделили на ${d} равных участков. Яблони занимают ${F(a,d)} сада, груши — ${F(b,d)}. На остальных участках растут сливы.`,
    question:'Отметь столько участков, сколько занимают сливы. Можно выбрать любые.',widget:'tiles',cells:d,target:n,model:[[a,b,n],['Яблони','Груши','Сливы']],
    hints:[`Весь сад — это ${F(d,d)}. Вычти из целого обе известные доли.`,`Яблони и груши заняли ${a} + ${b} = ${a+b} участков. Сколько осталось из ${d}?`],
    steps:[`Яблони и груши вместе занимают ${F(a,d)} + ${F(b,d)} = ${F(a+b,d)} сада.`,`Под сливами ${F(d,d)} − ${F(a+b,d)} = ${F(n,d)}${reduceLine(n,d)} сада. Это ${n} из ${d} участков.`],
    wrong:x=>x===a+b?'Это яблони и груши вместе. Сколько участков осталось для слив?':x>n?'Сливам досталось меньше места. Вычти из общего числа участки с яблонями и грушами.':'Для слив осталось больше места. Посчитай, сколько участков свободно после посадки яблонь и груш.'};
 }
 if(id===1){
   const [d,a,b,c]=pick([[12,3,2,3],[16,5,3,2],[15,4,3,2],[18,5,4,3],[20,7,3,2],[12,2,3,4],[16,3,5,4],[15,2,3,4]]);
   const n=d-a-b-c;
   return {title:'Цветочная клумба',prompt:`Розы занимают ${F(a,d)} площади клумбы, лилии — ${F(b,d)}, а пионы — ${F(c,d)}. На всей оставшейся площади растут астры.`,
    question:'Какую часть клумбы занимают астры? Сократи дробь, если можно.',fields:[fracField('Доля астр',n,d)],model:[[a,b,c,n],['Розы','Лилии','Пионы','Астры']],
    hints:[`Замени единицу дробью со знаменателем ${d}. Сложи числители трёх известных долей.`,`Всего равных частей — ${d}, из них занято ${a+b+c}. Запиши остаток в числитель. Знаменатель оставь прежним.`],
    steps:[`Вся клумба — ${F(d,d)}. Под розами, лилиями и пионами ${F(a,d)} + ${F(b,d)} + ${F(c,d)} = ${F(a+b+c,d)}.`,`Доля астр равна ${F(d,d)} − ${F(a+b+c,d)} = ${F(n,d)}${reduceLine(n,d)}.`],
    wrong:x=>near(x,(d-n)/d)?'Это доля трёх названных цветов вместе. Найди остаток от целого.':'Вычти из целого все три доли. При вычитании одинаковые знаменатели сохраняются.'};
 }
 if(id===2){
   const [total,n,d]=pick([[240,3,8],[180,4,9],[280,3,7],[320,5,8],[270,5,9],[360,5,12],[240,7,12],[350,4,7]]);
   const one=total/d,k=one*n;
   return {title:'Яблоки для сока',prompt:`Собрали ${total} кг яблок. Из ${F(n,d)} всего урожая решили сделать сок.`,question:'Сколько килограммов яблок взяли для сока?',fields:[intField('Масса яблок',k,'кг')],model:[[n,d-n],['Для сока','Осталось']],
    hints:[`Знаменатель говорит, на сколько равных частей делим весь урожай. Числитель показывает, сколько таких частей берём.`,`В одной части ${total} : ${d} = ${one} кг. Умножь эту массу на ${n}.`],
    steps:[`Находим ${F(1,d)} урожая. Это ${total} : ${d} = ${one} кг.`,`Для сока взяли ${n} ${n<5?'такие части':'таких частей'}. Получаем ${one} · ${n} = ${k} кг.`],
    wrong:x=>x===one?'Это масса одной части. Умножь её на числитель.':x===total-k?'Это оставшиеся яблоки. Нужна масса яблок для сока.':'Сначала раздели массу всего урожая на знаменатель, затем умножь на числитель.'};
 }
 if(id===3){
   const [d,a,less,one]=pick([[12,3,1,20],[10,2,1,18],[12,3,2,25],[15,4,2,20],[10,2,1,24],[15,4,3,16],[12,3,1,18],[10,2,1,28]]);
   const total=d*one,b=a-less,c=d-2*a-b;
   return {title:'Четыре начинки',prompt:`Испекли ${total} пирожков. С яблоками было ${F(a,d)} всех пирожков. Пирожков с вишней было на ${F(less,d)} <b>от общего числа</b> меньше, чем с яблоками. С творогом испекли столько же, сколько с яблоками. Остальные пирожки — с капустой.`,
    question:'Какие доли приходятся на пирожки с вишней и с капустой? Сколько пирожков с капустой испекли?',
    fields:[fracField('Доля пирожков с вишней',b,d),fracField('Доля пирожков с капустой',c,d),intField('Пирожки с капустой',c*one,'шт.')],model:[[a,b,a,c],['С яблоками','С вишней','С творогом','С капустой']],
    hints:[`Из доли пирожков с яблоками вычти ${F(less,d)}. Долю с творогом не забудь посчитать отдельно.`,`Для капусты осталось ${d} − ${a} − (${a} − ${less}) − ${a} равных частей. Чтобы узнать количество пирожков в каждой части, раздели ${total} на ${d}.`],
    steps:[`С вишней — ${F(a,d)} − ${F(less,d)} = ${F(b,d)}${reduceLine(b,d)} всех пирожков.`,`С яблоками и с творогом — по ${F(a,d)}. С капустой — ${F(d,d)} − ${F(a,d)} − ${F(b,d)} − ${F(a,d)} = ${F(c,d)}${reduceLine(c,d)}.`,`С капустой испекли ${total} : ${d} · ${c} = ${one} · ${c} = ${c*one} шт.`],
    wrong:(x,i)=>i===0?'От доли пирожков с яблоками отними указанную разницу.':i===1?'Вычти из единицы три доли. У яблок и творога они одинаковые.':x===one?'Столько пирожков в одной части. Проверь, сколько таких частей приходится на капусту.':'Раздели общее число пирожков на знаменатель доли с капустой и умножь на её числитель.'};
 }
 if(id===4){
   const p=pick([15,24,18,12,25,16,23,14]);
   const more=`${p%10} ${p%10<5?'клетки':'клеток'}`;
   return {title:'Квадрат из ста клеток',prompt:`Весь квадрат — это 100%. В нём 10 рядов по 10 одинаковых клеток.`,
    question:`Закрась ${p}% квадрата. Можно выбрать любые клетки.`,widget:'tiles',cells:100,target:p,
    hints:['Каждая из ста клеток — это 1% квадрата. Полная строка — 10%.',`Сначала закрась ${p>=20?'два полных ряда':'один полный ряд'}. Добавь ещё ${more}.`],
    steps:[`Одна клетка занимает ${F(1,100)} квадрата, то есть 1%.`,`${p}% — это ${F(p,100)} квадрата. Можно закрасить ${p>=20?'два ряда':'один ряд'} и ещё ${more}.`],
    wrong:x=>x===100-p?'Это оставшаяся часть квадрата. Сколько клеток нужно закрасить?':x>p?'Клеток больше, чем нужно. Коснись лишних ещё раз.':'Клеток пока мало. В каждом полном ряду 10 клеток.'};
 }
 if(id===5){
   const price=pick([1800,2400,3200,1600,2600,3400,2800,3600]);
   const p=pick([15,10,15,15,10,15,10,15]);
   const one=price/100, inc=one*p;
   return {title:'Новый ценник',prompt:`Рюкзак стоил ${rub(price)}. Его цена выросла на ${p}%.`,question:'Сколько прибавили к цене и сколько теперь стоит рюкзак?',
    fields:[intField('1% от старой цены',one,'₽'),intField('На сколько подорожал',inc,'₽'),intField('Новая цена',price+inc,'₽')],
    hints:['Чтобы найти 1%, раздели старую цену на 100.','Умножь стоимость одного процента на '+p+'. Прибавь полученную сумму к старой цене.'],
    steps:[`Находим 1% от старой цены. Получаем ${num(price)} : 100 = ${rub(one)}.`,`Прибавка составляет ${num(one)} · ${p} = ${rub(inc)}.`,`Рюкзак теперь стоит ${num(price)} + ${num(inc)} = ${rub(price+inc)}.`],
    wrong:(x,i)=>i===0?'Один процент — сотая часть старой цены.':i===1?(x===price+inc?'Это новая цена. Во второй строке запиши только прибавку.':'Здесь нужна только прибавка. Умножь 1% от старой цены на '+p+'.'):(x===inc?'Это только прибавка. Прибавь её к старой цене.':'Цена выросла. Сложи старую цену и прибавку.')};
 }
 if(id===6){
   const count=pick([4,3,5,4,3,4,5,4]),table=pick([1800,2100,2400,1500,1800,2300,2000,2400]),chair=pick([900,500,600,700,800,600,400,500]);
   const correct=`(${num(table)} + ${chair} · ${count}) : 100 · 15`;
   const options=[correct,`(${num(table)} + ${chair}) : 100 · 15`,`(${num(table)} + ${chair}) · ${count} : 100 · 15`,`${num(table)} + ${chair} · ${count}`];
   const order=pick([[2,0,1,3],[3,1,2,0],[0,3,2,1],[3,2,0,1],[1,0,2,3],[2,1,3,0],[1,2,0,3],[0,1,3,2]]);
   const cost=table+chair*count;
   return {title:'Один стол и несколько стульев',prompt:`В наборе один стол за ${rub(table)} и ${count} ${count===5?'стульев':'стула'} по ${rub(chair)}. Все предметы подорожали на 15%.`,question:'Как найти, на сколько рублей подорожал весь набор?',
    widget:'options',options:order.map(i=>options[i]),target:order.indexOf(0),
    hints:['Сначала запиши старую цену набора. Только стулья повторяются несколько раз.',`Чтобы найти прибавку, раздели стоимость всех предметов на 100 и умножь на 15.`],
    steps:[`Верное выражение — <b>${correct}</b>.`,`За все стулья платили ${chair} · ${count} = ${rub(chair*count)}. Весь набор стоил ${num(table)} + ${num(chair*count)} = ${rub(cost)}.`,`Прибавка равна ${num(cost)} : 100 · 15 = ${rub(cost*15/100)}.`],
    wrong:x=>['','Здесь посчитан только один стул. Проверь количество стульев.','Здесь цена стола тоже умножена на число стульев. А стол один.','Это старая цена всего набора. Осталось найти 15% от неё.'][order[x]]};
 }
 if(id===7){
   const [sofa,table,chair,count]=pick([[3200,2000,700,4],[2800,1600,800,3],[3700,1800,600,4],[4200,2100,500,4],[3600,2400,900,4],[2400,2000,600,3],[3500,1600,700,4],[4500,1800,500,4]]);
   const rest=table+chair*count, old=sofa+rest, a=sofa/10,b=rest*15/100, inc=a+b;
   const row=(item,cost,extra,rate)=>`<tr><td>${item}</td><td>${rub(cost)}</td><td>${extra}</td><td>+${rate}%</td></tr>`;
   return {title:'Покупка мебели',prompt:`Магазин поднял цены. В таблице указаны старые цены <b>за один предмет</b>. В набор входят диван, стол и все стулья из таблицы.
   <table><thead><tr><th>Предмет</th><th>Цена за 1 шт.</th><th>Шт.</th><th>Рост</th></tr></thead><tbody>${row('Диван',sofa,1,10)}${row('Стол',table,1,15)}${row('Стул',chair,count,15)}</tbody></table>`,
    question:'На сколько рублей подорожал весь набор? Сколько он стоит теперь?',
    fields:[intField('Общая прибавка',inc,'₽'),intField('Новая цена набора',old+inc,'₽')],
    hints:[`Объедини предметы с одинаковым процентом повышения. Умножь цену стула на ${count}.`,`Диван подорожал на ${rub(a)}. Стол и все стулья вместе стоили ${rub(rest)}. Найди 15% этой суммы и сложи две прибавки.`],
    steps:[`Диван подорожал на ${num(sofa)} : 100 · 10 = ${rub(a)}.`,`Стол и все стулья стоили ${num(table)} + ${chair} · ${count} = ${rub(rest)}. Их цена выросла на ${num(rest)} : 100 · 15 = ${rub(b)}.`,`Общая прибавка равна ${a} + ${b} = ${rub(inc)}.`,`Новая цена набора равна ${num(sofa)} + ${num(rest)} + ${num(inc)} = ${rub(old+inc)}.`],
    wrong:(x,i)=>i===0?(x===a+(table+chair)*15/100?'В расчёт попал только один стул. Сколько их в наборе?':x===old+inc?'Это новая цена. Найди разницу между новой и старой ценой.':'Сложи 10% цены дивана и 15% стоимости стола со всеми стульями.'):(x===old?'Это цена до подорожания. Добавь к ней общую прибавку.':x===inc?'Это только прибавка. Учти ещё и старую цену.':'Сложи старую цену всего набора и общую прибавку.')};
 }


 if(id===8){
   const [a,n,b,m,d]=pick([[4,5,3,4,6],[3,7,5,8,9],[6,7,2,5,8],[7,9,4,7,12],[5,8,3,7,10],[8,6,2,5,7],[2,7,5,5,9],[4,7,6,8,12]]);
   const w=a+b, f=n+m,ans=w*d+f;
   return {title:'Сложение с переходом через единицу',prompt:expr(`${M(a,n,d)} + ${M(b,m,d)}`),question:'Вычисли и выдели целую часть. Сократи дробь, если можно.',
    fields:[answerField(ans,d)],
    hints:['Сложи целые части отдельно. В дробных частях сложи числители и сохрани общий знаменатель.',`Из ${F(f,d)} выдели единицу. Прибавь её к ${w}.`],
    steps:[`Целые части дают ${a} + ${b} = ${w}. Дробные части дают ${F(n,d)} + ${F(m,d)} = ${F(f,d)}.`,`Выделяем целую единицу. Получаем ${addExplain(f,d)}.`,`Сумма равна ${M(w+1,f-d,d)}${reduceLine(ans,d)}.`],
    wrong:x=>near(x,ans/d-1)?'Остаток верный. Прибавь ещё единицу к целой части.':near(x,w+f/(2*d))?'Знаменатель остаётся прежним. Складывай только числители.':'После сложения дробных частей получится больше единицы. Перенеси одну единицу в целую часть.'};
 }
 if(id===9){
   const [a,b,n,d]=pick([[13,6,4,9],[16,8,7,12],[12,4,5,8],[14,5,3,7],[19,8,7,10],[17,9,5,11],[15,7,7,9],[18,6,5,12]]);
   const w=a-1-b, r=d-n;
   return {title:'Вычитание из целого',prompt:expr(`${a} − ${M(b,n,d)}`),question:'Размени одну целую единицу на дробные части и найди разность.',
    fields:[answerField(w*d+r,d)],
    hints:[`Одна целая единица — это ${F(d,d)}. Представь ${a} как ${a-1} и ещё одну единицу.`,`Запиши ${a} = ${M(a-1,d,d)}. Теперь можно вычесть целые части и дробные части по отдельности.`],
    steps:[`Разменяем единицу. ${a} = ${a-1} + ${F(d,d)} = ${M(a-1,d,d)}.`,`${M(a-1,d,d)} − ${M(b,n,d)} = ${M(w,r,d)}${reduceLine(w*d+r,d)}.`],
    wrong:x=>near(x,w+1+r/d)?'При размене целая часть уменьшается на единицу. Проверь, сколько целых осталось.':`После размена получится ${M(a-1,d,d)}. Теперь вычти ${M(b,n,d)}.`};
 }
 const [a,n,b,m,d]=id===10?
 pick([[9,3,5,9,14],[11,5,7,13,18],[8,3,4,9,16],[12,5,6,13,20],[9,5,3,11,12],[8,7,5,19,24],[11,5,4,11,16],[7,5,2,17,20]]):
 pick([[12,3,11,11,14],[10,5,9,13,16],[8,1,7,7,10],[15,7,14,19,20],[9,3,8,15,18],[6,5,5,13,24],[13,7,12,11,12],[11,5,10,17,28]]);
 const w=a-1-b,r=d+n-m,ans=w*d+r;
 const fields=[answerField(ans,d)];
 if(id===10)fields.unshift(intField(`После размена ${M(a,n,d)} = ${M(a-1,'?',d)}. Чему равен числитель?`,n+d));
 return {title:id===10?'Размен одной целой':'Разность меньше единицы',prompt:expr(`${M(a,n,d)} − ${M(b,m,d)}`),
    question:id===10?'Заполни пропуск, затем вычисли разность и сократи дробь.':'Вычисли разность и сократи дробь. Поле для целой части можно оставить пустым.',fields,
    hints:[`Числитель ${n} меньше ${m}. Нужен размен. Замени одну целую единицу на ${F(d,d)}.`,`После размена числитель равен ${d} + ${n}. Вычти из этой суммы ${m}, а для целой части вычисли ${a-1} − ${b}.`],
    steps:[`Разменяем единицу. ${M(a,n,d)} = ${a-1} + ${F(d,d)} + ${F(n,d)} = ${M(a-1,d+n,d)}.`,`${M(a-1,d+n,d)} − ${M(b,m,d)} = ${M(w,r,d)}${reduceLine(ans,d)}.`,`Числитель и знаменатель делим на ${gcd(r,d)}. ${w?'Целая часть не меняется.':'Целых единиц не осталось.'}`],
    wrong:(x,i)=>id===10&&i===0?`Прибавь к числителю ${n} ещё ${d} долей. Знаменатель сохраняется.`:near(x,ans/d+1)?'При размене надо уменьшить целую часть на единицу.':`Сначала размени одну целую единицу. В дробной части из суммы ${d} + ${n} вычти ${m}.`};
}
const near=(x,y)=>Math.abs(x-y)<1e-8;
function memo(){
 return [
 ['Части целого',`Всё целое можно записать дробью с одинаковыми числителем и знаменателем. Если известны несколько частей, вычти их из целого.<div class="example">${F(8,8)} − ${F(3,8)} − ${F(1,8)} = ${F(4,8)} = ${F(1,2)}</div>Чтобы сократить дробь, раздели числитель и знаменатель на одно и то же число.`],
 ['Доля от числа',`Сначала раздели число на знаменатель, затем умножь на числитель.<div class="example">${F(3,5)} от 60 &nbsp; → &nbsp; 60 : 5 · 3 = 36</div>«Столько же» означает такую же долю. Если доля меньше на ${F(1,5)} от общего количества, вычти ${F(1,5)} из известной доли.`],
 ['Проценты и цены',`1% — одна сотая целого. Чтобы найти 15% от 600 ₽, раздели 600 на 100 и умножь на 15.<div class="example">600 : 100 · 15 = 90 ₽<br>600 + 90 = 690 ₽</div><b>На сколько подорожало?</b> Нужна прибавка, 90 ₽.<br><b>Сколько стоит теперь?</b> Нужна новая цена, 690 ₽.<br>В наборе умножай цену каждого товара на его количество. Для товаров с разными процентами находи прибавки отдельно.`],
 ['Смешанные числа',`При сложении и вычитании дробей с одинаковыми знаменателями сохраняй знаменатель. <br><b>Сложение.</b> Если дробная часть стала не меньше единицы, выдели из неё целую часть.<div class="example">${M(2,4,5)} + ${M(1,3,5)} = ${M(3,7,5)} = ${M(4,2,5)}</div><b>Вычитание.</b> Если долей не хватает, уменьши целую часть на один и прибавь к числителю знаменатель.<div class="example">7 − ${M(2,1,4)} = ${M(6,4,4)} − ${M(2,1,4)} = ${M(4,3,4)}<br>${M(5,1,6)} − ${M(2,5,6)} = ${M(4,7,6)} − ${M(2,5,6)} = ${M(2,1,3)}</div>`]
 ];
}

const app=document.getElementById('app'),modal=document.getElementById('modal');
const names=['Вариант А','Вариант Б'];
const embedded=window.self!==window.top;
document.body.classList.toggle('embedded',embedded);
const STORE='mathexam.lesson.orchard.v1';
function blank(seq,prev=null){return {seq,bad:0,hints:0,guide:false,done:'',raw:{},choice:-1,cells:[],prev}}
function makeUser(k){return {round:1,items:idxs.map(i=>blank(k*3))}}
let memory={who:0,users:[makeUser(0),makeUser(1)]}, persisted=true;
// Only restore typed fields and counters. Regenerate feedback from the exercises.
function restoreItem(entry,id,initial){
 const natural=n=>Number.isSafeInteger(n)&&n>=0&&n<1000000;
 if(!entry||!natural(entry.seq))return blank(initial);
 const r=blank(entry.seq),q=lesson(id,r.seq);
 for(const key of ['bad','hints'])if(natural(entry[key]))r[key]=entry[key];
 r.hints=Math.min(2,r.hints);
 r.guide=entry.guide===true;
 const marks=['first','help','study'];
 r.done=marks.includes(entry.done)?entry.done:'';
 r.prev=marks.includes(entry.prev)?entry.prev:null;
 if(q.widget==='tiles' && Array.isArray(entry.cells)){
   r.cells=Array.from(new Set(entry.cells.filter(i=>natural(i)&&i<q.cells)));
 }else if(q.widget==='options' && natural(entry.choice)&&entry.choice<q.options.length){
   r.choice=entry.choice;
 }else if(q.fields){
   q.fields.forEach((f,i)=>{
     for(const part of f.type==='int'?['n']:f.type==='mixed'?['n','d','w']:['n','d']){
       const key=i+part, value=entry.raw?.[key];
       if(typeof value==='string' && /^\d{0,6}$/.test(value))r.raw[key]=value;
     }
   });
 }
 return r;
}
function loadVariant(k){
 if(!persisted)return;
 try{
  const saved=JSON.parse(localStorage.getItem(STORE+'.'+k));
  if(!Array.isArray(saved?.items))return;
  const variant=makeUser(k);
  if(Number.isSafeInteger(saved.round)&&saved.round>=1)variant.round=saved.round;
  variant.items=idxs.map(i=>restoreItem(saved.items[i],i,k*3));
  memory.users[k]=variant;
 }catch(e){persisted=false}
}
try{memory.who=localStorage.getItem(STORE+'.active')==='1'?1:0}catch(e){persisted=false}
const requested=new URLSearchParams(location.search).get('set');
if(requested==='a'||requested==='b')memory.who=requested==='a'?0:1;
loadVariant(memory.who);
const user=()=>memory.users[memory.who], rec=i=>user().items[i], who=()=>names[memory.who];
const doneN=ids=>ids.filter(i=>rec(i).done).length;
const goodN=ids=>ids.filter(i=>rec(i).done==='first').length;
const revise=ids=>ids.filter(i=>rec(i).done && rec(i).done!=='first');
function save(){
 const target=location.pathname+'?set='+(memory.who?'b':'a');
 document.getElementById('openBoard').href='/trainers/trainer-board.html?trainer='+encodeURIComponent(target);
 try{
  localStorage.setItem(STORE+'.active',String(memory.who));
  localStorage.setItem(STORE+'.'+memory.who,JSON.stringify(user(),(key,val)=>key==='note'?undefined:val));
 }catch(e){persisted=false}
}
save();
let mode='home',scope=-1,queue=[],at=0,issue=null;
const idsFor=k=>k<0?idxs:groups[k].ids;
const current=()=>queue[at];
const Q=i=>lesson(i,rec(i).seq);
const plural=(n,w1,w2,w5)=>n%100>=11&&n%100<=14?w5:n%10===1?w1:n%10>=2&&n%10<=4?w2:w5;
const howMany=n=>`${n} ${plural(n,'задание','задания','заданий')}`;
const total=idxs.length;
function btn(action,txt,cls='primary',d=''){return `<button class="btn ${cls}" data-do="${action}" data-x="${d}">${txt}</button>`}
function bar(n,t,text='Прогресс'){return `<div class="track" role="progressbar" aria-label="${text}" aria-valuemin="0" aria-valuemax="${t}" aria-valuenow="${n}"><i style="width:${100*n/t}%"></i></div>`}
function header(){
 const home=mode==='home';
 return `<header>
 ${home?`<div class="brand">${fruit(0,34)}Математика<span class="sep"></span><span class="sub">Тренажёр</span></div>`:btn('home',icon('left')+'К темам','plain')}
 <div class="top-actions">${home?'':`<span class="student">${fruit(memory.who,23)}<span><span class="long">Вариант </span>${who().slice(-1)}</span></span>`}
 ${btn('memo',icon('book',19)+'Памятка','light')}</div>
 </header>`;
}
function foot(){return `<footer>${persisted?icon('save',16)+'Прогресс каждого варианта хранится в этом браузере.':'Браузер отключил сохранение. Результат доступен, пока открыта вкладка.'}</footer>`}
function homeUI(){
 const n=doneN(idxs), review=revise(idxs).length;
 const control=btn('start',`${n===total?'Посмотреть итог':n?'Продолжить тренировку':'Начать тренировку'} ${icon('right',22)}`,'primary start',-1);
 return `<main>
  <section class="hero"><img alt="" src="${cover}" class="cover">
   <div class="intro">
    <h1>Дроби и проценты</h1>
    <div class="count">${n===0?'12 заданий':`Пройдено ${n} из ${total}`} <span>·</span> 4 темы <span>·</span> ${user().round>1?'Круг '+user().round:'Без таймера'}</div>
    <div class="picker"><div class="pick-label">Выбери вариант</div>
    <div role="group" aria-label="Выбери вариант" class="profiles">${names.map((name,k)=>`<button class="person ${memory.who===k?'selected':''}" data-do="select" data-x="${k}" aria-pressed="${memory.who===k}">${fruit(k,24)}${name}<span class="tick">${memory.who===k?icon('check',16):''}</span></button>`).join('')}</div></div>
    ${control}
   </div>
  </section>
  <section class="topics">
   <div class="section-head"><h2>По темам</h2>${n?btn('results',icon('report',17)+'Мой результат','link',-1):'<span>Можно начать с любой</span>'}</div>
   <div class="cards">${groups.map((g,i)=>{
     const a=doneN(g.ids),b=g.ids.length;
     return `<button class="topic" data-do="start" data-x="${i}"><span class="topline">${dicon(i)}<span class="go">${a===b?icon('circle',25):icon('up',22)}</span></span>
     <span class="title">${g.title}</span><span class="about">${g.about}</span>
     <span class="small-progress"><span class="rail"><i style="width:${100*a/b}%"></i></span><span>${a} из ${b}</span></span>
     </button>`;
    }).join('')}</div>
    ${review?`<div class="review">${icon('again')}<div>Стоит повторить <b>${howMany(review)}</b></div>${btn('review','Решить похожие '+icon('right',17),'light',-1)}</div>`:''}
  </section>
  <section class="homework"><div class="pdfmark">${icon('book',23)}</div>
    <div class="sheet"><h3>Домашняя работа · ${who()}</h3><span>2 страницы А4 · Около 25 минут</span></div>
    ${btn('sheet',icon('download',18)+'Скачать PDF','light')}</section></main>${foot()}`;
}
function show(reset=true){
 const page=mode==='home'?homeUI():mode==='task'?taskUI():summaryUI();
 app.innerHTML=header()+page;
 document.title=(mode==='task'?Q(current()).title:mode==='summary'?'Результат · '+who():'Дроби и проценты')+' · Тренажёр';
 if(reset){window.scrollTo(0,0); const h=app.querySelector('h1');h.setAttribute('tabindex','-1');h.focus({preventScroll:true})}
}
function begin(k){
 scope=k;queue=idsFor(k).filter(i=>!rec(i).done);at=0;issue=null;
 mode=queue.length?'task':'summary';show();
}
function startAgain(k,onlyWeak){
 const list=onlyWeak?revise(idsFor(k)):idsFor(k);
 if(!list.length)return;
 if(!onlyWeak&&k<0)user().round++;
 for(const i of list){const r=rec(i);user().items[i]=blank(r.seq+1,onlyWeak?r.prev||r.done:null)}
 save();scope=k;queue=list;at=0;issue=null;mode='task';show();
}
function finish(status){
 const r=rec(current());r.done=status;save();issue=null;
 show(false);focusFeedback();
}
function advance(){
 if(at+1<queue.length){at++;issue=null;show()}
 else{mode='summary';show()}
}
function pane(q,r){
 if(q.widget==='tiles'){
  const hundred=q.cells===100,w=hundred?10:q.cells/2;
  return `<div class="playground ${hundred?'hundred':''}">
   <div class="grid" role="group" aria-label="${hundred?'Квадрат из ста клеток':'Участки сада'}" style="--columns:${w}">${Array.from({length:q.cells},(_,i)=>{
     const sel=r.done===`study`?i<q.target:r.cells.includes(i);return `<button data-do="tile" data-x="${i}" class="tile" aria-label="Ряд ${Math.floor(i/w)+1}, место ${1+i%w}" aria-pressed="${sel}" ${r.done?'disabled':''} tabindex="${i===0?0:-1}">${hundred?'':'<span>'+icon('check',23)+'</span>'}</button>`
   }).join('')}</div>
   <div class="tools"><div class="chosen"><span>${r.done===`study`?`В решении`:`Выбрано`}</span><strong id="tally" aria-live="polite">${r.done===`study`?q.target:r.cells.length} из ${q.cells}</strong></div>
    ${r.done?'':`<div class="adjust"><button class="square" data-do="fewer" aria-label="Убрать одну клетку">${icon('minus',18)}</button><button class="square" data-do="more" aria-label="Добавить одну клетку">${icon('plus',18)}</button></div>${btn('erase','Очистить','textonly')}`}</div></div>`;
 }
 if(q.widget==='options'){
  return `<div class="choices" role="group" aria-label="Выбери выражение">${q.options.map((o,i)=>`<button data-do="choose" class="choice" data-x="${i}" aria-pressed="${(r.done===`study`?q.target:r.choice)===i}" ${r.done?'disabled':''}><span>${'АБВГ'[i]}</span>${o}</button>`).join('')}</div>`;
 }
 if(r.done==='study')return '';
 return `<div class="fields">${q.fields.map((f,i)=>{
  function input(part,lab,extra=''){
   const key=i+part;
   const value=String(r.raw[key]||'').slice(0,6).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
   return `<input inputmode="numeric" autocomplete="off" aria-labelledby="label${i} tag${key}" maxlength="6" data-field="${key}" value="${value}" class="${extra}" ${r.done?'disabled':''}><span id="tag${key}" class="sr">${lab}</span>`;
  }
  const int=f.type==='int',mix=f.type==='mixed';
  const control=int?input('n','Число','integer')+(f.unit?`<span class="unit">${f.unit}</span>`:''):
  (mix?input('w','Целая часть','whole'):'')+`<span class="stack">${input('n','Числитель')}<i></i>${input('d','Знаменатель')}</span>`;
  const prev=issue?.check?.[i];
  return `<div class="field ${prev?(prev.valid?'valid':'error'):''}" data-row="${i}"><div class="lab" id="label${i}">${f.label}</div><div class="ans">${control}<span class="mark">${prev?icon(prev.valid?'check':'close',17):''}</span></div></div>`;
 }).join('')}</div>${q.fields.some(f=>f.type==='mixed')&&!r.done?`<div class="input-tip">Слева — целая часть. Справа — числитель и знаменатель.</div>`:''}`;
}
function model(q){
 if(!q.model)return '';
 const [numbers,labels]=q.model,n=numbers.reduce((a,b)=>a+b,0);
 return `<div class="model"><div class="modelgrid" aria-hidden="true">${numbers.map((a,k)=>`<i class="block${k}"></i>`.repeat(a)).join('')}</div><div class="legend">${labels.map((label,i)=>`<span><i class="block${i}"></i>${label} ${F(numbers[i],n)}</span>`).join('')}</div></div>`;
}
function solution(q){
 return `${model(q)}<ol class="steps">${q.steps.map(s=>`<li>${s}</li>`).join('')}</ol>`
}
function taskUI(){
 const id=current(),q=Q(id),r=rec(id),g=group(id),ids=idsFor(scope),end=at===queue.length-1;
 const stat=r.done;
 const label=scope===-1?'Вся тренировка':'По теме';
 const progress=doneN(ids);
 const content=`<div class="problem">${q.prompt}</div><p class="question">${q.question}</p>`;
 let feedback='';
 if(stat){
   feedback=`<section class="feedback ${stat==='study'?'info':'correct'}" id="response" aria-live="polite" tabindex="-1"><h3>${icon(stat==='study'?'book':'circle',23)}${stat==='study'?'Разберём по шагам':stat==='first'?'Верно с первой попытки!':r.bad?'Теперь верно!':'Верно!'}</h3>
   ${r.note?`<p>${r.note}</p>`:''}${solution(q)}${stat==='study'?'<p>В конце можно будет решить похожее задание самостоятельно.</p>':''}</section>`;
 }else if(issue){
   feedback=`<section class="feedback warn" id="response" tabindex="-1" role="status"><strong>${issue.format?'Проверь запись':'Попробуй ещё раз'}</strong><div>${issue.text}</div></section>`;
 }
 const hints=!stat&&r.hints>0?`<div class="hintbox" id="hint" role="status">${q.hints.slice(0,r.hints).map((h,i)=>`<div><b>Шаг ${i+1}.</b> ${h}</div>`).join('')}</div>`:'';
 const btns=stat?btn('next',(end?'К результату':'Дальше')+icon('right')):btn('check','Проверить'+icon('check'))+(r.hints<2?btn('hint',icon('bulb')+(r.hints?'Ещё подсказка':'Подсказка'),'light'):'')+(r.hints>=2||r.bad>=2?btn('study','Показать решение','textonly'):'');
 return `<main class="narrow">
    <div class="progress"><div class="counter"><span>${label}</span><b>Пройдено ${progress} из ${ids.length}</b></div>${bar(progress,ids.length)}</div>
    <article class="paper">
      <div class="unit-label">${dicon(g,24)} ${groups[g].title} <span class="dot">·</span> ${groups[g].ids.indexOf(id)+1} из ${groups[g].ids.length}</div>
      <h1>${q.title}</h1>
      ${content}
      ${pane(q,r)}
      ${feedback}${hints}
      <div class="actions">${btns}</div>
    </article></main>${foot()}`;
}


function getValue(field,i,r){
 const whole=r.raw[i+'w']||'', top=r.raw[i+'n']||'', bottom=r.raw[i+'d']||'', f=field.type!=='int';
 if([whole,top,bottom].some(val=>/[^0-9]/.test(String(val))))return {err:'В каждом поле запиши только цифры. Для числителя и знаменателя есть отдельные поля.'};
 const w=Number(whole),n=Number(top),d=bottom===''?1:Number(bottom);
 if(!f&&top==='')return {err:'Впиши число в поле для ответа.'};
 if(f){
   if(top===''&&bottom===''&&whole==='')return {err:'Заполни числитель и знаменатель дроби.'};
   if((top==='')!==(bottom===''))return {err:'У дроби должны быть и числитель, и знаменатель.'};
   if(d===0)return {err:'Знаменатель не может быть нулём.'};
 }
 const t=n+w*d,valid=t*field.d===field.n*d;
 const note=valid&&f&&(gcd(n,d)>1||n>=d)?`${M(w,n,d)} = ${simple(t,d)}`:'';
 return {valid,x:t/d,note};
}
function grade(q,r){
 if(q.widget){
   const x=q.widget==='tiles'?r.cells.length:r.choice;
   if(q.widget==='tiles'?x===0:x<0)return {format:true,text:q.widget==='tiles'?'Сначала отметь клетки на схеме.':'Сначала выбери одно выражение.'};
   return x===q.target?{ok:true}:{text:q.wrong(x)};
 }
 const check=q.fields.map((f,i)=>getValue(f,i,r)), missing=check.find(item=>item.err),bad=check.findIndex(i=>!i.valid);
 if(missing)return {format:true,text:missing.err,check:check.map(it=>it.err?it:null)};
 if(bad>=0)return {text:q.wrong(check[bad].x,bad),check};
 const notes=check.map(item=>item.note).filter(Boolean);
 return {ok:true,note:notes.length?'Значение верное. После упрощения получаем '+notes.join(', ')+'.':''};
}
function checkNow(){
 const i=current(),q=Q(i),r=rec(i);if(r.done)return;
 issue=grade(q,r);
 if(issue.ok){r.note=issue.note;finish((r.bad||r.hints||r.guide)?'help':'first');return}
 if(!issue.format)r.bad++;
 save();show(false);focusFeedback();
}
function focusFeedback(){
 const e=document.getElementById('response');if(!e)return;
 const block=e.closest('article');
 const bottom=block.getBoundingClientRect().bottom;
 if(bottom>window.innerHeight-10)window.scrollBy(0,Math.max(0,Math.min(bottom-window.innerHeight+22,e.getBoundingClientRect().top-18)));
 e.focus({preventScroll:true});
}
function fix(){
 if(!issue)return;
 issue=null;document.getElementById('response')?.remove();
 app.querySelectorAll('.field').forEach(row=>{row.classList.remove('valid','error');row.querySelector('.mark').innerHTML=''});
}
function tileUpdate(a,x){
 const r=rec(current()), q=Q(current());if(r.done)return;
 fix();
 if(a==='erase')r.cells=[];
 if(a==='more')x=Array.from({length:q.cells},(_,i)=>i).find(i=>!r.cells.includes(i));
 if(a==='fewer')x=r.cells.at(-1);
 if(a!=='erase'&&x!==undefined){
  if(r.cells.includes(x))r.cells=r.cells.filter(i=>i!==x);
  else r.cells.push(x);
 }
 app.querySelectorAll('.tile').forEach((b,k)=>b.setAttribute('aria-pressed',String(r.cells.includes(k))));
 document.getElementById('tally').textContent=r.cells.length+' из '+q.cells;
 save();
}
const marks={first:'Самостоятельно',help:'С помощью или со второй попытки',study:'По разбору','':'Впереди'};
function nameMark(i){
 const r=rec(i);return r.done==='first'&&r.prev?'Закреплено':r.done==='help'?(r.hints||r.guide?'С подсказкой':'После исправления'):marks[r.done];
}
function summaryUI(){
 const ids=idsFor(scope),done=doneN(ids),independent=goodN(ids),weak=revise(ids).length;
 const all=done===ids.length,finishedAll=doneN(idxs)===total;
 const scopeName=scope<0?'Вся тренировка':groups[scope].title;
 return `<main class="narrow"><article class="paper summary">
    <div class="unit-label">${scopeName} <span class="dot">·</span> ${who()} · Круг ${user().round}</div>
    <h1>${all?(weak?'Все задания пройдены!':'Отличная работа!'):'Твой результат'}</h1>
    <div class="stats"><div><b>${done} из ${ids.length}</b>Пройдено</div><div><b>${independent}</b>Без помощи</div><div><b>${weak}</b>К повторению</div></div>
    <p>${weak?'В повторении будут похожие задания с другими числами. Попробуй решить их с первой попытки без подсказки.':all?'Все задания этого блока получились самостоятельно. Можно перейти к следующей тренировке.':'Продолжай с первого нерешённого задания.'}</p>
    <div class="actions">
    ${weak?btn('review',icon('again')+'Повторить трудное','primary',scope):''}
    ${!finishedAll?btn('start','Продолжить '+icon('right'),weak?'light':'primary',-1):''}
    ${all?btn('new',scope===-1?'Новый круг':'Ещё по этой теме',weak||!finishedAll?'light':'primary',scope):''}
    </div>
    <div class="section-head"><h2>По заданиям</h2>${btn('download',icon('download',17)+'Скачать итог','link')}</div>
    <p class="muted">Нажми на пройденное задание, чтобы увидеть решение.</p>
    <div class="details-list">${ids.map(i=>{
     const q=Q(i),r=rec(i),mark=`<span class="badge ${r.done}">${nameMark(i)}</span>`;
     const row=`<div class="result-row"><span>${q.title}</span>${mark}</div>`;
     return r.done?`<details><summary>${row}</summary><div class="description">${q.prompt}<p><b>${q.question}</b></p>${solution(q)}</div></details>`:row
    }).join('')}</div>
    <div class="actions">${btn('home',icon('left')+'К темам','light')}${scope!==-1?btn('results','Весь результат','link',-1):''}</div>
    </article></main>${foot()}`;
}
function report(){
 const ids=idsFor(scope);
 const body=[`${who()} · Дроби и проценты`,new Date().toLocaleDateString('ru-RU')+' · Круг '+user().round,scope===-1?'Вся тренировка':groups[scope].title,'',`Пройдено — ${doneN(ids)} из ${ids.length}`,`Без помощи с первой попытки в последнем подходе — ${goodN(ids)}`,`К повторению — ${revise(ids).length}`];
 for(const i of ids){
   if(i===groups[group(i)].ids[0])body.push('',groups[group(i)].title.toUpperCase());
   const r=rec(i);
   body.push(`${i+1}. ${Q(i).title} — ${nameMark(i)}${r.prev?' (повторение)':''}${r.done?' · ошибочных проверок: '+r.bad+' · подсказок: '+r.hints+(r.guide?' · с памяткой':''):''}`);
 }
 const file=new Blob(['\uFEFF'+body.join('\r\n')],{type:'text/plain;charset=utf-8'});
 const a=document.createElement('a');a.href=URL.createObjectURL(file);a.download=`${who()} — Дроби и проценты.txt`;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),2000);
}
function popup(title,body){
 modal.innerHTML=`<div class="dialog-title"><h2 id="modalHeading">${title}</h2><button aria-label="Закрыть" class="square" data-do="close">${icon('close')}</button></div>${body}`;
 modal.showModal();modal.scrollTop=0;
}
function openGuide(){
 const currentGroup=mode==='task'?group(current()):0;
 if(mode==='task'&&!rec(current()).done){rec(current()).guide=true;save()}
 popup('Памятка',`<div class="guide">${memo().map(([title,info],i)=>`<details ${currentGroup===i?'open':''}><summary>${dicon(i,24)}${title}${icon('plus',18)}</summary><div class="memoText">${info}</div></details>`).join('')}</div>${btn('close',mode==='task'?'Вернуться к заданию':'К тренировке','primary')}`);
}
function startPrompt(k){
 popup('Начать новый круг?',`<p>${k<0?'Все темы получат новые задания.':'В этой теме появятся новые задания.'} Текущий результат ${k<0?'по всем темам':'по этой теме'} заменится. Если хочешь его сохранить, сначала скачай итог.</p><div class="actions">${btn('confirm','Начать','primary',k)}${btn('close','Отмена','light')}</div>`)
}
document.addEventListener('click',e=>{
 const b=e.target.closest('button[data-do]');if(!b||b.disabled)return;
 const a=b.dataset.do,k=Number(b.dataset.x);
 if(a==='close'){modal.close();return}
 if(a==='memo'){openGuide();return}
 if(a==='select'){if(k!==memory.who)loadVariant(k);memory.who=k;save();show(false);app.querySelector('.person.selected').focus({preventScroll:true});return}
 if(a==='home'){mode='home';issue=null;show();return}
 if(a==='start'){begin(k);return}
 if(a==='review'){startAgain(k,true);return}
 if(a==='results'){scope=k;mode='summary';show();return}
 if(a==='new'){startPrompt(k);return}
 if(a==='confirm'){modal.close();startAgain(k,false);return}
 if(a==='sheet'){
   const a=document.createElement('a');a.download='Домашняя работа — '+who()+'.pdf';
   a.href=files[memory.who];document.body.appendChild(a);a.click();a.remove();return
 }
 if(a==='download'){report();return}
 if(mode!=='task')return;
 const r=rec(current());
 if(a==='next'&&r.done){advance();return}
 if(r.done)return;
 if(a==='choose'){r.choice=k;fix();app.querySelectorAll('.choice').forEach((el,i)=>el.setAttribute('aria-pressed',String(i===k)));save();return}
 if(['more','fewer','tile','erase'].includes(a)){tileUpdate(a,k);return}
 if(a==='check'){checkNow();return}
 if(a==='hint'){
   r.hints=Math.min(2,r.hints+1);save();show(false);
   app.querySelector('.actions').scrollIntoView({block:'nearest'});return
 }
 if(a==='study'){finish('study');return}
});
app.addEventListener('input',e=>{
 const el=e.target;if(!el.matches('input[data-field]')||el.disabled)return;
 fix();const r=rec(current());
 const raw=el.value;
 el.value=raw.replace(/\s+/g,'').slice(0,6);
 r.raw[el.dataset.field]=el.value;save();
});
app.addEventListener('paste',e=>{
 const el=e.target;if(!el.matches('input[data-field]'))return;
 const val=e.clipboardData?.getData('text').trim()||'';
 const row=el.closest('.field');
 if(!row.querySelector('.stack')){
   if(/^\d[\d \u00a0\u202f]*$/.test(val)){e.preventDefault();el.value=val.replace(/\s/g,'').slice(0,6);el.dispatchEvent(new Event('input',{bubbles:true}))}
   return;
 }
 const m=val.match(/^(?:(\d{1,6})\s+)?(\d{1,6})\s*[\/⁄]\s*(\d{1,6})$/);
 if(!m)return;e.preventDefault();
 const inputs=row.querySelectorAll('input');
 if(inputs.length===2&&m[1])return;
 const vals=inputs.length===3?[m[1]||'',m[2],m[3]]:[m[2],m[3]];
 inputs.forEach((x,i)=>{x.value=vals[i];x.dispatchEvent(new Event('input',{bubbles:true}))})
});
app.addEventListener('keydown',e=>{
 if(e.target.matches('.tile')&&e.key.startsWith('Arrow')){
   e.preventDefault();
   const count=Q(current()).cells,cols=count===100?10:count/2;
   const now=+e.target.dataset.x;
   const next=now+({ArrowLeft:-1,ArrowRight:1,ArrowUp:-cols,ArrowDown:cols}[e.key]||0);
   if(next<0||next>=count)return;const tile=app.querySelectorAll('.tile')[next];e.target.tabIndex=-1;tile.tabIndex=0;tile.focus();return
 }
 if(!e.target.matches('input[data-field]'))return;
 const list=Array.from(app.querySelectorAll('input[data-field]')),i=list.indexOf(e.target);
 if((e.key===' '||e.key==='/')&&e.target.closest('.field').querySelector('.stack')){
   e.preventDefault();list[i+1]?.focus();return
 }
 if(e.key==='Enter'){e.preventDefault();const empty=list.slice(i+1).find(a=>a.value===''&&!a.classList.contains('whole'));if(empty)empty.focus();else checkNow()}
});
modal.addEventListener('click',e=>{if(e.target===modal){const box=modal.getBoundingClientRect();if(e.clientX<box.left||e.clientX>box.right||e.clientY<box.top||e.clientY>box.bottom)modal.close()}});
show();


})();
