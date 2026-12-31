'use strict';
// Use spatial coordinates independent of the drawings and of the pupils' synthetic solutions.
const test = require('node:test');
const assert = require('node:assert/strict');
const {problems} = require('../../assets/profile-workshops/problems/14.js');
const {checkAnswer} = require('../../assets/profile-workshops/workshop.js');
const {catalog} = require('../../assets/profile-workshops/catalog.js');

const byMethod = Object.fromEntries(problems.map(t => [t.method,t]));
const minus = (a,b) => a.map((v,i) => v-b[i]);
const norm = v => Math.hypot(...v);
const dist = (a,b) => norm(minus(a,b));
const dot = (a,b) => a.reduce((n,x,i) => n+x*b[i],0);
const cross = ([x,y,z],[a,b,c]) => [y*c-z*b,z*a-x*c,x*b-y*a];
const normal = (a,b,c) => cross(minus(b,a),minus(c,a));
const det = (a,b,c) => dot(a,cross(b,c));
const area = (a,b,c) => norm(normal(a,b,c))/2;
const volume = (s,a,b,c) => Math.abs(dot(minus(s,a),normal(a,b,c)))/6;
const at = (a,b,t=.5) => a.map((x,i) => x+(b[i]-x)*t);
const foot = (x,a,b) => {
  const u = minus(b,a);
  return at(a,b,dot(minus(x,a),u)/dot(u,u));
};
const value = task => {
  const [p,q=1] = task.answer.split('/');
  return p/q;
};
const close = (x,y) => assert.ok(Math.abs(x-y)<1e-8,x+' ≠ '+y);

test('One new problem per method, exact grading and distinct error feedback', () => {
  assert.deepEqual(problems.map(t => t.method).sort(),catalog[14].topics.map(t => t[0]).sort());
  for (const t of problems) {
    assert.ok(t.title && t.signal && t.label);
    assert.ok(t.problem[1].startsWith('а)') && t.problem[2].startsWith('б)'));
    assert.ok(t.solution[0].startsWith('а)') && t.solution.some(p => p.startsWith('б)')));
    assert.equal(new Set(t.hints).size,3);
    assert.equal(t.hints.length,3);
    assert.ok([3,4].includes(t.checklist.length) && t.checklist.every(q => q.endsWith('?')));
    const [p,q] = t.answer.split('/').map(Number);
    assert.ok(t.solution.join(' ').includes(t.answer.replace('-','−')));
    for (const raw of [t.answer,(p*2+' ⁄ '+q*2).replace('-','−')]) {
      assert.equal(checkAnswer(t,raw)[0],true);
    }
    for (const raw of ['','0/0','1/0','1;2',String(-p)+'/'+q,t.answer+'0']) {
      assert.equal(checkAnswer(t,raw)[0],false);
    }
    const messages = Object.values(t.mistakes);
    assert.ok(messages.length>=3 && new Set(messages).size===messages.length);
    for (const [wrong,message] of Object.entries(t.mistakes)) {
      assert.deepEqual(checkAnswer(t,wrong),[false,message]);
    }
  }
  assert.equal(checkAnswer(byMethod.section,'220,5')[0],true);
  assert.equal(checkAnswer(byMethod.skew,'9.60')[0],true);
  assert.equal(checkAnswer(byMethod.dihedral,'−0,219512')[0],false);
});

