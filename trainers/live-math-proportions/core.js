(function(root,factory){
  'use strict';
  const api=factory();
  if(typeof module==='object'&&module.exports)module.exports=api;
  if(root)root.LiveMathProportions=api;
})(typeof window==='object'?window:null,function(){
  'use strict';
  const tasks=Object.freeze([
  {
    "module": "1 · Подготовка",
    "task": "Для старта вычисли 48 : 6.",
    "answer": 8,
    "hint": "Вспомни: 6 · ? = 48.",
    "why": "6 · 8 = 48.",
    "unit": ""
  },
  {
    "module": "1 · Подготовка",
    "task": "Вычисли 18 : 4.",
    "answer": 4.5,
    "hint": "18 = 16 + 2. Раздели обе части на 4.",
    "why": "16 : 4 + 2 : 4 = 4 + 0,5 = 4,5.",
    "unit": ""
  },
  {
    "module": "1 · Подготовка",
    "task": "Вычисли 12,5 : 5.",
    "answer": 2.5,
    "hint": "Раздели 125 десятых на 5.",
    "why": "125 : 5 = 25 десятых = 2,5.",
    "unit": ""
  },
  {
    "module": "2 · Пропорция",
    "task": "Найди x: <span class=\"fraction\"><span><span style=\"color:#a52525;font-weight:800\">x</span></span><span><span style=\"color:#174a9d;font-weight:800\">4</span></span></span> = <span class=\"fraction\"><span><span style=\"color:#174a9d;font-weight:800\">6</span></span><span><span style=\"color:#a52525;font-weight:800\">8</span></span></span>",
    "answer": 3,
    "hint": "Красные — крайние, синие — средние. x · 8 = 4 · 6.",
    "why": "x = 24 : 8 = 3.",
    "unit": ""
  },
  {
    "module": "2 · Пропорция",
    "task": "Найди x: <span class=\"fraction\"><span><span style=\"color:#a52525;font-weight:800\">6</span></span><span><span style=\"color:#174a9d;font-weight:800\">x</span></span></span> = <span class=\"fraction\"><span><span style=\"color:#174a9d;font-weight:800\">9</span></span><span><span style=\"color:#a52525;font-weight:800\">12</span></span></span>",
    "answer": 8,
    "hint": "6 · 12 = x · 9.",
    "why": "x = 72 : 9 = 8.",
    "unit": ""
  },
  {
    "module": "2 · Пропорция",
    "task": "Найди x: <span class=\"fraction\"><span><span style=\"color:#a52525;font-weight:800\">x</span></span><span><span style=\"color:#174a9d;font-weight:800\">5</span></span></span> = <span class=\"fraction\"><span><span style=\"color:#174a9d;font-weight:800\">2,4</span></span><span><span style=\"color:#a52525;font-weight:800\">6</span></span></span>",
    "answer": 2,
    "hint": "x · 6 = 5 · 2,4.",
    "why": "x = 12 : 6 = 2.",
    "unit": ""
  },
  {
    "module": "3 · Снабжение",
    "task": "Трём членам экипажа на неделю нужно 21 л воды. Сколько литров нужно пятерым при той же норме?",
    "answer": 35,
    "hint": "На одного: 21 : 3. На пятерых — умножь на 5.",
    "why": "21 : 3 · 5 = 35 л.",
    "unit": "л"
  },
  {
    "module": "3 · Снабжение",
    "task": "Для 4 одинаковых приборов нужно 18 м кабеля. Сколько метров нужно для 6?",
    "answer": 27,
    "hint": "Запиши <span class=\"fraction\"><span><span style=\"color:#a52525;font-weight:800\">x</span></span><span><span style=\"color:#174a9d;font-weight:800\">18</span></span></span> = <span class=\"fraction\"><span><span style=\"color:#174a9d;font-weight:800\">6</span></span><span><span style=\"color:#a52525;font-weight:800\">4</span></span></span>.",
    "why": "x = 18 · 6 : 4 = 27 м.",
    "unit": "м"
  },
  {
    "module": "3 · Снабжение",
    "task": "На 5 одинаковых батарей потратили 12,5 кВт·ч. Сколько потребуется на 8?",
    "answer": 20,
    "hint": "Сначала найди расход на одну батарею.",
    "why": "12,5 : 5 · 8 = 20 кВт·ч.",
    "unit": "кВт·ч"
  },
  {
    "module": "4 · Проценты",
    "task": "В резерве должно остаться 25% от 80 кг топлива. Сколько это килограммов?",
    "answer": 20,
    "hint": "80 кг — 100%; x кг — 25%. <span class=\"fraction\"><span><span style=\"color:#a52525;font-weight:800\">x</span></span><span><span style=\"color:#174a9d;font-weight:800\">80</span></span></span> = <span class=\"fraction\"><span><span style=\"color:#174a9d;font-weight:800\">25</span></span><span><span style=\"color:#a52525;font-weight:800\">100</span></span></span>.",
    "why": "x = 80 · 25 : 100 = 20 кг.",
    "unit": "кг"
  },
  {
    "module": "4 · Проценты",
    "task": "В баке 36 л — это 60% вместимости. Найди вместимость.",
    "answer": 60,
    "hint": "x л — 100%; 36 л — 60%. <span class=\"fraction\"><span><span style=\"color:#a52525;font-weight:800\">x</span></span><span><span style=\"color:#174a9d;font-weight:800\">36</span></span></span> = <span class=\"fraction\"><span><span style=\"color:#174a9d;font-weight:800\">100</span></span><span><span style=\"color:#a52525;font-weight:800\">60</span></span></span>.",
    "why": "x = 36 · 100 : 60 = 60 л.",
    "unit": "л"
  },
  {
    "module": "4 · Проценты",
    "task": "Из 50 деталей исправны 40. Сколько процентов деталей исправно?",
    "answer": 80,
    "hint": "x% — 40 деталей; 100% — 50 деталей. <span class=\"fraction\"><span><span style=\"color:#a52525;font-weight:800\">x</span></span><span><span style=\"color:#174a9d;font-weight:800\">100</span></span></span> = <span class=\"fraction\"><span><span style=\"color:#174a9d;font-weight:800\">40</span></span><span><span style=\"color:#a52525;font-weight:800\">50</span></span></span>.",
    "why": "x = 100 · 40 : 50 = 80%.",
    "unit": "%"
  },
  {
    "module": "5 · Запуск",
    "task": "За 4 минуты насос подаёт 18 л. Сколько литров он подаст за 10 минут при той же скорости?",
    "answer": 45,
    "hint": "Сначала найди расход за одну минуту.",
    "why": "18 : 4 · 10 = 45 л.",
    "unit": "л"
  },
  {
    "module": "5 · Запуск",
    "task": "На станции израсходовали 30% запаса — 18 кг. Найди весь запас.",
    "answer": 60,
    "hint": "18 кг — 30%; x кг — 100%. <span class=\"fraction\"><span><span style=\"color:#a52525;font-weight:800\">x</span></span><span><span style=\"color:#174a9d;font-weight:800\">18</span></span></span> = <span class=\"fraction\"><span><span style=\"color:#174a9d;font-weight:800\">100</span></span><span><span style=\"color:#a52525;font-weight:800\">30</span></span></span>.",
    "why": "18 · 100 : 30 = 60 кг.",
    "unit": "кг"
  },
  {
    "module": "5 · Запуск",
    "task": "Из 120 фонарей 96 работают. Какой процент работает?",
    "answer": 80,
    "hint": "Найди процент: <span class=\"fraction\"><span><span style=\"color:#a52525;font-weight:800\">x</span></span><span><span style=\"color:#174a9d;font-weight:800\">100</span></span></span> = <span class=\"fraction\"><span><span style=\"color:#174a9d;font-weight:800\">96</span></span><span><span style=\"color:#a52525;font-weight:800\">120</span></span></span>.",
    "why": "96 · 100 : 120 = 80%.",
    "unit": "%"
  }
].map(Object.freeze));
  const size=tasks.length;
  const phases=new Set(['idle','format','wrong','correct']);
  function initial(){return {index:0,answer:'',phase:'idle',hintOpen:false};}
  function parseNumber(value){
    const s=value.trim().replace(/−/g,'-').replace(',','.');
    return /^[+-]?(?:\d+(?:\.\d+)?|\.\d+)$/.test(s)?Number(s):NaN;
  }
  function matches(index,answer){return index<size&&Number.isFinite(parseNumber(answer))&&Math.abs(parseNumber(answer)-tasks[index].answer)<=1e-9;}
  function normalize(s){
    if(!s||typeof s!=='object'||Array.isArray(s)||Object.keys(s).length!==4||!Number.isInteger(s.index)||s.index<0||s.index>size||
       typeof s.answer!=='string'||s.answer.length>32||!/^[0-9+., −-]*$/.test(s.answer)||!phases.has(s.phase)||typeof s.hintOpen!=='boolean')throw Error('INVALID_LIVE_MATH_STATE');
    if(s.index===size&&(s.answer!==''||s.phase!=='idle'||s.hintOpen))throw Error('INVALID_LIVE_MATH_FINISH');
    if(s.phase==='correct'&&!matches(s.index,s.answer))throw Error('INVALID_LIVE_MATH_CORRECT');
    if(s.phase==='wrong'&&(!Number.isFinite(parseNumber(s.answer))||matches(s.index,s.answer)))throw Error('INVALID_LIVE_MATH_WRONG');
    if(s.phase==='format'&&Number.isFinite(parseNumber(s.answer)))throw Error('INVALID_LIVE_MATH_FORMAT');
    return {index:s.index,answer:s.answer,phase:s.phase,hintOpen:s.hintOpen};
  }
  function change(state,action,value){
    const s=normalize(state);
    if(action==='reset'&&s.index===size)return initial();
    if(s.index===size)return s;
    if(s.phase==='correct'){
      if(action==='next')return normalize({index:s.index+1,answer:'',phase:'idle',hintOpen:false});
      return s;
    }
    if(action==='input'){
      s.answer=String(value??'').replace(/[^0-9+., −-]/g,'').slice(0,32);s.phase='idle';
    }else if(action==='hint')s.hintOpen=!s.hintOpen;
    else if(action==='check')s.phase=!Number.isFinite(parseNumber(s.answer))?'format':matches(s.index,s.answer)?'correct':'wrong';
    return normalize(s);
  }
  function completed(s){const v=normalize(s);return v.index+(v.phase==='correct'?1:0);}
  return Object.freeze({tasks,size,initial,normalize,change,completed,parseNumber,matches});
});
