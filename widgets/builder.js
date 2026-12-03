import {activities, palettes, variants, normalized} from './catalog.js';
import {mount} from './embed.js';

const form=document.querySelector('#settings');
const preview=document.querySelector('#preview');
const snippet=document.querySelector('#snippet');
const notice=document.querySelector('#notice');
for(const [id,items] of Object.entries({kind:activities,theme:palettes,variant:variants})){
  const select=form.elements[id];
  for(const [key,value] of Object.entries(items)) select.add(new Option(value.title || value,key));
}
const position=form.elements.position, anchor=form.elements.anchor;
position.addEventListener('change',()=>{
  anchor.disabled=position.value==='here';
  anchor.required=!anchor.disabled;
});
function display(){
  const raw=Object.fromEntries(new FormData(form));
  const config={...raw,...normalized(raw)};
  const slot=document.createElement('div');
  slot.hidden=true;
  slot.setAttribute('data-mx-study','');
  for(const [key,value] of Object.entries(config)) if(value)slot.dataset[key]=value;
  const script=document.createElement('script');
  script.type='module';
  script.src='/widgets/embed.js';
  snippet.value=slot.outerHTML+'\n'+script.outerHTML;
  const sample=document.createElement('p');
  sample.className='sample';
  sample.textContent=raw.position==='here'?'Предыдущий абзац урока':'Выбранный блок учебного материала';
  if(raw.position==='before')preview.replaceChildren(slot,sample);
  else preview.replaceChildren(sample,slot);
  mount(slot,true);
  document.querySelector('#direct').href=slot.querySelector('a').href;
}
form.addEventListener('submit',e=>{e.preventDefault();display();notice.textContent='Предпросмотр и код обновлены.';});
form.addEventListener('input',()=>{notice.textContent='Нажмите «Применить настройки», чтобы обновить код.';});
document.querySelector('#copy').addEventListener('click',async()=>{
  if (!form.reportValidity()) return;
  display();
  try{await navigator.clipboard.writeText(snippet.value);notice.textContent='Код скопирован.';}
  catch{snippet.focus();snippet.select();notice.textContent='Код выделен. Скопируйте его с клавиатуры.';}
});
display();
