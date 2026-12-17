'use strict';
// Verify the edition and local-file boundary without uploading or distributing a PDF.
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const read = name => fs.readFileSync(path.resolve(__dirname, '../../books/ege', name), 'utf8');
const html = read('second-try.html');
const bank = JSON.parse(html.match(/<script id="data"[^>]*>([\s\S]*?)<\/script>/)[1]);
const expected = {b8:235,b9:240,b14:245,p5:251,p8:256,p13:261,p14:264,p15:267,p16:270,p17:273,p18:276,p19:279};
assert.deepEqual(Object.keys(bank).sort(),Object.keys(expected).sort());
const route = html.slice(html.indexOf('function route(){'),html.indexOf('function decimal('));
const activate = new vm.Script("let key,unit,s,n,doc,origin;"+route+"; route();");
for (const [key, page] of Object.entries(expected)) {
  const pro = key[0] === 'p';
  const chapter = pro ? 'profile' : 'base';
  const unit = bank[key];
  assert.equal(unit.extra, page);
  assert(read(chapter+'.html').includes(unit.pdf+'#page='+unit.page+'"'));
  for (const offline of [false,true]) {
    const elements = {};
    const id = name => elements[name] ||= {classList:{toggle(){}},append(){}};
    activate.runInNewContext({
      bank, id, offline, URLSearchParams, location:{hash:'#'+key,search:'?from=b'},
      document:{body:id('body')}, read(){}, save(){}, draw(){}, level(){return chapter}
    }, {timeout:800});
    assert.equal(id('reader').href,offline ? unit.local+'#page='+page : 'my-book.html#'+key[0]+page);
    assert.equal(id('bookmark').href,id('reader').href);
    assert(id('page-note').textContent.includes('с. '+page+'.'));
    assert.equal(id('book').href,offline ? unit.local+'#page='+page : unit.pdf+'#page='+unit.page);
    assert.equal(id('return').href,offline ? unit.local+'#page='+unit.page : chapter+'.html#practice-b-'+key.slice(1));
    assert.equal(id('bookmark').rel,'noopener noreferrer');
  }
}
for (const [file, target] of Object.entries({'base-15':'b56,87','base-20':'b72,89,90','profile-13':'p55,108,137','profile-19':'p82,85,110,111'})) {
  assert(read(file+'.html').includes('my-book.html#'+target+'"'));
}
const viewer = read('my-book.html');
assert(viewer.includes("connect-src 'none'"));
assert(!/\b(?:fetch|XMLHttpRequest|sendBeacon|localStorage|sessionStorage|indexedDB)\b/.test(viewer));
const code = new vm.Script(viewer.match(/<script>([\s\S]*?)<\/script>/)[1]);
function simulate(hash) {
  const nodes={};
  const values=[];
  const get = key => nodes[key] ||= {hidden:true, replaceChildren(){values.length=0},addEventListener(_,fn){this.run=fn},append(el){values.push(el)}};
  const released=[];
  const URL={createObjectURL(blob){assert.equal(blob.type,'application/pdf');return 'blob:local'},revokeObjectURL(url){released.push(url)}};
  code.runInNewContext({location:{hash},URL,document:{getElementById:get,body:{classList:{toggle(){}}},createElement(){return {}}}}, {timeout:800});
  return {get,values,released,select(file){get('book').files=file?[file]:[];return get('book').run()}};
}
(async()=>{
  for(const hash of ['','#b0','#p294','#b259','#b8,0','#b8&x=5','#p1,2,3,4,5','#p9%2F']) assert(simulate(hash).get('picker').hidden);
  const valid = new Blob(['%PDF-1.7']);
  for(const hash of ['#b240','#p279','#p55,108,137','#b258','#p293']){
    const test=simulate(hash);
    assert(!test.get('picker').hidden);
    await test.select(valid);
    assert.deepEqual(test.values.map(x=>x.href),hash.slice(2).split(',').map(x=>'blob:local#page='+x));
    await test.select(new Blob(['X']));
    assert.equal(test.values.length,0);
    assert.deepEqual(test.released,['blob:local']);
    assert(test.get('message').textContent.includes('PDF'));
    await Promise.all([test.select(valid),test.select(null)]);
    assert.equal(test.values.length,0);
  }
  console.log('EGE_BOOK_RETURN_OK');
})().catch(error=>{console.error(error);process.exitCode=1});
