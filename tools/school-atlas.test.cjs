'use strict';
const assert = require('node:assert/strict');
const test = require('node:test');
const fs = require('node:fs');
const path = require('node:path');
const {execFileSync} = require('node:child_process');
const graph = require('../learning/school-journey.js');
const preparation = require('../learning/preparation-map.js');
require('../ege-baza/skill-map-data.js');
const profile = require('../ege-profil/skill-map-data.js');
const atlas = require('../school-discovery/atlas/atlas-data.js')(graph, preparation, global.EgeBazaSkillMaps, profile);
const {build} = require('./school-atlas-preview.cjs');
const root = path.resolve(__dirname,'..');

test('seven lenses reuse all 22 source skills and every optional prerequisite leads to a visible skill', () => {
  assert.equal(graph.goals.length,7);
  const seen = new Set();
  for (const goal of graph.goals) {
    assert.ok(atlas.regions[goal.id]);
    assert.deepEqual(atlas.groups(goal.id).flatMap(g => g.nodes.map(n => n.id)).sort(),atlas.nodes(goal.id).map(n => n.id).sort());
    for (const n of atlas.nodes(goal.id)) {
      seen.add(n.id);
      assert.equal(n,graph.find(n.id));
      for (const prev of n.before) assert.ok(atlas.nodes(atlas.areaFor(goal.id,prev)).includes(graph.find(prev)));
    }
  }
  assert.deepEqual([...seen].sort(),graph.nodes.map(n => n.id).sort());
});
test('every launch lands on a real site document; exam topic and textbook anchors resolve to source records', () => {
  const paths = new Set();
  for (const g of graph.goals) for (const n of atlas.nodes(g.id)) {
    const item = atlas.route(g.id,n.id);
    assert.ok(item.action && graph.publicHref(item.href));
    const pathname = new URL(item.href,'https://mathexam.space').pathname.slice(1);
    paths.add(pathname.endsWith('/') ? pathname+'index.html' : pathname);
  }
  const tracked = new Set(execFileSync('git',['ls-files','-z'],{cwd:root,maxBuffer:8e6}).toString().split('\0'));
  for (const target of paths) assert.ok(tracked.has(target),target);
  const source = file => JSON.parse(fs.existsSync(path.join(root,file)) ? fs.readFileSync(path.join(root,file)) : execFileSync('git',['show','HEAD:'+file],{cwd:root,maxBuffer:100e6}));
  const section = source('stereo-course/sections/data/course.json');
  assert.ok(JSON.stringify(section).includes('"id":"starter-01"'));
  assert.ok(source('geometry-course/textbook/data/course.json').lessons.some(l => l.id === atlas.route('geometry','geometry').href.split('#')[1]));
  for (const id of ['linear','fractions']) assert.ok(source('oge/skills/course-data.json').topics.some(t => t.id === atlas.route('oge',id).href.split('=')[1]));
  assert.equal(atlas.route('base','linear').href,global.EgeBazaSkillMaps.forLesson('equations-linear').href);
  assert.ok(profile.trainers['trigonometry-equations'] && atlas.route('profile','trig').href.includes('equations&skills=1'));
});
test('both front doors have an ordinary atlas anchor, seven no-script routes and a self-contained preview', () => {
  for (const file of ['index.html','school-discovery/index.html']) {
    const html=fs.readFileSync(path.join(root,file),'utf8');
    assert.equal(html.split('href="/school-discovery/atlas/"').length,2);
    const model=html.split('school-discovery:model-start')[1].split('school-discovery:model-end')[0];
    assert.ok(!model.includes('/atlas/'));
  }
  const preview=build();
  assert.equal(preview.match(/<noscript>([\s\S]+?)<\/noscript>/)[1].match(/<a /g).length,7);
  assert.ok(!preview.match(/<script[^>]+src=/));
  assert.ok(preview.includes('window.MathExamLabDocument') && preview.includes('https://mathexam.space/foundations/'));
});

test('planimetry remains selectable in the atlas for school and both exam goals', () => {
  const skill = graph.find('geometry');
  for (const goal of ['school', 'base', 'profile']) {
    assert.ok(atlas.groups(goal).find(group => group.id === 'geometry')?.nodes.includes(skill));
    assert.deepEqual(atlas.route(goal, skill.id), graph.lessonRoute(goal, skill.id, preparation));
  }
});
