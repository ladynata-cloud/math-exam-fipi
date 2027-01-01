import {exercise, grade} from './bank.mjs';
import {labels, situations, feedback, fmt} from './ru.mjs';
import {diagram, train} from './figures.mjs';

function comparison(box, task, x) {
  box.replaceChildren();
  const value=task.trial?.(x);
  if (!Number.isFinite(value) || value<0 || !task.target) return;
  const bound=Math.max(value,task.target);
  for (const [name,n] of [[labels.attempted,value],[labels.target,task.target]]) {
    const row=document.createElement('div'), bar=document.createElement('span');
    row.textContent=name+' · '+fmt(n);
    bar.style.width=(100*n/bound)+'%';
    row.append(bar);
    box.append(row);
  }
}

export function mount(host, {id,key,variant,title,pos}) {
  const task=exercise(key,variant);
  const [question,hint]=situations[key](task);
  const progress=window.EgeProgress;
  const previous=progress.read()[id];
  let helped=previous?.usedHint===true, consulted=previous?.usedRefSheet===true;
  let corrected=previous?.corrected===true || previous?.status==='needs_review';
  const local=selector=>host.querySelector(selector);
  const next='#drill-'+key+'-'+((variant+1)%3);
  host.innerHTML=`
    <div class="drill-top"><a href="#task?pos=${pos}">${labels.back(pos)}</a><span>${labels.variant(variant+1)}</span></div>
    <h1></h1><p class="drill-question"></p>
    <div class="drill-picture"></div>
    <form>
      <div class="drill-submit">
        <input aria-label="${labels.answer}" placeholder="${labels.answer}" inputmode="none" maxlength="18" autocomplete="off" spellcheck="false">
        <button class="btn" type="submit">${labels.check}</button>
      </div>
      <div class="drill-pad">
        ${['1','2','3','4','5','6','7','8','9','0',',','−','⌫'].map(k =>
          `<button type="button" data-digit="${k}" ${k==='⌫'?'aria-label="'+labels.erase+'"':''}>${k}</button>`).join('')}
        <button type="button" data-digit="clear" aria-label="${labels.clear}">C</button>
      </div>
    </form>
    <section role="status"><strong></strong><p></p><div class="drill-compare"></div><small></small></section>
    <div class="drill-tools">
      <button type="button" data-tip aria-expanded="false">${labels.hint}</button>
      <button type="button" data-sheet>${labels.sheet}</button>
      <a href="${next}">${labels.next}</a>
    </div>
    <p class="drill-tip" hidden></p>
    <button type="button" data-share>${labels.share}</button>`;
  local('h1').textContent=title;
  local('.drill-question').textContent=question;
  const picture=local('.drill-picture'), answer=local('form input'), result=local('[role=status]');
  const message=local('[role=status] p'), pad=local('.drill-pad'), tip=local('.drill-tip');
  const save=data=>{
    const old=progress.read()[id];
    helped ||= old?.usedHint===true;
    consulted ||= old?.usedRefSheet===true;
    // A numerical error leads to worked feedback. Revisiting the same URL
    // cannot turn a correction into an independent first answer.
    corrected ||= data.status==='needs_review' || old?.corrected===true || old?.status==='needs_review';
    if (data.status==='solved_independent' && (helped || corrected)) data.status='solved_with_hint';
    return progress.record(id,{corrected,title:labels.history(title,variant+1),pos,usedHint:helped,usedRefSheet:consulted,...data});
  };
  const reveal=()=>{
    if (key!=='train') picture.innerHTML=diagram(task,title,true);
  };
  const clearResult=()=>{
    result.hidden=true;
    answer.removeAttribute('aria-invalid');
  };
  clearResult();
  picture.innerHTML=diagram(task,title,false);
  if (key==='train') {
    picture.innerHTML=`<div></div><label>${labels.train}<input type="range" min="0" max="${task.answer+task.pole}" value="0" step="1"></label>`;
    const slider=picture.querySelector('input');
    const draw=()=>{ picture.firstChild.innerHTML=train(task,+slider.value); };
    slider.oninput=draw;
    draw();
  }
  answer.oninput=clearResult;
  pad.onclick=event=>{
    const digit=event.target.dataset.digit;
    if (!digit || answer.readOnly) return;
    const {selectionStart:start,selectionEnd:end}=answer;
    if (digit==='clear') answer.value='';
    else if(digit==='⌫') answer.setRangeText('',start===end?Math.max(0,start-1):start,end,'end');
    else if(digit==='−') answer.value=answer.value.startsWith('-')?answer.value.slice(1):'-'+answer.value;
    else if (answer.value.length-end+start<answer.maxLength) answer.setRangeText(digit,start,end,'end');
    clearResult();
    answer.focus({preventScroll:true});
  };
  local('form').onsubmit=event=>{
    event.preventDefault();
    if (answer.readOnly) return;
    const raw=answer.value.trim().replace('−','-'), verdict=grade(task,raw);
    const ok=verdict==='correct', x=Number(raw.replace(',','.'));
    result.hidden=false;
    result.dataset.verdict=verdict;
    answer.setAttribute('aria-invalid',String(!ok));
    const head=local('[role=status] strong'), small=local('[role=status] small');
    if (verdict==='incomplete') {
      head.textContent=small.textContent='';
      message.textContent=labels.incomplete;
      local('.drill-compare').replaceChildren();
      return;
    }
    const saved=save({answer:raw,status:ok?'solved_independent':'needs_review'});
    head.textContent=ok?(helped?labels.assisted:corrected?labels.corrected:labels.clean):labels.retry;
    small.textContent=!progress.personal?labels.demo:saved?labels.saved:labels.unavailable;
    message.textContent=feedback(task,x,ok);
    comparison(local('.drill-compare'),task,x);
    if (ok) {
      reveal();
      answer.readOnly=true;
      local('form button[type=submit]').disabled=true;
      pad.hidden=true;
    } else answer.select();
    result.scrollIntoView({block:'nearest'});
  };
  local('[data-tip]').onclick=e=>{
    tip.hidden=!tip.hidden;
    e.currentTarget.setAttribute('aria-expanded',String(!tip.hidden));
    if(!tip.hidden) {
      if (!answer.readOnly) {helped=true;save({});}
      tip.textContent=hint;
      reveal();
      tip.scrollIntoView({block:'nearest'});
    }
  };
  local('[data-sheet]').onclick=()=>window.EgeKim.open(pos,{summary:question,onLookup:()=>{
    consulted=true;
    if(!answer.readOnly)save({});
  }});
  local('[data-share]').onclick=()=>window.EgeClassroom.share();
}
