import {readFileSync,writeFileSync,statSync,existsSync} from 'node:fs'
import moves from './src/transfer.mjs'
import {cards,index} from './src/course.mjs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import vm from 'node:vm'
import {enrich} from '../sync-seo-metadata.mjs'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const read=f=>readFileSync(f,'utf-8')
const replace=(s,t,v)=>s.replace(t,()=>v)
assert.equal(cards.length,330)
assert.equal(cards.filter(c=>c.subject==='p').length,148)
assert.equal(new Set(cards.map(c=>c.id)).size,cards.length)
const offlineMB=Math.ceil((cards.reduce((n,c)=>n+statSync('../../geometry-memory/lessons/'+c.id+'.mp4').size,0)*4/3+1800000)/1e6)
assert.equal(moves.length,24)
assert.equal(new Set(moves.map(t=>t.id)).size,moves.length)
for(const t of moves){
 assert(cards.some(x=>x.id===t.card),t.id)
 assert.equal(t.options.length,3)
 assert.equal(new Set(t.options).size,3)
 assert([0,1,2].includes(t.answer)&&t.why.length>10&&t.q.length>15,t.id)
}
const books=JSON.parse(read('book-map.json'))
assert.equal(books.length,14)
const atlas=JSON.parse(read('../../geometry-course/data/course.json'))
const textbook=new Map(books[0].points.map(p=>[p.n,p.ids]))
const atlasReview=Object.fromEntries(atlas.units.map(u=>[u.id,[...new Set(u.points.flatMap(n=>textbook.get(n)||[]))]]))
for(const [id,ids] of Object.entries(atlasReview))assert(ids.length&&ids.every(id=>cards.some(c=>c.id===id)),id)
const points=books.flatMap(b=>b.points)
assert.equal(points.length,691)
assert.equal(points.filter(p=>p.ids.length).length,688)
const references=new Set(points.flatMap(p=>p.ids))
assert.deepEqual(references,new Set(cards.map(c=>c.id)))
const refresh=process.argv.includes('--timing')
const media=JSON.parse(read('src/timing.json'))
for (const c of cards){
 assert.match(c.id,/^[a-z]+-\d\d$/)
 for(let key of ['q','a','why','title']) assert(c[key]?.length>=3,c.id+' '+key)
 assert([3,4].includes(c.steps.length))
 assert.equal(c.tasks.length,2)
 assert.notEqual(c.tasks[0][1],c.tasks[1][1],c.id+' variants')
 const hints=Array.isArray(c.hint)?c.hint:[c.hint,c.hint]
 assert.equal(hints.length,2,c.id)
 assert(hints.every(h=>typeof h==='string'&&h.length>=20),c.id+' hint')
 for(let [q,n,e] of c.tasks){
  assert(q?.length>10 && e?.length>5,c.id)
  assert(Number.isFinite(n)||['Да','Нет'].includes(n),c.id+' '+n)
 }
 const digest=createHash('sha256').update(c.steps.map(s=>s[0]).join('|')).digest('hex')
 if(refresh&&existsSync(process.env.TIMINGS+'/'+c.id+'.json'))media[c.id]=JSON.parse(read(process.env.TIMINGS+'/'+c.id+'.json'))
 assert.equal(media[c.id].digest,digest,'Outdated audio '+c.id)
 assert.equal(media[c.id].cues.length,c.steps.length)
 assert(statSync('../../geometry-memory/lessons/'+c.id+'.mp4').size>5000,c.id)
 for(let [caption,svg] of c.steps){
  assert(caption.length>5&&svg.length>6)
  assert(!/script|onload|onclick|<image|foreignObject|href=|undefined|NaN/i.test(svg),c.id)
 }
}
if(refresh)writeFileSync('src/timing.json',JSON.stringify(media,null,2))
let css=replace(read('src/style.css'),'@@FONT@@',readFileSync('src/main.woff2').toString('base64'))
css=replace(css,'@@LICENSE@@',read('src/Manrope-OFL.txt'))
const js=['spatial','plane-repeat','coordinate-repeat','spatial-repeat','extra-spatial','spatial-transfer','review','app'].map(name=>read('src/'+name+'.js')).join(';\n')
assert(!/<\/script\s*>/i.test(js))
new vm.Script(js)
let html=read('src/document.in')
for(let [token,value] of Object.entries({CSS:css,JS:js,CONTENT:JSON.stringify({cards,books,atlasReview,groups:index,media,offlineMB,moves}).replaceAll('<','\\u003c')})){
 html=replace(html,'@@'+token+'@@',value)
}
assert(!/@@\w+@@/.test(html))
html=enrich('/geometry-memory/',html).html
if(process.argv.includes('--check')) assert.equal(read('../../geometry-memory/index.html')===html,true,'Run node tools/geometry-memory/build.mjs')
else writeFileSync('../../geometry-memory/index.html',html)
console.log(cards.length,'cards',cards.flatMap(c=>c.tasks).length,'tasks',Buffer.byteLength(html),'HTML bytes')
