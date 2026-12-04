'use strict';
const assert = require('node:assert/strict');

async function pickCard(page, expression, id) {
  const label = await page.evaluate(({ expression, id }) => {
    const cards = expression === 'proof' ? CARDS : TASKS[ti].cards;
    const node = document.createElement('div');
    node.innerHTML = cards.find(card => card.id === id).txt;
    return node.textContent;
  }, { expression, id });
  await page.locator('#pool').getByRole('button', { name: label, exact: true }).click();
}

async function marks(page) {
  return page.evaluate(() => {
    const corners = [], equalSides = [], paintCorner = rightAngle, paintTick = tick;
    try {
      rightAngle = (foot, up, across, color) => { corners.push([foot.x, foot.y, up.x, up.y, across.x, across.y]); paintCorner(foot, up, across, color); };
      tick = (a, b, ...rest) => { if (a === A || b === A) equalSides.push(1); paintTick(a, b, ...rest); };
      draw();
      return { corners, sideTicks: equalSides.length };
    } finally { rightAngle = paintCorner; tick = paintTick; }
  });
}

async function overlay(page, site) {
  await page.goto(site + '/articles/moy-vzglyad-na-geometriyu-atanasyana/03-nalozhenie-figur/');
  await page.getByRole('link', {name: 'опыте с наложением треугольников', exact: true}).click();
  assert.equal(new URL(page.url()).pathname, '/geometry-course/trainers/ch2-p1-t2-overlay-sas.html');
  await page.locator('#taskText').filter({hasText: /\S/}).waitFor();
  const models = await page.evaluate(() => [TRI_A, TRI_B, TRI_S1, TRI_S2].map(([a,b,c]) => {
    const side = (p,q) => Math.hypot(p.x-q.x,p.y-q.y);
    const ab=side(a,b), ac=side(a,c), bc=side(b,c);
    return {ab, ac, bc, atB:Math.acos((ab*ab+bc*bc-ac*ac)/(2*ab*bc))*180/Math.PI};
  }));
  assert(Math.abs(models[0].ac-models[1].ac)<1e-10);
  for(const m of models.slice(2)) {
    assert.equal(m.ab,140); assert(Math.abs(m.ac-100)<1e-10); assert(Math.abs(m.atB-40)<1e-10);
  }
  assert(Math.abs(models[2].bc-models[3].bc)>80);
  const align=page.locator('#alignBtn'), next=page.locator('#nextBtn'), reason=page.locator('#compareReason');
  await align.click(); assert.equal(await page.evaluate(()=>results[0]),'y'); await next.click();
  await page.locator('#flipBtn').click(); await page.waitForFunction(()=>!flipAnim); await align.click(); await next.click();
  for(const correct of ['A','B']) {
    await page.locator('#neqBtn').click(); assert.equal(await reason.isVisible(),false);
    await align.click(); await page.locator('#neqBtn').click(); assert(await reason.isVisible());
    const choices=reason.getByRole('button'); await choices.nth(correct==='A'?1:0).click(); assert.equal(await next.isVisible(),false);
    await choices.nth(correct==='A'?0:1).click(); assert(await next.isVisible());
    assert.equal(await page.evaluate(()=>solvedThis),true); await next.click();
  }
}

async function proof(page, site) {
  await page.goto(site + '/articles/stroynost-kursa-geometrii/04-ravenstvo-nalozhenie-dvizhenie/');
  await page.getByRole('link', {name: 'конструкторе доказательства первого признака', exact: true}).click();
  assert.equal(new URL(page.url()).pathname, '/geometry-course/trainers/ch2-p1-t3-proof-sas.html');
  await page.locator('#pool').getByRole('button').first().waitFor();
  await pickCard(page,'proof','overlay'); assert.deepEqual(await page.evaluate(()=>done),[]);
  for(const id of ['premise','overlay','B','C','BC','fin']) await pickCard(page,'proof',id);
  assert.deepEqual(await page.evaluate(()=>done),['premise','overlay','B','C','BC','fin']);
  assert(await page.locator('#nextBtn').isVisible());
}

async function medians(page, site) {
  await page.goto(site + '/geometry-course/trainers/ch2-p2-t4-three-in-one.html');
  const slider=page.locator('#aSlider'), next=page.locator('#nextBtn');
  assert.equal((await marks(page)).corners.length,1);
  await slider.press('Home'); assert.equal(await next.isVisible(),false);
  assert.deepEqual((await marks(page)).corners[0],[120,330,0,-1,1,0]);
  await slider.press('End'); assert.deepEqual((await marks(page)).corners[0],[520,330,0,-1,-1,0]);
  for(let i=0;i<50;i++) await slider.press('ArrowLeft');
  assert(await slider.isDisabled()); assert(await next.isVisible()); await next.click();
  assert.equal((await marks(page)).corners.length,0);
  await pickCard(page,'medians','median'); assert.equal((await marks(page)).corners.length,0);
  await pickCard(page,'medians','altitude'); assert((await marks(page)).corners.every(corner=>corner.join(',')==='320,330,0,-1,1,0')); assert((await marks(page)).corners.length>0); await next.click();
  assert.equal(await page.locator('#givenCard').isVisible(),false);
  assert.equal((await marks(page)).corners.length,1); assert.equal((await marks(page)).sideTicks,0);
  for(const id of await page.evaluate(()=>TASKS[ti].cards.filter(c=>c.need).map(c=>c.id))) await pickCard(page,'medians',id);
  assert((await marks(page)).sideTicks>=2); assert(await next.isVisible());
}

async function replayPreviousRooms(page, site) {
  const fixtures = require('./geometry7-congruence-v1.json');
  for (const {state, expected} of fixtures.cases) {
    await page.goto(site + '/trainers/geometry7-practice.html?activity=' + state.activity);
    const isReady = () => document.documentElement.dataset.geometry7Board === 'ready';
    await page.waitForFunction(isReady);
    await page.evaluate(snapshot => Geometry7Practice.applyState(snapshot), state);
    await page.waitForFunction(isReady);
    const frame = page.frames().find(item => item.url().includes('/geometry-course/trainers/'));
    let result;
    if (state.activity.endsWith('overlay-sas')) result = await frame.evaluate(() => [ti, results, solvedThis]);
    if (state.activity.endsWith('proof-sas')) result = await frame.evaluate(() => done);
    if (state.activity.endsWith('three-in-one')) result = await frame.evaluate(() => [ti, solvedThis]);
    assert.deepEqual(result, expected, state.activity + ' restored from the original room');
  }
}

module.exports = async function checkCongruence(browser, site) {
  for(const width of [320,1280]) {
    const page=await browser.newPage({viewport:{width,height:850}}), errors=[];
    page.on('pageerror',error=>errors.push(error.message));
    try {
      await overlay(page,site); await proof(page,site); await medians(page,site);
      await replayPreviousRooms(page,site);
      assert.deepEqual(errors,[]); console.log('CONGRUENCE_EDITORIAL_OK',width);
    } finally { await page.close(); }
  }
};
