/* Fable 5.1 J10, chatcmpl-d599219f65a707d4334f4af7.
   Four connected regrouping examples and one shared, unassisted transfer. */
(function(root,factory){
  const api=factory();
  if(typeof module==='object' && module.exports) module.exports=api;
  else root.SovietTenExchange=api;
})(typeof window==='object'?window:globalThis,function(){
  'use strict';
  const stages=Object.freeze({
    'place-value':{a:27,b:5,instruction:'Прибавь 5 единиц к 27. Посчитай, сколько единиц станет.',success:'7 единиц и 5 единиц — это 12. Десять из них составили один новый десяток. Осталось 2 единицы.'},
    'add-twenty':{a:9,b:8,instruction:'Сколько будет 9 плюс 8? Смотри на единицы.',success:'9 и 8 — это 17. Это 1 десяток и 7 единиц.'},
    'add-two-digit-mental':{a:34,b:9,instruction:'К 34 прибавь 9 единиц. Можно ли собрать ещё один десяток?',success:'4 плюс 9 равно 13. Это один новый десяток и 3 единицы. Итого 43.'},
    'column-add':{a:25,b:6,instruction:'Сложи 25 и 6. Начни со столбца единиц.',success:'5 плюс 6 даёт 11. Одна единица остаётся в столбце единиц, один новый десяток переходит в столбец десятков. Ответ 31.'}
  });
  const invariant='Когда мы меняем 10 единиц на 1 десяток, сумма не меняется — число остаётся тем же.';
  const storageKey='mathExam.sovietMath.tenExchange.v1';
  function stock(stage,packed){
    return {tens:Math.floor(stage.a/10)+(packed?1:0),units:stage.a%10+stage.b-(packed?10:0)};
  }
  function classify(stage,picks){
    const n=stock(stage,false).units;
    if(!Array.isArray(picks)||new Set(picks).size!==picks.length||picks.some(i=>!Number.isInteger(i)||i<0||i>=n))return 'invalid';
    if(picks.length!==10)return picks.length<10?'few':'many';
    return 'packed';
  }
  function scenario(){return {picked:[],packed:false,earned:false,opened:false,transfer:false};}
  const freshTransfer=()=>({draft:'',assisted:false,done:false,message:''});
  function connect(host,check){
    const launch=document.getElementById('ten-exchange-button');
    const panel=document.getElementById('ten-exchange-panel');
    const q=s=>panel.querySelector(s);
    const input=q('input'),model=q('[data-ten-model]'),form=q('[data-ten-form]');
    const field=q('[data-ten-state]'),units=q('[data-ten-units]'),pack=q('[data-pack]'),undo=q('[data-undo]');
    const feedback=q('[data-ten-feedback]'),next=q('[data-ten-transfer]'),answerFeedback=q('[data-ten-transfer-feedback]');
    const heading=q('h2'),tally=q('[data-ten-tally]');
    let current=null,stage,scene,all,transfer;
    const correct=value=>check(value,{answer:'55'});
    function read(){
      let r;
      try {r=JSON.parse(localStorage.getItem(storageKey))||{};}catch{r={};}
      const records={};
      for(const key of Object.keys(stages)){
        const raw=r.records?.[key]||{}, result=scenario(), picks=raw.picked;
        if(Array.isArray(picks)&&picks.length<=19&&classify(stages[key],picks)!=='invalid') result.picked=picks.slice();
        result.packed=raw.packed===true&&classify(stages[key],result.picked)==='packed';
        result.earned=result.packed||raw.earned===true;
        result.opened=raw.opened===true;
        result.transfer=result.earned&&raw.transfer===true;
        records[key]=result;
      }
      const tr=r.transfer||{},t=freshTransfer();
      t.draft=typeof tr.draft==='string'?tr.draft.slice(0,40):'';
      t.assisted=tr.assisted===true;
      t.done=tr.done===true&&correct(t.draft);
      t.message=['empty','wrong','missed','hint','correct'].includes(tr.message)?tr.message:'';
      return {records,transfer:t};
    }
    function save(){
      const stored=read();
      for(const id of Object.keys(stages)){
        if(id===current)scene.earned ||= stored.records[id].earned;
        else all.records[id]=stored.records[id];
      }
      if(stored.transfer.done){
        Object.assign(transfer,stored.transfer);
      }else transfer.assisted ||= stored.transfer.assisted;
      try{localStorage.setItem(storageKey,JSON.stringify(all));}catch{}
    }
    const labels={
      empty:'Введи свой ответ.',wrong:'Проверь, сколько из семи единиц дополняют 48 до ближайшего десятка. Потом прибавь оставшиеся.',
      missed:'Учти новый десяток. Какие единицы ушли в него, а какие остались?',
      hint:'Сначала дополни 48 до ближайшего десятка. Сколько из семи единиц ещё останется?',
      correct:'Верно. 48 + 7 = 55.'
    };
    function render(){
      panel.hidden=!scene.opened;
      launch.setAttribute('aria-expanded',String(scene.opened));
      const testing=scene.transfer;
      heading.textContent=testing?'Попробуй сам':'Собери один десяток';
      model.hidden=testing;form.hidden=!testing;
      q('[data-ten-condition]').textContent=stage.instruction;
      const amounts=stock(stage,scene.packed);
      field.dataset.tens=String(amounts.tens);field.dataset.units=String(amounts.units);
      field.textContent='Десятков: '+amounts.tens+'. Отдельных единиц: '+amounts.units+'.';
      const rods=q('[data-ten-rods]');
      rods.replaceChildren();
      for(let i=0;i<amounts.tens;i++){
        const rod=document.createElement('span');rod.textContent='10';rod.setAttribute('aria-hidden','true');
        if(scene.packed&&i===amounts.tens-1)rod.className='ten-new';
        rods.append(rod);
      }
      for(const [i,chip] of [...units.children].entries()){
        const picked=scene.picked.includes(i);
        chip.setAttribute('aria-pressed',String(picked));
        chip.hidden=scene.packed&&picked;chip.disabled=scene.packed;
      }
      q('[data-ten-picked]').textContent=scene.packed?'':('Выбрано: '+scene.picked.length);
      q('[data-ten-instruction]').hidden=scene.packed;
      pack.hidden=scene.packed;undo.hidden=!scene.packed;next.hidden=!scene.earned;
      const meaning=q('[data-ten-meaning]');meaning.hidden=!scene.packed;
      if(scene.packed){
        const start=stock(stage,false);
        meaning.textContent=stage.success+' '+start.tens+' × 10 + '+start.units+' = '+amounts.tens+' × 10 + '+amounts.units+'. '+invariant;
      }else meaning.textContent='';
      input.value=transfer.draft;input.readOnly=transfer.done;
      form.querySelector('[type=submit]').disabled=transfer.done;
      q('[data-ten-hint]').hidden=transfer.done;
      answerFeedback.textContent=testing?(labels[transfer.message]||''):'';
      const successes=Object.values(all.records).filter(record=>record.earned).length;
      tally.hidden=!successes;
      tally.textContent='Самостоятельно: '+Number(transfer.done&&!transfer.assisted)+'. С помощью: '+(successes+Number(transfer.done&&transfer.assisted))+'.';
    }
    function fill(){
      units.replaceChildren();
      for(let i=0;i<stock(stage,false).units;i++){
        const chip=document.createElement('button');chip.type='button';chip.dataset.unit=String(i);
        const added=i>=stage.a%10;
        chip.className=added?'ten-chip ten-added':'ten-chip';
        chip.setAttribute('aria-label','Единица '+(i+1)+(added?', прибавленная':', исходная'));
        units.append(chip);
      }
    }
    launch.addEventListener('click',()=>{
      scene.opened=!scene.opened;save();render();
      if(scene.opened)heading.focus();
    });
    units.addEventListener('click',event=>{
      const button=event.target.closest('[data-unit]');
      if(!button||scene.packed)return;
      const i=Number(button.dataset.unit);
      scene.picked=scene.picked.includes(i)?scene.picked.filter(n=>n!==i):[...scene.picked,i];
      feedback.textContent='';save();render();
    });
    pack.addEventListener('click',()=>{
      if(scene.packed)return;
      const result=classify(stage,scene.picked);
      if(result==='packed'){
        scene.packed=true;scene.earned=true;save();render();feedback.textContent='Готов один новый десяток.';next.focus();
      }else if(result==='few'){
        feedback.textContent='Выбрано '+scene.picked.length+'. Для пучка добавь ещё '+(10-scene.picked.length)+'.';
      }else if(result==='many'){
        feedback.textContent='Выбрано '+scene.picked.length+'. В одном десятке ровно 10. Оставь лишние единицы отдельно.';
      }
    });
    undo.addEventListener('click',()=>{scene.packed=false;scene.picked=[];save();render();feedback.textContent='Десять единиц вернулись на место. Количество сохранилось.';units.firstElementChild.focus();});
    next.addEventListener('click',()=>{if(!scene.earned)return;scene.transfer=true;save();render();input.focus();});
    q('[data-ten-model-return]').addEventListener('click',()=>{
      scene.transfer=false;save();render();heading.focus();
    });
    input.addEventListener('input',()=>{if(transfer.done)return;transfer.draft=input.value;transfer.message='';answerFeedback.textContent='';save();});
    form.addEventListener('submit',event=>{
      event.preventDefault();if(!scene.transfer||!scene.earned||transfer.done)return;
      transfer.draft=input.value;
      if(!input.value.trim())transfer.message='empty';
      else if(correct(input.value)){transfer.done=true;transfer.message='correct';}
      else{transfer.assisted=true;transfer.message=check(input.value,{answer:'45'})?'missed':'wrong';}
      save();render();(transfer.done?answerFeedback:input).focus();
    });
    q('[data-ten-hint]').addEventListener('click',()=>{
      if(transfer.done)return;transfer.assisted=true;transfer.message='hint';save();render();input.focus();
    });
    return function sync(id,mode){
      const active=mode==='learn'&&Object.hasOwn(stages,id);
      host.hidden=!active;
      if(!active){current=null;return;}
      if(current===id)return;
      current=id;stage=stages[id];all=read();scene=all.records[id];transfer=all.transfer;
      feedback.textContent='';fill();render();
    };
  }
  return Object.freeze({stages,invariant,stock,classify,connect});
});
