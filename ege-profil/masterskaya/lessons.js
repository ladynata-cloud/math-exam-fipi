import {shelf} from './experiments.js';
import {track} from './checks.js';
import * as section from '../../assets/profile-workshops/14-section.js';
import * as skew from '../../assets/profile-workshops/14-skew.js';
import * as circle from '../../assets/profile-workshops/17-circle.js';
import * as tangents from '../../assets/profile-workshops/17-tangents.js';
import * as symmetry from '../../assets/profile-workshops/18-symmetry.js';
import * as degree from '../../assets/profile-workshops/18-degree.js';
import * as digits from '../../assets/profile-workshops/19-digits.js';
import * as boxes from '../../assets/profile-workshops/19-boxes.js';
import {attachDrawing} from './autosave.js';
import {beyondHub} from './independent.js';
import {drawingArea} from './notebook.js';
import {compareLab} from './compare.js';
import {icon} from './icons.js';
import {nums,topics,site} from './home.js';
import {back,selectTopic} from './practice.js';
import {savePanel,makePlan} from './notebook.js';
import {transfer} from './transfer.js';
import {mountGeometry} from './geometry.js';
import {mountNumbers} from './numbers.js';
import {makePair} from './pairs.js';
import {catalog} from '../../assets/profile-workshops/catalog.js';
import {quick} from '../../assets/profile-workshops/quick-data.js';
import {createWorkshop} from '../../assets/profile-workshops/workshop.js?v=20261231-studio';
import * as n14 from '../../assets/profile-workshops/14.js?v=20261231-studio';
import * as n17 from '../../assets/profile-workshops/17.js?v=20261231-studio';
import * as n18 from '../../assets/profile-workshops/18.js?v=20261231-studio';
import * as n19 from '../../assets/profile-workshops/19.js?v=20261231-studio';
import '../exam-map.js';

const modules={14:n14,17:n17,18:n18,19:n19};
const variants={14:{section,skew},17:{circle,tangents},18:{symmetry,degree},19:{digits,boxes}};
export const validVariant=(n,method)=>variants[n] && Object.hasOwn(variants[n],method);
export function moreLessons(){
 return '<nav class="more-lessons" aria-label="Другие сюжеты">'+nums.map(n=>
   '<section><h3>№ '+n+' · '+topics[n].name+'</h3>'+catalog[n].topics.filter(([key])=>validVariant(n,key))
    .map(([key,title])=>'<a class="text-link" href="#lesson/'+n+'/try/'+key+'">'+title+' →</a>').join('')+'</section>').join('')+'</nav>';
}
const stageKey={solve:'independent',bridge:'bridge',again:'transfer'};
const views=new Map(),lastStage=new Map();
export function clearLessons(){views.clear();lastStage.clear();}
export const validStage=(n,key)=>nums.includes(n)&&(['try','steps','solve','again','quick','pair-a','pair-b'].includes(key)||key==='bridge'&&!!modules[n].lesson.bridge);
const url=(n,s)=>s?'#lesson/'+n+'/'+s:'#home';

