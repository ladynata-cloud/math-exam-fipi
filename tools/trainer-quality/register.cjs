'use strict';
// Build from the existing inventory, printed routes and course registries.
// Usage: node tools/trainer-quality/register.cjs [--screen]
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const root = path.resolve(__dirname, '../..');
const output = path.join(root, 'tools/trainer-inventory/.output');
const {createHash} = require('node:crypto');
const origin = 'https://mathexam.space';
const prefixes = /^(trainers|ege-profil|ege-baza|equations|grade7|foundations|learning|school|oge|books\/ege|stereo-course|geometry-course|geometry-merzlyak|geometry-pogorelov|exam-lab|school-discovery|azbuka-postroeniy-reviewed|soviet-math|vpr|lessons|trainings|courses|laboratory)\/.+\.html$/;
const nonLearner = /\/drafts\/|\/archive-|\/src\/|teacher|parent|board\.html|testing-hub|_old/;
const git = (...args) => execFileSync('git', args, {cwd:root,encoding:'utf8'}).trim();
const load = file => require(path.join(root,file));
const norm = s => new URL(s, origin).pathname.slice(1).replace(/\/$/,'/index.html');
const single = x => x.replace(/\s+/g,' ').trim();
const category = path => {
  if (/^ege-profil|ege-profile|ege-methods|ege-t\d/.test(path)) return 'ЕГЭ · профиль';
  if (/ege-baza/.test(path)) return 'ЕГЭ · база';
  if (/^geometry-|^stereo-|^azbuka-postroeniy/.test(path)) return 'Геометрия';
  if (/^books/.test(path)) return 'Книги';
  if (/oge-basics|^foundations|^equations|division|negative|grade6|proport|percent|procent|fraction|simple-equations|multiplication|decima|like-terms|rounding/.test(path)) return 'Основы';
  if (/^oge|oge-|oge\d/.test(path)) return 'ОГЭ';
  return 'Другие';
};
function score(scores) {
  if (scores === undefined) return null;
  assert(Array.isArray(scores) && scores.length === 5 && scores.every(x => x===null || Number.isInteger(x) && x >= 0 && x <= 3));
  if (scores.includes(null)) return null;
  const sum = scores.reduce((s,n)=>s+n,0);
  return {sum, threshold: sum >= 13 && Math.min(...scores) >= 2};
}
function stamp(files) {
  const hash = createHash('sha256');
  for(const file of files) {
    assert(!path.isAbsolute(file) && !file.includes('..') && !file.includes('\\'));
    hash.update(file+'\0').update(fs.readFileSync(path.join(root,file))).update('\0');
  }
  return hash.digest('hex');
}
function reviews(rows, notes) {
  for (const [url, note] of Object.entries(notes)) {
    const matches = rows.filter(row => url.endsWith('*') ? row.url.startsWith(url.slice(0,-1)) : row.url===url);
    assert(matches.length, 'Нет записи для проверки ' + url);
    for (const field of ['scope','tests','next']) assert(note[field]?.trim(), field+' / '+url);
    assert(Array.isArray(note.sources) && note.sources.length);
    const current = note.sources.every(file=>fs.existsSync(path.join(root,file))) && note.sha256 === stamp(note.sources);
    for (const row of matches) {
      if (!current) {row.stale=true;continue;}
      assert(!row.review,'Повторная оценка '+row.url);
      const {sources,sha256,...record} = note;
      row.review = record;
      row.grade = score(note.scores);
    }
  }
}

function families(rows, ege) {
  const D = load('ege-baza/path/data.js');
  for(const name of ['practice','equation-practice','grade7-algebra','grade7-geometry',
    'grade7-geometry-core','grade7-geometry-practice','grade7-geometry-rebuild-base',
    'grade7-geometry-rebuild-foundations','grade7-geometry-rebuild-triangles',
    'grade7-geometry-rebuild-relations','grade7-geometry-rebuild-workbook',
    'grade7-foundations','pre7-arithmetic','pre7-applications']) load('ege-baza/path/'+name+'.js');
  const result = JSON.parse(execFileSync(process.execPath, ['tools/learning-quality-path.cjs'], {cwd:root, encoding:'utf8'}));
  assert.equal(result.result,'LEARNING_QUALITY_PATH_OK');
  assert.equal(D.meta.length,result.families);
  for(const {id, title} of D.meta) {
    const url = 'ege-baza/path/index.html#lesson=' + id;
    const book = ege.some(link=>norm(link)==='ege-baza/path/index.html' && new URL(link,origin).hash==='#lesson='+id);
    const sample = result.lowDiversity.find(d=>d.id===id);
    rows.push({url, title, book, family:true, group:/^(grade7|pre7)/.test(id)?'Основы':'ЕГЭ · база',
      diversity:sample?.distinctConditions, skip:true});
  }
  return {families:result.families, answers:result.displayedAnswers, conditions:result.generatedConditions,
    limited:result.lowDiversity.length};
}

