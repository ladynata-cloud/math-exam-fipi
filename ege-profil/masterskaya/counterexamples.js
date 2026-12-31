// Two independent challenges, also printed in the teacher's edition.
// In the first picture a single scale is used on the two perpendicular axes.
const ink='#173549',green='#086a60',orange='#a24517';
const fmt=x=>String(Math.round(x*1000)/1000);
const pt=(x,y)=>fmt(x)+' '+fmt(y);
const text=(x,y,s,color=ink)=>`<text x="${fmt(x)}" y="${fmt(y)}" fill="${color}" text-anchor="middle" font-size="14" font-weight="700">${s}</text>`;
const picture=(w,h,alt,body)=>`<svg class="counter-picture" viewBox="0 0 ${w} ${h}" role="img" aria-label="${alt}">${body}</svg>`;
function trapezoid(){
 const u=42, x=246, y=73, w=Math.sqrt(3)*u;
 const M=pt(x+w,y),N=pt(x,y-u),B=pt(x,y+3*u),C=pt(x-3*w,y),O=pt(x,y);
 return picture(352,228,'Прямоугольные треугольники MNO и MBO по разные стороны от MO. Точка O лежит между N и B и между M и C.',
   `<path d="M${M} L${N} ${O}Z" fill="#b3e1d6"/><path d="M${M} L${B} ${O}Z" fill="#f5d7bc"/>
    <path d="M${M} L${N} ${C} ${B}Z M${M} L${C} M${B} L${N}" fill="none" stroke="${ink}" stroke-width="2" stroke-linejoin="round"/>
    <path d="M${x+9} ${y}v9h-9" stroke="${ink}" fill="none" stroke-width="1.5"/>
    <path d="M${N} L${M} M${B} L${C}" stroke="${green}" stroke-width="3"/>`+
    text(x+w+15,y+5,'M')+text(x,y-u-11,'N')+text(x-3*w-13,y+5,'C')+text(x,y+3*u+18,'B')+
    text(x-13,y+18,'O')+text(x-13,y-17,'1',green)+text(x+w/2,y-5,'√3')+text(x-13,y+67,'3',orange));
}
function heights(){
 const x=35,y=177,u=7.5,w=15*u;
 const rows=[[20,'4/5',green],[11.25,'3/5',orange],[6.25,'5/13',ink]];
 const out=rows.map(([h,s,c])=>`<path d="M${pt(x,y)} L${pt(x+w,y-h*u)}" fill="none" stroke="${c}" stroke-width="2.4"/>
   <circle cx="${fmt(x+w)}" cy="${fmt(y-h*u)}" r="3" fill="${c}"/>`+
   text(240,y-h*u+5,'sin α = '+s+', h = '+String(h).replace('.',','),c)).join('');
 return picture(352,209,'Три прямоугольных треугольника с общим катетом AC длины 15. С высотой меняется угол при A.',
   `<path d="M${pt(x,y)}h${w}v-${20*u}Z" fill="#e4f3ef"/><path d="M${pt(x,y)}h${w}v-${20*u} M${pt(x+w-9,y)}v-9h9" fill="none" stroke="${ink}" stroke-width="2"/>`+
   out+text(x-14,y+5,'A')+text(x+w,y+19,'C')+text(x+w/2,y+19,'15')+text(x+w-6,16,'C₁'));
}
export const challenges={
 '17/1':{
   code:'Р-04',title:'Могут ли MNO и MBO оказаться подобными?',
   question:'Пусть MN/BC = 1/3. Возьми O(0, 0), M(√3, 0), N(0, 1), C(−3√3, 0), B(0, −3). Проверь, что это трапеция. Сравни площади двумя способами.',
   picture:trapezoid(),
   answer:['Точка O лежит между M и C и между N и B. Поэтому четырёхугольник выпуклый. При гомотетии с центром O и коэффициентом −3 точки M и N переходят соответственно в C и B. Значит, MN ∥ CB, а MN/BC = 1/3.',
     'Катеты первого треугольника равны 1 и √3, второго — √3 и 3. Углы между катетами прямые, поэтому △MNO ∼ △BMO. Коэффициент подобия равен 1/√3. Отношение площадей равно (1/√3)² = 1/3.',
     'Та же величина получается из NO/OB при общей высоте из M. Этот довод работает при любом сдвиге основания. Подобие этих двух треугольников нужно доказывать отдельно.']
 },
 '14/2':{
   code:'Р-06',title:'Что изменится, если заменить синус?',
   question:'Оставь AB = 9 и BC = 12. Вместо 4/5 возьми сначала 3/5, потом 5/13. Сравни высоты. Когда треугольники ABC и ACC₁ подобны? Проследи за соответствием катетов.',
   picture:heights(),
   answer:['В каждом случае AC = 15. Для угла α = ∠C₁AC высота h = CC₁ = 15 · tg α.',
     'При синусе 4/5 высота равна 20, при 3/5 получаем 15 · 3/4 = 11,25. В обоих случаях отношение меньшего катета к большему равно 3/4, как и в ABC. Во втором случае катету AC соответствует уже BC, а не AB.',
     'При синусе 5/13 косинус равен 12/13. Высота 15 · 5/12 = 25/4. Катеты относятся как 5 к 12. Теперь подобия нет.']
 }
};
