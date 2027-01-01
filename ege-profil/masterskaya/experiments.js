import {names,experiments} from './variations.js';
import {icon} from './icons.js';

const money=n=>n.toLocaleString('ru-RU',{maximumFractionDigits:2});
const series={
  13:{
    title:'Корни на прямой',ask:'Какие точки придётся выколоть?',
    problem:'sin(2x) · cos x / sin x + cos x = 1',
    controls:[['start','Левый конец, в долях π/3',-6,0,-3],['end','Правый конец, в долях π/3',1,6,3]],
    predict:'Двигай концы отрезка. Почему не каждый корень после сокращения подходит?',
    explain:'При sin x ≠ 0 получаем (cos x + 1)(2cos x − 1) = 0. Точки с cos x = −1 подходят сокращённому уравнению, но в них исходная дробь не определена.'
  },
  15:{
    title:'Основание проходит через единицу',ask:'Может ли между решениями оказаться промежуток без решений?',
    problem:'log₍ₓ₊₁₎(1 + (x − t)²) ≤ 0',
    controls:[['t','Положение вершины t',1,4,2],['point','Проверяемая точка x',-1.5,4.5,-.5,.5]],
    predict:'Сравни соседние точки у нуля, затем подставь x = t. Что меняется, когда ты двигаешь t?',
    explain:'При x > −1 и x ≠ 0 знак логарифма совпадает со знаком произведения x · (x − t)². У квадрата двойной нуль, знак справа и слева от t одинаковый.'
  },
  16:{
    title:'Два способа погасить долг',ask:'Почему равные платежи могут обойтись дороже?',
    problem:'Банк выдаёт 600 тысяч рублей. Раз в год на остаток начисляют проценты, затем вносят платёж.',
    controls:[['rate','Ставка в год, %',5,25,10],['term','Срок в годах',2,6,4]],
    predict:'Сравни начисленные проценты за второй год. Измени срок и проверь свою догадку.',
    explain:'При равных частях долга каждый год возвращают 600/n. При равном платеже A остаток после k-го года равен Dₖ₋₁ · (1 + r) − A. Из условия Dₙ = 0 следует A = 600r / (1 − (1 + r)⁻ⁿ), где r — ставка в долях единицы.'
  }
};
export const menu=()=>`<div class="explore-links">${experiments.map(n=>`<a class="activity" href="#lab/${n}"><span>№ ${n}</span>${series[n].title} ${icon('arrow')}</a>`).join('')}</div>`;
function angle(n){
  if(n===0)return '0';
  const k=Math.abs(n),a=k%3?k:k/3;
  return (n<0?'−':'')+(a===1?'':a)+'π'+(k%3?'/3':'');
}
export function roots(start,end){
  const valid=[],excluded=[],forbidden=[];
  for(let i=start;i<=end;i++){
    const residue=Math.abs(i)%6;
    if(i%3===0)forbidden.push(i);
    if(residue===3)excluded.push(i);
    if(residue===1||residue===5)valid.push(i);
  }
  return {valid,excluded,forbidden};
}
const list=ns=>ns.length?ns.map(angle).join(', '):'нет';
const svg=(content,label)=>`<svg viewBox="0 0 420 155" role="img" aria-label="${label}">${content}</svg>`;
function angles([a,b]){
  const x=i=>210+i*30;
  const ticks=Array.from({length:13},(_,i)=>i-6);
  const {valid,excluded,forbidden}=roots(a,b);
  const dots=ticks.map(i=>{
    const position=x(i);
    const within=i>=a&&i<=b;
    const outline=i%3===0;
    const candidate=[1,5].includes(Math.abs(i)%6);
    return `<g transform="translate(${position} 84)" opacity="${within?1:0.45}">
      <path d="M0 -5V5" stroke="currentColor"/>
      ${candidate||outline?`<circle r="7" fill="${outline?'white':'#07685a'}" stroke="${outline?'#b24716':'#07685a'}" stroke-width="3"/>`:''}
      ${i%3===0||candidate?`<text y="${i%2?49:26}" text-anchor="middle">${angle(i)}</text>`:''}
    </g>`;
  }).join('');
  return svg(`<path d="M13 84H407" stroke="currentColor" stroke-width="2"/>
    <path d="M${x(a)} 67V46H${x(b)}V67" stroke="#07685a" stroke-width="3" fill="none"/>
    <text x="210" y="29" text-anchor="middle">[${angle(a)}; ${angle(b)}]</text>${dots}`,'Закрашенные точки — корни, пустые — нули знаменателя')+
    `<p><b>Корни</b> · ${list(valid)}</p><p><b>Нули знаменателя</b> · ${list(forbidden)}</p><p><b>Лишние корни после сокращения</b> · ${list(excluded)}</p>`;
}
export function logCase(t,x){
  if(x<=-1||x===0)return 'undefined';
  if(x===t)return 'zero';
  return x<0?'negative':'positive';
}
function logs([t,x]){
  const describe={
    undefined:x===0?'Основание равно единице. Логарифм не определён.':'Основание неположительно. Логарифм не определён.',
    zero:'Аргумент равен единице. В этой точке логарифм равен нулю, она подходит.',
    negative:'Основание между нулём и единицей, аргумент больше единицы. Логарифм отрицателен.',
    positive:'И основание, и аргумент больше единицы. Логарифм положителен.'
  };
  const at=i=>119+58*i;
  const ticks=[-1,0,1,2,3,4].map(i=>`<g transform="translate(${at(i)} 79)"><path d="M0 -4V4" stroke="currentColor"/><text y="30" text-anchor="middle">${i}</text></g>`).join('');
  return svg(`<path d="M14 79H401" stroke="currentColor" stroke-width="2"/><path d="M61 79H119" stroke="#07685a" stroke-width="7"/>${ticks}
    <circle cx="61" cy="79" r="6" fill="white" stroke="#07685a" stroke-width="3"/><circle cx="119" cy="79" r="6" fill="white" stroke="#07685a" stroke-width="3"/>
    <circle cx="${at(t)}" cy="79" r="7" fill="#07685a"/><text x="${at(t)}" y="137" text-anchor="middle">t</text>
    <g transform="translate(${at(x)} 60)"><text y="-24" text-anchor="middle" fill="#b24716">${money(x)}</text><path d="M-7 -12H7L0 0Z" fill="#b24716"/></g>`,'Выделены решения на интервале и отдельная точка')+
    `<p><b>Основание</b> · ${money(x+1)} &nbsp; <b>Аргумент</b> · ${money(1+(x-t)**2)}</p><p>${describe[logCase(t,x)]}</p>`;
}
export function loan(rate,years,same){
  const r=rate/100,amount=600*r/(1-(1+r)**-years);
  let balance=600;
  return Array.from({length:years},()=>{
    const fee=balance*r,paid=same?amount-fee:600/years;
    balance-=paid;
    return {fee,paid};
  });
}
function loans([rate,years]){
  const rows=[loan(rate,years,false),loan(rate,years,true)];
  const max=Math.max(...rows.flat().map(r=>r.fee+r.paid));
  const scale=x=>x/max*105;
  const width=186/years;
  const bars=rows.map((row,i)=>row.map(({fee,paid},j)=>{
    const x=15+i*208+width*(j+.5);
    return `<g transform="translate(${x} 120)">
      <rect x="${-width*.36}" y="${-scale(paid)}" width="${width*.72}" height="${scale(paid)}" fill="#07685a"/>
      <rect x="${-width*.36}" y="${-scale(fee+paid)}" width="${width*.72}" height="${scale(fee)}" fill="#b24716"/>
      <text text-anchor="middle" y="22">${j+1}</text></g>`;
  }).join('')).join('');
  return `<div class="loan-head"><span>Равные доли долга</span><span>Равные платежи</span></div>`+
    svg(bars,'Платежи по годам для двух способов погашения')+
    `<p class="legend">Возврат долга <span>Проценты</span></p>
      <p>Во второй год проценты составят ${rows.map(r=>money(r[1].fee)).join(' и ')} тыс. ₽. Переплата за весь срок — <b>${rows.map(row=>money(row.reduce((s,p)=>s+p.fee,0))).join(' и ')} тыс. ₽</b> соответственно.</p>
      <p class="meta">Суммы на экране округлены до сотых. Расчёт ведётся без промежуточного округления.</p>`;
}
export function makeExperiment(n){
  const t=series[n],root=document.createElement('div');
  root.className='wrap study experiment';
  root.innerHTML=`<a class="text-link back" href="#lab">${icon('back',18)}Все опыты</a>
    <div class="eyebrow">№ ${n} · ${names[n]}</div><h1>${t.title}</h1>
    <div class="columns"><section class="source"><h2>${t.ask}</h2>
      <p class="exp-formula">${t.problem}</p><p>${t.predict}</p>
    </section>
    <section class="work" aria-label="Проверь догадку">
      <div class="graph-panel" aria-live="polite"></div>
      ${t.controls.map(([id,title,min,max,value,step=1])=>`<label class="slider">${title} <output></output>
      <input type="range" name="${id}" min="${min}" max="${max}" value="${value}" step="${step}"></label>`).join('')}
    <details class="model"><summary>Разбор</summary><p>${t.explain}</p></details>
    </section></div>
    <div class="next"><a class="primary" href="#beyond/${n}">Самостоятельно · № ${n} ${icon('arrow')}</a></div>`;
  function render(){
    const values=[...root.querySelectorAll('input')].map(el=>{
      const v=el.valueAsNumber;
      el.previousElementSibling.textContent=money(v);
      return v;
    });
    root.querySelector('.graph-panel').innerHTML=({13:angles,15:logs,16:loans})[n](values);
  }
  root.addEventListener('input',render);
  render();
  return root;
}
