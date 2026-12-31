'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {runInNewContext} = require('node:vm');

const window = {};
for (const name of ['sim-practice', 'sim-records']) {
  runInNewContext(readFileSync(require.resolve('../../geometry-course/assets/' + name + '.js'), 'utf8'), {window});
}
const {SimPractice: tasks, SimRecords: records} = window;

function near(x, y, epsilon = 1e-8) {
  assert.ok(Math.abs(x - y) < epsilon, x + ' ≠ ' + y);
}
const xy = s => s.split(',').map(Number);
const points = s => s.split(' ').map(xy);
const triangles = ({svg}) => [...svg.matchAll(/<polygon points="([^"]+)"/g)].map(m => points(m[1]));
const segments = ({svg}) => [...svg.matchAll(/<path d="M([\d.,]+)L([\d.,]+)"/g)].map(m => [xy(m[1]),xy(m[2])]);
const distance = ([x,y],[a,b]) => Math.hypot(x-a,y-b);
const sides = ([a,b,c]) => [distance(a,b),distance(b,c),distance(c,a)];
const heron = (a,b,c) => {
  const p = (a+b+c)/2;
  return Math.sqrt(p*(p-a)*(p-b)*(p-c));
};

test('Every point has two distinct, answerable tasks with contextual feedback', () => {
  assert.deepEqual(Object.keys(tasks), Array.from({length:13}, (_,n) => String(n+63)));
  const titles = new Set(), drawings = new Set();
  for (const pair of Object.values(tasks)) {
    assert.equal(pair.length, 2);
    for (const task of pair) {
      titles.add(task.title);
      drawings.add(task.svg);
      assert.match(task.svg, /^<svg viewBox="0 0 400 \d+" role="img" aria-label="[^"]+"/);
      assert.doesNotMatch(task.svg, /NaN|Infinity|undefined|<script|<image|<foreignObject|\son\w+=/i);
      for (const key of ['title','prompt','label','hint','retry','solution']) {
        assert.match(task[key], /[А-Яа-яёЁ]/);
      }
      assert.equal(records.response(task, ''), null);
      assert.equal(records.response(task, '1/0'), null);
      const input = String(task.answer).replace('.', ',');
      assert.equal(records.response(task,input).right, true);
      assert.ok(Object.keys(task.wrong).length >= 2);
      for (const [value, feedback] of Object.entries(task.wrong)) {
        assert.equal(records.response(task,value).right, false);
        assert.match(feedback, /[А-Яа-яёЁ]/);
        assert.notEqual(feedback, task.hint);
      }
      if (task.choices) {
        assert.equal(new Set(task.choices).size, task.choices.length);
        assert.equal(records.response(task, String(task.choices.length)), null);
        for (const i of task.choices.keys()) {
          assert.equal(Object.hasOwn(task.wrong,i), i !== task.answer);
        }
      } else {
        assert.equal(records.response(task, String(task.answer*4)+'/4').right, true);
        assert.equal(records.response(task, String(task.answer + .001)).right, false);
      }
    }
  }
  assert.equal(titles.size,26);
  assert.equal(drawings.size,26);
});

test('23 numeric keys from givens, including alternate solutions for 65, 67, 68, 71 and 74', () => {
  const expected = [
    [24 - 24*3/8, 175/(100/4)],
    [8/(6/9), 10/(24/36)],
    [9 * ((2*12/6)*9/6) / 2 - 12, 10*Math.sqrt(8/50)],
    [18 - 18*4/12, 12*(1+6/9)],
    [Math.sqrt(5**2+7**2-2*5*7*(14**2+10**2-12**2)/(2*14*10)), null],
    [null, 20*heron(6,7.5,9)/heron(4,5,6)],
    [(16+14-20)/2, 3.5*4],
    [18 - 18*2/3, Math.hypot(30,40)/2],
    [6**2/4, Math.hypot(9,Math.sqrt(9*16))],
    [35*8/(5+7+8), null],
    [9*(2/3), 24*(6/9)],
    [15*.6, 1/Math.tan(Math.asin(.8))],
    [Math.asin(12/24)*180/Math.PI, 2*Math.sqrt(3)*Math.tan(Math.PI/3)/Math.tan(Math.PI/4)]
  ];
  let checked = 0;
  for (const [i,pair] of expected.entries()) {
    for (const [j,result] of pair.entries()) {
      const task = tasks[63+i][j];
      assert.equal(!!task.choices, result===null);
      if (result !== null) {
        near(task.answer,result);
        checked++;
      }
    }
  }
  assert.equal(checked,23);
});

