// Rebuild the atlas as one downloadable document. Existing course links stay on mathexam.space.
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const atlasDir = path.resolve(__dirname, '../school-discovery/atlas');
const siteRoot = path.resolve(__dirname, '..');
function standalone(directory, configure, extra = '') {
  const read = ref => fs.readFileSync(ref.startsWith('/') ? path.join(siteRoot, ref) : path.join(directory, ref), 'utf8');
  const code = [];
  let html = configure(read('index.html'));
  html = html.replace(/<link rel="stylesheet" href="([^"]+)">/g, (_, href) => '<style>' + read(href) + '</style>');
  html = html.replace(/<script defer src="([^"]+)"><\/script>/g, (_, src) => {
    code.push(read(src));
    return '';
  });
  const scripts = [extra,...code].filter(Boolean).map(s => '<script>' + s.replace(/<\/script/gi,'<\\/script') + '</script>').join('\n');
  return html.replace('</body>', () => scripts + '\n</body>');
}
function build() {
  const lab = standalone(path.join(atlasDir, 'visual-lab'), html => html
    .replace('href="../../../"','target="_top" href="https://mathexam.space/"')
    .replace('href="../"','href="#map" data-atlas-back'));
  // A srcdoc page has no canonical URL of its own. Its back link returns to the local atlas.
  const labHtml = lab.replace('</body>','<script>document.querySelector("[data-atlas-back]").onclick=function(e){e.preventDefault();parent.location.hash="map"};</script></body>');
  const embedded = 'window.MathExamLabDocument = ' + JSON.stringify(labHtml).replace(/</g,'\\u003c') + ';';
  return standalone(atlasDir, html => html.replace('<html lang="ru">','<html lang="ru" data-preview>')
    .replace(/href="\/(?!\/)/g,'href="https://mathexam.space/')
    .replace(/<a [^>]*data-live-practice[^>]*>[^<]*<\/a>/g,'')
    .replace('href="./visual-lab/"','href="#lab/witness"'), embedded);
}
if (require.main === module) {
  if (!process.argv[2]) throw Error('Pass the output HTML path.');
  fs.writeFileSync(process.argv[2],build());
}
module.exports = {build};
