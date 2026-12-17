/* Frozen order of the printed 2027 sheets. A topic's next occurrence uses its next variant. */
(function(root){
  'use strict';
  const order={
    base:[
      [9,19,1],
      [10,17,6],
      [20,18,11],
      [16,15,3],
      [13,21,8],
      [4,12,5],
      [14,7,2],
      [6,19,11],
      [20,9,17],
      [16,1,10],
      [3,18,5],
      [13,15,14],
      [21,2,4],
      [12,7,8],
      [16,6,9],
      [10,19,20],
      [5,11,17],
      [14,1,3],
      [13,4,7],
      [2,18,8],
      [15,21,12]
    ],
    profile:[
      [11,12,16],
      [8,3,15],
      [2,10,18],
      [5,1,13],
      [6,17,19],
      [4,9,14],
      [7,3,16],
      [11,10,15],
      [8,12,13],
      [6,1,18],
      [5,2,14],
      [7,4,17],
      [9,11,19],
      [3,10,13],
      [1,16,15],
      [6,8,14],
      [12,5,17],
      [9,7,18],
      [4,2,19]
    ]
  };
  const label=n=>String(n).padStart(2,'0');
  function read(query) {
    const params=query.getAll('sheet');
    if (!params.length) return null;
    const level=query.get('level');
    if (params.length!==1 || query.getAll('level').length!==1 ||
        !['base','profile'].includes(level) || !/^\d{1,2}$/.test(params[0])) return false;
    const table=order[level], number=Number(params[0]);
    if (number<1 || number>table.length) return false;
    const id=label(number),earlier=table.slice(0,number-1);
    const items=table[number-1].map(n=>({
      n,index:earlier.filter(row=>row.includes(n)).length,scheduled:false,known:false,reason:'sheet'
    }));
    return {level,id,items,key:'mathexam.ege.worksheet.2027.v1.'+level+'.'+id};
  }
  const path=(level,id)=>'?level='+level+'&sheet='+id;
  const api=Object.freeze({read,path,label});
  if (typeof module!=='undefined' && module.exports) module.exports=api;
  root.MERepeatSheets=api;
})(globalThis);