test('Three decisions follow from the givens, independently of button order', () => {
  const angle = tasks[67][1], badges = tasks[68][0], construction = tasks[72][1];
  const common = [...'MN'].find(letter => 'MP'.includes(letter));
  assert.equal(angle.choices[angle.answer], '∠' + common);

  // Read the actual scales of all three pictures, not their printed captions.
  const ratios = triangles(badges).map(t => sides(t).sort((a,b) => a-b));
  const matches = ratios.map(([x,y,z]) => Math.abs(x/z - 5/8) < .001 && Math.abs(y/z - 7/8) < .001);
  assert.equal(matches.filter(Boolean).length,1);
  assert.equal(badges.answer, matches.indexOf(true));
  assert.equal(badges.choices[badges.answer], 'Б');

  const [[O,A,B]] = triangles(construction);
  near(distance(O,A)/distance(O,B),12/9,.001);
  const [a,b,c] = sides([O,A,B]).sort((a,b) => a-b);
  assert.ok(a*a + b*b > c*c); // The perpendicular distractor cannot work.
  assert.match(construction.choices[construction.answer], /параллельную AB/);
});

test('All right-angle squares have two equal interior sides and touch the actual rays', () => {
  const expected = {70:[0,1],71:[2,2],73:[3,3],74:[1,1],75:[1,1]};
  for (const [n,pair] of Object.entries(tasks)) {
    for (const [i,task] of pair.entries()) {
      const marks = [...task.svg.matchAll(/<polyline data-right-angle="([^"]+)" points="([^"]+)"/g)];
      assert.equal(marks.length, expected[n]?.[i] || 0,task.title);
      if (!marks.length) continue;
      const edges = segments(task);
      for (const [a,b,c] of triangles(task)) edges.push([a,b],[b,c],[c,a]);
      // The river banks are horizontal paths rather than triangle sides.
      for (const [,x,y,end] of task.svg.matchAll(/M([\d.]+) ([\d.]+)H([\d.]+)/g)) {
        edges.push([[+x,+y],[+end,+y]]);
      }
      for (const [,v,list] of marks) {
        const vertex = xy(v), [a,c,b] = points(list);
        const d = distance(vertex,a);
        assert.ok(d >= 10);
        for (const side of [distance(vertex,b),distance(a,c),distance(c,b)]) near(side,d,.025);
        near(distance(a,b),Math.SQRT2*d,.025);
        near(distance(vertex,c),Math.SQRT2*d,.025);
        for (const point of [a,b]) {
          const onEdge = ([u,w],pt) => Math.abs(distance(u,pt)+distance(pt,w)-distance(u,w))<.001;
          assert.ok(edges.some(edge => onEdge(edge,point) && onEdge(edge,vertex)), task.title);
        }
      }
    }
  }
});

// Measure the shipped SVGs in the same units as their givens. Only the
// display coordinates are rounded (to 0.01), never the answer keys.
function checkLengths(list, lengths) {
  assert.equal(list.length, lengths.length);
  const scale = list[0]/lengths[0];
  for (const [i,x] of list.entries()) near(x/scale,lengths[i],.003);
}
const lengths = task => segments(task).map(edge => distance(...edge));
const midpoint = ([x,y],[a,b]) => [(x+a)/2,(y+b)/2];
function area([a,b,c]) {
  return Math.abs((a[0]-b[0])*(a[1]-c[1]) - (a[1]-b[1])*(a[0]-c[0]))/2;
}

test('63–65 · same linear scales, matching reflected edges, true perimeters and areas', () => {
  const [cable,poster] = tasks[63], [mirror,frames] = tasks[64], [sails,stencil] = tasks[65];
  const horizontal = task => segments(task).filter(([a,b]) => a[1]===b[1]).map(edge => distance(...edge));
  checkLengths(horizontal(cable).slice(0,4), [3,5,3,5]);
  checkLengths(horizontal(poster), [4,4,7,7]);

  const [original,reflected] = triangles(mirror);
  checkLengths([...sides(original),...sides(reflected)], [6,8,9,9,12,13.5]);
  const [big,small] = triangles(frames);
  const perimeter = t => sides(t).reduce((a,b) => a+b);
  checkLengths([perimeter(big),perimeter(small),sides(big)[2],sides(small)[2]],[36,24,15,10]);

  const [oldSail,newSail] = triangles(sails), [outline,piece] = triangles(stencil);
  function areaFromBase(t,base) { return area(t)*(base/sides(t)[2])**2; }
  near(areaFromBase(oldSail,6),12,.003);
  near(areaFromBase(newSail,9)-areaFromBase(oldSail,6),15,.003);
  near(areaFromBase(outline,4),8,.003);
  near(areaFromBase(piece,10),50,.003);
  const similar = (a,b,k) => sides(a).forEach((x,i) => near(sides(b)[i]/x,k,.001));
  similar(oldSail,newSail,1.5);
  similar(outline,piece,2.5);
});

