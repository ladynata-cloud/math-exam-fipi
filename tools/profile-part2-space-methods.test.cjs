'use strict';
// node tools/profile-part2-space-methods.test.cjs [course directory]
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const dir = path.resolve(process.argv[2] || path.join(__dirname, '../ege-profil/space-methods'));
const files = [
  ['vector-lessons.js', 'MEVectorLessons', 'v', 10],
  ['coordinate-lessons.js', 'MECoordinateLessons', 'c', 12],
  ['challenges.js', 'MEChallenges', 'm', 7]
];
const lessons = new Map(), tasks = new Set(), bank = new Set(), failed = [];
const tags = new Set(['Векторы','Координаты','Проекции','Объёмы','Сечения','Углы','Расстояния','Площади','Отношения']);
let steps = 0, scenes = 0, choices = 0, points = 0, reference = 0;
function test(id, fn) {
  try { fn(); } catch (e) { failed.push(id + ' — ' + e.message); }
}
const list = (arr, min, label) => assert(Array.isArray(arr) && arr.length >= min, label + ' (min ' + min + ')');
const text = (v, label) => assert(typeof v === 'string' && v.trim() &&
  !/\[object Object\]|\b(?:undefined|NaN|Infinity)\b|<\/?[a-z]+(?:\s[^>]*)?>/i.test(v), label + ': ' + v);
const unique = (arr, label) => assert.equal(new Set(arr).size, arr.length, label + ' repeats');
const close = (actual, expected) => assert(Number.isFinite(actual) && Number.isFinite(expected) &&
  Math.abs(actual - expected) < 1e-8 * Math.max(1, Math.abs(expected)), actual + ' != ' + expected);

// Deliberately independent from the UI. Evaluate the small grammar used by the keys.
function value(raw) {
  assert(['number','string'].includes(typeof raw), 'expected numeric key: ' + JSON.stringify(raw));
  const s = String(raw).replace(/\s/g, '').replace(/−/g, '-').replace(/·/g, '*').replace(/√/g, 'sqrt');
  let i = 0;
  function atom() {
    if (s[i] === '(') {
      i++;
      const v = sum();
      assert.equal(s[i++], ')', 'unclosed group in ' + raw);
      return v;
    }
    if (s.startsWith('sqrt', i)) { i += 4; return Math.sqrt(atom()); }
    const m = /^(?:\d+(?:\.\d*)?|\.\d+)/.exec(s.slice(i));
    assert(m, 'invalid number: ' + raw);
    i += m[0].length;
    return Number(m[0]);
  }
  function factor() {
    if (s[i] === '-' || s[i] === '+') return (s[i++] === '-' ? -1 : 1) * factor();
    const v = atom();
    if (s[i] === '^') { i++; return v ** factor(); }
    return v;
  }
  function product() {
    let v = factor();
    while (s[i] === '*' || s[i] === '/') v = s[i++] === '*' ? v * factor() : v / factor();
    return v;
  }
  function sum() {
    let v = product();
    while (s[i] === '+' || s[i] === '-') v += (s[i++] === '+' ? 1 : -1) * product();
    return v;
  }
  const result = sum();
  assert(i === s.length && Number.isFinite(result), 'invalid expression: ' + raw);
  return result;
}

