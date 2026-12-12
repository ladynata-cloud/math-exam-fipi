'use strict';
// Only build a detached test copy of a verified index. Never replace an existing file.
const fs = require('node:fs');
const {createHash} = require('node:crypto');
const assert = require('node:assert/strict');
const bytes = fs.readFileSync(process.argv[2]);
const sha = createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex');
assert(['06310fb2e8a763e4d2f04ac3c593f663b98e7260','35e4420a532617b9046d5a1a4d3bd4f6b7182f7b'].includes(sha));
const html = bytes.toString('utf8');
const before = 'controls.hidden=false;updateEdition();';
assert.equal(html.split(before).length, 2);
// Store a page number only, scoped to this history entry. Do not put search text in a URL.
const patch = String.raw`controls.hidden=false;
  function numberOfPage(value){
    var m=String(value).trim().match(/^(?:стр\.?\s*)?(\d{1,2})$/iu);
    return m && Number(m[1])>=1 && Number(m[1])<=79 ? Number(m[1]) : null;
  }
  function rememberPage(){
    var page=numberOfPage(input.value);
    try {
      var state=history.state || {};
      if((state.bookPage || null)!==page)history.replaceState({...state,bookPage:page},'');
    } catch (_) { /* Browser restrictions must not prevent searching. */ }
  }
  function restorePage(){
    var page=history.state && history.state.bookPage;
    if(Number.isInteger(page) && numberOfPage(page)===page)input.value=String(page);
    updateEdition();
  }
  input.addEventListener('input',rememberPage);
  document.getElementById('book-clear').addEventListener('click',rememberPage);
  document.querySelectorAll('.jump a[href^="#"]').forEach(function(link){
    link.addEventListener('click',rememberPage);
  });
  window.addEventListener('pageshow',function(){setTimeout(restorePage,0);});
  restorePage();`
fs.writeFileSync(process.argv[3], html.replace(before, () => patch), {flag:'wx',mode:0o600});
