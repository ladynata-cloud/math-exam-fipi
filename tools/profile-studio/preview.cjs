'use strict';
// A narrow static preview: no site analytics, directory listings, uploads or pupil data.
const fs=require('node:fs');
const path=require('node:path');
const http=require('node:http');
const root=path.resolve(__dirname,'../..');
const front='/ege-profil/masterskaya/';
const allowed=/^\/(?:ege-profil\/(?:shared\/(?:math-parser|profile-store)\.js|exam-map\.js|masterskaya\/(?:index\.html|extra-experiments\.js|[a-z]+\.(?:js|css)|fonts\/[a-z0-9-]+\.woff2))|assets\/atlas(?:\.css|(?:-aids)?\.js)|assets\/assistant\/(?:navigator-(?:data|widget)\.js|widget\.css)|assets\/profile-workshops\/(?:pair\/styles\.css|(?:14|17|18|19|workshop|catalog|answer|18-graphs|17-geometry|draft|quick-data|quick-form|pair\/(?:content|models|view))\.js))$/;
const types={'.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.html':'text/html; charset=utf-8','.woff2':'font/woff2'};
function handler(req,res){
  res.setHeader('Cache-Control','no-store');
  res.setHeader('X-Content-Type-Options','nosniff');
  res.setHeader('X-Robots-Tag','noindex');
  res.setHeader('Referrer-Policy','no-referrer');
  res.setHeader('Content-Security-Policy',"default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; object-src 'none'; connect-src 'none'; base-uri 'none'; form-action 'none'");
  const url=req.url.split('?')[0];
  if(!['GET','HEAD'].includes(req.method))return res.writeHead(405).end();
  if(url==='/'||url===front.slice(0,-1))return res.writeHead(302,{Location:front}).end();
  const local=url===front?front+'index.html':url;
  // The shared navigator loads this one public script for the MathExam return link.
  if(local!=='/learning/site-return.js'&&!allowed.test(local))return res.writeHead(404).end();
  fs.readFile(path.join(root,local),(err,buffer)=>{
    if(err)return res.writeHead(404).end();
    res.writeHead(200,{'Content-Type':types[path.extname(local)],'Content-Length':buffer.length});
    res.end(buffer);
  });
}
if(require.main===module)http.createServer(handler).listen(3000,'0.0.0.0');
module.exports={handler};
