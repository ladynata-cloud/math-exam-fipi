(() => {
  'use strict';
  const get = id => document.getElementById(id);
  const slider=get('root');
  slider.oninput=()=>{
    const x=Number(slider.value);
    get('formula').textContent=('x = '+x+'   ·   3x − 6 = '+(3*x-6)).replaceAll('-','−');
  };
  get('copy').onclick=async()=>{
    try{
      await navigator.clipboard.writeText(get('prompt').value);
      get('copied').textContent='Запрос скопирован.';
    }catch{
      get('prompt').focus();
      get('prompt').select();
      get('copied').textContent='Текст выделен. Нажмите «Копировать».';
    }
  };
  function openLesson(){
    const target=document.getElementById(location.hash.slice(1));
    if(target?.matches('details.lesson'))target.open=true;
  }
  addEventListener('hashchange',openLesson);
  openLesson();

  function share(config){
    if(!get('distribute'))return;
    const {title,limit,negative,board,question}=config;
    const bytes=new TextEncoder().encode(JSON.stringify([1,title,limit,negative,board,question]));
    const cfg=btoa(String.fromCharCode(...bytes)).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'');
    const url='https://mathexam.space/pedagogam/web-coding/equation.html?cfg='+cfg;
    get('lesson-url').value=url;
    get('student-link').href=url;
    const code=window.QR?.encode(url);
    get('lesson-qr').innerHTML=code ? QR.svg(code,{border:4,label:'Открыть настроенный урок'}) : '';
    get('link-state').textContent=code?'':'QR-код недоступен. Поделитесь ссылкой.';
    get('distribute').hidden=false;
    get('copy-link').onclick=async()=>{
      try {await navigator.clipboard.writeText(url);get('link-state').textContent='Ссылка скопирована.';}
      catch {get('lesson-url').select();get('link-state').textContent='Скопируйте выделенный адрес.';}
    };
  }
  async function source(){
    const packed=get('packed');
    if(packed)return JSON.parse(packed.textContent);
    const response=await fetch('equation.html');
    if(!response.ok)throw Error('missing template');
    return response.text();
  }
  source().then(template=>{
    const marker='<script type="application/json" id="config">';
    const start=template.indexOf(marker)+marker.length;
    const end=template.indexOf('</script>',start);
    if(start<marker.length || end<start)throw Error('missing config');
    const defaults=JSON.parse(template.slice(start,end));
    const form=get('settings'), save=get('save');
    let url;
    function apply(){
      const config={...defaults,title:get('name').value.trim(),limit:Number(get('limit').value),
        negative:get('negative').checked,board:get('board').checked,question:get('question').value.trim()};
      // Never parse an entered question as HTML or executable code.
      const data=JSON.stringify(config,null,2).replaceAll('<','\\u003c');
      const html=template.slice(0,start)+data+template.slice(end);
      const blob=new Blob([html],{type:'text/html;charset=utf-8'});
      if(url)URL.revokeObjectURL(url);
      url=URL.createObjectURL(blob);
      save.href=url;
      get('view').srcdoc=html;
      share(config);
    }
    form.addEventListener('input',e=>{
      e.target.setCustomValidity('');
      save.removeAttribute('href');
      if(get('distribute'))get('distribute').hidden=true;
      save.setAttribute('aria-disabled','true');
      get('note').textContent='Нажмите «Применить и проверить», чтобы сохранить изменения в файле.';
    });
    form.onsubmit=e=>{
      e.preventDefault();
      for(const id of ['name','question']){
        if(!get(id).value.trim()){
          get(id).setCustomValidity('Введите текст.');
          get(id).reportValidity();
          return;
        }
      }
      apply();
      save.removeAttribute('aria-disabled');
      get('note').textContent='Готово. Испытайте задание и сохраните свой файл urok.html.';
      if(innerWidth<=860)get('view').parentElement.scrollIntoView({block:'start'});
    };
    apply();get('editor').hidden=false;
  }).catch(()=>{ get('unavailable').hidden=false; });
})();
