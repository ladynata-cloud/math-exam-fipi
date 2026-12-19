'use strict';
// Offline audit of the published course data. No browser storage or private files.
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const root = path.resolve(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const json = file => JSON.parse(read(file));
const uniq = list => [...new Set(list.filter(Boolean))];
function load(files) {
  const box = vm.createContext({window: {}});
  for (const filename of files) vm.runInContext(read(filename), box, {filename});
  return box.window;
}
function url(href, base = '/school/index.html') {
  const u = new URL(href, 'https://mathexam.space' + base);
  return u.origin === 'https://mathexam.space' ? u.pathname + u.search + u.hash : u.href;
}
function links(file) {
  return new Set([...read(file).matchAll(/<a\b[^>]*\bhref="([^"]+)"/g)]
    .map(m => url(m[1].replace(/&amp;/g, '&'), '/' + file)));
}
// A data file can ship before its matching course controller. Changing the
// round counter or restoring a draft does not establish a new set of tasks.
function repeatEvidence(code, topic) {
  const handler = code.match(/\$\('#repeat'\)\.onclick=\(\)=>\{([\s\S]*?)\};/u)?.[1];
  if (!handler?.includes('state.round++;state.solved=0') || !code.includes('=t.steps[i]')) return null;
  if (typeof topic.extension?.repeat !== 'function') return 'same-steps';
  const rounds = [topic.steps,topic.extension.repeat(1),topic.extension.repeat(2)];
  if (!rounds.every(steps => Array.isArray(steps) && steps.length === 3 &&
      steps.every(s => typeof s?.[0] === 'string' && s[0].trim() && Number.isFinite(s[1])))) {
    return 'generator-unverified';
  }
  // Check all three prompts and expected values. Keep no answers in the report.
  for (const column of [0,1]) {
    const values = rounds.map(steps => JSON.stringify(steps.map(s => s[column])));
    if (new Set(values).size !== rounds.length) return 'generator-unverified';
  }
  const enabled = handler.includes('write(variantKey,state.round)') && handler.includes('prepareRound()') &&
    code.includes('steps:baseTopic.extension.repeat(state.round)');
  return enabled ? 'sampled-variants' : 'generator-only';
}

// These are routes to supplementary exercises, independent of the numbering
// in the printed book. A standalone trainer does not establish a book link.
function addConstructions(books) {
  const file = 'trainers/symmetry-6.html', trainer = read(file);
  const titles = Array.from(trainer.matchAll(/^(?:build\('|T\.push\(\{title:')([^']+)'/gm), m => m[1]);
  const whole = trainer.includes('onclick="openPractice()"') && trainer.includes('onclick="checkDrawing()"') &&
    trainer.includes('function checkDrawing()') && trainer.includes('if(drawingError())');
  for (const [id,n,source,guard,key] of [
    ['merzlyak6-2022',44,'school/topic-practice/course.js','g===6&&t.n===44','merzlyak'],
    ['vilenkin6',22,'school/app.js',"parts[0]==='v6-unit'&&parts[1]==='22'",'vilenkin'],
    ['peterson6',55,'school/peterson6/app.js',"id==='p55'",'peterson']
  ]) {
    const book = books[id], point = book.points.find(t => t.id === n);
    const code = read(source), start = code.indexOf(guard);
    if (start < 0) continue;
    const block = code.slice(start).split(/\n\s*\}|\n\s*'<div class="practice">/u)[0];
    if (!block.includes('data-symmetry-lesson')) continue;
    // The Peterson lesson constructs its URL using the selected item. The
    // audit follows the point's default item, as in point.url.
    let html = block;
    if (key === 'peterson') {
      const prefix = block.match(/'(\/trainers\/symmetry-6\.html\?book=peterson&amp;item=)'\+index\+'#task-'/u);
      assert(prefix, 'Check Peterson symmetry routing');
      html = html.replaceAll("'+base+'", prefix[1] + point.url.split('/').at(-1) + '#task-');
    }
    const tasks = [];
    for (const m of html.matchAll(/href="(\/trainers\/symmetry-6\.html\?book=[^"]+#task-(\d+))"/gu)) {
      const href = m[1].replaceAll('&amp;','&'), task = +m[2];
      assert.equal(new URL(href,'https://mathexam.space').searchParams.get('book'),key);
      assert(titles[task-1],href);
      tasks.push({task,url:href,title:titles[task-1]});
    }
    assert(tasks.length, 'Check symmetry routes for '+id);
    book.files = uniq([...book.files,source,file]);
    point.construction = {kind:'supplement', tasks, wholeDrawing:whole ? 'trainer-option' : null};
  }
}
function audit() {
  const scripts = [...read('school/index.html').matchAll(/<script defer src="([^"?]+\.js)/g)].map(m => m[1]);
  // Use the same order as the workshop up to the first UI script.
  assert(scripts.includes('makarychev9-lessons.js') && scripts.includes('makarychev9-learning.js'));
  const w = load(scripts.slice(0, scripts.indexOf('makarychev9-learning.js')).map(f => 'school/' + f));
  const C = w.WorkshopCurriculum;
  require('../school/vilenkin5-numbered.js').install(C, w.WorkshopMath);
  const api = require('../assets/assistant/navigator-data.js');
  const courseLinks = links('courses/index.html'), trainerLinks = links('trainers/index.html');
  const assistantLinks = new Set(api.catalogue.map(a => a.url));
  const catalogue = json('courses/catalog.json').map(({title, url}) => ({
    title, url, coursesHTML: courseLinks.has(url), trainersHTML: trainerLinks.has(url),
    navigatorData: assistantLinks.has(url)
  }));
  const search = ['Петерсон 7', 'Мерзляк 8 § 20', 'Виленкин 6', 'Макарычев 8 № 1076',
    'Мерзляк 6 § 44', 'Виленкин 6 п. 22'].map(text => ({
    text, links: api.respond({text, pathname: '/'}).links.map(a => a.url)
  }));
  const extra = read('school/app.js').match(/const otherCourses\s*=\s*(\[[\s\S]*?\]);/);
  assert(extra, 'Check the source of the separate course list');
  const separate = vm.runInNewContext(extra[1]).map(b => ({...b, url: url(b.publicPath)}));
  const cards = Array.from(C.books,b => ({
    id: b.id, title: b.title, edition: b.edition, url: '/school/index.html#book/' + b.id,
    route: b.verifiedSource ? 'mapping' : b.publicPath ? 'course' : b.course ? 'workshop' :
      ['merzlyak','peterson'].includes(b.id) ? 'grades' : 'general',
    printPacks: C.printPractice.bySource[b.source?.number]?.[1].map(([id]) => id) || []
  }));
  const books = {};
  function book(id, fields) {
    assert(!books[id], id);
    return books[id] = {id, level: null, part: null, card: null, toc: 'unverified', ...fields,
      points: [], numbers: []};
  }
  function point(b, id, fields) {
    b.points.push({id, part: b.part, page: null, goal: null, skills: [], taskTypes: [],
      help: [], explanation: null, practice: null, independent: null, transfer: null,
      repeat: null, toc: b.toc, board: null, print: null, ...fields,
      tested: {search: null, back: null, resume: null, board: null, print: null}});
  }
  const teacher = json('tools/teacher-textbook-coverage.json').books;
  for (const s of C.sources) {
    const id = 'source-' + s.number, entry = C.books.find(b => b.id === id);
    const [label, author] = s.title.split(/ (?:-|—) /);
    const grade = label.match(/\d{1,2}(?:[-–]\d{1,2})?(?= класс)/)[0].replace('-', '–');
    const printed = teacher.find(p => p.source_number === s.number && p.source_sha256 === s.sha256);
    const b = book(id, {card: id, title: s.title, year: +s.year, grade, level: s.level, part: +s.part || null,
      authors: author.replace(/ \(\d{4}\)$/, ''), subject: label.split(/ \d/)[0], source: s.source_url, sha256: s.sha256,
      url: url(entry.publicPath || '#book/' + id), toc: entry.verifiedSource ? 'project-map' : 'unverified',
      tocReference: entry.verifiedSource || null, selectedPrintEvidencePDF: printed?.checked_pdf_pages || []});
    if (id === 'source-23' && b.year === 2021 &&
        s.sha256 === 'ea85475d77dfaa24ad8465c0ba60c91cb7696a7ebd9a68f8bcb798abb0b559c6') {
      // The title page of the file identified by this digest reads 2019.
      b.catalogueYear = b.year;
      b.year = null;
      b.yearConflict = {titlePage:2019, pdfLeaf:2, checked:'2026-12-19'};
    }
    if (id === 'source-64') continue; // merge the two routes by printed point and page below
    for (const m of entry.mapping) {
      const external = m.externalPath ? url(m.externalPath) : null;
      point(b, m.section, {page: m.page, paragraph: m.paragraph, title: m.title || m.focus,
        skills: uniq([m.skill]), goal: m.focus, url: external || url('#lesson/' + m.skill),
        board: m.boardPath || null, coverage: m.coverage, practice: 'linked',
        taskTypes: [m.coverage === 'module' ? 'topic-module' : 'related-practice'],
        related: m.relatedPractice && url(m.relatedPractice)});
    }
  }

  // The number object is scoped to an edition, a volume and a collection.
  // Never infer that a single linked subpart is an entire printed exercise.
  const indexes = new Map();
  function exercise(b, number, fields = {}) {
    const part = fields.part ?? b.part, kind = fields.kind || 'exercise';
    const key = JSON.stringify([b.id, part, kind, String(number), fields.scope ?? null]);
    if (indexes.has(key)) return indexes.get(key);
    const row = {number: String(number), part, kind, point: null, page: null, status: 'index-only', items: [], ...fields};
    b.numbers.push(row);
    indexes.set(key, row);
    return row;
  }
  function selected(row, item) {
    row.items.push(item);
    if (row.status === 'index-only') row.status = 'selected';
  }
  const practiceCode = read('school/topic-practice/course.js');
  const nikolsky = 'С. М. Никольский, М. К. Потапов, Н. Н. Решетников, А. В. Шевкин';
  for (const g of [5,6,7,8,9,11]) {
    const senior = g === 11;
    const files = senior ? ['part1','part2','part3','part4','book'].map(f => 'school/nikolsky11/' + f + '.js')
      : ['school/merzlyak/grade' + g + '.js'];
    const index = path.posix.dirname(files[0]) + '/index.html';
    const scripts = [...read(index).matchAll(/<script defer src="([^"?]+)/g)].map(m => url(m[1],'/'+index).slice(1));
    const controller = scripts.indexOf('school/topic-practice/course.js');
    assert(controller > 0 && files.every(f => scripts.slice(0,controller).includes(f)),index);
    const source = load(files)[senior ? 'MathExamNikolsky' : 'MathExamMerzlyak'][g];
    const base = senior ? '/school/nikolsky11/' : '/school/merzlyak/#g' + g;
    const b = g === 8 ? books['source-64'] : book(senior ? 'nikolsky11-2022' : 'merzlyak' + g + '-2022',
      {card: g < 7 ? 'merzlyak' : null, grade: String(g), year: 2022, authors: source.authors || nikolsky,
        subject: g < 7 ? 'Математика' : senior ? 'Алгебра и начала анализа' : 'Алгебра'});
    Object.assign(b, {edition: source.edition || 'Просвещение, ISBN 978-5-09-101574-4', url: base,
      toc: 'project-map', files:[...files,'school/topic-practice/course.js']});
    for (const t of source.topics) {
      const related = g === 8 && C.books.find(c => c.id === b.id).mapping.find(m => m.section === t.n);
      if (related) assert.equal(related.page, t.page);
      point(b, t.code || t.n, {page: t.page, title: t.title, chapter: t.chapter,
        advanced: t.code?.endsWith('*'), url: base + (senior ? '#u' + t.code.replace('*','') : '/p' + t.n),
        skills: uniq([related?.skill]), goal: t.steps.at(-1)[0], taskTypes: ['numeric'],
        explanation: !!t.idea, practice: t.steps.length, independent: 'third-step',
        help: t.steps.every(s => s[2] && s[3]) ? ['hint','explanation'] : [],
        repeat: repeatEvidence(practiceCode,t), print: 'worksheet', related: related?.externalPath ? url(related.externalPath) : null,
        board: related?.boardPath || null});
    }
  }
  const pages = 'docs/reports/merzlyak-2022-pages.json';
  if (fs.existsSync(path.join(root,pages))) {
    const checked = json(pages);
    for (const ref of checked.books) {
      const b = books[ref.grade === 8 ? 'source-64' : 'merzlyak'+ref.grade+'-2022'];
      assert.equal(b.year,checked.year);
      if (b.sha256) assert.equal(b.sha256,ref.sha256);
      b.files.push(pages);
      b.tocReference = {checked:checked.checked, url:ref.sourceURL, sha256:ref.sha256,
        contentsLeaves:ref.contentsLeaves, printISBN:ref.printISBN};
      for (const t of b.points) {
        t.printedPage = ref.firstPageBySection[t.id-1];
        t.toc = t.page === t.printedPage ? 'page-match' : 'page-conflict';
      }
    }
  }
  for (const [grade, key] of [[10,'source-34'],[11,'source-13']]) {
    const b = books[key];
    b.files = ['school/nelin/grade-' + grade + '.json'];
    b.toc = 'project-map';
    for (const t of json(b.files[0])) {
      point(b, t.section, {title: t.title, page: t.page, goal: t.questions.at(-1).prompt,
        url: b.url + '#unit-' + t.section, explanation: !!t.example, practice: t.questions.length,
        independent:'second-question', transfer:!!t.transfer, help: t.questions.some(q => q.hint) ? ['hint'] : [], taskTypes: ['numeric']});
    }
  }

  for (const [key, grade, year, authors] of [
    ['vilenkin5',5,2023,'Н. Я. Виленкин и др.'], ['vilenkin6',6,2024,'Н. Я. Виленкин и др.'],
    ['makarychev9',9,2023,'Ю. Н. Макарычев и др.']
  ]) {
    const card = C.books.find(c => c.id === key), p = C.pathById[key];
    const base = '/school/index.html?course=' + key + '#';
    const b = book(key, {card:key, grade:String(grade), year, authors, subject: grade === 9 ? 'Алгебра' : 'Математика',
      level:'базовый', edition:card.edition, toc:'project-map', url:base+'course/'+key, files:['school/'+key+'-lessons.js']});
    for (const t of p.units) {
      const m = card.mapping.find(s => s.section === t.point);
      const lessons = t.ids.map(id => C.byId[id]);
      point(b, t.point, {title:t.title, page:t.page, part:t.part || null, toc:m ? b.toc : 'supplement',
        url:base+(p.unitPrefix || 'v6-unit')+'/'+t.point, skills:t.ids, goal:lessons.map(l => l.title),
        taskTypes:['workshop'], explanation:lessons.every(l => l.explanation),
        help: lessons.some(l => l.worked) ? ['worked-example'] : [], practice:t.ids.length,
        independent:'workshop-check', repeat:'generator-unverified'});
    }
    if (grade === 5) {
      const f = 'courses/vilenkin-5-part-1/data/textbook-index.json';
      b.files.push(f, 'school/vilenkin5-numbered.js');
      b.pageIndex = json(f).exercises.map(e => e.printedPage);
      for (const id of [...p.numbered,...p.printedChecks]) {
        const l = C.byId[id], {part,page,point} = l.source;
        selected(exercise(b,l.number,{part,page,point,kind:p.printedChecks.includes(id) ? 'check' : 'exercise'}),
          {id,url:base+'lesson/'+id});
      }
    } else if (grade === 6) {
      const dir = 'courses/vilenkin-6-part-1/textbook-data/';
      const src = json(dir+'source-catalog.json'), coverage = json(dir+'coverage.json');
      b.files.push(dir+'source-catalog.json',dir+'coverage.json');
      b.tocReference = src.sources.map(({bookPart,tocPrintedPage,sha256}) => ({bookPart,tocPrintedPage,sha256}));
      b.unexpandedChecks = src.checkGroups.filter(g => !g.localTasksEnumerated).map(g => g.id);
      for (const t of src.hierarchy.points) {
        const p = b.points.find(p => p.id === t.id);
        Object.assign(p, {printedTitle:t.title, paragraph:t.paragraph, printedPage:t.printedPage,
          toc: p.part === t.bookPart && p.page === t.printedPage ? 'page-match' : 'page-conflict'});
      }
      const index = new Map(src.entries.map(t => [t.id,t]));
      for (const e of coverage.entries) {
        const t = index.get(e.sourceId);
        assert.equal(t.number,e.number);
        const row = exercise(b,t.number,{scope:t.id, part:t.bookPart, kind:t.kind, point:t.pointId, page:t.printedPage});
        for (const s of e.selections) selected(row,{id:s.taskId, subpart:s.selectedSubpart,
          url:'/courses/vilenkin-6-part-1/textbook.html#unit/'+s.unitId+'/task/'+encodeURIComponent(s.taskId)});
        if (e.status === 'complete' && e.allSubpartsVerified && row.items.length) row.status = 'verified-complete';
      }
      b.supplements = coverage.supplementarySelections.map(t => t.taskId);
    } else {
      const m9 = require('../school/m9-exercises/data.js');
      b.files.push('school/m9-exercises/data.js');
      for (let n=1; n<=m9.total; n++) {
        const e = m9.byNumber[n], row = exercise(b,n);
        if (!e) continue;
        row.point = e.point; row.page = e.page;
        e.parts.forEach((s,i) => selected(row,{subpart:s.label, url:'/school/m9-exercises/#'+n+'/'+i}));
      }
    }
  }

  // Keep the new source verification optional until its independent PR lands.
  const toc7 = 'docs/reports/peterson7-2011-toc.json';
  if (fs.existsSync(path.join(root,toc7))) {
    const index = json(toc7);
    for (const s of index.sources) {
      const b = books[s.id];
      assert.equal(b.sha256,s.sha256);
      assert.equal(b.part,s.part);
      Object.assign(b, {authors:index.authors.join(', '), edition:index.publisher, printISBN:s.printISBN, toc:'checked-edition',
        files:[toc7], tocReference:{contentsLeaf:s.contentsLeaf, checked:index.checked}});
      for (const t of index.topics.filter(t => t.sourceId === s.id)) {
        point(b,t.code,{chapter:t.chapter, paragraph:t.section, page:t.page, title:t.title,
          url:null, practice:'general-only'});
      }
    }
  }

  for (const [dir,id,grade,year] of [
    ['makarychev7','makarychev7-2024','7',2024], ['makarychev8','makarychev8-2024','8',2024],
    ['nikolsky10','nikolsky10-2022','10',2022], ['alimov10-11','source-18','10–11',2016],
    ['peterson5','peterson5','5',2019], ['peterson6','peterson6','6',2019]
  ]) {
    const file = 'school/' + dir + '/data.js';
    const data = Object.values(load([file]))[0], src = data.sourceMap?.source;
    const dorofeev = dir.startsWith('peterson'), makarychev = dir.startsWith('makarychev');
    const b = books[id] || book(id, {grade, year, authors:src?.authors.join(', ') || 'Г. В. Дорофеев, Л. Г. Петерсон',
      level:makarychev ? 'базовый' : dir === 'nikolsky10' ? 'базовый и углублённый' : null,
      subject:dorofeev ? 'Математика' : makarychev ? 'Алгебра' : 'Алгебра и начала анализа',
      card:dorofeev ? 'peterson' : cards.find(c => c.id === id)?.id || null,
      edition:src?.edition || data.source?.publisher || data.edition, url:'/school/' + dir + '/'});
    Object.assign(b,{toc:'project-map', files:[file]});
    if (makarychev) {
      b.files.push('school/' + dir + '/source-map.json');
      for (const s of data.sourceMap.sections) {
        for (const n of s.exerciseNumbers || []) {
          const row = exercise(b,n,{point:s.id, page:data.sourceMap.exercisePages?.[n] || null,
            pageRange:[s.printedPage,s.printedEndPage], url:b.url+'#number/'+n});
          if (data.completedSourceRanges?.some(([lo,hi]) => lo <= n && n <= hi)) row.status = 'project-complete';
        }
      }
    }
    if (data.exerciseIndexByPart) {
      for (const [part,entries] of Object.entries(data.exerciseIndexByPart)) {
        for (const [n,t] of Object.entries(entries)) {
          exercise(b,n,{part:+part, point:Number(t.lesson.slice(1)), page:t.page, review:t.review});
        }
      }
      const sub = 'school/peterson6/textbook/';
      b.files.push(sub+'source-index.json');
      for (const name of ['001-175','176-339','340-497']) {
        const f = sub+'content/'+name+'.json';
        b.files.push(f);
        const block = json(f);
        for (const e of block.exercises) {
          const row = exercise(b,e.number,{part:1});
          if (block.coverage.complete && e.parts.length) row.status='project-complete';
          for (const p of e.parts) selected(row,{id:p.id, subpart:p.label, type:p.kind, page:p.sourcePage,
            url:'/'+sub+'#n/'+e.number+'/'+p.id});
        }
      }
    }
    for (const l of data.lessons) {
      const section = l.section || l.order, part = dorofeev ? (l.part || 1) : null;
      const base = b.url + '#lesson/' + l.id + '/';
      const tasks = l.tasks, transfer = tasks.filter(t => t.transfer).map(t => t.id);
      point(b,section,{part,page:l.page,title:l.title,advanced:l.advanced,goal:l.goals || tasks.map(t => t.title),
        skills:uniq([...(l.skills || []), ...tasks.flatMap(t => t.skills || [])]), url:base+'0',
        taskTypes:uniq(tasks.map(t => t.kind)), practice:tasks.length, explanation:!!l.theory?.length,
        help:uniq([tasks.some(t => t.hint) && 'hint', tasks.some(t => t.steps?.length) && 'steps',
          tasks.some(t => t.explanation) && 'explanation']), transfer:transfer.length ? transfer : null});
      tasks.forEach((task,i) => {
        const s = task.source, item = {id:task.id,page:s?.page,url:base+i,type:task.kind};
        if (s?.correspondence === 'author-alternative') {
          const row = exercise(b,s.originalNumber,{part});
          row.status = 'author-alternative';
          row.page = s.page;
          (row.alternatives ||= []).push(item);
        } else if (s?.type === 'textbook') {
          const match = /(?:№|задача)\s*(\d+(?:\.\d+)?)\s*(.*)/u.exec(s.reference);
          assert(match, s.reference);
          const row = exercise(b,match[1],{part,point:section,page:s.page});
          row.page ??= s.page;
          selected(row,{...item,subpart:s.subpart || match[2] || null});
        }
      });
    }
  }

  addConstructions(books);

  // Atlas lessons may cover several points, or serve different editions.
  const geometry = (id,authors,grade,year,level,dir,edition) => book(id,{
    subject:'Геометрия', authors, grade, year, level, edition, toc:'project-map', url:'/'+dir+'/',
    files:[dir+'/data/course.json']
  });
  const a = geometry('atanasyan7-9','Атанасян и др.','7–9',2023,'базовый','geometry-course','14-е переработанное');
  const st = geometry('atanasyan10-11','Атанасян и др.','10–11',2024,'базовый и углублённый','stereo-course','12-е');
  const pg = geometry('pogorelov7-9','А. В. Погорелов','7–9',2022,null,'geometry-pogorelov','11-е стереотипное');
  for (const b of [a,st,pg,null]) {
    const file = b?.files[0] || 'geometry-merzlyak/data/course.json', data = json(file);
    const entries = data.sources || data.units.flatMap(u => u.source.map(s => ({...s,unit:u.id})));
    for (const s of entries) {
      const u = data.units.find(u => u.id === s.unit), id = 'merzlyak-geometry-'+s.grade+'-'+s.track;
      const adv = s.track === 'advanced';
      const edition = b || books[id] || geometry(id,adv ? 'Мерзляк, Поляков' : 'Мерзляк, Полонский, Якир',
        String(s.grade),adv ? (s.grade === 9 ? 2022 : 2019) : ({7:2015,8:2013,9:2022})[s.grade],
        adv ? 'углублённый' : 'базовый','geometry-merzlyak',data.edition);
      const href = b === st ? '#'+u.id : 'atlas/'+u.id+'.html';
      point(edition,s.point,{title:s.title, page:s.page, chapter:s.chapter, kind:s.kind, paragraph:s.paragraph,
        url:edition.url+href, advanced:s.advanced, goal:u.bridge || u.investigate, skills:uniq([u.goal,u.calc,u.proof,u.task]),
        explanation:!!u.idea, taskTypes:uniq([u.figure || u.kind, u.proof && 'proof']), practice:'atlas',
        help:uniq([u.trap && 'trap',u.pitfall && 'pitfall']), independent:u.proof ? 'teacher-proof' : null});
    }
  }
  const ic = book('ichenskaya7',{authors:'М. А. Иченская',grade:'7',year:2018,subject:'Геометрия',
    toc:'project-map',files:['learning/ichenskaya-grade7-works/course.json'],url:'/geometry-course/ichenskaya-7-works/'});
  const m10 = geometry('merzlyak-10-base','Мерзляк, Номировский, Полонский, Якир','10',2022,'базовый',
    'stereo-course/merzlyak-10-base','5-е стереотипное');
  for (const b of [a,st,m10,ic]) {
    const prefix = b.url + ([a,st].includes(b) ? 'textbook/' : '');
    if ([a,st].includes(b)) b.files.push(prefix.slice(1)+'data/course.json');
    const data = json(b.files.at(-1));
    if (b === a) {
      b.files.push('geometry-course/textbook/source-inventory.json');
      const [lo,hi] = json(b.files.at(-1)).summary.continuousExerciseNumbers;
      for (let n=lo;n<=hi;n++) exercise(b,n,{kind:'main'});
    }
    if (b === ic) {
      for (const t of data.sections) point(b,t.id,{title:t.title,page:t.printedPages[0],
        goal:t.lessonIds.map(id => data.lessons.find(l => l.id === id).steps.at(-1)?.prompt),
        skills:t.textbookPointSpan,help:['steps'],
        url:prefix+'#'+t.lessonIds[0], practice:t.lessonIds.length, taskTypes:['written']});
    }
    if (b === m10) {
      b.files.push('stereo-course/merzlyak-10-base/source-index.json');
      for (const t of json(b.files.at(-1)).paragraphs) {
        const l = data.lessons.find(l => l.source.collection === 'theory' && +l.source.point === t.id &&
          l.source.subpart === 'обзор') || data.lessons.find(l => l.source.exercise === t.id+'.1');
        point(b,t.id,{title:t.title,page:t.printedPageStart,url:l ? prefix+'#'+l.id : null,
          taskTypes:['stereometry'],help:l?.help ? ['steps'] : [],goal:l?.steps.at(-1)?.prompt || l?.title});
      }
    }
    const published = new Set(data.lessons.map(l => l.id));
    for (const l of b === ic ? data.lessons : data.catalog.entries) {
      const s = l.source;
      if (!s.exercise) continue;
      const scope = b === ic ? s.work+'/'+s.variant : s.collection === 'selfcheck' ? s.chapter : null;
      const row = exercise(b,s.exercise,{kind:s.collection, scope,
        point:s.paragraph ?? null, page:s.printedPages[0]});
      row.page ??= s.printedPages[0];
      if (published.has(l.id) && l.status !== 'draft') {
        selected(row,{id:l.id,subpart:s.subpart || null, page:s.printedPages[0],url:prefix+'#'+l.id});
      }
    }
  }
  pg.files.push('geometry-pogorelov/textbook/source-map.json');
  for (const t of json(pg.files.at(-1)).exercises) {
    selected(exercise(pg,t.number,{scope:t.paragraph,page:t.printedPage}),
      {id:t.id,subpart:t.part,url:pg.url+'textbook/#task/'+t.id});
  }
  for (const [slug,year] of [['10-advanced',2019],['11-base',2019],['11-advanced',2020]]) {
    const dir = 'stereo-course/merzlyak-'+slug+'/', data = json(dir+'book.json');
    const b = book('merzlyak-'+slug,{subject:'Геометрия',grade:slug.slice(0,2),year,authors:data.authors,
      level:slug.endsWith('base') ? 'базовый' : 'углублённый',files:[dir+'book.json'],
      url:'/'+dir,toc:slug === '11-base' ? 'partial-toc' : 'project-map'});
    const examples = new Map([...data.lessons,...data.extra].map(t => [t.source,t]));
    for (const t of data.lessons) {
      point(b,t.n,{title:t.title,page:t.page,goal:t.goal,taskTypes:[t.model],url:b.url+'#lab/'+t.n,
        explanation:!!t.idea,help:['hint','steps'],practice:t.steps.length,transfer:!!t.transfer});
      const index = data.index[t.n];
      if (!index) continue;
      for (let i=1;i<=index.last;i++) {
        const n = t.n+'.'+i;
        if (index.gaps?.includes(i)) {
          exercise(b,n,{point:t.n,status:'source-gap'});
          continue;
        }
        const page = index.pages.filter(([first]) => first <= i).at(-1)?.[1];
        const row = exercise(b,n,{point:t.n,page,url:b.url+'#'+n});
        if (examples.has(n)) selected(row,{url:row.url});
      }
    }
  }
  const f = 'stereo-course/reader/pogorelov.json', data = json(f);
  const p = book('pogorelov10-11',{subject:'Геометрия',authors:'А. В. Погорелов', grade:'10–11',
    year:data.edition,toc:'project-map',files:[f],url:'/stereo-course/pogorelov-10-11/'});
  for (const [id,title,,question,,,hint,solution,,model,section,n,page,advanced] of data.cards) {
    const [,kind,,number] = id.split('-'), href = p.url+'#'+id;
    if (kind === 'theory') {
      point(p,n,{title:data.points[n-1],page,paragraph:section,advanced,goal:question,explanation:!!solution,
        taskTypes:[model],help:hint ? ['hint'] : [],practice:title,url:href});
    } else {
      selected(exercise(p,number,{scope:section,kind,page,point:n || null}),{id,url:href});
    }
  }

  for (const b of Object.values(books)) {
    b.edition ??= b.title || null;
    b.volumes = uniq([b.part,...b.points.map(t => t.part),...b.numbers.map(e => e.part)]);
    b.files ??= ['school/textbooks.js', 'school/verified-book-routes.js'];
    if (b.id === 'source-50') b.files.push('school/makarychev9-2017-book.js');
    if (b.id === 'source-78') b.files.push('school/makarychev8-2013-book.js');
    const linked = new Map();
    for (const n of b.numbers) {
      if (!n.point) continue;
      const key = String(n.point);
      const totals = linked.get(key) || {};
      totals[n.status] = (totals[n.status] || 0)+1;
      linked.set(key, totals);
    }
    b.points.forEach((t,i) => {
      t.next = b.points[i+1]?.url || null;
      t.numberCoverage = linked.get(String(t.id)) || null;
      t.searchCatalogue = !!t.url && assistantLinks.has(t.url);
    });
  }
  const volumeGroups = [[11,12],[20,21],[24,25],[46,47],[51,52],[66,67],[70,71,73],[89,90],[101,102,103]]
    .map(group => group.map(n => 'source-'+n));
  for (const ids of volumeGroups) {
    for (const [i,id] of ids.entries()) {
      const b = books[id];
      assert.equal(b.part,i+1);
      assert.equal(b.year,books[ids[0]].year);
      b.volumeCards = ids;
    }
  }
  const count = key => cards.filter(c => c.route === key).length;
  return {schema:1, summary:{cards:cards.length,general:count('general'),routed:cards.length-count('general'),
    separate:separate.length,catalogue:catalogue.length},cards,separate,catalogue,search,books};
}
function summary(report) {
  const result = {}, repeat = {}, constructions = [];
  for (const b of Object.values(report.books)) {
    if (!b.points.length && !b.numbers.length) continue;
    const counts = {points:b.points.length, numbers:b.numbers.length};
    for (const n of b.numbers) counts[n.status] = (counts[n.status] || 0) + 1;
    result[b.id] = counts;
    for (const t of b.points) {
      if (b.files.includes('school/topic-practice/course.js')) {
        const status = t.repeat || 'unknown';
        repeat[status] = (repeat[status] || 0) + 1;
      }
      if (t.construction) constructions.push({book:b.id,point:t.id,tasks:t.construction.tasks.length,
        wholeDrawing:t.construction.wholeDrawing});
    }
  }
  return {summary:report.summary, repeat, constructions, editions:result, general:report.cards.filter(c => c.route === 'general').map(c => c.id)};
}
module.exports = {audit,summary,repeatEvidence};
if (require.main === module) {
  const report = audit(), key = process.argv[2];
  const result = key === '--summary' ? summary(report) : key ? report.books[key] : report;
  if (!result) throw new Error('Unknown edition: '+key);
  console.log(JSON.stringify(result,null,2));
}
