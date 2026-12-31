// Store measurements, not rendered markup. Rebuild each illustration from the same model as the lab.
import {geometryFigure} from './geometry.js';
import {movingBoundary,differenceStudy} from './numbers.js';

const whole=(x,min,max)=>Number.isInteger(x)&&x>=min&&x<=max;
const valid=(n,values)=>{
  if (!Array.isArray(values)||!values.every(Number.isFinite))return false;
  const [a,b,c,d,e]=values;
  switch(n){
    case 14:return values.length===4&&[a,b,c].every(x=>whole(x,3,12))&&whole(d,0,2);
    case 17:return values.length===5&&whole(a,4,8)&&whole(b,10,24)&&whole(c,5,12)&&whole(2*d,-10,10)&&whole(e,0,1);
    case 18:return values.length===2&&whole(2*a,1,19)&&whole(b,0,3);
    case 19:return whole(a,6,20)&&whole(b,1,a-1)&&values.length<=a+2&&values.slice(2).every((x,i,t)=>whole(x,1,a)&&(!i||x>t[i-1]));
    default:return false;
  }
};
const boundary=([a,mode])=>{
  const state=movingBoundary(a,mode);
  const x=t=>20+36*t;
  const dots=[1,3,7,9].map(t=>{
    const included=state.inside.includes(t);
    return '<circle cx="'+x(t)+'" cy="75" r="10" stroke="#07685a" stroke-width="3" fill="'+(included?'#07685a':'white')+'"/>';
  }).join('');
  const end=x(a);
  return {
    caption:'|x² − 10x + 15| = 6,  x ∈ '+state.interval,
    figure:'<svg viewBox="0 0 400 142" aria-hidden="true"><path d="M20 75H380" stroke="#708290" stroke-width="2"/>'+
      '<path d="M'+(state.left?380:20)+' 75H'+end+'" stroke="#79c5b4" stroke-width="12"/>'+dots+
      '<path d="M'+end+' 46V62" stroke="#b24716" stroke-width="2"/><text x="'+end+'" y="32" font-size="20" text-anchor="middle" fill="#a33b0e">a</text>'+
      [0,1,3,7,9,10].map(t=>'<text x="'+x(t)+'" y="119" font-size="19" text-anchor="middle" fill="#142f40">'+t+'</text>').join('')+'</svg>',
    result:state.inside.length?'Число корней — '+state.inside.length+'. Входят '+state.inside.join(', ')+'.':'Корней нет.'
  };
};
const tiles=([top,d,...xs])=>{
  const pairs=xs.filter(x=>xs.includes(x+d));
  const bad=new Set(pairs.flatMap(x=>[x,x+d]));
  return {
    caption:'От 1 до '+top+' · Разность '+d+' запрещена',
    figure:'<div class="ev-cards" aria-hidden="true">'+Array.from({length:top},(_,i)=>'<span class="'+(bad.has(i+1)?'bad':xs.includes(i+1)?'taken':'')+'">'+(i+1)+'</span>').join('')+'</div>',
    result:!xs.length?'Ничего не выбрано.':'Выбрано '+xs.length+' из '+top+' — '+xs.join(', ')+'. '+(pairs.length?'Запрет нарушен. Проверь '+pairs.map(x=>'('+x+', '+(x+d)+')').join(', ')+'.':'Запрещённых пар нет.')
  };
};
export function evidence(n,v){
  if(!valid(n,v))return null;
  return n===19?tiles(v):n===18?boundary(v):geometryFigure(n,v);
}
export function panel(n,values,index) {
  const data=evidence(n,values);
  return data?'<figure><figcaption><strong>'+(index?'Второй случай':'Первый случай')+'</strong>'+data.caption+'</figcaption><div class="ev-figure graph">'+data.figure+'</div><p>'+data.result+'</p></figure>':'';
}
export function renderEvidence(id,samples) {
  if(!/^lab\/(14|17|18|19)$/.test(id)||!Array.isArray(samples)||!(samples.length===2||id==='lab/19'&&samples.length===1))return '';
  const n=Number(id.slice(4));
  const pages=samples.map((v,i)=>panel(n,v,i));
  return pages.every(Boolean)?'<div class="ev-pair">'+pages.join('')+'</div>':'';
}

