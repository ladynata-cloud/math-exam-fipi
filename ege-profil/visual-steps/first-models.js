'use strict';
const firstModels = (() => {
 const ink='#163953',teal='#007869',gold='#b95416',blue='#3056ae',grey='#97abb9',pale='#e1f3ef';
 const pp=p=>p.map(x=>Number(x.toFixed(2))).join(',');
 const text=(x,y,t,c=ink,s=17,anchor='middle')=>'<text x="'+x+'" y="'+y+'" text-anchor="'+anchor+'" font-size="'+s+'" font-weight="600" fill="'+c+'">'+t+'</text>';
 const line=(a,b,c=ink,w=2.2,dashed=false)=>'<line x1="'+a[0]+'" y1="'+a[1]+'" x2="'+b[0]+'" y2="'+b[1]+'" stroke="'+c+'" stroke-width="'+w+'"'+(dashed?' stroke-dasharray="5 4"':'')+'/>';
 const poly=(pts,c=teal,w=2.5,fill='none')=>'<polyline points="'+pts.map(pp).join(' ')+'" stroke="'+c+'" stroke-width="'+w+'" stroke-linejoin="round" fill="'+fill+'"/>';
 const dot=(p,r=4,c=teal,ring=c)=>'<circle cx="'+p[0]+'" cy="'+p[1]+'" r="'+r+'" fill="'+c+'" stroke="'+ring+'" stroke-width="2"/>';
 const svg=(label,body,h=250)=>'<svg role="img" aria-label="'+label+'" viewBox="0 0 420 '+h+'" xmlns="http://www.w3.org/2000/svg">'+body+'</svg>';
 const decimal=n=>String(Number(n.toFixed(3))).replace('.',',').replace('-','−');
 const unit=(a,b)=>{const d=b.map((x,i)=>x-a[i]);const m=Math.hypot(...d);return d.map(x=>x/m)};
 const add=(a,b,k=1)=>a.map((x,i)=>x+k*b[i]);
 // Знак строится в плоскости фактического угла до проецирования.
 function mark(points,key,size,project=x=>x,hidden=false){
   const [a,o,b]=key.split('').map(k=>points[k]);
   const u=unit(o,a),v=unit(o,b);
   if(Math.abs(u.reduce((sum,x,i)=>sum+x*v[i],0))>1e-8)throw Error('Не прямой угол '+key);
   const q=add(o,u,size),r=add(o,v,size);
   const path=[q,add(q,v,size),r].map(project);
   return '<g data-right-angle="'+key+'"'+(hidden?' stroke-dasharray="4 2"':'')+'>'+poly(path,gold,2.35)+'</g>';
 }
 const rad=d=>d*Math.PI/180;
 const control=(name,min,max,start,step=1,suffix='')=>({name,min,max,start,step,suffix});
 function settings(n,v,d){
   if(n===13)return v?control('Коэффициент k',-4,8,0):control('Коэффициент k',-3,13,0);
   if(n===14)return v?control('Ракурс',12,25,18,1,'°'):control('Ракурс',-38,-20,-27,1,'°');
   if(n===15)return control('Проверочное x',-5,6,0,.5);
   if(n===16)return v?control('Пробный платёж',1200,1500,1260,1,' тыс.'):control('Год',1,3,1);
   if(n===17)return control('Выделить',0,2,0);
   if(n===18)return v?control('Уровень a',2,11,3,.5):control('Параметр a',-2,4,1,.25);
   return v?control('Сдвиг по кругу',0,10,0):control('Выбранный максимум',8,17,11);
 }
 function caption(n,v,x){
   if(n===17)return (v?['Весь чертёж','Треугольник ABC','Окружность']:['Весь чертёж','Треугольник ABH','Треугольник AHC'])[x];
   return decimal(x)+settings(n,v).suffix;
 }
 function space(v,d,x,slice){
   const t=rad(x),f=rad(v?28:27);
   const P=v?{A:[0,4,0],B:[-3,0,0],C:[3,0,0],S:[0,4,3],M:[0,0,0]}:
     {A:[0,8,0],B:[0,0,0],C:[5,0,0],S:[0,8,6]};
   const raw=([a,b,c])=>[a*Math.cos(t)+b*Math.sin(t),(a*Math.sin(t)-b*Math.cos(t))*Math.sin(f)-c*Math.cos(f)];
   const all=Object.values(P).map(raw),xs=all.map(p=>p[0]),ys=all.map(p=>p[1]);
   const mid=w=>(Math.min(...w)+Math.max(...w))/2;
   const scale=Math.min(320/(Math.max(...xs)-Math.min(...xs)),190/(Math.max(...ys)-Math.min(...ys)));
   const project=p=>raw(p).map((a,i)=>(i?124:208)+scale*(a-mid(i?ys:xs)));
   const pts=Object.fromEntries(Object.entries(P).map(([k,p])=>[k,project(p)]));
   const {A,B,C,S,M}=pts;
   if(slice&&v&&d>=3){
     const q={A:[73,206],M:[313,206],S:[73,26]};
     return [svg('Сечение SAM в натуральной форме',poly([q.A,q.M,q.S,q.A],ink,2.7,pale)+mark(q,'SAM',16)+
        text(54,220,'A')+text(329,220,'M')+text(52,28,'S')+text(51,120,'3',teal)+
        text(194,232,d>=4?'4':'?',teal)+text(246,194,'α',blue,19)),'Здесь α — угол между SM и плоскостью основания.'];
   }
   let g='';
   const face=(a,b,c,fill)=>poly([a,b,c,a],'none',0,fill);
   const label=(p,name,u,w)=>text(p[0]+u,p[1]+w,name);
   const center=(a,b,name,u,w)=>text((a[0]+b[0])/2+u,(a[1]+b[1])/2+w,name,teal);
   if(!v){
     g+=face(S,A,B,'#e9f0fd')+face(S,B,C,d>=3?pale:'#f3f7f8')+
        line(A,C,grey,1.8,true)+line(A,S)+line(A,B,d>=1?blue:ink)+line(B,C,d>=2?teal:ink)+line(C,S)+line(S,B,d>=3?teal:ink);
     g+=mark(P,'SAB',.82,project)+mark(P,'ABC',1.48,project);
     if(d>=3)g+=mark(P,'SBC',.63,project);
     g+=label(A,'A',-16,5)+label(B,'B',0,22)+label(S,'S',0,-11)+label(C,'C',17,6)+
       center(A,B,'8',-14,12)+center(A,S,'6',-15,3)+center(B,C,'5',8,19);
   }else{
     g+=face(S,B,C,d>=2?pale:'#f1f7fb')+line(A,B,grey,2,true)+line(A,C,grey,2,true)+line(S,A,blue,2.1,true);
     if(d>=3)g+=line(A,M,blue,2,true);
     g+=line(S,B)+line(S,C)+line(B,C)+line(S,M,d>=2?teal:ink,2.7);
     if(d<3)g+=mark(P,'SAB',.48,project,true);
     if(d>=1&&d<3)g+=mark(P,'SAC',.48,project,true);
     if(d>=2)g+=mark(P,'SMB',.32,project);
     if(d>=3)g+=mark(P,'SAM',.62,project,true);
     if(d>=4)g+=mark(P,'AMC',.46,project,true);
     g+=label(A,'A',14,-8)+label(B,'B',-18,8)+label(C,'C',17,7)+label(S,'S',0,-10)+label(M,'M',-1,23);
   }
   return [svg('Пирамида SABC. Отмечены прямые углы, известные на этом шаге.',g).replace('0 0 420 250','48 0 324 250'),
    v?(d>=3?'Наклонную SM и проекцию AM можно увидеть в сечении.':'Штриховые линии скрыты за гранью SBC.'):'Поверни пирамиду. Видимый размер угла зависит от ракурса.'];
 }
 function plane(v,d,x){
   let g='';
   if(!v){
     const P={A:[164,32],B:[38,200],C:[388,200],H:[164,200]};
     const {A,B,C,H}=P;
     g+=poly([A,B,H,A],'none',0,x===2?'#f3f6f7':pale)+poly([A,H,C,A],'none',0,x===1?'#f3f6f7':'#e7edfe')+
      poly([A,B,C,A],ink)+line(A,H,teal,2.7)+mark(P,'BAC',15)+mark(P,'AHC',14);
     if(d>=1){
       g+='<path d="M68 200 A30 30 0 0 0 56 176 M164 62 A30 30 0 0 0 188 50" stroke="'+blue+'" stroke-width="3" fill="none"/>';
       g+=text(79,187,'α',blue)+text(181,73,'α',blue);
     }
     g+=text(164,22,'A')+text(24,211,'B')+text(400,211,'C')+text(164,224,'H')+text(81,110,'15')+text(298,111,'20');
     if(d>=6)g+=text(143,137,'12',teal);
     if(d>=7)g+=text(276,224,'16',blue);
   }else{
     const m=15.45,pt=(x,y)=>[237+x*m,222-y*m];
     const P={A:pt(0,12),B:pt(-5,0),C:pt(5,0),K:pt(595/169,600/169),H:pt(0,0)};
     const {A,B,C,H,K}=P;
     g+=poly([A,B,C,A],ink,2.3,x===1?pale:'#f2f6fb')+dot(pt(-2.5,6),6.5*m,'none',x===2?blue:teal);
     if(d>=1)g+=line(A,H,blue)+mark(P,'AHB',12);
     if(d>=2)for(const z of [-2.5,2.5])g+=line(pt(z,.35),pt(z,-.35),gold);
     if(d>=3)g+=line(B,K,blue)+mark(P,'BKC',13);
     if(d>=4)g+=line(H,K,teal,3);
     g+=dot(K,3)+dot(H,3)+text(A[0]+10,A[1]-9,'A')+text(B[0]-12,B[1]+14,'B')+text(C[0]+16,C[1]+6,'C')+
       text(H[0]+4,H[1]+21,'H')+text(K[0]+17,K[1]+1,'K');
   }
   return [svg('Треугольник ABC. '+caption(17,v,x),g),v?'Точка H лежит на BC, точка K — на AC.':'Чертёж выполнен в масштабе.'];
 }
 function trig(v,d,x){
   const D=v?3:6,low=v?-4:-3,high=v?8:13;
   const pos=k=>[210+78*Math.cos(k*Math.PI/D),99-78*Math.sin(k*Math.PI/D)];
   const ab=k=>[24+372*(k-low)/(high-low),211];
   let g=dot([210,99],78,'none',ink)+line([105,99],[315,99],grey,1.5)+line([210,9],[210,190],grey,1.5);
   for(let k=0;k<2*D;k++)g+=dot(pos(k),2,grey);
   for(let k=low;k<=high;k++){
     const [u,w]=ab(k);
     g+=line([u,w-4],[u,w+4],ink,1.5);
     if(k%2===0||k===low||k===high||k===x)g+=text(u,w+23,decimal(k),k===x?blue:ink,15);
   }
   g+=line(ab(low),ab(high),teal,2.5);
   if(d>=2){
     if(v)g+=line([171,31.45],[171,166.55],teal,2);
     else g+=line([142.45,60],[277.55,60],teal,2);
   }
   g+=line([210,99],pos(x),blue,3)+dot(pos(x),5,blue)+dot(ab(x),5,gold)+text(329,104,'x')+text(228,18,'y');
   const val=z=>Math.abs(z)<1e-6?'0':Math.abs(Math.abs(z)-Math.sqrt(3)/2)<.0001?(z<0?'−':'')+frac('√3',2):decimal(z);
   return [svg('Окружность и коэффициенты на отрезке',g),'При x = '+frac('kπ',D)+' получаем cos x = '+val(Math.cos(x*Math.PI/D))+', sin x = '+val(Math.sin(x*Math.PI/D))+'.'];
 }
 function signs(v,d,x){
   const px=t=>24+(t+5)*372/11;
   const a=v?[-2,-1,2]:[-3,1,4],sg=v?['+','−','+','+']:['+','−','−','+'];
   const num=v?(x-2)*(x+1):(x+3)*(x-1)**2,den=v?x*x-4:x-4;
   let g=line([12,129],[408,129],ink,2);
   const bounds=[-5,...a,6];
   for(let i=-5;i<=6;i++){
     const u=px(i);
     g+=line([u,124],[u,134],grey,1.6)+text(u,157,decimal(i),ink,15);
   }
   for(const t of a){
     const forbidden=v?t!==-1:t===4;
     if(d>=(forbidden?1:2))g+=dot([px(t),129],5.4,forbidden?'white':teal,forbidden?gold:teal);
   }
   if(d>=3)for(let i=0;i<4;i++)g+=text((px(bounds[i])+px(bounds[i+1]))/2,96,sg[i],sg[i]==='+'?teal:gold,23);
   g+=line([px(x),55],[px(x),115],blue,2,true)+text(px(x),45,decimal(x),blue,16);
   g+=text(210,199,'Числитель  '+decimal(num)+'     ·     Знаменатель  '+decimal(den),ink,16);
   return [svg('Проверка знаков исходной дроби',g,222),den===0?'Точка исключена, знаменатель равен нулю.':num===0?'Нуль исходной дроби.':(num/den>0?'В выбранной точке дробь положительна.':'В выбранной точке дробь отрицательна.')];
 }
 function loan(v,d,x){
   let amount=v?3310:1200;
   const max=amount,debts=[amount];
   let g='';
   for(let i=1;i<=3;i++){
     amount=v?Math.round((1.1*amount-x)*100)/100:amount-400;
     debts.push(amount);
   }
   for(let i=0;i<4;i++){
     const u=52+106*i,h=debts[i]*127/max,y=173-h;
     if(!v&&d===0&&i>0){
       g+=text(u,129,'?',x===i?blue:grey,x===i?25:18);
     }else{
       g+='<rect x="'+(u-25)+'" y="'+Math.min(y,173)+'" width="50" height="'+Math.abs(h)+'" fill="'+(h<0?gold:!v&&x===i?blue:teal)+'" rx="4"/>';
       g+=text(u,Math.min(y,173)-9,decimal(debts[i]),ink,17);
     }
     g+=text(u,222,i?i+'-й год':'Старт',ink,16);
   }
   g+=line([12,173],[408,173],grey,1.6);
   return [svg('Декабрьские долги в тысячах рублей',g,236),v?'Остаток в тысячах рублей. Минус означает, что пробный платёж слишком велик.':
     d>0?'В начале года долг '+debts[x-1]+' тыс. рублей.':'Какой долг останется после платежа за '+x+'-й год?'];
 }
 function param(v,d,a){
   const X=x=>v?149+43*x:155+28*x,Y=y=>v?218-17*y:112-10*y;
   let g='';
   const lo=v?-3:-5,hi=v?5:9;
   const lim=v?11:9;
   for(let i=lo;i<=hi;i++){
     g+=line([X(i),13],[X(i),222],'#e1e8ec',1);
     if(v||i%2===0)g+=text(X(i)+(!v&&i===0?10:0),Y(0)+17,decimal(i),ink,14);
   }
   for(let j=v?0:-10;j<=lim;j+=2){
     g+=line([16,Y(j)],[409,Y(j)],'#e1e8ec',1);
     if(j)g+=text(X(0)-6,Y(j)+4,decimal(j),ink,13,'end');
   }
   g+=line([12,Y(0)],[411,Y(0)],ink,1.6)+line([X(0),9],[X(0),223],ink,1.6);
   if(v){
     const pts=[-3,1,4,5].map(x=>[X(x),Y(x+Math.abs(x-1)+Math.abs(x-4))]);
     g+=poly(pts,teal,3.2)+line([13,Y(a)],[408,Y(a)],gold,2.5)+dot(pts[0])+dot(pts[3]);
   }else{
     const pts=Array.from({length:(hi-lo)*20+1},(_,i)=>{const x=lo+i/20;return [X(x),Y(x*x-2*a*x+a+2)]});
     g+='<clipPath id="plotArea"><rect x="9" y="7" width="402" height="217"/></clipPath><g clip-path="url(#plotArea)">'+poly(pts,teal,3)+'</g>';
   }
   return [svg(v?'Ломаная y = x + |x − 1| + |x − 4| и прямая y = a':'Парабола y = x² − 2ax + a + 2',g),
     v?'Зелёная линия — график y = x + |x − 1| + |x − 4|. Оранжевая — y = a.':'Здесь y = x² − 2ax + a + 2. Число корней нужно обосновать для всех a.'];
 }
 function integers(v,d,x,entry){
   const parts=entry.split(';').map(a=>a.trim());
   const input=parts.length>1&&parts.length<=(v?11:8);
   const draft=input?parts.map(a=>/^\d{1,3}$/.test(a)&&+a>0?+a:null):[];
   let g='';
   if(!v){
     const values=Array.from({length:8},(_,i)=>input?draft[i]:x-7+i);
     for(let i=0;i<8;i++){
       const u=33+50.5*i,h=Math.min(170,9*(values[i]||0));
       g+=line([u,207],[u,207-h],i===7?blue:teal,27)+text(u,191-h,values[i]||'?',ink,17);
     }
     return [svg('Восемь чисел и их сумма',g),'Сумма '+(input?'вписанных чисел':'восьми подряд идущих чисел')+' равна '+values.reduce((s,z)=>s+(z||0),0)+'.'];
   }
   const val=i=>input?draft[i]:i+1;
   const pos=(i,r=90)=>[210+r*Math.sin((i+x)*2*Math.PI/11),126-r*Math.cos((i+x)*2*Math.PI/11)];
   const totals=Array.from({length:11},(_,i)=>val(i)&&val((i+1)%11)?val(i)+val((i+1)%11):0);
   for(let i=0;i<11;i++){
     const hot=totals[i]===Math.max(...totals)&&totals[i],col=hot?gold:grey;
     g+=line(pos(i),pos(i+1),col,hot?4:2);
     const [u,w]=pos(i+.5,113);
     if(totals[i])g+=text(u,w+5,totals[i],hot?gold:ink,15);
   }
   for(let i=0;i<11;i++){
     const p=pos(i);
     g+=dot(p,16,pale,teal)+text(p[0],p[1]+6,val(i)||'?',ink,17);
   }
   return [svg('Расстановка на окружности. Суммы соседей подписаны снаружи.',g),input?'Снаружи показаны суммы соседей. Самая большая выделена цветом.':'Это пробный порядок. Суммы соседей указаны снаружи.'];
 }
 function draw(n,v,d,x,entry='',slice=false){
   if(n===14)return space(v,d,x,slice);
   return ({13:trig,15:signs,16:loan,17:plane,18:param,19:integers})[n](v,d,x,entry);
 }
 return {settings,caption,draw};
})();
if(typeof module==='object'&&module.exports)module.exports=firstModels;
