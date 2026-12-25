'use strict';
const cards=require('../soviet-math/courses/volumes.json');
const cuts=require('../soviet-math/courses/cuts.json');
const art=require('./soviet-math-volumes-art.cjs');
const groups=['Объёмы многогранников','Объёмы тел вращения','Площади поверхностей'];
const topics={
  tank:'бак резервуар вместимость параллелепипед высота',
  pipe:'труба сечение стенка масса плотность полость',
  embankment:'трапеция средняя линия насыпь призма',
  corner:'тетраэдр пирамида прямой угол',
  'hex-cylinder':'цилиндр шестиугольник призма радиус',
  'axial-cone':'конус осевое сечение прямоугольный треугольник',
  pour:'конус цилиндр переливание жидкость',
  'hollow-ball':'полый шар сфера оболочка',
  'cylinder-net':'цилиндр развёртка боковая и полная поверхность',
  'cone-roof':'конус образующая крыша кровля боковая поверхность',
  sector:'конус сектор дуга развёртка длина окружности',
  'visible-cap':'сфера шар касательная сферический сегмент'
};
const routes={
  tank:['prism-altitude','solid','Поищи высоту среди трёх измерений параллелепипеда.'],
  pipe:['prism-distance','turned-cubes','Посмотри, как границы двух квадратов определяют общую часть тел.'],
  embankment:['prism-altitude','trapezoid-radius','Опусти высоту на большее основание. Где при вычислении диагонали трапеции понадобится средняя линия?'],
  corner:['vertices','pyramid-areas','Попробуй ещё раз выбрать грань, для которой легко найти высоту.'],
  'hex-cylinder':['cylinder-chord','turned-cubes','Сведи пространственную задачу к взаимному расположению фигур на основании.'],
  'axial-cone':['cone-chord','section','Сравни, как меняются длины, площади и объёмы при подобии.'],
  pour:['frustum','volume-from-perimeters','Восстанови размеры оснований и проверь, где в формуле объёма появляется деление на три.'],
  'hollow-ball':['sphere-angle','volume-from-perimeters','Сравни с другим случаем, когда объём можно найти вычитанием.'],
  'cylinder-net':['cylinder-chord','solid','Перейди от размеров прямоугольника к трём измерениям тела.'],
  'cone-roof':['cone-chord','pyramid-areas','Сравни высоту крыши с высотой боковой грани пирамиды.'],
  sector:['frustum','section','Длина дуги менялась пропорционально углу. Посмотри, как у подобных пирамид меняются длины, площади и объёмы.'],
  'visible-cap':['sphere-angle','outer-tangent','Проследи, как перпендикуляр к касательной помогает найти длину отрезка.']
};
const nextBook={},previous={};
for(const {id} of cards){
  const [cut,later,why]=routes[id];
  previous[id]=cuts.find(c=>c.id===cut);
  if(!previous[id])throw Error('Missing preparation for '+id);
  nextBook[id]=[later,why];
}
module.exports=require('./soviet-math-space-practice.cjs')({
  id:'volumes',cards,art,groups,nextBook,previous,topics,booklet:'Volumes',
  title:'Объёмы и площади поверхностей',chapters:'20–21',example:'§ 20 № 6',
  description:'Геометрия, 9–10 классы. Научись находить объём по сечению и площадь по развёртке. 12 разборов из §§ 20–21 и 36 новых задач с подсказками.',
  intro:'Сколько воды войдёт в бак? Сколько металла уйдёт на его стенки? Определи, что нужно измерить, и выбери чертёж. В конце проверь, в каких единицах получился ответ.',
  companion:['cuts','Сечения и расстояния']
});
