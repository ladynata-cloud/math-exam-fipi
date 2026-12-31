// Build with esbuild 0.25.12. The classroom download uses the same prompts,
// exact checker, drawings, keyboard controls and print view as the lessons.
const fs = require('node:fs');
const path = require('node:path');
const {buildSync} = require('esbuild');
const home = path.resolve(__dirname,'..');
const app = path.resolve(home,'assets/profile-workshops/pair');
const css = fs.readFileSync(path.join(app,'styles.css'),'utf8');
const result = buildSync({
  stdin:{resolveDir:app,contents:`
    import {createPair} from './view.js';
    import {tasks} from './content.js';
    const views = new Map(), main = document.querySelector('main');
    const menu = document.createElement('section');
    menu.className = 'pick';
    menu.innerHTML = '<h1>Практикум А и Б</h1><p>Выбери задачу. Начни с прогноза, проверь его на модели и обоснуй свой ответ.</p>';
    for (const n of [19,18,14,17]) {
      const row = document.createElement('section');
      row.innerHTML = '<h2>№ '+n+'</h2>';
      tasks[n].forEach((task,i)=>{
        const a = document.createElement('a');
        a.href = '#'+n+'-pair-'+('ab'[i]);
        a.textContent = 'АБ'[i]+' · '+task.title;
        row.append(a);
      });
      menu.append(row);
    }
    function render() {
      const match = /^#(19|18|14|17)-(pair-[ab])$/.exec(location.hash);
      if (!match) {
        main.replaceChildren(menu); document.title='MathExam · Практикум А и Б';
      } else {
        const n = +match[1], v = match[2], key = n+v;
        if (!views.has(key)) views.set(key,createPair(n,v==='pair-b'?1:0,s=>s?'#'+n+'-'+s:'#menu',true));
        const view = views.get(key);
        document.title='MathExam · № '+n+' · '+view.show();
        main.replaceChildren(view.root);
      }
      main.focus({preventScroll:true});
      window.scrollTo(0,0);
    }
    addEventListener('hashchange',render);
    render();
  `},
  bundle:true,write:false,charset:'utf8',platform:'browser',target:'es2020',
  format:'esm',minify:true,legalComments:'none'
});
const js = result.outputFiles[0].text;
if (/<\/script/i.test(js)) throw Error('Unexpected script delimiter');
const html = `<!doctype html>
<html lang="ru"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; img-src data:; connect-src 'none'; form-action 'none'; base-uri 'none'">
<title>MathExam · Практикум А и Б</title>
<style>
body{max-width:1120px;margin:auto;padding:0 clamp(10px,3vw,32px);color:#142e42;background:#fbfaf5;font:17px/1.48 system-ui}
body>header{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;padding:12px 0;margin-bottom:10px;color:#06665c;border-bottom:1px solid #bed4cd}
body>header strong{font:700 25px Georgia,serif}
main:focus{outline:none}
h1,h2,p{margin:0}
.pick{max-width:880px;margin:4vh auto}
.pick h1{font:700 clamp(32px,5vw,54px)/1.1 Georgia,serif;margin-bottom:12px}
.pick p{max-width:600px;margin-bottom:24px}
.pick section{display:grid;grid-template-columns:100px 1fr 1fr;gap:12px;border-top:1px solid #c2d4ce;padding:18px 0;align-items:center}
.pick h2{font:700 24px Georgia,serif;color:#973e0d}
.pick a{padding:12px 14px;border:1px solid #a2c5bc;border-radius:10px;background:#e8f3ee;text-decoration:none;color:#06665c;font-weight:620}
.pick a:hover,.pick a:focus-visible{background:#06665c;color:white}
@media(max-width:690px){.pick section{grid-template-columns:1fr}.pick{margin:14px 0}body{font-size:16px}}
${css}
</style></head>
<body class="ab-offline"><header><strong>MathExam</strong> <small>10–11 классы · Без сети</small></header>
<main id="atlas-entrance" tabindex="-1"><noscript>Открой файл в браузере с включённым JavaScript.</noscript></main>
<script type="module">${js}</script></body></html>
`;
const file = path.join(home,'downloads/profile-pairs/MathExam.html');
if (process.argv.includes('--check')) require('node:assert/strict').equal(fs.readFileSync(file,'utf8')===html,true,'Rebuild the offline practice');
else fs.writeFileSync(file,html);
console.log(path.basename(file),Buffer.byteLength(html),'bytes');
