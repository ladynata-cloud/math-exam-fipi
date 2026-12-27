// The same exercise can also be opened directly. Carry the original lesson
// only when a learner has just opened this particular extension from the book.
(function(){
  'use strict';
  if(self!==top||!/^https?:$/.test(location.protocol)||history.state?.ogeSkillsNoTransfer)return;
  const query=new URLSearchParams(location.search);
  const route=query.get('route');
  const pair={
    'task:n5-q-paper-cutting':['07','n5'],
    'task:n6-q-actions':['52','n6'],
    'task:n9-q-linear':['d04','n9']
  }[route];
  if(!Array.isArray(pair)||query.get('topic')!==pair[1]||
     [...query.keys()].some(k=>!['route','topic','edition'].includes(k)))return;
  const edition=query.get('edition')==='79'?'79':'75';
  let source=null;
  try{
    const a=JSON.parse(localStorage.getItem('mathexam.oge.book.practice.v1.school.2.extra'));
    if(a?.k===pair[0]&&a.edition===edition&&Date.now()>=a.time&&Date.now()-a.time<90000){
      source=a;
      history.replaceState({...history.state,ogeSkillsBook:a},'');
    }else source=history.state?.ogeSkillsBook;
  }catch{return;}
  if(!source||source.k!==pair[0]||source.edition!==edition)return;
  const home=document.querySelector('[data-skill-navigation]');
  if(!home)return;
  const a=document.createElement('a');
  a.textContent='К проверке по книге';
  a.href='/books/oge-practice/?edition='+edition+'&t='+pair[0]+'&school=check';
  if(/^(?:\d\d|d\d\d|roots)$/.test(source.back))a.href+='&backTo='+source.back+(source.backScreen==='check'?'&backScreen=check':'');
  a.setAttribute('data-book-return',pair[0]);a.style.minHeight='44px';home.prepend(a);
})();
