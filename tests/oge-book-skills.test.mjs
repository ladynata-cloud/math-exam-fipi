import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {drills} from '../likbez/oge-drills.js';
import {bookSkills, extraDrills, bookVariant} from '../likbez/oge-book-skills.js';

const source = readFileSync(new URL('../books/oge-practice/index.html', import.meta.url), 'utf8');
const jsonBank = id => JSON.parse(source.split(`id="${id}">`)[1].split('</script>')[0]);

test('Each course entry maps three lessons, two checks and two recalls to actual skills', () => {
  const lessons = jsonBank('bank'), recall = jsonBank('recallBank');
  const ids = [...lessons.map(c => c.key), 'roots'].sort();
  assert.equal(ids.length, 76);
  assert.deepEqual(Object.keys(bookSkills).sort(), ids);
  const used = new Set();
  for (const id of ids) {
    assert.equal(recall[id].length, 2);
    if (id !== 'roots') assert.equal(lessons.find(c => c.key === id).problems.length, 3);
    assert.equal(bookSkills[id].length, 7, id);
    for (const [slot, skill] of bookSkills[id].entries()) {
      assert.ok(Object.hasOwn(drills, skill) || Object.hasOwn(extraDrills, skill), id+' '+skill);
      used.add(skill);
      const variants = Array.from({length:12}, (_,i) => bookVariant(id,slot,i));
      assert.ok(variants.every(i => Number.isInteger(i) && i>=0 && i<6));
      for (let i=0; i<=8; ++i) assert.equal(new Set(variants.slice(i,i+4)).size, 4, id+' '+slot);
    }
  }
  for (const skill of Object.keys(extraDrills)) {
    assert.ok(!Object.hasOwn(drills, skill), 'Duplicate skill '+skill);
    assert.ok(used.has(skill), 'Unused skill '+skill);
  }
});

test('Changes of operation within a topic are preserved', () => {
  assert.equal(bookSkills['04'][3], 'area-scale');
  assert.equal(bookSkills['04'][4], 'round-meaning');
  assert.equal(bookSkills['43'][4], 'percent-whole');
  assert.equal(bookSkills['44'][4], 'percent-part');
  assert.equal(bookSkills['44'][6], 'percent-share');
  assert.equal(bookSkills['56'][0], 'ineq-div-neg');
  assert.equal(bookSkills['61'][3], 'odz-denom');
  assert.equal(bookSkills['63'][3], 'hole-domain');
  assert.equal(bookSkills.d03[4], 'proof-chain');
  assert.equal(bookSkills.d08[2], 'round-hundreds');
  assert.equal(bookSkills.roots[6], 'sqrt-bounds');
});

test('Avoid rehearsing the identical calculation before the pupil returns', () => {
  for (const [id,slot,pattern] of [
    ['16',0,/1\/4 \+ 1\/6/], ['48',5,/x\/18 = 7\/6/],
    ['53',2,/7\/20/], ['d04',0,/4x \+ 3 = 23/], ['62',3,/1\/4 \+ 1\/6/],
    ['09',4,/5 и 12/], ['64',0,/5 и 12/], ['d01',5,/равна 17, катет равен 15/],
    ['03',2,/650/], ['40',1,/−?8 и 9/], ['63',1,/x² = 36/]
  ]) {
    const idSkill = bookSkills[id][slot], drill = drills[idSkill] || extraDrills[idSkill];
    for (let j=0; j<6; j++) assert.doesNotMatch(drill.make(bookVariant(id,slot,j)).prompt,pattern);
  }
});

// Answer keys worked out apart from the generators, in presentation order.
const keys = {
  'part-whole': [14,20,12,28,21,54],
  'outside-angle': [126,62,122,55,122,43],
  'percent-part': [170,72,39,54,136.5,42],
  'percent-share': [20,500,60,70,90,150],
  'percent-whole': [180,80,280,400,300,440],
  'length-scale': [32,5,13.5,2.5,6,3.5],
  'grid-diagonal': [15,4,50,12,39,6],
  'fence-length': [46,35,52,41,61,47],
  'paper-halves': [6,480,20,240,56,120],
  'extra-cost': [256,119,320,141,356,163],
  'decimal-columns': [4.73,3.15,4.74,9.02,4.27,7.95],
  'simplify-fraction': [5,3,8,7,11,5],
  'inverse-product': [9,5,8,8,11,6],
  'left-to-right': [36,4,16,4,54,6],
  'single-product': [544,1435,957,876,2040,1132],
  'tens-product': [320,713,940,1350,840,492],
  'tenths-division': [2.4,0.5,1.7,0.6,2.7,0.4],
  'exact-division': [3.75,0.625,4.6,3.625,3.25,1.125],
  remainder: [4,5,5,0,9,19],
  'long-division': [172,121,154,231,216,303],
  'quotient-digit': [6,7,9,6,7,7],
  'two-digit-divisor': [36,52,54,38,52,40],
  'split-product': [112,104,102,56,108,90],
  'equal-groups': [24,25,32,42,81,36],
  'times-table': [64,63,42,36,72,81],
  'friendly-product': [114,140,147,152,693,348],
  'line-distance': [11,-13,15,-17,19,-21],
  'square-units': [40000,2,12000,3.5,800,0.03],
  'square-formula': [32,5,36,6,24,7],
  'square-roots': [-8,14,-13,13,-11,13],
  'root-product': [6,-8,4,-8,15,-15],
  'catch-up': [2,12,4,12,3,32],
  'root-of-square': [6,7,7,8,4,9],
  'triangle-bounds': [12,5,18,7,24,9],
  'arc-angle': [37,88,51,116,65,144],
  'matching-sides': [8,7,9,11,10,12],
  'linear-bracket': [8,5,8,-2,9,3],
  'round-tens': [260,270,400,590,750,800],
  'round-hundreds': [1600,1700,3000,3400,1200,9700]
};

test('Book drills have six distinct questions, contextual cues and checked numeric answers', () => {
  assert.deepEqual(Object.keys(extraDrills).sort(), Object.keys(keys).sort());
  for (const [id, answers] of Object.entries(keys)) {
    const drill = extraDrills[id], prompts = new Set();
    assert.ok(drill.title.trim());
    for (const [index, answer] of answers.entries()) {
      const item = drill.make(index);
      prompts.add(item.prompt);
      assert.ok(item.hint.trim(), id);
      assert.doesNotMatch(item.prompt+' '+item.hint, /NaN|undefined|Infinity/);
      assert.equal(item.answer, String(answer).replace('.',','), item.prompt);
      assert.deepEqual(drill.make(index+6), item);
    }
    assert.equal(prompts.size, 6, id);
  }
});
