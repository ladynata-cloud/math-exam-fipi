// Independent numerical oracles and substitution checks for the published variants.
const assert = require('node:assert/strict');
const {test}=require('node:test');
const bank=require('../mcko/bank.js');
const value=v=>Array.isArray(v)?v[0]/v[1]:v;
const html=require('node:fs').readFileSync('mcko/index.html','utf8');
const choose2=n=>n*(n-1)/2;
function oracle(n){
  const a=n+3,b=n+6,c=n+5,d=n+8,k=n+2,x=n+11,y=2*n+7,m=2+n%4,h=3*n+23;
  const p=((n+2)%7+2)/10,f=(21+3*n)/100;
  const r=1-p;
  const sorted=[d+1,d-2,d+5,d-3,d+4].sort((x,y)=>x-y);
  const outcomes=Array.from({length:16},(_,i)=>i.toString(2).padStart(4,'0'));
  const solutions={
    order:75+y,shopping:500-24*a-y*5,chart:y+4,part:6*c-c,fence:2*x+2*a-3,
    clock:(11*60+10+2*n)-(9*60+30+n),packing:(a*(n+8)+2*a)/a,
    area:(2*a)*(2*c),speed:3*x+3*d,trips:Math.ceil((c*8+3)/8),
    missing:d*(y+4),weight:1000*(a-c/20),pairs:(2*x+c-c)/2,sequence:k+5*a,pages:x,
    decimals:(452+17*n)/100-1.38,seats:5*x*(1-3/5),coord:x+4*k,rate:d,
    tank:10*c*30*40*0.75/1000,frac:0.5+a/(4*x),sign:-a*(y-4*x),
    negative:(x/6-1/3)*(-3/a),abs:-k*Math.abs(-d-a),ratio:8*x*3/8,
    linear:k,average:4*x-(a+y+d),scale:d*50000/100000,discount:x*100*(1-d/100),
    power:a**5*a**2/a**4,line:b+(b+3*m-b)*d/3,travel:2*d*(2*d/(2*d-d)),
    coeff:((a-b)**2-(-a-b)**2)/2+2*n+9,difference:((h+1)**2-(h-1)**2)/2,
    mixture:30*d*(20/12-1),digits:Array.from({length:9},(_,i)=>999+17*n-i).find(j=>j%9===0),
    expand:a,system:b,segment:(2*n+9-d)/2,angle:(180-2*a)/2,parallel:(180-2*d)/2,
    bisect:180-h-(b+25),incenter:180-(180-2*h)/2,perimeter:(3*d+6+3)/3,
    median:Math.max(d+5+m,a,d+1,b,d+3)-[d+5+m,a,d+1,b,d+3].sort((u,v)=>u-v)[2],
    chance:1-d/(a+d+5),weighted:0.4*b+0.6*(d+3),combos:choose2(d),
    radical:Math.sqrt(2*a*a)*Math.sqrt(8),roots:(a+d+Math.sqrt((a+d)**2-4*a*d))/2,
    vieta:(a+d)**2-2*a*d,square:4*Math.sqrt(b*d+1),rational:d,inverse:b,
    inequality:Array.from({length:100},(_,i)=>i-50).filter(z=>(z+a)*(z-b)<0).length,
    pyth:Math.hypot(3*a,4*a),trapezoid:a*b+8*b/2,similar:d*(3*a/a)**2,
    circle:2*Math.sqrt((5*a)**2-(3*a)**2),boat:((d+m)-(d-m))/2,param:d,mod:b-a+b+a,
    data:sorted.reduce((u,v)=>u+v)/5-sorted[0],frequency:1-(40+p*10)/50,
    union:((d+9)+(c+8)-a)/50,conditional:a/(2*d),branch:0.6*f+0.2*(1-f),
    draw:1-a*c/choose2(a+c),first:r*r*p,
    binomial:outcomes.filter(s=>s.split('1').length===3).length*(f*(1-f))**2,
    expectation:p*(30-a)-(1-p)*a,adjacent:d/choose2(d),atLeast:1-p**3,
    growth:100*d-100*d*1.2*0.8,geo:3*a/(1-0.25),
    arith:Array.from({length:10},(_,i)=>a+i*p*10).reduce((u,v)=>u+v),
    trig:2*a*Math.cos(-Math.PI/3)+4*c*Math.sin(Math.PI/6)**2,
    identity:25*a*Math.sin(2*Math.asin(0.6)),trigRoot:Math.acos(0.5)*180/Math.PI/a,
    max:-(a**2)+2*a*a+c,exponent:Math.log2(2**(d+3)/8),log:a+2**(p*10),
    derivative:((a+1)**3-(a-1)**3)/2-1-c,
    cube:Math.hypot(3*a,4*a,12*a),pyramid:a*a*3*c/3,space:Math.sqrt((13*a)**2-(5*a)**2),
    vectors:a*d-3*c+2*p*10,section:(Math.hypot(a,a)*a)**2,parameter:(d-1)*(d+1),
    radicalEq:(1+Math.sqrt(1+4*(a*a-a)))/2,count:2*choose2(d)*(d-2)
  };
  return solutions;
}
test('Check every numeric solution, including probability bounds and equation domains',()=>{
  let count=0;
  for(const [,plan,size,seed] of html.matchAll(/data-plan="([^"]+)" data-size="(\d+)" data-seed="([\d ]+)"/g)){
    bank.build({plan,size,seed}).forEach((task,i)=>{
      const n=Number(seed.split(' ')[i]),z=value(task.answer),a=n+3,d=n+8;
      const expected=oracle(n)[task.id];
      assert.ok(Math.abs(z-expected)<1e-7,JSON.stringify({plan,n,id:task.id,z,expected}));
      if(task.id==='expand')assert.equal(z*(z+n+6)-(z-2)**2,(n+10)*a-4);
      if(task.id==='rational')assert.equal((z*z-a*a)/(z-a),d+a);
      if(task.id==='radicalEq')assert.equal(Math.sqrt(z+a*a-a),z);
      if(task.id==='linear')assert.equal(a*(2*z+n+5),a*(2*(n+2)+n+5));
      if(['draw','branch','chance','union','conditional','binomial','adjacent','frequency','first','atLeast'].includes(task.id))assert.ok(z>=0&&z<=1);
      count++;
    });
  }
  assert.equal(count,644);
});