export const setup={
  14:{title:'Один и тот же отрезок может образовать равные углы с двумя гранями?',instruction:'Покажи проекцию. Выбери грань для первого опыта. Затем смени только грань.',selector:'[data-gx-mode]'},
  17:{title:'Что изменится при сдвиге основания трапеции?',instruction:'Покажи площади или длины. Затем сдвинь MN, не меняя длины оснований и высоту.',selector:'[data-gx-slider="shift"]'},
  18:{title:'Всегда ли при замене скобки меняется число корней?',instruction:'Найди корни. Установи значение a. Затем оставь a на месте и поменяй только одну скобку.',selector:'.nx-modes button'},
  19:{title:'Какие числа входят в каждый наибольший набор?',instruction:'Выложи свой набор. Попробуй изменить состав набора, сохранив его размер и запрет. Если это невозможно, докажи почему.',selector:'[data-card]'}
};

export function changed(n,v,w){
  const keys={14:['AB','BC','CC₁','грань'],17:['MN','BC','высота','сдвиг','вопрос'],18:['значение a','сторона промежутка','скобка'],19:['верхняя граница','запрещённая разность','выбранные числа']};
  const parts=t=>n===18?[t[0],t[1]>>1,t[1]&1]:n===19?[t[0],t[1],t.slice(2).join()]:t;
  const a=parts(v),b=parts(w);
  const names=keys[n].filter((x,i)=>a[i]!==b[i]);
  if(!names.length)return 'Одинаковые условия.';
  return 'Различия — '+names.join(', ')+'.'+(names.length>1?' Как узнать, что повлияло на результат?':'');
}
export function ask(n,v,w){
  if(!v||!w)return setup[n].instruction;
  if(v.join()===w.join())return 'Оба случая пока совпадают. '+setup[n].instruction;
  const delta=v.flatMap((x,i)=>w[i]!==x?[i]:[]);
  if(n===19){
    if(v[0]!==w[0]||v[1]!==w[1])return 'Условия различаются. Чтобы проверить обязательность числа, верни прежние границы и запрет.';
    if([v,w].some(t=>t.slice(2).some(x=>t.slice(2).includes(x+t[1]))))return 'Найди все запрещённые пары. Достаточно ли одной замены? Можно ли сохранить число карточек или набор придётся уменьшить?';
    const limit=differenceStudy(v[0],v[1]).max;
    if(v.length-2<limit||w.length-2<limit)return 'Проверь размер каждого набора. Можно ли выбрать больше чисел, если разрешить замены? Обоснуй, где граница.';
    const common=v.slice(2).filter(x=>w.slice(2).includes(x));
    return common.length?'В обоих наборах есть '+common.join(', ')+'. Какие из них встретятся при любом наибольшем выборе? Хватит ли для ответа этих примеров?':'У наборов нет общих чисел. Что ещё нужно доказать об их размере, чтобы сделать вывод об обязательных числах?';
  }
  if(n===18){
    if(v[0]===w[0]&&(v[1]^w[1])===1)return 'Изменилась только скобка. Как понять без подсчёта, когда изменится ответ? Приведи пример с другим исходом.';
    if(v[1]===w[1])return 'Какие корни пересекла граница? Что происходит в тот момент, когда граница совпадает с корнем?';
    if((v[1]>>1)!==(w[1]>>1))return 'Промежутки по разные стороны от границы. Как сравнить два случая, изменив только скобку?';
    return 'Поменялось больше, чем одна скобка. Как оставить на месте границу и изменить только её включение?';
  }
  if(n===14){
    if(delta.length===1&&delta[0]===3)return 'Сравни полученные углы. При каком условии они равны? Обоснуй ответ.';
    return 'Масштаб у двух рисунков может различаться. Что осталось от исходного треугольника? Как сравнить углы по длинам сторон?';
  }
  if(delta.length===1&&delta[0]===3)return v[4]?'Сравни PO и OQ до и после сдвига. Что можно утверждать при любом сдвиге? Почему?':'Сравни площади до и после сдвига. Что можно утверждать при любом сдвиге? Докажи.';
  if(delta.length===1&&delta[0]===4)return 'Ты сменил вопрос. Какой факт о точке O пригодился бы в обоих рассуждениях?';
  return 'Какие величины ты изменил? Оставь неизменными оба основания и высоту. Повтори опыт со сдвигом.';
}
