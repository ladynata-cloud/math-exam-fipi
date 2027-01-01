/* Build the single-file download from exactly the same lesson, including the MIT QR license. */
const fs = require('node:fs');
const assert = require('node:assert/strict');
const path = require('node:path');
const root = path.resolve(__dirname,'..');
function read(file) {return fs.readFileSync(path.join(root,file),'utf8');}
const license=read('learning/vendor/qrcode-generator.LICENSE.txt');
const out=path.join(root,'downloads/class-set.html');
const html=read('school-discovery/class-set.html')
  .replace('<link rel="stylesheet" href="/shared/classroom-mode.css">\n<script src="/shared/classroom-mode.js"></script>\n','')
  .replace('<link rel="stylesheet" href="class-set.css">',()=>'<style>'+read('school-discovery/class-set.css')+'</style>')
  .replace(/<script defer src="[^"]+"><\/script>\n/g,'')
  .replace('</body>',()=>['learning/qr.js','assets/atlas-aids.js','assets/atlas-keys.js','school-discovery/class-set.js'].map(file=>
    '<script>\n'+(file.startsWith('learning/')?'/*\n'+license+'\n*/\n':'')+
    read(file).replace(/<\/script/gi,'<\\/script')+'\n</script>').join('\n')+'\n</body>');
assert.doesNotMatch(html,/<script[^>]* src=|<link rel="stylesheet"/);
if (process.argv.includes('--check')) assert.equal(fs.readFileSync(out,'utf8'),html);
else fs.writeFileSync(out,html);
