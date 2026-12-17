// Node.js 22+. No network or package install.
// Run node tools/geometry-memory/coverage.mjs at the repository root.
import fs from 'node:fs'
import path from 'node:path'
import {fileURLToPath,pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
const here=path.dirname(fileURLToPath(import.meta.url))
const repo=path.resolve(process.argv[2]||path.resolve(here,'../..'))
const src=path.resolve(process.argv[3]||path.resolve(here,'src/course.mjs'))
const sha='b041ad9108dae15328abd7c91bc2f1a898ae27ca'
const root='https://github.com/ladynata-cloud/math-exam-fipi/blob/'+sha+'/'
const sources={
 a79:'geometry-course/data/course.json',
 a79book:'geometry-course/textbook/source-inventory.json',
 a1011:'stereo-course/textbook/source-index.json',
 a1011plus:'stereo-course/data/textbook.json',
 p79:'geometry-pogorelov/data/course.json',
 p79units:'geometry-pogorelov/textbook/data.js',
 p1011:'stereo-course/reader/pogorelov.json',
 m79:'geometry-merzlyak/data/course.json',
 m10:'stereo-course/merzlyak-10-base/source-index.json',
 m11:'stereo-course/merzlyak-11-base/book.json',
 m10a:'stereo-course/merzlyak-10-advanced/book.json',
 m11a:'stereo-course/merzlyak-11-advanced/book.json'
}
const source=Object.fromEntries(Object.entries(sources).map(([id,p])=>{
  let text=fs.readFileSync(path.join(repo,p),'utf8')
  if(id==='p79units')text=text.slice(text.indexOf('{'),text.lastIndexOf('}')+1)
  return [id,JSON.parse(text)]
}))
const {cards:active}=await import(pathToFileURL(src))
const deck=new Map(),hash=createHash('sha256')
for(const c of active){
 assert.match(c.id,/^[a-z][a-z0-9-]*-\d{2}$/)
 assert(!deck.has(c.id),'Повтор карточки '+c.id)
 assert(c.title&&c.q&&c.a&&c.why&&c.steps.length>=3&&c.tasks.length===2,c.id)
 assert(c.steps.every(([caption,svg])=>caption&&svg),c.id+' — шаг иллюстрации')
 assert(c.tasks.every(([question,answer,detail])=>question&&answer!=null&&detail),c.id+' — задание')
 deck.set(c.id,c)
}
for(const [id,{title,q,a,why,steps,tasks}] of [...deck.entries()].sort(([i],[j])=>i<j?-1:i>j?1:0))
 hash.update(JSON.stringify([id,title,q,a,why,steps.map(s=>s[0]),tasks])+'\n')
const cardDigest=hash.digest('hex')
const nFlat=active.filter(c=>c.subject==='p').length
const nSpace=active.filter(c=>c.subject==='s').length
assert.deepEqual([deck.size,nFlat,nSpace],[330,148,182])
const titles=new Map([...deck].map(([id,x])=>[id,x.title]))
const toPoint=x=>Number(x.point)
const at=source.a79book.chapters.map(ch=>({
 grade:ch.grade,chapter:ch.chapter,title:ch.title,points:source.a79.topics.filter(x=>x.chapter===ch.chapter)
}))
const atS=Object.entries(Object.groupBy(source.a1011.entries.filter(e=>e.kind==='theory'&&Number.isInteger(Number(e.source.point))), e=>e.source.chapter)).map(([chapter,entries],id)=>({
 grade:'10–11',chapter:id,title:chapter,points:entries.map(e=>({point:Number(e.source.point),title:e.title.replace(/^\d+\.\s*/, '')}))
}))
const po=source.p79units.units.map(u=>({
 grade:u.grade,chapter:u.id,title:u.title,points:source.p79.sources.filter(e=>e.chapter===u.id&&e.grade===u.grade)
}))
const poS=source.p1011.chapters.map((title,i)=>({
 grade:'10–11',chapter:i+1,title,points:source.p1011.cards.filter(row=>row[0].startsWith('pog-theory-')&&row[10]===i+1).map(x=>({point:x[11],title:source.p1011.points[x[11]-1]}))
}))
const mer=(track)=>Object.values(Object.groupBy(source.m79.sources.filter(e=>e.track===track&&Number.isInteger(e.point)&&!e.title.startsWith('Упражнения для повторения')),e=>e.grade+'_'+e.chapter)).map(points=>({
 grade:points[0].grade,chapter:points[0].chapter,points
}))
const me=mer('base'),meA=mer('advanced')
const m10=source.m10.chapters.map(x=>({
 grade:10,chapter:x.id,title:x.title,points:x.paragraphs.map(p=>({point:p,title:source.m10.paragraphs.find(e=>e.id===p).title}))
}))
const older=(grade,book)=>Object.entries(Object.groupBy(book.lessons.filter(x=>x.n<100&&!x.chapter.startsWith('Повторение')),x=>x.chapter)).map(([title,items],i)=>({
 grade,chapter:i+1,title,points:items.map(x=>({point:x.n,title:x.title}))
}))
const m11=older(11,source.m11),ma10=older(10,source.m10a),ma11=older(11,source.m11a)
const allbooks=[at,atS,po,poS,me,m10,m11,meA,ma10,ma11]
assert(source.m79.sources.some(p=>p.track==='advanced'&&p.grade===9&&p.point==='9-radical'&&p.title==='Радикальная ось двух окружностей'))
assert(source.m10a.lessons.some(p=>p.n===103&&p.title==='Центральное проектирование'))
assert(source.m11a.lessons.some(p=>p.n===104&&p.title==='Элементы сферической геометрии'))
const num=blocks=>blocks.map(b=>b.points.length).reduce((a,b)=>a+b,0)
assert.deepEqual(allbooks.map(num),[137,99,136,92,68,19,20,76,23,21])
for(const blocks of allbooks) {
 const oneSequence=blocks===at||blocks===atS||blocks===po||blocks===poS
 for(const list of Object.values(Object.groupBy(blocks,b=>oneSequence?1:b.grade))){
  const indices=list.flatMap(x=>x.points.map(toPoint))
  assert.deepEqual(indices,Array.from({length:indices.length},(_,i)=>i+1))
  assert(list.every(b=>b.points.every(p=>!!p.title)))
 }
}
if(process.env.CHECK_TOC){
 for(const blocks of allbooks)console.log(blocks.map(b=>b.grade+' '+b.chapter+' '+b.points[0].point+'–'+b.points.at(-1).point+' '+(b.title||'')).join('\n'))
 console.log('Число карточек',deck.size)
 process.exit(0)
}
// Подобранные вручную пары «пункт учебника — упражнение на восстановление факта».
// У совпадающих тем разных авторов меняются номера пунктов, но может сохраниться карточка.
const chapter=(topic,items,limit='')=>({topic,items,limit})
const aP=[
 chapter('Прямые, длины, углы','1:start-01 2:language-01 3:language-02 4:start-03 5:language-03 6:language-04 7:start-02 8:language-05 9:start-03 10:applied-02 11:plane-01 11:start-05 12:start-09 13:language-06','Задача про высоту требует тангенса из 8 класса'),
 chapter('Треугольники и построения','14:language-07 15:plane-03 16:start-10 17:start-06 18:plane-04 19:plane-03 20:plane-03 21:start-14 22:start-04 23:start-16 23:euclid-08'),
 chapter('Параллельные прямые','24:euclid-02 25:plane-02 26:language-08 27:euclid-02 28:euclid-02 29:plane-02 30:moreplane-02'),
 chapter('Стороны, углы и расстояния','31:core-01 31:angles-03 32:language-09 33:start-08 34:plane-05 35:start-12 36:start-13 37:start-11 38:start-16 38:euclid-08','Разбор числа решений при разных исходных данных'),
 chapter('Геометрические места точек, симметрия','39:middle-12 40:plane-14 41:middle-14 42:core-11 42:plane-15 42:algebra-11 43:plane-13 43:middle-16 44:ninth-17 45:ninth-17'),
 chapter('Четырёхугольники','46:middle-01 47:language-10 48:core-15 48:language-11 49:middle-02 50:core-14 50:angles-06 51:middle-03 52:middle-05 52:plane-18 53:ninth-18'),
 chapter('Площади и теорема Пифагора','54:euclid-06 55:middle-05 56:euclid-07 57:angles-04 58:plane-08 58:middle-11 59:core-14 60:core-02 61:middle-10 62:plane-09'),
 chapter('Подобие и прямоугольный треугольник','63:plane-06 63:moreplane-04 64:core-05 65:core-06 66:core-05 67:middle-08 68:middle-09 69:core-03 70:plane-07 70:angles-02 71:plane-11 72:applied-04 73:moreplane-03 74:plane-10 75:algebra-01'),
 chapter('Окружность','76:middle-13 77:angles-12 78:moreplane-05 79:middle-15 80:core-09 80:core-10 81:angles-09 82:plane-17 83:core-13'),
 chapter('Векторы на плоскости','84:vectors-01 85:vectors-01 86:vectors-02 87:vectors-02 88:ninth-01 89:vectors-02 90:ninth-01 91:vectors-03 92:ninth-04'),
 chapter('Метод координат','93:ninth-02 94:vectors-06 95:vectors-06 96:ninth-04 97:ninth-05 98:ninth-05 99:ninth-06 99:algebra-05'),
 chapter('Тригонометрия и скалярное произведение','100:ninth-09 100:algebra-01 101:ninth-10 102:algebra-02 103:ninth-07 104:core-07 104:angles-05 105:plane-12 106:core-08 107:ninth-11 108:moreplane-03 108:applied-02 109:vectors-10 110:vectors-10 111:ninth-03 112:algebra-03','Отдельно потренировать формулы для тупых углов'),
 chapter('Правильные многоугольники, круг и сектор','113:plane-19 113:algebra-09 114:ninth-12 115:ninth-12 116:ninth-12 116:ninth-13 117:applied-03 118:ninth-15 119:ninth-14 120:ninth-15 121:plane-20','Из построений разобран правильный шестиугольник'),
 chapter('Преобразования и движения','122:ninth-16 123:ninth-16 124:language-03 125:ninth-16 125:algebra-07 126:ninth-19 127:ninth-17 128:ninth-17 129:ninth-17','Поворот в координатах тренируется на 90°'),
 chapter('Преобразование подобия','130:ninth-20 131:core-06 132:core-06 133:ninth-20 134:ninth-20 135:ninth-20 136:plane-06 137:angles-07','Применение гомотетии к доказательствам')
]
const aS=[
 chapter('Введение. Аксиомы','1:drawing-01 2:parallel-01 2:parallel-02 2:parallel-03 3:parallel-04'),
 chapter('Параллельность, первые сечения','4:parallel-06 4:parallel-08 5:parallel-09 6:parallel-12 6:parallel-10 6:parallel-13 7:parallel-07 8:spaceplus-01 9:core-22 10:parallel-14 11:parallel-17 11:parallel-19 12:poly-19 13:poly-06 14:construct-02 14:construct-01 14:construct-03 14:poly-12 14:poly-13'),
 chapter('Перпендикулярность и углы','15:spaceplus-02 16:normal-02 16:normal-03 17:core-20 18:spaceplus-03 19:normal-01 19:normal-04 19:normal-05 20:core-19 20:normal-11 21:core-18 21:normal-07 22:core-21 22:normal-12 23:normal-09 24:core-23 24:construct-11 25:moregeo-06 26:poly-17'),
 chapter('Многогранники','27:bodyplus-01 27:poly-01 28:measure-01 29:poly-02 30:poly-03 30:poly-05 31:bodyplus-06 32:poly-07 33:poly-08 33:core-26 33:poly-09 34:poly-15 35:spaceplus-13 35:construct-09 36:poly-18 36:bodyplus-05 36:bodyplus-04 37:spaceplus-16 37:moregeo-05'),
 chapter('Цилиндр, конус и шар','38:solids-01 39:core-28 40:core-29 40:solids-04 41:solids-06 41:solids-05 42:solids-08 43:core-32 43:drawing-05 44:core-31 45:solids-10 45:solids-11 46:core-32 46:bodyplus-13 47:measure-02 48:solids-13 49:solids-15 50:solids-02 50:measure-03 51:bodyplus-08'),
 chapter('Объёмы тел','52:measure-04 53:core-24 54:core-24 55:solids-03 56:bodyplus-07 56:measure-06 57:core-24 57:measure-07 58:core-25 59:core-30 60:core-32 61:bodyplus-14 61:bodyplus-15 61:bodyplus-16 62:core-32'),
 chapter('Векторы в пространстве','63:vectors-01 64:vectors-01 65:spaceplus-08 65:spaceplus-07 66:vectors-02 67:vectors-03 68:vectors-04 69:moregeo-01 70:vectors-05'),
 chapter('Координаты и движения','71:spaceplus-09 72:vectors-06 73:vectors-06 74:vectors-09 75:vectors-20 76:vectors-10 77:vectors-10 77:vectors-11 78:vectors-16 78:vectors-12 78:vectors-17 79:vectors-14 79:vectors-13 79:vectors-18 80:spaceplus-11 81:spaceplus-12 82:spaceplus-13 83:spaceplus-14 84:spaceplus-15'),
 chapter('Углубление по планиметрии','85:angles-08 86:plane-16 86:core-12 87:angles-09 87:angles-10 88:core-13 89:plane-17 90:applied-05 91:core-04 91:algebra-10 92:core-07 93:plane-09 94:applied-06 95:moreplane-08 96:moreplane-07 97:measure-08 98:measure-09 99:measure-10','Переход от определений к уравнениям кривых')
]
const pP=[
 chapter('Точки, отрезки, углы, аксиомы','1:language-03 2:start-01 3:start-02 4:start-02 5:euclid-01 6:language-02 7:start-03 8:euclid-03 9:language-07 10:euclid-08 11:euclid-02 12:moreplane-01 13:start-01','Система аксиом'),
 chapter('Смежные и вертикальные углы','14:plane-01 15:plane-01 16:start-09 17:moreplane-01 18:start-04'),
 chapter('Равенство треугольников','20:plane-03 21:start-01 21:euclid-02 22:plane-03 23:start-07 24:euclid-05 25:start-06 26:plane-04 27:plane-03'),
 chapter('Параллельность, углы треугольника','29:euclid-02 30:plane-02 31:plane-02 32:plane-02 33:core-01 33:angles-03 34:angles-01 35:start-12 35:language-09 36:start-10'),
 chapter('Окружность, построения','38:start-14 39:plane-14 40:core-11 40:algebra-11 41:plane-13 42:euclid-08 43:start-16 44:euclid-03 45:start-04 46:start-15 47:start-15 48:middle-12 49:euclid-04','Перпендикуляр построен через середину отрезка'),
 chapter('Четырёхугольники и пропорции','50:language-10 51:middle-02 52:core-15 53:language-11 54:middle-03 55:middle-04 56:middle-05 57:middle-07 58:core-03 59:core-14 59:middle-06 60:plane-06 60:moreplane-04 61:angles-02'),
 chapter('Пифагор и тригонометрия','62:plane-10 63:core-02 64:language-06 65:start-10 66:plane-05 67:plane-10 68:ninth-09 69:algebra-01 70:applied-01','Изменение котангенса при возрастании угла'),
 chapter('Метод координат','71:algebra-04 72:vectors-07 73:vectors-09 74:ninth-05 75:ninth-06 76:algebra-05 77:ninth-06 78:ninth-07 79:algebra-06 80:ninth-08 81:ninth-09 81:algebra-01'),
 chapter('Движения и симметрия','82:ninth-16 83:ninth-16 84:ninth-18 85:ninth-17 86:ninth-19 87:ninth-16 88:algebra-07 89:ninth-17 90:language-03','Отдельные виды движений'),
 chapter('Векторы','91:vectors-01 92:vectors-01 93:vectors-06 94:ninth-01 95:algebra-08 96:vectors-03 97:ninth-02 98:ninth-03 98:algebra-03 99:ninth-02'),
 chapter('Подобие и окружность','100:ninth-20 101:ninth-20 102:ninth-20 103:core-05 104:middle-08 105:middle-09 106:plane-11 107:core-09 108:core-12 108:angles-11 109:angles-09 109:angles-10'),
 chapter('Решение треугольников','110:core-08 111:plane-12 112:start-08 113:ninth-11'),
 chapter('Многоугольники и окружность','114:language-12 115:middle-01 116:plane-19 117:ninth-12 118:applied-03 119:core-13 119:plane-17 120:algebra-09 121:ninth-15 122:ninth-14','Из построений разобран правильный шестиугольник'),
 chapter('Площади','123:euclid-06 124:euclid-07 125:angles-04 126:plane-08 127:middle-11 128:core-14 129:plane-13 130:core-06 131:ninth-15'),
 chapter('Начальная стереометрия','132:parallel-01 133:parallel-12 134:core-20 135:poly-03 136:core-28')
]
const pS=[
 chapter('Аксиомы и следствия','1:parallel-03 2:parallel-04 3:parallel-11 4:parallel-01 5:drawing-02 6:construct-04','Различать, что принято за аксиому и что выведено из неё'),
 chapter('Параллельность','7:parallel-06 8:parallel-09 9:parallel-12 10:parallel-15 11:parallel-16 12:parallel-18 13:parallel-20 13:moregeo-03 13:spaceplus-05'),
 chapter('Перпендикулярность','14:spaceplus-02 15:core-20 16:spaceplus-03 17:normal-02 18:core-17 18:normal-06 19:core-19 20:normal-09 21:normal-15 21:normal-16 22:drawing-03','Задания на чтение и самостоятельное выполнение чертежей'),
 chapter('Координаты, преобразования, векторы','23:spaceplus-09 24:vectors-09 25:vectors-07 26:spaceplus-11 27:drawing-04 28:spaceplus-10 29:spaceplus-14 30:spaceplus-15 31:core-22 32:core-18 32:normal-08 33:spaceplus-06 34:normal-14 35:vectors-01 36:spaceplus-08 37:vectors-05 38:vectors-14 38:vectors-15'),
 chapter('Многогранники','39:core-21 40:poly-17 40:moregeo-06 41:bodyplus-01 42:poly-03 43:poly-10 43:construct-07 43:construct-08 43:construct-10 43:construct-12 44:poly-04 45:poly-06 46:core-23 47:poly-07 48:construct-06 48:core-27 48:poly-11 49:poly-15 50:poly-08 51:poly-18'),
 chapter('Тела вращения','52:core-28 53:solids-02 54:bodyplus-09 54:bodyplus-10 55:core-29 56:solids-07 57:bodyplus-11 57:bodyplus-12 58:core-32 59:core-31 60:drawing-05 61:solids-10 62:moregeo-04 62:solids-12 63:solids-20 64:measure-01'),
 chapter('Объёмы многогранников','65:measure-04 66:core-24 67:core-24 68:core-24 69:bodyplus-07 69:measure-05 70:core-25 71:poly-16 72:poly-20'),
 chapter('Объёмы и поверхности тел вращения','73:solids-03 74:core-30 75:solids-09 76:core-32 77:bodyplus-14 77:bodyplus-16 78:core-28 79:solids-06 80:core-32'),
 chapter('Избранные вопросы планиметрии','81:ninth-11 82:applied-05 82:algebra-10 83:plane-09 84:moreplane-07 85:moreplane-08 86:core-13 86:plane-17 86:angles-06 87:angles-09 88:angles-11 89:algebra-11 90:plane-14 90:euclid-04 91:applied-04 92:measure-08 92:measure-09 92:measure-10','Число решений на примере построения касательных')
]
const mP=[
 chapter('Прямая, отрезок, угол, аксиомы','1:start-01 2:start-02 3:start-03 3:language-02 4:plane-01 5:start-09 6:start-01'),
 chapter('Равенство, высота и медиана','7:start-06 7:language-07 8:plane-03 9:plane-04 10:start-07 11:plane-03 12:moreplane-01 12:euclid-05'),
 chapter('Параллельность и углы треугольника','13:euclid-02 13:language-08 14:plane-02 15:plane-02 16:core-01 17:core-16 18:start-12'),
 chapter('Геометрические места точек, окружность, построения','19:start-14 20:core-11 21:plane-13 22:start-15 22:euclid-08 23:plane-14 23:euclid-04'),
 chapter('Четырёхугольники и окружность','1:language-10 2:core-15 2:language-11 3:middle-02 4:middle-03 5:middle-04 6:middle-05 7:core-03 8:core-14 9:middle-15 10:core-13 10:plane-17'),
 chapter('Теорема Фалеса, признаки подобия','11:middle-07 11:moreplane-04 12:core-06 13:core-05 14:middle-08 14:middle-09'),
 chapter('Прямоугольный треугольник','15:plane-11 16:core-02 17:plane-10 17:algebra-01 18:start-12'),
 chapter('Многоугольники и площади','19:middle-01 19:language-12 20:euclid-06 20:euclid-07 21:angles-04 22:plane-08 23:core-14'),
 chapter('Решение треугольников','1:ninth-09 1:algebra-01 2:core-08 3:plane-12 4:ninth-11 5:plane-09 5:core-07'),
 chapter('Правильные многоугольники, круг','6:ninth-12 6:ninth-13 6:applied-03 6:algebra-09 7:ninth-15'),
 chapter('Метод координат','8:vectors-07 8:vectors-09 9:ninth-05 10:ninth-06 10:algebra-05 11:ninth-07 11:algebra-06'),
 chapter('Векторы','12:vectors-01 13:vectors-06 14:ninth-01 15:vectors-03 16:ninth-03 16:algebra-03'),
 chapter('Движения и подобие','17:ninth-16 17:algebra-07 18:ninth-17 19:ninth-18 19:ninth-19 20:ninth-20'),
 chapter('Введение в стереометрию','21:poly-03 21:poly-07 22:core-28 22:core-29 22:core-32','Карточки ищите в стереометрии')
]
const mS=[
 chapter('Введение в стереометрию','1:parallel-01 1:drawing-01 2:parallel-05 3:poly-03'),
 chapter('Параллельность, проектирование','4:parallel-07 5:parallel-12 6:parallel-15 7:spaceplus-04 7:parallel-20'),
 chapter('Перпендикулярность и проекция','8:core-22 9:core-20 10:core-17 10:normal-18 11:core-19 11:normal-19 12:core-18 13:spaceplus-06 13:normal-20 14:normal-10 15:normal-14'),
 chapter('Многогранники','16:poly-03 16:bodyplus-02 17:poly-06 18:poly-07 19:poly-15'),
 chapter('Координаты и векторы','1:vectors-09 2:vectors-01 3:spaceplus-08 4:spaceplus-15 5:vectors-10 5:vectors-19 6:vectors-14'),
 chapter('Тела вращения и комбинации тел','7:core-28 8:bodyplus-09 9:core-29 10:solids-08 11:bodyplus-12 12:vectors-20 13:core-31 14:solids-18 15:solids-19 15:solids-17 16:solids-13 16:solids-15'),
 chapter('Объёмы тел, площадь сферы','17:core-24 17:measure-04 18:poly-16 18:core-25 19:core-30 20:core-32')
]
const mA=[
 chapter('Прямая, отрезок, угол, аксиомы','1:start-01 2:start-02 3:start-03 3:language-02 4:plane-01 5:start-09 6:start-01'),
 chapter('Равенство, высота и медиана','7:start-06 7:language-07 8:plane-03 9:plane-04 10:start-07 11:plane-03 12:moreplane-01 12:euclid-05'),
 chapter('Параллельность, углы, неравенство треугольника','13:euclid-02 13:language-08 14:plane-02 15:plane-02 16:core-01 17:plane-05 18:core-16 19:start-12'),
 chapter('Окружности и построения','20:start-14 21:core-11 22:plane-13 23:moreplane-06 24:start-16 25:plane-14 25:euclid-04'),
 chapter('Четырёхугольники','1:middle-01 1:language-12 2:core-15 2:language-11 3:middle-02 4:euclid-05 5:middle-03 5:middle-04 5:middle-05 6:core-03 7:core-14'),
 chapter('Углы, вписанные и описанные четырёхугольники','8:middle-15 9:core-09 10:core-13 11:plane-17','Метод вспомогательной окружности'),
 chapter('Подобие, медиана, биссектриса, замечательные прямые','12:middle-07 13:core-04 13:algebra-10 14:core-06 15:core-05 16:moreplane-08 16:moreplane-07 17:applied-07 17:applied-08 18:middle-09 18:middle-08'),
 chapter('Прямоугольный треугольник','19:plane-11 20:core-02 21:plane-10 21:algebra-01 22:start-12'),
 chapter('Площади','23:euclid-06 23:euclid-07 24:angles-04 25:plane-08 26:core-14'),
 chapter('Решение треугольников','1:ninth-09 1:algebra-01 2:core-08 3:plane-12 4:ninth-11 5:plane-09 5:core-07'),
 chapter('Правильные многоугольники, круг','6:ninth-12 6:ninth-13 6:applied-03 6:algebra-09 7:ninth-15'),
 chapter('Координаты, деление в отношении','8:vectors-08 8:vectors-09 9:ninth-05 10:ninth-06 10:algebra-05 11:ninth-07 11:algebra-06 12:ninth-08 12:algebra-12','Радикальная ось дана в дополнении к главе'),
 chapter('Векторы','13:vectors-01 14:vectors-06 15:ninth-01 16:vectors-03 17:ninth-03 17:algebra-03'),
 chapter('Преобразования, поворот, гомотетия','18:ninth-16 19:ninth-16 19:algebra-07 20:ninth-17 21:ninth-18 22:ninth-19 23:ninth-20'),
 chapter('Призмы, пирамиды, тела вращения','24:poly-03 24:poly-07 25:core-28 25:core-32','Карточки ищите в стереометрии')
]
const maS=[
 chapter('Введение в стереометрию','1:parallel-01 1:drawing-01 2:parallel-05 3:poly-03'),
 chapter('Параллельность, изображения фигур','4:parallel-07 5:parallel-12 6:parallel-15 7:spaceplus-04 7:spaceplus-05 8:parallel-20 8:moregeo-03 8:moregeo-02','Центральное проектирование дано в дополнении к главе'),
 chapter('Углы, проекция, геометрические места точек','9:core-22 10:core-20 11:core-17 12:core-19 13:core-18 14:spaceplus-06 15:normal-10 16:normal-14 17:poly-17 17:moregeo-06 18:normal-17 18:normal-13'),
 chapter('Многогранники, тетраэдр','19:poly-03 20:poly-06 21:poly-07 22:poly-15 23:poly-19 23:bodyplus-03 23:poly-14 23:construct-05'),
 chapter('Координаты и векторы','1:vectors-09 2:vectors-01 3:spaceplus-08 4:spaceplus-15 5:vectors-10 5:vectors-19 6:vectors-14'),
 chapter('Тела вращения и комбинации тел','7:core-28 8:bodyplus-10 9:core-29 10:solids-08 11:bodyplus-11 12:vectors-20 12:drawing-06 13:core-31 14:solids-18 15:solids-19 16:solids-14 16:solids-16 17:solids-15','Сферическая геометрия дана в дополнении к учебнику'),
 chapter('Объёмы тел, площадь сферы','18:core-24 18:measure-04 19:poly-16 19:core-25 20:solids-03 21:core-32')
]
const links=ids=>ids.map(key=>'['+sources[key]+']('+root+sources[key]+')').join(' · ')
const summary=[]
const catalogue=[
 ['Атанасян и соавторы, 7–9 классы',at,aP,['a79','a79book'],'2023, 14-е издание, базовый уровень. Названия сокращены для поиска тем.'],
 ['Атанасян и соавторы, 10–11 классы',atS,aS,['a1011','a1011plus'],'2024, 12-е издание. Введение и восемь глав. Глава VIII относится к углублению по планиметрии.'],
 ['Погорелов, 7–9 классы',po,pP,['p79','p79units'],'2022, 11-е издание. Блоки учебника пронумерованы как параграфы. Пространственные фигуры появляются уже в 9 классе.'],
 ['Погорелов, 10–11 классы',poS,pS,['p1011'],'2022. Для разбиения по параграфам использованы записи pog-theory. Параграф 9 возвращается к планиметрии.'],
 ['Мерзляк, Полонский, Якир, 7–9 классы',me,mP,['m79'],'Базовая линия. Издания для 7, 8 и 9 классов в реестре датированы 2015, 2013 и 2022 годами соответственно. Каждый год нумерация начинается заново.'],
 ['Мерзляк и соавторы, 10–11 классы, базовый уровень',[...m10,...m11],mS,['m10','m11'],'10 класс — издание 2022 года, 11 класс — 2019 года. Исключены § 20 в 10 классе и §§ 21–22 в 11 классе, отведённые под повторение.'],
 ['Мерзляк и Поляков, 7–9 классы, углубление',meA,mA,['m79'],'Реестр указывает 2019 и 2022 годы. В 9 классе пункт 26 посвящён повторению. Материалы без отдельного числового пункта рассмотрены отдельно.'],
 ['Мерзляк, Номировский, Поляков, 10–11 классы, углубление',[...ma10,...ma11],maS,['m10a','m11a'],'10 класс — 2019 год, 11 класс — 2020 год. В 11 классе § 22 посвящён повторению. Материалы с внутренними номерами от 101 отнесены к дополнениям.']
]
const counter={rows:0,refs:0,anchors:new Set(),checked:new Set()}
const mapByTitle=new Map()
const shortBook=(section,grade)=>{
 if(section===0||section===2)return (section===0?'Атанасян':'Погорелов')+' · 7–9 классы'
 if(section===1||section===3)return (section===1?'Атанасян':'Погорелов')+' · 10–11 классы'
 return 'Мерзляк · '+grade+' класс · '+(section<=5?'базовый':'углублённый')
}
const tidyTitle=s=>s.trim().replace(/\s+/g,' ').replace('треугольни ков','треугольников')
const tables=catalogue.map(([title,blocks,notes,ids,about],section)=>{
 assert.equal(blocks.length,notes.length,title)
 const previous=counter.checked.size
 const models=blocks.map(({grade,chapter,points},i)=>{
   const {topic,items,limit}=notes[i]
   const refs=items.split(/\s+/).filter(Boolean).map(pair=>pair.split(':'))
   const bookTitle=shortBook(section,grade)
   if(!mapByTitle.has(bookTitle))mapByTitle.set(bookTitle,[])
   const pointMap=points.map(p=>({n:+p.point,title:tidyTitle(p.title),ids:[]}))
   mapByTitle.get(bookTitle).push(...pointMap)
   const links=[]
   for(const [n,id] of refs.sort(([a],[b])=>a-b)){
    const point=points.find(p=>+p.point===+n)
    assert(point, title+' / '+chapter+' / '+n)
    assert(titles.has(id),id)
    const entry=pointMap.find(p=>p.n===+n)
    assert(!entry.ids.includes(id),bookTitle+' '+n+' '+id)
    entry.ids.push(id)
    counter.refs++
    counter.anchors.add(id)
    counter.checked.add([section,i,n].join('-'))
    if(process.env.AUDIT_DETAILS)console.log([title,grade,chapter,n,point.title,id,titles.get(id)].join('\t'))
    links.push(n+' → `'+id+'`')
   }
   if(process.env.AUDIT_NO_REF)console.log(section+':'+(i+1),points.filter(p=>!refs.some(([n])=>+n===p.point)).map(p=>p.point+' '+p.title).join(' / '))
   assert(links.length,topic)
   counter.rows++
   const index=section===2||section===3?'§ '+chapter:chapter===0?'введ.':'гл. '+chapter
   return '| '+grade+' · '+index+' | '+points[0].point+'–'+points.at(-1).point+' | '+topic+' | '+links.join(', ')+' | '+(limit||'—')+' |'
 })
 summary.push('| '+title+' | '+blocks.length+' | '+num(blocks)+' | '+(counter.checked.size-previous)+' |')
 const unit=section===5||section===7?'§§':'Пункты'
 return ['## '+title,'',about,'',links(ids),'','| Класс и блок | '+unit+' | Темы | Номер → карточка | Что углубить или учитывать |','|---|---|---|---|---|',...models].join('\n')
})
const nTopics=allbooks.reduce((n,s)=>n+num(s),0)
const bookMap=[...mapByTitle].map(([title,points])=>({title,points}))
const bookJson=JSON.stringify(bookMap)+'\n'
const mapDigest=createHash('sha256').update(bookJson).digest('hex')
assert.equal(bookMap.length,14)
for(const {title,points} of bookMap)assert(points.every((p,i)=>p.n===i+1&&p.title.length),title)
const indexed=bookMap.flatMap(b=>b.points)
assert.equal(indexed.length,nTopics)
assert.equal(indexed.filter(p=>p.ids.length).length,counter.checked.size)
assert.equal(indexed.flatMap(p=>p.ids).length,counter.refs)
assert.equal(counter.anchors.size,deck.size)
const count=arr=>arr.reduce((n,card)=>n+card.tasks.length,0)
const size=deck.size
const taskCount=count([...deck.values()])
const trust=title=>'['+title+'](https://github.com/ladynata-cloud/math-exam-fipi/tree/'+sha+')'
const out=[
 '# Геометрия по памяти. Карта тем 7–11 классов',
 '',
 '**'+size+' карточек и '+taskCount+' задач.** В планиметрии '+nFlat+' карточек, в стереометрии — '+nSpace+'. По оглавлениям 14 учебников в MathExam выделен '+counter.rows+' учебный блок. В каждом есть хотя бы один пример. Всего в оглавлениях '+nTopics+' позиция с номером. Для '+counter.checked.size+' из них подобраны карточки. По числу связей нельзя судить о проценте изученного материала или о полноте разбора главы.',
 '',
 'Выберите автора и класс, затем посмотрите номер пункта. Например, теорема о трёх перпендикулярах у Атанасяна входит в пункт 20, у Погорелова в пункт 19, у Мерзляка в § 11 базового курса 10 класса и § 12 углублённого. Во всех четырёх случаях для повторения подходит карточка `core-19`. Для применения подойдёт `normal-11` про расстояние от точки до прямой в плоскости.',
 '',
 '## Как читать результаты',
 '',
 '- По '+trust('снимку MathExam')+' проверены границы всех перечисленных глав и тематических блоков. Один и тот же материал встречается в нескольких книгах. Единица счёта у разных авторов различается. В планиметрии это обычно пункт, в старших классах у Мерзляка целый параграф.',
 '- Стрелка связывает номер пункта или параграфа с идентификатором карточки, в которой ученик вспоминает или применяет соответствующий факт. Тема широкой главы может быть представлена несколькими примерами. Например, для п. 104 Атанасяна про площадь треугольника через синус есть сама формула в `core-07` и её применение к четырёхугольнику в `angles-05`. Для каждой карточки проверено наличие вопроса, ответа, объяснения, пошаговой иллюстрации и двух задач.',
 '- В последней колонке указаны отдельные ограничения и возможные темы для дальнейших упражнений. Прочерк означает, что отдельное замечание не выделено. Карта не подтверждает полный разбор учебников, всех доказательств и всех номеров. Соответствие устанавливалось по данным курсов MathExam, без повторной сверки с печатными экземплярами.',
 '- Формулы координат середины отрезка и расстояния между точками из пространственного раздела применимы и на плоскости. Достаточно положить z = 0. Для вводной стереометрии 9 класса указаны карточки из старшего курса.',
 '',
 '| Линия учебников | Блоки | Пункты и параграфы | Из них с примерами |',
 '|---|---:|---:|---:|',
 ...summary,
 '| **Всего** | **'+counter.rows+'** | **'+nTopics+'** | **'+counter.checked.size+'** |',
 '',
 '## Какие темы требуют отдельных занятий',
 '',
 '1. **Практические измерения и построения.** Проверить, умеет ли ученик пользоваться инструментами и обосновывать каждый шаг построения, можно на самостоятельной работе. Например, в `language-06` показан способ построить прямой угол на местности, а в `applied-02` угол возвышения уже задан. Для тренировки измерения самого угла потребуется отдельное упражнение.',
 '2. **Тригонометрия и движения.** В `algebra-01` даны значения функций при 30°, 45°, 60°. В `applied-01` разобрано изменение синуса, косинуса и тангенса острого угла. Для п. 70 Погорелова стоит отдельно потренировать изменение котангенса. В `ninth-19` дан поворот в координатах на 90°. Для других углов нужны дополнительные примеры.',
 '3. **Стереометрия.** В `drawing-03` есть пример ортогональной проекции на чертеже. Для п. 22 Погорелова 10–11 классов полезна самостоятельная работа с видами сложной детали. Для объёмов и площадей полезно попросить ученика письменно вывести формулу и объяснить, какие сечения он использовал.',
 '4. **Углубление.** К п. 82 Погорелова за 10–11 классы относятся карточки про длину медианы (`applied-05`) и длину биссектрисы (`algebra-10`). Разрешимость построения в п. 89 разобрана на одном типе задач. В `bodyplus-08` рассматриваются сечения конуса, в `measure-08`, `measure-09`, `measure-10` даны определения кривых по фокусам и директрисе. Вывод уравнений этих кривых требует отдельной практики.',
 '5. **Дополнительные темы Мерзляка.** В углублённой линии за 9 класс остались тригонометрическая форма теоремы Чевы и инверсия. За 11 класс среди дополнительных тем есть четырёхмерный куб и определение Минковского. Для них отдельные карточки не подобраны.',
 '',
 '## Как учтены дополнения',
 '',
 'В углублённых учебниках Мерзляка встречаются материалы за пределами основного ряда пунктов. Чтобы ученик мог найти их по близкой теме, примеры отмечены рядом с соответствующими пунктами. Эти дополнения не увеличивают общее число позиций.',
 '',
 '| Дополнение | Внутренний код источника | Рядом с каким пунктом искать | Карточка |',
 '|---|---|---|---|',
 '| Радикальная ось двух окружностей | `9-radical` | 9 класс, п. 12, метод координат | `algebra-12` |',
 '| Центральное проектирование | `103` | 10 класс, § 8, изображения фигур | `moregeo-02` |',
 '| Элементы сферической геометрии | `104` | 11 класс, § 12, сфера и шар | `drawing-06` |',
 '',
 '## Пункты без подобранной карточки',
 '',
 'Всего таких позиций — '+(nTopics-counter.checked.size)+'. Для них в файле поиска оставлен пустой список. В основной подсчёт не включены приложения, проекты, компьютерные задания, повторение и упражнения из задачников.',
 '',
 ...bookMap.flatMap(({title,points})=>{
   const missing=points.filter(p=>!p.ids.length)
   return missing.length?['### '+title,'',...missing.map(p=>'- '+p.n+'. '+p.title),'']:[]
 }),
 tables.join('\n\n'),
 '',
 '## Как повторить сверку',
 '',
 'В корне репозитория MathExam с исходным кодом тренажёра запустите генератор в Node.js 22 или новее. Он читает реестры учебников и `tools/geometry-memory/src/course.mjs`, обновляет этот отчёт и `tools/geometry-memory/book-map.json` для поиска по учебнику.',
 '',
 '```sh',
 'node tools/geometry-memory/coverage.mjs',
 '```',
 '',
 'С переменной окружения `AUDIT_DETAILS=1` скрипт печатает построчно номер, название пункта и название связанной карточки. Он проверяет непрерывность числовой нумерации в каждой линии, уникальность идентификаторов, наличие всех указанных карточек и отсутствие повторных связей внутри пункта. Тематическое сопоставление сделано вручную. Запуск воспроизводит и проверяет выбранные связи.',
 '',
 '- Снимок MathExam — `'+sha+'`.',
 '- SHA-256 по идентификаторам, названиям, вопросам, ответам, пояснениям, подписям и вариантам задач — `'+cardDigest+'`.',
 '- SHA-256 файла `book-map.json` — `'+mapDigest+'`.',
 '- Установлено '+counter.refs+' связей с '+counter.anchors.size+' карточками.',
 ''
].join('\n')
const report=path.resolve(here,'../../docs/reports/GEOMETRY_MEMORY_COVERAGE_20261217.md')
fs.writeFileSync(report,out)
fs.writeFileSync(path.join(here,'book-map.json'),bookJson)
console.log({cards:deck.size,taskCount,rows:counter.rows,refs:counter.refs,topics:nTopics,checked:counter.checked.size,anchors:counter.anchors.size})
