'use strict';
// Follow the actual anchors from a workshop. A 200 OK at the course root does not
// prove that its selected lesson, variant or question loaded.
const assert = require('node:assert/strict');
const {engine,origin,openBrowser,newPage} = require('./local-browser.cjs');
const {catalog,getLesson} = require('../../assets/profile-workshops/catalog.js');
const exam = require('../../ege-profil/exam-map.js');
const topics={
  14:[
    /Стереометрия с доказательством/i,
    /Угол прямой с плоскостью/i,/Перпендикуляр и его проекция/i,
    /Линейный угол двугранного угла/i,/Неравные стороны основания/i,
    /Три ребра в одной вершине/i,/Расстояние от точки до плоскости/i,
    /Сечение через середины рёбер[\s\S]*Найдём нужную грань/i,/Квадрат внутри тетраэдра/i,
    /Скрещивающиеся прямые[\s\S]*Выделяем основание/i,/Две диагонали граней/i
  ],
  17:[
    /Планиметрия с доказательством/i,
    /Подобие и параллельная прямая/i,/площадь равна 60/i,
    /Вписанный четырёхугольник и высота/i,/условие 12 из 12[\s\S]*угол B тупой/i,
    /Из внешней точки P проведены касательная/i,/П3 · Секущие Четырёхугольник/i,
    /длину медианы AM/i,/площадь равна 84/i,
    /Сколько общих касательных/i,/условие 5 из 12[\s\S]*пересекаются в точках A и B/i
  ],
  18:[
    /Задачи с параметром/i,
    /Похожая запись, другой ход/i,/13 \/ 60[\s\S]*ровно три различных корня/i,
    /Когда нельзя делить/i,/05 \/ 60[\s\S]*ровно один действительный кор/i,
    /Сокращение с запретом/i,/09 \/ 60[\s\S]*ровно один действительный/i,
    /Два положительных корня/i,/07 \/ 60[\s\S]*два различных корня/i,
    /34 \/ 60[\s\S]*ровно три различные пары/i,/32 \/ 60[\s\S]*четыре различных решения/i
  ],
  19:[
    /Числа и их свойства/i,
    /Стопки жетонов/i,/Оценка и достигающий её пример/i,
    /Две проверки на остаток/i,/Задача 04/i,
    /Цифры меняются местами/i,/Задача 08/i,
    /Задача 15/i,/Задача 16/i,
    /Две доски/i,/Задача 29/i
  ]
};
async function run(browser,n,width) {
  const ctx=await newPage(browser,width);
  const {page,enter,q,finish}=ctx;
  page.setDefaultTimeout(30000);
  let visited=0;
  for(const [i,[method]] of catalog[n].topics.entries()){
    const {lesson}=await getLesson(n,method);
    const links=[...lesson.links,{href:exam.href(n)}];
    const query='ege='+n+'&proof=again'+(method?'&method='+method:'');
    await enter(query,'[data-stage=again]');
    for(const j of (i ? [0,1] : [0,1,2])) {
      const {href}=links[j];
      const link=q('.pw-links a').nth(j);
      assert.equal(await q('h2').textContent(),lesson.title);
      assert.equal(await link.getAttribute('href'),href);
      const target=topics[n][j===2?0:i*2+j+1];
      await Promise.all([page.waitForURL(origin+href),link.click()]);
      await page.waitForLoadState('load');
      await page.waitForFunction(pattern=>{
        const root = document.querySelector('main') || document.body;
        return new RegExp(pattern,'i').test(root.innerText.replace(/\s+/g,' '));
      },target.source);
      await page.evaluate(()=>document.fonts.ready.then(()=>{}));
      assert.equal(page.url(),origin+href);
      assert.ok(await page.locator('main :is(input,button,summary,a):visible').count(),href);
      const overflow=await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth);
      assert.ok(overflow<=1,href+': horizontal overflow '+overflow);
      visited++;
      await page.goBack();
      await q('[data-stage=again]').waitFor();
      assert.equal(page.url(),origin+'/?'+query+'#10-11');
    }
  }
  await finish();
  assert.equal(visited,11);
  console.log(engine,width,'№'+n,'reached all',visited,'course targets');
}
(async()=>{
  const browser=await openBrowser();
  const widths=(process.env.WORKSHOP_WIDTHS || '320,1280').split(',').map(Number);
  try {
    for(const w of widths) for(const n of [14,17,18,19]) await run(browser,n,w);
  } finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
