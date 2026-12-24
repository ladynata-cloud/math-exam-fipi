'use strict';
// Figures illustrate the worked examples, never the questions being graded.
const ink='#193b43', sea='#086657', rust='#9a3924', paper='#fffdf6', mint='#d5ede3', gold='#f7e3b9';
const svg=(alt,h,body)=>`<svg xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${alt}" viewBox="0 0 360 ${h}"><rect width="360" height="${h}" rx="8" fill="${paper}"/><g font-family="DejaVu Sans,sans-serif" font-size="16" text-anchor="middle" fill="${ink}">${body}</g></svg>`;
const path=(d,c=ink,w=2)=>`<path d="${d}" stroke="${c}" fill="none" stroke-linejoin="round" stroke-width="${w}"/>`;
const box=(x,y,w,h,fill)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" stroke="${ink}" stroke-width="1.5" fill="${fill}"/>`;
const txt=(x,y,s,c=ink,size=16)=>`<text x="${x}" y="${y}" font-size="${size}" fill="${c}">${s}</text>`;
const dot=(x,y,c,open=false)=>`<circle cx="${x}" cy="${y}" r="5" stroke="${c}" stroke-width="2.5" fill="${open?paper:c}"/>`;
function axis(min,step,count,top){
  let out=path(`M12 ${top}H348l-8-5m8 5-8 5`,ink,1.5);
  for(let j=0;j<count;j++){
    const x=26+step*j;
    out+=path(`M${x} ${top-5}v10`,ink,1.3)+txt(x,top+27,String(min+j).replace('-','−'),ink,15);
  }
  return out;
}
module.exports={
  coefficient:svg('Три одинаковых отрезка длиной 2a и один постоянный отрезок длиной 5 м. Схема без масштаба.',143,
    txt(180,25,'Расход ленты в метрах')+
    [0,1,2].map(i=>box(20+77*i,43,77,42,mint)+txt(58.5+77*i,70,'2a',sea,18)).join('')+
    box(251,43,89,42,gold)+txt(295.5,70,'5',rust,18)+
    path('M20 91v8h231v-8',sea)+txt(135.5,122,'Зависит от a',sea,15)+txt(295,122,'Всегда 5',rust,14)),
  signed:svg('От минус шести до плюс двух восемь шагов вправо. Разность показаний положительна.',145,
    axis(-7,27,12,78)+path('M53 72V42H269V72',sea,1.5)+path('M259 36l10 6-10 6',sea)+
    dot(53,78,rust)+dot(269,78,sea)+txt(161,28,'+8 °C',sea,19)+txt(53,132,'Утро',rust)+txt(269,132,'День',sea)),
  multiply:svg('При x равном 3 стороны равны 9 и 7 см. Вертикальный разрез делит длину на 6 и 3 см, горизонтальный делит ширину на 3 и 4 см.',258,
    box(72,34,144,72,mint)+box(216,34,72,72,gold)+box(72,106,144,96,gold)+box(216,106,72,96,mint)+
    path('M81 34v9h-9M207 106v-9h9M279 202v-9h9',ink,1.4)+
    txt(144,24,'2x')+txt(252,24,3)+txt(51,75,'x')+txt(51,159,4)+
    txt(144,77,'2x²',sea,20)+txt(252,77,'3x',rust,20)+txt(144,161,'8x',rust,20)+txt(252,161,12,sea,20)+
    txt(180,234,'При x = 3 стороны 9 см и 7 см')),
  reduce:svg('В выражении после сокращения x плюс четыре сохраняется запрет x равен четырём. Выколотая точка на оси — 4.',157,
    txt(180,28,'x² − 16 = (x − 4)(x + 4)',ink,19)+axis(-4,30,11,80)+
    dot(266,80,rust,true)+path('M266 70V46',rust,1.5)+txt(180,139,'x = 4 исключаем до сокращения',rust,16)),
  model:svg('После перестановки первая полка занимает две равные доли, вторая одну. Всего на двух полках 54 книги.',202,
    txt(180,25,'После перестановки')+
    box(112,47,104,44,mint)+box(216,47,104,44,mint)+box(112,110,104,44,gold)+
    txt(59,75,'Первая')+txt(59,138,'Вторая')+txt(164,75,'1 доля')+txt(268,75,'1 доля')+txt(164,138,'1 доля')+
    path('M326 47h9v107h-9',ink,1.5)+txt(180,186,'Всего 54 книги в трёх долях',sea)),
  inequality:svg('На числовой прямой отмечены все числа больше 3. Точка 3 не включена, первое целое решение — 4.',144,
    axis(0,42,8,74)+path('M152 74H348l-10-6m10 6-10 6',sea,3.5)+dot(152,74,sea,true)+dot(194,74,rust)+
    txt(152,49,'x > 3',sea,19)+txt(180,130,'Число 3 не подходит',ink))
};
