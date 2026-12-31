import fs from 'node:fs';
import path from 'node:path';

const origin = 'https://mathexam.space';
const mime = { '.gif': 'image/gif', '.png': 'image/png' };
const policy = "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:";

// The classroom adapter normally records graph help even outside a room.
// The download omits that adapter. Remember help against the native task
// object so closing the panel cannot erase it or affect the next question.
function trackGeometryHelp() {
  const current = document.body.dataset.ogeGeometry === '17' ? () => CUR : () => TR.task;
  const helped = new WeakSet();
  Object.defineProperty(window, 'OgeGeometryHelpUsed', { get: () => helped.has(current()) });
  document.addEventListener('click', event => {
    const button = event.target.closest('button,a,[data-act],summary');
    if (!button) return;
    if ((button.id === 'courseHintToggle' && document.getElementById('courseHintPanel')?.hidden) ||
        button.closest('#courseHintPanel')) {
      const task = current();
      if (task) helped.add(task);
    }
  }, true);
}

// These handlers live in the classroom adapters online. Preserve the personal
// part in downloads, without the room transport, replay or shared-state code.
// Refuse to guess new boundaries if an adapter is reorganized.
function personalGeometry(pathname, board, read) {
  const match = /^\/trainers\/oge-task(16|17|18|23|24|25)-/.exec(pathname);
  if (!match) return '';
  const task = Number(match[1]);
  const proof = task >= 23;
  if (board !== (proof ? '/trainers/oge-part2-geometry-board.js' : '/trainers/oge-geometry-board.js')) return '';
  const source = read(board, 'utf8');
  const boundaries = proof
    ? ['function installPersonalPractice(){', '\n}\nconst clone=']
    : ['  if (!active) {\n    const q = selector => doc.querySelector(selector);', '\n  }\n\n  // Assistance is sticky'];
  const [open, close] = boundaries;
  const start = source.indexOf(open), end = source.indexOf(close);
  if (start < 0 || start !== source.lastIndexOf(open) || end < start || end !== source.lastIndexOf(close)) {
    throw new Error(`Review personal geometry handlers in ${board}`);
  }
  const handlers = source.slice(start + open.length, end);
  return `(function(root,doc){
'use strict';
const page=${task};
const q=(s,host=doc)=>host.querySelector(s),qa=(s,host=doc)=>Array.from(host.querySelectorAll(s));
${handlers}
})(window,document);`;
}

