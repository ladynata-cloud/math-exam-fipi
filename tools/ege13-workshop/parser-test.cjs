const assert=require('node:assert/strict');
function check(api){
 for(const [s,r] of [['0',[0]],['π/3; −5π/6',[-10,4]],['2*pi, -пи',[ -12,24]],['+π; π; -π',[-12,12]],['1/2π\n0π',[0,6]],['− 5 π / 6',[-10]],['∅',[]],['{}',[]],['нет корней',[]],['нет',[]],['',null],['π/5',null],['π/0',null],['ππ',null],['1',null],['π;;π',null],['π -π',null],['1e2π',null],['3.5π',null],['alert(0)',null]]) assert.deepEqual(api.parse(s),r,s);
 for(let n=-48;n<=48;n++) assert.deepEqual(api.parse(api.format(n)),[n]);
 assert.equal(api.format(-6),'−π/2');assert.equal(api.format(24),'2π');
}
module.exports=check;if(require.main===module)check(require(process.argv[2]));
