// These diagrams appear only inside the comparison with a worked solution.
const ink='#16354b',pine='#006756',rust='#a74215',wash='#c9ebe2',apricot='#ffdfc3';
const line=(d,stroke=ink,w=1.8,dash='')=>`<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${w}" stroke-linejoin="round" stroke-dasharray="${dash||'none'}"/>`;
const label=(x,y,value,c=ink)=>`<text x="${x}" y="${y}" text-anchor="middle" fill="${c}" font-weight="750" font-size="15">${value}</text>`;
const disk=(x,y,r,fill,stroke=ink)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="2"/>`;
const image=(h,body,caption)=>`<figure class="solution-fig"><svg viewBox="0 0 336 ${h}" aria-hidden="true">${body}</svg><figcaption>${caption}</figcaption></figure>`;
function box(){
 // Square at D₁ in the plane AD₁C₁. The drawing uses AB = 18, AD = 10, AA₁ = 8.
 const t=1.5/Math.hypot(10,8),x=118-70*t,y=34+122*t;
 return image(188,
  '<path d="M48 156L118 114V34L48 76Z" fill="'+wash+'"/>'+
  line('M48 156L118 114V34M118 114H298','#5d7986',1.5,'5 4')+
  line('M48 156V76H228V156ZM48 76L118 34H298V114L228 156M228 76L298 34')+
  line('M48 156L118 34',pine,2.6,'5 3')+line('M48 156L298 34',pine,3.5)+line('M118 34H298',rust,3.5)+
  line(`M${x} ${y}H${x+15}L133 34`,ink,1.8,'4 2')+
  [[36,173,'A'],[232,175,'B'],[313,120,'C'],[104,113,'D'],[31,80,'A₁'],[246,82,'B₁'],[309,25,'C₁'],[111,24,'D₁'],[207,25,'18',rust]].map(v=>label(...v)).join(''),
  'Проекция AC₁ на плоскость ADD₁A₁ — отрезок AD₁. Против угла C₁AD₁ лежит перпендикуляр C₁D₁.');
}
function trapezoid(){
 // Scale 17 px per unit. Both intersections lie 3/5 of the way down.
 return image(183,'<path d="M30 40H285L164.4 101.2Z" fill="'+wash+'"/><path d="M84 142H254L164.4 101.2Z" fill="'+apricot+'"/>'+
  line('M30 40H285L254 142H84ZM30 40L254 142M285 40L84 142')+
  line('M62.4 101.2H266.4',pine,3)+line('M113.4 95.2V107.2M215.4 95.2V107.2',pine,2.6)+
  disk(164.4,101.2,3,ink)+
  [[26,29,'M'],[290,29,'N'],[260,163,'C'],[78,163,'B'],[165,85,'O'],[48,108,'P'],[283,108,'Q'],[157,30,'15',pine],[169,164,'10',rust]].map(v=>label(...v)).join(''),
  'Один из возможных чертежей до сдвига. Обрати внимание, какой из двух подобных треугольников теперь больше.');
}
function roots(){
 const values=[3-Math.sqrt(7),3-Math.sqrt(3),3+Math.sqrt(3),3+Math.sqrt(7)];
 const x=t=>22+48*t,end=x(values[2]);
 return image(148,[true,false].map((closed,i)=>{
   const y=45+64*i;
   return label(58,y-18,closed?'[0; a]':'[0; a)')+label(end,y-17,'a',rust)+
    line('M22 '+y+'H317','#748894')+line('M22 '+y+'H'+end,pine,4)+line('M22 '+(y-5)+'v10',pine,2)+
    values.map((r,j)=>disk(x(r),y,6,j<2||closed&&j===2?pine:'#fffefa',j===2?rust:ink)).join('')+
    label(22,y+21,'0');
 }).join(''),'Каждый кружок обозначает корень. Закрашены те, что входят в промежуток. В первом промежутке третий корень учтён, во втором он исключён.');
}
function rows(){
 let out='';
 for(let r=1;r<=7;r++){
   const y=34*r-12,short=r>=5,first=short?85:43;
   out+=line('M'+first+' '+y+'h'+(short?166:249),'#809d9b');
   for(let k=0;k<(short?3:4);k++){
     const x=first+83*k,fixed=short&&k!==1;
     out+=disk(x,y,14,fixed?pine:'#fffefa',fixed?pine:'#66857d')+label(x,y+5,r+k*7,fixed?'white':ink);
   }
 }
 return image(248,out,'Черта соединяет числа, которые нельзя выбрать вместе. Закрашены только те, без которых нельзя набрать четырнадцать.');
}
export const workedFigure=n=>({14:box,17:trapezoid,18:roots,19:rows})[n]();
