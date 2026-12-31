// MathExam · Сечения по Атанасяну, 10–11 классы, издание 2024 года.
// The room uses the existing lesson-lab adapter. Only indices, choices and point IDs travel.
window.AtanasyanSections=function(){
'use strict';
const css=`
.atansections #ticket{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:7px;margin:0 0 12px;font-size:.94rem}
.atansections #chapter{min-width:0;width:100%;text-overflow:ellipsis;background:#e7f5f2;border-color:#accfc8;color:#075d57}
.atansections #ticket .numbers{display:flex;flex-wrap:wrap;gap:5px;grid-column:1/-1}
.atansections #ticket .numbers button{padding:5px 9px;min-height:37px;min-width:43px}
.atansections #ticket [aria-current],.atansections #numberList[aria-expanded=true]{background:var(--teal);color:white}
.atansections .pointkeys{display:flex;flex-wrap:wrap;gap:5px;justify-content:center;margin-top:8px}
.atansections .pointkeys button{min-width:39px;min-height:40px;padding:4px 7px}
.atansections .pointkeys [aria-pressed=true]{color:white;background:#9c4a0f}
.atansections .figcap{font-size:.9rem;font-weight:600;color:#25445d;text-align:center;line-height:1.35}
.atansections #art svg{max-width:470px;margin:auto}
.atansections #work .rail{margin-bottom:13px}
.atansections .meta b{letter-spacing:0;font-size:16px}
.atansections .choices button{text-wrap:pretty;flex-basis:100%;text-align:left}
.atansections .choices button::before{content:'○';color:var(--teal);font-weight:bold;margin-right:8px}
.atansections .choices .miss::before{content:'×';color:#953b0d}.atansections .choices .hit::before{content:'✓'}
.atansections #exam{display:none}
@media(max-width:600px){
 .atansections #ticket{font-size:.91rem;grid-template-columns:minmax(0,1fr)}
 .atansections #ticket>button,.atansections #chapter{padding:6px 9px;min-height:36px}
 .atansections #ticket>button{justify-self:start}
 .atansections #art svg{max-height:252px}
 .atansections .figcap{font-size:14px}
 .atansections #question{margin-bottom:9px}
}
`;
const esc=v=>String(v).replace(/[&<>]/gu,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[c]));
const rows=[];
let prep=false;
function add(code,kind,title,text,steps,mode=''){
 rows.push({code:String(code),kind,title,text,steps,mode,prep});
}
// Geometric construction coordinates are affine. All names refer to points in one model.
const points=s=>s.match(/[A-Z]₁?/gu)||[];
function construction(code){
 const p={},base=[],sides=[],arcs=[],aux=[],squares=[];
 const assign=(name,xyz)=>{p[name]=xyz};
 const at=(name,pair,t=.5)=>{
  const [a,b]=points(pair).map(v=>p[v]);
  assign(name,a.map((v,i)=>v+(b[i]-v)*t));
 };
 function solid(letters){
  const vs=points(letters);
  const tet=vs.length===4,tri=vs.length===6,pyr=vs.length===5;
  const coords=tet?[[0,0,0],[1,0,0],[0,1,0],[0,0,1]]:
   pyr?[[0,0,0],[1,0,0],[1,1,0],[0,1,0],[.5,.5,1]]:
   tri?[[0,0,0],[1,0,0],[.4,1,0],[0,0,1],[1,0,1],[.4,1,1]]:
   [[0,0,0],[1,0,0],[1,1,0],[0,1,0],[0,0,1],[1,0,1],[1,1,1],[0,1,1]];
  vs.forEach((v,i)=>{base.push(v);assign(v,coords[i])});
  const faces=tet?['012','013','123','023']:pyr?['0123','014','124','234','304']:tri?['012','345','0143','1254','2035']:
   ['0123','4567','0154','1265','2376','3047'];
  for(const face of faces){
   const f=[...face].map(i=>vs[i]);sides.push(f);
   f.forEach((a,i)=>{
    const b=f[(i+1)%f.length];
    if(!arcs.some(([c,d])=>c===b&&d===a||a===c&&b===d))arcs.push([a,b]);
   });
  }
 }
 const box=()=>solid('ABCDA₁B₁C₁D₁'),tet=()=>solid('ABCD'),prism=()=>solid('ABCA₁B₁C₁');
 let poly,given='',second='',segment='',guided='',example=false;
 let preview=false;
 const set=(ring,start='',edges='')=>{poly=points(ring);given=start;guided=edges};
 const mids=spec=>spec.split(' ').forEach(s=>at(s[0],s.slice(1)));
 switch(code){
 case 'п. 14 · 1а':
  tet();at('M','AB');at('N','DB',1/3);at('P','DC',2/3);at('E','BC',4/3);at('Q','AC',.8);
  aux.push(['PE CE',2],['QE',3]);set('MNPQ','MNP','MN NP');break;
 case 'п. 14 · 1б':
  tet();mids('MAB NBD PCD QAC');set('MNPQ','MNP','MN NP');break;
 case 'п. 14 · 2':case '72б':
  tet();at('P','DA',2/3);at('Q','DB',2/3);at('R','DC',2/3);at('M','PQ');
  example=true;set('PQR','M','PQ');break;
 case 'п. 14 · 3а':
  solid('UVWXU₁V₁W₁X₁');mids('AUU₁ BUX CUV');set('ABC','ABC','AB AC');break;
 case 'п. 14 · 3б':
  solid('UVWXU₁V₁W₁X₁');at('A','UU₁',1/3);at('B','XX₁',5/6);at('C','WW₁',1/3);at('D','VW',1/3);at('E','UV',2/3);
  set('ABCDE','ABC','AB BC');break;
 case 'п. 14 · 3в':
  solid('UVWXU₁V₁W₁X₁');mids('AUU₁ BU₁X₁ CX₁W₁ DWW₁ EVW FUV');at('T','UX',-.5);
  aux.push(['UT AT',1],['TF',2]);set('ABCDEF','ABC','AB BC');break;
 case '72а':tet();mids('MDA NDB PDC');set('MNP','M','MN');break;
 case '73':case '104':
  tet();mids('MAB NBC PCD KAD');example=code==='104';set('MNPK',example?'M':'MNP',example?'MN MK':'MN NP');break;
 case '74а':case '74б':case '103':
  tet();at('M','DA',2/3);at('N','DB',2/3);at('P','DC',2/3);
  if(code!=='103')at('G','NP');else example=true;
  set('MNP',code==='103'?'MNP':code==='74а'?'G':'GMNP','NP');break;
 case '75а':case '75б':
  solid('KLMN');at('A','MN');
  if(code==='75а')set('KLA','A','KA');else{mids('ELM OMA FMK');aux.push(['KA LA',0]);set('EOF','AEOF','EO OF')}
  break;
 case '520':case '455':case '79а':case '196б':case '223':case '224':
  box();set('ABC₁D₁','','BC₁');break;
 case '79б':case '196а':box();set('ACC₁A₁','','AC');break;
 case '80':case '191':
  box();mids('XAD₁ YBC₁');set('ABC₁D₁');second='DCB₁A₁';segment='XY';if(code==='191')squares.push('AXD');break;
 case '82а':case '82б':case '82в':
  box();example=true;
  if(code==='82а')mids('PAA₁ QBB₁ RCC₁ SDD₁');
  else if(code==='82б')mids('PAB QA₁B₁ RC₁D₁ SCD');
  else mids('PAB QA₁B₁ RA₁D₁ SAD');
  at('M','PQ');set('PQRS','M','PQ');break;
 case '83а':box();mids('OAD₁ PAD QA₁D₁');set('PQC₁C','O','PQ');break;
 case '83б':box();mids('OAC PAB QCD RCC₁ SBB₁');set('PQRS','O','PQ');break;
 case '84':box();mids('MCD NBC');set('B₁D₁MN','M','MN');break;
 case '85':box();mids('KAA₁ LCC₁');set('BKD₁L','KL','BK BL');break;
 case '86':case '226':
  box();at('O','AC');at(code==='86'?'K':'X','DD₁');aux.push(['BD BD₁',0],[code==='86'?'OK':'OX',1]);
  if(code==='226')squares.push('AOX');else squares.push('ADK','CDK');
  set(code==='86'?'ACK':'ACX','O','AC');break;
 case '87а':
  box();at('M','BB₁',.75);at('N','AA₁',.25);mids('KAD QCD');at('P','CC₁',.25);set('MNKQP','MNK','MN NK');break;
 case '87б':
  box();at('M','CC₁',.75);at('K','BB₁',.25);mids('NAD PAB');at('Q','DD₁',.25);at('T','BC',-.5);
  aux.push(['BT KT',1],['PT',2]);set('MKPNQ','MNK','MK');break;
 case '102':tet();mids('MAB NAC');set('DMN','MN','MN');break;
 case '105':
  tet();at('M','DB',1/3);at('N','DC',2/3);at('P','AB');at('Q','AC',.8);at('K','PQ');at('E','BC',4/3);
  aux.push(['NE CE',1],['QE',2]);example=true;set('MNQP','MNK','MN');break;
 case '106':tet();mids('KDC EAC PBC NKE MEP');example=true;set('KEP','KMN','KE');break;
 case '107':tet();mids('MAB NAC PAD');example=true;set('MNP','M','MN');break;
 case '113':box();set('A₁BCD₁');second='BDD₁B₁';segment='BD₁';break;
 case '114':box();mids('MAB NBC PB₁C₁ QA₁B₁');example=true;set('MNPQ','M','MN');break;
 case '115':box();mids('MBC NCD PCC₁');example=true;set('MNP','M','MN');break;
 case '131':tet();at('M','BC');set('ADM','M','AM DM');squares.push('AMB','DMC');break;
 case '167':tet();at('M','AC');set('DMB','M','BM DM');squares.push('BMA','DMC');break;
 case '175':tet();at('M','AB');set('CMD','M','CM DM');squares.push('CMA','DMB');break;
 case '221':prism();set('A₁B₁C','','A₁C');break;
 case '231':box();set('BDD₁B₁','','BD');break;
 case '233':prism();at('D','AC',27/39);at('D₁','A₁C₁',27/39);set('BB₁D₁D','DD₁','BD');squares.push('ABC','BDA');break;
 case '235':prism();set('BCA₁','','CA₁');squares.push('ACB','BCA₁');break;
 case '263':solid('ABCDM');mids('KBC LMC NAD XMD');example=true;set('KLXN','KLN','KN KL');break;
 case '265':solid('ABCS');at('M','AB');at('X','CS',3/8);aux.push(['MC MS',1],['MX',2]);set('ABX','M','AB');squares.push('MXC','AMX');break;
 case '266':case '307':solid('ABCDM');mids('OAC XMC');aux.push(['AC',0],['OX',1]);set('BDX','O','BD');if(code==='307')squares.push('BOX');break;
 case '283а':case '283б':
  tet();at('P','AB',2/3);at('Q','AC',2/3);at('G','PQ');at('R','AD',code==='283а'?2/3:1/3);
  set('PQR','G','PQ');if(code==='283б')squares.push('PRA','QRD');break;
 case 'V.2':case 'III.8':prism();mids('MAC NBC PA₁C₁ QB₁C₁');example=true;set('MNQP','MNPQ','MN PQ');break;
 case '457':case 'III.14':prism();set('ABC₁','','AC₁');break;
 case '296':prism();mids('MAC NBC');example=true;set('MNB₁A₁','MN','MN A₁B₁');break;
 case '300':tet();mids('EBC FAB PAD QCD');set('EFPQ','EFP','EF FP');squares.push('EFP');break;
 case '309':solid('ABCDM');mids('EAB FCD OAC HMO');at('X','MF',1/3);at('P','MC',1/3);at('Q','MD',1/3);
  aux.push(['MO EF',0],['MF EX',1]);set('ABPQ','EOHF','AB');squares.push('MOE','AEX');break;
 case 'ЕГЭ 14.17':case '70':tet();mids('MAB NAC PAD');set('MNP','MNP','MN');if(code==='ЕГЭ 14.17')squares.push('DAB','DAC');break;
 case 'ЕГЭ 8.15':prism();mids('MAC NBC PA₁C₁ QB₁C₁');example=true;set('MNQP','MN','MN');break;
 case '29':solid('ABCDM');p.C=[1,.72,0];mids('KBM HCM');set('ADHK','K','AK');break;
 case '284':tet();mids('MDA NDB PDC');set('MNP','MNP','MN');example=true;break;
 case '109':box();at('O','AC');at('O₁','A₁C₁');set('ACC₁A₁');second='BDD₁B₁';segment='OO₁';break;
 case '110':box();set('A₁DB','','DB');aux.push(['D₁C CB₁ B₁D₁',1]);break;
 case '101':tet();mids('MAB NBC PCD QDA UAC VBD');set('MNPQ','MNPQUV','MN');break;
 case '1':tet();mids('EAB PDE MDB KDC');aux.push(['DE MK',0]);given='EPMK';preview=true;break;
 case '2':box();at('K','DD₁',.75);at('M','CC₁',1/3);at('R','DC',1.8);mids('QB₁C₁ PBQ');given='KMRQP';aux.push(['BQ KR CR',0]);preview=true;break;
 case '68':tet();mids('MAB NAC');given='MN';aux.push(['MN',0]);preview=true;break;
 case '71а':tet();at('M','DB',1/3);at('N','DC',2/3);at('E','BC',4/3);given='MN';aux.push(['MN',0],['NE CE',2]);preview=true;break;
 case '71б':tet();at('N','DC',2/3);at('K','BC');at('X','DB',2);given='NK';aux.push(['NK',0],['KX BX',2]);preview=true;break;
 case '76':box();given='';aux.push(['AC A₁C₁',0],['BD B₁D₁',1]);preview=true;break;
 case '81а':box();at('M','BB₁',1/3);at('N','CC₁',2/3);at('X','BC',-1);given='MN';aux.push(['MN',0],['MX BX',2]);preview=true;break;
 case '81б':box();at('M','BB₁',1/3);at('X','A₁B₁',3);given='M';aux.push(['AM',0],['MX B₁X',2]);preview=true;break;
 case 'Практ. 2':
  tet();at('P','DA',.6);at('Q','DB',.4);at('S','AC',.4);at('R','BC',.65);
  given='PQRS';aux.push(['PQ QR RS SP',0]);preview=true;break;
 case '17':tet();mids('MDB NDC QAC PAB');set('MNQP','MNQP','MN');break;
 case '43':tet();mids('MAB NBC PCD QDA');set('MNPQ','MNPQ','MN');break;
 case '54':tet();mids('MBA NBC PBD');set('MNP','MNP','MN');break;
 case '69':solid('ABCS');mids('MAB NBC PAS QCS');set('MNQP','MN','MP');break;
 case '764г':prism();at('M','AC');aux.push(['BM B₁M',1]);set('AB₁C','M','AC');squares.push('BMA','B₁MC','MBB₁');break;
 case '764б':case '764а':prism();set('ABC₁','','AC₁');break;
 case '771':tet();at('M','CD',.4);set('ABM','M','AM');break;
 case '802':prism();mids('XAB₁ YAC₁');set('AB₁C₁');second='A₁BC';segment='XY';break;
 case '805':solid('ABCDO');mids('POC QOD');set('ABPQ','PQ','PQ');break;
 case '804':tet();at('M','CD');example=true;set('ABM','M','AM');break;
 default:return null;
 }
 if(preview)return {preview,p,base,sides,arcs,aux,squares,poly:[],second:[],segment:[],given:points(given),guided,example};
 const vec=(a,b)=>a.map((x,i)=>x-b[i]);
 const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0);
 function onPlane([a,b,c],x){
  const [u,v,w]=[b,c,x].map(y=>vec(p[y],p[a]));
  return Math.abs(dot(u.map((_,i)=>v[(i+1)%3]*w[(i+2)%3]-v[(i+2)%3]*w[(i+1)%3]),u))<1e-7;
 }
 const common=(a,b)=>sides.filter(f=>onPlane(f,a)&&onPlane(f,b)).map(f=>'('+f.slice(0,3).join('')+')');
 const edges=ring=>ring.map((a,i)=>[a,ring[(i+1)%ring.length]]);
 const trace=edges(poly).map(([a,b])=>a+b+' в '+common(a,b).join(' и ')).join(', ');
 const target=segment?points(segment):poly;
 function check(v){
  const a=v.split(',');
  return [target,target.slice().reverse()].some(row=>row.some((_,i)=>a.length===row.length&&a.every((x,j)=>x===row[(i+j)%row.length])));
 }
 const step={
  q:segment?'Отметьте на чертеже оба конца общей части построенных сечений.':'Постройте контур на чертеже. Выбирайте вершины по порядку, начиная с любой. Последняя сторона замкнётся сама.',
  pick:target.length,answer:target.join(','),check,
  hint:segment?'Проверьте, какие точки лежат сразу в обеих плоскостях.':'Начните с '+poly[0]+'. В плоскости '+common(poly[0],poly[1])[0]+' найдите следующую вершину. Внутренние точки сторон пропускайте.',
  error:v=>{
   if(segment)return 'Обе точки должны одновременно принадлежать двум окрашенным фигурам.';
   const invalid=edges(v.split(',')).find(([a,b])=>!common(a,b).length);
   if(invalid)return 'Для '+invalid.join('')+' нет общей грани. Сторона сечения целиком лежит в плоскости одной грани.';
   const extra=v.split(',').find(a=>!poly.includes(a));
   return extra?'Точка '+extra+' не является вершиной сечения. Проверьте выход секущей плоскости на рёбра.':'Проследите стороны вдоль границы, пропуская диагонали.';
  },
  after:segment?'Общий отрезок '+segment+' лежит в обеих плоскостях сечений.':'Контур '+poly.join('')+'. '+trace+'.'
 };
 return {p,base,sides,arcs,aux,squares,poly,second:points(second),segment:points(segment),given:points(given),guided,common,step,example,onPlane};
}

const teal='#00776b',blue='#265ab6',dark='#25445d',ochre='#b44f13';
// Fixed views per problem keep projected vertices apart when a construction is continued remotely.
const views={"1":[310,0,76,-42,73,-216],"2":[239,-16,76,-95,0,-179],"17":[310,0,76,-42,73,-216],"29":[239,-16,124,-95,0,-155],"43":[310,0,76,-42,73,-216],"54":[310,0,98,-42,73,-216],"68":[310,0,76,-42,73,-216],"69":[310,0,76,-42,73,-216],"70":[310,0,76,-42,73,-216],"73":[310,0,76,-42,73,-216],"76":[239,0,124,-66,16,-179],"80":[239,0,124,-66,16,-179],"84":[239,0,145,-81,16,-179],"85":[239,0,124,-66,16,-179],"86":[239,0,124,-66,16,-179],"101":[310,0,76,-42,73,-216],"102":[310,0,76,-42,73,-216],"103":[310,0,76,-42,73,-216],"104":[310,0,76,-42,73,-216],"105":[310,0,208,-90,210,-216],"106":[310,0,98,-66,73,-216],"107":[310,0,76,-42,73,-216],"109":[239,0,124,-66,16,-179],"110":[239,0,124,-66,16,-179],"113":[239,0,124,-66,16,-179],"114":[239,0,145,-81,16,-179],"115":[239,0,145,-81,16,-179],"131":[310,0,76,-42,73,-216],"167":[310,0,76,-42,73,-216],"175":[310,0,76,-42,73,-216],"191":[239,0,124,-66,16,-179],"221":[239,0,76,-66,16,-155],"223":[239,0,124,-66,16,-179],"224":[239,0,124,-66,16,-179],"226":[239,0,124,-66,16,-179],"231":[239,0,124,-66,16,-179],"233":[239,0,76,-66,16,-155],"235":[239,0,76,-66,16,-155],"263":[239,-16,124,-95,0,-179],"265":[310,0,76,-42,73,-216],"266":[239,-16,76,-81,-14,-155],"284":[310,0,76,-66,73,-216],"296":[239,0,76,-66,16,-155],"300":[310,0,76,-42,73,-216],"307":[239,-16,76,-81,-14,-155],"309":[239,-16,145,-95,-14,-179],"455":[239,0,124,-66,16,-179],"457":[239,0,76,-66,16,-155],"520":[239,0,124,-66,16,-179],"771":[310,0,76,-42,73,-216],"802":[239,0,76,-66,16,-155],"804":[310,0,76,-42,73,-216],"805":[239,-16,124,-95,0,-179],"п. 14 · 1а":[310,0,185,-90,167,-216],"п. 14 · 1б":[310,0,76,-42,73,-216],"п. 14 · 2":[310,0,76,-42,73,-216],"п. 14 · 3а":[239,0,76,-66,16,-179],"п. 14 · 3б":[239,0,124,-66,16,-179],"п. 14 · 3в":[239,-16,145,-66,0,-179],"72а":[310,0,76,-66,73,-216],"72б":[310,0,76,-42,73,-216],"74а":[310,0,76,-42,73,-216],"74б":[310,0,76,-42,73,-216],"75а":[310,0,76,-42,73,-216],"75б":[310,0,76,-42,73,-216],"79а":[239,0,124,-66,16,-179],"79б":[239,0,124,-66,16,-179],"82а":[239,-16,145,-66,-14,-179],"82б":[239,-16,145,-66,-14,-179],"82в":[239,-16,145,-66,-14,-179],"83а":[239,0,124,-66,16,-179],"83б":[239,-16,145,-66,-14,-179],"87а":[239,0,145,-81,16,-179],"87б":[239,0,145,-66,16,-179],"196а":[239,0,124,-66,16,-179],"196б":[239,0,124,-66,16,-179],"283а":[310,0,76,-90,73,-216],"283б":[310,0,155,-90,73,-216],"III.8":[239,0,76,-66,16,-155],"III.14":[239,0,76,-66,16,-155],"V.2":[239,0,76,-66,16,-155],"764а":[239,0,76,-66,16,-155],"764б":[239,0,76,-66,16,-155],"764г":[239,0,76,-66,16,-155],"ЕГЭ 8.15":[239,0,76,-66,16,-155],"ЕГЭ 14.17":[310,0,76,-42,73,-216],"Практ. 2":[310,0,76,-66,73,-216],"71а":[310,0,76,-42,73,-216],"71б":[310,0,98,-42,239,-216],"81а":[239,19,145,-66,16,-155],"81б":[239,19,76,-95,-14,-179]};
function paint(m,k,sel,ok,hint,last,code){
 const {base,p,arcs,squares,poly,second,segment,common,given}=m;
 if(m.preview)last=Infinity;
 const active=k===last,finished=active&&ok,level=k+Number(ok);
 const ref=base.length===4;
 const names=Object.keys(p);
 const [ax,ay,bx,by,cx,cy]=views[code];
 const raw=Object.fromEntries(names.map(v=>{
  const [x,y,z]=p[v];
  return [v,[ax*x+bx*y+cx*z,ay*x+by*y+cy*z]];
 }));
 const extent=i=>{const a=Object.values(raw).map(v=>v[i]);return [Math.min(...a),Math.max(...a)]};
 const [l,r]=extent(0),[u,d]=extent(1),scale=Math.min(363/(r-l),235/(d-u));
 const xy=Object.fromEntries(names.map(v=>[v,[220+(raw[v][0]-(l+r)/2)*scale,153+(raw[v][1]-(u+d)/2)*scale]]));
 const seen=new Set([...base,...given]);
 const show=(a,b)=>{seen.add(a);seen.add(b)};
 const line=([a,b],col=dark,width=2,dash='')=>{
  show(a,b);return '<path d="M'+xy[a]+'L'+xy[b]+'" fill="none" stroke="'+col+'" stroke-width="'+width+'" stroke-dasharray="'+dash+'"/>';
 };
 const lines=(s,...args)=>s?s.split(' ').map(pair=>line(points(pair),...args)).join(''):'';
 const face=(arr,color)=>'<polygon points="'+arr.map(v=>xy[v]).join(' ')+'" fill="'+color+'" fill-opacity=".14" stroke="'+color+'" stroke-width="3.3"/>';
 const marker=([a,b,c])=>{
  const [x,y]=xy[b];
  const unit=t=>{const dx=xy[t][0]-x,dy=xy[t][1]-y;return [dx,dy].map(i=>i*12/Math.hypot(dx,dy))};
  const [vx,vy]=unit(a),[wx,wy]=unit(c);
  return '<path d="M'+[x+vx,y+vy]+'l'+[wx,wy]+'l'+[-vx,-vy]+'" stroke="'+ochre+'" stroke-width="2.1" fill="none"/>';
 };
 let shape=arcs.map(([a,b])=>{
  const hidden=ref?[a,b].includes(base[2]):
   [a,b].includes(base[base.length===6?2:3]);
  return line([a,b],hidden?'#798fa1':dark,hidden?1.7:2.1,hidden?'6 5':'');
 }).join('');
 for(const [companions,threshold] of m.aux)if(level>=threshold)shape+=lines(companions,ochre,1.9,'6 4');
 if(!active&&level&&m.guided)shape+=lines(m.guided,teal,3.8);
 if(level>=last||active){
  names.forEach(v=>seen.add(v));
  if(!active||finished||second.length)shape+=face(poly,teal);
  if(second.length)shape+=face(second,blue);
  if(finished&&segment.length)shape+=line(segment,ochre,5);
  if(!active||finished||second.length)shape+=squares.map(t=>marker(points(t))).join('');
 }
 if(!finished&&active)for(let i=1;i<sel.length;i++)shape+=line([sel[i-1],sel[i]],ochre,4);
 const labels=[],distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
 const label=v=>{
  const pos=xy[v],size=v.length>1?14:9;
  let best=Infinity,anchor;
  for(const rad of [21,27,34])for(let i=0;i<16;i++){
   const a=i*Math.PI/8,loc=[pos[0]+Math.cos(a)*rad,pos[1]+Math.sin(a)*rad];
   if(loc[0]<size+2||loc[0]>438-size||loc[1]<12||loc[1]>296)continue;
   let cost=rad*.3-distance(loc,[220,153])*.1;
   for(const name of names)cost+=Math.max(0,20-distance(loc,xy[name]))*20;
   for(const [pt,span] of labels)if(Math.abs(loc[0]-pt[0])<span+size&&Math.abs(loc[1]-pt[1])<21)cost+=150;
   for(const [s,t] of arcs){
    const [x,y]=xy[s],[dx,dy]=[xy[t][0]-x,xy[t][1]-y];
    const r=Math.max(0,Math.min(1,((loc[0]-x)*dx+(loc[1]-y)*dy)/(dx*dx+dy*dy)));
    cost+=Math.max(0,9-distance(loc,[x+r*dx,y+r*dy]))*2;
   }
   if(cost<best){best=cost;anchor=loc}
  }
  labels.push([anchor,size]);return anchor;
 };
 const icons=[...seen].map(v=>{
  const [x,y]=xy[v],[tx,ty]=label(v);
  const picked=sel.includes(v),isBase=base.includes(v),color=picked?ochre:isBase?dark:blue;
  const attr=active&&!finished?' role="button" aria-pressed="'+picked+'" aria-label="Точка '+v+'" tabindex="0" data-pick="'+v+'"':'';
  return '<g'+attr+' fill="'+color+'"><circle cx="'+x+'" cy="'+y+'" r="14" fill="transparent"/>'+
    '<circle cx="'+x+'" cy="'+y+'" r="'+(picked?8:isBase?4.7:6)+'" stroke="white" stroke-width="1.7"/>'+
    '<text x="'+tx+'" y="'+(ty+6)+'" font-size="19" text-anchor="middle" stroke="white" stroke-width="4" paint-order="stroke" font-weight="650">'+v+'</text></g>';
 }).join('');
 const a=sel.at(-2),b=sel.at(-1),plane=a&&common(a,b).join(' и ');
 const prompt=finished?'Построение завершено':active?(sel.length?sel.join(' → ')+(a&&!segment.length?' · '+(plane?'в '+plane:'нет общей грани'):''):'Выберите точки на рисунке или буквы под ним'):(m.example?'Один из возможных чертежей':'Схема построения')+' · '+(level?'проследите линии':'найдите данные точки');
 const keys=active&&!finished?'<div class="pointkeys">'+names.map(v=>'<button type="button" data-pick="'+v+'" aria-pressed="'+sel.includes(v)+'">'+v+'</button>').join('')+'</div>':'';
 return '<svg viewBox="0 0 440 308" role="group" aria-label="Чертёж к заданию '+code+'" stroke-linecap="round" stroke-linejoin="round">'+shape+icons+'</svg><div class="figcap">'+prompt+'</div>'+keys;
}

