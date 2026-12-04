(function () {
  'use strict';
  const template = document.getElementById('balance-lab-template');
  if (!template) return;
  const dialog = template.content.firstElementChild.cloneNode(true);
  const byId = id => dialog.querySelector('#'+id);
  const key = 'mathexam.linearPilot.balance.v1';
  // The guided example follows the scale activity. Both transfer equations retain a nonzero added term.
  const forms = [{boxes:2, weight:5, total:19}, {boxes:4, weight:3, total:23}];
  const initial = () => ({left:false, right:false, grouped:false, groupDraft:'', stage:'explore',
    form:0, tried:false, rhs:'', answer:'', feedback:''});
  const copyText = value => typeof value === 'string' ? value.slice(0,18) : '';
  function restore() {
    const state=initial();
    try {
      const data=JSON.parse(localStorage.getItem(key));
      if (!data || !['explore','solve','done'].includes(data.stage) || !forms[data.form]) return state;
      state.left=data.left===true; state.right=data.right===true;
      state.grouped=state.left && state.right && data.grouped===true;
      state.stage=state.grouped ? data.stage : 'explore';
      state.form=data.form===1?1:0; state.tried=data.tried===true;
      state.groupDraft=copyText(data.groupDraft); state.rhs=copyText(data.rhs); state.answer=copyText(data.answer);
      state.feedback=['hint','sign','same','divide','root','step','empty','format'].includes(data.feedback)?data.feedback:'';
      if(state.stage==='done' && !solved(state))state.stage='solve';
    } catch { /* Work in memory when storage is unavailable. */ }
    return state;
  }
  function integer(value) {
    const parts=/^([+-]?)(\d+)(?:[.,](\d+)|\/(\d+))?$/.exec(value.trim().replace(/−/g,'-'));
    if(!parts)return NaN;
    const n=BigInt(parts[2]+(parts[3]||''))*(parts[1]==='-'?-1n:1n);
    const d=parts[4]?BigInt(parts[4]):10n**BigInt((parts[3]||'').length);
    if(d===0n || n%d!==0n)return NaN;
    const result=Number(n/d);
    return Number.isSafeInteger(result)?result:NaN;
  }
  function rightSide(raw) {
    const match=/^(\d+)\s*([+−-])\s*(\d+)$/.exec(raw.trim());
    if(!match)return integer(raw);
    const first=BigInt(match[1]), second=BigInt(match[3]);
    return integer(String(match[2]==='+'?first+second:first-second));
  }
  function solved(s) {
    const t=forms[s.form], rest=t.total-t.weight;
    return rightSide(s.rhs)===rest && integer(s.answer)*t.boxes===rest;
  }
  let state=restore();
  let groupMessage='';
  function save() {try {localStorage.setItem(key,JSON.stringify(state));} catch {}}
  function tiles(place, values) {
    const nodes=values.map(value=>{
      const tile=document.createElement('span');tile.className='basics-tile';tile.textContent=value;
      if(value==='x')tile.dataset.box='';
      return tile;
    });
    byId(place).replaceChildren(...nodes);
  }
  function draw() {
    const explore=state.stage==='explore', t=forms[state.form];
    byId('balance-discovery').hidden=!explore;byId('balance-independent').hidden=state.stage!=='solve';byId('balance-summary').hidden=state.stage!=='done';
    byId('balance-lab-title').textContent=explore?'Можно ли снять груз с одной чаши?':state.stage==='solve'?'Попробуй без весов':'Результат';
    if (explore) {
      const tilt=Number(state.left)-Number(state.right);
      byId('balance-pans').dataset.tilt=String(tilt);
      const sign=tilt>0?'<':tilt<0?'>':'=';
      byId('balance-equation').textContent=(state.left?'3x':'3x + 2')+' '+sign+' '+(state.right?'9':'11');
      tiles('balance-left-load',state.left?['x','x','x']:['x','x','x','2']);
      tiles('balance-right-load',state.right?['9']:['9','2']);
      byId('balance-left').textContent=(state.left?'Вернуть':'Снять')+' 2 слева';
      byId('balance-right').textContent=(state.right?'Вернуть':'Снять')+' 2 справа';
      byId('balance-observation').textContent=tilt>0?'Правая чаша ниже. Как вернуть равновесие, оставив коробки без гири?'
        :tilt<0?'Левая чаша ниже. Что осталось рядом с коробками?'
        :state.left?'3x + 2 − 2 = 11 − 2. Справа появилось −2: с каждой чаши сняли по 2.':'Чаши на одной высоте.';
      byId('balance-groups').hidden=!(state.left&&state.right)||state.grouped;
      byId('balance-group-view').hidden=!state.grouped;
      byId('balance-groups-answer').value=state.groupDraft;
      byId('balance-group-feedback').textContent=groupMessage;
      if(state.grouped){
        const pairs=Array.from({length:3},()=>{const span=document.createElement('span');span.textContent='x ↔ ●●●';span.setAttribute('role','img');span.setAttribute('aria-label','одна коробка и три единицы');return span;});
        byId('balance-matches').replaceChildren(...pairs);
      }
    } else if (state.stage==='solve') {
      byId('balance-task').textContent=t.boxes+'x + '+t.weight+' = '+t.total;
      byId('balance-rhs-label').textContent=t.boxes+'x =';
      byId('balance-rhs').value=state.rhs;byId('balance-x').value=state.answer;
      const notes={
        hint:'Представь две чаши. Какое одинаковое действие уберёт гирю слева? Затем раздели оставшийся вес поровну между коробками.',
        sign:'Ты прибавил гирю справа, а слева её снял. Сделай с правой чашей то же, что с левой.',
        same:'Слева гирю уже сняли. Покажи в правой части, что сняли такой же вес.',
        divide:'Первый шаг верен. Справа получился вес всех коробок. В ответе нужен вес одной.',
        root:'Первый шаг верен. Подставь свой x в исходное равенство: совпадут ли левая и правая части?',
        step:'Проверь первый шаг. Сколько останется на правой чаше, если снять с неё такую же гирю?',
        empty:'Заполни оба поля: правую часть после переноса и значение x.',
        format:'Справа можно записать вычитание или его результат. Для x укажи число.'
      };
      byId('balance-feedback').textContent=notes[state.feedback]||'';
    } else {
      byId('balance-outcome').textContent=(state.tried?'Решено после помощи или исправления. ':'Решено самостоятельно. ')+
        'Проверка: '+t.boxes+' × '+integer(state.answer)+' + '+t.weight+' = '+t.total+'.';
      byId('balance-retry').hidden=state.form!==0;
    }
  }
  function toggle(side) {
    state[side]=!state[side];state.grouped=false;state.groupDraft='';groupMessage='';save();draw();
  }
  byId('balance-left').onclick=()=>toggle('left');
  byId('balance-right').onclick=()=>toggle('right');
  byId('balance-groups-answer').oninput=e=>{state.groupDraft=e.target.value;save();};
  byId('balance-groups').onsubmit=e=>{
    e.preventDefault();
    if(!state.left || !state.right)return;
    state.grouped=integer(state.groupDraft)===3;
    groupMessage=state.grouped?'':'В каждой группе должна остаться ровно одна коробка. Сосчитай коробки на левой чаше.';
    save();draw();if(state.grouped)byId('balance-transfer').focus();
  };
  function solveForm(index){
    Object.assign(state,{stage:'solve',form:index,rhs:'',answer:'',feedback:'',tried:false});
    save();draw();byId('balance-rhs').focus();
  }
  byId('balance-transfer').onclick=()=>solveForm(0);
  byId('balance-retry').onclick=()=>solveForm(1);
  byId('balance-rhs').oninput=e=>{state.rhs=e.target.value;state.feedback='';byId('balance-feedback').textContent='';save();};
  byId('balance-x').oninput=e=>{state.answer=e.target.value;state.feedback='';byId('balance-feedback').textContent='';save();};
  byId('balance-hint').onclick=()=>{state.tried=true;state.feedback='hint';save();draw();};
  byId('balance-answer').onsubmit=e=>{
    e.preventDefault();const t=forms[state.form], step=rightSide(state.rhs), answer=integer(state.answer);
    if(!state.rhs.trim() || !state.answer.trim())state.feedback='empty';
    else if(solved(state)){state.stage='done';state.feedback='';}
    else {
      state.tried=true;
      state.feedback=!(Number.isSafeInteger(step)&&Number.isSafeInteger(answer))?'format'
        :step===t.total+t.weight?'sign':step===t.total?'same':step!==t.total-t.weight?'step'
        :answer===step?'divide':'root';
    }
    save();draw();
    if(state.stage==='done')byId('balance-close').focus();
  };
  let opener;
  function openLab(source) {
    opener=source;
    document.body.append(dialog);draw();dialog.showModal();
    const focus=state.stage==='explore'?byId('balance-left'):state.stage==='solve'?byId('balance-rhs'):byId('balance-close');
    focus.focus();
  }
  document.addEventListener('click',e=>{
    const link=e.target.closest('a[href="#balance-lab"]');
    if(!link || e.defaultPrevented || e.button!==0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey)return;
    e.preventDefault();
    if(location.hash!=='#balance-lab')history.pushState({linearBalance:true},'','#balance-lab');
    if(!dialog.open)openLab(link);
  });
  byId('balance-close').onclick=()=>dialog.close();
  dialog.addEventListener('close',()=>{
    dialog.remove();
    if(location.hash==='#balance-lab'){
      if(history.state?.linearBalance)history.back();
      else history.replaceState(null,'',location.href.split('#')[0]);
    }
    (opener?.isConnected?opener:document.querySelector('a[href="#balance-lab"]'))?.focus();
  });
  function followHash() {
    if(location.hash==='#balance-lab' && !dialog.open)openLab(null);
    else if(location.hash!=='#balance-lab' && dialog.open)dialog.close();
  }
  window.addEventListener('hashchange',followHash);
  window.addEventListener('DOMContentLoaded',followHash);
})();
