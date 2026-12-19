(function(root){'use strict';
const lessons=[
['add','Неизвестное слагаемое','2–3 класс','Чтобы найти неизвестную часть, вычти из целого известную. Проверка: две части снова должны дать целое.','../simple-equations-stepwise.html'],
['subtract','Неизвестное уменьшаемое','2–3 класс','Начальное количество равно тому, что осталось, плюс то, что убрали.','../simple-equations-stepwise.html'],
['subtrahend','Неизвестное вычитаемое','2–3 класс','Убрали столько, на сколько начальное количество больше остатка. Не меняй местами эти роли.','../simple-equations-stepwise.html'],
['multiply','Неизвестный множитель','3–4 класс','Произведение разбито на одинаковые группы. Размер одной группы равен произведению, делённому на число групп.','multiplication-division/tabular-division.html'],
['divide','Неизвестное делимое и делитель','3–4 класс','Различай: что делили и на сколько делили. Проверь ответ умножением: делимое = делитель × частное.','multiplication-division/tabular-division.html'],
['signed','Уравнения со знаками','5–6 класс','Прибавить отрицательное число — вычесть его модуль. Вычесть отрицательное — прибавить противоположное.','negative-add-subtract.html'],
['linear','Два действия и обратный порядок','5–6 класс','Раскручивай действия в обратном порядке. В ax+b=c сначала убирают прибавление b, затем делят на ненулевое a.','order-of-operations.html'],
['both','Неизвестное с двух сторон','6–7 класс','Собери слагаемые с неизвестным в одной части. Каждое перемещение означает одинаковое действие с обеими частями.','negative-add-subtract.html'],
['brackets','Скобки и подобные','7 класс','Множитель перед скобками относится к каждому слагаемому. Минус перед скобкой меняет все знаки внутри.','negative-add-subtract.html'],
['fractions','Дробные коэффициенты','7 класс','Умножь обе части на общий знаменатель. Он должен быть ненулевым. Не забывай умножить каждое слагаемое.','fraction-common-denominator.html'],
['identity','Один корень, ни одного или бесконечно много','7 класс','Если после сокращения получилось 0=0, подходит любое число. Если 0=ненулевое число — корней нет. На ноль не делят.','negative-add-subtract.html'],
['product','Произведение равно нулю','8 класс','Хотя бы один множитель равен нулю. Каждый случай рассматривают отдельно; деление на выражение с x может потерять корень.','multiplication-division/multiplication-meaning.html'],
['square','Квадрат числа','8 класс','У положительного числа два квадратных корня в уравнении x²=a: положительный и отрицательный. При a=0 корень один; при a<0 действительных корней нет.','../oge-task8-powers-roots.html'],
['quadratic','Квадратное уравнение','8–9 класс','Для ax²+bx+c=0 сначала проверь a≠0. D=b²−4ac. D>0 даёт два корня, D=0 один, D<0 ни одного действительного.','../oge-task8-powers-roots.html'],
['rational','Дробное уравнение и запретные значения','9 класс','Знаменатель не может быть нулём. Сначала выпиши ограничения, затем преобразуй уравнение и проверь каждый найденный корень.','fraction-meaning.html']
].map(([id,title,level,idea,gap])=>({id,title,level,idea,gap}));
const fmt=n=>Number.isInteger(n)?String(n):String(Math.round(n*1000000)/1000000).replace('.',','),sign=n=>n<0?'− '+fmt(-n):'+ '+fmt(n),term=(a,b)=>`${a===1?'':a===-1?'−':fmt(a)}x ${sign(b)}`,S=(q,a,why)=>({q,a,why});
function generate(id,seed=1){seed=Math.abs(Math.floor(seed));const x=2+seed%13,a=2+Math.floor(seed/3)%7,b=3+seed%17,c=1+seed%5;let q,roots=[x],steps=[],balance=null,domain=[];const simple=(lA,lB,rA,rB)=>balance={lA,lB,rA,rB};
switch(id){
case'add':q=`□ + ${b} = ${x+b}`;steps=[S('Из какого целого нужно вычесть известную часть?',x+b,'Справа указана сумма.'),S('Чему равно неизвестное слагаемое?',x,'Сумма минус известное слагаемое.')];simple(1,b,0,x+b);break;
case'subtract':q=`□ − ${b} = ${x}`;roots=[x+b];steps=[S('Сколько осталось?',x,'Это правая часть равенства.'),S('Сколько было до вычитания?',x+b,'Верни то, что убрали.')];simple(1,-b,0,x);break;
case'subtrahend':q=`${x+b} − □ = ${b}`;steps=[S('Из какого числа вычитали?',x+b,'Это уменьшаемое.'),S('На сколько оно больше остатка?',x,'Вычитаемое равно разности уменьшаемого и остатка.')];simple(-1,x+b,0,b);break;
case'multiply':q=`${a} · □ = ${a*x}`;steps=[S('На сколько равных групп делится произведение?',a,'Это известный множитель.'),S('Чему равен второй множитель?',x,'Раздели произведение на известный ненулевой множитель.')];simple(a,0,0,a*x);break;
case'divide':if(seed%2){q=`□ : ${a} = ${x}`;roots=[a*x];steps=[S('Чему равно произведение делителя и частного?',a*x,'Так восстанавливается делимое.')];simple(1/a,0,0,x);}else{q=`${a*x} : □ = ${a}`;steps=[S('Найди делитель: делимое раздели на частное.',x,'Проверь: делитель × частное = делимое.')];domain=[0];}break;
case'signed':roots=[-x];q=`x ${sign(b)} = ${b-x}`;steps=[S('Какое число прибавить к обеим частям, чтобы убрать '+b+'?',-b,'Противоположные числа дают ноль.'),S('Найди x.',-x,'Справа тоже нужно вычесть '+b+'.')];simple(1,b,0,b-x);break;
case'linear':q=`${term(a,b)} = ${a*x+b}`;steps=[S('Чему равно '+a+'x после вычитания '+b+'?',a*x,'Из обеих частей вычитаем '+b+'.'),S('Раздели обе части на '+a+'.',x,'Делим на коэффициент, отличный от нуля.')];simple(a,b,0,a*x+b);break;
case'both':q=`${term(a+c,b)} = ${term(c,a*x+b)}`;steps=[S('Новый коэффициент слева после вычитания '+c+'x?',a,'Одинаковое слагаемое вычли из обеих частей.'),S('Чему равно '+a+'x после вычитания '+b+'?',a*x,'Теперь убираем постоянное слагаемое.'),S('Найди x.',x,'Делим обе части на '+a+'.')];simple(a+c,b,c,a*x+b);break;
case'brackets':q=`${a}(x − ${b}) = ${a*(x-b)}`;steps=[S('Какое постоянное слагаемое получится после раскрытия скобок?',-a*b,'Множитель относится и к x, и к −'+b+'.'),S('Чему равно '+a+'x?',a*x,'Прибавь '+a*b+' к обеим частям.'),S('Найди x.',x,'Раздели обе части на '+a+'.')];simple(a,-a*b,0,a*(x-b));break;
case'fractions':q=`x/${a} + ${b}/${a} = ${x+b}/${a}`;steps=[S('На какое наименьшее положительное число умножить обе части, чтобы убрать знаменатели?',a,'Знаменатель известен и не равен нулю.'),S('Найди x после умножения и вычитания '+b+'.',x,'Получилось x+'+b+'='+ (x+b)+'.')];simple(1/a,b/a,0,(x+b)/a);break;
case'identity':{const same=seed%2===0;q=`${term(a,b)} = ${term(a,b+(same?0:c))}`;roots=same?'любое':'нет';steps=[S('После вычитания '+a+'x и '+b+' из обеих частей справа останется…',same?0:c,'Слева останется ноль.'),S('Ответь «любое» или «нет».',roots,same?'Равенство 0=0 верно при любом x.':'Ложное равенство не становится верным при выборе x.')];simple(a,b,a,b+(same?0:c));break;}
case'product':q=`(x − ${x})(x + ${b}) = 0`;roots=[-b,x];steps=[S('Корень из первого множителя?',x,'x−'+x+'=0.'),S('Корень из второго множителя?',-b,'x+'+b+'=0.')];break;
case'square':{const v=seed%3;q=`x² = ${v===0?-x*x:v===1?0:x*x}`;roots=v===0?'нет':v===1?[0]:[-x,x];steps=v===0?[S('Может ли квадрат действительного числа быть отрицательным? Ответ: нет.','нет','Квадрат всегда неотрицателен.')]:[S('Неотрицательный корень?',v===1?0:x,'Проверь возведением в квадрат.'),S('Запиши все корни через точку с запятой.',roots,v===1?'Ноль совпадает со своим противоположным.':'Не потеряй отрицательный корень.')];break;}
case'quadratic':q=`x² ${sign(b-x)}x − ${x*b} = 0`;roots=[-b,x];steps=[S('Найди дискриминант D.',(b+x)**2,`(${b-x})²−4·1·(−${x*b}).`),S('Найди √D.',b+x,'Берём неотрицательный арифметический корень.'),S('Запиши оба корня через точку с запятой.',roots,'x=(−b±√D)/(2a); здесь b — коэффициент при x.')];break;
case'rational':{const banned=seed%2?x:c;q=`(x − ${x}) / (x − ${banned}) = 0`;domain=[banned];roots=x===banned?'нет':[x];steps=[S('Какое значение x запрещено?',banned,'Знаменатель при нём равен нулю.'),S('Какое значение обращает числитель в ноль?',x,'Это только кандидат в корни.'),S('Проверь ограничение и запиши ответ.',roots,x===banned?'Кандидат запрещён, поэтому корней нет.':'Числитель равен нулю, знаменатель не равен нулю.')];break;}
default:throw Error(id);
}return {id,seed,q,roots,steps,balance,domain,params:{x,a,b,c}};}
function number(s){s=String(s).trim().replace(/−/g,'-').replace(',','.');if(!/^[+-]?\d+(?:\.\d+)?(?:\/[+-]?\d+(?:\.\d+)?)?$/.test(s))return NaN;const p=s.split('/').map(Number);return p.length===2?p[0]/p[1]:p[0];}
function equal(value,expected){if(typeof expected==='string')return String(value).trim().toLowerCase()===expected;if(Array.isArray(expected)){let xs=String(value).split(';').map(number);xs=[...new Set(xs)].sort((a,b)=>a-b);const ys=[...new Set(expected)].sort((a,b)=>a-b);return xs.length===ys.length&&xs.every((x,i)=>Number.isFinite(x)&&Math.abs(x-ys[i])<1e-7);}const n=number(value);return Number.isFinite(n)&&Math.abs(n-expected)<1e-7;}
// The first two guided prompts ask for intermediate values, including the
// excluded value itself. Only the final prompt asks for the solution set.
function rationalRetry(t,value,step=2){
 const banned=t.domain[0],x=t.params.x;
 if(step===0||step===1){
  const n=number(value),part=step===0?'знаменатель':'числитель',difference=n-(step===0?banned:x);
  const trial=Number.isSafeInteger(n)&&Number.isSafeInteger(difference)?`При x = ${fmt(n)} ${part} равен ${fmt(difference)}.`:`Проверь только ${part}.`;
  return trial+' Какое число нужно подставить вместо x, чтобы здесь получился ноль?';
 }
 const text=String(value).trim().toLowerCase();
 if(text==='нет')return 'Найди число, при котором числитель равен нулю. Проверь, запрещено ли оно знаменателем.';
 if(text==='любое')return 'Можно ли подставить любое число, если знаменатель не должен обращаться в ноль?';
 const values=text.split(';').map(number);
 if(!values.every(Number.isFinite))return 'Введи число, дробь с ненулевым знаменателем или «нет», если корней нет.';
 if(values.includes(banned))return `При x = ${banned} знаменатель равен нулю. Это значение запрещено. Проверь, есть ли другой кандидат.`;
 const n=values.find(v=>v!==x);
 if(Number.isSafeInteger(n)&&Number.isSafeInteger(n-banned)&&Number.isSafeInteger(n-x))
  return `При x = ${fmt(n)} знаменатель равен ${fmt(n-banned)}, а числитель равен ${fmt(n-x)}. Что должно обратиться в ноль, чтобы дробь равнялась нулю?`;
 return 'Подставь каждое значение в числитель. Чтобы дробь равнялась нулю, числитель должен быть равен нулю, а знаменатель отличаться от нуля.';
}
const api={lessons,generate,number,equal,fmt,term,rationalRetry};root.EquationCourse=api;if(typeof module!=='undefined')module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