// Separate planar diagrams use their own notation, never distances measured off a projection.
function profile(n,kind,mode){
 const path=(d,c=dark,attr='')=>'<path d="'+d+'" stroke="'+c+'" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" fill="none" '+attr+'/>';
 const shape=d=>path(d,teal,'style="fill:#ccece580"');
 const note=(x,y,t,c=dark)=>'<text text-anchor="middle" x="'+x+'" y="'+y+'" fill="'+c+'" font-size="18" font-family="Cambria Math, Georgia, serif">'+t+'</text>';
 const circ=(x,y,r,fill='none')=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+fill+'" stroke="'+dark+'" stroke-width="2.4"/>';
 const height=(x,y,dir=1)=>path('M'+x+' '+(y-12*dir)+'h12v'+12*dir,ochre);
 let body='',label='';
 const num=parseInt(n,10);
 if(n==='IV.10'||n==='IV.8'){
  body=circ(194,122,100)+path('M94 122H294L194 22Z',teal)+path('M185 31l9 9 9 -9',ochre)+note(76,127,'A')+note(312,127,'B')+note(212,21,'M');
  label='Прямой угол опирается на диаметр окружности сечения';
 }else if(n==='234'){
  body=shape('M90 204V36L250 204Z')+path('M170 120L90 196.19',blue)+height(90,204)+
    path('M161.72 111.31l-8.69 8.28 8.28 8.69',ochre)+note(90,24,'B')+note(270,211,'A')+note(73,222,'C')+note(69,189,'K')+note(193,114,'M');
  label='Основание · K лежит близко к C';
 }else if(n==='Практ. 8'||n==='Практ. 9'){
  const river=n==='Практ. 9';
  body=shape(river?'M42 70H346L316 168H72Z':'M42 168H346L270 70H118Z')+
   path('M194 70V168',blue)+height(194,168)+note(194,55,river?'20 м':'6 м')+note(194,192,river?'16 м':'12 м')+note(166,126,'2 м',blue);
  label=river?'Поперёк течения · поверхность воды сверху':'Насыпь · разрез поперёк рельсов';
 }else if(n==='280'||n==='294'){
  body=shape('M24 64H166V176H24Z')+height(24,176)+shape(n==='280'?'M230 176L297 60L364 176Z':'M213 64H366V176H213Z')+(n==='294'?height(213,176):'');
  label=n==='280'?'Сравните случаи смежных и противоположных граней':'У прямоугольников разные стороны · установите их длины';
 }else if(n==='779'||n==='808'){
  body=shape(n==='779'?'M65 193L108 96L172.5 47.5H215.5L280 96L323 193Z':'M65 193L124 47H264L323 193Z')+
    path(n==='779'?'M108 96H280':'M94.5 120H293.5',blue,'stroke-dasharray="6 4"')+note(194,219,'z = 0')+note(194,n==='779'?87:112,'z = H/2',blue);
  label=n==='779'?'В плоскости сечения · сравните ширину на трёх уровнях':'Следы трёх параллельных плоскостей на одной из боковых граней';
 }else if(n==='796'){
  body=circ(172,122,89)+path('M172 122H326L210.5 55.32Z',blue)+path('M204.5 65.71l10.39 6 6 -10.39',ochre)+note(159,132,'O')+note(344,130,'M')+note(211,43,'H');
  label='Схема в плоскости, перпендикулярной l · M — её общая точка с l';
 }else if(n==='417'){
  body=shape('M153 202L153 53L64 25V174Z')+shape('M153 202L153 53L318 33V182Z')+path('M153 127.5L64 99.5M153 127.5L318 107.5',blue)+note(151,38,'A')+note(153,222,'B');
  label='Серединная плоскость общего ребра';
 }else if(n==='467'||n==='468'){
  body=path('M54 26V199H330')+path('M54 199Q54 111 302 23',teal)+path(n==='467'?'M143.28 199V93.4':'M54 93.4H143.28',blue)+note(342,205,'x')+note(48,18,'y');
  label='До вращения · синим показан радиус диска сечения';
 }else if(n==='386'){
  body=path('M24 86L194 184.15L364 86')+circ(194,96.15,76.21)+path('M194 184.15V96.15L232.1 162.15',blue)+path('M222.1 167.92l-5.77 -10 10 -5.77',ochre)+note(178,95,'O');
  label='Поперёк ребра · радиус к точке касания';
 }else if(n==='425'||n==='427'||n==='435'||n==='543'){
  body=shape('M105 30H283V208H105Z')+height(105,208)+path('M194 30V208',blue)+circ(194,119,89)+note(179,126,'O');
  label='Пример сечения через центр · круг касается оснований';
 }else if(n==='418'){
  body=circ(147,122,91)+circ(239,122,91)+path('M147 122H239',blue)+path('M193 43.48V200.52',teal)+height(193,122)+note(125,130,'O₁')+note(259,130,'O₂');
  label='Через центры двух равных сфер · общий диаметр сечения';
 }else if(n==='264'||n==='428'||n==='433'||n==='434'||n==='547'||n==='548'||n==='552'||n==='553'){
  body=shape('M74 197H260V38Z')+height(260,197).replace('h12','h-12')+note(278,124,'h')+note(155,221,'проекция');
  label='Вспомогательный треугольник · высота пирамиды и проекция наклонной';
 }else if(n==='490'||n==='491'){
  body=shape('M90 193H312L215 43H90Z')+height(90,193)+note(72,119,'h');
  label='Вспомогательная плоскость · сравните отрезки в основаниях';
 }else if(kind==='sphere'||kind==='ball'||kind==='cyl'&&mode!=='axis'&&n!=='809'){
  if(n==='398'){
   body=circ(200,121,94)+path('M66 27H336',teal)+path('M200 27V121',blue)+height(200,27,-1)+note(184,75,'r')+note(200,141,'O');
   label='Вид сверху · касательная к основанию';
  }else if(n==='421'){
   body=circ(194,120,96,'#ccede7')+circ(194,120,61,'white')+path('M98 120H255',blue)+note(148,110,'R')+note(225,110,'r');
   label='Через общий центр · кольцо';
  }else if(n==='389'||n==='415'){
   body=circ(194,120,96,'#ccede7')+path('M98 120H290',blue)+note(194,144,'O')+note(242,111,'R');
   label=n==='389'?'Сечение через центр шара':'В плоскости треугольника · гипотенуза проходит через центр описанной окружности';
  }else{
   const proof=n==='372',chord=kind==='cyl'||num>=372&&num<=374;
   body=circ(194,122,100)+path('M114 62H274',teal)+path('M194 62V122L274 62',blue)+
    (proof?'':height(194,62,-1))+note(94,59,'A')+note(291,59,'B')+note(194,145,'O')+
    note(181,98,'d',blue)+note(194,51,'H')+note(243,113,'R',blue)+note(240,51,chord?'½ AB':'r',teal);
   label=kind==='cyl'?'Основание · хорда AB на расстоянии d от центра':chord?'Плоскость центра и хорды · H на AB':'Через центр шара и диаметр сечения · R у шара, r у сечения';
  }
 }else if(kind==='cyl'&&mode==='axis'){
  body=shape('M85 34H303V201H85Z')+path('M194 34V201',blue,'stroke-dasharray="6 5"')+
   height(85,201)+note(64,127,'h')+note(194,224,'2r')+note(209,112,'ось',blue);
  if(num>=320&&num<=325)body+=path('M85 201L303 34',ochre);
  label='Осевой разрез · диаметр и высота';
 }else if(kind==='cone'||kind==='frustum'||kind==='pyr'&&(mode==='parallel'||n==='493'||n==='429')){
  const parallel=mode==='parallel',trunc=n==='429'||kind==='frustum'||n==='493'||n==='537';
  body=shape(trunc?'M138 47H250L333 198H55Z':'M194 24L333 198H55Z')+
   path('M194 '+(trunc?47:24)+'V198',blue)+height(194,198)+note(176,143,kind==='cone'&&mode!=='axis'&&!parallel?'m':'h',blue)+
   (trunc?note(194,36,kind==='pyr'?'b':'2r')+path('M250 47V198',blue)+height(250,198):'')+
   note(194,222,kind==='pyr'?'a':trunc?'2R':parallel||mode==='axis'?'2r':'хорда');
  if(n==='356')body+=path('M159.25 67.5H228.75',ochre);
  if(parallel&&!trunc)body+=path('M124.5 111H263.5',ochre)+height(194,111);
  if(n==='537')body+=path('M96.5 122.5H291.5',ochre);
  label=trunc?'Разрез через высоту · трапеция':parallel?'Параллельные следы · подобие треугольников':mode==='axis'?'Через ось конуса · h перпендикулярна диаметру':'Через вершину и хорду · m обозначает высоту треугольника сечения';
 }else if(n==='466'||n==='809'){
  body=shape('M115 33H277V195H115Z')+height(115,195)+note(196,220,n==='466'?'1/x':'сторона квадрата');
  label='Поперечный разрез · квадрат';
 }else if(['236','237','238','475','476','526','527','528'].includes(n)){
  body=shape('M48 193L117 51H340L271 193Z')+path('M117 51V193',blue)+height(117,193)+note(98,130,'s')+note(199,216,'l');
  label='Боковая грань · l — ребро, s — сторона перпендикулярного сечения';
 }else if(n==='Вопрос 16а'||n==='Вопрос 16б'||n==='774'){
  body=['M77 72L127 164H27Z','M147 73H245V164H147Z','M285 75H336L363 120L336 165H285L258 120Z'].slice(0,n==='Вопрос 16а'?2:3).map(shape).join('');
  label='Примеры для проверки · какие фигуры можно получить?';
 }
 return body?'<svg viewBox="0 0 388 244" role="img" aria-label="'+label+'">'+body+'</svg><div class="figcap">Опорная схема · '+label+'</div>':'';
}
add("п. 14 · 1а", "tetra", "След на продолжении ребра", "В тетраэдре DABC точка M делит AB пополам, DN = DB/3, DP = 2DC/3, N ∈ DB, P ∈ DC. Постройте сечение плоскостью MNP.", [
  ["Какие отрезки уже можно провести на гранях?", "MN в (ABD), NP в (BCD)", "MN в (ABC), NP в (ACD)", "Найдите общую грань каждой пары рёбер.", "AB и BD лежат в (ABD), а BD и CD в (BCD). Обе точки каждого отрезка принадлежат сечению."],
  ["Как получить вторую общую точку плоскостей MNP и ABC?", "В (BCD) продлить NP и BC до встречи в E", "В (BCD) продлить NP до встречи с AB", "У основания и грани BCD есть общее ребро.", "DN/DB ≠ DP/DC, поэтому NP не параллельна BC. Точка E лежит на прямой BC за C."],
  ["Как закончить построение?", "В (ABC) найти Q = ME ∩ AC, в (ACD) соединить Q и P", "В (ABC) соединить M с P и взять Q на BC", "M и E определяют прямую пересечения плоскостей.", "На грани ABC остаётся часть MQ прямой ME. Отрезок QP замыкает четырёхугольник MNPQ."]
]);
add("п. 14 · 1б", "tetra", "Когда следы параллельны", "В тетраэдре DABC точки M, N и P делят пополам AB, BD и CD соответственно. Постройте сечение MNP, не используя продолжений.", [
  ["После построения MN в (ABD) и NP в (BCD) как расположены NP и BC?", "NP ∥ BC", "NP пересекает BC за C", "Проверьте положение N и P в треугольнике DBC.", "В (BCD) отрезок NP соединяет середины двух сторон и параллелен третьей."],
  ["Какой след проведём в (ABC)?", "Через M прямую MQ ∥ BC до AC", "Через M прямую MQ ∥ AC до BC", "Секущая плоскость содержит NP, параллельную (ABC).", "След в (ABC) параллелен NP. Поэтому Q делит AC пополам."],
  ["Где проходит четвёртая сторона?", "QP в (ACD)", "QP в (BCD)", "Назовите грань, которой принадлежат AC и CD.", "QP — средняя линия треугольника ACD. Получен параллелограмм MNPQ."]
]);
add("п. 14 · 2", "tetra", "Через точку грани", "В тетраэдре DABC дана внутренняя точка M грани ABD. Проведите через неё сечение, параллельное основанию ABC.", [
  ["Как задать первый отрезок сечения?", "В (ABD) провести через M прямую PQ ∥ AB от DA до DB", "В (ABD) провести через M прямую PQ ∥ AC", "Посмотрите, по какой прямой грани ABD и ABC пересекаются.", "Плоскость ABD пересекает две параллельные плоскости по параллельным прямым AB и PQ."],
  ["Где построить третью вершину R?", "В (ACD) провести из P прямую ∥ AC до DC", "В (ACD) провести из P прямую ∥ AB до DC", "У грани ACD с основанием общая сторона AC.", "В (ACD) получаем PR ∥ AC. В (BCD) соединяем Q с R, причём QR ∥ BC. Сечение — треугольник PQR."]
]);
add("п. 14 · 3а", "cube", "Отсекаем вершину", "В параллелепипеде UVWXU₁V₁W₁X₁ точки A, B и C — середины UU₁, UX и UV. Постройте сечение ABC.", [
  ["Какие стороны выходят из A?", "AB в (UXX₁), AC в (UVV₁)", "AB в (UVV₁), AC в (UXX₁)", "Ребро UX лежит в одной грани с UU₁, а UV — в другой.", "Три заданных ребра выходят из U. Каждая пара принадлежит своей грани."],
  ["Где замкнуть сечение?", "Отрезком BC в (UVX)", "Отрезком BC в (U₁V₁X₁)", "B и C лежат на двух рёбрах нижней грани.", "Отрезки AB, BC и CA образуют треугольник. Плоскость отделила вершину U."]
]);
add("п. 14 · 3б", "cube", "Пять пересечённых граней", "В параллелепипеде UVWXU₁V₁W₁X₁ отметьте A на UU₁, B на XX₁ и C на WW₁. UA = UU₁/3, XB = 5XX₁/6, WC = WW₁/3. Постройте сечение ABC.", [
  ["На каких гранях видны первые две стороны?", "AB в (UXX₁), BC в (XWW₁)", "AB в (UVV₁), BC в (VWW₁)", "Назовите грани, содержащие XX₁.", "Точки на соседних боковых рёбрах задают отрезок в соответствующей грани."],
  ["Как построить две следующие стороны?", "В (UVV₁) провести AE ∥ BC до UV, в (VWW₁) провести CD ∥ AB до VW", "В (UVV₁) провести AE ∥ AB, в (VWW₁) провести CD ∥ BC", "Сопоставьте каждую грань с противоположной.", "Плоскости UVV₁ и XWW₁ параллельны. Аналогично параллельны UXX₁ и VWW₁. Поэтому параллельны соответствующие следы."],
  ["Какой отрезок завершает контур?", "DE в (UVX)", "AC в (UVX)", "Новые точки лежат на рёбрах UV и VW.", "Отрезок DE находится на нижнем основании. Сечение — пятиугольник ABCDE."]
]);
add("п. 14 · 3в", "cube", "Шесть сторон и выносная точка", "В параллелепипеде UVWXU₁V₁W₁X₁ точки A, B, C — середины UU₁, U₁X₁, X₁W₁. Проведите AB в (UXX₁) и BC в (U₁V₁X₁). Достройте сечение.", [
  ["Как найти точку T следа на нижнем основании?", "В (UXX₁) пересечь прямые AB и UX", "В (UXX₁) пересечь прямые AB и VW", "Продлите нижнее ребро той грани, где проведена AB.", "Прямые AB и UX пересекаются за U. Точка T принадлежит плоскости основания и секущей плоскости."],
  ["Как найти E на VW и F на UV?", "В (UVX) через T провести EF ∥ BC", "В (UVX) через T провести EF ∥ AB", "Верхняя и нижняя грани параллельны.", "Следы одной плоскости на параллельных основаниях параллельны. Стороной сечения служит только часть EF этой прямой."],
  ["Как найти последнюю вершину D?", "В (VWW₁) провести ED ∥ AB до WW₁", "В (VWW₁) провести ED ∥ BC до WW₁", "Противоположная грань содержит AB.", "Замыкаем контур отрезком CD в (XWW₁) и отрезком AF в (UVV₁). Получен шестиугольник ABCDEF."]
]);
add("72а", "tetra", "Середина бокового ребра", "В тетраэдре DABC точка M — середина AD. Постройте через M сечение, параллельное плоскости ABC.", [
  ["Как найти вершину N на DB?", "В (ABD) провести MN ∥ AB", "В (ABD) провести MN ∥ AD", "Вспомните теорему о прямой через середину стороны треугольника.", "След параллелен AB, поэтому N — середина DB."],
  ["Как достроить сечение?", "В (ACD) провести MP ∥ AC до DC, в (BCD) соединить P и N", "В (ACD) провести MP ∥ AD до DC, в (ABC) соединить P и N", "M принадлежит AD, значит, вторая доступная грань — ACD.", "Точка P делит DC пополам. Все три отрезка — средние линии боковых граней. Сечение MNP параллельно ABC."]
]);
add("72б", "tetra", "Сечение через внутреннюю точку", "В тетраэдре DABC точка M расположена внутри грани ABD. Постройте через M плоскость сечения, параллельную ABC. Проверьте, будет ли M вершиной.", [
  ["Как провести сторону, содержащую M?", "В (ABD) провести PQ через M параллельно AB, P ∈ DA, Q ∈ DB", "В (ABD) соединить M и D, взять основанием MD", "След на ABD должен иметь направление общей прямой с основанием.", "Точка M лежит между P и Q. Вершины сечения находятся на рёбрах."],
  ["Какие два отрезка нужны ещё?", "QR ∥ BC в (BCD) до DC и RP в (ACD)", "QR ∥ CD в (BCD) до DC и RP в (ABC)", "Из Q перейдите к грани с рёбрами DB и DC.", "В (ACD) отрезок RP параллелен AC. Плоскость PQR параллельна ABC по двум парам пересекающихся прямых."]
]);
add("73", "tetra", "Периметр по двум рёбрам", "В тетраэдре ABCD середины AB, BC и CD обозначены M, N и P. Известно, что AC = 10 см и BD = 12 см. Покажите, что сечение MNP проходит через середину K ребра AD. Найдите периметр.", [
  ["Что известно о сторонах MN и NP?", "В (ABC) MN ∥ AC, MN = 5 см. В (BCD) NP ∥ BD, NP = 6 см", "В (ABC) MN = 10 см. В (BCD) NP = 12 см", "Оба отрезка соединяют середины сторон треугольника.", "Средняя линия параллельна третьей стороне и вдвое короче неё."],
  ["Почему K принадлежит плоскости MNP?", "В (ACD) PK ∥ AC, значит PK ∥ MN", "В (ACD) PK ∥ CD, значит PK ∥ NP", "У треугольников ABC и ACD общая сторона AC.", "Прямая через P, параллельная MN, лежит в (MNP). Она проходит через середину AD. В (ABD) получаем MK ∥ BD."],
  ["Каков периметр MNPK?", "22 см", "11 см", "Противоположные стороны попарно равны.", "MNPK — параллелограмм. Периметр равен 2 · (5 + 6) = 22 см."]
]);
add("74а", "tetra", "Сечение через центр тяжести", "В тетраэдре DABC медианы грани BCD встречаются в G. Сечение через G параллельно ABC. Объясните, почему оно подобно основанию.", [
  ["Как найти две вершины на грани BCD?", "В (BCD) через G провести NP ∥ BC до DB и DC", "В (BCD) через G провести NP ∥ DB до DB и DC", "Найдите общее ребро грани и основания.", "Третья плоскость BCD пересекает параллельные плоскости по параллельным прямым."],
  ["Как получить подобие основанию?", "В (ABD) провести NM ∥ AB до DA, в (ACD) провести MP ∥ AC", "В (ABD) провести NM ∥ AD, в (ACD) провести MP ∥ CD", "Сравните направления соответствующих сторон.", "Все три стороны MNP параллельны соответствующим сторонам ABC. Соответствующие углы равны, значит треугольники подобны."]
]);
add("74б", "tetra", "Как меняется площадь", "В тетраэдре DABC сечение MNP параллельно ABC, M ∈ DA, N ∈ DB, P ∈ DC. Отрезок NP проходит через точку G пересечения медиан BCD. Найдите S(MNP)/S(ABC).", [
  ["Пусть H — середина BC. Каков коэффициент подобия сечения основанию?", "DG/DH = 2/3", "GH/DH = 1/3", "В (BCD) проведите медиану DH и считайте расстояние от вершины D.", "G делит медиану в отношении 2 к 1 от вершины. Из NP ∥ BC следует NP/BC = DG/DH."],
  ["Чему равно отношение площадей?", "4/9", "2/3", "Длины и площади меняются по разным законам.", "Отношение площадей подобных треугольников равно квадрату коэффициента подобия. Получаем (2/3)² = 4/9."]
]);
add("75а", "tetra", "Через ребро и середину", "В тетраэдре KLMN точка A делит ребро MN пополам. Постройте сечение, содержащее KL и точку A.", [
  ["Где провести отрезок KA?", "В (KMN)", "В (KLM)", "Укажите грань, содержащую K и всё ребро MN.", "Обе точки K и A лежат в плоскости KMN и в секущей плоскости."],
  ["Как замкнуть контур?", "Провести LA в (LMN), оставить ребро KL", "Провести LA в (KLM), добавить точку N", "Для точки L выберите вторую грань с ребром MN.", "Отрезки KA и LA с общим ребром граней KLM и KLN образуют треугольник KLA."]
]);
add("75б", "tetra", "Подобие внутри тетраэдра", "В тетраэдре KLMN точка A — середина MN, а E, O и F — середины LM, MA и MK соответственно. Докажите, что плоскости EOF и LKA параллельны. Известно S(LKA) = 24 см². Найдите S(EOF).", [
  ["Какие средние линии докажут параллельность?", "В (LMA) EO ∥ LA, в (KMA) OF ∥ AK", "В (LMA) EO ∥ LM, в (KMA) OF ∥ MK", "Рассмотрите треугольники с общей стороной MA.", "Пересекающиеся в O прямые EO и OF параллельны двум пересекающимся в A прямым LA и AK."],
  ["Чему равна площадь треугольника EOF?", "6 см²", "12 см²", "EO/LA = 1/2. Возведите это отношение в квадрат.", "Центр подобия — M. При коэффициенте 1/2 площадь равна 24 · (1/2)² = 6 см²."]
]);
add("79а", "cube", "Наклонный параллелограмм", "Дан параллелепипед ABCDA₁B₁C₁D₁. Постройте сечение плоскостью ABC₁. Установите вид получившегося четырёхугольника.", [
  ["Даны AB в (ABC) и BC₁ в (BCC₁). Как найти четвёртую вершину?", "В (A₁B₁C₁) провести через C₁ прямую ∥ AB до D₁", "В (A₁B₁C₁) провести через C₁ прямую ∥ BC до B₁", "Сравните направления следов на двух основаниях.", "След по нижней грани — AB, значит верхняя грань даёт C₁D₁."],
  ["Почему ABC₁D₁ — параллелограмм?", "AD₁ в (ADD₁) параллельна BC₁ в (BCC₁), AB ∥ C₁D₁", "AD₁ в (ADD₁) перпендикулярна AB при любом параллелепипеде", "Проделайте то же для двух боковых граней.", "Противоположные грани параллельны, поэтому в сечении получились две пары параллельных сторон."]
]);
add("79б", "cube", "Диагональная плоскость", "Дан параллелепипед ABCDA₁B₁C₁D₁. Постройте сечение плоскостью ACC₁ и докажите, что его стороны попарно параллельны.", [
  ["Как продолжить AC в (ABC) и CC₁?", "В (A₁B₁C₁) через C₁ провести C₁A₁ ∥ CA", "В (A₁B₁C₁) через C₁ провести C₁B₁ ∥ CA", "Диагонали оснований с соответствующими концами параллельны.", "Секущая плоскость пересекает параллельные основания по AC и A₁C₁."],
  ["Какую сторону осталось добавить?", "AA₁, она параллельна CC₁", "AB₁, она параллельна CC₁", "Проверьте, каким ребром соединены A и A₁.", "Ребро AA₁ лежит на гранях ABB₁A₁ и ADD₁A₁. Две пары параллельных сторон дают параллелограмм ACC₁A₁."]
]);
add("80", "cube", "Общий отрезок двух сечений", "Дан параллелепипед ABCDA₁B₁C₁D₁. Постройте сечения ABC₁ и DCB₁. Определите концы их общего отрезка.", [
  ["Какие многоугольники получатся?", "ABC₁D₁ и DCB₁A₁", "ABC₁A₁ и DCB₁D₁", "Верхние стороны параллельны AB и DC.", "В (A₁B₁C₁) получаем C₁D₁ и B₁A₁. На боковых гранях достраиваем диагонали."],
  ["Как найти конец X на грани ADD₁A₁?", "В (ADD₁) взять X = AD₁ ∩ DA₁", "В (ADD₁) взять X = AD ∩ A₁D₁", "Пересеките стороны разных сечений, лежащие на одной грани.", "Диагонали параллелограмма пересекаются в центре, значит X — центр этой грани."],
  ["Где второй конец Y?", "В (BCC₁) в точке BC₁ ∩ CB₁", "В (BCC₁) в точке BB₁ ∩ CC₁", "Сравните противоположные грани.", "Точка Y — центр грани BCC₁B₁. Отрезок XY лежит в обоих сечениях и параллелен AB."]
]);
add("82а", "cube", "Параллельно основанию", "Дан параллелепипед ABCDA₁B₁C₁D₁. Внутри грани ABB₁A₁ отмечена M. Постройте через неё сечение, параллельное ABCD.", [
  ["Как провести первый след?", "В (ABB₁) через M провести PQ ∥ AB от AA₁ до BB₁", "В (ABB₁) через M провести PQ ∥ AA₁ от AB до A₁B₁", "Основание пересекает данную грань по AB.", "Плоскость ABB₁ пересекает параллельные плоскости по AB и PQ."],
  ["Как достроить остальные стороны?", "QR ∥ BC в (BCC₁) до CC₁, PS ∥ AD в (ADD₁) до DD₁", "QR ∥ BB₁ в (BCC₁), PS ∥ AA₁ в (ADD₁)", "На каждой боковой грани используйте направление её нижнего ребра.", "В (CDD₁) соединяем R и S. Сечение PQRS — параллелограмм, равный основанию."]
]);
add("82б", "cube", "Параллельно боковой грани", "Дан параллелепипед ABCDA₁B₁C₁D₁. M лежит внутри грани ABB₁A₁. Постройте через M сечение, параллельное BCC₁B₁.", [
  ["Как найти P на AB и Q на A₁B₁?", "В (ABB₁) провести PQ через M параллельно BB₁", "В (ABB₁) провести PQ через M параллельно AB", "Грань BCC₁B₁ встречается с ABB₁A₁ по BB₁.", "След пересекает противоположные рёбра AB и A₁B₁."],
  ["Как найти две вершины напротив?", "В (ABC) провести PS ∥ BC до CD, в (A₁B₁C₁) провести QR ∥ B₁C₁ до C₁D₁", "В (ABC) провести PS ∥ BD, в (A₁B₁C₁) провести QR ∥ B₁D₁", "Параллельная сечению грань содержит ребро BC.", "В (CDD₁) отрезок RS параллелен PQ. Получен параллелограмм PQRS."]
]);
add("82в", "cube", "Параллельно диагональному сечению", "Дан параллелепипед ABCDA₁B₁C₁D₁. M лежит внутри грани ABB₁A₁. Требуется сечение через M, параллельное BDD₁.", [
  ["Что даёт пересечение плоскостей BDD₁ и ABB₁?", "Прямую BB₁, поэтому в (ABB₁) через M проводим PQ ∥ BB₁", "Прямую AB, поэтому через M проводим PQ ∥ AB", "Через B в плоскости BDD₁ проходит прямая, параллельная DD₁.", "Отмечаем P на AB и Q на A₁B₁. Получен след секущей плоскости на первой грани."],
  ["На какие рёбра придут следы оснований?", "В (ABC) PS ∥ BD до AD, в (A₁B₁C₁) QR ∥ B₁D₁ до A₁D₁", "В (ABC) PS ∥ AC до BC, в (A₁B₁C₁) QR ∥ A₁C₁ до B₁C₁", "Найдите след заданной плоскости на нижнем основании.", "Прямая BD задаёт направление обоих следов. В (ADD₁) соединяем R и S. Получен параллелограмм PQRS."]
]);
add("83а", "cube", "Ребро и центр грани", "Дан параллелепипед ABCDA₁B₁C₁D₁. O — точка встречи диагоналей грани ADD₁A₁. Найдите сечение, содержащее O и ребро CC₁.", [
  ["Как провести след через O?", "В (ADD₁) провести PQ ∥ CC₁ от AD до A₁D₁", "В (ADD₁) провести PQ ∥ AD от AA₁ до DD₁", "Грань BCC₁B₁ параллельна ADD₁A₁ и содержит CC₁.", "Прямая через O параллельно боковой стороне параллелограмма делит AD и A₁D₁ пополам в P и Q."],
  ["Где замкнуть сечение?", "PC в (ABC) и QC₁ в (A₁B₁C₁)", "PC₁ в (ABC) и QC в (A₁B₁C₁)", "Соедините точки, лежащие в одном основании.", "Следы на основаниях параллельны, а PQ ∥ CC₁. Сечение — параллелограмм PCC₁Q."]
]);
add("83б", "cube", "Центр основания и наклонная плоскость", "Дан параллелепипед ABCDA₁B₁C₁D₁. O — центр грани ABCD. Проведите через O сечение, параллельное AB₁C₁.", [
  ["Как найти след нужного направления в (ABC)?", "Через O провести PQ ∥ AD от AB до CD", "Через O провести PQ ∥ AB от AD до BC", "В (AB₁C₁) есть прямая B₁C₁ ∥ AD и точка A.", "Плоскость AB₁C₁ содержит AD. Параллельный след через O соединяет середины P и Q рёбер AB и CD."],
  ["Куда ведут боковые стороны?", "В (ABB₁) провести PS ∥ AB₁ до BB₁, в (DCC₁) провести QR ∥ DC₁ до CC₁", "В (ABB₁) и (DCC₁) провести через P и Q прямые ∥ AA₁ до верхнего основания", "Посмотрите, по каким диагоналям заданная плоскость пересекает эти грани.", "S и R — середины BB₁ и CC₁. В (BCC₁) соединяем S и R, получаем параллелограмм PQRS."]
]);
add("84", "cube", "Трапеция с диагональю основания", "Дан параллелепипед ABCDA₁B₁C₁D₁. M — середина CD. Постройте сечение через B₁, D₁ и M. Объясните, почему оно является трапецией.", [
  ["Как построить нижнюю сторону, если B₁D₁ уже проведена в (A₁B₁C₁)?", "В (ABC) провести MN ∥ B₁D₁ до BC", "В (ABC) провести MN ∥ A₁C₁ до AD", "Следы в параллельных основаниях имеют одно направление.", "В треугольнике BCD отрезок MN параллелен BD, поэтому N — середина BC."],
  ["Как проверить вид B₁D₁MN?", "В (CDD₁) провести MD₁, в (BCC₁) провести NB₁. MN = B₁D₁/2", "Провести те же стороны и принять MN = B₁D₁", "Сравните среднюю линию треугольника с третьей стороной.", "Основания параллельны и различны по длине. Вторая пара сторон не может быть параллельной, значит это трапеция."]
]);
add("85", "cube", "Как найти недостающую вершину", "Дан параллелепипед ABCDA₁B₁C₁D₁. K и L делят AA₁ и CC₁ пополам. Постройте сечение BKL и докажите, что оно имеет вид параллелограмма.", [
  ["Какие две стороны уже заданы на гранях?", "BK в (ABB₁) и BL в (BCC₁)", "KL в (ABC) и BL в (ABB₁)", "Найдите две грани, содержащие B.", "Отрезок KL проходит внутри тела. На гранях можно сразу провести BK и BL."],
  ["Куда придёт прямая через K, параллельная BL, в (ADD₁)?", "В D₁", "В середину DD₁", "От B к L проходим вдоль BC и поднимаемся на половину CC₁. Повторите это из K.", "От K вдоль AD и далее на половину DD₁ получаем D₁. Следовательно, KD₁ ∥ BL."],
  ["Как замкнуть сечение?", "Провести LD₁ в (CDD₁), LD₁ ∥ BK", "Провести LD₁ в (BCC₁), LD₁ ∥ BL", "Грань CDD₁C₁ противоположна ABB₁A₁.", "В BKD₁L обе пары противоположных сторон параллельны, значит это параллелограмм."]
]);
add("86", "cube", "Диагональ основания и направление BD₁", "Дан параллелепипед ABCDA₁B₁C₁D₁. Через AC проведите плоскость, параллельную BD₁. Докажите, что сечение равнобедренное, если ABCD — ромб, а ∠ABB₁ и ∠CBB₁ прямые.", [
  ["Пусть O = AC ∩ BD в (ABC). Где провести параллель к BD₁?", "В (BDD₁) провести OK ∥ BD₁ до DD₁", "В (ABC) провести OK ∥ BD₁ до AD", "O лежит на диагонали BD. Найдите плоскость, содержащую BD и BD₁.", "В треугольнике DBD₁ точка O — середина DB. Поэтому K делит DD₁ пополам."],
  ["Какие стороны замыкают сечение с AC?", "AK в (ADD₁) и CK в (CDD₁)", "AK в (ABB₁) и CK в (BCC₁)", "Обе нужные грани содержат DD₁.", "Получен треугольник ACK. Его отрезок OK параллелен BD₁."],
  ["Почему при дополнительных условиях AK = CK?", "AD = CD, DK ⟂ (ABC), у прямоугольных ADK и CDK равны катеты", "В любом ромбе AC = BD и потому AK = CK", "BB₁ перпендикулярна двум пересекающимся прямым в основании, а DD₁ ∥ BB₁.", "Поскольку основание — ромб, AD = CD. Прямоугольные треугольники с общим катетом DK равны."]
]);
add("87а", "cube", "Точки на трёх рёбрах", "Дан параллелепипед ABCDA₁B₁C₁D₁. M ∈ BB₁, N ∈ AA₁, K ∈ AD. Для этой модели BM = 3BB₁/4, AN = AA₁/4, K — середина AD. Постройте сечение MNK.", [
  ["Какие стороны доступны сразу?", "MN в (ABB₁), NK в (ADD₁)", "MK в (ABC), NK в (ABB₁)", "Определите общие грани соседних рёбер.", "Две стороны можно провести по аксиоме о прямой через две точки плоскости."],
  ["Как найти P на CC₁?", "В (BCC₁) провести MP ∥ NK", "В (BCC₁) провести MP ∥ MN", "Какая грань параллельна BCC₁B₁?", "При переходе на половину AD высота уменьшается на четверть бокового ребра. За всю BC она уменьшится на половину. Значит CP = CC₁/4."],
  ["Как завершить построение?", "В (CDD₁) провести PQ ∥ MN до CD, в (ABC) соединить Q и K", "В (CDD₁) провести PQ ∥ NK до CD, в (ABC) соединить Q и K", "Задняя и передняя грани параллельны.", "Прямая через P параллельно MN пересекает CD в середине Q. Получается пятиугольник MNKQP."],
  ["Если сдвинуть M к B и прямая через M параллельно NK встретит BC в точке L, как завершить построение?", "В (ABC) провести KL", "В (ABC) продолжать искать Q на CD", "Проверьте, какие две точки теперь лежат на нижнем основании.", "В этом случае ML в (BCC₁) и KL в (ABC) замыкают четырёхугольник MNKL. Вид сечения зависит от положения точек."]
]);
add("87б", "cube", "След через продолжение основания", "Дан параллелепипед ABCDA₁B₁C₁D₁. M ∈ CC₁, N ∈ AD, K ∈ BB₁. Для этой модели CM = 3CC₁/4, BK = BB₁/4, N — середина AD. Постройте сечение MNK.", [
  ["Как найти вторую точку следа на основании?", "В (BCC₁) продлить MK и CB до встречи в T за B", "В (ABC) продлить KM и AD до встречи за A", "Плоскости BCC₁ и ABC пересекаются по BC.", "Прямая MK при движении от M к K спускается. Точка T лежит на продолжении CB за B."],
  ["Как найти P на AB?", "В (ABC) провести NT до встречи с AB", "В (ABC) из N провести параллель к MK", "Точки N и T принадлежат и основанию, и плоскости MNK.", "Прямая NT определяет след, внутри основания лежит NP. Точка P делит AB пополам."],
  ["Как получить пятую вершину и замкнуть сечение?", "В (ADD₁) провести NQ ∥ KM до DD₁, в (CDD₁) соединить Q и M, в (ABB₁) соединить K и P", "В (ADD₁) провести NQ ∥ KP до DD₁, в (CDD₁) соединить Q и M", "Сравните следы в (ADD₁) и (BCC₁).", "DQ = DD₁/4. Получен пятиугольник MKPNQ. Вспомогательная точка T лежит вне тела."],
  ["Как изменится построение, если сдвинуть M так, чтобы MK ∥ BC?", "Через N в (ABC) провести AD, параллельную MK", "Оставить T на продолжении BC за B", "Сравните направления AD и BC. Точка N уже находится на AD.", "В этом случае секущая плоскость содержит всё ребро AD. В (ABB₁) проводим AK, в (CDD₁) — DM. Сечение — четырёхугольник AKMD."]
]);
add("Вопрос 16а", "tetra", "Сколько сторон у сечения тетраэдра", "Рассмотрите все плоскости, разбивающие тетраэдр на две части. Какие многоугольники можно получить?", [
  ["Какое ограничение даёт число граней?", "У сечения не более четырёх сторон", "У сечения может быть шесть сторон, по числу рёбер", "Внутри одной грани след прямолинеен.", "Каждая грань может дать не более одной стороны сечения."],
  ["Какие случаи осуществимы?", "Треугольник и четырёхугольник", "Только треугольник", "Сравните плоскость через три ребра одной вершины и плоскость через середины четырёх рёбер по замкнутому контуру.", "В ABCD середины AB, AC, AD дают треугольник, а середины AB, BC, CD, DA — параллелограмм."]
]);
add("Вопрос 16б", "cube", "Сколько сторон у сечения параллелепипеда", "Какие числа сторон возможны у сечения параллелепипеда плоскостью, разделяющей его на две части?", [
  ["Сколько сторон возможно самое большее?", "6", "12", "Считайте грани, каждая может дать только один отрезок.", "У параллелепипеда шесть граней. Каждая пересекается с секущей плоскостью не более чем по одному отрезку."],
  ["Какие значения действительно достижимы?", "3, 4, 5 и 6", "Только 4 и 6", "Плоскость может отсечь одну вершину или пройти мимо одной грани.", "Три ребра у вершины дают треугольник, сечение параллельно основанию — четырёхугольник. В примерах 3б и 3в получаются пятиугольник и шестиугольник."]
]);
add("102", "tetra", "Три стороны и площадь", "В тетраэдре DABC M и N — середины AB и AC. Докажите, что (DMN) параллельна BC. Затем считайте все рёбра равными 20 см и найдите периметр и площадь сечения.", [
  ["Почему BC ∥ (DMN)?", "В (ABC) MN ∥ BC, а общая прямая (ABC) и (DMN) — MN", "В (ABC) MN ⟂ BC, поэтому BC ∥ (DMN)", "Вспомните свойство средней линии треугольника ABC.", "BC не пересекает MN и не может иметь других общих точек с плоскостью сечения. Проведите DM в (ABD), DN в (ACD)."],
  ["Все рёбра равны 20 см. Каков периметр DMN?", "10 + 20√3 см", "30 см", "DM и DN — медианы равносторонних треугольников, MN — средняя линия.", "MN = 10 см. По теореме Пифагора DM = DN = √(20² − 10²) = 10√3 см."],
  ["Чему равна площадь DMN?", "25√11 см²", "50√3 см²", "В (DMN) опустите из D высоту к середине MN.", "Высота сечения равна √((10√3)² − 5²) = 5√11 см. Площадь равна 10 · 5√11/2 = 25√11 см²."]
]);
add("103", "tetra", "Рёбра в одном отношении", "В тетраэдре DABC точки M, N, P делят DA, DB, DC так, что DM/MA = DN/NB = DP/PC. Докажите (MNP) ∥ (ABC). Найдите S(MNP), если DM/MA = 2 и S(ABC) = 10 см².", [
  ["Какие направления доказывают параллельность?", "В (ABD) MN ∥ AB, в (ACD) MP ∥ AC", "В (ABD) MN ∥ AD, в (ACD) MP ∥ CD", "Замените отношения частей отношениями к целым сторонам.", "DM/DA = DN/DB = DP/DC. По обратной теореме о пропорциональных отрезках получаем две пары параллельных пересекающихся прямых."],
  ["При DM/MA = 2 чему равно MN/AB?", "2/3", "2", "Разделите DM на сумму DM и MA.", "Из подобия треугольников DMN и DAB имеем MN/AB = DM/DA = 2/3."],
  ["Какова площадь сечения?", "40/9 см²", "20/3 см²", "Площадь меняется как квадрат длины.", "В (BCD) NP ∥ BC. Сечение подобно основанию, поэтому S(MNP) = 10 · (2/3)² = 40/9 см²."]
]);
add("104", "tetra", "Два скрещивающихся направления", "В тетраэдре ABCD отметьте внутреннюю точку M ребра AB. Постройте через неё сечение, параллельное прямым AC и BD.", [
  ["Где можно провести две стороны через M?", "В (ABC) провести MN ∥ AC до BC, в (ABD) провести MK ∥ BD до AD", "В (ABC) провести MN ∥ BD, в (ABD) провести MK ∥ AC", "Подберите к каждому направлению грань, содержащую AB.", "Через M проходят две различные прямые, параллельные заданным. Они однозначно задают плоскость сечения."],
  ["Как получить P на CD?", "В (BCD) провести NP ∥ BD, в (ACD) соединить P и K", "В (BCD) провести NP ∥ AC, в (ACD) соединить P и K", "В (BCD) есть прямая BD, параллельная искомой плоскости.", "В (ACD) след KP параллелен AC. Получен параллелограмм MNPK с направлениями AC и BD."]
]);
add("105", "tetra", "Внутренняя точка основания", "В тетраэдре DABC M лежит на BD, N на CD, K внутри ABC. Для модели DM = DB/3, DN = 2DC/3. Постройте сечение MNK. Дополнительно рассмотрите случай MN ∥ BC.", [
  ["Как найти ещё одну точку следа кроме K?", "В (BCD) провести MN и отметить E = MN ∩ BC на продолжении BC", "В (ABC) провести MN и отметить E = MN ∩ AB", "Отрезок MN лежит на грани с ребром BC.", "По заданным долям MN не параллелен BC. Продолжения встречаются за C. Точка E принадлежит плоскости основания и секущей плоскости."],
  ["Что проведём в (ABC)?", "EK до пересечения с AB в P и с AC в Q", "Прямую через K и D до пересечения с AB", "След на основании проходит через обе его известные точки.", "Поскольку K лежит внутри треугольника, прямая EK пересекает его по отрезку PQ. Точка E вне треугольника."],
  ["Какие стороны замкнут контур?", "MP в (ABD) и NQ в (ACD)", "MQ в (ABD) и NP в (ACD)", "Нужные пары точек должны находиться на одной грани.", "Получен четырёхугольник MNQP. Точка K находится на стороне PQ."],
  ["Если изменить условие и взять MN ∥ BC, как найти PQ?", "Через K в (ABC) провести прямую ∥ BC", "Через K в (ABC) провести прямую ∥ AB независимо от MN", "В секущей плоскости есть прямая MN, параллельная основанию.", "След на основании должен быть параллелен MN. Дальше построение то же."]
]);
add("106", "tetra", "Две точки внутри граней", "В тетраэдре DABC точка K — середина DC, M внутри ABC, N внутри ACD. Постройте сечение MNK для случая, когда прямая KN пересекает ребро AC, а след на основании выходит на ребро BC. Все пересечения — внутри рёбер.", [
  ["Как перейти от грани ACD к основанию?", "В (ACD) провести KN до точки E на AC", "В (ABC) провести KN до точки E на AB", "Сравните две грани, в которых расположены N и M.", "Плоскости ACD и ABC пересекаются по AC. Точка E лежит на следе в основании."],
  ["Что даст вторая внутренняя точка M?", "В (ABC) прямая EM пересечёт BC в P", "В (ABC) прямая KM пересечёт BC в P", "Для прямой на основании нужны две его точки.", "В выбранном случае на грани ABC получаем отрезок EP. Точка M лежит между E и P."],
  ["Где проводить последнюю сторону?", "KP в (BCD)", "KP в (ABD)", "Рёбра DC и BC сходятся в C.", "Получен треугольник KEP. Точки M и N лежат на его сторонах. При других положениях заданных точек возможен и четырёхугольник."],
  ["Если изменить положение N так, что KN станет параллельна AC, как найти нижний след?", "В (ABC) провести через M прямую ∥ AC", "В (ABC) провести через M прямую ∥ BC", "Сравните пересечения с двумя плоскостями, встречающимися по AC.", "В (ABC) след соединяет точки на AB и BC. В (ACD) прямая KN пересекает AD. Пары точек на гранях ABD и BCD замыкают четырёхугольник."]
]);
add("107", "tetra", "Сечение, параллельное грани BDC", "В тетраэдре ABCD выберите M внутри ребра AB. Постройте через M сечение, параллельное грани BDC.", [
  ["Как начать построение?", "В (ABC) провести MN ∥ BC до AC", "В (ABC) провести MN ∥ AB до AC", "В плоскостях ABC и BDC найдите общее ребро.", "Параллельные плоскости пересекаются плоскостью ABC по параллельным прямым."],
  ["Как получить третью вершину?", "В (ABD) провести MP ∥ BD до AD, в (ACD) провести NP", "В (ABD) провести MP ∥ AD до AD, в (ACD) провести NP", "Выберите другую грань с точкой M и найдите её общее ребро с BDC.", "В (ACD) след NP параллелен CD. Получен треугольник MNP, подобный BCD."]
]);
add("113", "cube", "Две общие вершины", "Дан параллелепипед ABCDA₁B₁C₁D₁. Найдите прямую, по которой пересекаются плоскости сечений A₁BCD₁ и BDD₁B₁.", [
  ["Какие две вершины принадлежат обоим сечениям?", "B и D₁", "B и D", "Сравните обозначения с учётом индексов.", "Точки B и D₁ входят в каждую из двух четвёрок."],
  ["Какова общая прямая?", "BD₁", "BD", "Через две различные точки проходит единственная прямая.", "По аксиоме о прямой через две точки плоскости BD₁ лежит в обеих плоскостях. Они различны, их пересечение — прямая BD₁."]
]);
add("114", "cube", "Параллельно плоскости ACC₁", "Дан параллелепипед ABCDA₁B₁C₁D₁. M — внутренняя точка AB. Постройте сечение через M, параллельное плоскости ACC₁.", [
  ["Где взять вторую точку в основании?", "В (ABC) через M провести MN ∥ AC до BC", "В (ABC) через M провести MN ∥ BD до AD", "Определите нижний след плоскости ACC₁.", "Плоскость основания пересекает параллельные плоскости по параллельным прямым AC и MN."],
  ["Как построить две боковые стороны?", "В (ABB₁) провести MQ ∥ AA₁ до A₁B₁, в (BCC₁) провести NP ∥ CC₁ до B₁C₁", "В (ABB₁) провести MQ ∥ AB₁, в (BCC₁) провести NP ∥ BC₁", "Плоскость ACC₁ содержит боковые рёбра CC₁ и AA₁.", "В (A₁B₁C₁) соедините Q и P. Получен параллелограмм MNPQ, причём PQ ∥ AC."]
]);
add("115", "cube", "Отсекаем угол у C", "Дан параллелепипед ABCDA₁B₁C₁D₁. На ребре BC выбрана внутренняя точка M. Через неё проведите плоскость сечения, параллельную BDC₁.", [
  ["Как провести сторону в нижнем основании?", "В (ABC) провести MN ∥ BD до CD", "В (ABC) провести MN ∥ AC до AB", "Сравните следы плоскостей на грани ABCD.", "Заданная плоскость пересекает основание по BD, поэтому искомая прямая параллельна BD."],
  ["Как получить третью вершину?", "В (BCC₁) провести MP ∥ BC₁ до CC₁", "В (BCC₁) провести MP ∥ CB₁ до BB₁", "На этой грани плоскость BDC₁ содержит B и C₁.", "Получили P на ребре CC₁. В (CDD₁) отрезок NP параллелен DC₁. Треугольник MNP — искомое сечение."]
]);
// Атанасян и др., Геометрия 10–11, 12-е издание, 2024. Глава II.
add('131','tetra','Сечение через середину ребра','В тетраэдре ABCD равны AB и AC, а также DB и DC. M — середина BC. Постройте сечение ADM и обоснуйте его перпендикулярность BC.',[
['Какие отрезки сечения проходят в гранях ABC и DBC?','AM и DM','AC и DB','Ищите в каждой грани две точки секущей плоскости.','В ABC соединяем A с M, в DBC соединяем D с M. Общее ребро граней ABD и ACD замыкает треугольник отрезком AD.'],
['Почему BC ⟂ (ADM)?','BC перпендикулярна и AM, и DM','Достаточно того, что M делит BC пополам','Вспомните свойство медианы равнобедренного треугольника.','AM и DM служат высотами в своих гранях. Это две пересекающиеся прямые плоскости ADM, поэтому выполнен признак перпендикулярности прямой и плоскости.']
])
add('167','tetra','Линейный угол при ребре','У правильного тетраэдра DABC отметьте середину M ребра AC. С помощью сечения DMB определите линейный угол двугранного угла BACD.',[
['В каких гранях построить BM и DM?','В ABC и DAC соответственно','В BCD и DAB соответственно','Обе грани должны содержать ребро AC.','Следы секущей плоскости в гранях с общим ребром AC идут из M к B и D. На оставшихся гранях лежит BD.'],
['Какой угол измеряет двугранный угол при AC?','∠DMB','∠DBM','Нужны два луча из одной точки ребра, оба перпендикулярны ребру.','Медианы BM и DM в равносторонних треугольниках перпендикулярны AC. Поэтому ∠DMB — линейный угол.']
])
add('175','tetra','Угол между гранями тетраэдра','Все рёбра тетраэдра ABCD имеют длину a. Вычислите его двугранные углы, построив сечение поперёк одного ребра.',[
['M — середина AB. Чему равны CM и DM?','Оба равны a√3/2','Оба равны a/2','В гранях ABC и ABD постройте медианы к AB.','Каждая медиана — высота равностороннего треугольника. Сечение CMD перпендикулярно AB, а CD = a.'],
['Чему равны двугранные углы?','arccos(1/3)','60°','Запишите теорему косинусов для CD в треугольнике CMD.','cos ∠CMD = (2·3a²/4 − a²)/(2·3a²/4) = 1/3. При выборе любого другого ребра сечение имеет те же три стороны.']
])
add('191','cube','Две секущие плоскости','В кубе ABCDA₁B₁C₁D₁ докажите, что сечения плоскостями ABC₁ и A₁B₁D взаимно перпендикулярны.',[
['Каковы следы плоскостей на грани ADD₁A₁?','AD₁ и A₁D','AD и A₁D₁','Через C₁ проведите параллель к AB на верхней грани.','На верхней грани получаем C₁D₁, поэтому в левой грани первый след AD₁. У второй плоскости на этой грани уже даны A₁ и D.'],
['Почему по углу этих следов можно судить об угле плоскостей?','Грань перпендикулярна обеим плоскостям','Любая грань сохраняет истинные углы','Сравните направления AB и A₁B₁ с плоскостью левой грани.','AB и A₁B₁ перпендикулярны левой грани. Она задаёт нормальное сечение двугранного угла. Диагонали квадрата AD₁ и A₁D пересекаются под углом 90°.']
],'diagonal')
add('196а','cube','Перпендикуляр через AA₁','В кубе ABCDA₁B₁C₁D₁ постройте сечение через AA₁, перпендикулярное плоскости BB₁D₁.',[
['Что провести через A в основании ABCD?','Диагональ AC','Сторону AB','След плоскости BB₁D₁ внизу — BD.','В квадрате AC ⟂ BD. Вертикальная прямая через центр основания параллельна BB₁ и тоже перпендикулярна AC. Значит, AC ⟂ (BB₁D₁).'],
['Как замкнуть сечение?','Вверху провести A₁C₁, затем CC₁','Вверху провести A₁B₁, затем BB₁','На параллельных основаниях следы параллельны.','Получен прямоугольник ACC₁A₁. Он содержит AA₁ и перпендикуляр AC к заданной плоскости.']
],'diagonal')
add('196б','cube','Перпендикуляр через AB','В кубе ABCDA₁B₁C₁D₁ проведите через AB плоскость, перпендикулярную плоскости CDA₁. Постройте сечение.',[
['Какой след выбрать на грани ADD₁A₁?','AD₁','AA₁','Заданная плоскость проходит по диагонали DA₁ этой грани.','AD₁ ⟂ DA₁. Кроме того, AD₁ перпендикулярна направлению CD, нормальному к грани ADD₁A₁. Поэтому AD₁ ⟂ (CDA₁).'],
['Какая фигура образуется?','Прямоугольник ABC₁D₁','Прямоугольник ABB₁A₁','В противоположной боковой грани проведите через B параллель к AD₁.','В BCC₁B₁ получаем BC₁. На верхней грани соединяем C₁ с D₁. Плоскость прямоугольника содержит найденный перпендикуляр AD₁.']
],'diagonal')

