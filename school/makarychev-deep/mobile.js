// Мобильное управление. Формы проверяют выбор и числа, пояснения обсуждаются устно.
function numberKeys(){
 return `<div class="numkeys" aria-label="Знаки для числа">
 ${act("mathKey(this,'sign')",'±','btn secondary small') .replace('<button','<button aria-label="Сменить знак"')}
 ${act("mathKey(this,'frac')",'Дробь  a/b','btn secondary small')}
 ${act("mathKey(this,'comma')",'Запятая','btn secondary small')}</div>`
}
function mathKey(btn,action){
 const el=btn.closest('form').querySelector('input.answer');
 let v=el.value.trim();
 if(action==='sign')v=/^[-−]/.test(v)?v.slice(1):'−'+v.replace(/^\+/,'');
 if(action==='frac'&&!v.includes('/'))v+='/';
 if(action==='comma'&&!/[,.]/.test(v.split('/').at(-1)))v+=v.split('/').at(-1).match(/\d/)?',':'0,';
 el.value=v.slice(0,el.maxLength);el.dispatchEvent(new Event('input',{bubbles:true}));el.focus();
 el.setSelectionRange(el.value.length,el.value.length)
}
const guesses={
 7:[['Площадь увеличится','Площадь не изменится','Площадь уменьшится'],
 ['Изменятся обе части ширины x, прибавится 8','Вырастет на 2','Вырастет на 4'],
 ['Увеличится на 4','Увеличится на 1','Не изменится'],
 ['При a = −1','При a = 1','При a = 0'],
 ['Кратное 3 есть всегда, чётное не всегда','Оба есть всегда','Оба могут отсутствовать']],
 8:[['Начало координат останется, при k = 0 это единственная точка','Обе общие точки сдвинутся','При k = 0 общих точек нет'],
 ['Касание при c = 1, выше пересечений нет','Касание при c = 0','Касание при c = −1'],
 ['Сумма постоянна, произведение убывает, сумма квадратов растёт','Растут и сумма, и произведение','Произведение постоянно'],
 ['Прибавится сумма двух размеров плюс 1','Прибавится только сумма размеров','Прибавится ровно 1'],
 ['Две точки, одна, ни одной','Всегда две точки','Две точки, затем сразу ни одной']],
 9:[['Одна точка, затем совпадение, затем одна','Одна точка, ни одной, одна','Всегда одна точка'],
 ['Ни одной, одна, две','Всегда две','Две, одна, ни одной'],
 ['Парабола сменится прямой, по одному корню','В обоих случаях по два корня','При a = 0 нет корней'],
 ['Если запретить один из нулей числителя','Только при a = 0','Нули числителя сдвигаются вместе с a'],
 ['На обоих уровнях по одной точке','На обоих уровнях по две точки','На втором уровне нет точек']]
};
function predictionList(){
 let a=guesses[G][A.f].slice();
 if(G===9&&A.f===0&&A.d.model.sign<0)[a[0],a[1]]=[a[1],a[0]];
 if(G===9&&A.f===1&&A.d.model.sign<0)[a[0],a[2]]=[a[2],a[0]];
 if(G===9&&A.f===3)a[0]='При a = ±'+A.d.model.r+'. Числитель неизменен';
 return a
}
function predictButtons(){
 let a=predictionList(),r=A.r;r.predOrder??=shuffled([0,1,2]);
 return `<div class="stack tight">${r.predOrder.map(i=>act('pickGuess('+i+')',math(a[i]),'btn secondary choicebtn')).join('')}</div>`
}
function pickGuess(i){A.r.prediction=predictionList()[i];freeze()}
function keepGuess(){
 let a=predictionList(),r=A.r;
 r.compare=!a.includes(r.prediction)?'Сверь прогноз с выводом модели':a[0]===r.prediction?'Прогноз подтвердился':'Верный прогноз — '+a[0];
 conclude()
}
