import {activities, normalized} from './catalog.js';

const frames = new WeakMap();
window.addEventListener('message', event => {
  if (event.origin !== location.origin || !event.data || event.data.type !== 'mx-widget-height') return;
  const frame = event.source && frames.get(event.source);
  const height = event.data.height;
  if (frame && Number.isFinite(height) && height >= 40 && height <= 20000) frame.style.height = Math.ceil(height) + 'px';
});

export function eligible(config, path=location.pathname, day=new Date().getDay()) {
  if (config.path && config.path!==path) return false;
  const weekend=day===0 || day===6;
  return !(config.days==='week' && weekend || config.days==='weekend' && !weekend);
}

export function mount(slot, preview=false) {
  const d=slot.dataset, config=normalized(d);
  if (slot.hasAttribute('data-mounted') || (!preview && !eligible(d))) return;
  slot.setAttribute('data-mounted','');
  const label=config.title || activities[config.kind].title;
  const href=new URL('/widgets/play.html',location.origin);
  for (const key of ['kind','variant','theme']) href.searchParams.set(key,config[key]);
  const fallback=document.createElement('a');
  fallback.href=href.pathname+href.search;
  fallback.textContent='Открыть в отдельной вкладке';
  fallback.target='_blank';
  fallback.rel='noopener noreferrer';
  const details=document.createElement('details');
  const summary=document.createElement('summary');
  summary.textContent=label;
  details.append(summary);
  const holder=document.createElement('div');
  details.append(holder,fallback);
  slot.replaceChildren(details);
  const anchor=d.anchor && document.getElementById(d.anchor);
  if (!preview && anchor && !anchor.contains(slot) && !slot.contains(anchor)) {
    if (d.position==='before') anchor.before(slot);
    if (d.position==='after') anchor.after(slot);
  }
  slot.style.maxWidth=d.width==='narrow'?'36rem':'52rem';
  slot.style.margin='1rem 0';
  if (d.align==='center') slot.style.marginInline='auto';
  summary.style.cssText='cursor:pointer;font:600 1.06rem/1.45 system-ui;padding:.7rem 0;text-decoration:underline;text-underline-offset:.2em';
  function load() {
    if (holder.firstChild) return;
    const frame=document.createElement('iframe');
    frame.title=label;
    frame.src=href.href;
    frame.referrerPolicy='no-referrer';
    frame.loading='lazy';
    frame.style.cssText='display:block;width:100%;height:28rem;border:0;margin:.5rem 0';
    holder.append(frame);
    frames.set(frame.contentWindow,frame);
  }
  details.addEventListener('toggle',()=>{if(details.open)load();});
  if (d.show==='inline') {details.open=true;load();}
  slot.hidden=false;
}

document.querySelectorAll('[data-mx-study]').forEach(slot=>mount(slot));