function written(container,n,stage,data,method){
 const short=stage==='quick';
 const task=short?quick[n]:data.lesson[stageKey[stage]];
 const work=container.querySelector('.pw-action');
 const sketch=drawingArea(container.querySelector('.pw-source'));
 const draft=work.querySelector('textarea');
 const input=work.querySelector('input[type=text]');
 const query=sel=>work.querySelector(sel);
 attachDrawing(query('form'),container,sketch);
 const id='lesson/'+n+'/'+stage+(method?'/'+method:'');
 const answer=short?query('.pq-answer')||input:input;
 track(query('form'),{n,id,stage:short?'guided':stage==='again'?'transfer':'solo',answer,expected:task.answer,
    ready:()=>!!input.value.trim(),correct:()=>query('form + .pw-feedback').classList.contains('pw-right'),
    assisted:()=>!!query('.pw-assisted').textContent});
 draft.maxLength=6000;
 if(!short)work.querySelector('h3 + p').textContent='Сайт сверяет только итог. Для сравнения версий сохрани свою запись в тетрадь.';
 const save=document.createElement('div');
 save.className='pw-save';query('.pw-first').after(save);
 let feedbackSeen=false;
 const clear=savePanel(save,()=>{
   const detail={};
   container.dispatchEvent(new CustomEvent('studio-snapshot',{detail}));
   const first=query('.pw-draft').textContent;
   return {sketch:sketch.snapshot(),title:'№ '+n+' · '+(task.title||(stage==='solve'?'Самостоятельно':n===17?'Новый приём':'Повторение')),
    id,problem:task.problem,
    first,before:query('.pw-before').textContent,
    draft:short?[draft.value,detail.summary].filter(Boolean).join('\n'):draft.value,answer:short?'':input.value,help:[query('.pw-assisted').textContent,feedbackSeen&&!query('.pw-assisted').textContent?'Был отзыв на запись, которую сайт не принял.':''].filter(Boolean).join(' '),
    status:[query('form + .pw-feedback').classList.contains('pw-right')?(short?'Шаг и итог совпали. Обоснование нужно проверить отдельно.':'Итог совпал. Доказательство нужно проверить отдельно.'):query('form + .pw-feedback').textContent,query('.pw-review').textContent].filter(Boolean).join(' ')};
 });
 work.addEventListener('input',clear);
 new MutationObserver(clear).observe(query('.pw-assisted'),{childList:true});
 query('.pw-retry').addEventListener('click',clear);
 container.addEventListener('sketchchange',()=>{
    clear();
    work.querySelectorAll('.pw-check input').forEach(b=>{b.checked=false;});
    query('.pw-review').textContent='';
 });
 query('form').addEventListener('submit',()=>{
   if(input.value.trim()&&!query('form + .pw-feedback').classList.contains('pw-right'))feedbackSeen=true;
   clear();
 });
 const schedule=document.createElement('div');schedule.className='poster';
 container.append(schedule);
}
function build(n,method) {
 const data=method?variants[n][method]:modules[n];
 const route=s=>url(n,s)+(s&&method?'/'+method:'');
 const root=document.createElement('section');root.className='wrap pw';
 const workshop=createWorkshop(data,n,route,site+window.ProfileExamMap.href(n),catalog[n].topics[0][3],method,'studio:');
 root.append(workshop.root);
 root.querySelector('.pw-head a').outerHTML=back('home','Все занятия');
 root.querySelector('.pq-link')?.insertAdjacentHTML('beforebegin',`<span class="meta">Профильный ЕГЭ · № ${n}</span>`);
 const h=root.querySelector('h2'),headline=document.createElement('h1');
 headline.textContent=h.textContent;h.replaceWith(headline);
 const footer=root.querySelector('.pw-links');
 for(const a of footer.querySelectorAll('a[href^="/"]'))a.setAttribute('href',site+a.getAttribute('href'));
 const book=document.createElement('a');
 book.href=site+'/books/ege/profile.html#n'+n;
 book.textContent='Книга «Курс молодого ЕГЭшника» · № '+n+' →';
 footer.append(book);
 const more=document.createElement('nav');more.className='paths';more.setAttribute('aria-label','За пределами занятия');
 more.innerHTML=`<a href="#lab/${n}">${icon('angle')}${topics[n].lab}</a>
 <a href="#review/${n}/1">${icon('pencil')}Проверить чужое решение</a>
 <button class="text-link print">${icon('print')}Распечатать условие</button>`;
 more.querySelector('.print').onclick=()=>window.print();
 footer.before(more);
 const made=new Set();
 return {root,show(stage){
    workshop.show(stage);
    const curr=root.querySelector('[data-stage]');
    if(!made.has(stage)){
      const heading=curr.querySelector('.pw-source > h3, .pw-source > .pq-kicker');
      const h2=document.createElement('h2');
      h2.textContent=heading.textContent;
      heading.replaceWith(h2);
      if(stage==='quick'||Object.hasOwn(stageKey,stage))written(curr,n,stage,data,method);
      if(stage==='again'){
        const next=curr.querySelector('.pw-bottom a');next.href='#review/'+n+'/1';next.textContent='Проверить чужое решение →';
      }
      made.add(stage);
    }
    const host=curr.querySelector('.poster');
    if(host)makePlan(n,transfer[n],host);
    more.querySelector('.print').hidden=stage==='try';
 }};
}
export function lessonPage(main,n,stage,method=''){
 if(stage==='pair-a'||stage==='pair-b'){
   const key=n+'/'+stage;
   if(!views.has(key))views.set(key,makePair(n,stage,s=>url(n,s)));
   const pair=views.get(key);
   pair.show(lastStage.get(n)||'try');
   main.replaceChildren(pair.root);return;
 }
 if(!method)lastStage.set(n,stage);
 const key=n+'/'+method;
 if(!views.has(key))views.set(key,build(n,method));
 const view=views.get(key);view.show(stage);main.replaceChildren(view.root);
}
export function labIndex(main){
 main.innerHTML=selectTopic('lab','Математические опыты','Сначала предположи, что изменится. Проверь догадку, меняя по одному условию.',
   n=>`<a class="activity" href="#lab/${n}">${icon('angle')}${topics[n].lab} ${icon('arrow')}</a>`);
 main.querySelector('.page').insertAdjacentHTML('beforeend',shelf()+moreLessons()+beyondHub());
}
export function makeLab(n){
 const root=document.createElement('div');root.className='wrap study lab';
 const next=nums[(nums.indexOf(n)+1)%4];
 root.innerHTML=`${back('lab','Все опыты')}
    <div class="eyebrow">№ ${n} · ${topics[n].name}</div>
    <h1>${topics[n].lab}</h1>
    <div class="playground"></div>
    <details class="compare-lab"></details>
    <a class="beyond-link" href="#beyond/${n}"><span>А теперь без ползунка</span> Попробуй решить другую задачу ${icon('arrow')}</a>
    <div class="between next"><a class="text-link" href="#lab/${next}">Следующий опыт ${icon('arrow')}</a><a class="primary" href="#lesson/${n}/steps">Решить № ${n} по шагам ${icon('arrow')}</a></div>`;
 (n===14||n===17?mountGeometry:mountNumbers)(root.querySelector('.playground'),n,compareLab(root,n));
 return root;
}
