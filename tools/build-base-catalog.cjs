// Regenerate the static catalogue and no-JS reading material from the actual
// lesson registry. Existing anchors have editorial text and must never vanish.
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const dir = path.resolve(__dirname, '../ege-baza');
global.window = global;
for (const file of ['path/data','path/practice','path/equation-practice','exam-map','quick-lessons']) require(path.join(dir,file+'.js'));
const tasks = EgeBazaExamMap.catalog();
const url = 'https://mathexam.space/ege-baza/';
const familyUrl = item => '/ege-baza/path/index.html#lesson='+item.id;
const esc = s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const replace = (html, key, next) => {
  const start = '<!-- base-'+key+':start -->', end = '<!-- base-'+key+':end -->';
  assert(html.includes(start) && html.includes(end));
  return html.slice(0,html.indexOf(start))+start+'\n'+next+'\n'+html.slice(html.indexOf(end));
};
const crumbs = { '@type':'BreadcrumbList', itemListElement:[
  { '@type':'ListItem',position:1,name:'MathExam',item:'https://mathexam.space/' },
  { '@type':'ListItem',position:2,name:'Базовый ЕГЭ',item:url }
]};
const schema = nodes=>'<script type="application/ld+json">'+JSON.stringify({'@context':'https://schema.org','@graph':[crumbs,...nodes]}).replaceAll('<','\\u003c')+'</script>';
for (const file of ['index.html','path/index.html']) {
  const dest = path.join(dir,file);
  const old = fs.readFileSync(dest,'utf8');
  let html;
  if (file==='index.html') {
    const anchors = new Map(Array.from(old.matchAll(/<a href="(\/ege-baza\/path\/index.html#lesson=[\w-]+)">([^<]+)<\/a>/g),m=>[m[1],m[0]]));
    const blocks = tasks.map(task=>{
      const list = task.items.map(item=>{
        const href=familyUrl(item);
        const anchor=anchors.get(href) || `<a href="${href}">${esc(item.title)}</a>`;
        anchors.delete(href);
        return '    <li>'+anchor+'</li>';
      });
      return `<section id="task-${task.pos}" data-base-topics="${task.pos}">
  <h3>№${task.pos}. ${esc(task.title)}</h3>
  <ul class="base-lessons">
${list.join('\n')}
  </ul>
</section>`;
    });
    assert.deepEqual([...anchors.keys()],[],'Unmapped legacy URL');
    html=replace(old,'catalog','<div class="ce-links base-groups">\n'+blocks.join('\n')+'\n</div>');
    html=replace(html,'schema',schema([
      {'@type':'Course',name:'ЕГЭ база 2027',url,inLanguage:'ru',description:'Подготовка по заданиям 1–21 с практикой и разборами.',provider:{'@type':'Organization',name:'MathExam',url:'https://mathexam.space/'}},
      ...BaseQuickLessons.map(l=>({'@type':'LearningResource',name:l.title,description:l.question,inLanguage:'ru',learningResourceType:'Практическое задание'})),
      {'@type':'ItemList',itemListElement:tasks.map(t=>({'@type':'ListItem',position:t.pos,name:t.title,url:url+'#task?pos='+t.pos}))}
    ]));
  } else {
    html=replace(old,'fallback','<noscript><h1>Базовый ЕГЭ. Проверь догадку</h1>\n'+BaseQuickLessons.map(l=>
      `<section itemscope itemtype="https://schema.org/LearningResource"><h2 itemprop="name">№${l.number}. ${esc(l.title)}</h2><p itemprop="description">${esc(l.question)}</p><details><summary>Разбор</summary><p>${esc(l.explain)}</p></details><p>${esc(l.variants[0].question)}</p><details><summary>Проверить решение</summary><p>${esc(l.variants[0].solution)}</p></details></section>`
    ).join('\n')+'\n<a href="../">Все темы курса</a></noscript>');
  }
  if (process.argv.includes('--check')) assert.equal(html===old,true,file+' needs rebuilding');
  else fs.writeFileSync(dest,html);
}
