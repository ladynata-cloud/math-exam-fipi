/* Numeric data, option IDs and marking do not depend on the language.
   Keep the draw order stable. The printed number and the report code
   must always identify the same work. */
(function (root) {
  'use strict';
  const node = typeof module !== 'undefined' && module.exports;
  const ru = node ? require('./tasks-ru.js') : root.Mcko7Ru;
  const bank = node ? require('../bank.js') : MckoBank;
  const routes = {
    divide: '/school/index.html?course=vilenkin6#lesson/v6f-divide-sign',
    multiply: '/school/index.html?course=vilenkin6#lesson/v6f-multiply-sign',
    decimal: '/trainers/oge-basics/multiplication-division/decimal-divisor-shift.html',
    order: '/trainers/oge-basics/order-of-operations.html',
    power: '/school/makarychev7/#lesson/p20/1',
    exponent: '/school/makarychev7/#lesson/p18',
    linear: '/topics/lineynye-uravneniya/',
    distribute: '/trainers/skobki-7.html',
    square: '/trainers/formuly-sokrashchennogo-umnozheniya-trainer.html',
    price: '/trainers/oge-basics/percentages/percent-change.html',
    median: '/trainers/tyurin-statistics/#lesson/113-11',
    lines: '/trainers/linear-function-lab.html',
    parallel: '/trainers/angles-7.html',
    triangle: '/geometry-course/trainers/ch4-p2-t5-triangle-inequality.html',
    shelves: '/school/index.html?course=makarychev7-start#lesson/m7f-word-parts'
  };
  const basics = new Set(['divide','multiply','decimal','order','exponent']);
  const graphKeys = ['A','B','V'];

  function models(seed) {
    const base = seed === 7001;
    let state = (seed ^ 0x9E3779B9) >>> 0;
    function index(n) {
      state += 0x6D2B79F5;
      let x = Math.imul(state ^ (state >>> 15), 1 | state);
      x ^= x + Math.imul(x ^ (x >>> 7), 61 | x);
      return Math.floor(((x ^ (x >>> 14)) >>> 0) / 4294967296 * n);
    }
    const pick = pool => pool[base ? 0 : index(pool.length)];
    function shuffle(items) {
      if (!base) for (let i = items.length - 1; i > 0; i--) {
        const j = index(i + 1);
        [items[i], items[j]] = [items[j], items[i]];
      }
      return items;
    }

    const problems = [];
    function add(key,params,answer,errors = {},options,correct) {
      problems.push({id: problems.length + 1,key,params,answer,errors,
        optionIds:options && shuffle(options),correct});
    }

    // Tenths avoid subtracting binary approximations of the decimal inputs.
    const [top,left,right] = pick([[-36,12,20],[42,14,26],[-28,14,22],[54,18,30],
      [-44,11,19],[39,13,19],[-45,15,33],[52,13,33]]);
    const quotient = top/(left-right);
    add('divide',{num:top/10,left:left/10,right:right/10,denominator:(left-right)/10},quotient,{
      sign: [-quotient], order: [(10*top/left-right)/10,'order'],
      shift: [quotient/10,'decimal'], shiftBack: [quotient*10,'decimal']
    });

    const [b,k,m,n,p] = pick([[2,2,9,3,10],[3,2,7,3,9],[5,2,6,3,9],[2,3,8,2,8],
      [3,3,7,2,10],[2,2,7,4,11],[5,2,5,3,9]]);
    const power = m+k*n-p;
    add('power',{b,k,m,n,p,compound:b**k,power},b**power,{
      base: [m+n<p ? '1/'+b**(p-m-n) : b**(m+n-p)], exponent: [power,'exponent'], product: [b*power,'exponent'],
      sum: [b**(m+k+n-p)]
    });

    const [A,f,B,c,x] = pick([[7,3,3,2,-4],[5,2,4,3,-5],[8,3,4,4,-3],[5,3,3,4,-6],
      [7,2,5,6,3],[6,2,4,4,-7],[9,4,3,3,2]]);
    const coefficient = A-f*B, rhs = coefficient*x+f*c;
    add('linear',{A,f,B,c,coefficient,rhs},x,{
      sign: [-x,'divide'], bracket: [(rhs+f*c)/coefficient,'distribute'],
      partial: [(rhs+c)/coefficient,'distribute']
    });

    const [u,v,a] = pick([[3,2,-1.5],[2,4,-2.5],[4,2,-1.5],[3,4,-0.5],[5,2,-1.5],[2,2,-3.5],[4,4,-2.5]]);
    const factor = 2*u+v;
    add('square',{u,v,a,factor},u*u-factor*a,{
      sign: [u*u+factor*a,'multiply'], bracket: [u*u+(v-2*u)*a,'distribute'],
      difference: [-u*u-v*a], middle: [u*u-v*a]
    });

    const [item,price,up,down] = pick([['course',1500,20,25],['pool',2000,10,20],['kit',2500,20,10],
      ['bag',3000,30,20],['coat',4000,10,10],['lamp',2400,25,15]]);
    const raised = price*(100+up)/100, discount = raised*down/100;
    add('price',{item,price,up,down,raised,discount},raised-discount,{
      original: [price*(100+up-down)/100], discount: [discount]
    },['original','raised','increase'],'raised');

    const values = pick([[28,15,35,19,12,23],[23,9,33,13,20,16],[31,15,38,18,26,22],
      [21,7,27,11,17,13],[34,18,41,21,29,25],[20,16,41,37,28,32]]);
    const sorted = values.slice().sort((a,b)=>a-b);
    const mean = values.reduce((s,v)=>s+v,0)/values.length, unsorted = (values[2]+values[3])/2;
    add('median',{values,sorted,mean,unsorted},(sorted[2]+sorted[3])/2,{
      range: [sorted[5]-sorted[0]], lower: [sorted[2]], upper: [sorted[3]], mean: [mean], unsorted: [unsorted]
    });

    const steep = pick([2,3]);
    const inc = base ? -1 : pick([-2,-1,1,2]), dec = base ? 1 : pick([-2,-1,1,2]);
    const gentle = pick([0.5,-0.5]), intercept = pick([1,-1]);
    const ox = -intercept/gentle;
    const curves = [[steep,inc],[-steep,dec],[gentle,intercept]];
    const formulas = [...curves,[steep,-inc],[gentle,ox]];
    const graphs = shuffle(curves.slice());
    const choices = base ? [3,2,1,0,4].map(i=>formulas[i]) : shuffle(formulas.slice());
    const graphIndex = graphs.indexOf(curves[2]), trapNum = String(choices.indexOf(formulas[4])+1);
    add('lines',{graphs,bank:choices,graphIndex,ox,trapNum,intercept},graphs.map(g=>choices.indexOf(g)+1).join(''));

    const alpha = base ? 116 : pick([104,108,112,124,128,132,136,140]);
    const beta = 180-alpha;
    add('parallel',{alpha,beta},beta/2,{equal: [alpha/2], whole: [beta]},
      ['alternate','adjacent','sameSide'],'sameSide');

    const [mode,side,value] = pick([['side',8,40],['side',6,36],['side',10,46],['side',6,34],
      ['perimeter',7,16],['perimeter',6,15],['perimeter',8,19]]);
    const badBase = mode==='side' ? value-2*side : value;
    const triangle = mode==='side' ? (value-side)/2 : side+2*value;
    add('triangle',{mode,side,value,badBase},triangle,mode==='side'
      ? {equal: [side], base: [badBase], double: [value-side]}
      : {short: [2*side+value], pair: [side+value]},
    ['myth','inequality','both'],'inequality');

    const [ratio,step,second] = pick([[3,5,14],[3,4,11],[3,6,15],[4,3,10],[4,4,11],[3,7,18],[4,5,13]]);
    const moved = step*(ratio-1), difference = (ratio-1)*(second-2*step);
    add('shelves',{ratio,second,moved,difference},ratio*second,{
      second: [second], lost: [ratio*(second-step)], lostSecond: [second-step],
      reverse: [ratio*(4*step-second)], remainder: [ratio*second-moved]
    });
    return problems;
  }

  // Square units on both axes. Clip the infinite line to the visible grid.
  function graphSvg([k,b],label) {
    const x0 = Math.max(-4,(-4*Math.sign(k)-b)/k), x1 = Math.min(4,(4*Math.sign(k)-b)/k);
    const X = x=>90+x*18, Y = y=>90-y*18;
    const grid = Array.from({length:9},(_,i)=>`M${X(i-4)} 18v144M18 ${Y(i-4)}h144`).join('');
    return `<svg viewBox="0 0 180 180" role="img" aria-label="${label}">
      <path d="${grid}" stroke="#cedbd5" fill="none"/>
      <path d="M12 90H168l-6 -3v6l6 -3M90 168V12l-3 6h6l-3 -6M108 87v6M87 72h6" stroke="#173e38" stroke-width="1.5" fill="none"/>
      <path d="M${X(x0)} ${Y(k*x0+b)}L${X(x1)} ${Y(k*x1+b)}" stroke="#215cb5" stroke-width="2.6" fill="none"/>
      <g font-size="12" font-weight="600" fill="#173e38" text-anchor="middle" stroke="white" stroke-width="2" paint-order="stroke">
        <text x="169" y="105">x</text><text x="101" y="14">y</text>
        <text x="108" y="105">1</text><text x="79" y="76">1</text>
        <text x="79" y="105">0</text>
      </g></svg>`;
  }

  function parallelSvg(alpha,label) {
    const rad = alpha*Math.PI/180, half = (Math.PI-rad)/2;
    const ax = 170, bx = ax+90/Math.tan(rad);
    const point = (x,y,angle,r)=>`${(x+r*Math.cos(angle)).toFixed(2)} ${(y+r*Math.sin(angle)).toFixed(2)}`;
    const fromB = (angle,r)=>point(bx,135,-angle,r);
    return `<svg viewBox="0 0 305 175" role="img" aria-label="${label}">
      <g stroke="#163b34" stroke-width="1.9" fill="none">
        <path d="M24 45H281 M24 135H281 M${point(ax,45,rad,-28)}L${point(bx,135,rad,28)}"/>
        <path d="M223 40l6 5l-6 5 M223 130l6 5l-6 5"/>
        <path d="M170 45h23A23 23 0 0 1 ${point(ax,45,rad,23)}Z" fill="#215cb5" fill-opacity=".09" stroke="#215cb5"/>
        <path d="M${bx} 135L${fromB(half,92)}" stroke="#047857"/>
        <path d="M${fromB(0,26)}A26 26 0 0 0 ${fromB(half*2,26)}" stroke="#047857"/>
        <path d="M${fromB(half/2,23)}L${fromB(half/2,29)}M${fromB(1.5*half,23)}L${fromB(1.5*half,29)}" stroke="#047857"/>
      </g>
      <g fill="#163b34" font-size="13" font-weight="600">
        <circle cx="170" cy="45" r="3"/><circle cx="${bx}" cy="135" r="3"/>
        <circle cx="265" cy="45" r="2.5"/><circle cx="265" cy="135" r="2.5"/>
        <circle cx="${bx+76*Math.cos(half)}" cy="${135-76*Math.sin(half)}" r="2.8" fill="#047857"/>
        <text x="30" y="37" font-style="italic">a</text><text x="30" y="126" font-style="italic">b</text>
        <text x="154" y="37">A</text><text x="${bx-15}" y="127">B</text>
        <text x="259" y="37">M</text><text x="259" y="127">N</text>
        <text x="${bx+76*Math.cos(half)+4}" y="${151-76*Math.sin(half)}" fill="#047857">K</text>
        <text x="187" y="72" fill="#215cb5">${alpha}°</text>
      </g></svg>`;
  }

  const diagrams = {graphSvg, parallelSvg};
  function buildVariant(seed = 7001, overrides = {}) {
    seed = Number(seed);
    if (!Number.isInteger(seed) || seed<1000 || seed>9999) throw new RangeError('seed');
    const lang = {...ru, ...overrides};
    const trainer = key=>({title:lang.links[key],url:routes[key],kind:basics.has(key)?'likbez':'topic'});
    return models(seed).map(({id,key,params,answer,errors,optionIds,correct})=>{
      const label = lang[key]({...params,answer},diagrams);
      const match = key==='lines';
      const traps = Object.create(null);
      for (const [code,[value,route=key]] of Object.entries(errors)) {
        // A result may have several possible causes. Keep all relevant checks.
        if (value===answer) continue;
        const valueKey = String(value);
        if (traps[valueKey]) {
          traps[valueKey].msg += ' '+label.errors[code];
          traps[valueKey].code += '+'+code;
        } else {
          traps[valueKey] = {code, msg:label.errors[code], trainer:trainer(route)};
        }
      }
      const task = {
        id, key, params, type:match?'matching':'numeric',
        shortName:label.shortName, topic:label.topic, promptHtml:label.promptHtml, extraHtml:label.extraHtml||'',
        answer:String(answer), displayAnswer:label.displayAnswer||lang.number(answer), defaultTrainer:trainer(key),
        demoError:label.demoError??String(answer), traps, solution:label.solution, feedback:lang.feedback,
        hint:label.hint
      };
      if (optionIds) {
        const correctIdx = optionIds.indexOf(correct);
        const demoWrongIdx = correctIdx===0 ? 1 : 0;
        task.anchor = {question:label.question,options:optionIds.map(id=>label.options[id]),optionIds,
          correctIdx, demoWrongIdx, failMsg:label.failMsg};
        task.demoAnchorIdx = key==='price'?correctIdx:demoWrongIdx;
      }
      if (match) {
        task.oxTrapInfo = {...label.oxTrapInfo,graphKey:graphKeys[params.graphIndex],trapNum:params.trapNum,
          xInt:params.ox,trueB:params.intercept};
      }
      if (key==='median') task.meanTrapVal = String(params.mean);
      if (key==='shelves') task.demoDoubt = true;
      return task;
    });
  }

  function isTaskAnswered(task,data) {
    const raw = data.answers?.[task.id];
    if (task.type==='matching') return graphKeys.every(key=>/^[1-5]$/.test(raw?.[key]));
    return String(raw??'').trim()!=='';
  }

  function evaluateTaskAgainst(task,data) {
    const {id,answer,anchor,feedback} = task;
    const raw = data.answers?.[id];
    const doubt = Boolean(data.doubts?.[id]);
    let userDisplay = String(raw??'').trim(), errorId = null, trapMsg = null, anchorFailMsg = null;
    let trainer = task.defaultTrainer, primaryOk = false;
    if (task.type==='matching') {
      const values = graphKeys.map(key=>String(raw?.[key]??''));
      userDisplay = values.some(Boolean) ? values.map(n=>n||'—').join('') : '';
      primaryOk = values.every((n,i)=>n===answer[i]);
      if (userDisplay && !primaryOk) {
        const info = task.oxTrapInfo;
        if (!isTaskAnswered(task,data)) errorId = 'incomplete';
        else if (String(raw[info.graphKey])===info.trapNum) errorId = 'axes';
        else errorId = 'line';
        trapMsg = feedback[errorId](info);
      }
    } else if (userDisplay) {
      // The MX7 transfer format normalizes typographic dashes on input as well.
      const input = userDisplay.replace(/[–—]/g,'-');
      const valid = bank.matches(input,answer);
      primaryOk = valid===true;
      if (!primaryOk) {
        const key = valid===false && Object.keys(task.traps).find(k=>bank.matches(input,k));
        const trap = key && task.traps[key];
        errorId = trap?.code || (valid===null?'format':'value');
        trapMsg = trap?.msg || (valid===null?feedback.format:task.hint);
        trainer = trap?.trainer || trainer;
      }
    }
    const isSkipped = !userDisplay;
    if (isSkipped) errorId = 'skip';
    if (!isSkipped && anchor && data.anchors?.[id]!==anchor.correctIdx) {
      const missing = data.anchors?.[id]==null;
      anchorFailMsg = missing ? feedback.missing : anchor.failMsg;
      errorId ??= missing?'unexplained':'reason';
    }
    if (doubt) errorId ??= 'doubt';
    const reliableOk = primaryOk && (!anchor || data.anchors?.[id] === anchor.correctIdx) && !doubt;
    const status = isSkipped?'skip':!primaryOk?'err':reliableOk?'ok':'shaky';
    return {userDisplay:userDisplay||feedback.skip,isSkipped,primaryOk,reliableOk,status,errorId,
      trapMsg,anchorFailMsg,doubt,trainer};
  }

  const api = {buildVariant,evaluateTaskAgainst,isTaskAnswered};
  if (node) module.exports = api;
  else root.Mcko7Tasks = api;
})(typeof window!=='undefined'?window:globalThis);
