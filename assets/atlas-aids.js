/* Classroom tools. The QR encoder is bundled in the downloaded copy. */
(() => {
  'use strict';
  const origin = 'https://mathexam.space';
  const make = (tag,text) => {
    const el=document.createElement(tag);
    if (text) el.textContent=text;
    return el;
  };
  function button(label, action) {
    const b=make('button',label);
    b.type='button';
    b.onclick=action;
    return b;
  }
  async function copy(value, feedback) {
    feedback.replaceChildren();
    try {
      await navigator.clipboard.writeText(value);
      feedback.textContent='Скопировано';
    } catch {
      const text=make('textarea');
      text.rows=5;
      text.style.width='100%';
      text.value=value;
      text.readOnly=true;
      text.setAttribute('aria-label','Текст для копирования');
      feedback.append('Скопируйте выделенный текст вручную.',text);
      text.focus();
      text.select();
    }
  }
  let qrLoader;
  function encoder() {
    if (window.QR?.encode && window.QR?.svg) return Promise.resolve(window.QR);
    return qrLoader ||= new Promise((resolve,reject) => {
      const script=make('script');
      script.src='/learning/qr.js';
      script.onload=()=>resolve(window.QR);
      script.onerror=()=>{qrLoader=null;reject(new Error('QR'));};
      document.head.append(script);
    });
  }
  function panel(title) {
    const host=make('div');
    host.id='mx-presentation';
    const view=host.attachShadow({mode:'open'});
    view.append(make('style',`
      *{box-sizing:border-box}
      dialog{color-scheme:light;background:white;color:#122e42;border:1px solid #bacdc7;
        font:18px/1.45 system-ui,sans-serif;border-radius:16px;padding:clamp(15px,3vw,32px);
        width:min(640px,96vw);max-height:94vh;text-align:center}
      dialog::backdrop{background:#122e4290}
      h2{font:700 28px/1.1 Georgia,serif;margin:4px 0 16px}a{color:#115a9d;overflow-wrap:anywhere}
      button{background:#086457;color:white;cursor:pointer;border-radius:9px;border:0;padding:11px 15px;
        min-height:46px;font:600 17px/1.2 system-ui,sans-serif;margin:4px}
      button:focus-visible,a:focus-visible{outline:3px solid #b05214;outline-offset:3px}
      [data-qr]{width:min(56vh,420px,100%);margin:auto;line-height:1}
      p{margin:12px 0}
      @media print{:host{display:none}}
    `));
    const box=make('dialog');
    box.setAttribute('aria-labelledby','present-title');
    const heading=make('h2',title);
    heading.id='present-title';
    box.append(heading);
    view.append(box);
    document.body.append(host);
    box.addEventListener('close',()=>host.remove());
    box.addEventListener('click',e=>{if (e.target===box && !box.matches(':hover')) box.close();});
    return box;
  }
  async function showQR(url, label='Задание для класса') {
    const target=new URL(url);
    if (target.origin!==origin || target.username || target.password) return;
    const box=panel(label);
    const image=make('div','Готовим код…');
    image.dataset.qr='';
    const link=make('a',url);
    link.href=url;
    const help=make('p',location.protocol==='file:'?
      'QR ведёт на онлайн-версию задания на mathexam.space. Для открытия на телефоне понадобится интернет.':
      'Наведите камеру телефона на код, чтобы открыть ссылку.');
    const status=make('p');
    status.setAttribute('role','status');
    box.append(image,link,help,button('Скопировать ссылку',()=>copy(url,status)),button('Закрыть',()=>box.close()),status);
    box.showModal();
    try {
      const qr=await encoder();
      image.innerHTML=qr.svg(qr.encode(url),{label:'QR-код для перехода на MathExam',border:4});
    } catch { image.textContent='Не удалось построить код. Ссылка доступна ниже.'; }
  }
  function screen(status) {
    if (document.fullscreenElement) return document.exitFullscreen();
    const fail=()=>{status.textContent='Браузер не разрешил полный экран. Крупный режим остаётся включён.';};
    if (!document.documentElement.requestFullscreen) return fail();
    document.documentElement.requestFullscreen().catch(fail);
  }
  function lesson(trigger) {
    const box=panel('Задание классу');
    // Never forward a roster, session, search, or a private fragment.
    const known=/^#(?:two-shops|two-changes|week|ribbon-play)$/.test(location.hash) ||
      (/^\/ege-profil\/part-two\/(?:index\.html)?$/.test(location.pathname) &&
        /^#(?:lesson\/[a-z0-9-]{1,64}|task\/[a-z0-9-]{1,64}\/(?:independent|guided|practice|theory|plan))$/.test(location.hash));
    const url=origin+location.pathname+(known?location.hash:'');
    const set=make('a','Выбрать 3–5 задач для работы');
    const topic=location.pathname.startsWith('/ege-profil/')?'profile':/percent|procent/.test(location.pathname)?'percent':/fraction|drobi/.test(location.pathname)?'fractions':
      /oge-1-5|area|geometry/.test(location.pathname)?'grid':'algebra';
    set.href=origin+'/school-discovery/class-set.html?topic='+topic;
    const intro=make('p','Ссылка откроет этот тренажёр. Если числа выбираются случайно, у каждого будет свой вариант.');
    const info=make('p');
    info.setAttribute('role','status');
    box.append(set,intro,button('QR тренажёра',()=>{box.close();showQR(url,'Открыть тренажёр');}),
      button('Текст для дневника',()=>copy('Откройте тренажёр по математике. Сначала попробуйте решить задачу самостоятельно. Затем проверьте свой ответ. '+url,info)),
      button('На доску',()=>{box.close();project();}),button('Закрыть',()=>box.close()),info);
    box.showModal();
    function project() {
      if (document.getElementById('mx-projection')) return;
      const old=document.body.style.zoom;
      const bar=make('div');
      bar.id='mx-projection';
      const panel=bar.attachShadow({mode:'open'});
      const note=make('span');
      note.setAttribute('role','status');
      const exit=()=>{
        bar.remove();
        document.body.style.zoom=old;
        document.removeEventListener('keydown',keys);
        if (document.fullscreenElement) document.exitFullscreen().catch(()=>{});
        trigger.focus({preventScroll:true});
      };
      function keys(e) {if(e.key==='Escape' && !document.querySelector('#mx-presentation')) exit();}
      document.addEventListener('keydown',keys);
      panel.append(make('style',':host{display:block;position:sticky;top:0;z-index:10000;background:white;color:#122e42;text-align:center;width:100%;grid-column:1/-1}button{margin:3px;padding:8px 10px;border:1px solid #086457;border-radius:8px;background:white;color:#086457;font:600 15px system-ui;min-height:44px;cursor:pointer}'),
        button('QR на доску',()=>showQR(url,'Открыть тренажёр')),button('Полный экран',()=>screen(note)),button('Выйти',exit),note);
      document.body.prepend(bar);
      document.body.style.zoom=innerWidth>=1100?'1.4':'1.1';
      window.scrollTo(0,0);
    }
  }
  window.MathExamAids=Object.freeze({copy,showQR,screen,lesson});
})();
