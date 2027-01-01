// A live draft belongs to one exercise. Only an explicit action creates a notebook version.
import {installStudioDraft} from '../../assets/profile-workshops/draft.js';

const keyPrefix='mathExam.studio.1.draft.';
const tabPrefix='mathexam:proof:v1:studio:';
const preference='mathExam.studio.1.autosave';
let enabled=false;
try { enabled=sessionStorage.getItem(preference)==='yes'; } catch {}
const adapters=new WeakMap();
const pages=new WeakMap();
const pending=new Set();
const texts={
  shared:'Черновик сохранён в этом браузере.',
  local:'В другой вкладке изменили эту задачу. Твоя копия сохранена только в этой вкладке.',
  blocked:'Не удалось сохранить черновик. Перепиши решение до закрытия страницы.',
  help:'Текст и набросок сохраняются на этом устройстве. На общем компьютере отключи автосохранение.',
  off:'Автосохранение выключено. Чтобы оставить отдельную версию, используй кнопку записи в тетрадь.',
  restored:'Черновик восстановлен. Проверь ответ заново.',
  session:'Копия хранится только в этой вкладке.',
  erased:'Копия удалена. Автосохранение отключено до перезагрузки.',
  eraseFailed:'Браузер не разрешил удалить копию.',
};

installStudioDraft((form,key,read,restore)=>{
  const box=form.querySelector('.pq-save');
  box.replaceChildren();
  const api={key:key.slice('studio:'.length),read,restore,box};
  adapters.set(form,api);
  return ()=>api.schedule?.();
});

export function flushDrafts(){
  for(const save of pending)save();
}
window.addEventListener('pagehide',flushDrafts);
document.addEventListener('visibilitychange',()=>{if(document.hidden)flushDrafts();});
window.addEventListener('studio-erase',()=>{
  enabled=false;
  try { sessionStorage.removeItem(preference); } catch {}
  for(const save of pending)save(true);
});

function plainForm(root){
  // Keep only the pupil's writing. Never restore marks, checked criteria or open answers.
  const fields=[...root.querySelectorAll('textarea, input[type=text]')];
  return {
    read:()=>({fields:fields.map(field=>field.value)}),
    restore:({fields:values})=>{
      if(!Array.isArray(values)||values.length!==fields.length||
        !values.every((s,i)=>typeof s==='string'&&s.length<=(fields[i].maxLength>0?fields[i].maxLength:12000)))throw Error('Invalid draft');
      fields.forEach((field,i)=>field.value=values[i]);
    }
  };
}

export function bindDraft(root,route){
  const panel=root.querySelector('.save-panel');
  if(!panel)return;
  const refresh=pages.get(panel);
  if(refresh)return refresh();
  const comparison=root.querySelector('.compare-lab');
  const adapter=adapters.get(root.querySelector('.pw-action form,.ab-form'))||plainForm(comparison||root);
  const key=adapter.key||route;
  const shared=keyPrefix+key,privateKey=tabPrefix+key;
  const sheet=root.querySelector('.sk-sheet');
  const box=adapter.box||document.createElement('div');
  if(comparison)comparison.querySelector('label').after(box);
  else if(!adapter.box)panel.before(box);
  box.classList.add('draft-state');
  const status=document.createElement('small');
  status.setAttribute('role','status');
  const consent=document.createElement('label'),choice=document.createElement('input');
  consent.className='draft-consent';
  consent.style.cssText='display:flex;align-items:flex-start;gap:10px;margin:14px 0;font-size:.92rem';
  choice.type='checkbox';
  choice.checked=enabled;
  consent.append(choice,'Автоматически сохранять черновики этой вкладки на устройстве');
  panel.prepend(consent);
  status.textContent=enabled?texts.help:texts.off;
  // A cached screen may predate the tab's most recent change of consent.
  pages.set(panel,()=>{
    if(choice.disabled||choice.checked===enabled)return;
    choice.checked=enabled;
    status.textContent=enabled?texts.help:texts.off;
  });
  const remove=document.createElement('button');
  remove.type='button';
  remove.className='subtle';
  remove.textContent='Удалить черновик';
  box.append(status,remove);
  let last,privateCopy=false,stopped=false,timer,assisted=false;
  function load(){
    let raw;
    try{
      last=localStorage.getItem(shared);
      raw=sessionStorage.getItem(privateKey);
      privateCopy=raw!==null;
      raw??=last;
      if(raw===null)return;
      const copy=JSON.parse(raw);
      if(copy.key!=='studio:'+key)throw Error('Different exercise');
      adapter.restore(copy);
      if(copy.ink?.length)sheet?.restoreInk(copy.ink);
      assisted=!!copy.assisted;
      if(assisted)root.dataset.usedHelp='true';
      root.dispatchEvent(new CustomEvent('studio-restored',{detail:copy}));
      status.textContent=privateCopy?texts.session:texts.restored;
    }catch{status.textContent=texts.blocked;}
  }
  function save(cancel=false){
    clearTimeout(timer);
    pending.delete(save);
    if(cancel||stopped||!enabled)return;
    try{
      const row={key:'studio:'+key,...adapter.read(),ink:sheet?.readInk(),assisted};
      root.dispatchEvent(new CustomEvent('studio-draft',{detail:row}));
      const raw=JSON.stringify(row);
      if(!privateCopy&&last===localStorage.getItem(shared)){
        localStorage.setItem(shared,raw);
        last=raw;
        status.textContent=texts.shared;
      }else{
        sessionStorage.setItem(privateKey,raw);
        privateCopy=true;
        status.textContent=texts.local;
      }
    }catch{status.textContent=texts.blocked;}
  }
  function schedule(){
    if(stopped||!enabled)return;
    clearTimeout(timer);
    pending.add(save);
    timer=setTimeout(save,600);
  }
  choice.onchange=()=>{
    enabled=choice.checked;
    try { sessionStorage.setItem(preference,enabled?'yes':'no'); } catch {}
    status.textContent=enabled?texts.help:texts.off;
    if (enabled) schedule();
    else for (const cancel of pending) cancel(true);
  };
  remove.onclick=()=>{
    if(!confirm('Удалить черновик этой задачи и отключить автосохранение до перезагрузки? Текст на экране и версии в тетради останутся.'))return;
    save(true);
    stopped=true;choice.checked=false;choice.disabled=true;
    try{
      sessionStorage.removeItem(privateKey);
      if(!privateCopy&&last===localStorage.getItem(shared))localStorage.removeItem(shared);
      status.textContent=texts.erased;
      remove.remove();
    }catch{status.textContent=texts.eraseFailed;}
  };
  load();
  adapter.schedule=schedule;
  root.addEventListener('input',e=>{
    if(e.target.matches('textarea,input[type=text]')&&(!comparison||comparison.contains(e.target)))schedule();
  });
  root.addEventListener('sketchchange',schedule);
  root.addEventListener('submit',schedule);
  root.addEventListener('studio-assist',()=>{assisted=true;root.dataset.usedHelp='true';schedule();});
  root.addEventListener('studio-reset',schedule);
  panel.querySelector('button').addEventListener('click',schedule);
}
