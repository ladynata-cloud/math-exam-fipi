// Only the downloadable copies use embedded dependencies. Keep the original
// teaching logic, links and the editable files inside each ZIP.
import fs from 'node:fs';
import path from 'node:path';

function progressions(root, html) {
  const bank = JSON.parse(fs.readFileSync(path.join(root, 'data/task14-progressions-2022-2025.json'), 'utf8'));
  if (!Array.isArray(bank.tasks) || !bank.tasks.length) throw Error('Missing task 14 data');
  const images = {};
  for (const {image} of bank.tasks) {
    if (!image || images[image]) continue;
    if (!/^assets\/task14\/[a-z0-9-]+\.jpeg$/i.test(image)) throw Error('Unexpected task artwork');
    images[image] = 'data:image/jpeg;base64,' + fs.readFileSync(path.join(root, image)).toString('base64');
  }
  // Fail the build if the source loader changes. Never ship a partial rewrite.
  function block(start, end, code) {
    const a = html.indexOf(start), b = html.indexOf(end, a + start.length);
    if (a < 0 || b < a || a !== html.lastIndexOf(start)) throw Error('Unexpected task 14 source at ' + start);
    html = html.slice(0, a) + code + html.slice(b);
  }
  const tasks = JSON.stringify(bank.tasks).replaceAll('<', '\\u003c');
  block('  const DATA_URLS = [', '  const $ = (id) => document.getElementById(id);',
    '  const packagedTasks = ' + tasks + ';\n  const packagedImages = ' + JSON.stringify(images) + ';\n');
  block('  function getImage(t){', '  function guessOp(task){',
    '  function getImage(t){ return t.image ? packagedImages[t.image] : null; }\n');
  block('  async function fetchTasksWithTimeout(url){', '  async function boot(){', '');
  block('      const attempts = [];', '      TASKS = ALL_TASKS.slice();', '      ALL_TASKS = packagedTasks;\n');
  if (/DATA_URLS|fetchTasksWithTimeout|IMAGE_BY_ID|\bfetch\s*\(/.test(html)) throw Error('Old task loader remains');
  return html;
}

export function legacySingle(root, html, {slug}) {
  if (slug === 'task14-progressions-trainer') return progressions(root, html);
  if (['ege-profile-vectors-trainer', 'formuly-sokrashchennogo-umnozheniya',
    'mcko-linejka', 'teatr-formul-daily'].includes(slug)) {
    // Use the existing system font fallbacks on a disconnected device.
    html = html.replace(/<link\b[^>]*href="https:\/\/fonts\.(?:googleapis|gstatic)\.com(?:\/[^"]*)?"[^>]*>\r?\n?/gi, '');
  }
  if (slug === 'bisector-trainer-v2' || slug === 'formuly-sokrashchennogo-umnozheniya') {
    html = html.replace(/<link rel="stylesheet" href="\/assets\/oge-wayfinding\.css(?:\?[^"]*)?">\r?\n?/g,
      () => '<style>\n' + fs.readFileSync(path.join(root, 'assets/oge-wayfinding.css'), 'utf8').trim() + '\n</style>\n')
      .replace(/<script defer src="\/assets\/oge-wayfinding\.js"><\/script>\r?\n?/g, '')
      .replace(/<nav class="oge-wayfinding"[^>]*>[\s\S]*?<\/nav>/g,
        nav => nav.replace(/href="\/(?!\/)/g, 'href="https://mathexam.space/'));
    if (html.includes('/assets/oge-wayfinding.')) throw Error('Unexpected navigation markup in ' + slug);
  }
  return html;
}
