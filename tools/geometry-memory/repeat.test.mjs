import {cards} from './src/course.mjs'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import vm from 'node:vm'
const script=['plane-repeat','coordinate-repeat','spatial-repeat','spatial-transfer','review']
 .map(name=>fs.readFileSync(new URL('./src/'+name+'.js',import.meta.url),'utf8')).join(';\n')
let tries=0
const context=vm.createContext({record:()=>({tries})})
vm.runInContext(script,context)
const counts={p:0,s:0}
for(const c of cards){
 const questions=new Set(),answers=new Set()
 for(tries=0;tries<9;tries++){
  const result=context.repeatProblem(c)
  if(tries<2){assert.equal(result,null);continue}
  if(!result)continue
  const {task:[q,n,why],tip}=result
  assert(Number.isSafeInteger(n),c.id)
  for(const str of [q,why,tip])assert(str.length>4&&!/undefined|NaN|Infinity|\$\{/.test(str),c.id+' '+str)
  questions.add(q);answers.add(n)
 }
 if(!questions.size)continue
 assert.equal(questions.size,7,c.id)
 assert.equal(answers.size,7,c.id)
 counts[c.subject]++
}
assert.equal(counts.p,148)
assert.equal(counts.s,182)
console.log('Parameterized reviews',counts,'new exercises',7*(counts.p+counts.s))