// Глава III. Призма и прямой параллелепипед.
add('221','prism','Сторона и противолежащая вершина','В правильной призме ABCA₁B₁C₁ сторона основания равна 8 см, высота равна 6 см. Какова площадь треугольного сечения A₁B₁C?',[
['M — середина A₁B₁. Какова проекция CM на верхнее основание?','C₁M = 4√3 см','C₁M = 4 см','В равностороннем треугольнике A₁B₁C₁ проведите высоту к A₁B₁.','В гранях над AC и BC проводим CA₁ и CB₁. Проекция медианы CM полученного равнобедренного треугольника равна 8√3/2.'],
['Чему равна площадь?','8√21 см²','16√3 см²','Найдите CM по катетам CC₁ и C₁M.','CM = √(36+48) = 2√21 см. Высоту самого сечения умножаем на половину основания, получаем 4·2√21 см².']
])
add('223','cube','Два противоположных ребра','В кубе сечение через два противоположных ребра имеет площадь 64√2 см². Найдите ребро куба и его пространственную диагональ.',[
['Какие стороны у сечения, если ребро равно a?','a и a√2','a и a√3','Возьмите противоположные рёбра AA₁ и CC₁. Соедините их концы в основаниях.','Получается прямоугольник со сторонами AA₁ и AC. Вторая сторона — диагональ грани.'],
['Чему равны ребро и пространственная диагональ?','8 см и 8√3 см','8 см и 8√2 см','Решите a²√2 = 64√2. Пространственная диагональ лежит внутри сечения.','a = 8. Диагональ прямоугольника равна √(a²+2a²) = 8√3 см.']
],'diagonal')
add('224','cube','Наклонное сечение призмы','У правильной четырёхугольной призмы ABCDA₁B₁C₁D₁ диагональ основания 4√2 см. Пространственная диагональ наклонена к основанию на 60°. Найдите площадь сечения ABC₁D₁.',[
['Чему равна высота призмы?','4√6 см','4√3 см','На основание проецируется вся пространственная диагональ AC₁.','В диагональной плоскости ACC₁ тангенс угла равен CC₁/AC. Отсюда CC₁ = 4√2·√3.'],
['Какова площадь ABC₁D₁?','16√7 см²','16√6 см²','В грани BCC₁B₁ найдите диагональ BC₁.','AB = BC = 4 см. BC₁ = √(16+96) = 4√7 см и BC₁ ⟂ AB. Площадь прямоугольника равна 4·4√7 см².']
])
add('226','cube','Параллель к диагонали призмы','У правильной призмы ABCDA₁B₁C₁D₁ с квадратом в основании AB = 2 см и AA₁ = 4 см. Найдите площадь сечения через AC, параллельного BD₁.',[
['Пусть O = AC ∩ BD. Где строить третью вершину X?','В середине DD₁','В середине верхней диагонали B₁D₁','В диагональной плоскости BDD₁ проведите через O параллель к BD₁.','В треугольнике BDD₁ точка O делит BD пополам. По средней линии получаем X на середине DD₁. Соединяем X с A и C в боковых гранях.'],
['Чему равна площадь ACX?','2√3 см²','4√3 см²','OX — высота треугольника и половина BD₁.','AC = 2√2 см, OX = √(8+16)/2 = √6 см. AC перпендикулярна плоскости BDD₁. Площадь равна AC·OX/2.']
])
add('231','cube','Меньшее диагональное сечение','Основание прямого параллелепипеда — параллелограмм со сторонами 8 и 15 см и углом 60°. Площадь меньшего диагонального сечения равна 130 см². Найдите полную площадь поверхности.',[
['Какова короткая диагональ основания?','13 см','√409 см','Возьмите треугольник, в котором между данными сторонами острый угол.','d² = 8² + 15² − 2·8·15·cos 60° = 169. Диагональное сечение — прямоугольник со сторонами d и h.'],
['Какова полная площадь?','460 + 120√3 см²','460 + 60√3 см²','Разделите 130 на d, затем прибавьте к боковой поверхности площади обеих граней основания.','h = 10 см. Боковая поверхность имеет площадь 2·(8+15)·10, два основания дают ещё 2·8·15·sin 60°.']
],'diagonal')
add('233','prism','Перпендикуляр к боковой грани','В прямой призме ABCA₁B₁C₁ угол ABC прямой, AA₁ = 10 см. Сечение BB₁D₁D перпендикулярно грани ACC₁A₁. Точка D делит AC на AD = 27 см и DC = 12 см. Найдите площадь сечения.',[
['Как связаны BD и AC в нижнем основании?','BD ⟂ AC','BD делит AC пополам','Обе вертикальные плоскости пересечены плоскостью основания.','Основание перпендикулярно линии пересечения вертикальных плоскостей DD₁. Их прямой угол измеряется углом BDA.'],
['Какова площадь прямоугольника BB₁D₁D?','180 см²','195 см²','BD — высота к гипотенузе прямоугольного треугольника.','По подобию треугольников BD² = AD·DC = 324. Умножаем BD = 18 см на высоту призмы 10 см.']
])
add('234','prism','Серединный перпендикуляр','В основании прямой призмы прямоугольный треугольник ABC с AC = 20 см, BC = 21 см, ∠C = 90°. Высота призмы 42 см. Плоскость перпендикулярна AB и проходит через середину M гипотенузы. Найдите площадь сечения.',[
['Какая сторона основания встретит перпендикуляр из M?','BC в точке K','AC в точке K','Сравните расстояния от C до концов AB. Затем сделайте то же для B.','CA < CB, а BA > BB = 0. Поэтому серединный перпендикуляр к AB пересекает BC.'],
['Какова длина MK?','290/21 см','29/2 см','Сопоставьте прямоугольные треугольники BMK и BCA по углу B.','AB = 29, BM = 29/2. Из подобия MK/AC = BM/BC, значит MK = 20·29/(2·21) см.'],
['Какова площадь сечения?','580 см²','609 см²','Проведите через M и K прямые, параллельные боковым рёбрам.','Эти прямые перпендикулярны AB и лежат в секущей плоскости. Прямоугольник имеет площадь 42·290/21 = 580 см².']
])
add('235','prism','Отношение площадей','В прямой призме ABCA₁B₁C₁ основание ABC прямоугольное при C, ∠A = α. Сечение BCA₁ наклонено к основанию на угол β. Найдите отношение площади боковой поверхности к площади сечения.',[
['Пусть AB = c. Как выразить BC и CA₁?','BC = c sin α, CA₁ = AC/cos β','BC = c cos α, CA₁ = AC·cos β','CA₁ и AC перпендикулярны BC, угол между ними равен β.','В грани ACC₁A₁ отрезок AC — проекция CA₁. В основании катет BC лежит против α.'],
['Каково отношение площадей?','2(1 + sin α + cos α)·sin β/sin α','2(1 + sin α + cos α)·cos β/sin α','Разделите произведение периметра основания и AA₁ на BC·CA₁/2.','Периметр равен c(1 + sin α + cos α). Высота AA₁ = CA₁·sin β. После сокращения CA₁ и c получается искомое отношение.']
])
add('236','prism','Поперёк наклонной призмы','Плоскость перпендикулярна боковым рёбрам наклонной призмы и пересекает каждое из них. Докажите формулу площади боковой поверхности через периметр P полученного сечения и боковое ребро l.',[
['Что представляет собой сторона сечения длины d в одной боковой грани?','Высоту параллелограмма к ребру l','Проекцию ребра l на основание','Рассмотрите одну грань между соседними боковыми рёбрами.','Отрезок между этими рёбрами перпендикулярен им, поэтому его длина равна расстоянию между ними.'],
['Как сложить площади всех граней?','Sбок = lP','Sбок = lP/2','Каждая грань — параллелограмм с основанием l.','Для каждой грани получаем l·d. Сложив такие произведения, выносим общий множитель l. Сумма длин d равна P.']
])
add('237','prism','Ромб поперёк призмы','У наклонной четырёхугольной призмы боковое ребро 12 см. Плоскость пересекает все четыре боковых ребра под прямым углом. Сечение — ромб со стороной 5 см. Найдите площадь боковой поверхности.',[
['Какую величину нужно найти для ромба?','Периметр 20 см','Площадь 25 см²','Каждая из четырёх сторон сечения — высота своей боковой грани.','Сумма этих высот равна 4·5 = 20 см. Углы ромба на результат не влияют.'],
['Чему равна боковая поверхность?','240 см²','120 см²','У всех четырёх параллелограммов одно и то же основание длиной 12 см.','Сумма площадей граней равна произведению длины ребра на периметр перпендикулярного сечения, то есть 12·20 см².']
])
add('238','prism','Прямой угол между гранями','Две боковые грани наклонной треугольной призмы перпендикулярны. Их общее ребро длины 24 см отстоит от других боковых рёбер на 12 и 35 см. Найдите площадь боковой поверхности.',[
['Продлите рёбра и проведите перпендикулярное сечение. Какова третья сторона?','37 см','47 см','Поперечная плоскость измеряет прямой двугранный угол между гранями.','Расстояния 12 и 35 служат катетами прямоугольного треугольника. Третья сторона равна √(12²+35²) = 37 см.'],
['Какова площадь боковой поверхности?','2016 см²','1008 см²','Умножьте сумму трёх расстояний на боковое ребро.','В каждой грани расстояние между прямыми, содержащими боковые рёбра, служит высотой. Получаем 24·(12+35+37) см².']
])

