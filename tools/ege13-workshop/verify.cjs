'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const {routes,check}=require('./math.cjs');
const dir=path.resolve(__dirname,'../../ege-profil/trigonometry/workshop');
const context={window:{}};
vm.runInNewContext(fs.readFileSync(path.join(dir,'bank.js'),'utf8'),context,{timeout:1000});
const bank=JSON.parse(JSON.stringify(context.window.EGE13_BANK));
assert.equal(bank.length,routes.length);
const seen=new Set();
for(const route of routes){
 const group=bank.find(r=>r.slug===route.slug);assert.ok(group);check(route,group.tasks);
 for(const [i,t] of group.tasks.entries()){
   assert.equal(t.eq,route.tasks[i].eq);
   assert.ok(!seen.has(t.id));seen.add(t.id);
   for(const k of ('field' in route.tasks[i]?['field']:['lo','hi','ends']))assert.equal(t[k],route.tasks[i][k]);
 }
}
require('./parser-test.cjs')(require(path.join(dir,'parser.js')));
console.log('Verified '+bank.length+' routes, '+seen.size+' exercises, exact answer parser and original-equation checks.');
module.exports=bank;