async function build(withScreen) {
  const {collectRepositoryInputs,inventoryCandidates} = await import('../trainer-inventory/index.mjs');
  const inputs = await collectRepositoryInputs(root);
  const {sourceGitHead:head, referenceSources:sources} = inputs;
  const ensureBase = () => git('diff','--quiet',head,'--','.',':(exclude)tools/trainer-quality/');
  ensureBase();
  const inventory = await inventoryCandidates({repoRoot:root,...inputs});
  const counts = inventory.findings.counts;
  assert.equal(counts.hashReadFailures+counts.referenceReadFailures,0);
  const descriptors = new Map(inventory.descriptors.map(d=>[d.canonicalPath,d]));
  const refs = new Map(sources.map(x=>[x.path,x.text]));
  const home = new Set([...refs.get('index.html').matchAll(/<a\b[^>]*?\shref=["']([^"']+)["']/gi)].map(m=>m[1])
    .filter(s=>new URL(s,origin).origin===origin).map(norm));
  const ege = Object.values(load('tools/ege-books-1028/printed-2027.json')).flat();
  const oge = load('docs/reports/oge-published-20261118-links.json').rows.flatMap(x=>[x.printed,x.recommended]).filter(Boolean);
  const books = new Set([...ege,...oge].filter(s=>new URL(s,origin).origin===origin).map(norm));
  const courses = new Set();
  for (const dir of ['oge','ege-profil']) {
    const {TRAINERS} = load(dir+'/registry.js');
    for(const entry of Object.values(TRAINERS)) courses.add(norm(dir+'/'+entry.file));
  }
  const menu = new Map();
  for(const {href,title} of load('trainers/board-picker-data.json').entries) {
    if(new URL(href,origin).origin!==origin) continue;
    const key = norm(href);
    if(!menu.has(key))menu.set(key,[]);
    menu.get(key).push({href,title});
  }
  const rows = [];
  for (const [url,text] of refs) {
    const d = descriptors.get(url);
    if (!prefixes.test(url) && !menu.has(url) && !/^(rounding|okruglenie|percent|credit-payment|trig-sum)[^/]*\.html$/.test(url) && !['books/index.html','books/oge-practice/index.html'].includes(url)) continue;
    const title = single(d?.html.title || text.match(/<title[^>]*>([^<]+)<\/title>/i)?.[1] || url.split('/').at(-1));
    const skip = nonLearner.test(url);
    rows.push({url,title,skip,group:skip?'Вне выборки':category(url), home:home.has(url),
      book:books.has(url), course:courses.has(url), board:!!d?.publicationSurfaces.BOARD_DISCOVERY,
      empty:!text.trim(), flagged:d?.errors.length||0, links:menu.get(url)});
  }
  assert.equal(rows.filter(row=>descriptors.has(row.url)).length,counts.candidates);
  const menuEntries = [...menu.values()].reduce((n,l)=>n+l.length,0);
  assert.equal(rows.reduce((n,r)=>n+(r.links?.length||0),0),menuEntries,'Missing board destinations');
  const pages = rows.length;
  const summary = families(rows,ege);
  reviews(rows, require('./reviews.json'));
  if(withScreen) {
    const {scan} = require('./screen.cjs');
    const active = rows.filter(r=>!r.skip), mid=Math.ceil(active.length/2);
    await Promise.all([scan(root,active.slice(0,mid)),scan(root,active.slice(mid))]);
  }
  ensureBase();
  const priority = r => r.screen?.length && (r.home||r.book||r.course||r.board) ? 0 : r.stale || r.grade && !r.grade.threshold ? 1 :
    r.review ? 2 : r.empty ? 6 : r.home && r.group==='Основы' ? 3 : r.book ? 4 : r.course||r.home ? 5 :
    r.screen?.length ? 6 : r.diversity<=3 ? 7 : r.skip&&!r.family ? 9 : 8;
  for(const r of rows) r.priority=priority(r);
  rows.sort((a,b)=>a.priority-b.priority||a.title.localeCompare(b.title,'ru'));
  return {head, rows, counts, pages, summary,menuEntries};
}

function render(data) {
  const template = fs.readFileSync(path.join(__dirname,'view.html.in'),'utf8');
  return template.replace('/* REGISTER */',()=>JSON.stringify(data).replaceAll('<','\\u003c'));
}
if (require.main === module) build(process.argv.includes('--screen')).then(data=>{
  fs.mkdirSync(output,{recursive:true});
  fs.writeFileSync(path.join(output,'MathExam_Quality.html'),render(data));
  fs.writeFileSync(path.join(output,'quality.json'),JSON.stringify(data,null,2)+'\n');
  console.log({head:data.head,pages:data.pages,...data.summary,measured:data.rows.filter(r=>r.screen).length,
    recheck:data.rows.filter(r=>r.screen?.length).length, reviews:data.rows.filter(r=>r.review).length});
}).catch(e=>{console.error(e);process.exitCode=1;});
module.exports={score,reviews,render,build,stamp};
