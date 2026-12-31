'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {join} = require('node:path');

const html = readFileSync(join(__dirname, '../trainers/pythagoras-lab.html'), 'utf8');
const script = html.match(/<script\s+id=["']geometry["']\s*>([\s\S]*?)<\/script>/);
assert.ok(script, 'Missing geometry script');
const dissection = Function(script[1] + '\nreturn dissection;')();
const eps = 1e-8;
const distance = ([x,y], [u,v]) => Math.hypot(x-u, y-v);

// A separating axis may be normal to an edge of either triangle. Touching is fine.
function separated(p, q) {
  return [p, q].some(triangle => triangle.some(([x,y], i) => {
    const [u,v] = triangle[(i+1)%3];
    const project = ([a,b]) => (u-x)*b - (v-y)*a;
    const m = p.map(project), n = q.map(project);
    return Math.max(...m) <= Math.min(...n)+eps || Math.max(...n) <= Math.min(...m)+eps;
  }));
}

for (const [a,b] of [[3,4], [2,5], [4,4], [5,2], [1,10], [7,1], [1.5,2.3]]) {
  test(`Four rigid pieces, legs ${a} and ${b}`, () => {
    const s = a+b, c = Math.hypot(a,b);
    for (let frame = 0; frame <= 200; frame++) {
      const t = frame/200, pieces = dissection(a,b,t);
      assert.equal(pieces.length, 4);
      pieces.forEach((piece,i) => {
        const [o,p,q] = piece, where = `piece ${i}, t=${t}`;
        assert.equal(piece.length, 3);
        assert.ok(piece.every(point => point.length === 2 &&
          point.every(n => Number.isFinite(n) && n >= -eps && n <= s+eps)), where);
        const x = distance(o,p), y = distance(o,q);
        assert.ok(Math.abs(Math.min(x,y)-Math.min(a,b)) < eps &&
          Math.abs(Math.max(x,y)-Math.max(a,b)) < eps &&
          Math.abs(distance(p,q)-c) < eps, 'Changed triangle: ' + where);
        for (let j = 0; j < i; j++)
          assert.ok(separated(piece,pieces[j]), `Overlap with ${j}: ${where}`);
      });
    }

    // The four hypotenuses must meet in a square, in cyclic corner order.
    const start = dissection(a,b,0);
    const tips = [[0,0],[s,0],[s,s],[0,s]].map(corner => {
      const piece = start.find(([o]) => distance(o,corner) < eps);
      assert.ok(piece, 'Unoccupied corner ' + corner);
      return piece.slice(1);
    });
    const vertices = tips.map((edge,i) => edge.find(p =>
      tips[(i+1)%4].some(q => distance(p,q) < eps)));
    assert.ok(vertices.every(Boolean), 'Hypotenuses do not meet');
    vertices.forEach((p,i) => {
      assert.ok(Math.abs(distance(p,vertices[(i+1)%4])-c) < eps);
      assert.ok(Math.abs(distance(p,vertices[(i+2)%4])-c*Math.SQRT2) < eps);
    });

    // Two disjoint triangles per a × b rectangle fill it by area.
    const end = dissection(a,b,1);
    assert.equal(end.filter(piece => piece.every(([x,y]) => x<=a+eps && y<=b+eps)).length, 2);
    assert.equal(end.filter(piece => piece.every(([x,y]) => x>=a-eps && y>=b-eps)).length, 2);
  });
}
