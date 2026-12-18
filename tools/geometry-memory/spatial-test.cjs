process.chdir(__dirname)
const fs=require('fs'),vm=require('vm'),A=require('node:assert/strict')
let scene={innerHTML:'',setPointerCapture:()=>{}}
const ctx={popup:()=>{},btn:()=>{},esc:s=>s,$:s=>s==='scene'?scene:{},document:{querySelectorAll:()=>[]}}
vm.createContext(ctx)
vm.runInContext(fs.readFileSync('src/spatial.js','utf8')+';this.api=space',ctx)
let trials=ctx.api.trials, models=ctx.api.models
let count=0;
for (let [id,t] of Object.entries(trials)) {
 let m=models[t.model]
 A(t.options.includes(t.correct))
 for(let opt of t.options)for(let p of opt)A(m.points[p],id+' '+opt)
 for(let right of m.right){
  let [p,q,r]=right.split('').map(a=>m.points[a])
  A(Math.abs(p.reduce((sum,x,k)=>sum+(x-q[k])*(r[k]-q[k]),0))<1e-7,id+right)
 }
 ctx.api.show(id)
 for(let y=-175;y<=180;y+=15)for(let b=10;b<=68;b+=18){
  ctx.$('yaw')
  scene.onpointerdown({pointerId:1,clientX:0,clientY:0})
  scene.onpointermove({pointerId:1,clientX:y,clientY:b})
  scene.onpointerup({pointerId:1})
  A(!/undefined|NaN|Infinity/.test(scene.innerHTML));count++
 }
 for(let x of t.options)ctx.api.choose(x)
 ctx.api.reset()
}
console.log('3D checks',Object.keys(trials).length,count)
