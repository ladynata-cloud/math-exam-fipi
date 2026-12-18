// Short, ungraded experiment at the course entrance and optional scratch work.
(function () {
'use strict';
const L=globalThis.P5Lab;
if (!L) return;
function experiment(host) {
  const found=new Set();
  let tens=null;
  host.classList.add('p5-digits');
  host.setAttribute('aria-label','Перебор двузначных чисел');
  host.innerHTML='<div class="p5-kicker">Опыт · Перебор</div>'+
    '<h2>Сколько чисел получится?</h2>'+
    '<p>Составь все двузначные числа из цифр 0, 3 и 7. Внутри числа цифры не повторяются.</p>'+
    '<div class="p5-digit-line"><div class="p5-keys">'+[0,3,7].map(n=>
      '<button type="button" data-digit="'+n+'" aria-label="Цифра '+n+'">'+n+'</button>').join('')+'</div>'+
    '<div class="p5-slots" aria-hidden="true"><span>·</span><span>·</span></div></div>'+
    '<div class="p5-found" aria-label="Найденные числа"></div>'+
    '<div role="status" class="p5-response">Выбери цифру десятков.</div>'+
    '<div class="p5-foot"><button type="button" class="text-button" data-again>Сначала</button>'+
    '<a href="#lab/p06">К задачам на перебор →</a></div>';
  const slots=host.querySelectorAll('.p5-slots span'), message=host.querySelector('[role=status]');
  const keys=[...host.querySelectorAll('[data-digit]')];
  function draw(text,number) {
    slots[0].textContent=tens ?? (number?Math.floor(number/10):'·');
    slots[1].textContent=number?number%10:'·';
    host.querySelector('.p5-slots').classList.toggle('p5-complete',!!number);
    for (const k of keys) k.setAttribute('aria-pressed',String(Number(k.dataset.digit)===tens));
    host.querySelector('.p5-found').innerHTML=[...found].sort((a,b)=>a-b).map(n=>'<b>'+n+'</b>').join('');
    message.textContent=text;
  }
  for (const k of keys) k.onclick=()=>{
    const n=Number(k.dataset.digit);
    if (tens===null) {
      if (!n) return draw('Если начать с нуля, останутся только единицы. Выбери другую цифру.');
      tens=n;
      return draw('В десятках '+tens+'. Выбери единицы.');
    }
    if (n===tens) return draw('В числе '+(11*n)+' цифра повторилась. Выбери другие единицы.');
    const number=tens*10+n;
    tens=null;
    if (found.has(number)) return draw('Число '+number+' уже есть. Попробуй другую пару.',number);
    found.add(number);
    if (found.size===4) return draw('Получилось четыре! Десятки выбираем двумя способами, к каждому подходят две цифры единиц.',number);
    const missing=[3,7].find(d=>[...found].filter(v=>Math.floor(v/10)===d).length<2);
    draw('Есть '+number+'. '+(found.size<2?'Начни следующее число.':'Проверь, всё ли нашлось с цифрой '+missing+' в десятках.'),number);
  };
  host.querySelector('[data-again]').onclick=()=>{found.clear();tens=null;draw('Выбери цифру десятков.');keys[0].focus();};
}
function square(host,marks,save) {
  const lines=[[3,4,5],[1,4,7],[0,4,8],[6,4,2]];
  const labels=['Средняя строка','Средний столбец','Диагональ ↘','Диагональ ↗'];
  const colors=['#04745c','#bd4c24','#45419c','#9e6200'];
  const pos=n=>[32+n%3*50,32+Math.floor(n/3)*50];
  host.innerHTML='<p>Проводи линии по одной. Проследи, какие клетки встречаются повторно.</p><div class="p5-square">'+
    '<svg viewBox="0 0 164 164" role="img" aria-label="Квадрат три на три с иксом в центре">'+
    Array.from({length:9},(_,n)=>'<rect x="'+(pos(n)[0]-23)+'" y="'+(pos(n)[1]-23)+'" width="46" height="46" rx="6" fill="#fff" stroke="#a7b9b2"/>').join('')+
    lines.map(([a,,b],i)=>'<path data-stroke="'+i+'" d="M'+pos(a).join(' ')+' L'+pos(b).join(' ')+'" stroke="'+colors[i]+'" stroke-width="5" stroke-linecap="round"/>').join('')+
    '<circle cx="82" cy="82" r="13" fill="#fff7dc"/><text x="82" y="89" text-anchor="middle" fill="#273e38" font-size="24" font-style="italic">x</text></svg><div>'+
    labels.map((label,i)=>'<button type="button" class="quiet" data-toggle="'+i+'" style="--stroke:'+colors[i]+'">'+label+'</button>').join('')+'</div></div>';
  host.querySelectorAll('[data-toggle]').forEach((button,i)=>{
    const redraw=()=>{
      button.setAttribute('aria-pressed',String(marks[i]===1));
      host.querySelector('[data-stroke="'+i+'"]').setAttribute('visibility',marks[i]===1?'visible':'hidden');
    };
    redraw();
    button.onclick=()=>{marks[i]=marks[i]?0:1;redraw();save(marks.join(''));};
  });
}
function truth(host,boxes,marks,save) {
  const labels=['?','Да','Нет'];
  host.innerHTML='<p>Представь, что ключ в первом ящике. Для каждой записки отметь, правдива ли она. Затем проверь другие ящики.</p>'+
    '<table><caption>Записки при разных положениях ключа</caption><thead><tr><th scope="col">Ключ</th>'+
    [1,2,3].map(n=>'<th scope="col">№ '+n+'</th>').join('')+'<th scope="col">Верны</th></tr></thead><tbody>'+
    boxes.map((n,i)=>'<tr><th scope="row">В № '+n+'</th>'+[0,1,2].map(j=>'<td><button type="button" class="quiet" data-cell="'+(3*i+j)+'"></button></td>').join('')+
      '<td data-sum="'+i+'"></td></tr>').join('')+'</tbody></table>'+
    '<p class="small">Нажатие меняет отметку по кругу · ? → Да → Нет. Таблица считает твои отметки, проверку сделай сам.</p>';
  const buttons=host.querySelectorAll('[data-cell]');
  function redraw() {
    buttons.forEach((btn,i)=>{
      btn.textContent=labels[marks[i]];
      btn.dataset.mark=marks[i];
      btn.setAttribute('aria-label','Ящик '+boxes[Math.floor(i/3)]+', записка '+(i%3+1)+', '+labels[marks[i]]);
    });
    host.querySelectorAll('[data-sum]').forEach((cell,i)=>{
      const row=marks.slice(i*3,i*3+3);
      cell.textContent=row.includes(0)?'…':row.filter(x=>x===1).length;
    });
  }
  buttons.forEach((b,i)=>b.onclick=()=>{marks[i]=(marks[i]+1)%3;redraw();save(marks.join(''));});
  redraw();
}
function mountIdea(host,board,scratch,save) {
  const marks=Array.from({length:9},(_,i)=>Number(scratch?.[i])||0);
  if (board.kind==='truth') truth(host,board.boxes,marks,save);
  if (board.kind==='square') square(host,marks,save);
}
function digitPad(field, digits) {
  const panel=document.createElement('div');
  panel.className='p5-keypad';
  panel.innerHTML='<p class="small">Собирай числа парами цифр или пиши в поле.</p>'+
    [...digits].sort((a,b)=>a-b).map(n=>'<button type="button" class="quiet" data-key="'+n+'">'+n+'</button>').join('')+
    '<button type="button" class="quiet" data-undo>Стереть цифру</button>';
  field.closest('label').after(panel);
  function write(text) {
    if (text.length>field.maxLength) return;
    field.value=text;
    field.dispatchEvent(new Event('input',{bubbles:true}));
  }
  panel.querySelectorAll('[data-key]').forEach(button=>button.onclick=()=>{
    const v=field.value.trim();
    write(v+(/\d\d$/.test(v)?' ':'')+button.dataset.key);
  });
  panel.querySelector('[data-undo]').onclick=()=>write(field.value.trim().slice(0,-1).trim());
}
Object.assign(L,{experiment,mountIdea,digitPad});
})();
