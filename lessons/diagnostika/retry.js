// On-page follow-up. No answers in URLs or web storage. A repeat link identifies
// only a public topic and the index of its third, different, exercise.
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const el = (tag, text) => {
    const node = document.createElement(tag);
    if (text !== undefined) node.textContent = text;
    return node;
  };
  function rational(raw) {
    const text = raw.trim().replaceAll('−', '-').replace(',', '.');
    if (!text || text.length > 48) return null;
    const pair = text.match(/^([+-]?\d+)\s*\/\s*([+-]?\d+)$/);
    if (pair) return BigInt(pair[2]) ? [BigInt(pair[1]), BigInt(pair[2])] : null;
    const decimal = text.match(/^([+-]?)(\d*)(?:\.(\d+))?$/);
    if (!decimal || (!decimal[2] && !decimal[3])) return null;
    const suffix = decimal[3] || '';
    return [BigInt(decimal[1] + decimal[2] + suffix), 10n ** BigInt(suffix.length)];
  }
  function same(a, raw) {
    const b = rational(raw);
    return b && a[0] * b[1] === a[1] * b[0];
  }
  function draw(host, spec) {
    if (!spec) return;
    if (spec.type === 'table') {
      const table = el('table');
      table.append(el('caption', spec.caption));
      spec.rows.forEach((values, i) => {
        const row = table.insertRow();
        values.forEach((value, j) => {
          const cell = el(i && j ? 'td' : 'th', value);
          if (cell.tagName === 'TH') cell.scope = i ? 'row' : 'col';
          row.append(cell);
        });
      });
      host.append(table);
      return;
    }
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    function shape(tag, attrs, value) {
      const node = document.createElementNS(svg.namespaceURI, tag);
      Object.entries(attrs).forEach(([name, v]) => node.setAttribute(name, v));
      if (value !== undefined) node.textContent = value;
      svg.append(node);
    }
    const label = (x, y, value, ask = false) => shape('text',
      {x, y, 'text-anchor':'middle', class: ask ? 'ask' : ''}, value);
    const line = d => shape('path', {d, stroke:'#16624d', 'stroke-width':2.3, fill:'none', 'stroke-linejoin':'round'});
    let height = 210, description;
    if (spec.type === 'strip') {
      height = 88;
      description = 'Закрашено ' + spec.take + ' из ' + spec.parts + ' равных частей.';
      for (let i = 0; i < spec.parts; i++) {
        const w = 256 / spec.parts;
        shape('rect', {x:22 + i*w, y:22, width:w, height:44,
          fill:i < spec.take ? '#66b899' : '#fff', stroke:'#165c49', 'stroke-width':1.6});
      }
    } else if (spec.type === 'price') {
      height = 126;
      description = 'Прежняя цена — 100%. Ещё 20% от неё дают вместе 360 рублей.';
      label(150, 25, 'Новая цена 360 рублей');
      for (let i = 0; i < 6; i++) {
        shape('rect', {x:18+44*i, y:41,width:44,height:36,fill:i===5?'#ffcd83':'#aedccb',stroke:'#195e4b'});
      }
      label(128,104,'Было 100%'); label(258,104,'+20%');
    } else if (spec.type === 'right') {
      const {a,b,c} = spec;
      const w = a ?? Math.sqrt(c*c-b*b), h = b ?? Math.sqrt(c*c-a*a);
      const k = Math.min(196/w,136/h), x = (300-w*k)/2, y = 110+h*k/2;
      const end = x+w*k, top = y-h*k;
      line('M'+x+' '+top+' V'+y+' H'+end+' Z');
      line('M'+x+' '+(y-14)+' h14 v14');
      label((x+end)/2, y+21, a ?? '?', a===null);
      label(x-19, (y+top)/2+5, b ?? '?', b===null);
      label((x+end)/2+18, (y+top)/2-10, c ?? '?', c===null);
      description = 'Прямой угол отмечен квадратом. Катеты ' + (a ?? 'неизвестен') +
        ' и ' + (b ?? 'неизвестен') + '. Гипотенуза ' + (c ?? 'неизвестна') + '.';
    } else if (spec.type === 'angles') {
      const {a,b} = spec;
      const rad = Math.PI/180;
      const left = 1/Math.tan(a*rad), right = 1/Math.tan(b*rad);
      const h = Math.min(135,234/(left+right)), w = h*(left+right);
      const x = (300-w)/2, y = 108+h/2, cx = x+h*left;
      line('M'+x+' '+y+' H'+(x+w)+' L'+cx+' '+(y-h)+' Z');
      label(x-10,y+11,'A'); label(x+w+10,y+11,'B'); label(cx,y-h-10,'C');
      label(x+48*Math.cos(a*rad/2),y-48*Math.sin(a*rad/2)+4,a+'°');
      label(x+w-48*Math.cos(b*rad/2),y-48*Math.sin(b*rad/2)+4,b+'°');
      label(cx+34*Math.sin((a-b)*rad/2),y-h+34*Math.cos((a-b)*rad/2)+5,'?',true);
      description = 'Треугольник ABC, угол A равен ' + a + '°, угол B равен ' + b + '°. Требуется угол C.';
    } else return;
    svg.setAttribute('viewBox','0 0 300 '+height);
    svg.setAttribute('class','diagram');
    svg.setAttribute('role','img');
    svg.setAttribute('aria-label',description);
    host.append(svg);
  }

  window.MathExamRetry = function ({trackId, track, questions, bank, math, recordPractice}) {
    const rows = questions.map((q,i) => q.practice || bank?.[i]);
    const input = $('response');
    const marks = new Map(), progress = new Map(), positions = new Map();
    const stageNames = ['Похожая задача','Новая задача','Повторение'];
    let index, stage, lead, task, attempt, repeatOnly = false, opener;
    function feedback(tone, title, detail) {
      const area = $('reply');
      area.dataset.tone = tone;
      area.replaceChildren(el('strong',title));
      if (detail) {
        const p = el('p');
        p.append(math(detail));
        area.append(p);
      }
    }
    function render() {
      positions.set(index, {stage,lead});
      const row = rows[index][stage];
      task = lead ? row.lead : row;
      const key = [index, stage, lead].join('-');
      if (!progress.has(key)) progress.set(key, {input:'', errors:0, hint:false, solved:false, explained:false});
      attempt = progress.get(key);
      const title = $('retry-title');
      $('report').hidden = true;
      $('retry').hidden = false;
      $('retry-stage').textContent = track.name + ' · ' + stageNames[stage] +
        (row.lead ? (lead ? ' · Шаг 1 из 2' : ' · Шаг 2 из 2') : '');
      title.replaceChildren(math(task.prompt));
      $('retry-visual').replaceChildren();
      draw($('retry-visual'),task.figure);
      $('format').textContent = task.answer.includes('/') ? 'Ответ в виде дроби через / или числа' : 'Ответ числом без единиц';
      input.value = attempt.input;
      input.removeAttribute('aria-invalid');
      for (const id of ['hint','explain']) $(id).hidden = false;
      for (const id of ['response','check','minus','slash']) $(id).disabled = false;
      $('check').hidden = false;
      $('advance').hidden = $('later').hidden = true;
      $('reply').replaceChildren();
      $('return-report').hidden = repeatOnly;
      $('new-test').hidden = !repeatOnly;
      if (attempt.solved || attempt.explained) finish();
      else if (attempt.last) {
        input.setAttribute('aria-invalid','true');
        feedback('try','Проверьте этот шаг', attempt.last);
      } else if (attempt.hint) feedback('help','Подсказка', task.hint);
      title.focus({preventScroll:true});
      $('retry-stage').scrollIntoView({block:'start'});
    }
    function start(i, button) {
      index = i;
      opener = button;
      const saved = positions.get(i);
      stage = saved?.stage ?? 0;
      lead = saved?.lead ?? Boolean(rows[i][0].lead);
      render();
    }
    function finish() {
      const prior = progress.get([index,stage,true].join('-'));
      const support = a => a && (a.errors || a.hint || a.explained);
      const assisted = support(attempt) || support(prior);
      const result = attempt.explained ? 'Разобрано по решению' :
        assisted ? 'Верно после помощи' : 'Верно с первой попытки';
      feedback('good', result, task.why);
      for (const id of ['response','check','minus','slash']) $(id).disabled = true;
      for (const id of ['check','hint','explain']) $(id).hidden = true;
      if (repeatOnly) return;
      const mark = marks.get(index);
      if (mark && !lead) {
        const outcomes = rows[index].map((row, i) => progress.get([index,i,false].join('-'))?.outcome);
        attempt.outcome = outcomes[stage] = stageNames[stage] + ' · ' + result.toLocaleLowerCase('ru');
        mark.textContent = outcomes.filter(Boolean).join('. ');
      }
      $('advance').hidden = stage === 2;
      $('advance').textContent = lead ? 'Теперь найти цену' : stage === 0 ? 'Решить новую задачу' : 'Повторить сейчас';
      if (stage === 1) {
        $('later').hidden = false;
        $('repeat-link').href = '?track=' + trackId + '&repeat=' + (index + 1);
        $('link-status').textContent = '';
      }
    }
    $('solve').addEventListener('submit', event => {
      event.preventDefault();
      if (attempt.solved || attempt.explained) return;
      const value = rational(input.value);
      if (!value) {
        feedback('try','Проверьте запись', 'Введите число или дробь через /. Знаменатель не может равняться нулю.');
        input.setAttribute('aria-invalid','true');
        input.focus();
        return;
      }
      if (same(value,task.answer)) {
        attempt.solved = true;
        input.removeAttribute('aria-invalid');
        finish();
        return;
      }
      attempt.errors++;
      const trap = Object.entries(task.trap || {}).find(([raw]) => same(value,raw));
      attempt.last = trap ? trap[1] : task.hint;
      input.setAttribute('aria-invalid','true');
      feedback('try','Проверьте этот шаг',attempt.last);
      input.focus();
      input.select();
    });
    input.addEventListener('input', () => {
      attempt.input = input.value;
      attempt.last = '';
      if ($('reply').dataset.tone === 'try') $('reply').replaceChildren();
      input.removeAttribute('aria-invalid');
    });
    $('minus').onclick = () => {
      input.value = /^[-−]/.test(input.value) ? input.value.slice(1) : '-' + input.value.replace(/^\+/,'');
      input.dispatchEvent(new Event('input'));
      input.focus();
    };
    $('slash').onclick = () => {
      if (!input.value.includes('/')) input.setRangeText('/',input.selectionStart,input.selectionEnd,'end');
      input.dispatchEvent(new Event('input'));
      input.focus();
    };
    $('hint').onclick = () => {
      attempt.hint = true;
      attempt.last = '';
      feedback('help','Подсказка',task.hint);
    };
    $('explain').onclick = () => {
      attempt.explained = true;
      finish();
    };
    $('advance').onclick = () => {
      if (lead) lead = false;
      else stage++;
      render();
    };
    $('copy-link').onclick = async () => {
      try {
        await navigator.clipboard.writeText($('repeat-link').href);
        $('link-status').textContent = 'Ссылка скопирована.';
      } catch {
        $('link-status').textContent = 'Скопируйте адрес ссылки выше или сохраните её в закладки.';
      }
    };
    $('return-report').onclick = () => {
      $('retry').hidden = true;
      $('report').hidden = false;
      opener.focus();
      opener.scrollIntoView({block:'center'});
    };
    function attach(item, i, first) {
      if (rows[i]?.length !== 3) return;
      const button = el('button','Потренировать этот шаг');
      button.type = 'button';
      button.setAttribute('aria-label','Потренировать шаг ' + (i+1) + '. ' + questions[i].step[0]);
      const mark = el('p');
      mark.className = 'retry-mark';
      marks.set(i,mark);
      item.append(button,mark);
      function bind(node) {
        node.onclick = event => {
          recordPractice(event);
          start(i,node);
        };
      }
      bind(button);
      if (first) {
        $('retry-start').hidden = false;
        bind($('retry-start'));
      }
    }
    function openRepeat() {
      const number = new URLSearchParams(location.search).get('repeat');
      if (!/^[1-4]$/.test(number) || !rows[Number(number)-1]?.[2]) return false;
      index = Number(number)-1;
      stage = 2;
      lead = false;
      repeatOnly = true;
      render();
      return true;
    }
    return {attach, openRepeat, draw};
  };
})();
