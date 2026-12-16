/* Small in-course switcher. Only for public, standalone stereometry pages.
   Anchor changes never replace the course's own navigation or counters. */
(function(){
'use strict';
const P=window.StereoPaths;
if(!P||window.self!==window.top||document.getElementById('sg-link'))return;
const page=location.pathname.replace(/\/index\.html$/,'/');
const source=performance.getEntriesByType?.('navigation')[0]?.name;
const entry=source?new URL(source):new URL(location.href);
const recalled=P.fromGuide(page);
const entryKey=P.locationKey(entry);
const merz={
 '10-base':'reading reading sections parallel parallel parallel vectors angles perpendicular distances perpendicular angles angles perpendicular area prism prism pyramid pyramid',
 '10-advanced':'reading reading sections parallel parallel parallel reading reading angles perpendicular distances perpendicular angles angles perpendicular area reading reading prism prism pyramid pyramid pyramid',
 '11-base':'coordinates vectors vectors vectors vectors coordinates cylinder cylinder cone cone cone sphere sphere sphere sphere sphere volume volume volume area',
 '11-advanced':'coordinates vectors vectors vectors vectors coordinates cylinder cylinder cone cone cone sphere sphere sphere sphere sphere sphere volume volume volume area'
};
function related(){
  const key=P.locationKey(location);
  if(P.known.has(key))return P.known.get(key);
  if(location.hash===entry.hash&&P.known.has(entryKey))return P.known.get(entryKey);
  const h=location.hash.slice(1),m=page.match(/\/merzlyak-([\w-]+)\/$/);
  if(m&&Object.hasOwn(merz,m[1])){
    const p=h.match(/^(?:(?:list|try|lab|topic)\/|(?:merz-)?(?:ex|theory)-)?(\d+)(?:[.\/-]|$)/);
    return p&&merz[m[1]].split(' ')[+p[1]-1];
  }
  if(page==='/stereo-course/sections/'||page==='/trainers/discovery-workshop.html')return 'sections';
  if(page==='/stereo-course/literacy/')return 'reading';
  if(page==='/stereo-course/pogorelov-10-11/'){
    const n=h.match(/^pog-ex-(\d+)-/);
    return n&&['','reading','parallel','perpendicular','coordinates',null,null,'volume'][+n[1]];
  }
  if(page==='/stereo-course/'){
    if(/section/.test(h))return 'sections';
    return ['prism','pyramid','sphere','cone','cylinder','volume','area','parallel','angles','vectors','coordinates'].find(k=>h.includes(k));
  }
  if(page==='/ege-profil/space-methods/')return h.startsWith('c')?'coordinates':'vectors';
  if(page==='/ege-profil/part-two/'&&!/^task\/p2-15-|^fipi\/2027\/14$/.test(h))return;
  if(page==='/ege-profil/start/'&&!/stereo|^fipi\/2027\/3$/.test(h))return;
  if(page.startsWith('/ege-baza/')&&!/roundbody|water|lesson=box|cone|cylinder|sphere|prism|pyramid|stereo/.test(h))return;
  const tags=[['sections',/section/],['volume',/volume|water|box/],['area',/surface/],['angles',/angle|dihedral|line-plane/],['distances',/distance/],['coordinates',/coordinate/],['pyramid',/pyramid/],['prism',/prism/],['sphere',/sphere|roundbody/],['cylinder',/cylinder/],['cone',/cone/]];
  return tags.find(([,re])=>re.test(h+' '+page))?.[0];
}
const bar=document.createElement('div');
bar.id='sg-link';
bar.style.cssText='display:block;grid-column:1/-1;flex:none;box-sizing:border-box;min-width:0;width:100%;max-width:100%;';
const shadow=bar.attachShadow({mode:'open'});
const style=document.createElement('style');
style.textContent=`
:host{color-scheme:light}
*{box-sizing:border-box;min-width:0}
aside{background:#eaf4ef;border-bottom:1px solid #cbded3;color:#183a34;font:15px/1.35 system-ui,sans-serif;letter-spacing:0;text-align:left}
nav,section{max-width:1140px;margin:0 auto;padding:0 14px}
nav{display:flex;gap:12px;justify-content:space-between;align-items:center}
a,button{font:inherit;color:#075e4e;border:0;text-decoration:none;cursor:pointer;font-weight:650;display:flex;align-items:center;min-height:42px}
a:hover,button:hover{text-decoration:underline;text-underline-offset:3px}
a:focus-visible,button:focus-visible,select:focus-visible{outline:3px solid #b55324;outline-offset:1px}
button{background:none;padding:0;text-align:right}
section{padding-block:12px 18px;border-top:1px solid #cbded3}
[hidden]{display:none}
label{font-weight:650}
select{font:inherit;background:#fff;color:#143e34;border:1px solid #a7c7bd;padding:8px;min-height:43px;border-radius:9px;max-width:100%;margin:0 12px}
p{margin:6px 0}
.links{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(245px,100%),1fr));gap:8px;margin-top:12px}
.links a{display:block;background:white;border:1px solid #cbded3;padding:11px 13px;border-radius:11px}
small{display:block;color:#3c5550;font-weight:450;font-size:14px;margin-top:5px}
@media(max-width:620px){
 nav,section{padding-inline:10px}nav{gap:5px}nav a,button{font-size:14px;line-height:1.3}
 select{display:block;margin:6px 0;width:100%}
}
@media print{:host{display:none!important}}
`;
const node=(tag,text)=>{const el=document.createElement(tag);if(text)el.textContent=text;return el;};
const shell=node('aside');shell.setAttribute('aria-label','Стереометрия по темам');
const nav=node('nav'),jump=node('a'),toggle=node('button'),panel=node('section');
panel.id='sg-other';panel.hidden=true;
toggle.type='button';toggle.setAttribute('aria-controls',panel.id);
const label=node('label','Выбери тему'),select=node('select'),links=node('div');
links.className='links';
for(const [key,name] of Object.entries(P.names))select.append(new Option(name,key));
label.append(select);panel.append(label,links);nav.append(jump,toggle);shell.append(nav,panel);shadow.append(style,shell);
const marked=new URL(location.href);
let prev;
function link(text,url,task){
  const a=node('a',text);a.href=url;if(task)a.append(node('small',task));
  return a;
}
function renderChoices(){
  const k=select.value,examples=P.examples[k];
  const candidates=[...examples.books,...examples.study,...examples.exam];
  links.replaceChildren(link('Попробовать задачу →',P.home+'#'+k,'Чертёж, подсказка и проверка по теме «'+P.names[k]+'».'));
  const used=new Set([page]);
  for(const [text,url,task] of candidates){
    const route=new URL(url,location.origin).pathname;
    if(used.has(route)||route.includes('shestakov-'))continue;
    used.add(route);
    const a=link(text,url,task);
    if(recalled)a.addEventListener('click',()=>{
      if(P.known.get(url)===recalled.topic)P.remember(recalled.topic,recalled.step,url);
    });
    links.append(a);
  }
}
function expand(value){
  panel.hidden=!value;
  toggle.setAttribute('aria-expanded',String(value));
  toggle.textContent=value?'Закрыть ×':'Другие разборы ▾';
  if(value){renderChoices();select.focus({preventScroll:true});}
}
// These lessons deliberately scroll past the site navigation. Give the
// learner a second way back next to the task without covering the drawing.
function inlineReturn(){
  if(!recalled||!jump.href.includes('/#'+recalled.topic+'/'+recalled.step)||document.getElementById('sg-return'))return;
  const lesson=page==='/stereo-course/sections/'&&document.querySelector('.lesson-header .lesson-condition');
  const lab=/^\/trainers\/college-stereometry\/(polyhedra-sections|solids-of-revolution)\/$/.test(page)&&document.getElementById('research');
  if(!lesson&&!lab)return;
  const host=node('span');host.id='sg-return';
  const content=host.attachShadow({mode:'open'});
  const css=node('style',':host{display:inline-block;vertical-align:middle;margin-right:.6rem}a{display:inline-flex;align-items:center;min-height:42px;font:650 15px/1.35 system-ui;color:#075e4e;text-underline-offset:3px}@media print{:host{display:none}}');
  content.append(css,jump.cloneNode(true));
  if(lesson)lesson.after(host);else lab.prepend(host);
}
function sync(){
  if(prev===location.href){inlineReturn();return;}
  prev=location.href;
  const k=related();
  const relevant=page.startsWith('/stereo-course/')||page.startsWith('/trainers/college-stereometry/')||
    page.startsWith('/ege-profil/trainers/stereo')||page.startsWith('/ege-profil/atanasyan-10-11/')||
    page==='/ege-profil/space-methods/'||page==='/trainers/discovery-workshop.html';
  if(!relevant&&!k){bar.remove();return;}
  if(!bar.isConnected){
    // The course's skip link must remain the first tab stop.
    const skip=document.querySelector('body > a.skip,body > a.skip-link');
    if(skip)skip.after(bar);else document.body.prepend(bar);
  }
  select.value=k||recalled?.topic||'reading';
  const returning=recalled&&(P.known.get(P.locationKey(marked))===recalled.topic||P.known.get(entryKey)===recalled.topic||
    recalled.url.split('#')[0]===page&&(!marked.hash||marked.hash==='#research'));
  jump.href=P.home+(returning?'#'+recalled.topic+'/'+recalled.step:k?'#'+k:'');
  jump.textContent=returning?'← К моей задаче':k?'Проверить себя · '+P.names[k]:'Стереометрия по темам';
  jump.title=returning?P.names[recalled.topic]+' · задача '+(recalled.step+1):'Открыть задачу с самопроверкой';
  expand(false);
  if(returning)inlineReturn();
}
select.addEventListener('change',renderChoices);
toggle.addEventListener('click',()=>expand(panel.hidden));
shadow.addEventListener('keydown',e=>{if(e.key==='Escape'){expand(false);toggle.focus();}});
window.addEventListener('hashchange',sync);
window.addEventListener('popstate',sync);
// Some textbook engines use replaceState. Observe the address after their handlers,
// without replacing history methods or subscribing to every scene redraw.
document.addEventListener('click',()=>setTimeout(sync,0));
document.addEventListener('change',()=>setTimeout(sync,0));
sync();
})();