// Глава III. Пирамида, правильные многогранники, вопросы и дополнительные задачи.
add('263','pyr','Две заданные параллели','В правильной пирамиде MABCD точки K, L и N взяты внутри рёбер BC, MC и AD. Известно, что KN ∥ BA и KL ∥ BM. Постройте сечение KLN, определите вид фигуры и докажите параллельность сечения грани AMB.',[
['Где уже можно провести два следа?','KN в ABCD, KL в MBC','KN в MAB, KL в MCD','Проверьте, какие рёбра принадлежат каждой грани.','Через K проходят две пересекающиеся прямые, соответственно параллельные BA и BM. По признаку параллельности плоскостей (KLN) ∥ (AMB).'],
['Как получить четвёртую вершину X?','В MCD из L провести LX ∥ CD до MD','В MCD из L провести LX ∥ MD до CD','CD ∥ BA ∥ KN. Через L проведите в этой грани прямую нужного направления.','Параллель к KN через L лежит и в секущей плоскости, и в MCD. В грани MAD соединяем X и N.'],
['Какой получился четырёхугольник KLXN?','Равнобедренная трапеция','Параллелограмм','Сравните KN с CD, затем LX с CD.','KN = CD, а LX короче CD и параллелен KN. Плоскость симметрии пирамиды через середины AB и CD меняет местами K и N, L и X. Поэтому KL = NX.']
])
add('264','pyr','Большая диагональ шестиугольника','Правильная шестиугольная пирамида имеет сторону основания a. Площади одной боковой грани и сечения через вершину и самую длинную диагональ основания равны. Найдите площадь всей боковой поверхности.',[
['Обозначим высоту пирамиды H, апофему l. Какая связь следует из площадей?','l = 2H','l = H','Большая диагональ проходит через центр основания и равна 2a.','Высота треугольного сечения равна H. Его площадь aH, а площадь боковой грани равна al/2.'],
['Чему равна апофема?','a','a√3/2','Проведите из центра основания перпендикуляр к стороне шестиугольника.','Расстояние от центра до стороны равно a√3/2. По теореме Пифагора l² = H² + 3a²/4. Подстановка H = l/2 даёт l = a.'],
['Какова искомая площадь?','3a²','6a²','Сложите площади шести равных треугольников.','Каждая боковая грань имеет площадь a²/2. Все шесть дают 3a².']
],'diagonal')
add('265','tetra','Сечение под углом 30°','У правильной треугольной пирамиды SABC сторона основания 12 см. Рёбра от S наклонены к основанию на 60°. Через AB проведите внутрь пирамиды плоскость под углом 30° к основанию. Найдите площадь сечения.',[
['M — середина AB. Где искать точку X пересечения с ребром SC?','В плоскости SMC на луче из M под углом 30° к MC','В грани SAB на луче из M под углом 30° к MB','Из M проведите перпендикуляры к AB в основании и в секущей плоскости.','AB перпендикулярна и MC, и MS. След сечения в плоскости SMC — отрезок MX. Соединяем X с A и B в двух боковых гранях.'],
['Чему равна высота MX сечения?','9 см','6√3 см','В треугольнике MCX угол при C равен 60°, при M равен 30°.','Проекция SC идёт по CM. Значит, ∠MXC = 90°, MC = 6√3 см и MX = MC·cos 30° = 9 см.'],
['Чему равна площадь ABX?','54 см²','108 см²','Возьмите половину произведения AB и MX.','Поскольку MX ⟂ AB, получаем 12·9/2 = 54 см².']
])
add('266','pyr','Диагональ прямоугольника и ребро','В пирамиде MABCD основание — прямоугольник 6 × 8 дм, высота равна 2 дм. Все боковые рёбра равны. Найдите площадь сечения, содержащего BD и параллельного MA.',[
['O — центр прямоугольника. Где лежит третья вершина X сечения?','В середине MC','В середине MD','В плоскости MAC проведите через O прямую, параллельную MA.','O — середина AC. Средняя линия OX треугольника AMC даёт середину MC. В MBC и MCD проводим BX и DX.'],
['Какова высота треугольника BDX к BD?','2,6 дм','1 дм','Пусть F — проекция C на BD. Найдите CF по площади BCD и используйте проекцию X на основание.','BD = 10, CF = 6·8/10 = 4,8. Основание высоты MO совпадает с O, поэтому X проецируется в середину OC. Её расстояние до BD равно 2,4, а X поднята на 1. Высота равна √(2,4²+1²).'],
['Какова площадь?','13 дм²','26 дм²','У сечения три вершины.','S = BD·2,6/2 = 13 дм². В прямоугольнике диагонали могут быть не перпендикулярны, поэтому брать OX за высоту нельзя.']
])
add('267','pyr','Один коэффициент для всех рёбер','Пирамида с вершиной S и высотой SO рассечена параллельно основанию. Секущая плоскость встречает SO в O′, а ребро SA в A′. Обоснуйте, почему плоскость делит все боковые рёбра и высоту в одной пропорции.',[
['Что видно в плоскости SAO, если A и O различны?','A′O′ ∥ AO','A′O′ ⟂ AO','Плоскость SAO пересекает две параллельные плоскости.','Прямые их пересечения с SAO параллельны. При A = O речь идёт об одном и том же отрезке.'],
['Какое отношение одинаково для любой вершины A основания?','SA′/A′A = SO′/O′O','SA′/A′A = SO′/SO','Сравните треугольники SA′O′ и SAO.','Из подобия SA′/SA = SO′/SO = k. Нижние части составляют долю 1 − k, поэтому обе пропорции для частей равны k/(1 − k).']
],'parallel')
add('268','pyr','Высота после параллельного среза','В правильной четырёхугольной пирамиде срез параллелен основанию и делит высоту в отношении 1 к 2 от вершины. Оставшаяся усечённая пирамида имеет апофему 4 дм и полную площадь 186 дм². Найдите её высоту.',[
['Сторона верхнего квадрата равна x. Какова сторона нижнего?','3x','2x','Сравните высоту маленькой пирамиды с высотой всей пирамиды.','От вершины до среза одна часть, до основания три. Коэффициент подобия равен 1/3.'],
['Какова сторона верхнего квадрата?','3 дм','4 дм','Четыре боковые трапеции имеют основания x и 3x и высоту 4.','Площадь оснований равна 10x², боковая площадь 4·(x+3x)·4/2 = 32x. Из 10x² + 32x = 186 берём положительный корень x = 3.'],
['Чему равна высота усечённой пирамиды?','√7 дм','√13 дм','В осевой плоскости через середины сторон найдите проекцию апофемы.','Горизонтальный катет равен (9−3)/2 = 3 дм. Гипотенуза равна 4 дм, высота равна √(16−9) дм.']
],'parallel')
add('280','cube','Диагонали двух граней','Ребро куба равно a. Секущая плоскость содержит по одной диагонали двух различных граней. Найдите все возможные площади.',[
['Какая фигура получится для смежных граней?','Равносторонний треугольник','Прямоугольник со сторонами a и a√2','У двух диагоналей смежных граней в одной плоскости есть общая вершина.','Например, для AC и AB₁ замыкаем CB₁ в грани BCC₁B₁. У всех сторон длина a√2. Площадь равна a²√3/2.'],
['А если грани противоположны?','Прямоугольник площадью a²√2','Квадрат площадью 2a²','В параллельных гранях следы одной секущей плоскости параллельны.','Совместимы, например, AC и A₁C₁. По боковым граням проводим AA₁ и CC₁ длины a. Вторая площадь равна a·a√2.']
],'diagonal')
add('283а','tetra','Через центр грани параллельно другой','В правильном тетраэдре DABC с ребром a точка G — центр грани ABC. Найдите площадь сечения через G, параллельного грани BDC.',[
['На какой доле пути от A сечение встречает AB, AC и AD?','2/3','1/3','Через G в плоскости ABC проведите параллель к BC.','Медиану из A центр G делит в отношении 2 к 1 от A. В основании по подобию получаем долю 2/3 на AB и AC, затем в ABD — на AD.'],
['Какова площадь сечения?','a²√3/9','a²√3/6','При подобии площади меняются как квадрат отношения длин.','Сечение — равносторонний треугольник со стороной 2a/3. Получаем (a²√3/4)·4/9.']
])
add('283б','tetra','Через центр грани поперёк AD','G — центр грани ABC правильного тетраэдра DABC с ребром a. Секущая плоскость проходит через G перпендикулярно AD. Вычислите площадь сечения.',[
['Как построить след PQ в ABC, где P лежит на AB и Q на AC?','Через G параллельно BC','Через G параллельно AB','AD и BC — противоположные рёбра правильного тетраэдра.','BC перпендикулярно направлению AD, поэтому PQ ∥ BC. По положению центра тяжести AP = AQ = PQ = 2a/3.'],
['R — точка сечения на AD. Чему равны AR и PR?','AR = a/3, PR = a√3/3','AR = 2a/3, PR = a/3','Опустите в грани ABD перпендикуляр из P на AD.','В прямоугольном треугольнике APR угол A равен 60°. Умножаем AP на cos 60° и sin 60°. По симметрии QR = PR.'],
['Чему равна площадь PQR?','a²√2/9','a²√3/9','Найдите высоту равнобедренного треугольника к PQ.','Высота равна √(a²/3 − a²/9) = a√2/3. Умножаем на PQ/2 = a/3.']
])
add('284','tetra','Четыре срезанные вершины','У правильного тетраэдра с ребром 2 срезают все четыре угла. Каждый удалённый тетраэдр правильный, с ребром 1. Что останется?',[
['Через какие точки проходят срезы?','Через середины трёх рёбер при каждой вершине','Через центры трёх смежных граней','Отложите по единице от каждой вершины вдоль её рёбер.','В каждой грани стороны срезов являются средними линиями. Новые вершины совпадают с шестью серединами исходных рёбер.'],
['Какое тело имеет полученную поверхность?','Правильный октаэдр','Усечённый тетраэдр с четырьмя шестиугольниками','Посчитайте новые треугольники и остатки старых граней.','Каждая старая грань оставляет центральный треугольник. Ещё четыре треугольника дают срезы. Все восемь граней равносторонние со стороной 1, в каждой вершине сходятся четыре.']
])
add('III.8','prism','Срез по двум средним линиям','В правильной треугольной призме секущая плоскость проходит по соответствующим средним линиям оснований. Сравните боковые площади треугольной и четырёхугольной частей.',[
['Если сторона основания равна a, каковы периметры новых оснований?','3a/2 и 5a/2','3a/2 и 3a','Общий отрезок разреза нужно посчитать у каждой части.','У малого треугольника три стороны по a/2. Трапеция имеет стороны a, a/2, a/2, a/2.'],
['Как относятся боковые площади в указанном порядке?','3 к 5','1 к 3','Обе полученные призмы прямые и имеют одну высоту.','Высота сокращается в отношении произведений периметров на высоту. Получаем (3a/2)/(5a/2) = 3/5.']
])
add('III.14','prism','На какие части делится призма','У треугольной призмы ABCA₁B₁C₁ плоскость проходит через C₁ и противоположную ей сторону AB нижнего основания. Определите оба получившихся многогранника.',[
['Какую часть отсекаем со стороны C?','Тетраэдр ABCC₁','Треугольную призму','Проведите AC₁ в грани ACC₁A₁ и BC₁ в BCC₁B₁.','Замкнутый след ABC₁ — треугольник. С вершиной C и основанием ABC₁ получается тетраэдр.'],
['Какое тело остаётся у грани ABB₁A₁?','Четырёхугольная пирамида с вершиной C₁','Четырёхугольная призма','Перечислите вершины оставшейся части.','У четырёхугольника ABB₁A₁ все вершины соединены с C₁. Треугольное сечение служит одной из боковых граней этой пирамиды.']
])
add('294','cube','Две пространственные диагонали','У прямой призмы с квадратным основанием стороны a площадь сечения через две пространственные диагонали равна S₀. Найдите возможные площади боковой поверхности.',[
['Если нижние концы диагоналей противоположны, какова боковая площадь?','2√2·S₀','4S₀','Сечение содержит диагональ основания и два вертикальных ребра.','С высотой h имеем S₀ = a√2·h. Значит, 4ah = 2√2·S₀.'],
['А если нижние концы соседние?','4√(S₀² − a⁴) при S₀ > a²','4√(S₀² + a⁴)','Наклонное сечение имеет стороны a и диагональ боковой грани.','S₀ = a√(a²+h²). Вычитая a⁴ из S₀², получаем a²h². Второй случай допустим при положительной высоте.']
],'diagonal')
add('296','prism','Средняя линия и верхнее ребро','Высота правильной треугольной призмы равна h. Сечение через среднюю линию нижнего основания и параллельную ей сторону верхнего основания наклонено к основанию на острый угол α. Найдите его площадь.',[
['Сторона основания равна a. Каковы основания сечения?','a/2 и a','a и a','Рассмотрите следы в двух параллельных основаниях призмы.','Внизу лежит средняя линия, вверху целое ребро. Соединяя соответствующие концы в боковых гранях, получаем трапецию.'],
['Как выразить a через h и α?','a = 4h·ctg α/√3','a = 2h·ctg α/√3','Проекция высоты трапеции равна половине высоты равностороннего треугольника.','В плоскости, перпендикулярной основаниям трапеции, получаем a√3/4 = h·ctg α. Наклонная высота равна h/sin α.'],
['Чему равна площадь трапеции?','√3·h²·cos α/sin² α','√3·h²/sin α','Умножьте среднюю линию самой трапеции на её наклонную высоту.','S = (3a/4)·h/sin α. Подставляем a и раскрываем ctg α = cos α/sin α.']
])
add('300','tetra','Три середины в пирамиде','У правильной треугольной пирамиды DABC основание имеет сторону a, боковое ребро равно b. E, F и P — середины BC, AB и AD соответственно. Определите вид и площадь сечения EFP.',[
['Как найти четвёртую вершину Q?','В ACD провести PQ ∥ AC до CD','В ACD провести PQ ∥ CD до AC','В ABC отрезок EF является средней линией, параллельной AC.','Параллель к EF через P лежит в сечении и в ACD. Она встретит CD в его середине. Замыкаем QE в BCD.'],
['Какая фигура получена?','Прямоугольник','Трапеция с одной парой параллельных сторон','Сравните EF и PQ с AC, затем FP и EQ с BD.','Противоположные стороны попарно параллельны. AC ⟂ BD, так как B и D равноудалены от A и C и лежат в плоскости, перпендикулярной AC в его середине.'],
['Чему равна площадь?','ab/4','ab/2','Обе стороны прямоугольника — средние линии в своих гранях.','EF = a/2, FP = b/2. Их произведение равно ab/4.']
])
add('307','pyr','Сечение и равные расстояния','У правильной пирамиды MABCD сторона квадрата a, боковое ребро b. Постройте сечение через BD параллельно MA, определите его площадь и сравните расстояния от M и C до плоскости сечения.',[
['Пусть O — центр квадрата. Где искать третью вершину X?','В плоскости MAC на середине MC','В плоскости MAD на середине MD','В треугольнике AMC проведите из O параллель к MA.','Так как O — середина AC, средняя линия OX = b/2. На гранях MBC и MCD проведите BX и DX.'],
['Какова площадь BDX?','ab√2/4','ab√2/2','Проверьте, перпендикулярна ли BD плоскости MAC.','BD ⟂ AC и BD ⟂ MO, поэтому OX — высота. Основание BD = a√2. Площадь равна BD·OX/2.'],
['Почему расстояния от M и C равны?','Центральная симметрия относительно X сохраняет плоскость и меняет местами M и C','MC обязательно перпендикулярно сечению','Вспомните, где на MC лежит X.','Плоскость через центр симметрии переходит в себя. Точки M и C симметричны относительно X и имеют одинаковые расстояния до этой плоскости.']
])
add('309','pyr','Через середину высоты','У пирамиды MABCD основание — прямоугольник с AB = 6 дм и BC = 8 дм. Все боковые рёбра равны. Высота MO = 6 дм. Найдите площадь сечения через AB и середину MO.',[
['E и F — середины AB и CD. Где проводить высоту сечения?','В плоскости MEF','В плоскости MAB','Основание высоты пирамиды — центр прямоугольника.','В плоскости MEF соединяем E с серединой MO и продолжаем до X на MF. Через X в MCD проводим параллель к CD. Получаем трапецию высоты EX.'],
['Какую часть MF составляет MX?','1/3','1/2','Положите t = MX/MF. На высоте точки X сравните подъём и горизонтальное смещение от E.','От E до середины MO подъём равен 3 дм при смещении 4 дм. До X подъём равен 6(1−t), смещение 4+4t. По подобию 6(1−t)/(4+4t) = 3/4, откуда t = 1/3.'],
['Каковы длины верхнего основания и высоты сечения?','2 дм и 20/3 дм','3 дм и 5 дм','Используйте подобие в грани MCD и проекцию EX на EF.','Верхнее основание равно 6/3. Точка X поднята на 4 дм. Горизонтальное расстояние от E до её проекции равно 4 + 4/3 = 16/3 дм. Поэтому EX = 20/3 дм.'],
['Какова площадь сечения?','80/3 дм²','160/3 дм²','Используйте полусумму оснований.','(6+2)·(20/3)/2 = 80/3 дм².']
])

// Глава VII. Повторение и задачи повышенной трудности.
add('746','sphere','Координаты центра сечения','Сфера задана уравнением x² + y² + z² = 36. Плоскость проходит через M(2, 4, 5) перпендикулярно оси Ox. Найдите радиус полученной окружности.',[
['Какое уравнение имеет плоскость?','x = 2','z = 5','У всех точек такой плоскости одинакова абсцисса.','Нормаль направлена вдоль Ox. У точки M абсцисса 2. Основание перпендикуляра из начала координат имеет координаты (2, 0, 0).'],
['Чему равен радиус окружности?','4√2','√11','Подставьте в уравнение сферы координату, общую для всей плоскости.','В плоскости x = 2 получается y² + z² = 32. Радиус равен √32 = 4√2. Точка M задаёт положение плоскости и сама на сфере не лежит.']
])
add('764а','prism','Повторение. Треугольное сечение','В правильной призме ABCA₁B₁C₁ сторона нижнего основания 6 см, а высота призмы 3 см. Вычислите площадь сечения в плоскости ABC₁.',[
['Если M — середина AB, какова высота MC₁ треугольника ABC₁?','6 см','3√3 см','Найдите MC в основании и присоедините вертикальный катет CC₁.','В боковых гранях проведите AC₁ и BC₁. MC ⟂ AB и MC = 3√3 см. Поэтому MC₁ ⟂ AB и MC₁ = √(27+9) = 6 см.'],
['Чему равна площадь сечения?','18 см²','9√3 см²','Возьмите основание AB и высоту именно в плоскости ABC₁.','Площадь равна 6·6/2 = 18 см².']
])
add('771','tetra','Сечение по биссектрисе угла','Плоскость через AB делит внутренний двугранный угол тетраэдра ABCD при AB пополам и пересекает CD в M. Докажите, что CM/MD равно отношению площадей граней ABC и ABD.',[
['Как сравнить объёмы ABCM и ABDM, взяв за вершину A?','Как CM и MD','Как квадраты CM и MD','В плоскости BCD два треугольника имеют общую высоту из B.','Сечение ABM делит исходный тетраэдр на два с общей высотой из A. Их основания BCM и BDM имеют площади в отношении CM/MD.'],
['Почему то же отношение равно S(ABC)/S(ABD)?','Из M до плоскостей этих граней одинаковые расстояния','У треугольников ABC и ABD одинаковы высоты к AB','Проведите через M плоскость поперёк AB. В ней видна биссектриса.','M равноудалена от граней двугранного угла. Если M взять за вершину обоих тетраэдров, их высоты равны. Два выражения для отношения объёмов доказывают утверждение.']
])
add('774','cube','Правильные многоугольники в кубе','Докажите, что среди правильных плоских сечений куба встречаются только треугольник, квадрат и шестиугольник. Для каждого укажите способ построения.',[
['Как получить правильный треугольник и квадрат?','Соединить три соседние с A вершины и отдельно провести плоскость параллельно грани','Для обеих фигур провести плоскости параллельно граням','Соседями называем вершины, соединённые с A ребром.','В сечении BDA₁ каждая сторона — диагональ грани, значит треугольник равносторонний. Параллельное грани сечение внутри куба является квадратом.'],
['Как получить правильный шестиугольник?','Через центр куба перпендикулярно пространственной диагонали','Через центр куба параллельно основанию','Рассмотрите единичный куб и плоскость x + y + z = 3/2.','Вершины — шесть перестановок (0, 1/2, 1). Они равноудалены от центра куба и лежат на окружности в плоскости сечения. На каждой грани хорда соединяет середины смежных рёбер и имеет длину √2/2.'],
['Почему исключены правильный пятиугольник и фигуры с семью и более сторонами?','У пятиугольного сечения есть пара параллельных сторон, а граней всего шесть','Все сечения куба имеют чётное число сторон','Стороны сечения лежат в разных гранях. Разложите грани на три пары противоположных.','Для пяти сторон придётся взять обе грани хотя бы одной пары. Их следы параллельны, чего нет у правильного пятиугольника. Одна грань даёт не более одной стороны, поэтому сторон не больше шести.']
])
add('779','pyr','Параллельно одной из шести граней','У правильной шестиугольной пирамиды площадь одной боковой грани равна S. Через середину высоты проведена плоскость параллельно этой грани. Вычислите площадь сечения.',[
['Пусть a — сторона основания, r — его апофема, H — высота пирамиды. Ось y направлена от центра основания к середине выбранной стороны. Какова связь высоты z с y в сечении?','z/H + y/r = 1/2','z/H + y/r = 1','В плоскости через ось пирамиды и ось y сравните два параллельных следа.','Для боковой грани z/H + y/r = 1. Параллельный след проходит через (0, H/2) в координатах (y, z), поэтому справа стоит 1/2.'],
['Каковы длины параллельных отрезков сечения на уровнях 0, H/2, 3H/4?','3a/2, a, a/4','a, a/2, a/4','На этих уровнях y = r/2, 0, −r/4. Горизонтальные шестиугольники подобны основанию.','Внизу хорда соединяет середины двух соседних с выбранной стороной рёбер основания. В середине высоты берём большую диагональ шестиугольника масштаба 1/2. Вверху остаётся сторона шестиугольника масштаба 1/4.'],
['Если апофема пирамиды равна l, какова площадь всего сечения?','25S/16','9S/16','Отрезок на уровне H/2 делит шестиугольное сечение на две трапеции высот l/2 и l/4.','Параллельность наклонов даёт высоты пропорционально перепадам z. Площади трапеций равны (3a/2 + a)·l/4 = 5al/8 и (a + a/4)·l/8 = 5al/32. Сумма 25al/32 равна 25S/16, так как S = al/2.']
])
add('796','ball','Где лежат центры кругов','Прямая l целиком вне шара с центром O. Через l проводят все плоскости, рассекающие шар. Опишите множество центров получающихся кругов.',[
['H — проекция O на l, K — центр очередного сечения. В какой плоскости искать K?','В плоскости через O перпендикулярно l','В плоскости через O и l','OK — перпендикуляр к секущей плоскости.','Направление OK перпендикулярно l. Все такие отрезки лежат в одной нормальной плоскости, проходящей через O и H.'],
['На какой линии в этой плоскости лежит K?','На окружности с диаметром OH','На окружности с центром O и радиусом OH','В секущей плоскости лежит отрезок KH.','При K ≠ O имеем OK ⟂ KH. По теореме Фалеса K принадлежит окружности с диаметром OH. Точка O тоже подходит для плоскости через O и l.'],
['Какая часть этой линии даёт ответ?','Открытая дуга внутри шара, содержащая O','Вся окружность, включая H','Настоящий круг получается только при OK меньше радиуса шара.','Для каждой внутренней точки K этой дуги плоскость через l и K имеет центр сечения K, поскольку OK перпендикулярен KH и направлению l. В случае K = O сечение центральное. Концы дуги соответствуют касанию.']
])
add('802','prism','Две плоскости и четыре объёма','Призму ABCA₁B₁C₁ пересекают плоскостями AB₁C₁ и A₁BC. Найдите отношение объёмов всех четырёх частей.',[
['Где проходит линия пересечения плоскостей внутри призмы?','Через центры граней ABB₁A₁ и ACC₁A₁','Через середины BB₁ и CC₁','Проследите обе диагонали каждой боковой грани у AA₁.','В первой грани пересекаются AB₁ и A₁B в точке X, во второй — AC₁ и A₁C в точке Y. Отрезок XY принадлежит обеим плоскостям.'],
['V — объём призмы. Каков объём части AA₁XY?','V/12','V/6','В тетраэдре AA₁B₁C₁ замените B₁ и C₁ серединами AB₁ и AC₁.','Тетраэдр AA₁B₁C₁ имеет основание A₁B₁C₁ и высоту призмы, значит объём V/3. При замене двух вершин площадь основания AB₁C₁ уменьшается вчетверо, а высота из A₁ сохраняется.'],
['В каком отношении стоят четыре объёма по возрастанию?','1 к 3 к 3 к 5','1 к 2 к 2 к 3','Общая часть двух тетраэдров AA₁B₁C₁ и AA₁BC уже посчитана.','Каждый из тетраэдров объёма V/3 оставляет за вычетом общей части V/4. Четвёртый объём равен V − V/12 − V/4 − V/4 = 5V/12.']
])
add('804','tetra','Сечение пополам по объёму','В произвольном тетраэдре ABCD точка M — середина CD. Объясните, почему сечение ABM делит объём пополам.',[
['Какие отрезки замыкают сечение с ребром AB?','AM в ACD и BM в BCD','AC в ACD и BD в BCD','В каждой грани нужна пара точек секущей плоскости.','Треугольник ABM является общим основанием тетраэдров ABMC и ABMD.'],
['Что можно утверждать об их высотах из C и D?','Они равны','Они равны только при CD ⟂ AB','Примените симметрию с центром в середине CD.','Центральная симметрия относительно M сохраняет плоскость ABM и переводит C в D. Поэтому высоты равны, а при общем основании равны и объёмы.']
])
add('805','pyr','Параллелограмм в основании','В пирамиде OABCD с параллелограммом ABCD через AB проходит секущая плоскость. Она содержит среднюю линию PQ грани OCD, где P и Q — середины OC и OD. Найдите отношение объёма части у основания к объёму части у вершины.',[
['Как удобно разрезать часть у O на два тетраэдра?','Плоскостью OAC на OABP и OAPQ','Плоскостью OAB на OABC и OABD','В плоскости сечения проведите диагональ AP трапеции ABPQ.','PQ ∥ CD ∥ AB. После соединения O с диагональю AP два тетраэдра можно сравнить с OABC и OACD.'],
['Какую часть объёма V всей пирамиды занимают OABP и OAPQ?','V/4 и V/8','V/4 и V/4','У OABC и OACD объёмы равны. В первом случае укорочено одно ребро из O, во втором — два.','P — середина OC, значит объём OABP вдвое меньше V/2. Площадь OPQ вчетверо меньше площади OCD при той же высоте из A. Получаем V/8.'],
['Каково отношение объёма нижней части к верхней?','5 к 3','3 к 5','Сначала сложите две доли верхней части.','У O остаётся 3V/8, у основания 5V/8. В требуемом порядке это 5 к 3.']
])
add('808','prism','Формула объёма по трём сечениям','Два основания многогранника лежат в параллельных плоскостях на расстоянии h. Боковые грани — треугольники, трапеции и параллелограммы с вершинами на основаниях. Выразите объём через площади оснований S₁, S₂ и площадь среднего параллельного сечения S₃.',[
['Как зависит площадь A(t) сечения на высоте th от t при 0 ≤ t ≤ 1?','Это многочлен степени не выше двух','Это всегда линейная функция','Координаты пересечения бокового ребра с плоскостью сечения меняются линейно.','Упорядочим вершины вдоль контура. В координатах, параллельных основаниям, каждая вершина имеет вид P + t(Q−P). В формуле площади через сумму ориентированных площадей треугольников все произведения имеют степень не выше двух.'],
['Как восстановить объём из значений A(0), A(1/2), A(1)?','V = h(S₁ + 4S₃ + S₂)/6','V = h(S₁ + S₃ + S₂)/3','Проверьте формулу отдельно для 1, t и t².','Для A = a + bt + ct² среднее на отрезке от 0 до 1 равно a + b/2 + c/3. То же даёт (A(0) + 4A(1/2) + A(1))/6. Умножая на h, получаем объём.']
],'parallel')
add('809','cyl','Пересечение двух цилиндров','Два одинаковых цилиндра радиуса 1 см и высоты больше 2 см пересекаются. Их оси перпендикулярны и встречаются в середине каждой оси. Найдите объём общей части методом параллельных сечений.',[
['Проведём сечение параллельно обеим осям на расстоянии |z| от их плоскости. Что получится при |z| < 1?','Квадрат со стороной 2√(1−z²)','Круг радиуса √(1−z²)','Каждый цилиндр ограничивает ширину полосы по своему направлению.','На данной высоте поперечная хорда каждого цилиндра равна 2√(1−z²). Две взаимно перпендикулярные полосы дают квадрат, а высоты цилиндров достаточны, чтобы их основания не подрезали квадрат.'],
['Каков объём общей части?','16/3 см³','8/3 см³','Интегрируйте площадь квадрата от −1 до 1 или удвойте интеграл от 0 до 1.','A(z) = 4(1−z²). Значит V = 8·[z − z³/3] от 0 до 1, то есть 16/3 см³.']
])
add('810','cone','Конус наименьшего объёма','Конус описан около шара фиксированного радиуса r. При каком угле α у вершины осевого треугольника объём конуса минимален?',[
['Положим x = sin(α/2). Как выразить высоту конуса H?','H = r(1+x)/x','H = r(1−x)/x','В осевом сечении проведите радиус к точке касания с боковой стороной.','Центр вписанной окружности находится от вершины на расстоянии r/x. От него до основания ещё r. Следовательно, H = r/x + r.'],
['Чему пропорционален объём при фиксированном r?','(1+x)²/(x(1−x))','(1+x)/(1−x)','Радиус основания равен H·tg(α/2).','Квадрат радиуса основания равен H²x²/(1−x²). В объёме после подстановки H получаем множитель πr³/3 и дробь (1+x)²/(x(1−x)).'],
['При каком угле достигается минимум?','α = 2arcsin(1/3)','α = arcsin(1/3)','Сравните полученную дробь с 8. Выделите полный квадрат в числителе разности.','(1+x)² − 8x(1−x) = (1−3x)². При 0 < x < 1 минимум равен 8 и достигается только при x = 1/3. Возвращаемся от половины угла к целому.']
],'axis')

// Разделы подготовки к ЕГЭ и практических задач.
add('ЕГЭ 8.15','prism','Средняя линия и объём','Треугольная призма имеет объём 32. Через среднюю линию нижнего основания проведена плоскость, параллельная боковым рёбрам. Найдите объём меньшей треугольной призмы.',[
['Какую часть нижнего основания отсекает средняя линия со стороны вершины?','1/4 площади','1/2 площади','Сравните подобные треугольники по двум сторонам, разделённым пополам.','Масштаб длин равен 1/2, значит отношение площадей равно (1/2)².'],
['Чему равен искомый объём?','8','4','Через концы средней линии проведите в боковых гранях параллели к рёбрам. Сравните высоты призм.','Следы доходят до верхнего основания. Расстояние между основаниями сохраняется, поэтому объём равен 32·1/4 = 8.']
])
add('ЕГЭ 8.26','cone','Прямой угол при вершине','Диаметр основания конуса равен 6. В осевом сечении угол между образующими при вершине прямой. Найдите объём конуса, делённый на π.',[
['Чему равна высота конуса?','3','6','Опустите высоту равнобедренного осевого треугольника.','Высота делит и диаметр, и прямой угол пополам. Получаем прямоугольный треугольник с углом 45°, поэтому высота равна радиусу 3.'],
['Чему равно V/π?','9','27','Вспомните коэффициент при произведении площади основания на высоту конуса.','V/π = r²h/3 = 3²·3/3 = 9.']
],'axis')
add('ЕГЭ 14.17','tetra','Расстояние до среза по серединам','В пирамиде DABC ребро AD перпендикулярно основанию ABC. Даны AD = 2√5, AB = AC = 10 и BC = 4√5. Найдите расстояние от A до плоскости через середины AB, AC и AD.',[
['Как расположено сечение относительно грани BCD?','Параллельно ей, на половине расстояния от A','Перпендикулярно ей','На гранях ABC и ABD проведите средние линии.','Две пересекающиеся стороны сечения параллельны BC и BD. При гомотетии с центром A и коэффициентом 1/2 грань BCD переходит в сечение.'],
['M — середина BC. Каково расстояние от A до (BCD)?','4','2√5','В плоскости ADM опустите из A высоту на DM.','BC ⟂ (ADM), поэтому эта высота перпендикулярна и грани BCD. AM = √(100−20) = 4√5, DM = 10. Из площади ADM получаем AD·AM/DM = 4.'],
['Каково расстояние от A до заданного сечения?','2','8','Примените коэффициент подобия к длине перпендикуляра.','Гомотетия сохраняет направление перпендикуляра и уменьшает расстояние вдвое. Искомая длина равна 4/2.']
])
add('ЕГЭ 14.22','cyl','Две хорды в основаниях','В цилиндре диаметра 20 и высоты 28 плоскость даёт в основаниях хорды длиной 12 и 16. Какие значения может принимать тангенс угла этой плоскости с основанием?',[
['Как далеко каждая хорда от центра своего основания?','8 и 6','6 и 8','Проведите перпендикуляр из центра к каждой хорде. Он делит её пополам.','При радиусе 10 искомые расстояния равны √(100−6²) = 8 и √(100−8²) = 6. Хорды параллельны как следы в параллельных плоскостях.'],
['Каково расстояние между проекциями хорд на одно основание?','2 или 14','Только 2','Хорды могут располагаться с одной стороны от оси или с разных сторон.','В плоскости через ось поперёк хорд горизонтальный отрезок между проекциями середин равен 8−6 или 8+6.'],
['Каковы возможные тангенсы?','2 и 14','1/2 и 1/14','Высота цилиндра — противолежащий катет в нормальном сечении.','Отрезок между серединами хорд лежит в секущей плоскости и перпендикулярен направлению хорд. По его наклону получаем 28/14 = 2 или 28/2 = 14.']
])
add('Практ. 2','tetra','Проверка ошибочного чертежа','В тетраэдре DABC ученик соединил P на DA, Q на DB, R на BC и S на AC. На его чертеже прямые PQ и SR пересекают прямую AB в двух разных точках. Может ли PQRS быть плоским сечением?',[
['Где проверять согласованность двух следов?','На общей прямой AB плоскостей DAB и CAB','На ребре DC','Сначала назовите грань, которой принадлежит каждый отрезок.','PQ лежит в плоскости DAB, SR — в CAB. Если сечение плоское, то обе точки пересечения с AB принадлежат одной секущей плоскости.'],
['Возможен ли показанный результат для внутренних точек рёбер?','Нет, обе прямые должны выйти на AB в одну точку','Да, для каждой грани допустима своя точка на AB','Если прямая имеет с плоскостью две общие точки, то она лежит в плоскости.','Две разные точки на AB заставили бы сечение содержать всё AB и совпасть с гранью DAB. Для исправления продлите PQ до AB и через полученную точку и R проведите след в ABC до AC.']
])
add('Практ. 8','prism','Железнодорожная насыпь','Поперёк прямого участка насыпи получается трапеция с основаниями 12 м и 6 м, высота трапеции 2 м. Найдите объём 10 м насыпи, если сечение постоянно.',[
['Какова площадь поперечного среза?','18 м²','36 м²','Средняя линия трапеции равна полусумме оснований.','Умножаем (12+6)/2 = 9 м на 2 м и получаем 18 м².'],
['Какой объём занимает участок?','180 м³','90 м³','Продольное направление перпендикулярно плоскости сечения.','Модель участка — прямая призма с трапецией в основании. Объём равен площади поперечного сечения, умноженной на длину, то есть 18·10 м³.']
])
add('Практ. 9','prism','Сколько воды проходит за минуту','Река имеет поперечное сечение в виде трапеции шириной 20 м у поверхности и 16 м у дна. Глубина 2 м. Сколько воды проходит через сечение за минуту при скорости 2 м/с?',[
['Какова площадь поперечного сечения?','36 м²','72 м²','Используйте среднюю ширину между дном и поверхностью.','Средняя ширина (20+16)/2 = 18 м. Умножая на глубину 2 м, получаем 36 м².'],
['Каков объём за минуту?','4320 м³','72 м³','Переведите минуту в секунды и найдите длину проходящего слоя воды.','За 60 с вода проходит 120 м. Умножая площадь сечения на это расстояние, получаем 36·120 = 4320 м³.']
])