const vec = (a,b) => b.map((n,i) => n - a[i]);
const dot = (a,b) => a.reduce((v,n,i) => v + n * b[i], 0);
const cross = (a,b) => a.map((_,i) => a[(i+1)%3]*b[(i+2)%3] - a[(i+2)%3]*b[(i+1)%3]);
const norm = a => Math.hypot(...a);
function unit(a) {
  const l = norm(a);
  assert(l > 1e-10, 'zero vector');
  return a.map(v => v/l);
}
function coords(p, names, min, label) {
  list(names, min, label);
  unique(names, label);
  return names.map(k => {
    assert(Object.hasOwn(p, k), 'missing point ' + k + ' in ' + label);
    return p[k];
  });
}
function polygon(p, names) {
  const pts = coords(p, names, 3, 'polygon');
  const [a,b,c] = pts, n = unit(cross(vec(a,b),vec(a,c)));
  for (let i=0; i<pts.length; i++) {
    const x = pts[i], y = pts[(i+1)%pts.length];
    close(dot(vec(a,x),n), 0);
    for (const z of pts) assert(dot(cross(vec(x,y),vec(x,z)), n) >= -1e-8,
      'not cyclic/convex: ' + names.join(' '));
  }
  return n;
}
function marks(p, m) {
  for (const kind of ['arrows','segments']) for (const pair of m[kind] || []) {
    const [a,b] = coords(p, pair, 2, kind);
    assert(pair.length === 2 && norm(vec(a,b)) > 1e-10, 'bad ' + kind + ' ' + pair);
  }
  for (const angle of m.angles || []) {
    const [a,b,c] = coords(p, angle, 3, 'angle');
    assert(angle.length === 3 && Math.abs(dot(unit(vec(b,a)),unit(vec(b,c)))) < 1e-8,
      'right angle expected: ' + angle.join(' '));
  }
  if (m.shade) polygon(p, m.shade);
}
function scene(s) {
  const p = s.points, names = Object.keys(p);
  assert(names.length >= 2, 'empty drawing');
  for (const k of names) {
    text(k, 'point');
    assert(Array.isArray(p[k]) && p[k].length === 3 && p[k].every(Number.isFinite), 'bad coordinates: ' + k);
  }
  unique(names.map(k => p[k].join(',')), '3D point');
  if (s.hidden) coords(p,s.hidden,0,'hidden');
  list(s.faces, 0, 'faces');
  const hull = new Set(s.faces.flat()), edges = new Map();
  for (const f of s.faces) {
    const n = polygon(p, f);
    // Only body vertices should be considered. Projection feet and normals can lie outside it.
    const d = [...hull].map(k => dot(n, vec(p[f[0]],p[k])));
    assert((Math.min(...d) >= -1e-8) !== (Math.max(...d) <= 1e-8),
      'degenerate hull or non-supporting face ' + f);
    f.forEach((k,i) => {
      const edge = [k,f[(i+1)%f.length]].sort().join('|');
      edges.set(edge,(edges.get(edge) || 0) + 1);
    });
  }
  for (const [edge,count] of edges) assert.equal(count, 2, 'faces at ' + edge);
  if (s.faces.length) assert.equal(hull.size - edges.size + s.faces.length, 2, 'Euler characteristic');
  marks(p, s);
  scenes++;
}
function question(q, s, guided) {
  text(q.hint, 'hint');
  text(guided ? q.why : q.solution, 'reasoning');
  if (q.errors) for (const message of Object.values(q.errors)) text(message,'feedback');
  if (q.options) {
    assert(guided, 'transfer must require a constructed answer');
    list(q.options, 2, 'choices');
    unique(q.options.map(x => x.trim()), 'choice');
    assert(q.options.includes(q.a), 'answer missing in choices');
    for (const o of q.options) {
      text(o, 'choice');
      if (o !== q.a) text(q.errors?.[o], 'no feedback for ' + o);
    }
    choices++;
  } else if (q.type === 'points') {
    assert(guided, 'point choice outside lesson');
    coords(s.points, q.a, 1, 'selected points');
    points++;
  } else if (q.type === 'tuple') {
    list(q.a, 2, 'tuple');
    q.a.forEach(value);
  } else {
    value(q.a);
  }
  if (q.mark) marks(s.points, q.mark);
}
function checkProblem(s) {
  text(s,'problem');
  const key = s.replace(/\s/g, '');
  assert(!tasks.has(key), 'repeated problem: ' + s);
  tasks.add(key);
}
const content = Object.create(null);
function load(file,context) {
  vm.runInNewContext(fs.readFileSync(path.join(dir,file),'utf8'), context,
    {filename:file,timeout:3000,contextCodeGeneration:{strings:false,wasm:false}});
}
function entry(l, prefix, index) {
  const isBank = prefix === 'b';
  test(isBank ? String(l?.id || 'bank item '+index) : prefix+index, () => {
    if (isBank) {
      assert(/^b[a-z0-9_-]+$/.test(l.id), 'bank task must open in the b route');
      bank.add(l.id);
    } else assert.equal(l.id,prefix+index);
    assert(!lessons.has(l.id), 'duplicate ID');
    lessons.set(l.id,l);
    for (const k of ['title','goal','rule','theory']) text(l[k], k);
    checkProblem(l.problem);
    test(l.id+' scene', () => scene(l.scene));
    list(l.steps,4,'steps');
    l.steps.forEach((q,j) => test(l.id+' step '+(j+1), () => {
      text(q.q, 'question');
      question(q, l.scene, true);
      steps++;
    }));
    list(l.methods,isBank || prefix === 'm' ? 2 : 1,'solution methods');
    for(const m of l.methods) { text(m.title, 'method'); text(m.text, 'solution'); }
    unique(l.methods.map(m => m.text.trim()), 'method text');
    list(l.proof,2,'proof checks');
    l.proof.forEach(x => text(x,'proof item'));
    if (isBank) {
      assert(/а\).+б\)/su.test(l.problem), 'missing а) or б)');
      list(l.tags,2,'tags');
      unique(l.tags,'tag');
      assert(l.tags.length <= 5 && l.tags.every(k => tags.has(k)), 'unknown tags: ' + l.tags);
      list(l.prep,1,'prep');
      unique(l.prep,'prep');
      for(const key of l.prep) assert(/^[cv]/.test(key) && lessons.has(key), 'no lesson ' + key);
      assert(l.source, 'missing source');
      if ('source' in l) {
        text(l.source.name, 'attribution');
        const url = new URL(l.source.url);
        assert.equal(url.protocol, 'https:');
        assert(url.pathname !== '/' || url.search || url.hash, 'source should lead to the problem');
      }
      text(l.final.q,'final question');
      close(value(l.final.a),value(l.steps.at(-1).a));
      return;
    }
    for(const kind of ['transfer','later']) test(l.id+' '+kind, () => {
      const q = l[kind];
      checkProblem(q.problem);
      if(q.scene) scene(q.scene);
      question(q, q.scene, false);
    });
  });
}
for (const [file,name,prefix,min] of files) test(file, () => {
  load(file,content);
  const rows = content[name];
  list(rows,min,name);
  rows.forEach((l,i) => entry(l,prefix,i+1));
});
const banks = fs.readdirSync(dir).filter(f => /^bank-.+\.js$/.test(f)).sort();
// For a complete site, load the same bank files in the same order as index.html.
const indexPath = path.join(dir,'index.html');
if (fs.existsSync(indexPath)) test('index.html scripts', () => {
  const html = fs.readFileSync(indexPath,'utf8');
  const scripts = [...html.matchAll(/<script\b[^>]*\bsrc=["'](?:\.\/)?([^"?#']+)/gi)].map(m => m[1]);
  const main = scripts.indexOf('course.js');
  assert(main >= 0, 'course.js missing');
  for (const name of ['math.js','scene.js',...files.map(f => f[0]),...banks]) {
    assert(scripts.indexOf(name) >= 0 && scripts.indexOf(name) < main, name + ' missing or loaded too late');
  }
  const linked = scripts.filter(s => /^bank-.+\.js$/.test(s));
  assert.deepEqual([...linked].sort(),banks,'bank scripts in index.html');
  banks.sort((a,b) => linked.indexOf(a)-linked.indexOf(b));
});
for (const file of banks) test(file, () => {
  const previous = [...(content.MEBank || [])];
  load(file,content);
  list(content.MEBank, previous.length + 1, 'bank tasks');
  previous.forEach((l,i) => assert.equal(content.MEBank[i],l,'bank file replaced previous tasks'));
  content.MEBank.slice(previous.length).forEach((l,i) => entry(l,'b',i+previous.length+1));
});

// Every scalar and component of every tuple must be representable in the real input field.
let fields = 0;
test('math.js', () => {
  const context = Object.create(null);
  vm.runInNewContext(fs.readFileSync(path.join(dir,'math.js'),'utf8'), context,
    {filename:'math.js', timeout:3000, contextCodeGeneration:{strings:false,wasm:false}});
  const math = context.MEMath;
  for (const [a,b] of [['1/2','0,5'],['√12/2','sqrt(3)'],['(3/4)^2','9/16'],['−3','-3']])
    test(a, () => assert(math.eq(a,b), a + ' should equal ' + b));
  for (const s of ['',' ','1 2','5.1.2','1/0','sqrt(-1)','(2+3','2^','NaN','Infinity','ab'])
    test('reject ' + JSON.stringify(s), () => assert(Number.isNaN(math.read(s)) && !math.eq(s, '0'), 'invalid answer accepted'));
  for (const [id,l] of lessons) {
    const input = [...l.steps,...(bank.has(id) ? [l.final] : [l.transfer,l.later])];
    input.forEach((q,index) => test(id+' field '+(index+1), () => {
      if (q.options || q.type === 'points') return;
      for (const key of [q.a].flat()) {
        const expected = value(key), s = String(key);
        close(math.read(s),expected);
        assert(math.eq(s,s), 'rejects own key ' + s);
        assert(!math.eq(String(expected+1),s), 'accepts off-by-one for ' + s);
        fields++;
      }
      if (q.type !== 'tuple') {
        for (const wrong of Object.keys(q.errors || {}))
          assert(!math.eq(wrong,String(q.a)), 'valid answer marked wrong: ' + wrong);
      }
    }));
  }
});

// Mount on a small SVG sink to check the renderer contract without a browser.
// This verifies finite SVG coordinates, not perceptual quality or hit targets.
let renders = 0;
test('scene.js', () => {
  const context = Object.create(null);
  vm.runInNewContext(fs.readFileSync(path.join(dir,'scene.js'),'utf8'), context,
    {filename:'scene.js',timeout:3000,contextCodeGeneration:{strings:false,wasm:false}});
  for (const [id,lesson] of lessons) for (const [stage,item] of [
    ['main',lesson], ['transfer',lesson.transfer], ['later',lesson.later]
  ]) if (item?.scene) test(id+' '+stage+' SVG', () => {
    const g = {innerHTML:''};
    const svg = {firstElementChild:g,addEventListener(){},removeEventListener(){},remove(){},style:{}};
    const check = () => {
      assert(g.innerHTML.includes('<text') && !/NaN|undefined|Infinity/.test(g.innerHTML), 'invalid SVG');
      renders++;
    };
    const model = context.MEScene.mount({firstElementChild:svg},item.scene,{interactive:true});
    check();
    const mark = {angles:[],segments:[],arrows:[]};
    for (const q of item.steps || []) {
      if (q.type === 'points') for (const k of q.a)
        assert(g.innerHTML.includes('data-me-point="'+k+'"'), 'requested but hidden: '+k);
      if (q.mark) {
        for (const k of ['angles','segments','arrows']) mark[k].push(...(q.mark[k] || []));
        if (q.mark.shade) mark.shade = q.mark.shade;
        model.update({mark});
        check();
      }
    }
    for (const k of item.scene.hidden || []) {
      assert(g.innerHTML.includes('data-me-point="'+k+'"'), 'never revealed: '+k);
    }
    model.top();
    check();
    model.destroy();
  });
});

// Independent geometric oracles for selected exercises. The last two keys are the
// immediate and delayed transfer exercises. Indices of guided questions start at 1.
const covered = new Set();
function expect(id, key, result) {
  test(id+' reference '+key, () => {
    const l = lessons.get(id);
    const raw = (typeof key === 'number' ? l.steps[key-1] : l[key]).a;
    const actual = [raw].flat().map(value), wanted = [result].flat();
    assert.equal(actual.length,wanted.length);
    wanted.forEach((v,i) => close(actual[i], v));
    if (key === 'final') covered.add(id);
    reference++;
  });
}
// Oracle table
const origin = [0,0,0];
function distanceToPlane(p,a,b,c) {
  const normal = unit(cross(vec(a,b),vec(a,c)));
  return Math.abs(dot(normal,vec(a,p)));
}
expect('m1',4,3*4/5);
expect('m1',5,6**2+(3*4/5)**2);
expect('m1',6,distanceToPlane(origin,[3,0,0],[0,4,0],[0,0,6]));
expect('m1','transfer',distanceToPlane([3,3,3],[3,0,0],[0,3,0],[0,0,3]));
expect('m1','later',distanceToPlane([-4,-4,0],[4,-4,0],[4,4,0],[0,0,3]));
const cosine = (a,b) => Math.abs(dot(unit(a),unit(b)));
const planeCos = (a,b,c,d) => {
  const edge = vec(a,b);
  return cosine(cross(edge,vec(a,c)),cross(edge,vec(a,d)));
};
expect('m2',3,(10**2+21**2-17**2)/(2*21));
expect('m2',5,planeCos(origin,[21,0,0],[6,8,0],[6,8,15]));
expect('m2','transfer',6/Math.hypot(3,3));
expect('m2','later',6/(9*12/15));
expect('m3',4,6**3/6);
expect('m3',5,norm(cross([6,0,6],[0,6,6]))/2);
expect('m3',6,distanceToPlane([6,0,0],origin,[6,0,6],[0,6,6]));
expect('m3','transfer',2*Math.sqrt(21*8*7*6)/14);
expect('m3','later',6);
expect('m4',5,norm(vec([2,2,2],[2,0,0]))**2);
expect('m4',7,6*norm(cross([0,-2,-2],[2,0,-2]))/2);
expect('m4','transfer',norm(cross([6,0,0],[0,4,3])));
expect('m4','later',(6/2)**2);
const tetVol = (s,a,b,c) => Math.abs(dot(cross(vec(s,a),vec(s,b)),vec(s,c)))/6;
const tipVol = tetVol([0,0,18],[0,0,12],[6,0,6],[0,4,9]);
expect('m5',5,tipVol);
expect('m5',6,216-tipVol);
expect('m5','transfer',180*(1-2/5)*(1-1/3)/4);
expect('m5','later',96*(1/4+1/2)/2);
expect('m6',5,cosine([3,-3*Math.sqrt(3),2*Math.sqrt(3)],[0,1,0]));
expect('m6','transfer',cosine([6,6,-6],[1,0,0]));
expect('m6','later',cosine([0,6,-8],[0,1,0]));
expect('m7',5,planeCos(origin,[1,1,0],[0,1,1],[1,0,1]));
expect('m7','transfer',Math.abs((3**2+5**2-6**2)/(2*3*5)));
expect('m7','later',planeCos([4,4,4],[8,0,0],origin,[8,8,0]));

// Cartesian coordinates. Compute via lengths, weighted means and projections.
const at = (a, b, t) => a.map((v,i) => v + (b[i]-v)*t);
const apex = (base, left, right) => {
  const x = (left**2 + base**2 - right**2)/(2*base);
  return [x,Math.sqrt(left**2-x**2),0];
};
expect('c1',3,vec([6,0,0],[0,4,3]));
expect('c1',5,Math.hypot(6,4,3));
expect('c1','transfer',vec([5,8,2],[0,0,0]));
expect('c1','later',vec([0,4,4],[4,0,0]));
expect('c2',4,apex(14,13,15));
expect('c2',5,Math.hypot(9,13));
expect('c2','transfer',apex(9,10,17));
expect('c2','later',apex(21,10,17)[1]);
expect('c3',4,at([0,0,12],[6,9,0],1/3));
expect('c3','transfer',at([4,4,12],[0,8,0],3/4));
expect('c3','later',(8-2)/(2-0));
expect('c4',5,at([1,1,3],[5,1,-1],3/4));
expect('c4','transfer',at([-3,2,4],[1,0,2],2));
expect('c4','later',at([0,0,4],[12,8,0],3/12));
const normal = (a,b,i,target) => {
  const v = cross(a,b);
  return v.map(x => x*target/v[i]);
};
expect('c5',6,normal([-3,4,0],[-3,0,6],2,2));
expect('c5','transfer',normal([5,0,5],[0,5,5],2,1));
expect('c5','later',normal([2,1,0],[0,0,3],0,1));
expect('c6',2,normal([6,0,6],[0,6,6],0,1));
expect('c6',3,dot([6,6,6],[1,1,-1]));
expect('c6','transfer',[2,3,6].map(x => 6/x));
expect('c6','later',[0,0,dot([3,-1,2],[2,-1,4])/2]);
const foot = (p,n,d) => p.map((v,i) => v + n[i] * (d-dot(p,n))/dot(n,n));
const degrees = radians => radians*180/Math.PI;
expect('c7',5,foot(origin,[2,1,1],6));
expect('c7',6,distanceToPlane(origin,[3,0,0],[0,6,0],[0,0,6]));
expect('c7','transfer',norm(vec([2,-1,4],foot([2,-1,4],[2,-1,2],1))));
expect('c7','later',foot([4,4,5],[1,2,-2],2));
expect('c8',5,cosine([4,4,4],cross([4,0,4],[0,4,4])));
expect('c8','transfer',cosine([3,4,12],[0,0,1]));
expect('c8','later',degrees(Math.asin(cosine([2,-1,1],[1,3,1]))));
const adjacent = planeCos([3,3,4],[6,0,0],origin,[6,6,0]);
expect('c9',5,adjacent);
expect('c9',6,-adjacent);
expect('c9','transfer',planeCos(origin,[6,0,0],[3,3,4],[6,6,0]));
expect('c9','later',degrees(Math.acos(cosine([1,1,1],[1,-2,1]))));
expect('c10',6,6*Math.hypot(3,3));
expect('c10','transfer',3*Math.hypot(4,4));
expect('c10','later',3);
const lineSeparation = (p,v,q,w) => Math.abs(dot(vec(p,q),unit(cross(v,w))));
expect('c11',5,lineSeparation(origin,[3,0,6],[3,0,0],[0,4,6]));
expect('c11','transfer',lineSeparation(origin,[1,0,0],[2,0,5],[0,1,0]));
expect('c11','later',lineSeparation(origin,[8,8,0],[8,0,0],[0,0,8]));
function cutRatio(x,y,h,f) {
  const s = [x/2,y/2,h], c = [x,y,0];
  const n = cross([x,y*f,0],at(s,[0,y,0],0.5));
  return -dot(s,n)/dot(c,n);
}
expect('c12',6,cutRatio(8,8,6,0.5));
expect('c12','transfer',cutRatio(6,6,9,1/3));
const ratio = cutRatio(10,6,11,0.5);
expect('c12','later',ratio/(1+ratio));

expect('v1',3,3);
expect('v1',4,3);
expect('v1',5,3-3);
expect('v1',6,vec([0,3,0],[5,3,0]));
expect('v1',7,vec([5,3,0],[0,3,0]));
expect('v1','transfer',vec([4,7,3],[0,0,3]));
expect('v1','later',vec([0,2,4],[6,0,0]));
expect('v2',5,Math.hypot(3,4,12));
expect('v2','transfer',0);
expect('v2','later',Math.hypot(2,3,6));
expect('v3',3,vec([0,3,0],[4,0,6]));
expect('v3',5,Math.hypot(4,3,6));
expect('v3','transfer',Math.hypot(6,8));
expect('v3','later',Math.hypot(8,6));
expect('v4',4,-2/3);
expect('v4',5,12*2/3);
expect('v4','transfer',-1/0.5);
expect('v4','later',12*(1-3/9));
expect('v5',4,[1,2/3,1]);
expect('v5',5,at([6,0,4],[6,9,4],2/3));
expect('v5','transfer',vec([1,0,0],at([0,1,0],[0,0,1],0.5)));
expect('v5','later',vec([0,1,0],at(origin,[1,1,1],1/4)));
expect('v6',6,(8/2)*(6/2)/2);
expect('v6','transfer',1);
expect('v6','later',3*Math.sqrt(27/3));
expect('v7',3,3*5*Math.cos(Math.PI/3));
expect('v7',5,Math.hypot(3-5*Math.cos(Math.PI/3),5*Math.sin(Math.PI/3)));
expect('v7','transfer',Math.hypot(4+6*Math.cos(2*Math.PI/3),6*Math.sin(2*Math.PI/3)));
expect('v7','later',(5**2+7**2-8**2)/2);
expect('v8',5,dot([4,4,7],[-4,4,0]));
expect('v8','transfer',dot([3,5,4],[-3,5,0]));
expect('v8','later',-dot([-1,3],[4,-2])/2);
expect('v9',3,dot([-4,0,-4],[0,4,4]));
expect('v9',5,degrees(Math.acos(cosine([-4,0,-4],[0,4,4]))));
expect('v9','transfer',cosine([3,0,4],[0,3,4]));
expect('v9','later',90);
expect('v10',6,distanceToPlane(origin,[6,0,0],[0,6,0],[0,0,6]));
expect('v10','later',distanceToPlane(origin,[2,0,0],[0,4,0],[0,0,4]));
expect('v10','transfer',distanceToPlane([9,9,0],[9,0,0],[0,9,0],[0,0,9]));

// Bank files are optional and additive. Check known examples with independent constructions.
const triangleArea = (a,b,c) => norm(cross(vec(a,b),vec(a,c)))/2;
// Intersect an edge with the plane through P with normal n.
function cut(a,b,p,n) {
  const t = dot(vec(a,p),n)/dot(vec(a,b),n);
  return a.map((x,i) => x + t*(b[i]-x));
}
const quadArea = (a,b,c,d) => triangleArea(a,b,c) + triangleArea(a,c,d);

// Midpoint, median and face-centre configurations in the archived problems.
if (bank.has('b1901')) {
  const h = 6*Math.sqrt(3)/2;
  expect('b1901','final',tetVol([0,0,2],[6,0,1],[3,h,0],[3,h,6]));
}
if (bank.has('b1902')) {
  const co = Math.sqrt((3*Math.sqrt(17))**2-12**2);
  const am = Math.sqrt(13**2-12**2-co**2);
  expect('b1902','final',tetVol([-am,0,0],[am,0,0],[0,2*co,0],[0,co,12]));
}
if (bank.has('b1903')) expect('b1903','final',tetVol([6,0,6],[3,3,0],[0,3,3],[3,6,3]));
if (bank.has('b1904')) {
  const normal = unit(cross([6,6,0],[0,6,6]));
  expect('b1904','final',Math.abs(dot([6,0,0],normal)));
}
if (bank.has('b1905')) {
  const n = cross([4,0,0],[1,Math.sqrt(3),2]);
  const sin = cosine([0,2*Math.sqrt(3),1],n);
  expect('b1905','final',Math.sqrt(1-sin*sin));
}
if (bank.has('b1906')) {
  const h = Math.sqrt(7), s = Math.sqrt(3);
  const q = [2,0,h], m = [3,s,0], n = [2,2*s,h], k = [1,s,2*h];
  const normal = cross(vec(q,m),vec(q,n));
  const p = cut(origin,[4,0,0],q,normal), r = cut([0,0,2*h],[4,0,2*h],q,normal);
  expect('b1906','final',quadArea(p,m,k,r)+triangleArea(m,n,k));
}

if (bank.has('b1907')) {
  const b = [4,-4,0], s = [0,0,14], e = [0,0,14/3], f = [8/3,8/3,14/3];
  const n = cross(vec(e,b),vec(e,f));
  const g = cut(s,[-4,-4,0],e,n), h = cut(s,[-4,4,0],e,n);
  expect('b1907','final',quadArea(b,f,h,g));
}
if (bank.has('b1908')) {
  const a = [16,0,0], b = [0,Math.sqrt(20**2-16**2),0];
  const s = [8,b[1]/2,Math.sqrt(26**2-10**2)];
  expect('b1908','final',planeCos(origin,a,s,b));
}

if (bank.has('b2301')) {
  const a = [4,0,0], b1 = [0,0,4], a1 = [4,0,4], c1 = [2,2*Math.sqrt(3),4];
  const p = [0,0,3], normal = cross(vec(a,[0,0,2]),[3,Math.sqrt(3),0]);
  const hit = (x,y) => cut(x,y,p,normal);
  expect('b2301','final',quadArea(p,hit(b1,c1),hit(c1,a1),hit(a,a1)));
}
if (bank.has('b2302')) {
  // MK·CK = 1−h²/4. The section also meets A₁B₁ and BB₁.
  const m = [1,0,2], k = [3,0,1], c = [2.5,Math.sqrt(3)/2,0];
  const b = [.5,c[1],0], b1 = [.5,c[1],2], n = cross(vec(k,m),vec(k,c));
  const l = cut(b,b1,m,n), p = cut([0,0,2],b1,m,n);
  expect('b2302','final',quadArea(m,k,c,l)+triangleArea(m,l,p));
}
if (bank.has('b2303')) {
  const b = [5,5*Math.sqrt(3),0], c = [5,0,5*Math.sqrt(3)];
  const p = cut(b,c,[4,0,0],vec(c,[10,0,0]));
  expect('b2303','final',norm(vec([4,4*Math.sqrt(3),0],p)));
}
if (bank.has('b2304')) {
  const t = 2/5, ab = 2/(1-t), cd = 2/t;
  expect('b2304','final',t*6*25/(ab*cd));
}
if (bank.has('b2305')) {
  const h = Math.sqrt(12**2-2*6**2), m = [3,3,h/2], n = [8,4,2*h/3], c = [12,12,0];
  const p = cut(origin,[0,12,0],m,cross(vec(m,n),vec(m,c)));
  expect('b2305','final',quadArea(c,n,m,p));
}
if (bank.has('b2306')) {
  // Rebuild with a scalene base and a slanted SO perpendicular to AD.
  // A(0,0), B(2,12), C(7,12), D(7,0) give O(49/12,7).
  const m = [1,6,0], n = [7,6,0], s = [49/12,9,2*Math.sqrt(3)];
  const normal = cross(vec(m,n),[0,2,s[2]]);
  const x = cut(s,origin,m,normal), y = cut(s,[7,0,0],m,normal);
  expect('b2306','final',quadArea(m,n,y,x));
}

if (bank.has('b2401')) expect('b2401','final',Math.sqrt((2*6/Math.sqrt(6))**2-6));
if (bank.has('b2402')) expect('b2402','final',tetVol(origin,[1.5,1.5*Math.sqrt(3),4],[4.5,1.5*Math.sqrt(3),0],[6,0,4]));
if (bank.has('b2403')) {
  const s = [0,0,3*Math.sqrt(7)], a = [-3,-3,0], d = [-3,3,0];
  const n = cross([1.5,1.5,s[2]/2],[3,1,0]);
  expect('b2403','final',norm(vec(cut(a,d,origin,n),cut(s,d,origin,n))));
}
if (bank.has('b2404')) {
  const m = [.5,0,0], n = [0,.75,0], k = [0,.5,.5];
  const normal = cross(vec(m,n),vec(m,k));
  const t = dot(vec([1,0,0],m),normal)/dot([-1,0,1],normal);
  expect('b2404','final',t/(1-t));
}
if (bank.has('b2405')) expect('b2405','final',cosine([5,12,-2*Math.sqrt(14)],[-5,12,0]));
if (bank.has('b2406')) expect('b2406','final',distanceToPlane(origin,[8,0,0],[8,Math.sqrt(15),0],[0,0,15]));

if (bank.has('b2501')) {
  const r = Math.sqrt(2);
  const m = [r,r,0], n = [0,r,r], l = [3*r,2*r,r], p = [r,2*r,3*r];
  expect('b2501','final',triangleArea(m,l,p)+triangleArea(m,p,n));
}
if (bank.has('b2502')) {
  const s = Math.sqrt(3);
  expect('b2502','final',triangleArea([1.5,s/2,Math.sqrt(22)],[.5,s/2,0],[2,s,0]));
}
if (bank.has('b2503')) {
  // AB = BM = 4 and MN = 1. Project BM onto and perpendicular to AB.
  const dx = (4-1)/2, dy = 2*(1+1/4);
  expect('b2503','final',dy/Math.sqrt(4**2-dx**2));
}
if (bank.has('b2504')) expect('b2504','final',triangleArea([0,0,10],[6,0,12],[6,6*Math.sqrt(3),12]));
if (bank.has('b2505')) {
  const areaPerUnit = triangleArea([0,0,.75],[.5,0,1],[.5,Math.sqrt(3)/2,1]);
  expect('b2505','final',Math.sqrt(Math.sqrt(15)/areaPerUnit));
}
if (bank.has('b2506')) {
  const t = Math.cbrt((8*2*Math.sqrt(3)/3)/(18*Math.sqrt(3)));
  expect('b2506','final',(1-t)/t);
}

for (const [id,a,angle] of [['b2601',6,60],['b2602',8,30]]) if (bank.has(id)) {
  const d = a*Math.sqrt(3)/2, mh = d*Math.tan(angle*Math.PI/180);
  expect(id,'final',tetVol([a/2,0,mh],[a,0,0],[a/2,d,0],[a/2,-d,0]));
}
if (bank.has('b2603')) expect('b2603','final',distanceToPlane([12,12,12],[0,0,12],[0,12,10],[12,0,8]));
if (bank.has('b2604')) expect('b2604','final',tetVol(origin,[6,0,2],[0,6,1],[0,0,6]));
if (bank.has('b2605')) {
  const projection = norm(vec([8,0,0],[4,12,0]));
  expect('b2605','final',16**2 * (2*projection*Math.tan(Math.PI/4))/3);
}

assert(bank.size>=31 && covered.size===bank.size, 'incomplete independent bank coverage');
console.log({lessons:lessons.size-bank.size, bank:bank.size, tasks:tasks.size, steps, scenes, renders, choices, points, fields, reference, bankRecomputed:covered.size});
if (failed.length) {
  console.error(failed.join('\n'));
  process.exitCode = 1;
}
