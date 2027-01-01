// Validation is independent of the Russian captions and option order.
(function(root){
  'use strict';
  const types={
    13:['angles','angles','angles'],
    15:['interval','interval','interval'],
    18:['number','interval','interval'],
    19:['witness','witness','witness']
  };
  const formats={
    angles:'Введите углы через точку с запятой. Можно писать π или pi.',
    interval:'Введите промежутки или точки, например (−inf; −6) U {7; 8}. Пустое множество — ∅ или {}.',
    witness:'Приведите набор, на котором достигается искомое значение. Разделяйте числа пробелами.'
  };
  function type(n,bank,step) {
    if(n===18&&bank)return 'interval';
    return types[n]?.[step]||'number';
  }
  function witness(raw,numbers,bank,step) {
    if(!/^\d{1,6}(?:[\s,;]+\d{1,6})*$/.test(raw.trim()))return {ok:false,message:formats.witness};
    const values=raw.trim().split(/[\s,;]+/).map(Number);
    const expected=numbers.split(' ').map(Number);
    const parity=[-1,1,0][step];
    const total=xs=>xs.reduce((a,b)=>a+b,0);
    const extremum=bank?Math.min:Math.max;
    if(values.length!==expected.length||new Set(values).size!==values.length)
      return {ok:true,correct:false,message:'Проверьте число слагаемых. Все они должны быть различны.'};
    if(values.some(n=>n<=0||(parity!==-1&&n%2!==parity)))
      return {ok:true,correct:false,message:'Сверьте каждое число с условием о положительности и чётности.'};
    if(total(values)!==total(expected))return {ok:true,correct:false,message:'Сумма вашего набора равна '+total(values)+'. Проверьте условие.'};
    return {ok:true,correct:extremum(...values)===extremum(...expected),
      message:'Набор допустим. Можно ли улучшить его крайнее значение при той же сумме?'};
  }
  function check(n,bank,step,raw,expected) {
    const mode=type(n,bank,step);
    if(mode==='witness')return witness(raw,expected,bank,step);
    const parse={number:ProfileMath.parseBlank1,interval:ProfileMath.parseIntervalSet,angles:ProfileMath.parseAngleSet}[mode];
    const result=parse(raw);
    if(!result.ok)return result;
    const correct=result.key===parse(expected).key;
    if(!correct&&n===13&&bank===0){
      const denominatorZero=result.fractions.some(f=>{
        const [p,q]=f.split('/').map(BigInt);
        return step===1?q===2n&&p%2n!==0n:q===1n;
      });
      if(denominatorZero)return {ok:true,correct:false,errorTag:'odz_lost',
        message:'Один из углов обращает знаменатель в ноль. Подставьте каждый угол в исходную дробь до сокращения.'};
    }
    return {ok:true,correct};
  }
  root.ProfileBookChecks=Object.freeze({type,formats,check});
})(globalThis);