// Infer the affine projection from four vertices of the outline. Check both versions
// against the independently reconstructed solid, including the actual sides of each mark.
function drawing(task,points,outline,extra,marks) {
  assert.equal(task.diagram(),task.diagram(false));
  for (const solved of [false,true]) {
    const svg = task.diagram(solved);
    assert.match(svg,/role="img"\s+aria-label="[^"]+"/);
    assert.doesNotMatch(svg,/NaN|undefined|Infinity/);
    const paths = [...svg.matchAll(/<path ([^>]+ stroke="[^>]+)>/g)].map(([,s]) => ({
      angle:s.match(/data-right-angle="([^"]+)"/)?.[1],
      points:s.match(/\bd="M([^"Z]+)/)[1].split('L').map(p => p.split(',').map(Number))
    }));
    const rim = paths.find(p => p.points.length>=outline.length);
    const [o,x,y,z] = outline.map(name => points[name]);
    const [a,b,c] = [x,y,z].map(p => minus(p,o));
    const d = det(a,b,c);
    assert.ok(Math.abs(d)>1);
    const [u,v,w,r] = rim.points;
    const view = p => {
      const e = minus(p,o);
      return u.map((s,i) => s+(det(e,b,c)*(v[i]-s)+det(a,e,c)*(w[i]-s)+det(a,b,e)*(r[i]-s))/d);
    };
    const screen = Object.fromEntries(Object.entries(points).map(([k,p]) => [k,view(p)]));
    const edges = paths.filter(p => !p.angle).flatMap(({points:list}) =>
      list.slice(1).map((end,i) => [list[i],end]));
    const labels = new Map([...svg.matchAll(/<text x="([^"]+)" y="([^"]+)"[^>]*>([A-Z]₁?)</g)]
      .map(([,x,y,k]) => [k,[+x,+y]]));
    for (const [name,p] of Object.entries(screen)) {
      if (!solved && extra.includes(name)) {
        assert.ok(!labels.has(name) && !svg.match(/aria-label="([^"]+)"/)[1].includes(name));
        assert.ok(!edges.flat().some(q => dist(p,q)<1e-6));
      } else if (!(task.method==='section' && name==='O')) {
        assert.ok(labels.has(name) && dist(labels.get(name),p)<38,'label '+name);
      }
    }
    const squares = paths.filter(p => p.angle);
    assert.deepEqual(squares.map(s => s.angle).sort(),marks[+solved].sort());
    const on = (q,a,b) => Math.abs(dist(q,a)+dist(q,b)-dist(a,b))<1e-6;
    for (const {angle,points:[p,q,r]} of squares) {
      const [x,o,y] = angle.match(/[A-Z]₁?/g);
      close(dot(minus(points[x],points[o]),minus(points[y],points[o])),0);
      const vertex = screen[o];
      close(dist(vertex,p.map((v,i) => v+r[i]-q[i])),0);
      const lengths = [[x,p],[y,r]].map(([k,end]) => {
        assert.ok(on(end,vertex,screen[k]),angle);
        assert.ok(edges.some(([a,b]) => on(vertex,a,b) && on(end,a,b)),angle);
        return dist(end,vertex)/dist(screen[k],vertex)*dist(points[k],points[o]);
      });
      close(...lengths);
      assert.ok(Math.abs(cross([...minus(p,q),0],[...minus(r,q),0])[2])>30,angle);
    }
  }
}

test('Equal edges place the apex above BC, but AK measures the distance to the side face', () => {
  const t = byMethod[''];
  const A = [0,0,0], B = [15,0,0], C = [0,36,0], O = at(B,C);
  const S = [...O.slice(0,2),Math.sqrt(25**2-dot(O,O))];
  for (const v of [A,B,C]) close(dist(S,v),25);
  const n = normal(S,B,C);
  close(dot(n,normal(A,B,C)),0);
  const K = foot(A,B,C);
  close(dist(A,K),180/13);
  close(norm(cross(n,minus(A,K))),0);
  close(Math.abs(dot(S,n))/(norm(n)*norm(S)),value(t));
  drawing(t,{A,B,C,S,O,K},['B','S','C','A'],['O','K'],
    [['BAC'],['BAC','SOC','AKB','AKS']]);
});

test('Two projections onto SC coincide and the selected rays form an obtuse angle', () => {
  const t = byMethod.dihedral;
  const A = [-8,0,0], C = [8,0,0], B = [0,6,0], D = [0,-6,0], S = [-8,0,12];
  const O = at(A,C), H = foot(B,C,S);
  close(dist(H,foot(D,C,S)),0);
  close(dist(C,H),32/5);
  close(dist(C,H)+dist(H,S),dist(C,S));
  for (const v of [B,D]) {
    close(dist(v,S)**2,244);
    close(dist(v,H)**2,1476/25);
  }
  const u = minus(B,H), v = minus(D,H);
  assert.ok(dot(u,v)<0);
  close(dot(u,v)/(norm(u)*norm(v)),value(t));
  close(norm(cross(u,v))/(norm(u)*norm(v)),40/41);
  drawing(t,{A,B,C,D,S,O,H},['S','A','B','C'],['O','H'],
    [['SAB'],['SAB','BOC','BHC','DHS']]);
});

