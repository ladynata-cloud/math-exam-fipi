// The download can be moved away from its original directory. Both the
// single file and ZIP entry points run the six local lessons without fetching
// siblings. Keep the individual editable pages in the ZIP as well.
import fs from 'node:fs';
import path from 'node:path';

export function packageConstructions(folder, entry) {
  const read = name => fs.readFileSync(path.join(folder, name), 'utf8');
  const lessons = JSON.parse(read('manifest.json')).trainers;
  const files = lessons.map(lesson => lesson.file);
  if (new Set(files).size !== 6 || files.length !== 6 ||
      files.some(file => !/^trainers\/[a-z0-9-]+\.html$/.test(file))) {
    throw Error('Unexpected list of construction lessons');
  }
  const pages = Object.fromEntries(files.map(name => [name, read(name)]));
  const json = JSON.stringify(pages).replaceAll('<', '\\u003c');
  const css = read('assets/site.css');
  function replace(html, from, to) {
    if (html.split(from).length !== 2) throw Error('Unexpected construction export: ' + from);
    return html.replace(from, () => to);
  }
  for (const name of ['index.html', entry.slug + '.html']) {
    let html = read(name);
    if (files.some(file => !html.includes("file:'" + file + "'"))) {
      throw Error('Construction manifest and menu differ');
    }
    html = replace(html, '<link rel="stylesheet" href="assets/site.css">', '<style>\n' + css + '\n</style>');
    html = html.replace(/(<a\b[^>]*?\shref=")\/(?!\/)/gi, '$1https://mathexam.space/');
    html = replace(html, 'const TRAINERS = [', 'const lessonHTML = ' + json + ';\nconst TRAINERS = [');
    // srcdoc also lets the parent read the completion indicator on file://.
    // Reassigning srcdoc creates a new document, including on Restart.
    html = replace(html, 'const src = force ? `${t.file}?r=${Date.now()}` : t.file;', 'const src = lessonHTML[t.file];');
    html = replace(html, "$('trainerFrame').src = src;", "$('trainerFrame').srcdoc = src;");
    html = replace(html, "function openSeparateTrainer(){window.open(trainerById(activeId).file, '_blank', 'noopener');}",
      `function openSeparateTrainer(){
  const data=lessonHTML[trainerById(activeId).file];
  const url=URL.createObjectURL(new Blob([data],{type:'text/html;charset=utf-8'}));
  window.open(url,'_blank','noopener');
  setTimeout(()=>URL.revokeObjectURL(url),60000);
}`);
    html = replace(html, "const base=location.href.split('?')[0].split('#')[0];",
      "const base='https://mathexam.space/azbuka-postroeniy-reviewed/';");
    fs.writeFileSync(path.join(folder, name), html.replace(/[ \t]+(?=\r?$)/gm, '').replaceAll('\r\n','\n'));
  }
}
