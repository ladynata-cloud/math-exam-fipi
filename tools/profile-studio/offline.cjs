'use strict';
// Usage with Node 24 and esbuild: node tools/profile-studio/offline.cjs /path/to/MathExam.html
// The readable single file contains no notes, student work, analytics, or teacher-only cards.
const fs=require('node:fs');
const path=require('node:path');
const esbuild=require('esbuild');
const source=path.resolve(__dirname,'../../ege-profil/masterskaya');
if(!process.argv[2])throw Error('Specify output path');
const output=path.resolve(process.argv[2]);
let html=fs.readFileSync(path.join(source,'index.html'),'utf8');
// The shared site navigator needs the network. The course link in the offline footer is absolute.
html=html.replace(/  <script defer src="\/assets\/assistant\/navigator-(?:data|widget)\.js\?v=20261105-site1"><\/script>\n/g,'');
// Classroom controls and their QR endpoint belong to the hosted lesson.
html=html.replace(/^<(?:script defer src|script src|link rel="stylesheet" href)="\/(?:shared\/classroom-mode|exam-lab\/classroom)\.(?:js|css)">(?:<\/script>)?\n/gm,'');
async function build() {
const js=(await esbuild.build({
 // The studio statically imports its four lessons. Omit the full course's
 // dynamic imports, whose globs would include unrelated pages and network loaders.
 plugins:[{name:'studio-catalog',setup(api) {
   api.onLoad({filter:/[\\/]profile-workshops[\\/]catalog\.js$/},({path:file})=>{
     const src=fs.readFileSync(file,'utf8');
     const end=src.indexOf('export function getLesson(');
     if(end<0||!src.slice(0,end).includes('export function lessonStages(')) throw Error('Catalog layout changed');
     return {contents:src.slice(0,end),loader:'js'};
   });
 }}],
 stdin:{contents:"window.ProfileExamMap=require('../exam-map.js');require('./studio.js');",resolveDir:source},
 // The course normally adds its own stylesheet relative to import.meta.url.
 // The studio bundles that stylesheet and excludes the dynamic loader.
 define:{'import.meta.url':'document.baseURI'},
 format:'iife',platform:'browser',target:'es2020',bundle:true,write:false,minify:true,charset:'utf8'
})).outputFiles[0].text;
html=html.replace(/<script type="module" src="studio.js"><\/script>/,()=>'<script>'+js.replace(/<\/script/gi,'<\\/script')+'</script>');
html=html.replace(/<link rel="stylesheet" href="([-.a-z]+\.css)">/g,(_,file)=>{
 const css=esbuild.buildSync({entryPoints:[path.join(source,file)],bundle:true,loader:{'.woff2':'dataurl'},write:false,minify:true,charset:'utf8'}).outputFiles[0].text;
 return '<style>'+css+'</style>';
});
const licenses=['manrope','lora','caveat'].map(f=>fs.readFileSync(path.join(source,'fonts',f+'-OFL.txt'),'utf8')).join('\n');
html=html.replace('</head>',()=>'<script type="text/plain" id="font-licenses">'+licenses.replace(/<\/script/gi,'<\\/script')+'</script>\n</head>' );
if(!/data:font\/woff2/.test(html)||/<script\b[^>]*\bsrc=|link rel="stylesheet"|\.\/styles\.css/.test(html))throw Error('Local dependencies remain');
fs.writeFileSync(output,html);
console.log('Single file generated',fs.statSync(output).size,'bytes');
}
build().catch(error=>{console.error(error);process.exitCode=1;});
