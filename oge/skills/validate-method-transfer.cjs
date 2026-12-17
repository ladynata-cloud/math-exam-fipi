"use strict";
// Reconstruct each answer from the text, scale or visible measurements.
// Nothing below reads hidden answer keys or trusts an explanatory solution.
const assert=require("node:assert/strict");
const {lesson,grade,parse}=require("./method-transfer.js");
const topics=["n6","n7","n8","n9","n10","n11","n12","n13","n14","n19"];
const digits=s=>Array.from(s.replace(/−\s*/g,"-").matchAll(/-?\d+/g),m=>Number(m[0]));
function reduced(n,d){
  for(let v=Math.abs(n);v>1;v--)if(n%v===0&&d%v===0)return n/v+"/"+d/v;
  return n+"/"+d;
}
function fractions(step){
  const [a,b,c,d]=digits(step.given);
  let m=1;
  while(m%b||m%d)m++;
  return [m,a*m/b,c*m/d,reduced(a*d+c*b,b*d)];
}
function axis(step){
  const {a,b,unit,zero}=step.figure;
  const ticks=Array.from({length:9},(_,k)=>Math.round(100*unit)*(k-zero)/100);
  const A=ticks[a],B=ticks[b];
  assert.notEqual(A,B);assert.notEqual(Math.abs(A),Math.abs(B));
  return [Math.round((ticks[4]-ticks[0])*25)/100,A,B,A>B?"A":"B",A*A>B*B?"A":"B"];
}
function graph(step){
  const {heights,uy,ux}=step.figure;
  const index=step.given.includes("пунктирной")?1:0;
  const [v,w]=heights[index].map(y=>y*uy);
  const x=digits(step.fields[1].label)[0];
  assert.equal(x,4*ux);
  const k=reduced(w-v,x);
  return [v,w,k,v];
}
function interval(step){
  const matched=step.given.match(/(−?\d+)x \+ (\d+) ([<>≤≥]) (−?\d+)/);
  const [a,b,c]=[matched[1],matched[2],matched[4]].map(v=>Number(v.replace("−","-")));
  const ok=x=>({"<":a*x+b<c,">":a*x+b>c,"≤":a*x+b<=c,"≥":a*x+b>=c})[matched[3]];
  const edge=Array.from({length:21},(_,i)=>i-10).find(x=>a*x+b===c);
  assert(Number.isInteger(edge));assert.notEqual(ok(edge-1),ok(edge+1));
  const dir=ok(edge-1)?"Влево":"Вправо",fill=ok(edge)?"Закрашенная":"Пустая";
  return {all:[edge,dir,fill,ok(edge+1)?edge+1:edge-1],rhs:c-b,ok};
}
function urn(r,b,red){
  const total=r+b;
  let withReturn=0,withoutReturn=0,second=0,secondBack=0;
  for(let i=0;i<total;i++)for(let j=0;j<total;j++){
    secondBack++;if(i!==j)second++;
    if((i<r)===red&&(j<r)===red){withReturn++;if(i!==j)withoutReturn++;}
  }
  return [secondBack/total,reduced(withReturn,secondBack),second/total,reduced(withoutReturn,second)];
}
function solutionsFor(topic,seed){
  const q=lesson(topic,seed).steps;
  const final=q.at(-1);
  switch(topic){
    case "n6":{
      const [m,a,b,c]=fractions(q[0]), [d,,,f]=fractions(final);
      return [[m],[a,b],[c],[d,f]];
    }
    case "n7":{
      const [first,left,right,greater,farther]=axis(q[0]);
      return [[first],[left,right],[greater,farther],axis(final).slice(1)];
    }
    case "n8":{
      const [a,x]=digits(q[0].given),z=x+a,k=digits(final.given)[0];
      return [[z],[z*z,Math.sqrt(z*z)],final.fields.map(f=>Math.sqrt((k-digits(f.label)[0])**2))];
    }
    case "n9":{
      const [p,u,w]=digits(q[0].figure.numerator),[n,v]=digits(final.figure.numerator);
      const domain=Array.from({length:61},(_,i)=>i-30);
      const banned=item=>domain.find(x=>x+digits(item.figure.denominator)[0]===0);
      const candidates=domain.filter(x=>x<0&&(x+p)*(x+u)*(x+w)===0);
      const acceptable=candidates.filter(x=>x!==banned(q[0]));
      const control=domain.filter(x=>x<0&&x!==banned(final)&&(x*x+n)*(x+v)===0);
      assert.equal(candidates.length,2);
      assert.equal(acceptable.length,1);assert.equal(control.length,1);
      return [[banned(q[0])],candidates,[acceptable[0],acceptable[0]-banned(q[0])],[banned(final),control[0],control[0]-banned(final)]];
    }
    case "n10":{
      const [r,b]=digits(q[0].given),[u,v]=digits(final.given);
      const [,withBack,count,without]=urn(r,b,true);
      return [[reduced(r,r+b)],[r-1,count],[without,withBack],urn(u,v,false)];
    }
    case "n11":{
      const [a,b,k,c]=graph(q[1]);
      return [[q[0].figure.uy],[a,b],[k,c],graph(final)];
    }
    case "n12":{
      const [m,v]=digits(q[0].given),[s,k]=digits(q[2].given),[d,t]=digits(final.given);
      return [[reduced(m,60)],[v*m/60],[reduced(s,k),s*60/k],[reduced(t,60),d*60/t]];
    }
    case "n13":{
      const {all,rhs}=interval(q[0]);
      return [[rhs],[all[0]],all.slice(1,3),interval(final).all];
    }
    case "n14":{
      function terms(t){
        const [a,d]=digits(t.given).filter(Boolean),n=digits(t.question).filter(Boolean)[0];
        const days=[a];while(days.length<=n)days.push(days.at(-1)+d);
        return [days.length-1,days.reduce((z,value)=>z+value,0),days.at(-1)];
      }
      const [n,total,last]=terms(q[0]);
      return [[n,n+1],[last],[total],terms(final)];
    }
    case "n19":{
      const a=seed+3,b=seed+4,s=digits(final.given)[0];
      return [[a,b],[2*a-b,Math.abs(a-b)],[s+1,s-1,s*s,(s+1)*(s-1)]];
    }
    default:throw new Error(topic);
  }
}
function run(){
  let checked=0,controls=0,rejections=0,free=0;
  const field={kind:"number"};
  for(const s of ["", "1/0", "3/00", "2e5", "Infinity", "2 + 4", "<img>", "2/5/3","0.00000001"])assert(parse(field,s).error,s);
  assert.equal(parse(field,"−3/2").value,-1.5);assert.equal(parse(field,"-1,5").value,-1.5);
  for(const topic of ["n5","n15","n18","n20","__proto__","constructor"])assert.equal(lesson(topic,0),null);
  for(const topic of topics){
    const fresh=new Set();
    for(let seed=0;seed<6;seed++){
      const rows=solutionsFor(topic,seed),accepted=[];
      assert.equal(rows.length,lesson(topic,seed).steps.length);
      const reject=(item,raw,index)=>{
        const r=grade(item,raw.map(String));
        assert(!r.ok,JSON.stringify([topic,seed,raw,r,item.question]));
        assert.equal(r.index,index,JSON.stringify([topic,seed,raw,r,item.question]));
        assert(r.message.length>5);rejections++;
        return r;
      };
      rows.forEach((answers,index)=>{
        const item=lesson(topic,seed,accepted).steps[index],raw=answers.map(String);
        assert.equal(raw.length,item.fields.length,topic);
        const correct=grade(item,raw);
        assert(correct.ok,JSON.stringify([topic,seed,index,item,raw,correct]));
        assert(!/NaN|undefined|Infinity/.test([item.given,item.question,correct.proof].join(" ")));
        if(index===rows.length-1){
          assert.equal(item.hint,"");fresh.add(JSON.stringify([item.given,item.figure,raw]));controls++;
        }else assert(item.hint.length>25);
        for(let i=0;i<raw.length;i++){
          const alt=raw.slice();
          alt[i]="";assert(reject(item,alt,i).format);
          if(item.fields[i].options)alt[i]=item.fields[i].options.find(v=>v!==raw[i]);
          else if(topic==="n13"&&index===3&&i===3)alt[i]=raw[0];
          else if(topic==="n19"&&index===0)alt[i]=i===0?0:raw[0];
          else if(topic==="n19"&&index===2&&i===0)alt[i]=0;
          else alt[i]=1009;
          reject(item,alt,i);
        }
        if(topic==="n6"&&index===3){
          const [u,v]=raw[1].split("/").map(Number);
          const uncut=reject(item,[raw[0],2*u+"/"+(2*v)],1);
          assert(!uncut.format&&/Сократи дробь/.test(uncut.message),"reduction is part of the skill");
          if(seed%2){
            assert.match(item.given,/разность/);
            assert.match(reject(item,[raw[0],-u+"/"+v],1).message,/местами/);
          }
          assert(!reject(item,[raw[0],"1009/5"],1).format);
        }
        if(topic==="n13"&&index===3){
          const {ok,all}=interval(item);
          for(let x=-20;x<=20;x++){
            assert.equal(!!grade(item,raw.slice(0,3).concat(String(x))).ok,x!==all[0]&&ok(x));
            free++;
          }
        }
        if(topic==="n19"&&(index===0||index===2)){
          const side=digits(item.given)[0];
          for(let a=1;a<=12;a++)for(let b=1;b<=12;b++){
            const candidate=index===0?[a,b]:[a,b,side*side,a*b];
            const result=grade(item,candidate.map(String));
            assert.equal(!!result.ok,index===0? a+a>b&&a+b>a&&a!==b : 2*(a+b)===4*side&&a*b!==side*side);
            if(index===0&&result.ok){
              const proof=lesson(topic,seed,[[a,b]]).steps[1];
              assert(grade(proof,[2*a-b,Math.abs(a-b)].map(String)).ok);
            }
            free++;
          }
        }
        accepted.push(correct.values);checked++;
      });
    }
    assert.equal(fresh.size,6,topic+" independent examples");
  }
  console.log("OGE_TRANSFER_MATH_OK",{checked,controls,rejections,free});
}
module.exports={topics,solutionsFor};
if(require.main===module)run();
