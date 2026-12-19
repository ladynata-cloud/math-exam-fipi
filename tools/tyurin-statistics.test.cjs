'use strict';
const {JSDOM}=require('jsdom');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const dir=path.join(__dirname,'../trainers/tyurin-statistics'),html=fs.readFileSync(path.join(dir,'index.html'),'utf8');
const scripts=[...html.matchAll(/<script defer src="([^"]+)"/g)].map(m=>m[1]).filter(s=>!s.startsWith('/'));
const src=s=>fs.readFileSync(path.join(dir,s),'utf8');
const math={};math.window=math;vm.createContext(math);
for(const s of scripts.filter(s=>!s.includes('bridge')&&s!=='app.js'))vm.runInContext(src(s),math);
const lessons=math.TyurinStats.lessons,f=math.TyurinStats.f;
const sum=a=>a.reduce((t,x)=>t+x,0),mean=a=>sum(a)/a.length;
const num=v=>typeof v==='number'?v:Number(v.replace(',','.'));
const sq=a=>a*a,perm2=n=>n*(n-1),choose=(n,k)=>k===0||k===n?1:choose(n-1,k-1)+choose(n-1,k);
function oracle(lesson,data,s) {
  const r=data.rows,n=r.length,A=r[0],B=r[1],C=r[2],vs=r.map(row=>row[1]),v=mean(vs),D=mean(vs.map(y=>sq(y-v)));
  switch(lesson.id){
    case '113-4':return [Math.abs(A[1]-B[1]),A[2]-A[1],100*((A[2]+B[2])/(A[1]+B[1])-1)];
    case '113-5':return [sum(vs),B[1]/sum(vs),A[1]+C[1]];
    case '113-6':return [10*B[1],Math.max(...vs)-Math.min(...vs),v];
    case '113-9':return [C[1],vs.at(-1)-vs[0],Math.sign(vs.at(-1)-vs[0])];
    case '113-13':return [A[1]-v,sum(vs.map(x=>x-v)),sq(vs.at(-1)-v)];
    case '113-15':return [sum(vs.map(sq)),n*D,D];
    case '113-16':return [A[0]*A[2]+A[3],A[1],A[1]*sq(A[2])];
    case '113-17':return [B[3]-B[1],B[3]-B[1]-A[3]+A[1],mean(B.slice(1))-mean(A.slice(1))];
    case '113-18':return [B[1]+C[1],A[1]/sum(vs),150];
    case '113-19':return [A[1]/2,A[0]-A[1]/2,A[0]+A[1]/2];
    case '113-24':{const loss=x=>x[1]*num(x[2])*x[3];return [A[1]*num(A[2]),loss(B),loss(A)-loss(B)];}
    case '113-35':return [(A[1]+C[1])/sum(vs),0,(A[1]+B[1])/sum(vs)];
    case '113-41':{const total=perm2(A[0]);return [total,1/total,2/total];}
    case '113-43':{const total=choose(sum(vs),2);return [total,choose(A[1],2)/total,A[1]*B[1]/total];}
    case '113-44':{const area=B[1]*B[2],p=area/(A[1]*A[2]);return [area,p,1-p];}
    case '113-55':return [mean(B.slice(1)),sq((A[2]-A[1])/2),1];
    case '113-57':return [A[0],A[0]*sq(A[2]),A[0]*sq(A[2])+A[1]];
    case '113-61':{const p=A[1]/A[0],d=Math.abs(p-A[2]/100);return [p,d,100*d];}
    case '113-62':return [(A[2]+B[2])/2,(A[1]*A[2]+B[1]*B[2])/100,0];
    case '113-63':{const p=num(A[0]),nu=A[2]/A[1];return [nu,p,Math.abs(nu-p)];}
    case '113-65':return [choose(A[0],2),choose(A[0],2)*sq(A[1]),2**A[0]];
    case '113-66':return [choose(A[0],A[0]-A[1]),choose(A[0]+1,A[1]),2**A[0]];
    case '113-67':{const k=2+s%2;return [r[k][2],r[k-1][2]+r[k][2],n+1];}
    case '114-10':{const b=num(A[1])+num(A[2]);return [num(B[1]),b,num(A[2])/b];}
    case '114-11':return [A[1]+B[1],A[2]+B[2],4*A[2]];
    case '114-12':{const row=A[1]+A[2],col=A[1]+B[1],v=row*col/100;return [row,v,v===A[1]?1:0];}
    case '114-13':{const p=num(A[0]),k=A[1],tail=(1-p)**k;return [tail*p/(1-p),tail,1/p];}
    case '114-20':{const D=sq(A[1]),bound=D/sq(A[2]);return [D,bound,1-bound];}
    case '114-21':return [A[1],A[2]/A[0],A[2]/(A[0]*sq(A[3]))];
    case '114-22':{const n=A[0],p=num(A[1]),D=p*(1-p)/n;return [n*p,D,D/sq(num(A[2]))];}
    case '114-23':return [A[2]/A[1],A[0]*A[2]/A[1],A[3]/Math.sqrt(A[1])];
    case '114-28':
    case '114-29':{
      const xs=r.map(row=>row[0]),ys=vs,x=mean(xs),y=mean(ys),cov=sum(r.map(row=>(row[0]-x)*(row[1]-y)));
      const xx=sum(xs.map(i=>sq(i-x))),yy=sum(ys.map(i=>sq(i-y))),k=cov/xx,b=y-k*x;
      return lesson.id==='114-28'?[k,b,ys[1]-k*xs[1]-b]:[cov,cov/Math.sqrt(xx*yy),-cov/Math.sqrt(xx*yy)];
    }
    case '113-1':return [B[2],B[1]-B[2],A[2]-C[2]];
    case '113-2':{
      const minutes=x=>{const [hour,min]=x.split(':').map(Number);return hour*60+min;};
      const early=r.reduce((x,y)=>minutes(x[3])<minutes(y[3])?x:y);
      return [minutes(B[3])-minutes(B[1]),minutes(early[1])-420,minutes(C[3])-420];
    }
    case '113-3':{
      const costs=r.map(x=>x[2]*x[1]);
      return [costs[1],sum(costs),700-sum(costs)];
    }
    case '113-7':{
      const scale=A[2]/A[1];
      return [scale,C[1]*scale,C[1]*scale-B[1]*scale];
    }
    case '113-8':return [360*A[1]/sum(vs),100*B[1]/sum(vs),360*(1-C[1]/sum(vs))];
    case '113-10':{
      const bonus=Number(data.questions[1].prompt.match(/ещё (\d+) фото/)[1]);
      const target=Number(data.questions[2].prompt.match(/равнялось (\d+)/)[1]);
      return [v,mean([...vs.slice(0,-1),vs.at(-1)+bonus]),target*(n+1)-sum(vs)];
    }
    case '113-11':{
      const median=arr=>{
        const sorted=[...arr].sort((a,b)=>a-b),half=(arr.length-1)/2;
        return (sorted[Math.floor(half)]+sorted[Math.ceil(half)])/2;
      };
      return [median(vs.slice(0,5)),median(vs),median(vs.map((x,i)=>i===2?0:x))];
    }
    case '113-12':{
      const sorted=[...vs].sort((a,b)=>a-b);
      return [sorted[0],sorted.at(-1)-sorted[0],sorted.at(-1)-sorted[1]];
    }
    case '113-14':{
      const b=r.map(x=>x[2]),variance=mean(b.map(sq))-sq(mean(b));
      return [D,variance*n,variance-D];
    }
    case '113-20':{
      const count=predicate=>sum(r.map(([symbol,...k])=>sum(k.map((x,i)=>predicate(symbol,i)?x:0))));
      return [count(s=>s==='Звезда'),count((s,i)=>s!=='Звезда'&&i===0),count((s,i)=>s==='Звезда'||i===1)];
    }
    case '113-21':return [A[2]/A[1],100*(1-B[2]/B[1]),sum(r.map(x=>x[2]))/sum(vs)];
    case '113-22':{
      const digits=A.slice(1);
      if(A[0]==='Решка')digits.reverse();
      return [Number(digits.join('')),7-A[2],6-A[1]];
    }
    case '113-23':return [A[2]/A[1],1-B[2]/B[1],sum(r.map(x=>x[2]))/sum(vs)];
    case '113-25':return [sum(r.flatMap(x=>x.slice(1))),sum(A.slice(1)),sum(vs)];
    case '113-26':{
      const pairs=Array.from({length:A[1]},(_,i)=>Array.from({length:B[1]},(_,j)=>[i+1,j+1])).flat();
      return [pairs.length,new Set(pairs.map(sum)).size,pairs.filter(([x,y])=>x===y).length];
    }
    case '113-27':return [sum(vs),(B[1]/sum(vs))/(A[1]/sum(vs)),B[1]-mean([A[1],B[1]])];
    case '113-28':return [1/A[1],1/num(B[2]),1-sum(C.slice(2).map(num))];
    case '113-29':{
      let stars=0,both=0,keys=0;
      for(let x=1;x<=6;x++)for(let y=1;y<=6;y++){
        if(x+y===A[0])stars++;
        if(x<=A[1]){keys++;if(x+y===A[0])both++;}
      }
      return [stars,both,keys];
    }
    case '113-30':{
      const chance=test=>sum(r.filter(([steps])=>test(steps)).map(x=>num(x[1])));
      return [chance(x=>x>1),chance(x=>x%2===0),chance(x=>[3,4].includes(2+x))];
    }
    case '113-31':{
      const cells=A[0]*A[1],inside=(A[0]-2)*(A[1]-2);
      return [cells,4/cells,1-inside/cells];
    }
    case '113-32':{
      const bags=r.flatMap(([stars,count])=>Array(count).fill(stars));
      return [x=>x>=1,x=>!(x>1),x=>x!==2].map(test=>bags.filter(test).length/bags.length);
    }
    case '113-33':{
      const onlyA=A[1]-A[3],onlyB=A[2]-A[3],neither=A[0]-onlyA-onlyB-A[3];
      return [A[0]-neither,onlyA+onlyB,neither/A[0]];
    }
    case '113-34': {
      const count = sum(r.flatMap(row=>row.slice(1)));
      return [sum(vs)-A[1], A[2]/count, (count-sum(C.slice(1))-A[3]-B[3])/count];
    }
    case '113-36': {
      const onlyMuseum = A[1]-C[1], onlyPark = B[1]-C[1], any = onlyMuseum+B[1];
      return [any/50, 50-any, onlyMuseum+onlyPark];
    }
    case '113-37': return [A[1]/sum(vs), 1/sum(vs), C[1]/(sum(vs)+5)];
    case '113-38': {
      const p=A[2]/A[1], u=B[2]/B[1];
      return [p*u, p-p*u, p+u-p*u];
    }
    case '113-39': return [vs.reduce((x,y)=>x*y,1), A[1]*C[1], A[1]*B[1]*(C[1]+2)-A[1]*B[1]*C[1]];
    case '113-40': {
      const orders = n => Array.from({length:n},(_,i)=>i+1).reduce((a,b)=>a*b,1);
      return [orders(A[1]), orders(B[1])/B[1], orders(A[1])*orders(B[1])/(A[1]*B[1])];
    }
    case '113-42': {
      const x=A[1], y=B[1];
      return [perm2(x)/2, choose(x+y,2)-choose(x,2)-choose(y,2), x*perm2(y)/2];
    }
    case '113-45': {
      const long=A[1]-B[1];
      return [1-long/A[1], 1-(A[1]-2*C[1])/A[1], (long-C[1])/A[1]];
    }
    case '113-46': {
      const seconds = (a,b)=>Math.max(0,Math.min(b,A[2])-Math.max(a,A[1]))/(A[2]-A[1]);
      return [seconds(A[1],B[1]),seconds(B[1],B[2]),seconds(B[2]-5,B[2]+5)];
    }
    case '113-47': {
      const p=A[1]/A[0];
      return [1-p,p*p,p*p*(1-p)];
    }
    case '113-48': return [choose(A[0],1),perm2(A[0])/2,choose(A[0]-2,1)];
    case '113-49':{
      const p=A[0]/(A[0]+A[1]),ans=[0,0,0];
      function walk(path,chance){
        if(path.length===A[2]){
          const hits=sum(path);
          if(hits===1&&path[0])ans[0]+=chance;
          if(hits===1)ans[1]+=chance;
          if(hits)ans[2]+=chance;
          return;
        }
        walk([...path,1],chance*p);
        walk([...path,0],chance*(1-p));
      }
      walk([],1);return ans;
    }
    case '113-50':{
      let paths=[0];
      for(let i=0;i<A[0];i++)paths=paths.flatMap(x=>[x+A[1],x+A[2]]);
      const lengths=[...new Set(paths)].sort((x,y)=>x-y);
      return [lengths[1],lengths.length,paths.filter(x=>x===lengths.at(-1)).length/paths.length];
    }
    case '113-51':{
      const rest=1-sum(vs.filter(x=>x!=='?').map(num));
      const prob=test=>sum(r.filter(row=>test(row[0])).map(row=>row[1]==='?'?rest:num(row[1])));
      return [rest,prob(x=>x>2),prob(x=>x>=2&&x<=4)];
    }
    case '113-52':{
      const sectors=Array(A[0]).fill(1).concat(Array(A[1]).fill(0)),counts=[0,0,0];
      for(const x of sectors)for(const y of sectors)counts[x+y]++;
      if(counts.filter(t=>t===Math.max(...counts)).length!==1)throw Error('ambiguous mode');
      return [counts[2]/sum(counts),counts[1]/sum(counts),counts.indexOf(Math.max(...counts))];
    }
    case '113-53':{
      const expectation=xs=>sum(xs.map((x,i)=>x*num(r[i][2])));
      const after=[...vs];after[2]+=Number(data.questions[2].prompt.match(/по (\d+) шт/)[1]);
      return [expectation(vs),mean(vs),expectation(after)-expectation(vs)];
    }
    case '113-54':{
      const [a,b,c]=A;
      return [a-c+b,(a+b-c)+b,3*a+3*b-3*c];
    }
    case '113-56':{
      const weights=vs.map(p=>{const [a,b]=p.split('/').map(Number);return a/b;});
      const moment=k=>sum(r.map(([x],i)=>weights[i]*x**k));
      const variance=moment(2)-sq(moment(1));
      return [sq(Math.min(...r.map(row=>row[0]))-moment(1)),variance,Math.sqrt(variance)];
    }
    case '113-58':{
      const total=A[1]+A[2],target=Number(data.questions[2].prompt.match(/\d+/)[0]);
      return [A[0]*A[1]/total,A[0]-A[0]*A[1]/total,total*target/A[1]];
    }
    case '113-59':{
      const variance=(n,p)=>n*((1-p)*sq(p)+p*sq(1-p));
      const far=variance(A[1],num(A[2]));
      return [far,variance(B[1],num(B[2]))-far,variance(2*A[1],1-num(A[2]))];
    }
    case '113-60':return [A[2]/A[1],1-B[2]/B[1],sum(r.map(row=>row[2]))/sum(vs)];
    case '113-64':{
      const works=Array(A[1]).fill(1).concat(Array(B[1]).fill(0));
      let pairs=0,mixed=0,triples=0;
      for(let i=0;i<works.length;i++)for(let j=i+1;j<works.length;j++){
        pairs++;
        for(let k=j+1;k<works.length;k++){
          triples++;
          if(works[i]+works[j]+works[k]===2)mixed++;
        }
      }
      return [pairs,mixed,triples];
    }
    case '114-1':{
      const [a,b]=vs;
      return [perm2(a)+2*a*b+perm2(b),a*b,perm2(a)+2*a*b];
    }
    case '114-2':{
      const [l,r]=vs, pairs=[];
      for(let x=1;x<=l;x++)for(let y=1;y<=r;y++)pairs.push([x,y]);
      return [([x,y])=>x===1&&y===1,([x,y])=>x===y,([x,y])=>y>x].map(hit=>pairs.filter(hit).length/pairs.length);
    }
    case '114-3':{
      const p=A[3]/100, freq=(A[2]+B[2])/(A[1]+B[1]);
      return [freq,Math.abs(p-freq)*100,p];
    }
    case '114-4':{
      const all=sum(A.slice(1))+sum(B.slice(1));
      return [all-A[1]-A[2],all-A[1],B[2]/all];
    }
    case '114-5':{
      const [a,b,intersection]=vs, single=(a-intersection)+(b-intersection);
      return [single+intersection,single,100-single-intersection];
    }
    case '114-6':{
      const [a,b]=vs, total=perm2(a+b);
      return [perm2(a)/(total-b*(a+b-1)),a*b/(total-a*(a+b-1)),a*b/total];
    }
    case '114-7':{
      const times=r.map(row=>sum(row.slice(1)));
      return [new Set(times).size,times.filter(t=>t===times[0]).length/times.length,times[1]+B[1]];
    }
    case '114-8':{
      const p=vs.map(v=>v==='?'?100-sum(vs.filter(Number.isFinite)):v);
      return [p[2],sum(p.slice(2)),sum(p.slice(1,3))];
    }
    case '114-9':{
      const x=A.slice(1),y=B.slice(1),variance=a=>mean(a.map(sq))-sq(mean(a));
      return [mean(x),variance(x),variance(y)-variance(x)];
    }
    case '114-14':{
      const [icons,colors]=A, all=sq(icons)*colors;
      return [all,all-icons*colors,all-sq(icons-1)*colors];
    }
    case '114-15':{
      const [total,k]=A;
      const ways=m=>Array.from({length:m},(_,i)=>i+1).reduce((a,b)=>a*b,1);
      const fixed=ways(total-k), first=ways(total)/choose(total,k);
      return [fixed,first,(total-k+1)*first];
    }
    case '114-16':{
      const [photos,k]=A, all=choose(photos,k);
      return [all,all-choose(photos-1,k),choose(photos+1,k)];
    }
    case '114-17':{
      const [green,grey,n]=A, count=green+grey;
      return [2**n,green*grey**(n-1)/count**n,sq(green)*count**(n-2)/count**n];
    }
    case '114-18':{
      const p=num(A[1]);
      let mass=[1];
      for(let i=0;i<A[0];i++) mass=Array.from({length:i+2},(_,j)=>(mass[j]||0)*(1-p)+(mass[j-1]||0)*p);
      return [mass[1],mass[2],sum(mass.slice(1))];
    }
    case '114-19':{
      const n=A[0],p=num(A[1]),ex=n*p,ex2=ex+perm2(n)*sq(p),variance=ex2-sq(ex);
      return [ex,variance,Math.sqrt(variance)];
    }
    case '114-24':{
      const h=num(A[2]),height=(1-(A[1]-A[0])*h)/(B[1]-B[0]);
      const outside=(A[1]-1-A[0])*h+(B[1]-A[1]-1)*height;
      return [0,height,1-outside];
    }
    case '114-25':{
      const [a,b,start,end]=A,len=b-a;
      return [1/len,a+len/2,Math.max(0,Math.min(end,b)-Math.max(a,start))/len];
    }
    case '114-26':{
      const left=A[0]-A[1]*num(A[2]),phi=num(A[3]);
      return [2*A[0]-left,1-phi,1-(phi-(1-phi))];
    }
    case '114-27':{
      const survival=t=>num(A[1])**(t/A[0]),t=A[0];
      return [survival(3*t),survival(t)*(1-survival(t)),survival(3*t)/survival(2*t)];
    }
    default:throw Error(lesson.id);
  }
}
assert.equal(lessons.size,96);
let checked=0, diagnoses=0;
for(const lesson of lessons.values()){
  const unique=new Set();
  for(let s=1;s<=11;s++){
    const data=lesson.make(s), expected=oracle(lesson,data,s);
    assert.equal(new Set(data.questions.map(q=>q.prompt)).size,3);
    for(const [i,q] of data.questions.entries()){
      assert(Math.abs(q.answer-expected[i])<1e-9,lesson.id+' form '+i+' sample '+s);
      assert(q.calculation.length>=2 && q.error.length>13,lesson.id+' '+i+' '+q.calculation);
      if(lesson.id==='113-4'&&i===2){
        const [city,other]=data.rows;
        const initial=city[1]+other[1], end=city[2]+other[2], change=end-initial;
        const cue=(value,attempt=1)=>q.coach({value,attempt,is:n=>Math.abs(value-n)<=0.00000051});
        assert.match(cue(change),/в тысячах человек/);
        assert.match(cue(change,2),new RegExp(city[1]+' .* '+other[1]));
        assert.match(cue(change/initial),/долю изменения/);
        assert.match(cue(change/initial,2),/Умножь.*100/);
        assert.match(cue(100*change/end),/в знаменателе.*2006/i);
        assert.match(cue(100*end/initial),/исходные 100%/);
        assert.match(cue(-100*change/initial),/знак изменения/);
      }
      if(q.mistakes){
        const [[wrong,diagnosis]]=q.mistakes;
        assert(Number.isFinite(wrong)&&Math.abs(wrong-q.answer)>0.00001&&diagnosis.length>13,lesson.id+' diagnosis '+s);
        diagnoses++;
      }
      const shown=f(q.answer).replace(',','.').split('/').map(Number);
      assert(Math.abs(shown[0]/(shown[1]??1)-q.answer)<1e-9,lesson.id+' worked display');checked++;
    }
    unique.add(JSON.stringify(data.rows));
  }
  assert(unique.size>=2,lesson.id+' fresh input data');
}
assert.equal(checked,3168);
assert(diagnoses>=2079);
function page(id,saved){
 const dom=new JSDOM(html,{url:'https://math.test/trainers/tyurin-statistics/index.html#lesson/'+id,runScripts:'outside-only'}),w=dom.window;
 w.TextEncoder=TextEncoder;w.Math.random=()=>0;if(saved)w.localStorage.setItem('math:tyurin-stats:v1:'+id,saved);
 for(const s of scripts)w.eval(src(s));return dom;
}
function input(w,selector,value){const el=w.document.querySelector(selector);el.value=value;el.dispatchEvent(new w.Event('input',{bubbles:true}));}
function submit(w){w.document.querySelector('form').dispatchEvent(new w.Event('submit',{bubbles:true,cancelable:true}));}
function action(w,name){w.document.querySelector('[data-action='+name+']').click();}
// §4, Екатеринбург и Казань. Не переносим разбор ответа в проверку.
{
 const id='113-4',key='math:tyurin-stats:v1:'+id;
 const record={id,variant:21,stage:'learn',model:0,results:[],draft:'',attempts:0,hint:0,feedback:''};
 let w=page(id,JSON.stringify(record)).window;
 action(w,'practice');
 const feedback=()=>w.document.querySelector('#feedback').textContent;
 input(w,'#answer','23');submit(w);assert.match(feedback(),/в тысячах человек/);
 const saved=w.localStorage.getItem(key);w.close();
 w=page(id,saved).window;
 assert.match(feedback(),/в тысячах человек/);
 input(w,'#answer','23/2398');submit(w);assert.match(feedback(),/Доля.*100/);
 input(w,'#answer','2300/2398');submit(w);assert.match(feedback(),/после исправления/);
 w.close();
 const check={...record,stage:'check',results:['first','first']};
 w=page(id,JSON.stringify(check)).window;
 const data=lessons.get(id).make(1+(record.variant+5)%11),[a,b]=data.rows;
 input(w,'#answer',String(a[2]+b[2]-a[1]-b[1]));submit(w);
 assert(!feedback().includes('в тысячах человек'));
 assert.equal(JSON.parse(w.localStorage.getItem(key)).feedback,'wrong');
 w.close();
}
for(const l of lessons.values()){
 const shortCycle=['113-67','114-23'].includes(l.id);
 // The first compatible new variant (6) has the same question order
 // and wraps at the third check. Keep testing saved variant zero, too.
 for(const legacy of shortCycle?[false,true]:[false]){
 const record={id:l.id,variant:0,stage:'learn',model:0,results:[],draft:'',attempts:0,hint:0,feedback:''};
 let dom=page(l.id,legacy?JSON.stringify(record):null),w=dom.window;const key='math:tyurin-stats:v1:'+l.id;
 const variant=shortCycle&&!legacy?6:0;
 assert.equal(JSON.parse(w.localStorage.getItem(key)).variant,variant);
 assert.equal(w.document.querySelector('#title').textContent,l.title);
 assert.equal(new URL(w.document.querySelector('#board').href).searchParams.get('trainer'),'/trainers/tyurin-statistics/index.html#lesson/'+l.id);
 assert(w.document.querySelector('#related').href.includes('/'));const prev=w.document.querySelector('#work').textContent;
 input(w,'#model','4');assert.notEqual(w.document.querySelector('#work').textContent,prev);
 action(w,'practice');input(w,'#answer','9999999');submit(w);assert.match(w.document.querySelector('#feedback').textContent,/Проверь/);
 const raw=w.localStorage.getItem(key);dom.window.close();dom=page(l.id,raw);w=dom.window;assert.equal(w.document.querySelector('#answer').value,'9999999');
 action(w,'hint');action(w,'hint');input(w,'#answer',f(oracle(l,l.make(variant+2),variant+2)[2]));submit(w);action(w,'next');
 for(let i=0;i<3;i++){
   if(i===2)action(w,'hint');const seed=1+(variant+3+i)%11,d=l.make(seed);
   input(w,'#answer',f(oracle(l,d,seed)[i]));submit(w);assert.match(w.document.querySelector('#feedback').textContent,/Верно/);action(w,'next');
 }
 assert.match(w.document.querySelector('#work h2').textContent,/пройдена/);assert.deepEqual(JSON.parse(w.localStorage.getItem(key)).results,['first','first','help']);
 action(w,'again');assert.equal(JSON.parse(w.localStorage.getItem(key)).variant,variant===6?31:7);dom.window.close();
 }
}
console.log(checked+' independently recalculated questions; '+lessons.size+' full study, practice, mastery and resume journeys');
