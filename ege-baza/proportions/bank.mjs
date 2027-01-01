// IDs, numeric constraints and marking are independent of the wording.
export const names = ['Насосы и бордюр','Налог 13%','Землекопы','Запас воды','Движение'];
const item = (id,pos,answer,foil,params,trap='cross_mult') => ({id,pos,answer,foil,params,trap});
export function pair(index, seed) {
  const i = seed % 4;
  const [a,b,c] = [[4,12,6],[6,18,9],[4,20,10],[6,24,8]][i];
  const [g,n] = [[30000,34800],[60000,43500],[40000,60900],[80000,26100]][i];
  const [k,m] = [[4,8],[3,9],[5,10],[6,12]][i];
  const [v,p,w] = [[300,25,200],[400,20,360],[500,25,300],[350,20,240]][i];
  const [u,t,r] = [[40,6,60],[60,12,80],[80,6,40],[50,8,100]][i];
  return [
    [item('pumps',20,a*b/c,c*b/a,{a,b,c}),item('curb',15,b*c/a,a*b/c,{a,b,c})],
    [item('net',15,g*87/100,g*13/100,{g},'tax_only'),item('gross',15,n*100/87,n*113/100,{n},'base')],
    [item('pits',20,m*m/k,m,{k,m},'echo'),item('hours',20,k,m,{k,m},'echo')],
    [item('water',15,v*(100-p)/100,v*p/100,{v,p},'part_only'),item('rain',15,w*100/(100+p),w*(100-p)/100,{w,p},'base')],
    [item('time',20,u*t/r,r*t/u,{u,t,r}),item('distance',20,r*t,u*u*t/r,{u,s:u*t,r})]
  ][index];
}

export function audit(index, seed) {
  const f = 1 + seed % 4;
  const n = 34800 * f;
  const cards = [
    ['painters',20,6*f,24*f,{h:12*f},`4 : 8 = ${12*f} : x`],
    ['fuel',15,18*f,18*f,{l:6*f},`100 : 300 = ${6*f} : x`],
    ['gross',15,n*100/87,n*113/100,{n},`100 : 113 = ${n} : x`],
    ['gears',20,4*f,16*f,{t:8*f},`12 : 24 = ${8*f} : x`],
    ['scale',15,150*f,150*f,{cm:3*f},`1 : 50 = ${3*f} : x`],
    ['coat',15,3960*f,4000*f,{price:4000*f},`+10% − 10% = 0%`]
  ];
  const [id,pos,answer,foil,params,work] = cards[index];
  return {...item(id,pos,answer,foil,params,'cross_mult_trusted'),work};
}
export function grade(task, text) {
  if (!/^\d+(?:[.,]\d+)?$/.test(text)) return 'incomplete';
  const x = Number(text.replace(',','.'));
  if (x === task.answer) return 'correct';
  if (x === task.foil) return task.trap;
  if (task.id === 'net' && x === task.params.g * 113/100) return 'base';
  if (task.id === 'hours' && x === task.params.m**2/task.params.k) return 'echo';
  return 'retry';
}
