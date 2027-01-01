// A result belongs to one run. The existing best and event history stay separate.
const LegacySession = (() => {
  'use strict';
  const ru = {
    passed: ({green,total}) => 'Зачёт · самостоятельно '+green+' из '+total,
    retry: ({green,total}) => 'Работа завершена · самостоятельно '+green+' из '+total+
      '. Для зачёта нужно не меньше '+Math.ceil(total*.75)+'. Попробуй ещё раз.',
    triangle: [
      'Сравни наибольший угол с прямым.',
      'Вычти из 180° сумму двух известных углов.',
      'Найди прямой угол. Какая сторона лежит напротив него?',
      'Отметь два внутренних угла, не смежных с внешним. Сложи их.',
      'Вычти угол при вершине из 180°. Как связаны два оставшихся угла?',
      'Сравни сумму двух тупых углов с суммой углов треугольника.',
      'Сколько долей приходится на все 180°? Определи величину одной доли.',
      'Проверь по очереди, может ли данный угол быть углом при основании и углом при вершине.'
    ],
    sides: [
      'Найди самую длинную сторону. Какой угол напротив неё?',
      'Найди наименьший угол. Какая сторона напротив него?',
      'Сопоставь каждому равному углу сторону напротив него.',
      'Найди прямой угол. Сравни его с каждым из острых углов.',
      'Сравни наибольшую длину с суммой двух других. Проверь случай равенства.',
      'Вычисли сумму и разность данных длин. Могут ли эти границы входить в ответ?',
      'Вычисли сумму двух длин. Какая целая длина чуть меньше неё?'
    ],
    right: {
      angles2:'Вычти известный острый угол из суммы двух острых углов.',
      ratio:'Сколько равных долей составляют два острых угла вместе?',
      leg30:'Укажи сторону напротив 30°. Сравни её с гипотенузой.',
      half30:'Найди катет, равный половине гипотенузы. Посмотри на угол напротив него.',
      medianDir:'Укажи середину гипотенузы. Что больше, медиана к ней или сама гипотенуза?',
      medianConv:'Сравни расстояния от середины стороны до всех трёх вершин. Где центр описанной окружности?',
      whichSign:'Назови отмеченные стороны. Проверь, какой угол относится к ним.',
      hypLeg:'Найди прямой угол, затем назови обе отмеченные стороны относительно него.',
      sufficiency:'Увеличь мысленно один из треугольников вдвое. Изменятся ли отмеченные углы?'
    }
  };
  const qualifies = (green,total) => total > 0 && green*4 >= total*3;
  function mark(record,green,total) {
    Object.assign(record,{completed:true,passed:qualifies(green,total),green,total});
    const panel=document.getElementById('fin') || document.getElementById('law');
    if (!panel) return;
    // Some construction templates replace their law text during the final render.
    queueMicrotask(()=>{
      const result=document.getElementById('run-result') || document.createElement('p');
      result.id='run-result';
      result.setAttribute('role','status');
      result.className=record.passed?'ok':'retry';
      result.textContent=ru[record.passed?'passed':'retry'](record);
      panel.prepend(result);
    });
  }
  function complete(record,results) {
    // Seeing a solution already gives 'r'. Such a majority cannot meet 75%.
    mark(record,results.filter(r=>r==='g').length,results.length);
  }
  function construction(record,steps,mistakes,hints) {
    mark(record,Math.max(0,steps-mistakes-hints),steps);
  }
  function retry(question,correct,reason,button,show) {
    if (correct || question.retried) return false;
    question.retried=true;
    if(button) {
      button.disabled=true;
      button.classList.add('bad-pick');
    }
    show(reason,'err');
    return true;
  }
  // Point names keep their centre when possible. Long captions wrap upwards
  // at the bottom of the drawing, retaining the stroke behind the lettering.
  function label(ctx,text,x,y,color) {
    const width=ctx.canvas.width-24;
    const lines=[];
    let line='';
    for(const word of String(text).split(' ')){
      const next=line?line+' '+word:word;
      if(line&&ctx.measureText(next).width>width){lines.push(line);line=word;}
      else line=next;
    }
    lines.push(line);
    const spacing=Math.ceil(parseFloat(ctx.font.match(/[\d.]+px/)?.[0]||'15')*1.2);
    const top=Math.max(spacing,Math.min(y,ctx.canvas.height-12-spacing*(lines.length-1)));
    ctx.fillStyle=color;
    lines.forEach((value,i)=>{
      const margin=12+Math.min(width,ctx.measureText(value).width)/2;
      const cx=Math.min(ctx.canvas.width-margin,Math.max(margin,x));
      ctx.strokeText(value,cx,top+i*spacing,width);
      ctx.fillText(value,cx,top+i*spacing,width);
    });
  }
  return {qualifies,complete,construction,retry,label,ru};
})();
