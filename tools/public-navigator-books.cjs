// Rebuild after a source map or lesson order changes. Publish coordinates only.
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const root = path.resolve(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const readBook = (file, window = {}) => {
  vm.runInNewContext(read('school/' + file + '.js'), {window});
  return window;
};

function build() {
  const curriculum = {books:[{id:'makarychev7-2024',mapping:[]}]};
  readBook('textbooks', {WorkshopCurriculum:curriculum});
  const books = curriculum.sources.map(s => {
    const grades = s.title.match(/(1[01]|[5-9])(?:[–-](1[01]|[5-9]))? клас/);
    const authors = s.title.split(/ [—-] /).at(-1).match(/[А-ЯЁ][а-яё]{3,}/g);
    assert(grades && authors && Number(s.year), s.title);
    return {id:s.number, from:+grades[1], to:+(grades[2] || grades[1]),
      authors, year:+s.year, part:+s.part, level:s.level.startsWith('не указан')?'':s.level};
  });
  const units = [];
  // Each direct match is [printed number, subpart, page, task index or URL].
  // Map-only entries carry [first number, last number, page] and no task.
  function unit(author, grade, year, part, point, page, title, url, section) {
    const record = {author,grade,year,part,point,page,title,url,section};
    units.push(record);
    return record;
  }
  function task(u, number, subpart, page, target) {
    assert(u && number && page && (Number.isInteger(target) || /^\/(?:school|courses|trainers)\//.test(target)));
    (u.tasks ||= []).push([String(number),subpart,page,target]);
  }
  function range(u, start, end, page) {
    const rows = u.ranges ||= [];
    const prev = rows.at(-1);
    if (prev && prev[2] === page && prev[1]+1 === start) prev[1] = end;
    else rows.push([start,end,page]);
  }
  for(let grade = 5; grade <= 9; grade++) {
    const data = readBook('merzlyak/grade'+grade).MathExamMerzlyak[grade];
    assert.match(data.edition,/2022/);
    for(const t of data.topics) unit('Мерзляк',grade,2022,0,t.n,t.page,t.title,'/school/merzlyak/#g'+grade+'/p'+t.n,t.n);
  }
  const nikolsky = {};
  for(const part of [1,2,3,4]) readBook('nikolsky11/part'+part,nikolsky);
  for(const t of readBook('nikolsky11/book',nikolsky).MathExamNikolsky[11].topics) {
    unit('Никольский',11,2022,0,t.code,t.page,t.title,'/school/nikolsky11/#u'+t.code.replace('*',''),t.chapter);
  }
  const {v6,m9} = require('../school/editions-content.js');
  const v5 = require('../school/vilenkin5-lessons.js').unitRows;
  function annual(author, grade, year, id, key, rows, split) {
    return rows.map(([title,page],i) => unit(author,grade,year,split ? i<split?1:2 : 0,i+1,page,title,
      '/school/index.html?course='+id+'#'+key+'-unit/'+(i+1)));
  }
  const fifth = annual('Виленкин',5,2023,'vilenkin5','v5',v5.slice(0,51),24);
  const c = {pathById:{vilenkin5:{}},lessons:[],byId:{}};
  require('../school/vilenkin5-numbered.js').install(c,{});
  for (const id of c.pathById.vilenkin5.numbered) {
    const l = c.byId[id];
    assert.equal(fifth[l.point-1].part,l.source.part);
    task(fifth[l.point-1],l.number,'',l.source.page,'/school/index.html?course=vilenkin5#lesson/'+id);
  }
  const sixth = annual('Виленкин',6,2024,'vilenkin6','v6',v6.map(r=>[r[0],r[2]]),23);
  const dir = 'courses/vilenkin-6-part-1/textbook-data/';
  const selections = new Set(['A','B','C','D'].flatMap(letter=>
    JSON.parse(read(dir+'units-'+letter+'.json')).flatMap(unit=>unit.tasks.map(t=>unit.id+'/'+t.id))));
  const coverage = new Map(JSON.parse(read(dir+'coverage.json')).entries.map(e=>[e.sourceId,e]));
  for(const entry of JSON.parse(read(dir+'source-catalog.json')).entries) {
    if(entry.kind!=='exercise') continue;
    const u = sixth[entry.pointId-1];
    assert.equal(u.part,entry.bookPart);
    // Keep dotted numbers literal, including the printed 7.361 in part two.
    (u.numbers ||= []).push([entry.number,entry.printedPage]);
    for(const s of coverage.get(entry.id).selections) {
      assert.equal(s.unitId,u.point);
      assert(selections.has(s.unitId+'/'+s.taskId),s.taskId);
      const sub = /^(?:рисунок )?([а-я]|\d+)(?:,|$)/.exec(s.selectedSubpart)?.[1] || '';
      task(u,entry.number,sub,entry.printedPage,
        '/courses/vilenkin-6-part-1/textbook.html#unit/'+s.unitId+'/task/'+encodeURIComponent(s.taskId));
    }
  }
  const ninth = annual('Макарычев',9,2023,'makarychev9','m9',m9.map(r=>[r[0],r[2]]));
  for (const e of require('../school/m9-exercises/data.js').exercises) {
    e.parts.forEach((p,i)=> task(ninth[parseInt(e.point,10)-1],e.number,p.label,e.page,
      '/school/m9-exercises/index.html#'+e.number+'/'+i));
  }
  for(const grade of [5,6,7,8]) {
    const peterson = grade<=6;
    const folder = (peterson?'peterson':'makarychev')+grade;
    const data = readBook(folder+'/data');
    const book = data.PetersonCourse || data.MakarychevCourse;
    const lessons = new Map();
    for(const l of book.lessons) {
      const section = book.sourceMap?.sections.find(s=>s.kind==='topic' && s.id===l.order);
      const u = unit(peterson?'Петерсон':'Макарычев',grade,peterson?2019:2024,peterson?l.part||1:0,
        l.order,l.page,l.title,'/school/'+folder+'/#lesson/'+l.id,section?.paragraph);
      lessons.set(l.id,u);
      if(section?.exerciseRange) range(u,...section.exerciseRange,null);
      l.tasks.forEach((t,index)=>{
        const source = t.source;
        if(source?.type!=='textbook')return;
        const ref = /№\s*(\d+)(?:\s*\(\s*(\d*[а-я]|\d+)(?=\)|,)|([а-я])(?=$|[,\s])|,\s*([а-я]),)?/.exec(source.reference);
        assert(ref,source.reference);
        task(u,ref[1],ref[2]||ref[3]||ref[4]||'',source.page,index);
      });
    }
    for(const [part,byNumber] of Object.entries(book.exerciseIndexByPart||{})) {
      for(const [number,e] of Object.entries(byNumber)) {
        const u = lessons.get(e.lesson);
        assert.equal(u.part,+part);
        if(!e.missing) range(u,+number,+number,e.page);
        if(part==='1' && ['303','305'].includes(number))
          task(u,number,'',e.page,'/trainers/maxim-peterson6/#'+(number==='303'?'meeting':'ratio')+'?example='+number);
      }
    }
    for(const a of book.sourceAlternatives||[]) {
      const u = lessons.get(a.lessonId);
      const tasks = book.lessons.find(l=>l.id===a.lessonId).tasks;
      const index = tasks.findIndex(t=>t.id===a.taskId);
      assert(index>=0);
      (u.alternatives ||= []).push([String(a.number),a.page,index,tasks[index].title]);
    }
  }
  assert.equal(new Set(units.map(t=>t.url)).size,units.length);
  const direct = units.flatMap(u=>u.tasks || []).map(t=>t[3]).filter(url=>typeof url==='string');
  for(const url of [...units.map(u=>u.url),...direct]) {
    const target = new URL(url,'https://mathexam.space');
    assert.equal(target.origin,'https://mathexam.space');
    assert(fs.existsSync(path.join(root,target.pathname,target.pathname.endsWith('/')?'index.html':'')),url);
  }
  return {books,units};
}
function verify(write=false){
  const data = build();
  const lines = rows=>rows.map(r=>'  '+JSON.stringify(r)).join(',\n');
  const next = '{"books":[\n'+lines(data.books)+'\n],"units":[\n'+lines(data.units)+'\n]}\n';
  const file = 'assets/assistant/book-index.json';
  if(write) fs.writeFileSync(path.join(root,file),next);
  assert(read(file)===next,'Run node tools/public-navigator-books.cjs --write and review the diff');
  console.log('BOOK_INDEX_OK',data.books.length,'editions/parts,',data.units.length,'units,',
    data.units.flatMap(u=>u.tasks||[]).length,'linked tasks');
}
module.exports = {verify};
if(require.main===module) verify(process.argv.includes('--write'));
