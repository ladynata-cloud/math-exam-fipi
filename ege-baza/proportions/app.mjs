import {pair, audit, grade, names} from './bank.mjs';
import {prompts, hints, feedback} from './ru.mjs';
const $ = selector => document.querySelector(selector);
const params = new URLSearchParams(location.search);
const classroom = EgeClassroom.active;
const initial = params.get(classroom?'exercise':'mode');
let mode = ['audit','blind'].includes(initial) ? initial : 'pairs';
let index = /^[1-5]$/.test(params.get('pair')) ? Number(params.get('pair'))-1 : 0;
const replay = /^[0-9]$/.test(params.get('item')) && Number(params.get('item')) < (mode==='pairs'?5:mode==='audit'?6:10);
if (replay) index=Number(params.get('item'));
let seed = /^[0-3]$/.test(params.get('set'))?Number(params.get('set')):0, slot, cards, inputs, used, solved, queue = [];
const theme = $('#theme'), result = $('#result'), dialog = $('dialog');
const slots = () => [...document.querySelectorAll('[role=textbox]')];
const marks = ['А','Б'];
names.forEach((name,i)=>theme.add(new Option((i+1)+' / 5 · '+name,String(i))));
const route = project => {
  const q = new URLSearchParams();
  if (project) q.set('mode','class');
  q.set(project?'exercise':'mode',mode);
  if (mode==='pairs') q.set('pair',index+1);
  q.set('item',index);q.set('set',seed%4);
  return '?' + q;
};
function select(i) {
  slot = i;
  slots().forEach((btn,n)=>{
    btn.setAttribute('aria-current',String(slot===n));
    btn.textContent = inputs[n] || '…';
  });
}
function load() {
  solved = false;
  result.textContent = '';
  $('#check').disabled = false;
  $('#help').disabled = false;
  document.querySelectorAll('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===mode)));
  theme.hidden = mode !== 'pairs';
  theme.value = index;
  cards = mode==='pairs' ? pair(index,seed) : mode==='audit' ? [audit(index,seed)] :
    [pair(Math.floor(index/2),seed)[index%2]];
  inputs = cards.map(()=>'');
  used = false;
  $('#tasks').innerHTML = cards.map((task,i)=>`<article><b>${marks[i]}</b>
    <p id="prompt-${i}">${prompts[task.id](task.params)}</p>
    <button role="textbox" aria-readonly="true" aria-label="Ответ ${marks[i]}" aria-describedby="prompt-${i}"></button>
    ${task.work ? '<blockquote>Черновик · '+task.work+', x = '+task.foil+'</blockquote>':''}
    <small></small></article>`).join('');
  slots().forEach((button,i)=>button.onclick=()=>select(i));
  select(0);
  if (mode==='audit') result.textContent='Проверь черновик и введи свой ответ.';
  $('header a:last-child').href=route(true);
  if (classroom) $('#classTools button:last-child').onclick=()=>EgeClassroom.share(route(true));
}
function next() {
  if (mode==='blind') {
    if (!queue.length) {
      queue = Array.from({length:10},(_,i)=>i);
      for (let i=9;i>0;i--) {
        const j = Math.floor(Math.random()*(i+1));
        [queue[i],queue[j]]=[queue[j],queue[i]];
      }
    }
    index=queue.pop();
  } else index=(index+1)%(mode==='pairs'?5:6);
  if (!index) seed++;
  load();
}
function enter(key) {
  if (solved) return;
  let text = inputs[slot];
  if (key==='⌫') text=text.slice(0,-1);
  else if (text.length<10 && (key!==',' || !text.includes(','))) text+=key;
  inputs[slot]=text;
  result.textContent='';
  $('article:nth-child('+(slot+1)+') small').textContent='';
  select(slot);
}
function check() {
  if (solved) return;
  const codes=cards.map((card,i)=>grade(card,inputs[i]));
  if (codes.includes('incomplete')) {
    select(codes.indexOf('incomplete'));
    result.textContent='Допиши число в выделенном поле.';
    return;
  }
  const wrong=codes.findIndex(code=>code!=='correct');
  solved=wrong<0;
  const status=solved ? (used?'solved_with_hint':'solved_independent') : 'needs_review';
  const pos=cards[Math.max(0,wrong)].pos;
  const persisted=EgeProgress.record('proportion-'+mode+'-'+index,{pos,mode,index,seed:seed%4,pair:index+1,status,
    title:mode==='pairs'?names[index]:mode==='audit'?'Чужая пропорция':'Вперемешку',
    answer:inputs.join(' / '),detectedTrapId:codes[wrong]||null,usedHint:used});
  if (!persisted && EgeProgress.personal) $('#storage').hidden=false;
  document.querySelectorAll('article small').forEach((el,i)=>{
    el.textContent=feedback(cards[i],inputs[i],codes[i]);
    el.dataset.ok=String(codes[i]==='correct');
  });
  if (solved) {
    result.textContent=used?'Получилось с помощью. Попробуй другие числа.':'Самостоятельно. Проверь себя на новом условии.';
    slots().forEach(btn=>btn.disabled=true);
    $('#check').disabled=$('#help').disabled=true;
  } else {
    result.textContent='Проверка на здравый смысл';
    select(wrong);
  }
}
for (const key of '1234567890,⌫') {
  const button = document.createElement('button');
  button.textContent=key;button.onclick=()=>enter(key);
  if (key==='⌫') button.setAttribute('aria-label','Стереть цифру');
  $('#pad').append(button);
}
document.addEventListener('keydown',e=>{
  if (document.querySelector('dialog[open]') || e.altKey || e.ctrlKey || e.metaKey || e.target===theme) return;
  if (/^[0-9.,]$/.test(e.key) || e.key==='Backspace') {
    e.preventDefault(); enter(e.key==='Backspace'?'⌫':e.key==='.'?',':e.key);
  } else if (e.key==='Enter' && (!e.target.closest('button,a') || e.target.closest('#pad,[role=textbox]'))) {
    e.preventDefault();
    if (slot===0 && inputs.length>1 && !inputs[1]) select(1);
    else check();
  }
});
$('#help').onclick=()=>{
  used=true;
  const card=cards[slot];
  dialog.querySelector('p').textContent=prompts[card.id](card.params);
  dialog.querySelector('strong').textContent=hints[card.id](card.params);
  dialog.showModal();
};
$('#check').onclick=check;
$('#next').onclick=next;
$('#other').onclick=()=>{ seed++;load(); };
theme.onchange=()=>{index=Number(theme.value);load();};
document.querySelectorAll('[data-mode]').forEach(btn=>btn.onclick=()=>{
  if (btn.dataset.mode===mode) return;
  mode=btn.dataset.mode;
  index=0;
  if(mode==='blind') next(); else load();
});
if (mode==='blind' && !replay) next();else load();
