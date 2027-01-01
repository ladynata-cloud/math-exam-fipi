/* Only a public route goes into a classroom QR. Never copy a room, draft or learner parameter. */
(() => {
  const url = new URL(location.href);
  const active = window.self === window.top && (url.searchParams.get('mode') === 'class' || url.searchParams.get('clean') === '1');
  // Previously issued /path/index.html?mode=class QR codes open the original
  // experiment. New class links use the directory URL for the ordinary lesson.
  const classPath = path => path === '/ege-baza/path/index.html' ? '/ege-baza/path/' : path;
  function link(target) {
    const page = new URL(target || location.href, location.href);
    const clean = new URL(classPath(page.pathname), 'https://mathexam.space');
    clean.searchParams.set('mode', 'class');
    if (page.pathname === "/ege-baza/proportions/") {
      const mode=page.searchParams.get("exercise"), pair=page.searchParams.get("pair");
      if (["blind","audit","pairs"].includes(mode)) clean.searchParams.set("exercise",mode);
      for (const field of ['set','item']) if (/^\d$/.test(page.searchParams.get(field))) clean.searchParams.set(field,page.searchParams.get(field));
      if (/^[1-5]$/.test(pair)) clean.searchParams.set("pair",pair);
    }
    if (/^#(lesson=[a-z0-9-]+|task\?pos=\d{1,2}|[a-z0-9-]+)$/.test(page.hash)) clean.hash = page.hash;
    return clean.href;
  }
  function share(target) {
    const href = link(target);
    const dialog = document.createElement('dialog');
    dialog.style.cssText='border:none;padding:20px;border-radius:18px;color:#143f36;width:min(370px,94vw);text-align:center';
    dialog.innerHTML='<form method="dialog"><button>Закрыть</button></form><h2>Выдать классу</h2>'+
      QR.svg(QR.encode(href),{label:'Ссылка на задание для класса'})+
      '<a style="display:block;overflow-wrap:anywhere;font-size:15px"></a><button type="button" style="margin:14px 0">Скопировать ссылку</button><p role="status"></p>';
    const a=dialog.querySelector('a');
    a.href=a.textContent=href;
    dialog.querySelector('[type=button]').onclick=async()=>{
      try { await navigator.clipboard.writeText(href);dialog.querySelector('p').textContent='Ссылка скопирована'; }
      catch { getSelection().selectAllChildren(a);dialog.querySelector('p').textContent='Скопируйте выделенную ссылку'; }
    };
    dialog.onclose = () => dialog.remove();
    document.body.append(dialog);
    dialog.showModal();
  }
  function prepare(main) {
    for (const a of main.querySelectorAll('a[href]')) {
      const target=new URL(a.href);
      if (target.origin!==location.origin || a.getAttribute('href').startsWith('#')) continue;
      if (!/^\/ege-baza\/(discovery|diagnostics|contrast-7|proportions|kim|path)\//.test(target.pathname)) continue;
      if (target.searchParams.get('mode')==='match') target.searchParams.set('exercise','match');
      target.pathname = classPath(target.pathname);
      target.searchParams.set('mode','class');
      a.href=target.href;
    }
  }
  window.EgeClassroom={active,share,link,prepare};
  if (!active) return;
  const style=document.createElement('style');
  style.textContent=`.assistant-launcher,#mx-site-return,#maxexam-public-assistant,#mathexam-home-navigation,body>header,body>footer,.base-support,.base-teachers,.workspace>footer,.download-panel,.journey-lesson-nav,.task-first-options,.task-first-note,[data-ege-book],.path-extra-nav,[data-bridges]{display:none!important}
    #classTools{display:flex;justify-content:center;flex-wrap:wrap;gap:10px;margin:12px auto}
    #classTools button{font:600 16px system-ui;padding:10px 15px;background:#134d41;color:white;border:0;border-radius:12px;cursor:pointer}
    body.projector main{font-size:1.25em;zoom:1.2}
    @media(max-width:640px){body.projector main{zoom:1;font-size:1.1em;overflow-wrap:anywhere}}
    body.projector #classTools button[aria-pressed=true]{background:#efc768;color:#143f36}`;
  document.head.append(style);
  const bar=document.createElement('div');
  bar.id='classTools';
  bar.innerHTML='<button type="button" aria-pressed="false">Крупнее</button><button type="button">Выдать классу / QR</button>';
  bar.firstChild.onclick=()=>bar.firstChild.setAttribute('aria-pressed',String(document.body.classList.toggle('projector')));
  bar.lastChild.onclick=()=>share();
  document.body.prepend(bar);
})();
