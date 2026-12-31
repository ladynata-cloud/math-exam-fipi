'use strict';
// Run with Node 24 and Playwright. Exercise the shipped ES module in an offline DOM.
const test = require('node:test');
const fs = require('node:fs');
const {chromium} = require('playwright');
const {tasks} = require('../assets/profile-workshops/pair/content.js');
const file = require.resolve('../assets/profile-workshops/pair/models.js');

test('Практикум А и Б · перебор состояний и проверка координат моделей', async () => {
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
  try {
    const page = await browser.newPage({viewport:{width:320,height:568},offline:true});
    await page.setContent('<style>section{width:260px}svg{width:100%;display:block}</style>');
    const source = 'data:text/javascript;base64,' + fs.readFileSync(file).toString('base64');
    await page.evaluate(async ({source,tasks}) => {
      const {mountModel,printFigure} = await import(source);
      function check(ok,...where) {
        if (!ok) throw Error(JSON.stringify(where));
      }
      const same = (x,y,label) => check(Math.abs(x-y)<1e-7,label,x,y);
      const point = s => s.split(',').map(Number);
      const distance = (u,v) => Math.hypot(u[0]-v[0],u[1]-v[1]);
      for (const n of [19,18,14,17]) for (const [i,t] of tasks[n].entries()) {
        const el = document.createElement('section');
        document.body.append(el);
        const one = selector => el.querySelector(selector);
        const all = selector => [...el.querySelectorAll(selector)];
        let helped = 0;
        mountModel(el,n,i,t,()=>helped++);
        const clean = printFigure(n,t);
        check(!/data-root|polygon|data-delta|<button|<input|<output/.test(clean),'clean sheet',n,i);
        check(!one('[id]'),'duplicate ID risk',n,i);
        function range(value) {
          const slider = one('input');
          slider.value = value;
          slider.dispatchEvent(new Event('input'));
        }
        function labels(state) {
          for (const text of all('text')) {
            const {x,y,width,height} = text.getBBox();
            check(x>=0 && x+width<=380 && y>=0 && y+height<=246,'clipped label',n,i,state,text.textContent);
          }
        }
        if (n === 19) {
          // One changed card per step, including states with several overlapping conflicts.
          let last = 0;
          const cards = all('.deck button');
          for (let j=0;j<4096;j++) {
            const mask = j^(j>>1);
            if (j) cards[Math.log2(last^mask)].click();
            const selected = cards.map((_,k)=>k+1).filter(k=>mask & (1<<(k-1)));
            const bad = selected.filter(x=>selected.some(y=>x!==y && (i?Math.abs(x-y)===2:x+y===14)));
            same(all('[aria-pressed=true]').length,selected.length,'selection');
            check(all('button.conflict').map(b=>Number(b.textContent)).join()===bad.join(),'cards',i,mask);
            last = mask;
          }
          one('.plain').click();
          check(!one('[aria-pressed=true],.conflict'),'clear cards');
        }
        if (n === 18) {
          const up = one('[data-delta="0.5"]'), down = one('[data-delta="-0.5"]');
          for (let a=0;a<=13;a+=.5) {
            range(a);
            labels(a);
            const roots = all('circle[data-root]').map(c=>Number(c.getAttribute('cx')));
            const expected = i ? (a<2 || a>11 ? 0 : a===2 || a>=6 ? 1 : 2)
              : (a<3 || a>=12 ? 0 : a===3 || a>7 ? 1 : 2);
            check(roots.length===expected && new Set(roots).size===expected,'distinct roots',i,a,roots);
            for (const cx of roots) {
              const x = (cx-36)*t.figure.right/300;
              same((x-t.figure.h)**2+t.figure.k,a,'root');
              check(i ? 0<=x && x<5 : 1<x && x<=6,'domain',x,a);
            }
            up.click();
            same(one('input').valueAsNumber,Math.min(13,a+.5),'up');
            range(a);
            down.click();
            same(one('input').valueAsNumber,Math.max(0,a-.5),'down');
          }
        }
        if (n === 14) {
          const {height,ab,bc} = t.figure, diagonal = Math.hypot(ab,height);
          const vertices = {A:[130,212],B:[320,212],C:[234,162],D:[44,162],B1:[320,84],C1:[234,34]};
          const given = i ? 'A B B1' : 'D C C1', extra = i ? 'A B1 C1' : 'A D C1';
          for (const mode of [0,1,2,0]) {
            all('.group button')[mode].click();
            labels(mode);
            const marks = all('[data-right]');
            check(marks.map(m=>m.dataset.right).join() === [[given],[given,extra],[]][mode].join(),'corners',i,mode);
            for (const mark of marks) {
              const [A,B,C] = mark.dataset.right.split(' ').map(name=>vertices[name]);
              const [P,Q,R] = mark.querySelector('path').getAttribute('d').split(/[ML]/).filter(Boolean).map(point);
              const [u,v] = mark.dataset.right===given ? [ab,height] : i ? [diagonal,8] : [bc,diagonal];
              const size = distance(P,B)/distance(A,B)*u;
              same(size,distance(R,B)/distance(C,B)*v,'true square');
              for (let k=0;k<2;k++) {
                same(P[k],B[k]+size/u*(A[k]-B[k]),'first ray');
                same(R[k],B[k]+size/v*(C[k]-B[k]),'second ray');
                same(Q[k],P[k]+R[k]-B[k],'opposite corner');
              }
              check(Math.min(distance(P,B),distance(R,B))*260/380>7,'tiny mark',i,mode);
            }
          }
          same(helped,2,'construction help');
        }
        if (n === 17) {
          const {top,bottom,height} = t.figure, k = 188/height;
          for (let j=-20;j<=20;j++) {
            range(j/20);
            const [A,B,C,D] = one('svg path').getAttribute('d').split(/[ML Z]/).filter(Boolean).map(point);
            same(B[0]-A[0],top*k,'AB');
            same(C[0]-D[0],bottom*k,'CD');
            same(A[1],B[1],'parallel AB');
            same(C[1],D[1],'parallel CD');
            same(D[1]-A[1],188,'height');
            for (const [index,b] of all('.group button').entries()) {
              b.click();
              const [[x,y],[u,v],[o,p]] = one('polygon').getAttribute('points').split(' ').map(point);
              same(Math.abs((u-x)*(p-y)-(v-y)*(o-x))/(2*k*k),(i?[49,77,121,77]:[45,75,125,75])[index],'area');
            }
            labels(j);
          }
        }
        check(clean===printFigure(n,t),'sheet changed',n,i);
      }
    },{source,tasks});
    for (const error of await page.pageErrors()) throw error;
  } finally {
    await browser.close();
  }
});
