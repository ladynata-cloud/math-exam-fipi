// In-memory, vector-based scratch paper. Export only the committed ink, never
// the keyboard cursor, an unfinished segment, or a screenshot of the page.
const W = 576, H = 384, cell = 24;
const colors = ['#172e40', '#00665f', '#b24716'];
const names = ['Тёмно-синий', 'Зелёный', 'Оранжевый'];
const paths = {
  pen:'M4 15 15.7 3.3a2.1 2.1 0 0 1 3 0l2 2a2.1 2.1 0 0 1 0 3L9 20l-6 1zM14 5l5 5M4 15l5 5',
  line:'M6 18 18 6M7 19a2 2 0 1 1-4 0 2 2 0 1 1 4 0M21 5a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
  undo:'M9 5 3 11l6 6M4 11h9q7 0 7 8',
  redo:'M15 5l6 6-6 6M20 11h-9q-7 0-7 8',
  clear:'M5 7h14M10 4h4M7 7l1 13h8l1-13M11 10v7M14 10v7',
  down:'M12 3v12M7 10l5 5 5-5M4 15v5h16v-5',
  check:'M5 12l5 5 9-10'
};
const icon = name => `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="${paths[name]}"/></svg>`;
const clamp = (v,limit) => Math.max(4, Math.min(limit-4,v));
const distance = ([a,b],[c,d]) => Math.hypot(a-c,b-d);
let instance = 0;

function sheet(canvas, strokes) {
  const pen = canvas.getContext('2d'), scale = canvas.width/W;
  pen.setTransform(scale,0,0,scale,0,0);
  pen.fillStyle = '#fffefa';
  pen.fillRect(0,0,W,H);
  pen.lineWidth = 1/scale;
  for (const major of [false,true]) {
    pen.strokeStyle = major ? '#c8ddda' : '#e0ece9';
    pen.beginPath();
    for(let x=cell; x<W; x+=cell) if((x%(cell*4)===0)===major) {
      pen.moveTo(x+.5/scale,0); pen.lineTo(x+.5/scale,H);
    }
    for(let y=cell; y<H; y+=cell) if((y%(cell*4)===0)===major) {
      pen.moveTo(0,y+.5/scale); pen.lineTo(W,y+.5/scale);
    }
    pen.stroke();
  }
  for (const stroke of strokes) ink(pen,stroke);
  return pen;
}
function ink(pen,stroke) {
  const {points,color} = stroke;
  pen.lineJoin='round';
  pen.lineCap='round';
  pen.strokeStyle = pen.fillStyle = color;
  pen.lineWidth = 2.85;
  pen.beginPath();
  if (points.length===1) {
    pen.arc(...points[0],2,0,Math.PI*2);
    pen.fill();
  } else {
    pen.moveTo(...points[0]);
    for(let i=1;i<points.length;i++) pen.lineTo(...points[i]);
    pen.stroke();
  }
}
function marker(pen,[x,y],anchor) {
  pen.save();
  pen.beginPath();
  pen.strokeStyle = '#00665f';
  pen.fillStyle = '#fffefa';
  pen.lineWidth = 2;
  pen.arc(x,y,6,0,Math.PI*2);
  pen.fill();
  if(!anchor) {
    pen.moveTo(x-11,y); pen.lineTo(x+11,y);
    pen.moveTo(x,y-11); pen.lineTo(x,y+11);
  }
  pen.stroke();
  pen.restore();
}
function exportPng(strokes,compact) {
  if (!strokes.length) return '';
  const canvas=document.createElement('canvas');
  // Multiples of 24 keep the paper aligned at every resolution. Re-render
  // vector strokes at each size to avoid cutting off the edges or blurring.
  for (const width of compact ? [864,576,432,336,264,192,144] : [1152]) {
    canvas.width=width;
    canvas.height=width*H/W;
    sheet(canvas,strokes);
    const png=canvas.toDataURL('image/png');
    if (png.startsWith('data:image/png;base64,') && (!compact || png.length<=160000)) return png;
  }
  return '';
}