export function exportStandalone(root, html, entry) {
  const source = new URL(entry.sourceHtml, origin);
  const inline = new Set(entry.inlineAssets);
  const omit = new Set(entry.offlineOmitAssets);
  const deferred = [];
  const read = (sitePath, encoding) => fs.readFileSync(path.join(root, sitePath), encoding);
  const scriptText = code => code.replace(/<\/script/gi, '<\\/script');
  const json = value => JSON.stringify(value).replaceAll('<', '\\u003c');
  const withPractice = entry.slug === 'ege-profil-start';
  const skillMap = '/ege-profil/skill-map.js';
  if (withPractice && (source.pathname !== '/ege-profil/start/index.html' || !inline.has(skillMap))) {
    throw new Error('START practice requires its course and skill map');
  }

  // The skill map normally fetches these on demand. Only the standalone
  // START export embeds them. Include reviewed files in dependency order,
  // before the map mounts and before app.js starts the first lesson.
  function embedStartPractice() {
    const dir = '/ege-profil/rehearsal/';
    const banks = [
      'core', 'geometry', 'equations', 'deep', 'parameters',
      'algebra-transfer', 'analysis-transfer', 'applied-transfer', 'arrow-transfer',
      'box-transfer', 'chance-transfer', 'event-transfer', 'extrema-transfer',
      'first-transfer', 'graph-transfer', 'plane-transfer', 'solid-transfer',
      'symbol-transfer', 'triangle-transfer', 'trig-transfer', 'vector-transfer'
    ];
    // Keep the dialog CSS inert until it is cloned into the shadow root.
    const css = read(dir + 'practice.css', 'utf8').replace(/<\/style/gi, '<\\/style');
    deferred.push(`<template id="profile-practice-style"><style>\n${css}\n</style></template>`);
    for (const name of [...banks, 'practice', 'entry']) {
      const file = dir + name + '.js';
      deferred.push(`<script data-inline-source="${file}">\n${scriptText(read(file, 'utf8'))}\n</script>`);
    }
  }

  const imagePaths = [...(entry.offlineImages || [])];
  for (const id of entry.offlineCourseExamples || []) {
    const base = `/assets/course-examples/${id}`;
    imagePaths.push(`${base}.gif`, ...Array.from({ length: 5 }, (_, index) => `${base}-${index}.png`));
  }
  const media = Object.fromEntries(imagePaths.map(file => {
    const imageType = mime[path.extname(file)];
    if (!imageType) throw new Error(`Unsupported standalone image: ${file}`);
    return [file, `data:${imageType};base64,${read(file).toString('base64')}`];
  }));

  function asset(ref) {
    const url = new URL(ref, source);
    if (url.origin === origin && omit.delete(url.pathname)) return null;
    if (url.origin !== origin || !inline.delete(url.pathname)) {
      throw new Error(`Unreviewed standalone asset in ${entry.sourceHtml}: ${ref}`);
    }
    return url.pathname;
  }

  // Keep parser-blocking scripts in place. Run deferred classics in their original
  // order after the page markup, retaining data attributes and currentScript.
  html = html.replace(/<!--[\s\S]*?-->|<style\b[^>]*>[\s\S]*?<\/style\s*>|<script\b([^>]*)>[\s\S]*?<\/script\s*>|<link\b[^>]*>/gi, (tag, attrs) => {
    if (attrs !== undefined) {
      const src = attrs.match(/\s+src="([^"]+)"/i);
      if (!src) return tag;
      const key = asset(src[1]);
      if (!key) {
        const personal = personalGeometry(source.pathname, new URL(src[1], source).pathname, read);
        if (!personal) return '';
        const help = ['/trainers/oge-task17-quadrilaterals.html', '/trainers/oge-task18-grid.html'].includes(source.pathname)
          ? `<script data-offline-geometry-help>\n(${scriptText(trackGeometryHelp.toString())})();\n</script>\n`
          : '';
        return `${help}<script data-offline-geometry-personal>\n${scriptText(personal)}\n</script>`;
      }
      if (/\s(?:async|type|integrity)\b/i.test(attrs)) throw new Error(`Unsupported script attributes: ${tag}`);
      const options = attrs.replace(src[0], '').replace(/\s+defer\b/i, '');
      const script = `<script data-inline-source="${key}"${options}>\n${scriptText(read(key, 'utf8'))}\n</script>`;
      if (key === '/assets/oge-23-support.js' && entry.slug === 'oge-task23-geometry-calculations') {
        // The old offline formatter is part of two persisted keys, for written
        // drafts and for assisted conditions. Keep that exact wording while
        // importing the current diagrams, grading and explanations unchanged.
        if (/\sdefer\b/i.test(attrs)) throw new Error('Expected synchronous OGE 23 support');
        return `<script>const offlineRhombText = SUBS.rhombAng.text;</script>\n${script}\n<script>SUBS.rhombAng.text = offlineRhombText;</script>`;
      }
      if (withPractice && key === skillMap) {
        if (!/\sdefer\b/i.test(attrs)) throw new Error('Expected the deferred START skill map');
        embedStartPractice();
      }
      if (!/\sdefer\b/i.test(attrs)) return script;
      deferred.push(script);
      return '';
    }
    if (!/^<link\b/i.test(tag)) return tag;
    if (/\brel="canonical"/i.test(tag)) return tag;
    const href = tag.match(/\shref="([^"]+)"/i)?.[1];
    if (/^https:\/\/fonts\.(?:googleapis|gstatic)\.com(?:\/|$)/i.test(href || '')) return '';
    if (!href || !/\brel="stylesheet"/i.test(tag)) throw new Error(`Unreviewed standalone link: ${tag}`);
    const key = asset(href);
    return key ? `<style data-inline-source="${key}">\n${read(key, 'utf8').replace(/<\/style/gi, '<\\/style')}\n</style>` : '';
  });

  if (inline.size || omit.size) throw new Error(`Unused standalone assets in ${entry.sourceHtml}: ${[...inline, ...omit].join(', ')}`);
  if (!/<head\b[^>]*>/i.test(html) || !/<\/body>/i.test(html)) throw new Error(`Missing head or body: ${entry.sourceHtml}`);

  const config = { source: source.href, media };
  const runtime = read('/scripts/trainer-download-runtime.js', 'utf8');
  let head = /<head\b[^>]*>/i;
  if (entry.slug === 'ege-baza-practice') {
    // Keep the encoding declaration ahead of the large embedded animations.
    head = /<head\b[^>]*>\s*<meta charset="utf-8">/i;
    if (!head.test(html)) throw new Error('Expected the UTF-8 declaration before EGE Base assets');
    // The full site's course home is a separate page. Use the embedded map instead.
    const navigation = read('/scripts/ege-baza-offline.js', 'utf8');
    deferred.push(`<script data-offline-baza>\n${scriptText(navigation)}\n</script>`);
    html = html.replace(/<\/head>/i, `<style>
      a[data-online]::after{content:" · на сайте ↗";font-size:.84em;font-weight:500}
      .reader-parent .offline-edition{font-size:14px;color:#365b4b}
      #cards .card{scroll-margin-top:12px}
      #main .actions label:has(#import),#import{max-width:100%;min-width:0}
    </style></head>`);
  }
  html = html.replace(head, tag => `${tag}
<meta http-equiv="Content-Security-Policy" content="${policy}">
<script data-offline-runtime>
(${scriptText(runtime)})(${json(config)});
</script>`);
  return html.replace(/<\/body>/i, () => `${deferred.join('\n')}\n</body>`).replace(/[\t ]+$/gm, '');
}