add("764б","prism","Параллельность плоскости сечения","В правильной призме ABCA₁B₁C₁ докажите, что A₁B₁ параллельна плоскости ABC₁.",[
 ["Какой отрезок плоскости ABC₁ параллелен заданной прямой?","AB","BC₁","Сопоставьте соответствующие рёбра оснований.","В грани ABB₁A₁ противоположные стороны A₁B₁ и AB параллельны."],
 ["Почему A₁B₁ не лежит в секущей плоскости?","Общая прямая (ABB₁) и (ABC₁) — AB","Любая прямая верхнего основания параллельна сечению","Сравните следы двух плоскостей на грани ABB₁A₁.","A₁B₁ лежит в (ABB₁) и не имеет общих точек с AB. Следовательно, A₁B₁ ∥ (ABC₁)."]
]);
add("764г","prism","Угол наклона треугольного сечения","В правильной призме ABCA₁B₁C₁ сторона основания равна 6 см, высота равна 3 см. Определите угол между AB₁C и ABC.",[
 ["Пусть M — середина AC. Какие отрезки задают линейный угол?","MB и MB₁","AB и AB₁","Проведите в обеих плоскостях перпендикуляры к AC из одной точки.","MB ⟂ AC в равностороннем треугольнике. Так как BB₁ ⟂ (ABC), по теореме о трёх перпендикулярах MB₁ ⟂ AC."],
 ["Сколько градусов в угле BMB₁?","30°","60°","В прямоугольном треугольнике MBB₁ найдите отношение BB₁ к MB.","MB = 3√3 см, BB₁ = 3 см. Следовательно, tg ∠BMB₁ = 1/√3 и угол равен 30°."]
]);
add("320","cyl","Диагональ осевого сечения","Ось цилиндра лежит в секущей плоскости. Объясните форму сечения и найдите его диагональ при r = 1,5 м и h = 4 м.",[["Какие отрезки ограничивают сечение?","Два диаметра и две образующие","Два радиуса и две образующие","Где плоскость пересекает каждое основание?","Она проходит через центры обоих кругов. Образующие перпендикулярны основаниям, поэтому получился прямоугольник."],["Какова его диагональ?","5 м","√18,25 м","Для ширины удвойте радиус.","В плоскости сечения по теореме Пифагора получаем √(3² + 4²) = 5 м."]],"axis");
add("321","cyl","Проекции диагонали","В осевом прямоугольнике цилиндра диагональ длиной 48 см отклонена от образующей на 60°. Найдите высоту, радиус и площадь основания.",[["Как найти высоту?","48 cos 60° = 24 см","48 sin 60° = 24√3 см","К указанному углу прилежит образующая.","Высота цилиндра равна проекции диагонали на образующую."],["Чему равны радиус и площадь основания?","12√3 см и 432π см²","24√3 см и 1728π см²","Проекция на основание равна диаметру.","2r = 48 sin 60° = 24√3. Тогда πr² = 432π."]],"axis");
add("322","cyl","Квадрат с диагональю 20","Плоскость через ось цилиндра высекает квадрат. Его диагональ составляет 20 см. Вычислите высоту цилиндра и площадь основания.",[["Каковы стороны квадрата?","h = 2r = 10√2 см","h = 2r = 10 см","Диагональ в √2 раза длиннее стороны.","В сечении h² + h² = 20², поэтому h = 10√2."],["Какова площадь нижнего круга?","50π см²","200π см²","Сторона квадрата проходит через центр основания.","r = h/2 = 5√2 см. Возводим радиус в квадрат и умножаем на π."]],"axis");
add("323","cyl","Равные прямоугольники","Гарантирует ли совпадение формы и размеров осевых сечений двух цилиндров, что их высоты одинаковы?",[["Что можно принять за высоту в прямоугольнике 4 × 6?","Любую из двух длин","Только 6","Попробуйте повернуть рисунок на четверть оборота.","Выбранная сторона станет образующей, а другая — диаметром."],["Какой вывод следует из примера?","Высоты могут различаться","Высоты всегда равны","Составьте две пары из радиуса и высоты.","При r = 2 и h = 6, а также при r = 3 и h = 4 получаем один и тот же прямоугольник."]],"axis");
add("324","cyl","Высота по двум площадям","Осевой прямоугольник цилиндра имеет площадь 10 м², а нижний круг — 5 м². Определите высоту.",[["Как найти радиус основания?","√(5/π) м","√5 м","Используйте площадь круга.","Из πr² = 5 получаем r = √(5/π)."],["Чему равна высота?","√(5π) м","2√(5π) м","Ширина осевого прямоугольника равна 2r.","2rh = 10, поэтому h = 5/r = √(5π)."]],"axis");
add("325","cyl","Углы диагоналей","Площади основания и осевого сечения цилиндра относятся как π√3 к 4. Найдите наклон диагонали к основанию и острый угол диагоналей.",[["Чему равен тангенс наклона диагонали к основанию?","h/(2r) = 1/√3","h/(2r) = √3","Сократите πr²/(2rh) = π√3/4.","Получаем 2r = √3h. Проекция диагонали на основание равна 2r."],["Каковы искомые углы по порядку?","30° и 60°","60° и 30°","Диагонали симметричны относительно прямой через центр, параллельной основанию.","Первый угол равен 30°. Между диагоналями берём меньший угол, равный удвоенному наклону."]],"axis");
add("326","cyl","Отрезок между основаниями","A и B — на окружностях разных оснований цилиндра. Прямая AB удалена от оси на d. Найдите h для r = 10, d = 8, AB = 13 (дм) и d для h = 6, r = 5, AB = 10 (см).",[["Как связаны данные?","AB² = h² + 4(r² − d²)","AB² = h² + r² − d²","Проведите через AB плоскость вдоль оси. В основании найдите половину хорды.","Проекция AB является хордой длиной 2√(r² − d²). Отрезок AB служит диагональю прямоугольного сечения."],["Какие длины получились?","5 дм и 3 см","12 дм и 4 см","В первом случае хорда равна 12, во втором — 8.","h = √(13² − 12²) = 5 дм. Во втором случае d = √(5² − 4²) = 3 см."]]);
add("327","cyl","Почему сечение прямоугольное","Секущая плоскость идёт вдоль оси цилиндра на расстоянии d от неё. Известно, что 0 < d < r. Опишите границу сечения и обоснуйте ответ.",[["Что получится в двух основаниях?","Равные параллельные хорды","Два диаметра","Перенесите нижнее основание вдоль оси на высоту цилиндра.","Обе хорды отстоят от своих центров на d. Их длина равна 2√(r² − d²)."],["Чем соединяются соответствующие концы хорд?","Образующими под прямым углом к хордам","Наклонными отрезками под острым углом к хордам","Плоскость содержит направление оси.","Через каждый конец нижней хорды в плоскости сечения проходит образующая. Она перпендикулярна основанию, поэтому сечение прямоугольное."]]);
add("328","cyl","Площадь по расстоянию до оси","Цилиндр высотой 8 см и радиусом 5 см разрезали параллельно оси в 3 см от неё. Какова площадь разреза?",[["Какова ширина прямоугольника?","8 см","4 см","Опустите перпендикуляр из центра основания к хорде.","Перпендикуляр делит хорду пополам. Каждая половина равна √(25 − 9) = 4 см."],["Чему равна площадь?","64 см²","32 см²","Высота сечения совпадает с образующей.","Перемножаем две стороны сечения, 8 · 8 = 64 см²."]]);
add("329","cyl","Где провести квадратный разрез","Цилиндр имеет радиус 10 см и высоту 12 см. На каком расстоянии от оси нужно провести параллельную ей плоскость, чтобы сечение было квадратом?",[["Какую хорду проводим в основании?","12 см","6 см","Сравните хорду с боковой стороной квадрата.","Сторона квадрата равна образующей, поэтому полная хорда равна 12 см."],["Как далеко плоскость от оси?","8 см","4 см","В основании используйте половину хорды.","Радиус 10 см служит гипотенузой, а катеты равны 6 см и d. Тогда d = √(100 − 36) = 8 см."]]);
add("330","cyl","Радиус по площади разреза","В цилиндре высотой 10 дм на расстоянии 9 дм от оси построили параллельное ей сечение площадью 240 дм². Восстановите радиус.",[["Какова половина хорды в нижнем основании?","12 дм","24 дм","Сначала разделите площадь на высоту.","Ширина сечения равна 240/10 = 24 дм. От центра к середине хорды идёт перпендикуляр."],["Каков радиус?","15 дм","√63 дм","Какая сторона прямоугольного треугольника лежит против прямого угла?","Гипотенуза равна радиусу. Получаем r = √(9² + 12²) = 15 дм."]]);
add("331","cyl","Общая образующая","Вдоль одной образующей цилиндра проведены осевая плоскость и вторая плоскость под углом φ к первой. Найдите отношение площади второго сечения к площади осевого.",[["Где измерить угол φ?","В основании между диаметром и хордой","Между осью и образующей","Рассеките двугранный угол перпендикулярно его ребру.","Общая образующая перпендикулярна основанию, поэтому угол между следами плоскостей равен φ."],["Каково отношение площадей?","cos φ","sin φ","Соедините второй конец хорды с противоположным концом диаметра.","Вписанный угол, опирающийся на диаметр, прямой. Хорда равна 2r cos φ, а высота обоих сечений общая."]]);
add("332","cyl","Сдвиг от оси","Высота цилиндра равна h, площадь осевого прямоугольника равна S. Выразите площадь сечения параллельно оси при смещении на d, где 0 < d < r.",[["Как выразить радиус?","S/(2h)","S/h","В осевой плоскости ширина равна диаметру.","Уравнение 2rh = S даёт r = S/(2h)."],["Какова искомая площадь?","√(S² − 4h²d²)","S − 2hd","Составьте квадрат произведения высоты и хорды.","В основании хорда равна 2√(r² − d²). После умножения на h и подстановки r получаем √(S² − 4h²d²)."]]);
add("333","cyl","Дуга 120°","Параллельная оси плоскость на расстоянии d от неё высекает в основании цилиндра хорду с меньшей дугой 120°. Выразите площадь сечения через d и высоту h.",[["Как найти половину хорды?","d tg 60°","d sin 60°","Расстояние d служит прилежащим катетом.","Перпендикуляр к хорде делит центральный угол пополам. Половина хорды равна d√3."],["Какова площадь?","2√3dh","√3dh","Удвоили ли вы найденный катет?","Умножаем длину хорды 2√3d на длину образующей h."]]);
add("334","cyl","Дуга 60°","Высота цилиндра 10√3 см. Плоскость вдоль оси, удалённая от неё на 2 см, отсекает дугу основания в 60°. Найдите площадь сечения.",[["Чему равна вся хорда?","4/√3 см","4√3 см","Возьмите половину центрального угла.","Половина хорды равна 2 tg 30° = 2/√3 см."],["Чему равна площадь прямоугольника?","40 см²","120 см²","Умножьте ширину на образующую.","В произведении (4/√3) · 10√3 множители √3 сокращаются."]]);
add("335","cyl","Два перпендикулярных сечения","Через общую образующую цилиндра проведены перпендикулярные плоскости. Каждая высекает прямоугольник площади S. Найдите площадь осевого сечения.",[["Какая фигура образована в основании двумя хордами и отрезком между их свободными концами?","Прямоугольный равнобедренный треугольник","Равносторонний треугольник","Посмотрите на плоскость, перпендикулярную общей образующей.","Хорды равны как основания равновеликих прямоугольников общей высоты. Угол между ними прямой."],["Какова площадь осевого прямоугольника?","S√2","2S","Гипотенуза вписанного треугольника служит диаметром.","Диаметр длиннее каждой хорды в √2 раза. Высота всех сечений одинакова."]]);
add("337","cyl","Развёртка и осевое сечение","Известна площадь S боковой поверхности цилиндра. Найдите площадь прямоугольника в осевой плоскости.",[["Какие ширины сравниваем у развёртки и сечения?","2πr и 2r","πr и 2r","При разворачивании боковой поверхности измеряют всю окружность.","Ширина развёртки равна длине окружности, а осевого сечения — диаметру."],["Какова площадь сечения?","S/π","S/(2π)","Высота у прямоугольников одна.","Из S = 2πrh находим 2rh = S/π."]],"axis");
add("341","cyl","От угла к боковой поверхности","Площадь основания цилиндра равна S. Диагональ осевого сечения образует с образующей угол φ. Вычислите площадь боковой поверхности.",[["Как выразить высоту?","2r ctg φ","2r tg φ","Напротив угла φ лежит диаметр.","В осевой плоскости tg φ = 2r/h, откуда h = 2r ctg φ."],["Какова площадь боковой поверхности?","4S ctg φ","2S ctg φ","Подставьте h в произведение 2πrh.","Получаем 4πr² ctg φ. Площадь круга πr² равна S."]],"axis");
add("344","cyl","Вращение квадрата","Квадрат со стороной a вращают вокруг одной стороны. Найдите площади осевого сечения, боковой и полной поверхностей полученного цилиндра.",[["Какова площадь осевого сечения?","2a²","a²","В осевой плоскости квадрат оказывается по обе стороны от оси.","Высота равна a, а диаметр равен 2a. Их произведение равно 2a²."],["Каковы площади боковой и полной поверхностей?","2πa² и 4πa²","2πa² и 3πa²","Прибавьте площади обоих оснований.","Площадь развёртки равна 2πa · a. Два круга добавляют ещё 2πa²."]],"axis");
add("346","cone","Половина осевого треугольника","Конус высотой 15 см имеет основание радиуса 8 см. Проведите осевое сечение и найдите образующую.",[["Какие катеты появятся после проведения высоты?","8 см и 15 см","16 см и 15 см","Высота делит диаметр пополам.","Берём одну половину равнобедренного треугольника. В ней катетами служат радиус и высота."],["Чему равна образующая?","17 см","23 см","Образующая лежит напротив прямого угла.","По теореме Пифагора её длина равна √(8² + 15²) = 17 см."]],"axis");
add("347","cone","Проекция образующей","Длина образующей конуса 12 см. В осевой плоскости определите площадь основания при наклоне образующей к основанию на 30°, 45° и 60°.",[["Как выразить радиус через угол α?","12 cos α","12 sin α","Найдите проекцию образующей на основание.","Радиус образует с образующей заданный угол и прилежит к нему."],["Каковы площади в указанном порядке?","108π, 72π, 36π см²","36π, 72π, 108π см²","При росте угла уменьшается радиус.","В выражение 144π cos² α подставляем 3/4, 1/2 и 1/4 вместо квадрата косинуса."]],"axis");
add("348","cone","На какой высоте разрезать конус","Конус имеет высоту 8 дм. На каком расстоянии от вершины параллельный основанию разрез даст половину, а затем четверть площади основания?",[["Как связана доля площади с расстоянием x от вершины?","Доля равна (x/8)²","Доля равна x/8","Проведите через ось вспомогательную плоскость и сравните два треугольника.","Линейные размеры относятся как x к 8, а площади кругов — как квадраты радиусов."],["Какие расстояния нужны?","4√2 дм и 4 дм","4 дм и 2 дм","Умножьте высоту на квадратный корень из каждой доли.","Получаем 8√(1/2) = 4√2 и 8√(1/4) = 4. Оба расстояния отсчитываются от вершины."]],"parallel");
add("349","cone","Прямой угол при вершине","Радиус основания конуса 5 см. Вычислите площадь его осевого сечения, если треугольник сечения прямоугольный.",[["Какова высота конуса?","5 см","10 см","Равные образующие образуют прямой угол.","Высота из вершины делит треугольник на два прямоугольных с углами 45°. Поэтому h = r."],["Какова площадь треугольника?","25 см²","12,5 см²","Основанием всего треугольника служит диаметр.","Половина произведения диаметра 10 см на высоту 5 см равна 25 см²."]],"axis");
add("350","cone","Две образующие конуса","В осевой плоскости получается равносторонний треугольник со стороной 2r. Найдите площади сечений по двум образующим с углом между ними 30°, 45° и 60°.",[["Как выразить площадь через угол φ между образующими?","2r² sin φ","(r² sin φ)/2","Обе стороны в формуле площади равны 2r.","Секущая плоскость содержит две образующие и хорду. Половина произведения образующих равна 2r²."],["Что получаем для трёх углов?","r², √2r², √3r²","√3r², √2r², r²","При возрастании острого угла синус растёт.","Умножаем 2r² последовательно на 1/2, √2/2 и √3/2."]]);
add("351","cone","Прямой угол между образующими","В конусе высоты h образующая отклонена от оси на 60°. Найдите площадь сечения по паре перпендикулярных образующих.",[["Какова длина каждой образующей?","2h","2h/√3","В осевом сечении высота прилежит к углу 60°.","Из cos 60° = h/l получаем l = 2h."],["Какова площадь сечения через эти образующие?","2h²","4h²","Теперь перейдите в плоскость заданной пары.","Здесь образующие служат катетами, поэтому площадь равна (2h · 2h)/2."]]);
add("352","cone","Высота по площади треугольника","Площадь осевого треугольника конуса 6 дм², площадь основания 8 дм². Восстановите высоту.",[["Какие два уравнения верны?","rh = 6 и πr² = 8","2rh = 6 и πr² = 8","Треугольник занимает половину прямоугольника тех же ширины и высоты.","Основание треугольника равно 2r. Его площадь равна rh, а площадь круга равна πr²."],["Чему равна высота?","3√(2π)/2 дм","3√(2π) дм","Подставьте r = √(8/π) в h = 6/r.","Высота равна 6√(π/8), что после упрощения даёт 3√(2π)/2 дм."]],"axis");
add("353","cone","Вершина и хорда","У конуса образующая l и радиус r. Сечение задано вершиной и хордой основания. Найдите его площадь для дуг 60° и 90°, стянутых хордой.",[["Чему равна длина хорды b в каждом случае?","r и r√2","r√3 и 2r","В основании проведите радиусы к обоим концам хорды.","Хорда равна 2r sin(α/2), где α — меньший центральный угол."],["Каковы площади сечений по порядку?","r√(4l² − r²)/4 и r√(2l² − r²)/2","r√(4l² − r²)/2 и r√(2l² − r²)","В плоскости сечения опустите из вершины высоту на середину хорды.","Высота равна √(l² − b²/4), а площадь равна b√(4l² − b²)/4. Подставляем две найденные хорды."]]);
add("354","cone","Наклон треугольного сечения","Высота конуса PO равна 10 см. Хорда AB стягивает дугу 60°. Найдите площадь PAB при наклоне этой плоскости к основанию на 30°, 45° и 60°.",[["M — середина AB. Где виден угол наклона α?","В плоскости POM, это ∠PMO","В плоскости PAB, это ∠PAB","Проведите в обеих плоскостях перпендикуляры к AB.","OM и PM перпендикулярны AB. Из прямоугольного треугольника POM получаем OM = 10 ctg α, PM = 10/sin α."],["Как найти половину хорды AM?","OM/√3","OM√3","Сколько градусов в угле AOM?","В основании ∠AOM = 30°, поэтому AM = OM tg 30°."],["Чему равны площади в указанном порядке?","200, 100√6/3 и 200√3/9 см²","100, 50√6/3 и 100√3/9 см²","Основание треугольника PAB равно 2AM.","Площадь равна AM · PM = 100 ctg α/(√3 sin α). Подстановка трёх углов даёт указанные числа."]]);
add("355","cone","Почему в сечении круг","Плоскость пересекает высоту PO конуса под прямым углом в точке K внутри отрезка PO. Радиус основания r. Обоснуйте форму сечения и выразите его радиус.",[["Как эта плоскость расположена относительно основания?","Параллельна ему","Перпендикулярна ему","Обе плоскости перпендикулярны PO.","Для точки A окружности основания образующая PA пересекает сечение в B. В плоскости POA имеем KB ∥ OA."],["Какое множество получаем из всего круга основания?","Круг с центром K радиуса r · PK/PO","Круг с центром K радиуса r · PO/PK","Вспомните гомотетию с центром P.","По подобию PKB и POA весь круг основания переходит в сечение с коэффициентом PK/PO. Обратно, лучи из P через сечение попадают в основание."]],"parallel");
add("356","cone","Два параллельных разреза","В конусе перпендикулярно оси проведены две плоскости на расстояниях x и y от вершины. Обоснуйте отношение площадей сечений.",[["В каком отношении радиусы первого и второго кругов?","x/y","y/x","Сравните половины осевых треугольников.","В осевой плоскости два подобных прямоугольных треугольника имеют высоты x и y."],["Как связаны площади?","S₁/S₂ = x²/y²","S₁/S₂ = x/y","Сократите π в отношении площадей.","Формула площади круга даёт S₁/S₂ = (r₁/r₂)² = (x/y)²."]],"parallel");
add("359","cone","Угол из развёртки","Развёртка конуса — сектор угла α. Найдите угол φ при вершине осевого треугольника для α, равного 180°, 90° и 60°.",[["Радиус сектора равен l. Как найти r/l?","α/360°","α/180°","Дуга развёртки равна окружности основания.","Из 2πl · α/360° = 2πr получаем отношение r/l."],["Какие значения принимает φ?","60°, 2 arcsin(1/4), 2 arcsin(1/6)","30°, arcsin(1/4), arcsin(1/6)","Радиус лежит напротив половины угла при вершине.","В осевой плоскости sin(φ/2) = r/l. Подставляем 1/2, 1/4 и 1/6 и удваиваем углы."]],"axis");
add("362","cone","Полная поверхность конуса","Осевой треугольник имеет площадь 0,6 см² при высоте 1,2 см. Вычислите площадь всей поверхности конуса.",[["Каковы радиус и образующая?","0,5 см и 1,3 см","1 см и 1,3 см","Площадь треугольника равна rh.","Радиус равен 0,6/1,2 = 0,5 см. По теореме Пифагора l = √(0,5² + 1,2²) = 1,3 см."],["Чему равна искомая площадь?","0,9π см²","0,65π см²","Кроме боковой поверхности учтите круг основания.","Площадь равна πr(l + r) = π · 0,5 · 1,8."]],"axis");
add("366","frustum","Разность радиусов","Усечённый конус имеет высоту 4 см. Радиусы кругов равны 3 и 6 см. Через осевое сечение найдите образующую.",[["Какова проекция боковой стороны трапеции на большее основание?","3 см","6 см","Проведите обе высоты трапеции из концов меньшего основания.","Разность диаметров делится на две равные части, (12 − 6)/2 = 3 см."],["Какова длина боковой стороны?","5 см","7 см","Возьмите катеты 3 см и 4 см.","В плоскости трапеции по теореме Пифагора l = √(3² + 4²) = 5 см."]],"axis");
add("367","frustum","Осевой разрез усечённого конуса","У усечённого конуса радиусы равны 5 и 11 см, а образующая равна 10 см. Найдите высоту и площадь осевого разреза.",[["Чему равна высота трапеции?","8 см","6 см","Проекция боковой стороны равна разности радиусов.","По теореме Пифагора h = √(10² − 6²) = 8 см."],["Какова площадь трапеции?","128 см²","64 см²","Вспомните, что основания трапеции являются диаметрами.","Площадь равна (10 + 22) · 8/2 = 128 см²."]],"axis");
add("368","frustum","Образующая под углом 45°","В усечённом конусе радиусы R > r, угол между образующей и основанием равен 45°. Вычислите площадь осевого сечения.",[["Какова высота?","R − r","R + r","Выделите прямоугольный треугольник у края осевой трапеции.","При угле 45° катеты равны. Горизонтальный катет равен разности радиусов."],["Какова площадь?","R² − r²","(R − r)²","Найдите среднюю линию трапеции.","Полусумма диаметров равна R + r. Умножая её на R − r, получаем разность квадратов."]],"axis");
add("369","cone","Плоскость через середину высоты","Боковая поверхность конуса имеет площадь 80 см². Посередине высоты конус разрезали параллельно основанию. Найдите площадь боковой поверхности оставшейся усечённой части.",[["Какую долю исходной боковой поверхности содержит малый конус?","1/4","1/2","У малого конуса уменьшаются и радиус, и образующая.","В осевой плоскости коэффициент подобия равен 1/2, поэтому произведение πrl уменьшается в 4 раза."],["Какая площадь осталась?","60 см²","40 см²","Вычтите площадь малого конуса из 80.","Верхняя часть занимает 20 см². Разность 80 − 20 равна 60 см²."]],"parallel");
add("372","sphere","Хорда в центральной плоскости","Хорда AB сферы не проходит через её центр O. Точка M лежит на AB. Докажите равносильность двух условий — M делит хорду пополам и OM ⟂ AB.",[["Какую плоскость удобно провести?","Через O, A и B","Параллельную AB и не содержащую O","Нужен один чертёж с двумя радиусами и хордой.","В центральном сечении OA = OB, поэтому треугольник OAB равнобедренный."],["Почему верны оба направления?","Медиана и высота к основанию совпадают","Любая медиана любого треугольника является высотой","Используйте равенство радиусов.","В равнобедренном треугольнике медиана из O перпендикулярна основанию. Единственность перпендикуляра даёт обратное утверждение."]]);
add("373","sphere","Середина хорды","M делит пополам хорду AB сферы с центром O. Найдите OM для пар (R, AB) = (50, 40) см и (15, 18) мм. Найдите AB при R = 10 дм и OM = 60 см. Выразите AM при R = a и OM = b.",[["Как связаны длины в плоскости OAB?","AM = √(a² − b²)","AM = √(a² + b²)","OA — гипотенуза.","В прямоугольном треугольнике OMA имеем OA² = OM² + AM²."],["Какие численные результаты получатся по порядку?","10√21 см, 12 мм, 16 дм","30 см, 12 мм, 8 дм","Используйте половину каждой хорды и переведите 60 см в 6 дм.","Вычисляем √(2500 − 400), √(225 − 81) и 2√(100 − 36)."]]);
add("374","sphere","Расстояние до прямой","Точки A и B на сфере радиуса R удалены друг от друга на m. Найдите расстояние от центра O до прямой AB.",[["Куда опустить перпендикуляр из центра?","В середину хорды AB","В один из концов хорды","Рассмотрите окружность в плоскости через центр и хорду.","Радиусы к A и B равны. Основание перпендикуляра делит AB пополам."],["Каково это расстояние?","√(R² − m²/4)","√(R² − m²)","Катет вдоль хорды равен m/2.","По теореме Пифагора d² = R² − (m/2)². При m = 2R получаем нуль."]]);
add("375","ball","Площадь кругового разреза","Шар радиуса 41 дм разрезан на расстоянии 9 дм от центра. Найдите площадь круга в плоскости разреза.",[["Каков радиус этого круга?","40 дм","32 дм","Соедините центр шара с центром круга и точкой его границы.","Перпендикуляр к секущей плоскости и радиус сечения дают катеты. Получаем √(41² − 9²) = 40 дм."],["Какова площадь сечения?","1600π дм²","1681π дм²","Используйте радиус меньшего круга.","Площадь круга в секущей плоскости равна π · 40²."]]);
add("376","sphere","Треугольник на сфере","Сфера радиуса 13 см проходит через вершины треугольника со сторонами 6, 8 и 10 см. На каком расстоянии от центра проходит плоскость треугольника?",[["Каков радиус окружности в плоскости треугольника?","5 см","10 см","Сравните 6² + 8² и 10².","Треугольник прямоугольный. Гипотенуза служит диаметром описанной окружности сечения."],["Каково расстояние до плоскости?","12 см","8 см","Центр окружности — проекция центра сферы на плоскость.","В перпендикулярной плоскости имеем d² = 13² − 5² = 144."]]);
add("377","sphere","Диагональ вписанного прямоугольника","На сфере радиуса 10 см расположены все вершины прямоугольника с диагональю 16 см. Найдите расстояние от центра сферы до его плоскости.",[["Что даёт диагональ в плоскости прямоугольника?","Диаметр сечения 16 см","Радиус сечения 16 см","Вспомните, под каким углом видна диагональ из другой вершины.","Прямой вписанный угол опирается на диаметр. Радиус окружности равен 8 см."],["Каково расстояние до плоскости?","6 см","2 см","Вспомните связь квадрата радиуса с квадратами двух катетов.","По теореме Пифагора d = √(100 − 64) = 6 см."]]);
add("378","sphere","Касание трёх сторон","Стороны треугольника длиной 10, 10 и 12 см касаются сферы радиуса 5 см. Определите удаление центра сферы от плоскости треугольника.",[["Каков радиус окружности сечения?","3 см","6 см","Это вписанная окружность. Разделите площадь на полупериметр.","Высота к основанию равна 8 см, площадь 48 см², полупериметр 16 см. Получаем 48/16 = 3 см."],["Чему равно расстояние до плоскости?","4 см","2 см","Из точки касания проведите радиусы сферы и сечения.","Катеты равны 3 см и d, а гипотенуза равна 5 см. Отсюда d = 4 см."]]);
add("379","sphere","Треугольник со сторонами 13, 14, 15","Сфера радиуса 5 см касается каждой стороны треугольника со сторонами 13, 14, 15 см. Найдите расстояние от её центра до его плоскости.",[["Каков радиус окружности, вписанной в треугольник?","4 см","3 см","Найдите площадь по формуле Герона, затем разделите её на 21.","Площадь равна √(21 · 8 · 7 · 6) = 84 см². Радиус сечения равен 84/21 = 4 см."],["Как далеко центр сферы от плоскости?","3 см","1 см","Радиус сферы является гипотенузой.","Перпендикуляр к секущей плоскости имеет длину √(5² − 4²) = 3 см."]]);
add("380","sphere","Сечение в плоскости ромба","Все стороны ромба касаются сферы радиуса 10 см. Диагонали ромба равны 15 и 20 см. На каком расстоянии от центра сферы лежит ромб?",[["Найдите радиус окружности в плоскости ромба.","6 см","7,5 см","Выразите сторону через половины диагоналей.","Сторона равна 12,5 см, полупериметр 25 см. Делим площадь ромба 15 · 20/2 = 150 см² на 25 см."],["Каково расстояние до плоскости ромба?","8 см","4 см","Сравните радиусы сферы и её сечения.","Искомое расстояние равно √(10² − 6²) = 8 см."]]);
add("381","sphere","Окружность, точка или пустое множество","OH — высота тетраэдра OABC. Исследуйте пересечение сферы с центром O и плоскости ABC для пар (радиус, OH) в сантиметрах — (60, 60), (300, 95), (50, 45), (35, 40).",[["При каком условии пересечение является окружностью?","OH < R","OH ≤ R","Что произойдёт при равенстве?","Если OH = R, радиус сечения обращается в нуль, общая точка одна."],["Каковы результаты по порядку?","Точка, окружность, окружность, нет общих точек","Окружность, точка, окружность, нет общих точек","Сравните второе число с первым в каждой паре.","При 60 = 60 имеем касание. При 95 < 300 и 45 < 50 сфера пересечена по окружности. При 40 > 35 плоскость проходит вне сферы."]]);
add("382","ball","Площадь и обратная задача","Плоскость удалена от центра шара на d. Найдите площадь сечения при R = 12 см, d = 8 см. Затем восстановите R при площади 12 см² и d = 2 см.",[["Какова первая площадь?","80π см²","16π см²","Вычитайте квадраты, поскольку радиус сечения и d взаимно перпендикулярны.","Площадь равна π(R² − d²) = π(144 − 64)."],["Каков радиус второго шара?","√(4 + 12/π) см","4 см","Из площади сечения получите квадрат его радиуса.","При площади 12 см² квадрат радиуса круга равен 12/π. К нему нужно прибавить 2² и извлечь корень."]]);
add("383","sphere","Конус внутри шара","Радиус R сферы разделён пополам перпендикулярной ему плоскостью. Определите радиус сечения и площадь боковой поверхности конуса с вершиной в центре сферы и основанием в этом сечении.",[["Каков радиус круга?","R√3/2","R/2","Расстояние до плоскости равно R/2.","По теореме Пифагора радиус круга равен √(R² − R²/4)."],["Какова боковая площадь конуса?","πR²√3/2","3πR²/4","Образующая идёт от центра сферы до точки на ней.","Длина образующей равна R. По формуле πrl получаем πR²√3/2."]]);
add("384","sphere","Наклон диаметра к сечению","Через конец диаметра сферы проведена плоскость под углом α к этому диаметру. Найдите длину окружности сечения для R = 2 см, α = 30° и для R = 5 м, α = 45°.",[["Как выразить радиус сечения?","R cos α","R sin α","Спроецируйте на плоскость радиус, проведённый в данную точку.","Центр сферы проектируется в центр сечения. Проекция радиуса имеет длину R cos α."],["Каковы длины двух окружностей?","2π√3 см и 5π√2 м","π√3 см и 5π√2/2 м","Используйте длину всей окружности.","В выражение 2πR cos α подставляем соответствующие радиусы и углы."]]);
add("385","ball","Сечение под углом к касательной","В точке A сферы радиуса R касательная плоскость образует угол φ с секущей плоскостью через A. Рассчитайте площадь сечения шара.",[["Пусть K — проекция центра O на секущую плоскость. Чему равно AK?","R sin φ","R cos φ","OA и OK направлены по нормалям к плоскостям.","При φ < 90° в треугольнике OAK угол AOK равен φ, поэтому AK = R sin φ. При φ = 90° сечение центральное."],["Чему равна площадь?","πR² sin² φ","πR² sin φ","Квадрат относится ко всему выражению для AK.","В секущей плоскости K — центр круга, поэтому площадь равна π · AK²."]]);
add("386","sphere","Сечение двугранного угла","В двугранный угол 120° вписана сфера. Расстояние от её центра O до ребра равно a. Определите радиус и расстояние между точками касания.",[["Как выбрать плоскость сечения?","Через O перпендикулярно ребру","Через O параллельно обеим граням","Нужен линейный угол величиной 120°.","Плоскость содержит оба радиуса в точки касания. Из вершины линейного угла к центру идёт биссектриса длины a."],["Каковы обе искомые длины?","Обе равны a√3/2","Радиус равен a/2, расстояние равно a","Найдите синус половины линейного угла. Затем определите угол между радиусами к точкам касания.","Радиус равен a sin 60°. Два радиуса образуют угол 180° − 120° = 60°, поэтому концы радиусов удалены друг от друга на один радиус."]]);
add("389","ball","Сфера и большой круг","Центральное сечение шара занимает 9 м². Определите площадь поверхности этого шара.",[["Какая величина равна 9 м²?","πR²","4πR²","Сравните радиус шара и радиус круга с центром в той же точке.","В центральной плоскости получается круг радиуса R."],["Какова площадь поверхности?","36 м²","18 м²","Во сколько раз 4πR² больше πR²?","Умножаем площадь большого круга на 4 и получаем 36 м²."]],"axis");
add("393","sphere","Параллельные окружности","Две параллельные плоскости на расстоянии 3 см друг от друга пересекают сферу по окружностям радиусов 9 и 12 см. Найдите площадь сферы.",[["Как записать равенство для радиуса, если x — расстояние от центра до плоскости большей окружности?","12² + x² = 9² + (x + 3)²","12² + (x + 3)² = 9² + x²","При R ≥ 12 расстояние до меньшего круга не меньше √63, то есть больше 3.","Плоскости лежат по одну сторону центра. Меньшая окружность находится дальше от центра на 3 см."],["Какова площадь сферы?","900π см²","225π см²","Найдите x, затем R².","Уравнение даёт 6x = 54, откуда x = 9. Тогда R² = 144 + 81 = 225 и 4πR² = 900π."]],"parallel");
add("394","sphere","Одна общая точка сечений","Две перпендикулярные плоскости пересекают сферу по окружностям радиусов r₁ и r₂. У окружностей одна общая точка A. Выразите площадь сферы.",[["Как расположена линия пересечения плоскостей?","Касается сферы в A","Проходит через центр сферы","Сколько точек сферы лежит одновременно в обеих плоскостях?","На общей прямой есть ровно одна точка сферы. Вспомогательная плоскость через A перпендикулярно прямой содержит центр сферы и центры окружностей."],["Какова площадь сферы?","4π(r₁² + r₂²)","4π(r₁ + r₂)²","В этой вспомогательной плоскости проведите радиусы сечений к A.","Радиусы сечений служат соседними сторонами прямоугольника. Его диагональ от A до центра сферы равна R, поэтому R² = r₁² + r₂²."]]);
add("IV.1","cyl","Плоскость через образующую","Какой угол с основанием цилиндра образует любая плоскость через его образующую?",[["Как направлена образующая?","Перпендикулярно основанию","Параллельно основанию","Сравните образующую с осью цилиндра.","Образующая параллельна оси, а ось перпендикулярна основанию."],["Каков угол между плоскостями?","90°","45°","Вспомните признак перпендикулярности плоскостей.","Плоскость содержит прямую, перпендикулярную плоскости основания. Этого достаточно для прямого угла между ними."]]);
add("IV.2","cyl","Плоскость вдоль образующей","Как выглядит невырожденное сечение цилиндра плоскостью, параллельной направлению его образующих?",[["Что находится в основаниях?","Две параллельные равные хорды","Две хорды разной длины","Мысленно перенесите одно основание вдоль оси на другое.","При таком параллельном переносе секущая плоскость переходит в себя."],["Что образуется в секущей плоскости?","Прямоугольник","Трапеция с разными основаниями","Проверьте углы между хордами и образующими.","Две образующие перпендикулярны основаниям цилиндра, поэтому все углы сечения прямые."]]);
add("IV.3","cyl","Две хорды в разных основаниях","В разных основаниях цилиндра выбраны непараллельные хорды. Может ли расстояние между этими отрезками совпасть с высотой h, оказаться больше неё или меньше?",[["Когда расстояние равно h?","Когда одна хорда пересекает проекцию другой на своё основание","Только если хорды параллельны","Спроектируйте верхнюю хорду вдоль оси.","В точке пересечения можно провести вертикальный отрезок длины h. Например, подходят непараллельные диаметры."],["Что получится, если проекции отрезков на одно основание не пересекаются?","Расстояние больше h, меньше h быть не может","Расстояние меньше h","Постройте сечение через осевое направление и кратчайший соединяющий отрезок.","Квадрат длины этого отрезка равен h² + d², где d — расстояние между проекциями. При d > 0 длина строго больше h."]]);
add("IV.6","cone","Через вершину конуса","Какую фигуру вырезает плоскость, проходящая через вершину конуса и внутреннюю точку его основания?",[["Что лежит в плоскости основания?","Хорда","Только радиус","Прямая пересекает внутренность круга.","Два конца хорды соединяются с вершиной конуса."],["Какова форма сечения?","Равнобедренный треугольник","Обязательно равносторонний треугольник","Сравните отрезки от вершины до концов хорды.","Оба отрезка являются образующими одной длины. Длина хорды может меняться."]]);
add("IV.8","sphere","Поместится ли треугольник","Могут ли вершины прямоугольного треугольника с катетами 4 и 2√2 см лежать на сфере радиуса √5 см?",[["Какой радиус окружности нужен в плоскости треугольника?","√6 см","√3 см","Найдите половину гипотенузы.","Гипотенуза равна √(16 + 8) = 2√6 см. Она служит диаметром сечения."],["Возможно ли такое сечение?","Нет","Да","Сравните √6 и √5.","Любая окружность сечения имеет радиус, не превосходящий радиуса сферы. Здесь √6 > √5."]]);
add("IV.10","sphere","Откуда виден прямой угол","Опишите все точки M пространства, из которых отрезок AB виден под прямым углом.",[["Что получается в любой фиксированной плоскости через AB?","Окружность с диаметром AB без точек A и B","Весь круг с диаметром AB","Примените теорему о вписанном прямом угле и обратную ей.","В плоскости AMB прямой угол опирается на диаметр AB. Верно и обратное."],["Каково множество в пространстве?","Сфера с диаметром AB без его концов","Шар с диаметром AB без его концов","Поворачивайте плоскость вокруг AB.","Все такие окружности вместе образуют поверхность сферы. В концах отрезка угол AMB не определён."]],"axis");
add("396","cyl","Плоскость через середину радиуса","Площадь осевого сечения цилиндра S. Плоскость перпендикулярна радиусу основания и делит его пополам. Найдите площадь сечения.",[["Какова ширина прямоугольника при радиусе r?","r√3","r√3/2","В основании проведите хорду через середину радиуса.","Хорда перпендикулярна радиусу. Её длина равна 2√(r² − r²/4) = r√3."],["Какова площадь сечения?","S√3/2","S/2","Сравните ширину с диаметром.","Плоскость параллельна оси, поэтому высота сохранилась. Отношение площадей равно r√3/(2r)."]]);
add("397","cyl","Наклонный прямоугольник","Стороны AB и CD прямоугольника ABCD — хорды разных оснований цилиндра высотой a. Дано AB = a, наклон BC к основанию равен 60°. Найдите радиус цилиндра.",[["Чему равна длина проекции BC на основание?","a/√3","a√3","Рассмотрите вертикальную плоскость через BC.","Против угла 60° лежит высота a, поэтому проекция BC равна a ctg 60°."],["Каков радиус?","a/√3","2a/√3","Спроектируйте весь прямоугольник на нижнее основание.","Проекция — вписанный прямоугольник со сторонами a и a/√3, поскольку AB перпендикулярна BC и направлению проекции. Диаметр равен √(a² + a²/3) = 2a/√3."]]);
add("398","cyl","Предел смещения плоскости","Плоскость идёт вдоль оси цилиндра на расстоянии, равном радиусу. Докажите, что она содержит ровно одну образующую цилиндра.",[["Каков след этой плоскости в нижнем основании?","Одна точка касания с кругом","Хорда положительной длины","Сравните расстояние от центра до прямой с радиусом.","В плоскости основания линия пересечения касается окружности, общая точка единственна."],["Что соединяет две точки касания в основаниях?","Одна образующая","Две разные образующие","Верхняя точка получается переносом нижней вдоль оси.","Обе точки лежат на одной образующей. Любая другая общая образующая дала бы вторую точку касания внизу."]]);
add("400","cyl","Отношение площадей цилиндра","Найдите отношение полной площади цилиндра к боковой, если осевое сечение — квадрат или прямоугольник со сторонами в отношении 1 к 2. Учтите обе ориентации.",[["Какова общая формула отношения полной площади к боковой?","1 + r/h","1 + 2r/h","К боковой площади добавляют два основания.","Делим 2πrh + 2πr² на 2πrh, получаем 1 + r/h."],["Какие значения возможны?","Для квадрата 3/2, для второго случая 2 или 5/4","Для квадрата 2, для второго случая 3 или 3/2","В сечении сравнивают высоту с диаметром.","При h = 2r имеем 3/2. При h = r получаем 2, а при h = 4r получаем 5/4."]],"axis");
add("401","cyl","Круг вокруг осевого сечения","Около прямоугольника осевого сечения описан круг, площадь которого равна площади боковой поверхности цилиндра. Найдите все отношения r/h.",[["Какое уравнение выражает условие?","2rh = r² + h²/4","2rh = 4r² + h²","Радиус круга равен половине диагонали прямоугольника.","Диагональ равна √(4r² + h²). Приравниваем площади и сокращаем π."],["Какие значения принимает r/h?","1 − √3/2 или 1 + √3/2","Только 1 + √3/2","Проверьте знак меньшего корня.","Для x = r/h получаем x² − 2x + 1/4 = 0. Оба корня положительны и подходят."]],"axis");
add("402","cyl","Наибольшая боковая площадь","У осевого прямоугольника цилиндра периметр 2p. Подберите высоту и радиус так, чтобы площадь боковой поверхности была наибольшей.",[["Какую величину нужно увеличить при условии h + 2r = p?","Произведение h · 2r","Разность h − 2r","Сравните площадь прямоугольника с боковой поверхностью.","Площадь боковой поверхности равна π · h · 2r, множитель π постоянен."],["При каких размерах достигается максимум?","h = p/2 и r = p/4","h = p/3 и r = p/3","При фиксированной сумме произведение положительных чисел максимально, когда они равны.","Из (h − 2r)² ≥ 0 получаем 8rh ≤ p². Равенство достигается при h = 2r."]],"axis");
add("403","cyl","Сечение стакана","Открытый цилиндрический стакан высотой 16 см имеет внутренний радиус 5 см. Дно и стенки толщиной 1 см. По осевому сечению определите площадь всей поверхности стакана.",[["Какие размеры нужны для двух боковых поверхностей?","Снаружи r = 6, h = 16, внутри r = 5, h = 15","Снаружи r = 6, h = 16, внутри r = 5, h = 16","В осевой плоскости покажите толщину дна.","Внутренняя высота на 1 см меньше наружной. Две боковые поверхности дают 2π(6 · 16 + 5 · 15) = 342π см²."],["Какова полная площадь?","414π см²","403π см²","Помимо двух сторон дна учтите верхнее кольцо стенки.","Горизонтальные участки добавляют π(36 + 25 + 36 − 25) = 72π см². Всего 414π см²."]],"axis");
add("405","cone","Три перпендикулярные образующие","У конуса нашлись три попарно перпендикулярные образующие длины l. Найдите косинус угла φ при вершине осевого треугольника.",[["Каков радиус основания?","l√(2/3)","l/√2","Соедините основания трёх образующих попарно в плоскости основания.","Каждая сторона полученного правильного треугольника равна l√2. Радиус описанной окружности равен стороне, делённой на √3."],["Чему равен cos φ?","−1/3","1/3","В осевой плоскости sin(φ/2) = r/l.","Используем cos φ = 1 − 2 sin²(φ/2) = 1 − 4/3. Угол при вершине тупой."]],"axis");
add("406","cone","Две площади конуса","Пусть S₁ — площадь основания конуса, S₀ — площадь боковой поверхности. Выразите площадь осевого треугольника.",[["Чему равна эта площадь через r и высоту h?","rh","2rh","Основание треугольника равно диаметру.","Искомая площадь равна 2rh/2. Образующая l удовлетворяет h² = l² − r²."],["Как выразить rh через площади?","√(S₀² − S₁²)/π","(S₀ − S₁)/π","Возведите в квадрат равенства S₀ = πrl и S₁ = πr².","Разность квадратов равна π²r²(l² − r²) = π²r²h². Извлекаем положительный корень."]],"axis");
add("408","cone","Наклон 45° и дуга 120°","Основание конуса с центром O имеет радиус 4 см. Плоскость через вершину P и хорду AB наклонена к основанию под углом 45°. Дуга AB равна 120°. Вычислите площадь PAB.",[["M — середина хорды. Чему равны AB и OM?","4√3 см и 2 см","4 см и 2√3 см","В плоскости основания ∠AOM равен половине дуги.","Имеем AM = 4 sin 60° = 2√3 и OM = 4 cos 60° = 2."],["Чему равна площадь PAB?","4√6 см²","4√3 см²","Вспомогательная плоскость POM перпендикулярна AB, в ней ∠PMO = 45°.","Высота сечения PM = OM/cos 45° = 2√2. Тогда AB · PM/2 = 4√6 см²."]]);
add("413","frustum","Перпендикулярные диагонали трапеции","В осевом сечении усечённого конуса диагонали перпендикулярны. Одно основание трапеции равно 40 см, площадь трапеции 36 дм². Найдите площади боковой и полной поверхностей.",[["Почему высота равна R + r?","Диагонали наклонены к основаниям под 45°","Боковые стороны обязательно наклонены под 45°","Используйте симметрию равнобедренной трапеции.","Проекция каждой диагонали равна полусумме оснований R + r. При наклоне 45° высота равна этой проекции."],["Каковы радиусы и образующая в дециметрах?","2, 4 и 2√10","2, 4 и 6","Переведите 40 см в 4 дм и разделите диаметр пополам.","Из (R + r)² = 36 получаем h = R + r = 6. Радиусы равны 2 и 4, а l = √(6² + 2²)."],["Каковы площади в дм²?","12√10π и (20 + 12√10)π","12√10π и (36 + 12√10)π","Для полной площади сложите площади двух разных кругов с боковой.","Боковая площадь равна π(R + r)l. Основания добавляют π(4² + 2²) = 20π."]],"axis");
add("415","sphere","Когда центр лежит в плоскости","На сфере расположены вершины прямоугольного треугольника с катетами 1,8 и 2,4 см. Объясните, где центр при R = 1,5 см, и найдите расстояние до плоскости при R = 6,5 см.",[["Какой радиус окружности сечения задаёт треугольник?","1,5 см","3 см","Вычислите гипотенузу и разделите её пополам.","Гипотенуза равна √(1,8² + 2,4²) = 3 см. Это диаметр окружности сечения."],["Каковы расстояния от центра до плоскости в двух случаях?","0 и 2√10 см","0 и 5 см","Используйте d² = R² − 1,5².","В первом случае сечение центральное. Во втором d² = 42,25 − 2,25 = 40, откуда d = 2√10 см."]]);
add("416","sphere","Точка на трети радиуса","A делит радиус сферы с центром O в отношении 1 к 2 от центра. Плоскость через A касается концентрической сферы радиуса R/6, где R — радиус большой сферы. Найдите угол OA с плоскостью и отношение площади сечения к площади большой сферы.",[["K — проекция O на плоскость. Каков угол OAK?","30°","60°","Сравните OK = R/6 и OA = R/3.","Синус искомого угла равен OK/OA = 1/2."],["Какова искомая доля площади?","35/144","35/36","В знаменателе нужна вся поверхность сферы.","Квадрат радиуса сечения равен R² − R²/36 = 35R²/36. Делим площадь этого круга на 4πR²."]]);
add("417","sphere","Два прямоугольника на одной сфере","Прямоугольники с общим ребром AB находятся в разных плоскостях. Обоснуйте существование сферы, на которой лежат все их вершины.",[["Где может находиться центр сферы для каждого прямоугольника?","На перпендикуляре к его плоскости через центр прямоугольника","На любом перпендикуляре к AB","Центр окружности сечения совпадает с пересечением диагоналей.","Любая точка указанного перпендикуляра равноудалена от четырёх вершин своего прямоугольника."],["Почему оба перпендикуляра пересекаются?","Они в одной серединной плоскости к AB и непараллельны","Любые два перпендикуляра к одной прямой пересекаются","Через середину AB проведите плоскость, перпендикулярную AB.","Нормали лежат в одной плоскости и непараллельны, поэтому пересекаются. Расстояния от точки пересечения до вершин равны благодаря общей точке A."]]);
add("418","sphere","Общая окружность равных сфер","Радиус каждой сферы R, расстояние между их центрами равно d, где 0 < d < 2R. Докажите, что пересечение является окружностью. Вычислите её радиус для d = 1,6R.",[["Где лежат все общие точки?","В серединной плоскости отрезка между центрами","На прямой через центры","Каждая точка пересечения равноудалена от центров.","В этой плоскости сечение первой сферы принадлежит и второй. При d/2 < R оно является окружностью положительного радиуса."],["Каков радиус при d = 1,6R?","0,6R","0,8R","Плоскость удалена от центра каждой сферы на 0,8R.","Находим √(R² − (0,8R)²) = 0,6R."]]);
add("419","sphere","Три равные хорды из вершины","A, B, C, D лежат на сфере радиуса R. Из D проведены три равные хорды DA, DB, DC длины l, углы между ними равны 2φ. Выразите l, AB и площадь круга сечения ABC.",[["Как связаны сторона AB и радиус ρ окружности ABC с l?","AB = 2l sin φ, ρ = AB/√3","AB = l sin φ, ρ = AB/2","Проведите биссектрису угла ADB и сравните три стороны ABC.","Все три стороны равны. Половина AB равна l sin φ, а у правильного треугольника радиус описанной окружности равен AB/√3."],["Пусть H — центр круга ABC. Как найти l?","l = 2R√(1 − 4 sin² φ/3)","l = R√(1 − 4 sin² φ/3)","H и центр сферы равноудалены от A, B и C, поэтому диаметр DE проходит через H. Найдите проекцию AD на DE.","В прямоугольном треугольнике DAE имеем l² = 2R · DH. Также DH² = l² − ρ². Подстановка даёт l, затем AB = 2l sin φ."],["Какова площадь сечения?","4πl² sin² φ/3","4πl² sin² φ/9","Возведите в квадрат ρ = AB/√3.","После подстановки l получаем (16πR² sin² φ/3) · (1 − 4 sin² φ/3)."]]);
add("420","sphere","Окружность на заданном расстоянии","Ближайшая к внешней точке M точка сферы радиуса 10 см удалена от M на 16 см. Найдите длину окружности на сфере, все точки которой расположены в 24 см от M.",[["Пусть O — центр, A — точка окружности. Каков треугольник OAM?","Прямоугольный с гипотенузой OM","Прямоугольный с гипотенузой AM","Вычислите OM = 16 + 10.","Так как 10² + 24² = 26², угол OAM прямой."],["Какова длина окружности?","240π/13 см","120π/13 см","Радиус окружности равен высоте из A на OM.","Общая окружность двух сфер лежит в плоскости, перпендикулярной OM. По площади треугольника её радиус равен 10 · 24/26 = 120/13 см."]]);
add("421","sphere","Два разреза шаровой оболочки","Тело заключено между сферами радиусов R и r с общим центром, R > r. Сравните площади центрального разреза и разреза по касательной плоскости к меньшей сфере.",[["Что получится в центральной плоскости?","Кольцо площади π(R² − r²)","Круг площади π(R − r)²","Вычтите площадь внутреннего круга из площади наружного.","В центральном сечении обе окружности имеют исходные радиусы."],["Как соотносятся площади?","Они равны","Касательный разрез всегда меньше","Плоскость касания находится на расстоянии r от центра.","Радиус второго круга равен √(R² − r²). Единственная точка касания с внутренней сферой не меняет площадь, равную π(R² − r²)."]]);
add("422","cyl","Грань проходит через ось","В цилиндр вписана треугольная призма. Одна её боковая грань проходит через ось. Докажите, что две оставшиеся боковые грани взаимно перпендикулярны.",[["Какой отрезок получается при пересечении указанной грани с основанием?","Диаметр основания цилиндра","Хорда, не проходящая через центр","Ось проходит через центр основания.","Грань совпадает с осевым сечением, поэтому её нижняя сторона — диаметр."],["Каков угол между двумя другими боковыми гранями?","90°","60°","В основании рассмотрите угол, опирающийся на диаметр.","Вписанный угол прямой. Основание перпендикулярно боковому ребру, поэтому в нём виден линейный угол."]],"axis");
add("423","cone","Прямоугольник в основании конуса","В конус высотой 12 см вписана пирамида с прямоугольным основанием 6 × 8 см. Найдите отношение полной площади пирамиды к полной площади конуса.",[["Чему равна полная площадь конуса?","90π см²","65π см²","Диагональ прямоугольника — диаметр основания конуса.","Диаметр равен 10 см. В осевой плоскости получаем l = √(12² + 5²) = 13 см. Полная площадь равна 5π(13 + 5)."],["Каково отношение площадей?","(48 + 24√10 + 24√17)/(90π)","(48 + 24√10 + 24√17)/(65π)","Проведите две плоскости через ось и середины сторон прямоугольника.","Высоты граней к сторонам 6 и 8 см равны √(144 + 16) и √(144 + 9) см. Полная площадь пирамиды равна 48 + 6 · 4√10 + 8 · 3√17."]],"axis");
add("424","frustum","Сечения через апофемы","В усечённый конус высотой 4 см с радиусами 2 и 5 см вписана правильная усечённая пирамида. Найдите площадь её полной поверхности для n = 3, 4 и 6 сторон основания.",[["Пусть u = 180°/n. Какова апофема боковой грани?","√(16 + 9 cos² u)","5","Проведите плоскость через ось и середины двух параллельных сторон оснований.","Апофемы оснований равны 5 cos u и 2 cos u. Их разность даёт проекцию боковой апофемы, высота равна 4."],["Какова полная площадь при данном n?","29n sin(2u)/2 + 7n sin u · √(16 + 9 cos² u)","29n sin(2u)/2 + 35n sin u","Сложите площади правильных многоугольников и n равных трапеций.","Площади оснований дают n(25 + 4) sin(2u)/2. Средняя линия каждой трапеции равна 7 sin u."],["Что получается при n = 3, 4 и 6 в см²?","(87√3 + 21√219)/4, 58 + 14√41, (87√3 + 21√91)/2","(87√3 + 21√219)/4, 58 + 14√41, (87√3 + 21√91)/4","Подставьте u = 60°, 45°, 30° соответственно.","Для шестиугольника апофема равна √91/2, а средняя линия равна 7/2. Шесть таких трапеций имеют площадь 21√91/2."]],"axis");
add("425","prism","Центр вписанной сферы призмы","В правильную призму вписана сфера. Обоснуйте, почему центр сферы находится посередине отрезка между центрами оснований.",[["В какой плоскости лежит центр сферы?","В плоскости посередине между основаниями","В плоскости нижнего основания","Сфера касается двух параллельных плоскостей.","Расстояния от центра до обеих плоскостей равны радиусу, поэтому центр лежит на половине высоты."],["Что показывает сечение через центр параллельно основаниям?","Центр сферы совпадает с центром правильного многоугольника сечения","Центр сферы совпадает с одной из вершин","В этой плоскости большой круг касается всех сторон сечения.","Вписанная окружность правильного многоугольника имеет единственный центр. Это и есть середина отрезка между центрами оснований."]]);
add("426","pyr","Центр сферы в пирамиде","В правильную пирамиду вписали сферу. Используйте параллельное основанию сечение, чтобы обосновать положение центра сферы на высоте.",[["Как связаны центр сферы и стороны сечения через него?","Центр равноудалён от всех сторон","Центр лежит на одной из сторон","Угол наклона всех боковых граней к основанию одинаков.","Перпендикуляры к сторонам сечения в его плоскости имеют длину R/sin α, где R — радиус сферы, α — наклон боковых граней."],["Где находится центр сферы?","На высоте пирамиды","На апофеме боковой грани","Вспомните центр вписанной окружности правильного многоугольника.","Правильный многоугольник сечения подобен основанию с центром подобия в вершине. Его центр лежит на высоте пирамиды."]],"parallel");
add("427","sphere","Многогранники вокруг сферы","Сфера радиуса R вписана по очереди в куб, правильную шестиугольную призму и правильный тетраэдр. Найдите их полные площади.",[["Каковы площади куба и призмы?","24R² и 12√3R²","24R² и 8√3R²","В среднем сечении призмы радиус круга, вписанного в шестиугольник, равен R.","Ребро куба и высота призмы равны 2R. Сторона шестиугольника равна 2R/√3. Боковая поверхность призмы даёт 8√3R², два основания — 4√3R²."],["Какова площадь тетраэдра?","24√3R²","12√3R²","Центр правильного тетраэдра делит высоту в отношении 3 к 1 от вершины.","В сечении через высоту и ребро h = a√(2/3). Из h = 4R находим a = 2√6R. Сумма площадей граней равна √3a²."]],"axis");
add("428","pyr","Сфера и четыре апофемы","Правильная четырёхугольная пирамида описана около сферы радиуса R. Угол между боковыми рёбрами одной грани равен α. Выразите площадь боковой поверхности и вычислите её для R = 5 см и α = 60°.",[["Пусть x — половина стороны основания, k = ctg(α/2). Чему равны апофема и высота?","xk и x√(k² − 1)","xk и x√(k² + 1)","Сначала возьмите половину грани, затем проведите сечение через две противоположные апофемы.","Апофема равна xk. В сечении она служит гипотенузой треугольника с катетами x и h."],["Как из радиуса найти x²?","R²(k + 1)/(k − 1)","R²(k − 1)/(k + 1)","Сечение через апофемы содержит вписанную окружность радиуса R.","Площадь сечения равна xh, полупериметр равен x(1 + k). Тогда R = h/(1 + k), откуда следует формула для x²."],["Какова боковая площадь?","4R²k(k + 1)/(k − 1), при данных значениях 300 + 200√3 см²","2R²k(k + 1)/(k − 1), при данных значениях 150 + 100√3 см²","В пирамиде четыре грани с основанием 2x и высотой xk.","Сумма площадей граней равна 4x²k. При k = √3 имеем (k + 1)/(k − 1) = 2 + √3."]],"axis");
add("429","pyr","Сфера в усечённой пирамиде","В правильную усечённую четырёхугольную пирамиду вписана сфера. Докажите, что апофема равна полусумме сторон квадратных оснований.",[["Какое сечение провести?","Через центры оснований и середины двух противоположных сторон нижнего квадрата","Через диагонали квадратов","Боковые стороны сечения должны совпасть с апофемами.","В этой плоскости лежат точки касания с двумя противоположными гранями и основаниями. Получается трапеция с вписанной окружностью."],["Что верно для её оснований a, b и боковой стороны l?","2l = a + b","2l = a − b","Сравните касательные, проведённые из каждой вершины к окружности.","В описанном четырёхугольнике суммы противоположных сторон равны. Обе боковые стороны — апофемы, поэтому l = (a + b)/2."]],"axis");
add("430","sphere","Центр описанной сферы","Обоснуйте положение центра описанной сферы для правильной призмы и для правильной пирамиды, сравнивая круговые сечения плоскостями оснований.",[["Где расположен центр сферы у правильной призмы?","Посередине отрезка между центрами оснований","В центре нижнего основания","Две равные окружности в параллельных плоскостях равноудалены от центра сферы.","Перпендикуляр из центра к каждой плоскости попадает в центр её описанной окружности. Поскольку основания равны, центр лежит посередине."],["Где расположен центр сферы у правильной пирамиды?","На прямой, содержащей высоту","Всегда внутри отрезка высоты","Восстановите перпендикуляр из центра основания.","Плоскость основания пересекает сферу по окружности, описанной около правильного многоугольника. Ось этой окружности содержит высоту, а центр сферы может лежать и за пределами пирамиды."]],"parallel");
add("432","sphere","Многогранники внутри сферы","В сферу радиуса R вписаны куб, правильная шестиугольная призма высотой R и правильный тетраэдр. Найдите их полные площади.",[["Каковы площади куба и призмы?","8R² и 21√3R²/4","8R² и 9√3R²/4","Диагональ куба равна 2R. Основание призмы удалено от центра на R/2.","Ребро куба равно 2R/√3. Радиус окружности основания призмы и сторона шестиугольника равны R√3/2. Основания дают 9√3R²/4, боковые грани — 3√3R²."],["Какова площадь правильного тетраэдра?","8√3R²/3","4√3R²/3","В сечении через высоту и вершину основания радиус окружности основания равен a/√3.","Имеем h² = 2a²/3 и (h − R)² + a²/3 = R². Отсюда a² = 8R²/3. Сумма площадей четырёх граней равна √3a²."]]);
add("433","pyr","Две сферы треугольной пирамиды","Правильная треугольная пирамида имеет сторону основания a и боковое ребро 2a. Найдите радиусы вписанной и описанной сфер.",[["Каковы высота h и апофема l?","a√(11/3) и a√15/2","a√(11/3) и a√11/2","Рассмотрите сечения через высоту и боковое ребро, затем половину боковой грани.","h² = 4a² − a²/3, l² = 4a² − a²/4."],["Каковы радиусы вписанной и описанной сфер?","h/(1 + 3√5) и 2a√(3/11)","h/(1 + √5) и a√(3/11)","Пусть t = a/(2√3) — радиус вписанной окружности основания. Найдите отношение l/t.","В сечении через апофему по биссектрисе угла основания получаем r = ht/(l + t). Центр описанной сферы на оси даёт 2Rh = (2a)²."]],"axis");
add("434","pyr","Два решения для пирамиды","У правильной четырёхугольной пирамиды радиус вписанной сферы 2 см, описанной 5 см. Найдите все возможные пары из стороны основания и высоты.",[["Пусть x — половина стороны, h — высота в см. Что следует из диагонального сечения?","2x² = h(10 − h)","x² = h(10 − h)","Диагональ основания равна 2x√2.","В круге радиуса 5 имеем 2x² + (h − 5)² = 25. После раскрытия скобок получаем первое уравнение."],["Что даёт сечение через две противоположные апофемы?","x² = 4h/(h − 4)","x² = 4h/(h + 4)","Вписанная в треугольник окружность имеет радиус 2.","Делим площадь на полупериметр. Тогда xh = 2(x + √(x² + h²)), откуда после возведения в квадрат x²(h − 4) = 4h."],["Какие пары (сторона, высота) получаются в см?","(4√3, 6) и (4√2, 8)","(2√3, 6) и (2√2, 8)","В конце удвойте x.","Приравниваем выражения для x². Из (10 − h)(h − 4) = 8 получаем h = 6 или 8. Оба корня подходят, а x² равно 12 или 8."]],"axis");
add("435","cyl","Сфера внутри цилиндра","Сфера касается обоих оснований цилиндра и всех его образующих. Вычислите отношение площади сферы к полной площади цилиндра.",[["Как выглядит осевое сечение цилиндра при радиусе сферы R?","Квадрат со стороной 2R","Прямоугольник со сторонами R и 2R","Посмотрите на окружность, касающуюся всех сторон прямоугольника.","В осевой плоскости диаметр сферы равен и диаметру основания, и высоте цилиндра."],["Каково отношение площадей?","2/3","1","Включите основания цилиндра в полную площадь.","Площадь сферы равна 4πR². Площадь цилиндра равна 2πR(2R + R) = 6πR²."]],"axis");
add("436","cone","Вписанная сфера и угол конуса","В конус с радиусом основания r и углом φ при вершине осевого треугольника вписана сфера радиуса R. Выразите каждый радиус через другой и φ. Определите φ при R = 1 см, r = 3 см.",[["Положим β = φ/2. Как выразить R?","r cos β/(1 + sin β)","r sin β/(1 + cos β)","В осевом треугольнике R равен площади, делённой на полупериметр.","R = rh/(r + l). Делим числитель и знаменатель на l и используем h/l = cos β, r/l = sin β."],["Как найти r?","R(1 + sin β)/cos β","R cos β/(1 + sin β)","Решите предыдущее равенство относительно r.","Умножаем на 1 + sin β и делим на cos β."],["Чему равен полный угол при заданных радиусах?","2 arcsin(4/5)","arcsin(4/5)","Возведите R/r в квадрат и сократите 1 + sin β.","Из (R/r)² = (1 − sin β)/(1 + sin β) находим sin β = (9 − 1)/(9 + 1) = 4/5. Угол при вершине равен 2β."]],"axis");
add("437","cone","Полная площадь описанного конуса","В конус вписана сфера радиуса r. Образующая образует с плоскостью основания угол α. Найдите полную площадь поверхности конуса.",[["Каков радиус b основания конуса?","r ctg(α/2)","r ctg α","В осевой плоскости соедините центр вписанной окружности с концом диаметра основания.","Центр лежит на биссектрисе угла при основании. Поэтому tg(α/2) = r/b."],["Какова полная площадь?","πr² ctg²(α/2) · (1 + 1/cos α)","πr² ctg²(α/2) · (1 + cos α)","Образующая длиннее своей проекции b.","Из l = b/cos α получаем πb(b + l) = πb²(1 + 1/cos α), затем подставляем b."]],"axis");
add("438","cyl","Цилиндр внутри сферы","Окружности обоих оснований цилиндра лежат на сфере. Высота равна диаметру основания. Найдите отношение полной площади цилиндра к площади сферы.",[["Как связан радиус сферы R с радиусом цилиндра r?","R² = 2r²","R² = 4r²","Рассмотрите осевой квадрат и его диагональ.","Диагональ квадрата со стороной 2r является диаметром сферы. Значит, 2R = 2r√2."],["Чему равно отношение площадей?","3/4","2/3","Полная площадь цилиндра включает два круга.","Площадь цилиндра равна 6πr², а площадь сферы равна 4πR² = 8πr². Делим первую на вторую."]],"axis");
add("439","cone","Конус в сфере и два угла","Вершина конуса и окружность его основания лежат на сфере радиуса R. Угол осевого треугольника при вершине равен φ, радиус основания равен r. Выразите r и R друг через друга и φ. Найдите все φ при R = 2r.",[["Как связаны r и R в осевой плоскости?","r = R sin φ","r = R sin(φ/2)","Используйте расширенную теорему синусов для стороны 2r.","Осевой треугольник вписан в большую окружность сферы. Напротив угла φ лежит диаметр основания, поэтому 2r/sin φ = 2R."],["Как выразить радиус сферы?","R = r/sin φ","R = 2r/sin φ","Разделите обе части на sin φ.","Множители 2 сокращаются. Получаем R = r/sin φ."],["Какие углы возможны при R = 2r?","30° или 150°","Только 30°","Угол при вершине может быть тупым.","Равенство sin φ = 1/2 имеет два решения между 0° и 180°. Центр сферы в двух случаях находится по разные стороны плоскости основания."]],"axis");
add("455","cube","Проекция наклонного сечения","Основание прямой призмы — параллелограмм. Через его сторону длины a и противоположную ей сторону верхнего основания провели сечение площади Q под углом β к основанию. Найдите объём.",[["Какую площадь имеет основание призмы?","Q cos β","Q/cos β","Спроектируйте сечение на нижнее основание.","Каждая точка верхней стороны переходит в точку противоположной стороны нижнего основания. Площадь проекции равна Q cos β."],["Какими будут высота и объём?","h = Q sin β/a, V = Q² sin β cos β/a","h = Q cos β/a, V = Q² cos² β/a","В плоскости сечения проведите высоту к стороне a.","Высота сечения равна Q/a. В плоскости, перпендикулярной стороне a, её вертикальная составляющая равна (Q/a) sin β. Умножаем на площадь основания."]]);
add("457","prism","Сторона внизу и вершина наверху","В правильной треугольной призме ABCA₁B₁C₁ сторона основания равна a. Плоскость ABC₁ наклонена к основанию на 60°. Найдите объём.",[["M — середина AB. Где виден угол 60°?","В плоскости MCC₁, это ∠CMC₁","В плоскости ABC₁, это ∠BAC₁","Проведите в обеих плоскостях перпендикуляры к AB.","CM и C₁M перпендикулярны AB. В основании CM = a√3/2, поэтому CC₁ = CM tg 60° = 3a/2."],["Каков объём?","3√3a³/8","3√3a³/4","Площадь правильного треугольника равна a²√3/4.","Умножаем площадь основания на найденную высоту призмы 3a/2."]]);
add("462","cyl","Объём по двум площадям","Площадь нижнего круга цилиндра равна Q, площадь прямоугольника через ось равна S. Выразите объём.",[["Как выразить высоту?","h = S/(2√(Q/π))","h = S/√(Q/π)","В осевой плоскости прямоугольник имеет ширину 2r.","Из πr² = Q находим r = √(Q/π). Поскольку 2rh = S, получаем выражение для высоты."],["Каков объём?","S√(πQ)/2","S√(Q/π)/2","Умножьте высоту на Q и упростите.","В произведении QS/(2√(Q/π)) сократите √Q и перенесите √π в числитель."]],"axis");
add("466","prism","Объём по квадратным сечениям","Тело расположено между плоскостями x = 1 и x = 2. В каждой плоскости, перпендикулярной оси Ox, оно даёт квадрат со стороной 1/x. Вычислите объём.",[["Какая функция задаёт площадь поперечного сечения?","S(x) = 1/x²","S(x) = 1/x","Длина стороны и площадь квадрата имеют разные размерности.","В плоскости с координатой x умножаем 1/x на 1/x."],["Каков объём тела?","1/2","1/4","Проинтегрируйте площадь от 1 до 2.","Первообразная функции 1/x² равна −1/x. Разность значений на концах промежутка равна −1/2 + 1 = 1/2."]],"parallel");
add("467","cone","Сечения при вращении вокруг Ox","Область под графиком y = √x над осью Ox на отрезке от 0 до 1 вращают вокруг этой оси. Вычислите объём методом поперечных сечений.",[["Что даёт сечение плоскостью с фиксированным x, если 0 < x ≤ 1?","Круг площади πx","Круг площади π√x","Расстояние от графика до оси равно радиусу круга.","В сечении радиус равен √x. Его квадрат равен x, значит S(x) = πx."],["Каков объём?","π/2","π/3","Найдите первообразную πx.","Значение πx²/2 в точке 1 равно π/2, а в точке 0 равно нулю. Вычитаем эти значения."]],"parallel");
add("468","cone","Сечения при вращении вокруг Oy","Область между осью Oy, прямой y = 1 и кривой y = √x вращают вокруг Oy. Вычислите объём через сечения при фиксированном y от 0 до 1.",[["Какова площадь кругового сечения при высоте y?","πy⁴","πy²","Выразите x через y. Это расстояние до оси Oy.","Из y = √x получаем x = y². Радиус горизонтального круга равен y², площадь равна πy⁴."],["Каков объём?","π/5","π/3","Найдите первообразную πy⁴.","Разность значений πy⁵/5 при y = 1 и y = 0 равна π/5."]],"parallel");
add("475","prism","Объём наклонной призмы","Плоскость пересекает все боковые рёбра наклонной призмы перпендикулярно им. Обоснуйте формулу объёма через площадь Q этого сечения и длину l бокового ребра.",[["Как получить прямую призму с основанием Q?","Перенести нижнюю часть параллельно боковым рёбрам на длину l к верхнему основанию","Повернуть нижнюю часть вокруг произвольного ребра","Совместите нижнее основание исходной призмы с верхним.","Перенос совмещает равные основания. Плоскость сечения и её образ становятся параллельными основаниями прямой призмы."],["Какова формула объёма?","V = Ql","V = Ql/3","Перемещение части сохраняет её объём.","Расстояние между новыми основаниями равно l, поскольку они перпендикулярны боковым рёбрам. Сумма объёмов частей не изменилась."]]);
add("476","prism","Сечение поперёк боковых рёбер","В наклонной треугольной призме расстояния между прямыми боковых рёбер равны 37, 13 и 30 см. Суммарная площадь боковых граней 480 см². Вычислите объём.",[["Как найти длину бокового ребра l?","480/(37 + 13 + 30) = 6 см","480/(2 · (37 + 13 + 30)) = 3 см","В каждой боковой грани соответствующее расстояние служит высотой к стороне l.","Площади трёх параллелограммов в сумме дают l · 80. Отсюда l = 6 см."],["Чему равен объём?","1080 см³","540 см³","Рассеките прямые боковых рёбер перпендикулярной плоскостью. Получится треугольник с данными сторонами.","Полупериметр равен 40. По Герону площадь равна √(40 · 3 · 27 · 10) = 180 см². Умножаем на 6 см."]]);
add("490","pyr","Сечение через апофему","У правильной усечённой треугольной пирамиды стороны оснований равны a и a/2, апофема боковой грани равна a. Найдите объём.",[["Какова высота усечённой пирамиды?","a√(47/48)","a√3/2","Проведите через ось плоскость с апофемой. Нужна разность радиусов вписанных окружностей оснований.","В равностороннем треугольнике радиус вписанной окружности равен стороне, делённой на 2√3. Разность радиусов равна a/(4√3). Вычитаем квадрат этой длины из a²."],["Каков объём?","7a³√47/192","7a³√47/96","Площади оснований относятся как 4 к 1.","Если S = a²√3/4, то V = h(S + S/2 + S/4)/3. После подстановки h = a√47/(4√3) получаем 7a³√47/192."]],"axis");
add("491","pyr","Две вертикальные грани","В усечённой пирамиде основания — равнобедренные прямоугольные треугольники с гипотенузами m > n. Грани вдоль катетов перпендикулярны основаниям. Третья грань наклонена к ним на угол φ. Найдите объём.",[["Как выразить высоту?","h = (m − n) · tg(φ)/2","h = (m − n) tg φ","Проведите через общее вертикальное ребро сечение перпендикулярно гипотенузам.","В этой плоскости высоты треугольников к гипотенузам равны m/2 и n/2. Разность этих длин служит прилежащим катетом к углу φ."],["Каков объём?","(m³ − n³) tg φ/24","(m³ − n³) tg φ/12","Площади оснований равны m²/4 и n²/4.","Имеем V = h(m² + mn + n²)/12. Подставляем h и применяем формулу разности кубов."]],"axis");
add("492","pyr","Отсечь верхнюю половину высоты","В основании пирамиды прямоугольный треугольник с катетами 18 и 24 дм. Каждое боковое ребро равно 25 дм. Параллельная основанию плоскость делит боковое ребро пополам. Найдите объём усечённой части.",[["Какова высота всей пирамиды?","20 дм","15 дм","Проекция вершины равноудалена от трёх вершин основания.","Гипотенуза равна 30 дм. Её середина — центр описанной окружности, поэтому h = √(25² − 15²) = 20 дм."],["Какую долю исходного объёма оставили?","7/8","3/4","Для подобных тел возведите коэффициент подобия в куб.","Верхняя пирамида подобна всей с коэффициентом 1/2 и занимает 1/8 объёма."],["Чему равен оставшийся объём?","1260 дм³","1440 дм³","Умножьте объём исходной пирамиды на 7/8.","В основании 18 · 24/2 = 216 дм². Вся пирамида занимает 216 · 20/3 = 1440 дм³. Вычитаем 180 дм³."]],"parallel");
add("493","pyr","Диагональная трапеция","Квадратные основания правильной усечённой пирамиды имеют стороны 6 и 4 см. Плоскость через два противоположных боковых ребра даёт трапецию площади 15 см². Определите объём.",[["Каковы основания трапеции?","6√2 и 4√2 см","6 и 4 см","Проследите, какие вершины квадратов соединяет секущая плоскость.","В обоих основаниях соединяются противоположные вершины. Средняя линия сечения равна 5√2 см."],["Каковы высота и объём?","3/√2 см и 38√2 см³","3 см и 76 см³","Плоскость сечения проходит через центры квадратов и содержит высоту.","Из 5√2 · h = 15 получаем h = 3/√2. Тогда V = h(36 + 24 + 16)/3 = 38√2 см³."]],"axis");
add("495","cone","Объём конуса по отсечённой вершине","На высоте 2 см от вершины конуса высотой 5 см проведён параллельный основанию разрез. Малый конус имеет объём 24 см³. Найдите объём исходного.",[["Во сколько раз исходный объём больше малого?","(5/2)³","(5/2)²","Вспомните, как масштабируются объёмы подобных тел.","В осевой плоскости отношение высот равно 5/2. Радиус увеличивается во столько же раз, а объём — в куб этого отношения."],["Каков искомый объём?","375 см³","150 см³","Вычислите 24 · 125/8.","Сокращаем 24 и 8. Получаем 3 · 125 = 375 см³."]],"parallel");
add("498","cone","Два конуса по одному сечению","Длина образующей конуса равна 13 см, площадь осевого треугольника 60 см². Перечислите все возможные объёмы.",[["Какие уравнения задают радиус и высоту в сантиметрах?","rh = 60, r² + h² = 169","2rh = 60, r² + h² = 169","Разделите осевое сечение высотой пополам.","Площадь треугольника с основанием 2r и высотой h равна rh. В половине сечения гипотенуза равна 13."],["Какие размеры подходят?","(r, h) = (5, 12) или (12, 5)","Только (5, 12)","Используйте (r + h)² = 169 + 120.","Сумма длин равна 17, произведение 60. Корни уравнения t² − 17t + 60 = 0 можно назначить радиусу и высоте в любом порядке."],["Какие объёмы возможны?","100π или 240π см³","Только 100π см³","В формуле объёма отдельно остаётся множитель r.","V = πr²h/3 = 20πr. Подставляем r = 5 и r = 12."]],"axis");
add("501","frustum","Высота из осевого сечения","Основания усечённого конуса имеют радиусы 3 и 6 м, а образующая равна 5 м. Вычислите объём по осевой трапеции.",[["Какова высота трапеции?","4 м","3 м","Используйте проекцию боковой стороны на большее основание.","Проекция равна 6 − 3 = 3 м. По теореме Пифагора высота равна √(25 − 9) = 4 м."],["Каков объём усечённого конуса?","84π м³","60π м³","Сумма в формуле объёма содержит также произведение радиусов.","V = π · 4 · (36 + 18 + 9)/3 = 84π м³."]],"axis");
add("502","frustum","Сумма и разность радиусов","У усечённого конуса высота h, образующая l и площадь боковой поверхности S. Найдите площадь осевого сечения и объём.",[["Положим p = R + r и q = R − r. Как их найти?","p = S/(πl), q = √(l² − h²)","p = S/(πh), q = l − h","Используйте боковую поверхность и прямоугольный треугольник у края осевого сечения.","S = π(R + r)l. В осевой трапеции проекция образующей равна R − r, так что q² + h² = l²."],["Чему равна площадь осевого сечения?","Sh/(πl)","Sh/(2πl)","Основания трапеции равны двум диаметрам.","Средняя линия равна p, значит площадь равна ph = Sh/(πl)."],["Как выразить объём?","πh(3p² + q²)/12","πh(p² + 3q²)/12","Подставьте R = (p + q)/2 и r = (p − q)/2 в сумму R² + Rr + r².","Сумма равна (3p² + q²)/4. Объём равен πh · (3S²/(π²l²) + l² − h²)/12."]],"axis");
add("508","ball","Клумба в форме шарового сегмента","Радиус основания клумбы 5 м, над плоскостью основания она поднимается на 60 см. Сколько земли потребуется, если клумба представляет собой шаровой сегмент?",[["Как связаны радиус шара R, радиус круга b и высота сегмента h?","b² = 2Rh − h²","b² = R² − h²","Центр шара находится на расстоянии R − h от сечения.","В центральной плоскости b² + (R − h)² = R². Отсюда R = (b² + h²)/(2h)."],["Какой объём земли нужен?","7,536π м³, примерно 23,68 м³","15π м³, примерно 47,12 м³","Переведите высоту в метры, h = 0,6.","После подстановки R в πh²(R − h/3) получаем πh(3b² + h²)/6 = π · 0,6 · 75,36/6."]]);
add("509","ball","Общая часть двух шаров","У двух шаров радиуса R расстояние между центрами также равно R. Найдите долю одного шара, занятую их общей частью.",[["Какие части разделяет плоскость общей окружности?","Два равных сегмента высотой R/2","Два полушария","Плоскость делит отрезок между центрами пополам под прямым углом.","От каждого центра до секущей плоскости R/2. От неё до ближайшего конца диаметра также R/2."],["Какова доля объёма?","5/16","5/32","Посчитайте оба сегмента.","Один сегмент занимает π(R/2)²(R − R/6) = 5πR³/24. Удваиваем и делим на 4πR³/3."]]);
add("510","ball","Два сегмента с одним основанием","У шара радиуса 75 см круг разреза имеет радиус 60 см. Найдите объём шарового сегмента для каждого возможного выбора стороны разреза.",[["Каковы возможные высоты сегментов?","30 и 120 см","15 и 135 см","Найдите расстояние от центра до плоскости по теореме Пифагора.","Получаем √(75² − 60²) = 45 см. Высоты равны 75 − 45 и 75 + 45 см."],["Каковы объёмы в см³?","58 500π и 504 000π","58 500π и 562 500π","Объёмы двух сегментов в сумме равны объёму шара.","По формуле πh²(75 − h/3) получаем π · 900 · 65 и π · 14 400 · 35. Их сумма равна 562 500π."]]);
add("511","ball","Средний слой шара","Диаметр шара радиуса R разделён на три равных отрезка. Через обе точки деления проведены плоскости перпендикулярно диаметру. Вычислите объём между ними.",[["Каковы высоты отсекаемых с двух сторон сегментов?","По 2R/3","По R/3","Сколько составляет треть диаметра?","Каждый внешний сегмент занимает по высоте треть диаметра 2R."],["Чему равен объём оставшегося слоя?","52πR³/81","28πR³/81","Из объёма шара вычтите два объёма πh²(R − h/3).","Для h = 2R/3 один сегмент даёт 28πR³/81. Весь шар даёт 108πR³/81. Остаётся (108 − 56)πR³/81."]],"parallel");
add("512","ball","Разрез диаметра на 6 и 12","Перпендикулярная диаметру плоскость делит его на отрезки 6 и 12 см. Найдите объёмы обеих частей шара.",[["Какой радиус использовать в формулах сегментов?","9 см","18 см","Сложите длины частей диаметра и разделите пополам.","Диаметр равен 18 см. Высоты двух сегментов равны 6 и 12 см при общем радиусе шара 9 см."],["Каковы объёмы?","252π и 720π см³","252π и 972π см³","Большая часть также является шаровым сегментом.","В формулу πh²(9 − h/3) подставляем обе высоты. Получаем 36 · 7π и 144 · 5π."]]);
add("513","ball","Сектор по радиусу сечения","У шарового сектора радиус шара равен 75 см, радиус круга в основании соответствующего сегмента равен 60 см. Найдите возможные объёмы сектора.",[["Какую высоту h сегмента можно использовать?","30 или 120 см","Только 45 см","Различайте высоту сегмента и расстояние от центра до основания.","Плоскость расположена в √(75² − 60²) = 45 см от центра. Высоты сегментов равны 75 ± 45 см."],["Каковы объёмы соответствующих секторов в см³?","112 500π и 450 000π","58 500π и 504 000π","Используйте формулу объёма сектора 2πR²h/3.","При R = 75 множитель перед h равен 3750π. Умножаем его на 30 и 120."]]);
add("514","ball","Вращение сектора в 30°","Круговой сектор радиуса R с углом 30° вращается вокруг одного из крайних радиусов. Найдите объём получившегося шарового сектора.",[["Какова высота отвечающего ему сегмента?","R(1 − √3/2)","R/2","Спроектируйте свободный радиус на ось вращения.","Плоскость круга после вращения удалена от центра на R cos 30°. Высота сегмента равна разности R − R cos 30°."],["Чему равен объём сектора?","πR³(2 − √3)/3","πR³/3","В формуле сектора используйте высоту сегмента.","Подставляем h = R(1 − √3/2) в 2πR²h/3 и раскрываем скобки."]]);
add("V.2","prism","По средним линиям призмы","Плоскость проходит через соответствующие средние линии двух оснований прямой треугольной призмы. Какую долю объёма составляет отсечённая треугольная призма?",[["Какую часть исходного основания занимает малый треугольник?","1/4","1/2","Средняя линия соединяет середины двух сторон.","Полученный треугольник подобен исходному с коэффициентом 1/2, поэтому отношение площадей равно 1/4."],["Каково отношение объёмов?","1/4","1/8","Изменилась ли высота призмы?","Обе призмы находятся между теми же параллельными основаниями и имеют одинаковую высоту. Отношение объёмов равно отношению площадей оснований."]]);
add("520","cube","Квадрат через стороны оснований","Высота прямоугольного параллелепипеда равна a. Плоскость через две стороны разных оснований высекает внутренний квадрат площади Q. Найдите объём.",[["Каковы длины двух сторон нижнего основания?","√Q и √(Q − a²)","√Q и √(Q + a²)","Первая сторона принадлежит квадрату, вторая — проекция его наклонной стороны.","В плоскости боковой грани наклонная сторона длины √Q является гипотенузой. Один катет равен a, другой равен √(Q − a²)."],["Каков объём?","a√(Q(Q − a²))","aQ","Сначала найдите площадь основания параллелепипеда.","Умножаем длины основания √Q и √(Q − a²) на высоту a. Для внутреннего сечения Q > a²."]]);
add("526","prism","Грань и параллельное ребро","В треугольной призме площадь одной боковой грани S. Противоположное боковое ребро находится на расстоянии d от этой грани. Обоснуйте формулу объёма.",[["Пусть l — длина бокового ребра. Чему равна сторона поперечного треугольника, соответствующая данной грани?","S/l","S/d","Проведите плоскость перпендикулярно боковым рёбрам, при необходимости продолжив их.","В параллелограмме грани высота к ребру длины l равна S/l. Она равна стороне перпендикулярного сечения."],["Каков объём призмы?","Sd/2","Sd/3","В плоскости сечения расстояние d служит высотой треугольника.","Площадь сечения равна (S/l) · d/2. Умножая её на l, получаем Sd/2."]]);
add("527","prism","Сдвиг вдоль трёх прямых","На трёх параллельных прямых, не лежащих в одной плоскости, отложены одинаково направленные отрезки длины l. Докажите, что независимые сдвиги отрезков вдоль своих прямых сохраняют объём построенной на них призмы.",[["Какая величина остаётся постоянной при сдвигах?","Площадь треугольника в плоскости поперёк прямых","Площадь наклонного основания призмы","Рассеките сами прямые одной неподвижной плоскостью под прямым углом.","Точки пересечения зависят лишь от прямых. Полученное поперечное сечение на их продолжениях имеет неизменную площадь Q."],["Почему объём постоянен?","Он равен Ql","Он зависит только от l","Спроектируйте основание на выбранную плоскость.","Для бокового ребра под углом α к основанию Q = Sосн sin α, высота равна l sin α. Получаем V = Ql при любом сдвиге."]]);
add("528","prism","Поперечный треугольник по трём граням","У наклонной треугольной призмы площади боковых граней относятся как 20, 37 и 51. Их сумма 10,8 дм², боковое ребро 0,5 дм. Вычислите объём.",[["Каковы стороны треугольника, образованного пересечением прямых боковых рёбер с перпендикулярной плоскостью?","4, 7,4 и 10,2 дм","2, 3,7 и 5,1 дм","Сначала разделите 10,8 на 108. Затем каждую площадь разделите на 0,5.","Площади граней равны 2, 3,7 и 5,1 дм². Высоты к общему боковому ребру вдвое больше численно."],["Каков объём?","6,12 дм³","12,24 дм³","Используйте формулу Герона для треугольника с полупериметром 10,8 дм.","Площадь равна √(10,8 · 6,8 · 3,4 · 0,6) = 12,24 дм². Умножаем её на 0,5 дм."]]);
add("537","pyr","Срез посередине высоты","В усечённой пирамиде соответствующие стороны малого и большого оснований относятся как 2 к 5. Плоскость посередине высоты параллельна основаниям. Найдите отношение объёма части у малого основания к объёму части у большого.",[["В каком отношении длины соответствующих сторон трёх параллельных сечений от малого к большому?","4 к 7 к 10","4 к 6 к 10","В плоскости боковой грани проведите среднюю линию трапеции.","Среднее арифметическое 2 и 5 равно 3,5. Удваиваем длины, чтобы убрать дробь."],["Как относятся объёмы частей?","31 к 73","3 к 3","Мысленно достройте пирамиду до вершины. Для каждой части вычтите объёмы двух подобных пирамид.","Отношение равно (7³ − 4³)/(10³ − 7³) = 279/657 = 31/73."]],"parallel");
add("538","cyl","Объём в трёх случаях","Выразите объём цилиндра по боковой площади S и площади основания Q. Затем для квадратного осевого сечения найдите объём по высоте h и отдельно по полной площади F.",[["Какова формула в первом случае?","S√(Q/π)/2","S√(Q/π)","Выразите V через радиус и боковую площадь.","Радиус равен √(Q/π). Из S = 2πrh следует V = πr²h = Sr/2."],["Как выразить объём через h для квадрата?","πh³/4","πh³","Сторона квадрата — диаметр основания.","Подставляем r = h/2 в πr²h и получаем πh³/4."],["Как выразить объём через F для того же типа сечения?","(F/3)√(F/(6π))","(F/3)√(F/(4π))","При h = 2r полная площадь равна 6πr².","Из F = 6πr² получаем r = √(F/(6π)). Объём равен 2πr³ = Fr/3."]],"axis");
add("541","cone","Вписанная прямоугольная пирамида","В конус вписана пирамида с прямоугольным основанием. Меньшая сторона равна a, острый угол диагоналей равен φ. Наклон грани с меньшей стороной к основанию равен θ. Найдите объём конуса.",[["Какие радиус r и высота h получаются?","r = a/(2 sin(φ/2)), h = (a/2) ctg(φ/2) tg θ","r = a/(2 cos(φ/2)), h = a tg(φ/2) tg θ/2","Рассеките конус через ось и середины меньших сторон.","В основании меньшая хорда стягивает центральный угол φ. Расстояние от центра до её середины равно a ctg(φ/2)/2. Умножая на tg θ, получаем высоту."],["Каков объём?","πa³ ctg(φ/2) tg θ/(24 sin²(φ/2))","πa³ ctg(φ/2) tg θ/(8 sin²(φ/2))","Учитывайте множитель 1/3 в формуле объёма.","Подставляем r² = a²/(4 sin²(φ/2)) и найденную высоту в πr²h/3."]],"axis");
add("542","cone","Конус в пирамиде с ромбом","В пирамиду с ромбом в основании вписан конус. Сторона ромба a, острый угол φ. Образующая образует с основанием угол θ. Найдите объём конуса.",[["Каков радиус основания конуса?","(a/2) sin φ","a sin φ","Основание конуса касается всех сторон ромба.","Расстояние между параллельными сторонами ромба равно a sin φ. Это диаметр вписанного круга."],["Каков объём?","πa³ sin³ φ tg θ/24","πa³ sin³ φ tg θ/12","В осевой плоскости выразите высоту через радиус и угол θ.","Из h = r tg θ получаем V = πr³ tg θ/3. Подставляем r = (a sin φ)/2."]],"axis");
add("543","cyl","Объёмы цилиндра и вписанного шара","Шар вписан в цилиндр. Найдите отношение объёма цилиндра к объёму шара.",[["Что даёт сечение через ось цилиндра?","Круг радиуса R внутри квадрата со стороной 2R","Круг радиуса R внутри квадрата со стороной R","Учтите касание обоих оснований и всех образующих.","При радиусе шара R высота цилиндра равна 2R, а радиус основания равен R."],["Каково отношение объёмов?","3/2","2/3","В числителе должен стоять объём цилиндра.","Делим 2πR³ на 4πR³/3 и получаем 3/2."]],"axis");
add("544","cone","Конус вокруг сферы","Радиус основания конуса равен 6 дм, радиус вписанной сферы равен 3 дм. Используйте осевое сечение для вычисления объёма конуса.",[["Как связаны высота h и образующая l в дециметрах?","6h = 3(6 + l)","6h = 3(12 + l)","В осевом треугольнике радиус вписанной окружности равен площади, делённой на полупериметр.","Площадь треугольника 6h, полупериметр 6 + l. Отсюда l = 2h − 6."],["Каков объём?","96π дм³","288π дм³","Подставьте l = 2h − 6 в l² = 36 + h².","Получаем 3h² − 24h = 0, значит h = 8 дм. Объём равен π · 36 · 8/3."]],"axis");
add("545","cone","Окружность касания","В конус радиуса r с образующей l вписана сфера. Вычислите длину окружности, по которой она касается конической поверхности.",[["Какова длина от вершины до точки касания на образующей?","l − r","l/2","В осевом сечении сравните отрезки касательных из конца диаметра основания.","От конца диаметра до точки касания на образующей и до середины основания расстояния равны r. Оставшаяся часть образующей равна l − r."],["Какова длина окружности касания?","2πr(l − r)/l","2π(l − r)","Плоскость точек касания параллельна основанию.","В осевой плоскости по подобию радиус окружности касания равен r(l − r)/l. Умножаем его на 2π."]],"axis");
add("546","frustum","Шар в усечённом конусе","У усечённого конуса радиусы оснований R и r. В него вписан шар. Найдите отношение объёма усечённого конуса к объёму шара.",[["Чему равна высота усечённого конуса?","2√(Rr)","R + r","У осевой трапеции есть вписанная окружность. Суммы противоположных сторон равны.","Образующая l равна R + r. Тогда h² = (R + r)² − (R − r)² = 4Rr."],["Каково отношение объёмов?","(R² + Rr + r²)/(2Rr)","(R² + Rr + r²)/(4Rr)","Радиус шара равен половине найденной высоты.","Делим πh(R² + Rr + r²)/3 на 4π(h/2)³/3 и подставляем h² = 4Rr."]],"axis");
add("547","pyr","Пирамида вокруг шара","В правильную треугольную пирамиду с двугранным углом α при основании вписан шар объёма V. Найдите объём пирамиды.",[["Если радиус шара равен r, каков радиус t окружности, вписанной в основание?","t = r ctg(α/2)","t = r ctg α","Проведите плоскость через высоту и середину стороны основания.","В сечении луч от середины стороны к центру шара делит угол α пополам. При этом t служит прилежащим катетом, а r — противолежащим."],["Каков объём пирамиды?","(3√3V/(4π)) · ctg³(α/2) tg α","(√3V/(4π)) · ctg³(α/2) tg α","Площадь правильного треугольника равна 3√3t², высота пирамиды равна t tg α.","Получаем √3t³ tg α. Подставляем t и пользуемся равенством r³ = 3V/(4π)."]],"axis");
add("548","pyr","Шар над ромбом","Основание пирамиды — ромб со стороной a и углом α. Каждая боковая грань наклонена к основанию под углом β. Найдите объём вписанного шара.",[["Каков радиус шара?","(a/2) sin α · tg(β/2)","(a/2) sin α · tg β","Проведите сечение через высоту перпендикулярно стороне ромба.","В основании расстояние от центра ромба до стороны равно a sin α/2. В сечении луч к центру шара делит угол β пополам. Получаем r = (a sin α/2) tg(β/2)."],["Каков объём шара?","πa³ sin³ α · tg³(β/2)/6","πa³ sin³ α · tg³(β/2)/3","Возведите радиус в куб, включая множитель 1/2.","В формуле 4πr³/3 произведение 4/3 и 1/8 даёт коэффициент 1/6."]],"axis");
add("549","cyl","Диагональ под углом к основанию","В сферу радиуса R вписан цилиндр. В его осевом сечении диагональ образует с основанием угол α. Найдите объём цилиндра.",[["Чему равны радиус и высота цилиндра?","r = R cos α, h = 2R sin α","r = 2R cos α, h = 2R sin α","Диагональ осевого прямоугольника — диаметр сферы.","Горизонтальная проекция диагонали равна 2r, вертикальная равна h. Длина диагонали 2R."],["Чему равен объём?","2πR³ cos² α sin α","2πR³ sin² α cos α","В квадрат возводится радиус основания.","Подставляем найденные величины в V = πr²h. При α, близком к 90°, радиус основания стремится к нулю."]],"axis");
add("550","cyl","Угол между диагоналями","В шар вписан цилиндр с образующей l. Меньший угол между диагоналями его осевого сечения равен α. Найдите объём шара во всех возможных случаях.",[["Почему возможны два варианта для радиуса шара?","Высота цилиндра может быть меньшей или большей стороной прямоугольника","Одна диагональ вдвое длиннее другой","Рассмотрите поворот прямоугольника на 90°.","При диагонали 2R стороны равны 2R sin(α/2) и 2R cos(α/2). Каждая может иметь длину l."],["Каков объём шара?","πl³/(6 sin³(α/2)) или πl³/(6 cos³(α/2))","πl³/(6 sin³ α) или πl³/(6 cos³ α)","Найдите R в каждом из двух равенств для высоты.","Подставляем R = l/(2 sin(α/2)) и R = l/(2 cos(α/2)) в 4πR³/3. При α = 90° ответы совпадают."]],"axis");
add("551","cone","Шар вокруг конуса","Конус с высотой h и радиусом основания r вписан в шар. Через осевой треугольник определите площадь поверхности и объём шара.",[["Как найти радиус шара R?","R = (h² + r²)/(2h)","R = (h² + r²)/h","Центр шара лежит на оси на расстоянии R от вершины конуса.","На плоскости осевого сечения r² + (h − R)² = R². Раскрывая скобки и сокращая R², получаем 2hR = h² + r²."],["Какие формулы получаются для площади и объёма?","π(h² + r²)²/h² и π(h² + r²)³/(6h³)","π(h² + r²)²/(4h²) и π(h² + r²)³/(6h³)","Площадь сферы вчетверо больше площади большого круга.","Используем 4πR² и 4πR³/3. В первом выражении множитель 4 сокращается полностью, во втором остаётся 1/6."]],"axis");
add("552","pyr","Шар вокруг треугольной пирамиды","В шар вписана пирамида. Её основание — прямоугольный треугольник с гипотенузой 2 см. Боковые рёбра наклонены к основанию под одинаковым углом α. Найдите площадь и объём шара.",[["Каков радиус шара в сантиметрах?","1/sin(2α)","1/sin α","Проведите сечение через вершину и гипотенузу. Проекция вершины равноудалена от концов всех боковых рёбер.","Проекция вершины — середина гипотенузы. Центр шара лежит в этой же плоскости. Против стороны 2 см в осевом треугольнике лежит угол 180° − 2α. Применяем теорему синусов."],["Каковы площадь в см² и объём в см³?","4π/sin²(2α) и 4π/(3 sin³(2α))","π/sin²(2α) и 4π/(3 sin³(2α))","Нужна вся сфера, ограничивающая шар.","Возводим R = 1/sin(2α) в квадрат для площади 4πR² и в куб для объёма 4πR³/3."]],"axis");
add("553","pyr","Шар и диагональ прямоугольника","Основание вписанной в шар пирамиды — прямоугольник с диагональю 10 см. Угол всех боковых рёбер с основанием одинаков и равен β. Найдите площадь и объём шара.",[["Какой радиус даёт диагональное сечение?","5/sin(2β) см","10/sin(2β) см","В плоскости через вершину и диагональ получается равнобедренный треугольник.","Проекция вершины и центр прямоугольника совпадают, поэтому сечение проходит через центр шара. По теореме синусов 2R = 10/sin(180° − 2β)."],["Каковы площадь в см² и объём в см³?","100π/sin²(2β) и 500π/(3 sin³(2β))","25π/sin²(2β) и 125π/(3 sin³(2β))","Учтите множитель 4 в обеих формулах шара.","Вычисляем 4πR² и 4πR³/3, где R = 5/sin(2β)."]],"axis");
add("554","ball","Цистерна с двумя сегментами","К цилиндру радиуса 1,5 м с двух торцов присоединены равные шаровые сегменты высотой 0,5 м. Длина цилиндрической части должна обеспечить общий объём 50 м³. Найдите эту длину.",[["Какой объём дают два сегмента?","7π/6 м³","7π/12 м³","Для одного сегмента с радиусом основания b и высотой h используйте πh(3b² + h²)/6.","В плоскости осевого сечения радиус исходного шара равен (b² + h²)/(2h) = 2,5 м. Один сегмент занимает 7π/12 м³, второй столько же."],["Какова длина цилиндрической части?","(50 − 7π/6)/(2,25π) м, примерно 6,56 м","50/(2,25π) м, примерно 7,07 м","Вычтите из общего объёма вклад обоих сегментов.","На каждый метр длины цилиндра приходится 2,25π м³. Делим на это число оставшийся объём."]]);
prep=true;
add("1", "tetra", "Как читать чертёж тетраэдра", "В тетраэдре DABC отметьте E внутри ребра AB и P внутри DE. Точки M и K лежат внутри DB и DC. Разберите, где проходят прямые и как пересекаются плоскости.", [
  ["Где лежат PE и MK?", "PE в (ABD), MK в (BCD)", "PE в (ACD), MK в (ABC)", "Проверьте, к каким граням принадлежат оба конца каждого отрезка.", "DE лежит в (ABD), поэтому там же лежит PE. В (BCD) лежат DB и DC, а значит и MK."],
  ["Какие грани содержат DB, AB и EC?", "DB — ABD и BCD, AB — ABC и ABD, EC — ABC", "DB — ABD и ACD, AB — ABC и BCD, EC — ABD", "У каждого ребра ровно две смежные грани.", "Концы ребра входят в названия обеих граней. EC проходит внутри основания."],
  ["Где DK пересекает (ABC), а CE — (ADB)?", "В C и E соответственно", "В K и C соответственно", "Прямая DK совпадает с DC. Точка E лежит на AB.", "C общая для DC и (ABC), E общая для CE и (ADB). Отрезок DK при этом может не доходить до C."],
  ["Какие отмеченные точки принадлежат и (ADB), и (DBC)?", "D, M, B", "D, K, C", "Найдите общее ребро этих граней.", "Прямая DB является их пересечением, точка M лежит на DB."],
  ["По каким прямым пересекаются (ABC) и (DCB), (ABD) и (CDA)?", "BC и AD", "AC и BD", "В каждой паре найдите две общие вершины.", "Обе точки общей прямой принадлежат каждой плоскости пары. По аксиоме вся прямая принадлежит обеим."],
  ["Каков след (PDC) на (ABC)?", "CE", "CD", "Продлите DP до основания.", "В (PDC) лежит прямая DP, значит и E. Точки C и E принадлежат обеим плоскостям."]
]);
add("2", "cube", "Прямые на гранях и их продолжения", "Дан параллелепипед ABCDA₁B₁C₁D₁. На DD₁ и CC₁ отметьте K и M так, что DK = 3DD₁/4 и CM = CC₁/3. Пусть R = MK ∩ DC за C, Q — середина B₁C₁, P внутри BQ. Найдите общие точки и прямые.", [
  ["Какие отмеченные точки есть в (DCC₁) и в (BQC) соответственно?", "D, C, C₁, D₁, K, M, R и B, C, C₁, B₁, M, P, Q", "D, C, C₁, D₁, P, Q и B, C, C₁, B₁, K, R", "Учтите точки, попавшие на продолжения рёбер.", "R принадлежит (DCC₁) на продолжении DC. Плоскость BQC совпадает с плоскостью грани BCC₁B₁."],
  ["Какие две грани содержат AA₁?", "ABB₁A₁ и ADD₁A₁", "ABCD и A₁B₁C₁D₁", "Нужны грани с обеими вершинами A и A₁.", "Эти грани пересекаются по прямой AA₁."],
  ["Где MK пересекает (ABD), а DK и BP — (A₁B₁C₁)?", "В R, D₁ и Q соответственно", "В M, K и P соответственно", "Отличайте прямые от отрезков. Продлите их до соответствующего основания.", "MK проходит через R на DC. Прямая DK содержит D₁, а BP содержит Q."],
  ["По каким прямым пересекаются (AA₁B₁) и (ACD), затем (PB₁C₁) и (ABC)?", "AB и BC", "AD и CD", "Найдите на нижнем основании рёбра граней ABB₁A₁ и BCC₁B₁.", "Плоскость PB₁C₁ содержит BQ и вершину B. Поэтому её нижний след — BC."],
  ["Найдите MK ∩ DC, B₁C₁ ∩ BP и C₁M ∩ DC.", "R, Q и C", "K, P и M", "Для каждой пары выберите одну грань, где находятся обе прямые.", "В (DCC₁) получаем R и C, а в (BCC₁) верхнее ребро и прямая BP встречаются в Q."]
]);
add("17", "tetra", "Четыре середины на рёбрах", "В тетраэдре DABC отметьте середины DB, DC, AC и AB буквами M, N, Q, P. Если AD = 12 см, BC = 14 см, вычислите периметр MNQP.", [
  ["Где провести стороны, параллельные BC?", "MN в (DBC), PQ в (ABC)", "NQ в (ADC), MP в (ADB)", "Выберите грани с общим ребром BC.", "По свойству средней линии MN = PQ = BC/2 = 7 см."],
  ["Как дополнить контур и найти его периметр?", "В (ADC) провести NQ, в (ADB) провести MP. Периметр 26 см", "В тех же гранях провести NQ и MP. Периметр 52 см", "Вторая пара средних линий вдвое короче AD.", "NQ = MP = 6 см, обе стороны параллельны AD. Получен параллелограмм с периметром 2 · (6 + 7) = 26 см."]
]);
add("29", "pyr", "След на боковой грани пирамиды", "В основании пирамиды MABCD лежит трапеция с основаниями AD и BC. Известно BC = 12 см. Точка K делит BM пополам. Покажите, что (ADK) пересекает MC в H, и найдите KH.", [
  ["В каком направлении пройдёт след (ADK) на (MBC)?", "Через K в (MBC) параллельно BC", "Через K в (MBC) параллельно MC", "AD ∥ BC, а прямая AD лежит в секущей плоскости.", "В (ADK) через K проводим прямую параллельно AD. Она параллельна BC, поэтому лежит и в (MBC)."],
  ["Что получим при пересечении с MC?", "H — середина MC, KH = 6 см", "H совпадает с C, KH = 12 см", "Примените теорему о средней линии в треугольнике MBC.", "Параллель к BC через середину MB пересекает MC в его середине. Значит KH = BC/2."]
]);
add("43", "tetra", "Пространственный четырёхугольник", "A, B, C и D не лежат в одной плоскости. Пусть M, N, P и Q — середины AB, BC, CD и DA. Докажите, что MNPQ — параллелограмм.", [
  ["Почему MN и PQ лежат в одной плоскости?", "В (ABC) MN ∥ AC, в (ACD) PQ ∥ AC, значит MN ∥ PQ", "Две прямые без общих точек всегда лежат в одной плоскости", "Вспомните средние линии двух треугольников с общей стороной AC.", "Прямые, параллельные одной прямой, параллельны друг другу и определяют общую плоскость."],
  ["Где получим вторую пару параллельных сторон?", "NP в (BCD) и MQ в (ABD), обе параллельны BD", "NP в (ABC) и MQ в (ACD), обе параллельны AC", "Теперь найдите треугольники с общей стороной BD.", "Имеем MN ∥ PQ и NP ∥ MQ. По определению MNPQ — параллелограмм."]
]);
add("54", "tetra", "Середины лучей из B", "B лежит вне плоскости треугольника ADC. M, N, P — середины BA, BC, BD. Докажите параллельность (MNP) и (ADC). Найдите S(MNP), если S(ADC) = 48 см².", [
  ["Какие отрезки задают две пары направлений?", "В (ABC) MN ∥ AC, в (ABD) MP ∥ AD", "В (ABC) MN ∥ AB, в (ABD) MP ∥ BD", "В каждом из двух треугольников отрезок соединяет середины сторон.", "MN и MP пересекаются в M, AC и AD пересекаются в A. По признаку параллельности плоскостей (MNP) ∥ (ADC)."],
  ["В (BCD) проведём NP. Какова площадь MNP?", "12 см²", "24 см²", "Каждая сторона малого треугольника вдвое короче соответствующей большой.", "Коэффициент подобия равен 1/2. Поэтому площадь MNP равна 48 · (1/2)² = 12 см²."]
]);
add("68", "tetra", "От средней линии к плоскости", "M и N — середины AB и AC тетраэдра ABCD. Докажите параллельность прямой MN и плоскости BCD.", [
  ["С какой прямой удобно сравнить MN?", "В (ABC) провести MN и сравнить с BC", "В (ABD) провести MN и сравнить с BD", "В треугольнике ABC уже известны две середины.", "MN — средняя линия, значит MN ∥ BC."],
  ["Почему у MN нет общих точек с (BCD)?", "Плоскости ABC и BCD пересекаются по BC, а MN ∥ BC", "MN короче BC и потому не может её пересечь", "В какой части плоскости ABC могла бы быть общая точка?", "Такая точка должна была бы лежать на BC. Параллельные прямые MN и BC не пересекаются, поэтому MN ∥ (BCD)."]
]);
add("69", "tetra", "Два следа одного направления", "В тетраэдре SABC M и N делят пополам AB и BC. Через них проходит плоскость α, параллельная SB. Докажите, что её следы на гранях SAB и SBC параллельны.", [
  ["Как получить след на первой грани?", "В (SAB) через M провести MP ∥ SB до SA", "В (SAB) через M провести MP ∥ SA до SB", "Грань SAB содержит прямую SB, параллельную α.", "След через M идёт параллельно SB. В треугольнике ASB точка P — середина AS."],
  ["Как построить второй след и завершить доказательство?", "В (SBC) через N провести NQ ∥ SB до SC. Тогда MP ∥ NQ", "В (SBC) через N провести NQ ∥ SC до SB. Тогда MP ∥ NQ", "Обе грани содержат одно и то же ребро SB.", "Прямые MP и NQ параллельны одной и той же прямой SB, значит они параллельны друг другу. Q делит SC пополам."]
]);
add("70", "tetra", "Плоскость трёх середин", "В тетраэдре ABCD середины AB, AC и AD обозначены M, N и P. Обоснуйте параллельность плоскостей MNP и BCD.", [
  ["Какие направления получим в гранях ABC и ABD?", "MN ∥ BC в (ABC), MP ∥ BD в (ABD)", "MN ∥ AB в (ABC), MP ∥ AD в (ABD)", "Треугольники ABC и ABD имеют общую сторону AB.", "Оба отрезка — средние линии соответствующих треугольников."],
  ["Почему этого достаточно?", "MN и MP пересекаются в M, BC и BD в B, направления попарно совпадают", "Любой одной парой параллельных прямых задана параллельность плоскостей", "Сколько независимых направлений задают плоскость?", "По признаку параллельности плоскостей (MNP) ∥ (BCD). Замыкаем сечение отрезком NP в (ACD), он параллелен CD."]
]);
add("71а", "tetra", "Пересечение с основанием", "В тетраэдре DABC M ∈ DB, N ∈ DC. Для тренировки DM = DB/3, DN = 2DC/3. Найдите точку встречи прямой MN с (ABC).", [
  ["По какой прямой пересекаются плоскость грани с MN и основание?", "По BC, поскольку MN лежит в (BCD)", "По AB, поскольку MN лежит в (ABD)", "Рёбра DB и DC принадлежат одной грани.", "Плоскости BCD и ABC имеют две общие точки B и C."],
  ["Как найти искомую точку E?", "В (BCD) продолжить MN и BC до пересечения за C", "В (ABC) соединить N с A и взять пересечение с BC", "Отношения DM/DB и DN/DC различны, значит MN не параллельна BC.", "E = MN ∩ BC лежит на продолжении ребра. Условие требует пересечь прямую с плоскостью, поэтому такое построение допустимо."]
]);
add("71б", "tetra", "Пересечение с боковой плоскостью", "В тетраэдре DABC N лежит на DC, DN = 2DC/3, K — середина BC. Постройте точку, где прямая KN пересекает плоскость ABD.", [
  ["Какой вспомогательной плоскостью воспользоваться?", "Плоскостью BCD, содержащей KN", "Плоскостью ABC, содержащей KN", "Проверьте, в какой грани лежат оба ребра DC и BC.", "В (BCD) есть обе заданные точки N и K. Плоскость ABD встречается с ней по DB."],
  ["Где находится точка пересечения?", "В (BCD) надо продолжить NK и DB до встречи за B", "В (ABC) надо пересечь NK с прямой AB", "В треугольнике CBD сравните CN/CD и CK/CB.", "CN/CD = 1/3, CK/CB = 1/2. Прямая NK не параллельна DB и пересекает её на продолжении за B."]
]);
add("76", "cube", "Направления диагоналей оснований", "Дан параллелепипед ABCDA₁B₁C₁D₁. Докажите, что AC ∥ A₁C₁ и BD ∥ B₁D₁.", [
  ["Что известно о четырёхугольнике ACC₁A₁?", "AA₁ и CC₁ параллельны и равны, значит это параллелограмм", "Это обязательно ромб, так как AC — диагональ", "Одна пара противоположных сторон уже состоит из боковых рёбер.", "В плоскости ACC₁ проводим AC и A₁C₁. Как противоположные стороны параллелограмма они параллельны."],
  ["В какой плоскости рассмотреть вторую пару?", "В (BDD₁), где BB₁ ∥ DD₁ и BB₁ = DD₁", "В (ABC), содержащей обе диагонали BD и B₁D₁", "Повторите доказательство для двух оставшихся боковых рёбер.", "В (BDD₁) проводим BD и B₁D₁. Четырёхугольник BDD₁B₁ — параллелограмм, значит BD ∥ B₁D₁."]
]);
add("81а", "cube", "След прямой на нижнем основании", "Дан параллелепипед ABCDA₁B₁C₁D₁. M ∈ BB₁, N ∈ CC₁. Для тренировки BM = BB₁/3, CN = 2CC₁/3. Где MN пересечёт (ABC)?", [
  ["Какая плоскость содержит MN и пересекает основание по ребру?", "Плоскость BCC₁, общее ребро BC", "Плоскость ABB₁, общее ребро AB", "Обе точки принадлежат соседним боковым рёбрам.", "Прямая через M и N лежит в (BCC₁). Все общие точки этой грани с плоскостью основания находятся на BC."],
  ["Как найти X = MN ∩ (ABC)?", "В (BCC₁) продлить NM и CB до встречи за B", "В (BCC₁) продлить MN до встречи с BC за C", "Двигайтесь от большей доли бокового ребра к меньшей.", "На пути от N к M доля уменьшается от 2/3 до 1/3. До нуля надо пройти ещё столько же, поэтому X находится за B."]
]);
add("81б", "cube", "След прямой на верхнем основании", "Дан параллелепипед ABCDA₁B₁C₁D₁. M лежит на BB₁, BM = BB₁/3. Постройте пересечение прямой AM с плоскостью A₁B₁C₁.", [
  ["В какой плоскости можно решить задачу?", "В (ABB₁), проведя AM и A₁B₁", "В (ABC), проведя AM и AB", "Ищите грань с A и всем ребром BB₁.", "Плоскость ABB₁ встречается с верхней плоскостью по A₁B₁."],
  ["Как получить точку пересечения?", "Продлить AM за M и A₁B₁ за B₁ до встречи", "Взять B₁, потому что она выше M", "Продолжайте именно AM, сохраняя её наклон.", "AM достигает уровня верхнего основания за пределами грани. Точка пересечения принадлежит прямой A₁B₁, но лежит вне отрезка A₁B₁."]
]);
add("101", "tetra", "Общий центр трёх отрезков", "В тетраэдре ABCD середины AB, BC, CD, DA обозначьте M, N, P, Q, а середины AC и BD — U и V. Докажите, что MP, NQ и UV пересекаются в одной точке и делятся ею пополам.", [
  ["Что даёт четырёхугольник MNPQ?", "MN ∥ PQ ∥ AC и NP ∥ MQ ∥ BD. Диагонали MP и NQ делятся пополам", "MN ∥ PQ ∥ BD и NP ∥ MQ ∥ AC. Диагонали равны", "Примените средние линии в (ABC), (ACD), (BCD) и (ABD).", "В параллелограмме MNPQ обозначим середину диагонали MP через O. Это также середина NQ."],
  ["Как включить UV в доказательство?", "Рассмотреть параллелограмм MUPV с диагоналями MP и UV", "Рассмотреть треугольник MUV и считать MP его медианой", "В (ABC) и (BCD) возьмите средние линии, параллельные BC.", "MU ∥ PV ∥ BC. В (ACD) и (ABD) получаем UP ∥ MV ∥ AD. Диагонали MUPV делятся пополам в той же середине O отрезка MP."]
]);
add("109", "cube", "Линия двух диагональных плоскостей", "Дан параллелепипед ABCDA₁B₁C₁D₁. Плоскости через пары противоположных боковых рёбер пересекаются по прямой a. Докажите, что a параллельна боковым рёбрам и встречает все четыре пространственные диагонали.", [
  ["Как построить a?", "В (ABC) найти O = AC ∩ BD, в (A₁B₁C₁) найти O₁ = A₁C₁ ∩ B₁D₁ и провести OO₁", "Провести AC в (ABC) и принять a = AC", "Найдите по одной общей точке двух диагональных плоскостей на каждом основании.", "O и O₁ принадлежат обеим плоскостям. В параллелограмме ACC₁A₁ отрезок OO₁ соединяет середины AC и A₁C₁, значит он параллелен AA₁."],
  ["Где a пересекает все диагонали?", "В середине OO₁", "В центре O нижней грани", "Рассмотрите центры двух диагональных параллелограммов.", "В (ACC₁) диагонали AC₁ и A₁C, а в (BDD₁) диагонали BD₁ и B₁D проходят через центр соответствующего параллелограмма. Оба центра — середина OO₁."]
]);
add("110", "cube", "Две параллельные треугольные плоскости", "Дан параллелепипед ABCDA₁B₁C₁D₁. Докажите, что плоскости A₁DB и D₁CB₁ параллельны.", [
  ["Какие диагонали передней и задней граней параллельны?", "A₁B в (ABB₁) и D₁C в (DCC₁)", "A₁B в (ABB₁) и DC₁ в (DCC₁)", "Сопоставьте между собой нижние и верхние концы диагоналей при переносе вдоль AD.", "Параллельный перенос на вектор AD переводит A₁ в D₁, B в C. Поэтому A₁B ∥ D₁C."],
  ["Какая вторая пара направлений завершит доказательство?", "A₁D в (ADD₁) и B₁C в (BCC₁)", "A₁D в (ADD₁) и BC₁ в (BCC₁)", "На этот раз сопоставьте грани переносом вдоль AB.", "A₁D ∥ B₁C. В первой плоскости выбранные прямые пересекаются в A₁, во второй — в C. По признаку параллельности плоскостей утверждение доказано."]
]);

