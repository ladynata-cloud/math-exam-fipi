/* The teacher's three ways of using one topic. No pupil or lesson data is saved. */
(() => {
  'use strict';
  const grades=document.querySelector('#na-urok .lesson-grades');
  if (grades) {
    const lessons=document.querySelectorAll('#na-urok [data-lesson-grades]');
    const buttons=grades.querySelectorAll('[data-lesson-grade]');
    for (const button of buttons) {
      button.addEventListener('click',()=>{
        const grade=button.dataset.lessonGrade;
        for (const item of buttons) item.setAttribute('aria-pressed',String(item===button));
        for (const lesson of lessons) {
          lesson.hidden=!!grade && !lesson.dataset.lessonGrades.split(' ').includes(grade);
        }
      });
    }
    grades.hidden=false;
  }

  const desk=document.querySelector('section.md-desk');
  if(!desk) return;
  const plans={
    sheet:['Самостоятельная работа',[
      'Выберите вариант и увеличьте лист. Проверьте объём и место для записи.',
      'Откройте отдельный PDF для печати или дайте классу ссылку на вариант без ответов.',
      'Оставьте ключ у себя. После проверки обсудите один спорный шаг.'
    ]],
    class:['Разминка за 5 минут',[
      '1 минута. Покажите QR или откройте первое условие на проекторе.',
      '3 минуты. Предложите решить обе задачи. Если телефонов нет, пусть ученики запишут ход в тетради.',
      '1 минута. Спросите, как проверили ответ. Сравните два объяснения. Для самопроверки на телефоне итог виден только ученику.'
    ]],
    error:['Разговор на 10 минут',[
      '2 минуты. Прочитайте запись ученика. Предложите решить задачу своим способом.',
      '5 минут. Выслушайте объяснения. Спросите, с каким шагом ребята согласны и почему.',
      '3 минуты. Дайте другую задачу по этой теме. Сохраните первый ход и исправление раздельно.'
    ]]
  };
  const studio=desk.querySelector('.md-studio');
  const panel=document.getElementById('lesson-plan').content.firstElementChild.cloneNode(true);
  const work=desk.querySelector('.md-work');
  work.after(desk.querySelector('.md-intro'));
  desk.append(studio);
  work.append(panel);
  const mode=name=>desk.querySelector('[data-mode="'+name+'"]');
  function update(){
    const name=desk.querySelector('[data-mode][aria-pressed=true]').dataset.mode;
    const [title,lines]=plans[name];
    panel.querySelector('h3').textContent=title;
    panel.querySelector('ol').replaceChildren(...lines.map(text=>{
      const li=document.createElement('li');li.textContent=text;return li;
    }));
    panel.querySelector('[data-plan-pair]').hidden=name==='class';
    panel.querySelector('[data-plan-print]').hidden=name==='sheet';
  }
  function go(hash,focus){
    const key={'#lesson-board':'class','#materialy':'sheet','#razbor':'error'}[hash];
    if(!key) return;
    mode(key).click();
    if(focus) {
      const title=desk.querySelector('h2');
      title.tabIndex=-1; title.focus({preventScroll:true});
    }
    desk.scrollIntoView({block:'start'});
  }
  desk.querySelectorAll('[data-mode]').forEach(button=>button.addEventListener('click',update));
  window.addEventListener('hashchange',()=>go(location.hash,true));
  for(const link of document.querySelectorAll('a[href="#materialy"],a[href="#lesson-board"]')){
    link.addEventListener('click',e=>{
      if(e.button||e.ctrlKey||e.shiftKey||e.altKey||e.metaKey)return;
      if(link.hash===location.hash){
        e.preventDefault();
        go(link.hash,true);
      }
    });
  }
  if(!location.hash)mode('sheet').click();
  update();
  go(location.hash,false);
})();