test('66–68 · two angles, swapped correspondence around A and the scaled paint surfaces', () => {
  const [crossbar,rails] = tasks[66], [swapped,hinge] = tasks[67], paint = tasks[68][1];
  const [[A,B,C]] = triangles(crossbar), [[D,E]] = segments(crossbar);
  checkLengths([distance(A,D),distance(D,B),distance(B,C),distance(D,E)],[8,4,18,12]);
  near(D[1],E[1]);
  near(B[1],C[1]);
  const [[a,o,c],[b,p,d]] = triangles(rails);
  near(distance(o,p),0);
  checkLengths([distance(a,o),distance(o,b),distance(o,d),distance(c,d)],[6,9,12,20]);
  near(distance(a,o)+distance(o,b),distance(a,b),.001);
  const [large,small] = triangles(swapped);
  checkLengths([...sides(large),...sides(small)],[14,12,10,5,6,7]);
  const [before,after] = triangles(hinge);
  checkLengths([sides(before)[0],sides(before)[2],sides(after)[0],sides(after)[2]],[7,5,14,10]);
  const [plate,copy] = triangles(paint);
  checkLengths([...sides(plate),...sides(copy)],[6,5,4,9,7.5,6]);
  near(area(copy)/area(plate)*20,45,.005);
});

test('69–72 · halfway marks, centroid, projections and the construction factor', () => {
  const [park,tiers] = tasks[69], [plate,seats] = tasks[70];
  const [[A,B,C]] = triangles(park), [[M,N]] = segments(park);
  for (const [p,q] of [[M,midpoint(A,B)],[N,midpoint(B,C)]]) near(distance(p,q),0,.01);
  checkLengths([...sides([A,B,C]),distance(M,N)],[16,14,20,10]);

  const [[a,b,c]] = triangles(tiers), [[u,v],[m,n]] = segments(tiers);
  for (const [p,q] of [[u,midpoint(a,m)],[v,midpoint(a,n)],[m,midpoint(a,b)],[n,midpoint(a,c)]]) {
    near(distance(p,q),0,.01);
  }
  const [triangle] = triangles(plate);
  const centroid = [0,1].map(i => triangle.reduce((sum,p) => sum+p[i],0)/3);
  const [g,foot] = segments(plate)[2];
  near(distance(g,centroid),0,.01);
  near(distance(foot,midpoint(triangle[1],triangle[2])),0,.01);
  checkLengths(sides(triangles(seats)[0]),[50,40,30]);

  for (const [i,t] of tasks[71].entries()) {
    const [[left,top,right]] = triangles(t), [[from,to]] = segments(t);
    near(distance(top,from),0);
    checkLengths([distance(left,to),distance(to,right),distance(top,to),distance(left,top)],
      i ? [9,16,12,15] : [4,9,6,Math.sqrt(52)]);
  }
  const frame = tasks[72][0];
  checkLengths([...sides(triangles(frame)[0]),...lengths(frame)], [8,7,5,14,8.75,12.25]);
});

test('73–75 · solar direction, river survey and exact trigonometric ratios', () => {
  const [shadows,river] = tasks[73], [mast,other] = tasks[74], [lift,roof] = tasks[75];
  const shadow = lengths(shadows);
  checkLengths([shadow[0],shadow[1],shadow[3],shadow[4],shadow[6],shadow[7]],[2,2,2,3,6,9]);
  const [[A,B,C],[E,D]] = triangles(river);
  checkLengths([distance(A,B),distance(B,C),distance(C,D),distance(D,E)], [16,24,9,6]);
  near(distance(A,C)+distance(C,E),distance(A,E));
  checkLengths(sides(triangles(mast)[0]),[12,9,15]);
  checkLengths(sides(triangles(other)[0]),[5,4,3]);
  checkLengths(sides(triangles(lift)[0]),[24,12,12*Math.sqrt(3)]);
  const [[left,top,right]] = triangles(roof), [[,H]] = segments(roof);
  checkLengths([distance(left,H),distance(H,top),distance(H,right)], [6,6,2*Math.sqrt(3)]);
});
