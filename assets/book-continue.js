// A bookmark carries a public task reference only. The answer stays in its own trainer.
(function(){
 'use strict';
 const query=new URLSearchParams(location.search);
 if(window.top!==window.self||['embed','embedded','board','room','groupLesson'].some(name=>query.has(name)))return;
 const key='mathexam.bookmark.v1';
 const trainer='/trainers/symmetry-6.html';
 const routes={
  merzlyak:['/school/merzlyak/#g6/p44','Мерзляк, § 44'],
  peterson:['/school/peterson6/#lesson/p55/0','Дорофеев и Петерсон, тема 55'],
  vilenkin:['/school/index.html?course=vilenkin6#v6-unit/22','Виленкин, п. 22']
 };
 const petersonIndex=value=>Number.isInteger(value)&&value>=0&&value<100?value:0;
 const known=book=>typeof book==='string'&&Object.hasOwn(routes,book);
 const valid=n=>Number.isInteger(n)&&n>=1&&n<=48;
 function update(){
  let target=document.querySelector('[data-book-continue]');
  if(!target){
   const container=document.querySelector('#library, #trainer-search, #home-picker');
   if(!container)return;
   target=document.createElement('a');
   target.dataset.bookContinue='';
   container.prepend(target);
  }
  if(!target)return;
  target.hidden=true;
  let mark;
  try{mark=JSON.parse(localStorage.getItem(key));}catch{return;}
  if(mark?.type==='topic'&&typeof mark.ref==='string'){
   // Resolve only the numbered topics of the two 2022 courses.
   const middle=mark.ref.match(/^#g([5-9])\/p([1-9]\d?)$/);
   const upper=mark.ref.match(/^#u([1-9]\d?)\.([1-9]\d?)$/);
   if(middle&&Number(middle[2])<=[38,47,29,24,26][Number(middle[1])-5]){
    target.href='/school/merzlyak/'+mark.ref;
    target.textContent='Продолжить · Мерзляк '+middle[1]+', § '+middle[2];
   }else if(upper&&Number(upper[2])<=[8,6,4,7,12,10,2,5,7,6,7,3,5,4,4,3,2,2][Number(upper[1])-1]){
    target.href='/school/nikolsky11/'+mark.ref;
    target.textContent='Продолжить · Никольский 11, п. '+upper[1]+'.'+upper[2];
   }else return;
   target.hidden=false;
   return;
  }
  if(mark?.type!=='symmetry'||!known(mark.book)||!valid(mark.task))return;
  try{
   const saved=JSON.parse(localStorage.getItem('mathexam-symmetry-6-v1'));
   if(!Array.isArray(saved?.ns)||saved.ns.length!==48)return;
  }catch{return;}
  target.href=trainer+'?book='+mark.book+'&resume=1#task-'+mark.task;
  if(mark.book==='peterson')target.href=trainer+'?book=peterson&item='+petersonIndex(mark.item)+'&resume=1#task-'+mark.task;
  target.textContent='Продолжить · симметрия, № '+mark.task;
  target.hidden=false;
 }
 if(location.pathname===trainer){
  const book=query.get('book');
  if(!known(book))return;
  const item=book==='peterson'?petersonIndex(Number(query.get('item'))):undefined;
  const back=document.querySelector('[data-symmetry-back]');
  if(back){
   back.href=book==='peterson'?'/school/peterson6/#lesson/p55/'+item:routes[book][0];
   back.textContent='← '+routes[book][1];
   back.hidden=false;
  }
  window.addEventListener('symmetry-progress',e=>{
   const task=e.detail?.task;
   if(!valid(task))return;
   try{localStorage.setItem(key,JSON.stringify({type:'symmetry',book,task,item}));}catch{}
  });
  return;
 }
 window.addEventListener('pageshow',update);
 window.addEventListener('storage',e=>{if(!e.key||e.key===key)update();});
 update();
})();
