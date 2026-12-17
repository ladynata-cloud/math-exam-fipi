'use strict';
// Run with node tests/oge-37-types.cjs. Exercise the shipped data, without a DOM.
const assert = require('node:assert/strict');
const vm = require('node:vm');
const read = path => require('node:fs').readFileSync(require('node:path').join(__dirname,'..',path),'utf8');
const route = '/oge/novye-zadaniya/';
const script = read(route+'index.html').match(/<script>([\s\S]*?const groups=\[\];[\s\S]*?)const names=\{6:/);
assert(script, 'Missing inline exercise bank');
const groups = vm.runInNewContext(script[1]+'\ngroups', {}, {timeout:2000});

// First page, then answers in printed order. Repeated tasks retain their own slots.
const key = {
  '6':[1,17.5,7.2,6,3.6,7.2,28], '8':[1,4,4,6,8,12,8],
  '9.1':[2,10,11,12,17,15,18], '9.2':[2,21,3,27,15,24,18],
  '9.3':[2,9,30,15,18,3,6], '9.4':[2,-8,-12,-32,-28,-40,-24],
  '9.5':[3,.5,.5,-2,-.6,.25,1.5],
  '10.1':[4,.8,.25,.3,.7,.2,.5], '10.2':[4,.65,.4,.8,.45,.2,.35],
  '10.3':[5,.48,.6,.45,.5,.3,.55], '10.4':[5,.48,.6,.44,.35,.4,.55],
  '10.5':[6,.25,.17,.5,.25,.75,.17,.08], '10.6':[6,.75,.5,.5,.3,.75,.3],
  '10.7':[7,.8,.7,.6,.7,.9,.4,.4,.3,.8,.5, .1,.4,.1,.7,.2,.4,.3,.6,.9,.9, .8,.4,.3,.3,.3,.15,.7,.55,.3,.3],
  '15.1':[10,144,111,135,120,147,114], '15.2':[10,39,19,22,25,24,40],
  '16.1':[11,30,3,24,2,6,4], '16.2':[11,240,48,12,168,60,120],
  '16.3':[12,4.8,3.92,12,6.72,9.6,2.4], '16.4':[12,36,28,42,38.5,17,44],
  '17.1':[13,53,72,62,70,55,57], '17.2':[13,70,80,56,78,82,72],
  '17.3':[14,67,59,75,61,73,63], '17.4':[14,720,16,24,140,40,240],
  '17.5':[15,2,3,3,4,3,4], '17.6':[15,3.5,7,5,6.5,14,8],
  '17.7':[16,38,16,22,50,32,17], '17.8':[16,61,71,69,63,67,66],
  '17.9':[17,78,93,99,84,96,108],
  // Check interval selections against the original expressions, including poles.
  '20.1':[17,...[7,5,9,8,3,6].map(n=>x=>(n-x)*(x*x-n*n)>=0)],
  '20.2':[17,...[[4,1,-20],[1,5,-6],[3,2,-15],[2,2,-8],[5,1,-30],[3,4,-21]]
    .map(([n,a,b])=>x=>(n-x)*(x*x+a*x+b)>=0)],
  '20.3':[18,...[[1,-30,1,-12],[2,-15,-4,3],[3,-18,-5,6],[1,-12,1,-20],[-4,-21,-9,14],[3,-4,-6,5]]
    .map(([a,b,c,d],i)=>x=>(x*x+a*x+b)*(x*x+c*x+d)*(i===5?-1:1)<=0)],
  '20.4':[18,...[64,25,16,9,36,49].map(n=>x=>x!==0&&x<=n/x)],
  '20.5':[18,...[4,3,2,7,5,6].map(n=>x=>x!==n&&x*x/(x-n)<=x)],
  '20.6':[18,...[[2,5],[1,3],[1,2],[1,7],[1,6],[3,4]].map(([a,b])=>x=>x!==0&&x!==b&&1/(a*x)>=1/(x-b))],
  '20.7':[19,...[[3,-18,27,7],[1,-8,15,-3],[2,-16,32,6],[1,-9,20,-4],[1,-10,24,-4],[3,-24,48,8]]
    .map(([a,b,c,d])=>x=>x!==-d&&(a*x*x+b*x+c)/(x+d)<=0)],
  '20.8':[19,...[[4,6,4,8,2],[6,5,2,8,3],[8,9,5,13,4],[6,7,4,10,3],[8,9,5,13,4],[4,7,5,9,2]]
    .map(([p,b,c,d,k])=>{
      assert(p+c===d && k!==1 && b!==c); // x=p gives 1=k or a zero denominator.
      return [d-b+(b-c)/k,b];
    })]
};
const zones = '1101 0111 0110 0111 1011 1100 1100 1000 1011 1100 0001 0001 0100 0111 0010 0001 0110 1011 1011 1110 1101 0100 1000 1000 1000 0010 0111 0110 0110 1000'.split(' ');
assert.equal(groups.length,37);
assert.deepEqual(Array.from(groups,g=>g.id), Object.keys(key));
let count=0, steps=0;
for (const g of groups) {
  const {id,tasks}=g, [page,...answers]=key[id];
  assert(g.title && g.page===page && tasks.length===answers.length,id);
  tasks.forEach((t,i)=>{
    count++;
    const tag=id+'/'+(i+1), expected=answers[i], last=t.steps.at(-1);
    const offset=id==='10.7'?Math.floor(i/10):Number(id==='20.6'&&i>=4);
    assert.equal(t.page??g.page,page+offset,tag);
    assert(t.q && t.steps.length>=2 && !/undefined|NaN/.test(JSON.stringify(t)),tag);
    for (const s of t.steps) {
      steps++;
      assert(s.q && s.h && s.why && [s.a].flat().every(Number.isFinite),tag);
      if (s.c) assert(s.c[s.a] && new Set(s.c).size===s.c.length,tag);
      if (s.wrong) assert(!Object.hasOwn(s.wrong,s.a),tag);
      if (Array.isArray(s.a) && !s.line && !s.euler) assert.equal(s.labels.length,s.a.length,tag);
    }
    if (id==='10.7') {
      assert.equal(t.steps[0].euler.length,4,tag);
      assert.equal(t.steps[0].a.join(''),zones[i],tag);
    }
    if (typeof expected==='function') {
      const {line,a}=last;
      assert(line.every((x,j)=>Number.isInteger(x)&&Math.abs(x)<=9&&(!j||line[j-1]<x)),tag);
      assert.equal(a.length,2*line.length+1,tag);
      // All zeros and poles in these examples are integers in [-9,9].
      for (let x=-10;x<=10;x+=.5) {
        const slot=2*line.filter(r=>x>r).length+Number(line.includes(x));
        assert.equal(a[slot],Number(expected(x)),tag+' at x='+x);
      }
    } else if (Array.isArray(expected)) assert.deepEqual([...last.a],expected,tag);
    else assert.equal(last.a,expected,tag);
  });
}
assert.equal(count,247);
assert(read('oge/index.html').includes('href="'+route+'"'));
for(const name of ['navigator-data','navigator-widget']){
  assert(read(route+'index.html').includes('<script defer src="/assets/assistant/'+name+'.js?v=20261105-site1"></script>'));
}
const subjects = {6:'fractions',8:'powers-roots',9:'equations',10:'probability',15:'triangles',16:'circle',17:'quadrilaterals',20:'equations'};
const source=read('assets/assistant/navigator-widget.js');
const start=source.indexOf('/* OGE worksheet entrances.');
assert(start>0);
const wayfinding=source.slice(start,source.indexOf('\n})();',start)+6);
function entry(file, search='', embedded=false, book=false) {
  const self={}, window={self,top:embedded?{}:self};
  const location={pathname:'/'+file,protocol:'https:',search};
  let inserted;
  const reader={after:link=>{inserted=link.href;}};
  const nav={after:link=>{assert(!book,'Do not interrupt the tab order from the return bar to the book');inserted=link.href;},append:link=>{inserted=link.href;}};
  const document={
    querySelector:q=>book && q==='[data-oge-book-entry], [data-oge-reader-path]' ? reader :
      ['nav.oge-wayfinding','.oge-section-nav'].includes(q)?nav:null,
    createElement:()=>({dataset:{},style:{}})
  };
  vm.runInNewContext(wayfinding,{window,document,location,URLSearchParams});
  return inserted;
}
const widgetTag='src="/assets/assistant/navigator-widget.js?v=20261105-site1"';
assert(read('trainers/oge-course/index.html').includes(widgetTag));
assert.equal(entry('trainers/oge-course/'),route);
assert.equal(entry('trainers/oge-course/index.html'),route);
for (const [n,slug] of Object.entries(subjects)) {
  const file='trainers/oge-task'+n+'-'+slug+'.html', first=groups.find(g=>g.n===n);
  assert(read(file).includes(widgetTag),file);
  assert.equal(entry(file),route+'#'+first.id+'/1',file);
  for (const q of ['', '?edition=79']) assert.equal(entry(file,q,false,true),route+'#'+first.id+'/1',file);
  for (const q of ['?board=1','?learning=1','?mode=exam','?room=42']) assert.equal(entry(file,q),undefined);
  assert.equal(entry(file,'',true),undefined);
}
assert.equal(entry('trainers/oge-task7-number-line.html'),undefined);
assert(read('sitemap.xml').includes('<loc>https://mathexam.space'+route+'</loc>'));
console.log('OK: '+groups.length+' types, '+count+' tasks, '+steps+' steps and 10 entry links.');