const chapters=[
 '§ 4 · Пункт 14. Первые построения',
 'I · Сечения тетраэдра',
 'I · Сечения параллелепипеда',
 'I · Вопросы и дополнительные задачи',
 'II · Перпендикулярность и углы',
 'III · Призма и параллелепипед',
 'III · Пирамида и правильные многогранники',
 'III · Вопросы и дополнительные задачи',
 'IV · Цилиндр',
 'IV · Конус и усечённый конус',
 'IV · Сфера и шар',
 'IV · Вопросы и дополнительные задачи',
 'IV · Сечение как метод. Вписанные и описанные тела',
 'V · Объёмы многогранников и тел вращения',
 'V · Вопросы и дополнительные задачи',
 'VII · Координаты и повторение стереометрии',
 'Подготовка к ЕГЭ',
 'Задачи с практическим содержанием',
 'Подготовка · Аксиомы и следы'
];
function chapter(row){
 const {code,prep}=row;
 if(prep)return 18;
 if(code.startsWith('п.'))return 0;
 if(code.startsWith('Вопрос'))return 3;
 if(code.startsWith('III.'))return 7;
 if(code.startsWith('IV.'))return 11;
 if(code.startsWith('V.'))return 14;
 if(code.startsWith('ЕГЭ'))return 16;
 if(code.startsWith('Практ.'))return 17;
 const n=parseInt(code,10);
 return 1+[76,88,116,200,239,285,320,345,370,396,422,440,515,560].filter(x=>n>=x).length;
}
function quizStep([q,yes,no,hint,after],seed){
 const common={q:esc(q),hint:esc(hint),after:esc(after),error:'Выбрано «'+esc(no)+'». '+esc(hint)};
 const number=String(yes).trim().match(/^([−-]?\d+(?:[.,]\d+)?(?:\/\d+)?)\s*(см²|дм²|м²|мм²|см³|м³|дм³|см|дм|м|мм|°|%)?$/u);
 if(number){
  const read=s=>{const [a,b=1]=s.replace('−','-').replace(',','.').split('/');return Number(a)/Number(b)};
  const answer=number[1],label=number[2]?'Ответ в '+number[2]:'Ответ';
  return {...common,error:v=>(esc(v).length>22?'Проверьте вычисление. ':'Получилось '+esc(v)+'. ')+esc(hint),answer,label,placeholder:'Число или дробь',check:v=>{
   const s=v.replace(/\s+/g,'');
   return /^[−-]?\d+(?:[.,]\d+)?(?:\/\d+)?$/.test(s)&&Math.abs(read(s)-read(answer))<1e-8;
  }};
 }
 const options=[esc(yes),esc(no)];
 if(Array.from(q+seed).reduce((a,c)=>Math.imul(a^c.charCodeAt(0),16777619),2166136261)>>>31)options.reverse();
 return {...common,options,answer:esc(yes)};
}
rows.sort((a,b)=>chapter(a)-chapter(b)||((parseInt(a.code,10)||0)-(parseInt(b.code,10)||0)));
const tasks=rows.map(({code,kind,title,text,steps:raw,mode,prep},idx)=>{
 const model=construction(code),group=chapters[chapter(rows[idx])];
 const steps=raw.map((r,j)=>quizStep(r,code+j));
 if(model&&!model.preview)steps.push(model.step);
 const flat=model?'':profile(code,kind,mode);
 const name=(/^\d/.test(code)?'№ ':'')+code+' · '+title;
 const view=model?(k,sel,ok,hint)=>paint(model,k,sel,ok,hint,steps.length-1,code):()=>flat;
 return {code,name,group,intro:esc(text),steps,view};
});
return {title:'Сечения по Атанасяну',subtitle:'Геометрия, 10–11 классы · Издание 2024 года · '+tasks.length+' заданий. Выберите раздел и номер. В конце курса можно повторить аксиомы и метод следов.',css,tasks};
};