export function mountSketch(root) {
  const hintId='sk-note-'+(++instance);
  const area=document.createElement('details');
  area.className='sk-sheet';
  area.innerHTML=`<summary>Сделать набросок</summary>
    <div class="sk-tools">
      <div class="sk-modes" role="group" aria-label="Инструмент">
        <button type="button" data-sk-mode="pen" aria-pressed="true">${icon('pen')}Карандаш</button>
        <button type="button" data-sk-mode="line" aria-pressed="false">${icon('line')}Отрезок</button>
      </div>
      <div class="sk-inks" role="group" aria-label="Цвет линии">
        ${names.map((s,i)=>`<button type="button" aria-label="${s}" title="${s}" data-sk-color="${i}" aria-pressed="${i===0}"><span>${icon('check')}</span></button>`).join('')}
      </div>
    </div>
    <canvas class="sk-paper" width="1" height="1" tabindex="0" role="application" aria-label="Лист в клетку. Стрелки перемещают курсор, Enter начинает и завершает линию, Escape отменяет её." aria-describedby="${hintId}">Можно описать рисунок в поле решения.</canvas>
    <div class="sk-row">
      <button type="button" data-sk-undo aria-label="Отменить" title="Отменить" aria-keyshortcuts="Control+z Meta+z" disabled>${icon('undo')}<span>Отменить</span></button>
      <button type="button" data-sk-redo aria-label="Вернуть" title="Вернуть" aria-keyshortcuts="Control+y Control+Shift+z Meta+Shift+z" disabled>${icon('redo')}<span>Вернуть</span></button>
      <button type="button" data-sk-clear aria-label="Очистить лист" title="Очистить лист" disabled>${icon('clear')}<span>Очистить</span></button>
      <button type="button" data-sk-down title="Скачать рисунок в формате PNG" disabled>${icon('down')}Скачать PNG</button>
    </div>
    <div class="sk-hint" id="${hintId}"></div>
    <div class="sk-announcement" role="status" aria-atomic="true"></div>`;
  root.replaceChildren(area);
  const q=selector=>area.querySelector(selector);
  const canvas=q('canvas'), hint=q('.sk-hint'), status=q('.sk-announcement');
  const undo=q('[data-sk-undo]'), redo=q('[data-sk-redo]'), clear=q('[data-sk-clear]'), down=q('[data-sk-down]');
  const modes=[...area.querySelectorAll('[data-sk-mode]')], inks=[...area.querySelectorAll('[data-sk-color]')];
  const history=[];
  let index=0, strokes=[], cache='', frame=0;
  let tool='pen', color=colors[0], pending=null, pointer=null;
  let cursor=[W/2,H/2], keyboard=false;

  function paint() {
    frame=0;
    if(!area.open) return;
    if(canvas.width!==W*2) {
      canvas.width=W*2;
      canvas.height=H*2;
    }
    const ctx = sheet(canvas,strokes);
    if(pending) {
      ctx.save();
      if(tool==='line') ctx.setLineDash([9,7]);
      ink(ctx,pending);
      ctx.restore();
      if(tool==='line') marker(ctx,pending.points[0],true);
    }
    if(keyboard) marker(ctx,cursor,false);
  }
  function draw() {
    if(!frame) frame=requestAnimationFrame(paint);
  }
  function update() {
    undo.disabled=!pending && !index;
    redo.disabled=!!pending || index===history.length;
    down.disabled=!strokes.length;
    clear.disabled=!pending && !strokes.length;
    hint.textContent=keyboard
      ? 'Стрелки перемещают курсор. С Shift шаг короче. Enter начинает и завершает линию, Esc отменяет.'
      : tool==='line'
        ? (pending?'Отметь второй конец. Для отмены нажми Esc или стрелку назад.':'Отметь два конца отрезка или протяни линию.')
        : 'Рисуй пером, пальцем или мышью. Черновик включает законченные линии.';
    draw();
  }
  function cancel() {
    const id=pointer?.id;
    pointer=null;
    pending=null;
    if(id!==undefined && canvas.hasPointerCapture(id)) canvas.releasePointerCapture(id);
  }
  function changed(message) {
    // A null command clears the page. It is undoable, like any other edit.
    let start=index;
    while(start>0 && history[start-1]!==null) start--;
    strokes=history.slice(start,index);
    cache='';
    status.textContent=message;
    update();
    root.dispatchEvent(new CustomEvent('sketchchange',{bubbles:true}));
  }
  function commit(stroke) {
    cancel();
    history.length=index;
    history.push(stroke);
    index++;
    changed(stroke?'Линия добавлена.':'Лист очищен. Можно отменить очистку.');
  }
  function step(delta) {
    if (pending) {
      cancel(); update(); status.textContent='Незавершённая линия отменена.';
    } else if (index+delta>=0 && index+delta<=history.length) {
      index+=delta;
      changed(delta<0?'Последнее действие отменено.':'Действие повторено.');
    }
  }
  function begin(point) {
    pending={color,points:[point]};
    update();
  }
  function extend(point) {
    const pts=pending.points;
    if (tool==='line') pts[1]=point;
    else if (distance(pts[pts.length-1],point)>.45) pts.push(point);
    draw();
  }
  function finish() {
    if(tool==='line' && (pending.points.length<2 || distance(...pending.points)<1)) {
      cancel(); update();
    } else commit(pending);
  }
  function at(e) {
    const rect=canvas.getBoundingClientRect();
    return [clamp(W*(e.clientX-rect.left)/rect.width,W),clamp(H*(e.clientY-rect.top)/rect.height,H)];
  }
  canvas.addEventListener('pointerdown',e=>{
    if(pointer || e.button!==0 || !e.isPrimary) return;
    e.preventDefault();
    if(keyboard && tool==='pen') cancel();
    canvas.focus({preventScroll:true});
    keyboard=false;
    const point=at(e);
    const second=!!pending;
    pointer={id:e.pointerId, x:e.clientX, y:e.clientY, second};
    canvas.setPointerCapture(e.pointerId);
    cursor=point;
    if(second) {extend(point); update();}
    else begin(point);
  });
  canvas.addEventListener('pointermove',e=>{
    if(!pointer) {
      if(pending && !keyboard && tool==='line' && e.pointerType==='mouse') extend(at(e));
      return;
    }
    if(pointer.id!==e.pointerId) return;
    if(tool==='pen' && typeof e.getCoalescedEvents==='function') {
      for(const sample of e.getCoalescedEvents()) extend(at(sample));
    }
    cursor=at(e);
    extend(cursor);
  });
  canvas.addEventListener('pointerleave',()=>{
    if(pending && !pointer && !keyboard && tool==='line') {
      pending.points.length=1;
      draw();
    }
  });
  canvas.addEventListener('pointerup',e=>{
    if(pointer?.id!==e.pointerId) return;
    const {x,y,second}=pointer;
    pointer=null;
    cursor=at(e);
    if(tool==='line' && !second && Math.hypot(e.clientX-x,e.clientY-y)<4) {
      pending.points.length=1;
      cursor=pending.points[0];
      update();
      return;
    }
    extend(cursor);
    finish();
  });
  function interrupted(e) {
    if(pointer?.id===e.pointerId) {cancel();update();}
  }
  canvas.addEventListener('pointercancel',interrupted);
  canvas.addEventListener('lostpointercapture',interrupted);
  canvas.addEventListener('focus',()=>{
    keyboard=canvas.matches(':focus-visible');
    update();
  });
  canvas.addEventListener('blur',()=>{
    if(!keyboard) return;
    keyboard=false;
    if(!pointer) cancel();
    update();
  });
  const directions = {ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]};
  area.addEventListener('keydown',e=>{
    if(!area.open) return;
    if(e.key==='Escape' && pending) {
      e.preventDefault(); e.stopPropagation();
      step(-1);
      return;
    }
    if(e.ctrlKey || e.metaKey) {
      if(e.code==='KeyZ' || e.code==='KeyY') {
        e.preventDefault(); e.stopPropagation();
        step(e.code==='KeyY' || e.shiftKey ? 1 : -1);
      }
      return;
    }
    if(e.target!==canvas || pointer || e.altKey) return;
    const direction=directions[e.key];
    if(!direction && e.key!=='Enter' && e.key!==' ') return;
    e.preventDefault();
    e.stopPropagation();
    keyboard=true;
    if(direction) {
      const d=e.shiftKey ? cell/4 : cell;
      cursor=cursor.map((v,i)=>clamp(v+d*direction[i],i?H:W));
      if(pending) extend(cursor);
      status.textContent='По горизонтали '+Math.round(cursor[0])+', по вертикали '+Math.round(cursor[1])+'.';
      draw();
    } else if(!e.repeat) {
      if(!pending) {
        begin(cursor);
        status.textContent='Начало линии отмечено.';
      } else {
        extend(cursor);
        finish();
      }
    }
  });
  modes.forEach(b=>b.onclick=()=>{
    cancel();
    tool=b.dataset.skMode;
    modes.forEach(btn=>btn.setAttribute('aria-pressed',String(btn===b)));
    update();
  });
  inks.forEach((b,i)=>b.onclick=()=>{
    cancel();
    color=colors[i];
    inks.forEach(btn=>btn.setAttribute('aria-pressed',String(btn===b)));
    update();
  });
  undo.onclick=()=>step(-1);
  redo.onclick=()=>step(1);
  clear.onclick=()=>{
    cancel();
    if(strokes.length) commit(null);
    else update();
  };
  down.onclick=()=>{
    const png=exportPng(strokes,false);
    if(!png) return;
    const a=document.createElement('a');
    a.href=png;
    a.download='MathExam-набросок.png';
    a.click();
  };
  area.addEventListener('toggle',()=>{
    if(!area.open) {
      cancel(); keyboard=false;
      // Cached pages retain the small vector history, not a full bitmap.
      canvas.width=canvas.height=1;
    }
    update();
  });
  // Only completed lines are serialised. A restored line is still editable via Undo.
  area.readInk=()=>strokes;
  area.restoreInk=items=>{
    if(!Array.isArray(items)||!items.every(s=>s&&colors.includes(s.color)&&Array.isArray(s.points)&&s.points.length&&
        s.points.every(pair=>Array.isArray(pair)&&pair.length===2&&pair.every((v,i)=>Number.isFinite(v)&&v>=0&&v<=(i?H:W)))))return;
    for(const line of items)history.push(line);
    index=history.length;
    strokes=items.slice();
    area.open=true;
    update();
  };
  return {
    // A parent-confirmed new attempt starts a genuinely empty drawing.
    // The sheet's own "clear" control, by contrast, is undoable.
    clear() {
      const altered=strokes.length>0;
      cancel();
      history.length=0;
      index=0;
      strokes=[];
      cache='';
      cursor=[W/2,H/2];
      update();
      if(altered) {
        status.textContent='Новый лист.';
        root.dispatchEvent(new CustomEvent('sketchchange',{bubbles:true}));
      }
    },
    snapshot() {
      if(!strokes.length) return '';
      if(!cache) cache=exportPng(strokes,true);
      return cache;
    }
  };
}
