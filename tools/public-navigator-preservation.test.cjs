'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),{execFileSync}=require('node:child_process');
const {restorePublicNavigator,snippet,rollout}=require('./public-navigator-preservation.cjs');
const root=path.resolve(__dirname,'..'),pages=require('../assets/assistant/pages.json');
const {beforeMetadata}=require('./seo-preservation.cjs');
const hash=raw=>crypto.createHash('sha256').update(raw).digest('hex');
test('every inventoried public page has one exact existing navigator pair; all added pages recover original bytes',()=>{
  assert.deepEqual(pages,[...new Set(pages)].sort());
  assert.deepEqual([...rollout.existingPages,...Object.keys(rollout.addedPages)].sort(),pages);
  assert.deepEqual(Object.keys(rollout.provenance).sort(),pages,'Every public document has recorded discovery provenance');
  assert.deepEqual(pages.filter(name=>Object.hasOwn(rollout.excluded,name)),[],'Covered and excluded documents must be disjoint');
  const tag1=snippet.trim().split('\n')[0],tag2=snippet.trim().split('\n')[1];
  for(const name of pages){
    assert(!/^(?:book|b|learning|downloads|docs|tools)\//.test(name),name);
    const raw=fs.readFileSync(path.join(root,name)),text=raw.toString('utf8');
    assert.equal(text.split(tag1).length,2,name+' data include');
    assert.equal(text.split(tag2).length,2,name+' widget include');
    assert.equal((text.match(/navigator-data\.js/g)||[]).length,1,name+' no competing data tag');
    assert.equal((text.match(/navigator-widget\.js/g)||[]).length,1,name+' no competing widget tag');
    if(!rollout.addedPages[name])continue;
    const row=rollout.addedPages[name],original=restorePublicNavigator(name,raw);
    assert.equal(hash(beforeMetadata(name,raw)),row.afterSha256,name+' exact payload including verified SEO transition');
    assert.equal(hash(original),row.beforeSha256,name+' complete original payload');
    const sourceSha=row.sourceSha||rollout.baseSha;
    const committed=execFileSync('git',['show',sourceSha+':'+name],{cwd:root,maxBuffer:16e6});
    // A later explicitly reviewed source commit may already include this same
    // exact pair. Its complete payload must still match the current binding.
    const source=restorePublicNavigator(name,committed);
    assert.deepEqual(original,source,name+' unchanged teaching, math, controls, stores, inline scripts, styles and links relative to the explicit source commit');
    assert.deepEqual(restorePublicNavigator(name,original),original,name+' original identity');
  }
});
test('normalization cannot hide altered tags, missing or duplicate scripts, extra code, math or source edits',()=>{
  for(const name of ['trainers/oge-task6-fractions.html','geometry-course/textbook/index.html','stereo-course/textbook/index.html','ege-profil/trainers/stereo-t14.html','courses/vilenkin-6-part-1/textbook.html','soviet-math/arithmetic-practice.html']){
    const published=fs.readFileSync(path.join(root,name));
    const raw=beforeMetadata(name,published),text=raw.toString('utf8'),row=rollout.addedPages[name];
    for (const changed of [Buffer.concat([published,Buffer.from('changed')]),Buffer.from(published.toString().replace('<title>', '<title>changed'))]) {
      assert.equal(beforeMetadata(name,changed),changed,name+' reject mutations to the published version');
      assert.notEqual(hash(restorePublicNavigator(name,changed)),row.beforeSha256,name+' never recover unreviewed HTML');
    }
    for(const changed of [text.replace('defer src="/assets/assistant/navigator-data','async src="/assets/assistant/navigator-data'),text.replace(snippet,''),text.replace(snippet,snippet+snippet),text.replace('navigator-widget.js?v=20261105-site1','navigator-widget.js?v=other'),text.replace(snippet,snippet.replace('</script>','void "changed";</script>')),text+'\n<!-- changed teaching or runtime -->',text.replace('<title>','<title>Changed source '),text.replace(snippet,snippet.replace(' defer ',' onclick="changed()" defer '))]){
      assert.notEqual(changed,text,name+' effective negative probe');
      const result=restorePublicNavigator(name,Buffer.from(changed));
      // Removing both includes legitimately recovers the exact old file;
      // the current-page gate above still rejects that missing-feature probe.
      if(changed===text.replace(snippet,''))assert.equal(hash(result),row.beforeSha256);
      else assert.notEqual(hash(result),row.beforeSha256,name+' unknown change must fail historical identity');
      assert.notEqual(hash(Buffer.from(changed)),row.afterSha256,name+' current payload gate rejects every mutation');
    }
    assert.deepEqual(restorePublicNavigator('unrelated.html',raw),raw,'wrong route cannot normalize');
  }
});
test('sitemap coverage is complete with two dedicated learning interfaces',()=>{
  const xml=fs.readFileSync(path.join(root,'sitemap.xml'),'utf8'),urls=[...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(x=>new URL(x[1]).pathname);
  assert.ok(urls.length>0,'public sitemap is not empty');
  assert.equal(new Set(urls).size,urls.length,'public sitemap paths are unique');
  assert.deepEqual(Object.keys(rollout.sitemap.excluded).sort(),['/oge/skills/','/school/peterson6/']);
  const offline=fs.readFileSync(path.join(root,'oge/skills/index.html'),'utf8');
  assert.doesNotMatch(offline,/<script\b[^>]*\bsrc\s*=/i,'The standalone skills course must run offline');
  for(const action of ['course','trainer','cabinet'])assert.ok(offline.includes('data-skill-link="'+action+'"'),'Built-in skills navigation: '+action);
  assert.ok(offline.includes('data-mathexam-home-link'),'The offline course keeps its home link');
  // The rollout receipt is historical; the live sitemap grows. Preserve all
  // historical hash/provenance checks above and validate every new public page.
  const exclusions=Object.keys(rollout.sitemap.excluded);
  for(const url of exclusions) assert.ok(urls.includes(url),'Dedicated route remains public: '+url);
  const [tag1,tag2]=snippet.trim().split('\n');
  // Standalone labs and self-contained lessons have no external launcher.
  const standalone=new Set(require('./public-navigator-standalone.json'));
  assert.equal(standalone.size,35);
  assert.equal([...standalone].filter(url=>url.startsWith('/learning/')).length,13);
  for (const url of standalone) assert(urls.includes(url)&&!exclusions.includes(url),url);
  let covered=0;
  for(const url of urls){
    if(exclusions.includes(url)){
      assert.equal(rollout.sitemap.excluded[url],'Existing dedicated task-aware helper; no competing launcher.',url);
      continue;
    }
    const file=url.slice(1)+(url.endsWith('/')?'index.html':'');
    if(standalone.has(url)){
      assert.doesNotMatch(fs.readFileSync(path.join(root,file),'utf8'),/navigator-(?:data|widget)\.js/i,url);
      continue;
    }
    assert(!/^(?:book|b|learning|downloads|docs|tools)\//.test(file),file);
    assert(!Object.hasOwn(rollout.excluded,file),'Previously excluded route requires review: '+file);
    const text=fs.readFileSync(path.join(root,file),'utf8');
    assert.equal(text.split(tag1).length,2,file+' exact data include');
    assert.equal(text.split(tag2).length,2,file+' exact widget include');
    assert.equal((text.match(/navigator-data\.js/g)||[]).length,1,file+' no competing data tag');
    assert.equal((text.match(/navigator-widget\.js/g)||[]).length,1,file+' no competing widget tag');
    covered++;
  }
  assert.equal(covered,urls.length-exclusions.length-standalone.size);
});

test('course DOM mirrors resolve public and page-relative scripts only inside the repository', t => {
  const os=require('node:os'),vm=require('node:vm');
  const {resolvePublicScript,loadSchoolModels}=require('./public-page-script.cjs');
  const temp=fs.mkdtempSync(path.join(os.tmpdir(),'public-script-'));
  t.after(()=>fs.rmSync(temp,{recursive:true,force:true}));
  const site=path.join(temp,'site'),school=path.join(site,'school'),assets=path.join(site,'assets');
  fs.mkdirSync(school,{recursive:true});fs.mkdirSync(assets);
  fs.writeFileSync(path.join(assets,'shared.js'),'window.fixture=true;');
  fs.writeFileSync(path.join(school,'lesson.js'),'window.lesson=true;');
  fs.writeFileSync(path.join(temp,'outside.js'),'outside');
  fs.symlinkSync(path.join(temp,'outside.js'),path.join(school,'linked.js'));
  assert.equal(resolvePublicScript(site,school,'lesson.js?v=1'),path.join(school,'lesson.js'));
  assert.equal(resolvePublicScript(site,school,'/assets/shared.js?v=1'),path.join(assets,'shared.js'));
  assert.equal(resolvePublicScript(site,school,'../assets/shared.js'),path.join(assets,'shared.js'));
  for(const src of ['../../outside.js','/../outside.js','linked.js','//example.test/x.js','https://example.test/x.js',
    '/assets/%2e%2e/x.js','data:text/javascript,1','bad\\file.js','/assets/shared.js#altered']){
    assert.throws(()=>resolvePublicScript(site,school,src),src);
  }
  const world=vm.createContext({window:{}});
  loadSchoolModels(site,'<script defer src="lesson.js?v=1"></script>',world);
  assert.equal(world.window.lesson,true);
  assert.throws(()=>loadSchoolModels(site,'<script defer src="/assets/shared.js"></script>',world),/Unreviewed/);
});

test('reviewed public search covers the live lesson index, routes and follow-ups', () => {
  const stats = require('./public-navigator-index.cjs').verify();
  const api = require('../assets/assistant/navigator-data.js');
  assert.equal(stats.editorial + stats.lessons, api.catalogue.length);
  require('./public-navigator-discovery.cjs');
  for (const row of api.catalogue.filter(x => x.id.startsWith('catalog-'))) {
    assert.equal(api.respond({text:row.title,pathname:'/'}).links[0]?.url, row.url, row.id);
  }
  const first = [
    ['Порценты','/trainers/prosto-procenty-6.html'],
    ['Сложные задачи на проценты','/learning/grade6-percent-proportions/practice.html'],
    ['Геометрия','/geometry-course/first-steps/'],
    ['Геометрия 7','/geometry-course/grade7/'],
    ['Хочу заниматься с нуля','/foundations/'],
    ['Школьная программа','/courses/']
  ];
  for (const [text, expected] of first) {
    assert.equal(api.respond({text,pathname:'/'}).links[0]?.url, expected, text);
  }
  for (const text of ['График линейной функции','Логарифмы','Стереометрия','Функции','Парабола','Векторы','ВПР 8 класс','Задания на проценты']) {
    const result=api.respond({text,pathname:'/'});
    assert(!result.links.some(x=>/college-|attestaciya-/.test(x.url)), text);
  }
  console.log('SCHOOL_SEARCH_INDEX_OK', stats);
});

test('the dissection is discoverable by its question, alongside the theorem, apart from multiplication', () => {
  const api = require('../assets/assistant/navigator-data.js');
  const urls = text => api.respond({text, pathname:'/'}).links.map(link => link.url);
  const lab = '/trainers/pythagoras-lab.html';
  for (const question of ['Куда исчезнет квадрат?', 'Один квадрат или два?'])
    assert.equal(urls(question)[0], lab);
  assert.deepEqual(urls('Теорема Пифагора 8 класс'), [
    '/geometry-course/atlas/pythagoras.html', lab, '/trainers/grade8-roots-pythagoras.html'
  ]);
  assert.equal(urls('таблица Пифагора')[0], '/trainers/oge-basics/multiplication-division/multiplication-pythagoras-table.html');
});

test('textbook search uses published edition coordinates and distinguishes exercise, page and point', async t=>{
  require('./public-navigator-books.cjs').verify();
  const data = require('../assets/assistant/book-index.json');
  const {searchBooks,bookLabel} = await import('../assets/assistant/book-search.js');
  const request = t.mock.method(global,'fetch',async (path,options)=>{
    assert.match(path,/^\/assets\/assistant\/book-index\.json\?v=\d+$/);
    assert.deepEqual(options,{credentials:'omit',referrerPolicy:'no-referrer'});
    return {ok:true,json:async()=>structuredClone(data)};
  });
  const first = async (text,url)=>{
    const hit=await searchBooks(text);
    assert.equal(hit?.links[0]?.url,url,text);
    if(hit.links[0].ref) {
      const printed=await bookLabel(hit.links[0].ref);
      assert((await searchBooks(printed)).links.some(row=>row.url===url),printed);
    }
    return hit;
  };
  for (const t of data.units.filter(u=>u.author==='Мерзляк' && u.grade===8)) {
    await first('Мерзляк 8 § '+t.point,t.url);
    await first('Мерзляк 8, 2022 г., с. '+t.page,t.url);
  }
  assert.match((await first('Мерзляк 8 № 20','/school/merzlyak/#g8')).text,/Точного разбора пока нет/);
  await first('Мерзляк 8 с. 20','/school/merzlyak/#g8/p3');
  await first('Мерзляк 8 углублённый 2019 § 20','/school/index.html#book/source-65');
  await first('Мерзляк 6 § 44','/school/merzlyak/#g6/p44');
  const cards=(await searchBooks('Петерсон 7')).links;
  assert.deepEqual(cards.map(x=>x.url),[101,102,103].map(id=>'/school/index.html#book/source-'+id));
  for (const [i,row] of cards.entries()){
    assert.match(row.title,/2011 · ч. [123] · Упражнения по темам класса/);
    await first('Петерсон 7 2011 ч. '+(i+1),row.url);
  }
  await first('Петерсон 6 ч. 1 № 177б','/school/peterson6/#lesson/p08/1');
  await first('Петерсон 6 ч. 3 тема 55','/school/peterson6/#lesson/p55');
  await first('Петерсон 5 ч.1 № 1(3)','/school/peterson5/#lesson/p01/0');
  await first('Виленкин 5 №1.1','/school/index.html?course=vilenkin5#lesson/v5f-printed-1-1');
  await first('Виленкин 6 ч. 1 п. 22 с. 142','/school/index.html?course=vilenkin6#v6-unit/22');
  await first('Виленкин 6 № 3.128 (б)','/courses/vilenkin-6-part-1/textbook.html#unit/22/task/v6-book-3-128-b');
  for(const query of ['Виленкин 6 № 3.128 (в)','Виленкин 6 № 3.130']){
    const hit=await first(query,'/school/index.html?course=vilenkin6#v6-unit/22');
    assert.match(hit.text,/Точного разбора пока нет/);
  }
  await first('Никольский 11 п. 4.1','/school/nikolsky11/#u4.1');
  await first('Макарычев 9 № 4б','/school/m9-exercises/index.html#4/1');
  const exercise='Макарычев 9 №',base='/school/m9-exercises/index.html#';
  for(const [query,n,indices] of [
    ['79а',79,[0,1,2,3]],['79 (б)',79,[4,5,6,7]],['83а',83,[0]],['83б',83,[1]],
    ['93',93,[0,1]],['93 (5 секунд)',93,[0]],['93 10 секунд',93,[1]],
    ...[1,2,3,4,5].map(i=>['97 ('+i+')',97,[i-1]])
  ]){
    const hit=await searchBooks(exercise+query);
    assert.deepEqual(hit.links.map(x=>x.url),indices.map(i=>base+n+'/'+i),query);
    for(const row of hit.links)assert.equal(await bookLabel(row.ref),exercise+query);
    if(n===93)for(const row of hit.links)assert.match(row.title,/№ 93 · (?:5|10) секунд · с\. 30/);
  }
  for(const query of ['79в','79 (1)','93 (5)','93 (10)','97 (6)']){
    const hit=await searchBooks(exercise+query);
    assert.ok(hit.links.every(x=>x.title.startsWith('Только тема')),query);
  }
  // Check all verbal action labels, including those with several words.
  for(const item of require('../school/m9-exercises/data.js').exercises){
    for(const [i,p] of item.parts.entries()){
      if(!p.label||p.label.includes(' · ')||/^(?:\d*[а-я]|\d+)$/.test(p.label))continue;
      const text=exercise+item.number+' ('+p.label+')';
      await first(text,base+item.number+'/'+i);
    }
  }
  const privateHit=await searchBooks(exercise+'79а личная запись');
  assert.equal(privateHit.links.length,4);
  for(const row of privateHit.links)assert.equal(await bookLabel(row.ref),'Макарычев 9 · 2023 · № 79 (а)');
  const replacement=await first('Макарычев 8, 2024, № 1076','/school/makarychev8/#lesson/p42/43');
  assert.match(replacement.text,/Точного разбора пока нет/);
  assert.equal(replacement.links.filter(x=>x.title.startsWith('Авторский аналог')).length,2);
  for (const text of [
    'Петерсон 7','Петерсон 7 2011 ч. 2','Петерсон 7 часть 3','Мерзляк 8 с.20',
    'Мерзляк 8 № 20','Мерзляк 8 дискриминант','Мерзляк 8, 2022, § 20, с. 164',
    'Никольский 11 п.4.1','Петерсон 6 ч.3 тема 55','Петерсон 5 ч.1 №1(3)',
    'Виленкин 6 2024 ч. 1 № 3.128 (б)','Виленкин 6 №3.130','Макарычев 8 2024 №1076'
  ]) {
    const found=await searchBooks(text);
    assert.ok(found.links.length,text);
    for(const row of found.links){
      assert.ok(row.ref.every(Number.isSafeInteger));
      assert.equal(await bookLabel(row.ref),text);
    }
  }
  assert.equal(await bookLabel([-1,102]),'Петерсон 7 2011 · ч. 2');
  assert.equal(await bookLabel([-2,900000]),'');
  for(const text of ['Мерзляк 8 § 20 личная заметка','Мерзляк 8 § 20 323 128']){
    const found=await searchBooks(text);
    assert.equal(await bookLabel(found.links[0].ref),'Мерзляк 8 · 2022 · § 20 · с. 164');
  }
  assert.equal(await searchBooks('ОГЭ № 20'),null);
  assert.equal(await searchBooks('ВПР 6 класс № 3'),null);
  assert.equal(request.mock.callCount(),1);
});
