/* MathExam homepage: the ten approved interactive discoveries; independent of the legacy workshop. */
(function openExamples(){
'use strict';
const root=document.getElementById('mx-discover');
if(!root)return;

// The topic picker hides the gallery until a visitor opens it. Keep direct
// links and the standalone gallery working, and build the SVG scenes once.
const gallery = root.closest('#school-discovery');
// During the first deferred script :target may not be set yet.
let fragment = location.hash.slice(1);
try { fragment = decodeURIComponent(fragment); } catch { /* use a literal fragment */ }
const target = fragment ? document.getElementById(fragment) : null;
if (gallery && document.getElementById('vybor') && !gallery.contains(target) &&
    !new URLSearchParams(location.search).has('discovery')) {
  window.addEventListener('hashchange', openExamples, {once:true});
  return;
}
const $=id=>root.querySelector('#'+id), NS='http://www.w3.org/2000/svg';
function S(tag,attrs={},txt){const el=document.createElementNS(NS,tag);for(const [k,v] of Object.entries(attrs))el.setAttribute(k,v);if(txt!==undefined)el.textContent=txt;return el}function add(parent,tag,attrs,txt){const el=S(tag,attrs,txt);parent.append(el);return el}function attr(id,a){const el=typeof id==='string'?$(id):id;for(const [k,v] of Object.entries(a))el.setAttribute(k,v)}function out(id,text,done=false){$(id).textContent=text;$(id).classList.toggle('done',done)}function f(n,d=0){return n.toFixed(d).replace('.',',').replace('-', '−')}function money(n){return n.toLocaleString('ru-RU')+' ₽'}function tap(id,fn){$(id).addEventListener('click',fn)}function slide(id,fn){$(id).addEventListener('input',fn)}
function bindChoices(id, choose) {
  for (const button of $(id).querySelectorAll('button')) {
    button.addEventListener('click', () => choose(Number(button.value)));
  }
}

// 01 Balance: persistent blocks animate away in matched pairs.
let leftRemoved=false,rightRemoved=false,split=false;const bo=$('balObjects');const balTokens=[];function balBlock(x,y,w,h,label,color,side,kind){let g=add(bo,'g',{class:'animated'});add(g,'rect',{x,y,width:w,height:h,rx:5,fill:color});add(g,'text',{x:x+w/2,y:y+h/2+6,'text-anchor':'middle',fill:'white','font-size':h<30?12:18,'font-weight':'700'},label);balTokens.push({g,side,kind})}
balBlock(52,91,49,50,'x','#1d5945','L','x1');balBlock(106,91,49,50,'x','#1d5945','L','x2');for(let i=0;i<3;i++)balBlock(165,120-i*23,21,21,'1','#b64c32','L','three');for(let i=0;i<11;i++)balBlock(260+(i%4)*31,120-Math.floor(i/4)*23,24,21,'1',i>=8?'#b64c32':'#1d5945','R',i>=8?'three':i>=4?'four2':'four1');
function balRender(){let both=leftRemoved&&rightRemoved;let eq=split?'x = 4':both?'2x = 8':leftRemoved?'2x < 11':rightRemoved?'2x + 3 > 8':'2x + 3 = 11';$('balEq').textContent=eq;$('balNext').textContent=split?'Готово':both?'Разделить обе чаши на 2':'Снять 3 слева';$('balNext').disabled=split||(leftRemoved&&!both);$('balOther').hidden=both;$('balOther').disabled=rightRemoved;attr('balBeam',{transform:`rotate(${leftRemoved===rightRemoved?0:leftRemoved?7:-7} 220 117)`});for(let t of balTokens){const hide=(t.kind==='three'&&(t.side==='L'?leftRemoved:rightRemoved))||(split&&['x2','four2'].includes(t.kind));attr(t.g,{opacity:hide?0:1,transform:hide?'translate(0,-42)':'translate(0,0)'})}let msg=split?'Один груз x весит 4. Верни числа в исходное равенство: 2 · 4 + 3 = 8 + 3 = 11.':both?'Равновесие восстановилось: 2x = 8. Теперь разделим обе чаши на 2.':leftRemoved?'Правая чаша тяжелее. Сними три груза справа, чтобы вернуть равенство.':rightRemoved?'Левая чаша тяжелее. Сними три груза слева, чтобы вернуть равенство.':'Сними три груза с любой чаши. Посмотри, какая чаша опустится.';out('balResult',msg,split)}tap('balNext',()=>{if(leftRemoved&&rightRemoved)split=true;else leftRemoved=true;balRender()});tap('balOther',()=>{rightRemoved=true;balRender()});tap('balReset',()=>{leftRemoved=rightRemoved=split=false;balRender()});
// 02 Fractions: equal partitions, then physically transfer the selected sixths.
let frac=0, partition=0;const fd=$('fracDraw');function fractionLabel(p,x,y,n,d){add(p,'text',{x,y:y-4,'text-anchor':'middle','font-size':15,'font-weight':'700',fill:'#193d34'},n);add(p,'line',{x1:x-10,x2:x+10,y1:y,y2:y,stroke:'#193d34','stroke-width':1.4});add(p,'text',{x,y:y+16,'text-anchor':'middle','font-size':15,'font-weight':'700',fill:'#193d34'},d)}
for(let y of [24,85,158])add(fd,'rect',{x:82,y,width:324,height:38,rx:5,fill:'#e1eadc',stroke:'#b8c8b6'});
const fracParts=[];for(let i=0;i<5;i++){const first=i<3;fracParts.push(add(fd,'rect',{x:82+(first?i:i-3)*54,y:first?24:85,width:54,height:38,rx:2,fill:first?'#1d5945':'#b64c32',class:'animated',stroke:'none','stroke-width':1}))}const fracDiv=add(fd,'g',{}),fracLabels=add(fd,'g',{});
function fracRender() {
  fracDiv.replaceChildren();
  fracLabels.replaceChildren();
  for (let row=0; row<3; row++) {
    const y=[24,85,158][row];
    const count=row===2 ? (frac ? 6 : 1) : partition || [2,3][row];
    for (let j=1; j<count; j++) {
      const x=82+324*j/count;
      add(fracDiv,'line',{x1:x,x2:x,y1:y,y2:y+38,stroke:'#809482','stroke-width':1});
    }
    if (row<2 && !frac && partition && partition % [2,3][row]) {
      const x=82+324/[2,3][row];
      add(fracDiv,'line',{x1:x,x2:x,y1:y-4,y2:y+42,stroke:'#943c26','stroke-width':3});
    }
  }
  fracParts.forEach((part,i)=>{
    const first=i<3, origin=82+(first?i:i-3)*54, y=first?24:85;
    attr(part,{transform:frac===2?`translate(${82+i*54-origin},${158-y})`:'translate(0,0)',stroke:frac?'#fff':'none'});
  });
  fractionLabel(fracLabels,39,42,frac?3:1,frac?6:2);
  fractionLabel(fracLabels,39,103,frac?2:1,frac?6:3);
  if (frac) fractionLabel(fracLabels,39,176,frac===2?5:'?',6);
  add(fracLabels,'text',{x:245,y:218,'text-anchor':'middle',class:'smallsvg'},frac===2?'Пять одинаковых шестых':'Место для суммы');
  $('fracChoices').hidden=frac>0;
  $('fracNext').hidden=frac===0;
  $('fracNext').disabled=frac===2;
  $('fracNext').textContent=frac===2?'Части сложены':'Сложить цветные части';
  const feedback = {
    0:'Половина и треть — части одинаковых по длине полосок. Найди общий размер кусочка.',
    2:'Половина совпала с разрезом. Конец трети оказался внутри кусочка.',
    3:'Треть совпала с разрезом. Половина оказалась внутри кусочка.',
    4:'Половина — две четверти. Конец трети снова внутри кусочка.'
  };
  out('fracResult',frac===2?'Три шестых плюс две шестых — пять шестых.':frac===1?'Оба конца на разрезах: половина — три шестых, треть — две шестых.':feedback[partition],frac===2);
}
bindChoices('fracChoices',value=>{
  partition=value;
  frac=Number(value===6);
  fracRender();
  if(frac) $('fracNext').focus();
});
tap('fracNext',()=>{frac=2;fracRender();$('fracReset').focus()});
tap('fracReset',()=>{frac=partition=0;fracRender()});
// 03 Number line.
const ticks=$('numTicks');const nx=n=>220+31*n;for(let n=-6;n<=6;n++){let x=nx(n);add(ticks,'line',{x1:x,x2:x,y1:115,y2:129,stroke:'#193d34','stroke-width':n===0?2.4:1});add(ticks,'text',{x,y:146,'text-anchor':'middle',class:'axislabel'},f(n))}function numRender(){let n=+$('numRange').value,x=nx(-3+n);attr('numPawn',{transform:`translate(${31*n} 0)`});attr('numTrail',{x2:x});attr('numArrow',{d:n?`M${x+5} 87l-10 -7v14z`:''});attr('numZero',{opacity:n>=3?1:0});$('numEq').textContent=`−3 + ${n} = ${f(n-3)}`;out('numResult',n===5?'−3 + 5 = 2. Перешли через ноль: фишка на два шага правее него.':n===3?'−3 + 3 = 0. Приземлились на ноль!':n===4?'−3 + 4 = 1. Ещё один шаг — и мы справа от нуля.':`Сделано шагов: ${n}. Текущая координата: ${f(n-3)}.`,n===5)}slide('numRange',numRender);tap('numReset',()=>{$('numRange').value=0;numRender()});
// 04 Decimals: commas move one digit, then eight groups appear.
let dec=0;const dn=$('decNums'),dg=$('decGroups');let decLeadingZero;for(const [x,a,b] of [[63,'4','8'],[268,'0','6']]){add(dn,'rect',{x:x-8,y:40,width:104,height:61,rx:8,fill:'#fff',stroke:'#c5d4c4'});let firstDigit=add(dn,'text',{x:x+12,y:84,'font-size':37,'font-weight':700,fill:'#193d34',class:'animated'},a);if(a==='0')decLeadingZero=firstDigit;add(dn,'text',{x:x+55,y:84,'font-size':37,'font-weight':700,fill:'#193d34'},b)}add(dn,'text',{x:220,y:81,'font-size':35,'font-weight':700,fill:'#193d34','text-anchor':'middle'},' : ');let commas=[];for(const x of [105,310])commas.push(add(dn,'text',{x,y:84,'font-size':38,'font-weight':700,fill:'#b64c32',class:'animated'},','));let arrows=add(dn,'g',{class:'animated',opacity:0});for(const x of [106,311]){add(arrows,'path',{d:`M${x} 108h34l-6 -5m6 5l-6 5`,fill:'none',stroke:'#b64c32','stroke-width':2,'stroke-linecap':'round'})}function decRender(){attr(decLeadingZero,{opacity:dec>=1?0:1});for(const el of commas)attr(el,{transform:dec>=1?'translate(38 0)':'translate(0 0)',opacity:dec===2?0:1});attr(arrows,{opacity:dec===1?1:0});dg.replaceChildren();if(dec>=1){add(dg,'text',{x:220,y:139,'text-anchor':'middle',class:'bigsvg'},dec===1?'48  :  6 (то же частное)':'48  :  6 = 8');if(dec===2)for(let i=0;i<8;i++){let x=31+i*48;let g=add(dg,'g',{class:'fades',style:`animation-delay:${i*40}ms`});add(g,'rect',{x,y:154,width:42,height:46,rx:5,fill:'#dcebdd',stroke:'#99b49c'});for(let j=0;j<6;j++)add(g,'circle',{cx:x+10+(j%3)*11,cy:170+Math.floor(j/3)*12,r:3.8,fill:'#1d5945'})}}else add(dg,'text',{x:220,y:168,'text-anchor':'middle',class:'smallsvg'},'4,8  :  0,6');$('decChoices').hidden=dec!==0;
$('decNext').hidden=dec===0;
$('decNext').textContent=dec===2?'Группы собраны':'Собрать группы по 6';
$('decNext').disabled=dec===2;
out('decResult',[
  'Оба числа должны увеличиться ровно в 10 раз.',
  'Запятая в обоих числах сдвинулась на одну цифру вправо. Частное осталось прежним.',
  '48 содержит восемь групп по 6. Значит, 4,8 : 0,6 и 48 : 6 дают 8.'
][dec],dec===2)}
bindChoices('decChoices',value=>{
  if(value!==10){
    out('decResult',value===1?'Числа остались прежними. Умножь каждое на 10.':'Здесь каждое число умножили на 100. Для умножения на 10 нужен один разряд.');
    return;
  }
  dec=1;decRender();$('decNext').focus();
});
tap('decNext',()=>{dec=2;decRender();$('decReset').focus()});
tap('decReset',()=>{dec=0;decRender()});
// 05 Percentage: exactly 100 equal cells, one cell per percentage point.
let pctUnlocked=false;
const pctBoard=$('pctBoard'),pctCells=Array.from({length:100},()=>{const cell=document.createElement('span');cell.className='pct-cell pct-paid';cell.setAttribute('aria-hidden','true');pctBoard.append(cell);return cell});
function pctRender(){let v=+$('pctRange').value;for(let i=0;i<100;i++){const paid=i<100-v;pctCells[i].classList.toggle('pct-paid',paid);pctCells[i].classList.toggle('pct-discount',!paid)}pctBoard.setAttribute('aria-label',`Квадрат из 100 клеток: оплачиваем ${100-v}%, скидка ${v}%`);$('pctKeepText').textContent=(100-v)+'%';$('pctCutText').textContent=v+'%';$('pctPrice').textContent=money(2000-20*v);$('pctSaved').textContent=money(20*v);$('pctFormula').textContent=`2 000 × ${100-v} / 100 = ${money(2000-20*v)}`;$('pctLabel').textContent=`Скидка ${v}%`;$('pctMinus').disabled=v===0;$('pctPlus').disabled=v===100;$('pctChoices').hidden=pctUnlocked;
$('pctTools').hidden=!pctUnlocked;
$('pctUnit').hidden=$('pctFormula').hidden=!pctUnlocked;
$('pctPrompt').textContent=pctUnlocked?'Установи скидку 25% и посмотри, сколько останется заплатить.':'Все 100 клеток стоят 2 000 ₽. Сколько стоит одна?';
out('pctResult',!pctUnlocked?'Одна клетка — сотая часть всей цены.':v===25?'25 клеток по 20 ₽ дают 500 ₽ скидки. Платим 2 000 − 500 = 1 500 ₽.':`${v} клеток скидки по 20 ₽. Осталось ${100-v} клеток для оплаты.`,v===25)}
function pctAdjust(delta){$('pctRange').value=Math.max(0,Math.min(100,+$('pctRange').value+delta));pctRender()}
slide('pctRange',pctRender);tap('pctMinus',()=>pctAdjust(-1));tap('pctPlus',()=>pctAdjust(1));tap('pctReset',()=>{pctUnlocked=false;$('pctRange').value=0;pctRender()});
bindChoices('pctChoices',value=>{
  if(value!==20){
    out('pctResult',value===2?'2 ₽ получатся при делении на 1 000. Клеток всего 100.':'200 ₽ стоят десять клеток. Найди цену одной.');
    return;
  }
  pctUnlocked=true;pctRender();$('pctRange').focus();
});
// 06 Pythagoras: rotated squares really are attached to the triangle sides.
const ps=$('pySquares'),pt=$('pyTiles');const A=[102,122],B=[102,68],C=[174,122];const poly=(pts)=>pts.map(p=>p.join(',')).join(' ');add(ps,'polygon',{points:poly([A,B,C]),fill:'#fff',stroke:'#193d34','stroke-width':2});add(ps,'path',{d:'M102 110h12v12',fill:'none',stroke:'#193d34','stroke-width':1.4});add(ps,'text',{x:109,y:98,class:'svgmath'},'3');add(ps,'text',{x:134,y:117,class:'svgmath'},'4');add(ps,'text',{x:145,y:88,class:'svgmath'},'5');const sq3=[[48,68],[102,68],[102,122],[48,122]],sq4=[[102,122],[174,122],[174,194],[102,194]],sq5=[B,C,[228,50],[156,-4]]; // translate all upwards-facing hypotenuse square into visible area with drawing offset
// shift entire geometry downward 12 to fit top.
attr(ps,{transform:'translate(0,14)'});attr(pt,{transform:'translate(0,14)'});
add(ps,'polygon',{points:poly(sq3),fill:'#dcebdd',stroke:'#789d84'});add(ps,'polygon',{points:poly(sq4),fill:'#f2d5c5',stroke:'#c27a5c'});add(ps,'polygon',{points:poly(sq5),fill:'#e7e9df',stroke:'#789182','stroke-width':2});
// Target cells use basis u=(14.4,10.8), v=(10.8,-14.4), each length 18.
function targ(j){let c=j%5,r=Math.floor(j/5);return [B[0]+(c+.5)*14.4+(r+.5)*10.8,B[1]+(c+.5)*10.8-(r+.5)*14.4]}
for(let j=0;j<25;j++){let [x,y]=targ(j);add(ps,'rect',{x:-9,y:-9,width:18,height:18,fill:'none',stroke:'#9da99d','stroke-width':.6,transform:`translate(${x} ${y}) rotate(36.86989765)`})}
let tiles=[];for(let j=0;j<25;j++){let first=j<9,k=first?j:j-9;let x=(first?48:102)+(k%(first?3:4))*18+9,y=(first?68:122)+Math.floor(k/(first?3:4))*18+9;let el=add(pt,'rect',{x:-8.5,y:-8.5,width:17,height:17,rx:.7,fill:first?'#1d5945':'#b64c32',stroke:'#fff','stroke-width':.7,transform:`translate(${x} ${y})`,class:'animated',style:`transition-delay:${(j%5)*45}ms`});tiles.push({el,x,y})}add(ps,'text',{x:275,y:65,class:'bigsvg'},'3² + 4²');add(ps,'text',{x:275,y:90,class:'smallsvg'},'9 + 16 клеток');let pyLabel=add(ps,'text',{x:275,y:130,class:'bigsvg'},'=?');let pyLabel2=add(ps,'text',{x:275,y:154,class:'smallsvg'},'Квадрат 5 × 5');let py=false;function pyRender(){pyLabel.textContent=py?'= 25':'= ?';pyLabel2.textContent=py?'5²':'Квадрат 5 × 5';tiles.forEach(({el,x,y},j)=>{let [tx,ty]=targ(j);attr(el,{transform:py?`translate(${tx} ${ty}) rotate(36.86989765)`:`translate(${x} ${y})`})});
$('pyChoices').hidden=py;
out('pyResult',py?'Все клетки поместились: 9 + 16 = 25. Для прямоугольного треугольника это правило площадей квадратов на сторонах.':'Слева 9 клеток, внизу 16. Сколько их вместе?',py)}
bindChoices('pyChoices',value=>{
  if(value!==25){
    out('pyResult','Проверь два запаса отдельно: в квадрате 3 × 3 девять клеток, в квадрате 4 × 4 — шестнадцать.');
    return;
  }
  py=true;pyRender();$('pyResult').focus({preventScroll:true});
});
tap('pyReset',()=>{py=false;pyRender()});
// 07 Graph.
const ga=$('graphAxes'),gs=$('graphSlope');const gx=x=>170+36*x,gy=y=>120-36*y;for(let i=-3;i<=3;i++){add(ga,'line',{x1:gx(i),x2:gx(i),y1:12,y2:228,stroke:i===0?'#758b79':'#d7e1d5','stroke-width':i===0?1.6:1});add(ga,'line',{x1:44,x2:296,y1:gy(i),y2:gy(i),stroke:i===0?'#758b79':'#d7e1d5','stroke-width':i===0?1.6:1});if(i){add(ga,'text',{x:gx(i),y:133,'text-anchor':'middle',class:'axislabel'},f(i));add(ga,'text',{x:162,y:gy(i)+4,'text-anchor':'end',class:'axislabel'},f(i))}}add(ga,'text',{x:288,y:112,class:'axislabel'},'x');add(ga,'text',{x:178,y:21,class:'axislabel'},'y');function graphRender(){let k=+$('graphK').value,b=+$('graphB').value;attr('graphLine',{x1:gx(-4),y1:gy(-4*k+b),x2:gx(4),y2:gy(4*k+b)});attr('graphPoint',{cx:gx(0),cy:gy(b)});gs.replaceChildren();
for(const [x,y] of [[0,2],[1,1]]) add(gs,'circle',{cx:gx(x),cy:gy(y),r:6,fill:'none',stroke:'#356b9a','stroke-width':2});
if(b+k<=3&&b+k>=-3&&b>=-3&&b<=3){add(gs,'path',{d:`M${gx(0)} ${gy(b)}H${gx(1)}V${gy(b+k)}`,fill:'none',stroke:'#b64c32','stroke-width':2,'stroke-dasharray':'4 3'});add(gs,'text',{x:gx(.5),y:gy(b)+15,class:'axislabel','text-anchor':'middle'},'1');if(k!==0)add(gs,'text',{x:gx(1)+5,y:(gy(b)+gy(b+k))/2+4,class:'axislabel'},f(k))}let term=k===0?'':k===1?'x':k===-1?'−x':f(k)+'x';let val=term?(b?`${term}${b>0?' + ':' − '}${Math.abs(b)}`:term):f(b);$('graphFormula').textContent='y = '+val;$('graphKText').textContent='k = '+f(k);$('graphBText').textContent='b = '+f(b);$('graphKValue').textContent=f(k);$('graphBValue').textContent=f(b);out('graphResult',k===-1&&b===2?'Получилось! y = −x + 2. Прямая убывает и пересекает ось y в 2.':b===2?'Первая точка на прямой! От неё шагни вправо на 1 и посмотри, на сколько нужно опуститься.':`Сначала поймай точку (0; 2). Сейчас прямая пересекает ось y на высоте ${f(b)}.`,k===-1&&b===2)}slide('graphK',graphRender);slide('graphB',graphRender);tap('graphReset',()=>{$('graphK').value=1;$('graphB').value=0;graphRender()});
// 08 Probability.
const pb=$('probBalls');for(let i=0;i<5;i++)add(pb,'circle',{cx:78+(i%2)*45+(i===4?22:0),cy:84+Math.floor(i/2)*36,r:15,fill:i<3?'#1d5945':'#b64c32',stroke:'#fff','stroke-width':2});let total=0,green=0,last=null,probTimer=null;function probRender(){attr('probDrawn',{fill:last===null?'#e0e7db':last?'#1d5945':'#b64c32',stroke:last===null?'#a4b3a3':'#fff','stroke-dasharray':last===null?'4 4':'none'});attr('probBar',{width:total?143*green/total:0});$('probStat').textContent=total?`${green} из ${total} = ${f(100*green/total,1)}%`:'пока нет опытов';out('probResult',total?`Частота: ${green} из ${total} (≈ ${f(100*green/total,1)}%). Вероятность: 3 из 5 (60%).`:'Три зелёных из пяти: вероятность 3/5, или 60%. Сравни её с тем, что получится в опыте.',total>=50)}function draw(){last=Math.random()<.6;total++;green+=last?1:0}tap('probOne',()=>{draw();probRender()});tap('probMany',()=>{if(probTimer)return;let remain=50;$('probMany').disabled=true;probTimer=setInterval(()=>{for(let i=0;i<5&&remain>0;i++,remain--)draw();probRender();if(!remain){clearInterval(probTimer);probTimer=null;$('probMany').disabled=false}},75)});tap('probReset',()=>{if(probTimer)clearInterval(probTimer);probTimer=null;$('probMany').disabled=false;total=green=0;last=null;probRender()});
// 09 Derivative: the same unit on both axes; secant slope tends to the tangent slope.
const da=$('derAxes');const dx=x=>142+32*x,dy=y=>214-32*y;
for(let i=-3;i<=5;i++){add(da,'line',{x1:dx(i),x2:dx(i),y1:12,y2:222,stroke:'#d6e0d4'});add(da,'text',{x:dx(i),y:234,'text-anchor':'middle',class:'axislabel'},f(i))}
for(let i=0;i<=6;i++){add(da,'line',{x1:36,x2:305,y1:dy(i),y2:dy(i),stroke:'#d6e0d4'});if(i)add(da,'text',{x:dx(0)-8,y:dy(i)+4,'text-anchor':'end',class:'axislabel'},i)}
add(da,'line',{x1:36,x2:305,y1:dy(0),y2:dy(0),stroke:'#758b79','stroke-width':1.5});add(da,'line',{x1:dx(0),x2:dx(0),y1:12,y2:222,stroke:'#758b79','stroke-width':1.5});
let path='';for(let x=-2.7;x<=2.7;x+=.025)path+=(path?'L':'M')+dx(x)+' '+dy(x*x);attr('derCurve',{d:path});attr('derTangent',{x1:dx(-3.5),y1:dy(-8),x2:dx(5),y2:dy(9)});attr('derA',{cx:dx(1),cy:dy(1)});attr('derAText',{x:dx(1)-17,y:dy(1)+17});
function derRender(){let h=+$('derRange').value,k=2+h,x=1+h,y=x*x;attr('derLine',{x1:dx(-3.5),y1:dy(1+k*(-4.5)),x2:dx(5),y2:dy(1+4*k),opacity:h===0?0:1});attr('derTangent',{'stroke-width':h===0?3:2,'stroke-dasharray':h===0?'none':'5 5'});attr('derDelta',{d:h===0?'':`M${dx(1)} ${dy(1)}H${dx(x)}V${dy(y)}`});attr('derB',{cx:dx(x),cy:dy(y),opacity:h===0?0:1});attr('derBText',{x:dx(x)+7,y:Math.max(12,dy(y)-9),opacity:h===0?0:1});$('derAText').textContent=h===0?'A = B':'A';$('derBText').textContent='B';$('derH').textContent='h = '+f(h,2);$('derSlopeLabel').textContent=h===0?'Наклон касательной':'Наклон секущей';$('derSlope').textContent=f(k,2);$('derRatio').textContent=h===0?'Наклон → 2':'Δy / Δx = 2 + h';attr('derAnswer',{visibility:h===0?'visible':'hidden'});out('derResult',h===0?'A и B совпали, и секущую по двум точкам больше не построить. Наклоны секущих стремятся к 2. Это наклон касательной, поэтому f′(1) = 2.':`Наклон секущей: ${f(k,2)}. Приблизь B к A ${h<0?'слева':'справа'} и посмотри, к чему он стремится.`,h===0)}
function setDerOffset(value){$('derRange').value=value;derRender()}
bindChoices('derStops',setDerOffset);
slide('derRange',derRender);tap('derReset',()=>{$('derRange').value=1.5;derRender()});
// 10 Cube section x+y+z=t, exact edge/plane intersections.
const verts=[];for(let z=0;z<=1;z++)for(let y=0;y<=1;y++)for(let x=0;x<=1;x++)verts.push([x,y,z]);const edges=[];for(let i=0;i<8;i++)for(let j=i+1;j<8;j++)if(verts[i].reduce((s,v,k)=>s+Math.abs(v-verts[j][k]),0)===1)edges.push([i,j]);const proj=([x,y,z])=>[135+(x-y)*84,151+(x+y)*40-z*93];const cb=$('cubeBack'),cf=$('cubeFront'),cd=$('cubeDots'),fs=$('flatSection');for(const [i,j] of edges){let a=proj(verts[i]),b=proj(verts[j]);let hidden=verts[i].filter((value,k)=>value===0&&verts[j][k]===0).length===2;add(hidden?cb:cf,'line',{x1:a[0],y1:a[1],x2:b[0],y2:b[1],stroke:hidden?'#a8b6a9':'#537465','stroke-width':hidden?1.3:2,'stroke-dasharray':hidden?'5 4':'none','stroke-linecap':'round'})}function cubeRender(){let t=+$('cubeRange').value,p=[];
$('cubeTValue').textContent='t = '+f(t,2);
attr('cubeRange',{'aria-valuetext':f(t,2)});for(let [i,j] of edges){let a=verts[i],b=verts[j],sa=a.reduce((q,v)=>q+v,0),sb=b.reduce((q,v)=>q+v,0);if((t-sa)*(t-sb)<=0){let r=(t-sa)/(sb-sa),v=a.map((q,k)=>q+r*(b[k]-q));if(!p.some(w=>w.every((q,k)=>Math.abs(q-v[k])<1e-7)))p.push(v)}}const coords=([x,y,z])=>[(x-y)/Math.sqrt(2),(x+y-2*z)/Math.sqrt(6)];let c=p.map(coords);let mx=c.reduce((s,v)=>s+v[0],0)/c.length,my=c.reduce((s,v)=>s+v[1],0)/c.length;p.sort((a,b)=>{let u=coords(a),v=coords(b);return Math.atan2(u[1]-my,u[0]-mx)-Math.atan2(v[1]-my,v[0]-mx)});let center=[t/3,t/3,t/3],u=[1/Math.sqrt(2),-1/Math.sqrt(2),0],v=[1/Math.sqrt(6),1/Math.sqrt(6),-2/Math.sqrt(6)];let plane=[[-.84,-.84],[.84,-.84],[.84,.84],[-.84,.84]].map(([a,b])=>proj(center.map((q,k)=>q+a*u[k]+b*v[k])));attr('cubePlane',{points:poly(plane)});attr('cubeSection',{points:poly(p.map(proj))});
const outline=$('cubeOutline');
outline.replaceChildren();
p.forEach((point,i)=>{
  const next=p[(i+1)%p.length], [x1,y1]=proj(point), [x2,y2]=proj(next);
  const hidden=point.some((value,k)=>Math.abs(value)<1e-7&&Math.abs(next[k])<1e-7);
  add(outline,'line',{x1,y1,x2,y2,stroke:'#a4452e','stroke-width':2.4,'stroke-dasharray':hidden?'4 3':'none'});
});
cd.replaceChildren();for(let q of p){let a=proj(q);add(cd,'circle',{cx:a[0],cy:a[1],r:3,fill:'#a4452e'})}fs.replaceChildren();let flat=p.map(q=>{let v=coords(q);return [343+v[0]*68,108+v[1]*68]});add(fs,'polygon',{points:poly(flat),fill:'#f0bd9e',stroke:'#a4452e','stroke-width':2.3});for(let q of flat)add(fs,'circle',{cx:q[0],cy:q[1],r:2.4,fill:'#a4452e'});let six=p.length===6;$('cubeName').textContent=six?'Шестиугольник':'Треугольник';$('cubeCount').textContent=six?'6 сторон':'3 стороны';out('cubeResult',six?'Шесть точек на рёбрах. Соедини их по граням: видишь шесть сторон?':'Три разные точки на рёбрах. Передвинь плоскость к середине куба.',six)}slide('cubeRange',cubeRender);tap('cubeSix',()=>{
  const middle=+$('cubeRange').value;
  out('cubeResult',middle>1&&middle<2
    ?'Ты уже в нужной области. Проверь, где треугольник снова появляется.'
    :'Ищи между t = 1 и t = 2. Сдвигай плоскость по чуть-чуть и считай точки на рёбрах.');
});tap('cubeReset',()=>{$('cubeRange').value=.55;cubeRender()});
// Start state and one-time scroll entrance; no autoplay or infinite animations.
balRender();fracRender();numRender();decRender();pctRender();pyRender();graphRender();probRender();derRender();cubeRender();
const panels=Array.from(root.querySelectorAll('.mx-panels > .scene'));
const prev=$('mx-prev'), nextArrow=$('mx-next'), current=$('mx-current'), announcement=$('mx-announcement');
let index=0;
function show(next,announce=true){
  const focused=document.activeElement;
  index=(next+panels.length)%panels.length;
  panels.forEach((panel,i)=>{panel.hidden=i!==index;});
  const visual=panels[index].querySelector('.viz');
  visual.append(prev,nextArrow);
  if(focused===prev||focused===nextArrow)focused.focus({preventScroll:true});
  current.textContent=String(index+1);
  if(announce)announcement.textContent='Открытие '+(index+1)+' из '+panels.length+': '+panels[index].querySelector('h3').textContent;
}
tap('mx-prev',()=>show(index-1));tap('mx-next',()=>show(index+1));
root.addEventListener('keydown',event=>{if(event.target===prev||event.target===nextArrow){if(event.key==='ArrowLeft'||event.key==='ArrowRight'){event.preventDefault();show(index+(event.key==='ArrowLeft'?-1:1));}}});
const requestedScene = new URLSearchParams(location.search).get('discovery');
const requestedIndex = panels.findIndex(panel => panel.id === requestedScene);
show(Math.max(0,requestedIndex),false);
// Only a return to a specific practice or experiment should move keyboard focus.
// This also handles a cold #otkryt-N bookmark, before any scene was selected.
function returnToExercise(){
  const target=root.querySelector('.scene:target, .mx-paths > a[id]:target');
  const action=target?.matches('.scene')?target.querySelector('.mx-practice'):target;
  if(!action)return;
  const slot=panels.indexOf(action.closest('.scene'));
  if(slot<0)return;
  if(slot!==index)show(slot,false);
  requestAnimationFrame(()=>{
    if(!target.matches(':target')||!action.getClientRects().length)return;
    // The picker can restore focus synchronously. Do not take it back
    // if a pupil has already moved to an arrow or another visible control.
    const current=document.activeElement;
    if(current!==action && current!==document.body && current?.getClientRects().length)return;
    action.focus({preventScroll:true});
    action.scrollIntoView({block:'center',behavior:'instant'});
  });
}
window.addEventListener('hashchange',returnToExercise);
const hero=root.closest('#school-discovery');
if (requestedIndex >= 0) {
  const overview = hero.querySelector('.gallery-back');
  overview.href = '/lessons/demos/';
  overview.textContent = '← Все 12 примеров';
  const questions = {
    balance: ['demo-balance', 'Спросить об уравнении на весах'],
    fractions: ['start-school56', 'Спросить о сложении дробей'],
    decimal: ['start-gaps', 'Спросить о переносе запятой'],
    percent: ['start-oge', 'Спросить о задаче на проценты'],
    pythagoras: ['demo-pythagoras', 'Спросить о теореме Пифагора'],
    probability: ['start-base', 'Спросить о вероятности'],
    section3d: ['start-geometry', 'Спросить о сечении куба']
  };
  for (const panel of panels) {
    const question = questions[panel.id];
    const discuss = document.createElement('a');
    discuss.className = 'mx-ask';
    discuss.href = question ? '/lessons/#contact-' + question[0] : '/lessons/#contact';
    discuss.textContent = question ? question[1] : 'Задать вопрос преподавателю';
    panel.querySelector('.mx-practice').after(discuss);
  }
  // A shared sample opens at its question, including on narrow screens.
  if (location.hash === '#school-discovery') {
    requestAnimationFrame(() => root.scrollIntoView({block:'start'}));
  }
}
const title=hero.querySelector('.home-question');
title.innerHTML='Не заучивай.<br><em>Открой сам.</em>';
hero.querySelector('.mx-intro').hidden=false;
root.hidden=false;
hero.classList.add('mx-carousel-ready');
returnToExercise();
})();
