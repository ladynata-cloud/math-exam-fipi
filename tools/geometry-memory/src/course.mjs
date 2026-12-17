import language from './units/language.mjs'
import algebra from './units/algebra.mjs'
import drawing from './units/drawing.mjs'
import measure from './units/measure.mjs'
import euclid from './units/euclid.mjs'
import applied from './units/applied.mjs'
import construct from './units/construct.mjs'
import angles from './units/angles.mjs'
import core from './core.mjs'
import parallel from './units/parallel.mjs'
import normal from './units/normal.mjs'
import poly from './units/poly.mjs'
import solids from './units/solids.mjs'
import vectors from './units/vectors.mjs'
import plane from './units/plane.mjs'

import start from './units/start.mjs'
import middle from './units/middle.mjs'
import ninth from './units/ninth.mjs'
import spaceplus from './units/spaceplus.mjs'
import bodyplus from './units/bodyplus.mjs'
import moreplane from './units/moreplane.mjs'
import moregeo from './units/moregeo.mjs'
import guidesa from './units/guidesa.mjs'
import guidesb from './units/guidesb.mjs'
import guidesp from './units/guidesp.mjs'

const guides={...guidesa,...guidesb,...guidesp}
const C=(...n)=>n.map(i=>core[i-1])
const P=(...n)=>n.map(i=>plane[i-1])
const unit=(id,subject,title,items,detail)=>({id,subject,title,items,detail})
export const groups=[
 unit('basics','s','Аксиомы и параллельность',parallel,'Плоскости, прямые, проекции и их свойства'),
 unit('space','s','Углы и расстояния',[...C(17,18,20,19,21,22),...normal],'Перпендикуляры, проекции и линейные углы'),
 unit('body','s','Многогранники и сечения',[...C(23,24,25,26,27),...poly],'Призмы, пирамиды, объёмы и площади'),
 unit('cuts','s','Построение сечений',construct,'След плоскости, вспомогательные грани и проверка построения'),
 unit('round','s','Тела вращения',[...C(28,29,30,31,32),...solids],'Цилиндры, конусы, сферы и их комбинации'),
 unit('coords','s','Векторы и координаты',vectors,'Скалярное произведение, уравнения и расстояния'),
 unit('transform','s','Проекции и движения',spaceplus,'Направления, координаты и симметрии в пространстве'),
 unit('volume','s','Объёмы и вписанные тела',bodyplus,'Сечения, площади, объёмы и правильные многогранники'),
 unit('measure','s','Измерения и сечения',measure,'Объём тела, сечения цилиндра и конические кривые'),
 unit('drawing','s','Чертежи и симметрия',drawing,'Точки в пространстве, проекции, симметрия и сфера'),
 unit('deeper','s','Пространственные конструкции',moregeo,'Сложение векторов, проекции, сферы и трёхгранный угол'),
 unit('seventh','p','Основы · 7 класс',start,'Точки, углы, треугольники и построения циркулем'),
 unit('language','p','Язык геометрии',language,'Луч, углы, измерения на местности и виды фигур'),
 unit('euclid','p','Аксиомы и измерения',euclid,'Параллельность, построения, площади и доказательства'),
 unit('eighth','p','Свойства фигур · 8 класс',middle,'Четырёхугольники, подобие, площади и окружность'),
 unit('ninth','p','Векторы и движения · 9 класс',ninth,'Координаты, тригонометрия, окружность и симметрия'),
 unit('applied','p','От измерений к теоремам',applied,'Тригонометрия, метод подобия и геометрия треугольника'),
 unit('algebra','p','Геометрия и алгебра',algebra,'Значения функций, координаты, векторы и построения'),
 unit('proof','p','Доказательства и построения',moreplane,'Измерения, касательные, теоремы Чевы и Менелая'),
 unit('triangle','p','Прямые и треугольники',[...P(1,2),...C(1),...P(3,4,5),...C(2,16,3,4,5),...P(6,7),...C(6,7),...P(8,9,10,11),...C(8),...P(12),...angles.slice(0,3)],'Углы, равенство, подобие, площади и тригонометрия'),
 unit('arc','p','Окружность и круг',[...C(9,10,11,12),...P(13,14,15,16,20),...angles.slice(7)],'Хорды, касательные, дуги и радиусы'),
 unit('flat','p','Многоугольники',[...C(15,14,13),...P(17,18,19),...angles.slice(3,7)],'Четырёхугольники и правильные многоугольники')
]
export const cards=groups.flatMap(g=>g.items.map(c=>({...c,hint:c.hint??guides[c.id],group:g.id,subject:g.subject})))
export const index=groups.map(({items,...rest})=>({...rest,ids:items.map(x=>x.id)}))