test('The cut removes one quarter and two opposite signed distances have equal magnitude', () => {
  const t = byMethod.distance;
  const A = [0,0,0], S = [0,0,8], B = [15,-8,0], C = [15,8,0];
  const M = at(S,B), N = at(S,C), H = at(B,C), K = at(M,N);
  close(dist(A,B),17);
  close(dist(A,C),17);
  close(dist(B,C),16);
  close(volume(S,A,B,C),320);
  for (const v of [S,B]) close(volume(v,A,M,N),volume(S,A,B,C)/4);
  close(dist(K,at(S,H)),0);
  close(dist(A,K),17/2);
  close(area(A,M,N),34);
  const n = normal(A,M,N);
  close(dot(S,n),-dot(B,n));
  close(Math.abs(dot(B,n))/norm(n),value(t));
  drawing(t,{A,B,C,S,M,N,H,K},['S','B','A','C'],['H','K'],
    [['SAB'],['SAH','AHB','SHC','AKN']]);
});

test('Intersect all twelve edges, then triangulate the genuine pentagon inside the box', () => {
  const t = byMethod.section;
  const A = [0,0,0], B = [14,0,0], C = [14,14,0], D = [0,14,0];
  const top = ([x,y]) => [x,y,12];
  const M = [14,0,8], N = [0,14,8], n = normal(A,M,N);
  const R = [14,14,-dot(n,C)/n[2]], O = at(A,R);
  close(R[2],16);
  close(dist(O,at(M,N)),0);
  const P = at(top(B),top(C)), Q = at(top(D),top(C));
  close(dist(P,at(M,R)),0);
  close(dist(Q,at(N,R)),0);
  const vertices = [];
  for (const [x,y] of [[A,B],[B,C],[C,D],[D,A]]) {
    for (const [a,b] of [[x,y],[top(x),top(y)],[x,top(x)]]) {
      const lo = dot(n,a), hi = dot(n,b);
      if (lo*hi>0) continue;
      const p = at(a,b,lo/(lo-hi));
      if (!vertices.some(v => dist(v,p)<1e-8)) vertices.push(p);
    }
  }
  assert.equal(vertices.length,5);
  for (const p of [A,M,P,Q,N]) assert.ok(vertices.some(v => dist(v,p)<1e-8));
  close(area(A,M,P)+area(A,P,Q)+area(A,Q,N),value(t));
  close(area(R,P,Q),252/8);
  close(area(A,M,N),126);
  drawing(t,{A,B,C,D,M,N,P,Q,O,R,'A₁':top(A),'B₁':top(B),'C₁':top(C),'D₁':top(D)},
    ['C','B','A','A₁'],['P','Q','O','R'],[['ABM'],['ABM','ACR','MOA']]);
});

test('Parallel planes and the closest points of skew lines give the same distance', () => {
  const t = byMethod.skew;
  const A = [0,0,0], B = [12,12*Math.sqrt(3),0], C = [24,0,0];
  const top = ([x,y]) => [x,y,16];
  const K = at(A,C), M = top(K), T = foot(top(C),A,M);
  const alpha = normal(A,top(B),M), beta = normal(B,K,top(C));
  close(norm(cross(alpha,beta)),0);
  close(Math.abs(dot(alpha,B))/norm(alpha),value(t));
  close(dist(A,M),20);
  assert.ok(dist(A,T)>20 && dot(T,M)>0);
  close(dist(T,top(C)),value(t));
  // Solve the two equations for the common perpendicular independently of the planes.
  const u = minus(top(B),A), v = minus(top(C),B), d = minus(B,A);
  const w = cross(u,v);
  const e = dot(cross(d,v),w)/dot(w,w), f = dot(cross(d,u),w)/dot(w,w);
  assert.ok(0<e && e<1 && 0<f && f<1);
  const E = at(A,top(B),e), F = at(B,top(C),f);
  close(dist(E,F),value(t));
  close(Math.abs(dot(d,w))/norm(w),value(t));
  drawing(t,{A,B,C,K,M,E,F,T,'A₁':top(A),'B₁':top(B),'C₁':top(C)},
    ['A','C','C₁','B₁'],['T','E','F'],[['AA₁M'],['AA₁M','B₁MA₁','C₁TM','AEF','EFC₁']]);
});
