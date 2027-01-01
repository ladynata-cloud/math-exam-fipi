import {track} from './checks.js';
import {attachDrawing} from './autosave.js';
import {createPair} from '../../assets/profile-workshops/pair/view.js?v=20261231-studio';
import {tasks} from '../../assets/profile-workshops/pair/content.js';
import {savePanel,drawingArea} from './notebook.js';

// Give a pupil room for another argument before showing the course's detailed solution.
export function pairPrompts(n,i){
 const task=tasks[n][i];
 if(n===17&&i===0)return {
   task:{...task,prompt:'Какие треугольники ты сравнил? Покажи их основания и высоты.'},
   question:'Как ты нашёл площадь ABO? У какого треугольника с ним общая высота из B?'
 };
 const feedback=n===19&&i===0?'Какому числу для суммы 14 нужна вторая такая же карточка? Сколько таких карточек на столе?':
      n===14&&i===1?'Отношение каких двух длин равно 8/17? Как по длине проекции найти AC₁, а затем BC?':'';
 if(!feedback)return {task};
 const fields=task.fields.map((f,j)=>i===j?{...f,feedback}:f);
 return {task:{...task,fields}};
}

export function makePair(n,stage,url){
 const i=stage==='pair-a'?0:1,options=pairPrompts(n,i),t=options.task;
 const view=createPair(n,i,url,false,options);
 const panel=view.root;
 const page=document.createElement('div');
 page.className='wrap page paired-page';
 page.id='atlas-entrance';
 page.append(panel);
 const q=s=>panel.querySelector(s);
 const h=document.createElement('h1');
 h.textContent=t.title;q('.ab-source h2').replaceWith(h);
 const sub=document.createElement('h2');
 sub.textContent=q('.ab-answer h3').textContent;q('.ab-answer h3').replaceWith(sub);
 const form=q('.ab-form'),draft=q('textarea');
 const inputs=[...form.querySelectorAll('input')];
 const drawing=drawingArea(q('.ab-source'));
 attachDrawing(form,panel,drawing);
 track(form,{n,id:'lesson/'+n+'/'+stage,stage:i?'transfer':'solo',answer:inputs[1],expected:t.fields[1].answer,
  ready:()=>!!inputs[0].value.trim(),correct:()=>!!q('.ab-match'),assisted:()=>!!q('.ab-used').textContent});
 const deposit=document.createElement('div');
 q('.ab-proof').after(deposit);
 const text=(note,values)=>[note,...values.map((v,j)=>v.trim()?t.fields[j].label+' — '+v:'')].filter(x=>x.trim()).join('\n');
 const clear=savePanel(deposit,()=>{
   const saved=view.firstWriting();
   const first=saved&&!saved.missing?text(saved.note,saved.values):'';
   const before=saved?.missing?'В восстановленной копии нет первой записи.':
      !saved?'':saved.assisted?'До записи уже открывалась помощь.':'До записи на этой странице помощь не открывалась.';
   return {id:'lesson/'+n+'/'+stage,title:'№ '+n+' · Вариант '+(i?'Б':'А')+' · '+t.title,problem:[t.problem],
      first,before,draft:text(draft.value,inputs.map(el=>el.value)),sketch:drawing.snapshot(),help:q('.ab-used').textContent,
      status:[q('.ab-history').textContent,q('.ab-feedback').textContent].filter(Boolean).join(' ')};
 });
 form.addEventListener('submit',clear);
 form.addEventListener('input',clear);
 panel.addEventListener('sketchchange',clear);
 new MutationObserver(clear).observe(q('.ab-used'),{childList:true});
 return {root:page,show:view.show};
}
