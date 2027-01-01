(function(){
  'use strict';
  const C=window.CATALOG, files=[];
  // GEO1 encodes two bits per activity, in the order of the original roster.
  const trainers=window.LEGACY_TRAINERS;
  const byId=new Map(trainers.map(t=>[t.t,t]));
  const units=new Map(C.map(u=>[u.id,u]));
  const id=k=>document.getElementById(k);
  const E=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  id('report-files').closest('label').insertAdjacentHTML('afterend',
    '<details><summary>Коды прогресса за 7 класс</summary>'+
    '<label for="codes">Вставьте коды GEO1, по одному на строку</label>'+
    '<textarea id="codes" rows="3" maxlength="50000" placeholder="GEO1.70.…"></textarea>'+
    '<button id="add-codes">Добавить коды</button>'+
    '<p>Код передаёт отметки без текста. Для чтения доказательств запросите файл прогресса. '+
    'Прежние отметки сохранены по правилам своего выпуска.</p></details>'+
    '<p><a href="teacher.html">Журнал 7 класса, архив и выгрузка CSV</a></p>');
  function unpack(s){
    const bytes=atob(s.replace(/-/g,'+').replace(/_/g,'/'));
    return Uint8Array.from(bytes,c=>c.charCodeAt(0));
  }
  function readCode(line){
    const code=line.match(/(?:^|\s)GEO1\.(\d{1,3})\.([\w-]+)\.([\w-]+)\s*$/);
    if(!code) throw Error('Нужен код GEO1.');
    const n=Number(code[1]);
    const bytes=unpack(code[3]);
    if(!n || n>trainers.length || bytes.length!==Math.ceil(n/4)) throw Error('Повреждены данные кода.');
    const name=new TextDecoder('utf-8',{fatal:true}).decode(unpack(code[2])).trim();
    if(!name||name.length>200) throw Error('Проверьте имя в коде.');
    const legacy={};
    for(let i=0;i<n;i++){
      const status=bytes[i>>2]>>((i&3)*2)&3;
      if(status===3) throw Error('Неизвестная отметка в коде.');
      if(status)legacy[trainers[i].t]={passed:status===2};
    }
    return {name,code:true,data:{units:{},legacy}};
  }
  function legacyText(data){
    const entries=Object.entries(data.legacy||{}).filter(([key])=>byId.has(key));
    if(!entries.length)return '';
    const passed=entries.filter(([,v])=>v.passed===true).length;
    return '<h3>Тренажёры 7 класса · зачтено '+passed+' из '+trainers.length+'</h3>'+
      entries.map(([key,v])=>{
        const t=byId.get(key),w=v.written||{};
        const status=v.passed===true?'Зачёт':v.completed?'Завершено без зачёта':'В работе';
        const row=E(t.n)+' · '+status+(v.total>0?' ('+E(v.green)+' из '+E(v.total)+')':'');
        if(!w.givens&&!w.reasons&&!w.conclusion)return '<p>'+row+'</p>';
        return '<details><summary>'+row+'</summary>'+
          [['givens','Дано'],['reasons','Ход решения'],['conclusion','Вывод']].map(([k,title])=>
            '<h4>'+title+'</h4><p class="report-note">'+E(w[k]||'Не записано')+'</p>').join('')+'</details>';
      }).join('');
  }
  function atlasText(data){
    const rows=Object.entries(data.units);
    if(!rows.length)return '';
    const table='<div class="table-wrap"><table><thead><tr><th>Тема</th><th>Разбор</th><th>Первая попытка без помощи</th><th>Письменная работа</th></tr></thead><tbody>'+
      rows.map(([key,u])=>'<tr><td>'+E(units.get(key).title)+'</td><td>'+(u.guided?'Решён':'Не окончен')+
        '<br>Цепочка: '+(u.proof?'собрана':'не окончена')+'</td><td>'+u.independent+' из '+u.attempts+
        '</td><td>'+(u.written.trim()?'Есть текст':'Нет текста')+'</td></tr>').join('')+'</tbody></table></div>';
    const details=rows.filter(([,u])=>u.written.trim()||u.observation.trim()||u.research?.observation?.trim()||u.retainedProof||u.recoveries?.length)
      .map(([key,u])=>'<details><summary>'+E(units.get(key).title)+'</summary><h3>Исследование темы</h3><p class="report-note">'+
        E(u.research?.observation||'Не записано')+'</p><h3>Прежнее свободное построение</h3><p class="report-note">'+
        E(u.observation||'Не записано')+'</p><h3>Доказательство</h3><p class="report-note">'+E(u.written||'Не записано')+'</p>'+
        (u.retainedProof?'<h3>Сохранённое прежнее доказательство</h3><p class="report-note">'+E(u.retainedProof.written)+'</p>':'')+
        (u.recoveries?.length?'<p>Сохранённых параллельных вариантов: '+u.recoveries.length+'. Полные данные доступны в исходном JSON.</p>':'')+
        '<p class="muted">Проверьте условия, основания, отсутствие круга, охват всех случаев и вывод. Текст автоматически не оценивался.</p></details>').join('');
    return table+details;
  }
  function overview(){
    const rows=new Map();
    function count(key,label,success){
      const row=rows.get(key)||{label,tried:0,needs:0};
      row.tried++;
      if(!success)row.needs++;
      rows.set(key,row);
    }
    for(const {data} of files){
      for(const [key,u] of Object.entries(data.units)){
        const unit=units.get(key);
        if(u.attempts>0)count(key,unit.grade+' класс · глава '+unit.chapter+' · '+unit.title,u.independent>0);
      }
      for(const [key,v] of Object.entries(data.legacy||{})){
        const t=byId.get(key);
        if(t)count(key,'7 класс · глава '+t.c+' · '+t.n,v.passed===true);
      }
    }
    const problems=[...rows.values()].filter(row=>row.needs).sort((a,b)=>b.needs-a.needs);
    return '<section class="panel" style="margin-top:20px"><h2>Где класс буксует</h2>'+
      '<p>Отчётов без самостоятельного решения в Атласе или без зачёта в тренажёре среди тех, кто начал работу. В Атласе учитываются только проверенные попытки. Один ученик может прислать и файл, и код. Выберите один источник, чтобы не считать работу дважды.</p>'+
      (problems.length?'<ol>'+problems.map(r=>'<li>'+E(r.label)+' — <b>'+r.needs+' из '+r.tried+'</b></li>').join('')+'</ol>':'<p>Пока нет тем для повторения по этим данным.</p>')+'</section>';
  }
  function render(){
    id('reports').innerHTML=(files.length?overview():'')+
      files.map(({name,data,code},i)=>'<section class="panel" style="margin:20px 0"><h2>Работа '+(i+1)+'</h2><p class="muted">'+
        E(name)+(code?' · код GEO1':'')+'</p>'+atlasText(data)+(legacyText(data)||(code?'<p>Нет начатых тренажёров.</p>':''))+'</section>').join('');
  }
  id('add-codes').onclick=()=>{
    const bad=[];
    id('codes').value.split(/\r?\n/).forEach((line,i)=>{
      if(!line.trim())return;
      try{
        const f=readCode(line);
        const index=files.findIndex(x=>x.code&&x.name===f.name);
        if(index<0)files.push(f);
        else files[index]=f;
      }catch{bad.push(i+1);}
    });
    id('report-error').textContent=bad.length?'Проверьте строки с кодами — '+bad.join(', '):'';
    if(!bad.length)id('codes').value='';
    render();
  };
  id('report-files').addEventListener('change',async e=>{
    id('report-error').textContent='';
    for(const f of e.target.files){
      try{
        if(f.size>8e6)throw Error('слишком большой файл');
        const raw=JSON.parse(await f.text());
        const detailed=raw?.geoReport===1&&raw.journal&&typeof raw.journal==='object'&&!Array.isArray(raw.journal);
        const d=GeoStore.validate(detailed?{version:1,units:{},legacy:raw.journal}:raw,C.map(c=>c.id));
        const name=detailed&&typeof raw.name==='string'?raw.name.slice(0,200):f.name;
        files.push({name,data:d});
      }catch(err){id('report-error').textContent='Не прочитан '+f.name+': '+err.message;}
    }
    render();e.target.value='';
  });
  id('local-report').onclick=()=>{
    const s=GeoStore.open(C.map(c=>c.id),m=>id('report-error').textContent=m);
    files.push({name:'Текущий браузер',data:s.export()});render();
  };
  id('clear-reports').onclick=()=>{
    files.length=0;id('codes').value='';id('report-error').textContent='';render();
  };
})();
