import {names,order,variations,witness} from './variations.js';
import {escape,paragraphs,drawingArea,savePanel} from './notebook.js';
import {back,observeHelp} from './practice.js';
import {icon} from './icons.js';
import {report,waitForBoundary,bracketError} from './progress.js';

export function challenge(key){
  const task=variations[key],n=Number(key.split('/')[0]),id='beyond/'+key;
  const next=order[(order.indexOf(n)+1)%order.length];
  const root=document.createElement('div');
  root.className='wrap study card-page challenge-page';
  root.dataset.draftRoute=id;
  const q=s=>root.querySelector(s);
  root.innerHTML=`${back('lab','Опыты и задачи')}
  <div class="between"><div class="eyebrow">Самостоятельно · № ${n} · ${names[n]}</div>
    <button class="text-link print">${icon('print')}Печать условия</button></div>
  <h1>${escape(task.title)}</h1>
  <div class="columns">
    <section class="source"><h2>Задача</h2>${paragraphs(task.problem)}<div class="print-lines"></div></section>
    <section class="work"><h2>Твоё решение</h2>
    <form autocomplete="off">
      <label class="write">Обоснование<textarea rows="3" maxlength="6000" placeholder="Почему это работает?"></textarea></label>
      ${task.fields.map(([name,label])=>`<label class="write">${escape(label)}<input type="text" name="${name}" maxlength="160" spellcheck="false"></label>`).join('')}
      <button class="primary" type="submit">Проверить ответ</button>
      <div class="response" role="status"></div>
    </form>
    <div class="help"><details><summary>Подсказка</summary><p>${escape(task.hint)}</p></details>
      <details class="model"><summary>Разбор</summary>${paragraphs(task.solution)}</details>
    </div><p class="meta assist"></p>
    <div class="deposit"></div></section>
  </div>
  <div class="between next"><a class="text-link" href="#lab/${n}">К опыту № ${n}</a>
    <a class="primary" href="#beyond/${next}">Задача №${next} ${icon('arrow')}</a></div>`;
  q('.print').onclick=()=>window.print();
  const sketch=drawingArea(q('.source')),form=q('form'),feedback=q('.response');
  const fields=[...form.querySelectorAll('input')];
  const note=q('textarea');
  const written=()=>fields.map((f,i)=>f.value.trim()?task.fields[i][1]+' — '+f.value:'').filter(Boolean).join('\n');
  const pause=n===15||n===18?waitForBoundary(form):null;
  let first='';
  function capture(){
    if(!first)first=[note.value,written()].filter(x=>x.trim()).join('\n');
  }
  const clear=savePanel(q('.deposit'),()=>{
    capture();
    return {id,title:'№ '+n+' · '+task.title,problem:task.problem,first,draft:note.value,
      answer:written(),sketch:sketch.snapshot(),help:q('.assist').textContent,status:feedback.textContent};
  });
  function assist(){
    capture();
    root.dispatchEvent(new Event('studio-assist',{bubbles:true}));
    q('.assist').textContent='Попытка с опорой. Первая запись останется в версии для сравнения.';
    clear();
  }
  observeHelp(q('.help'),assist);
  root.addEventListener('studio-restored',e=>{
    if(typeof e.detail.first==='string')first=e.detail.first;
    if(e.detail.assisted)q('.assist').textContent='В черновике уже была помощь.';
  });
  root.addEventListener('studio-draft',e=>e.detail.first=first);
  root.addEventListener('sketchchange',clear);
  form.addEventListener('input',()=>{
    clear();
    fields.forEach(f=>f.removeAttribute('aria-invalid'));
    feedback.textContent='';
    feedback.classList.remove('success');
  });
  form.onsubmit=e=>{
    e.preventDefault();
    clear();
    const missing=fields.find(f=>!f.value.trim());
    if(missing){
      feedback.textContent='Заполни все поля ответа. Обоснование можно написать на бумаге.';
      missing.focus();return;
    }
    capture();
    let errorTag;
    for(const [i,field] of fields.entries()){
      const [,label,mode,expected,message]=task.fields[i];
      const check=v=>mode==='witness'?witness(v):window.ProfileMath.equal(mode,v,expected);
      if(check(field.value))continue;
      field.setAttribute('aria-invalid','true');
      errorTag=task.fields[i][0];
      if(mode==='intervals'&&bracketError(field.value,check)){errorTag='boundary';pause();}
      if(n===13&&i===1&&field.value.split(';').some(s=>window.ProfileMath.equal('angles',s,'-π/2')))errorTag='odz_lost';
      feedback.textContent=label+'. '+message;
      field.focus();
      assist();
      break;
    }
    report(root,n,'solo',id,!errorTag,root.dataset.usedHelp==='true',errorTag);
    if(!errorTag){
      feedback.classList.add('success');
      feedback.textContent='Все значения совпали. Сравни обоснование с разбором или обсуди его с учителем.';
    }
  };
  return root;
}
