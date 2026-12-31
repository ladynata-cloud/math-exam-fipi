// Orthographic-style affine drawing. The same map projects the edges,
// the circular arc in its own plane, and the two sides of the right-angle sign.
const add = (p,q)=>p.map((v,i)=>v+q[i]);
const mul = (p,k)=>p.map(v=>v*k);
const unit = p=>mul(p,1/Math.hypot(...p));
const project = ([x,y,z])=>[92+38*x+34*y,292+11*x-31*y-27*z].map(v=>+v.toFixed(2));
const A=[0,0,0],B=[6,0,0],C=[6,4,0],D=[0,4,0],Z=[0,0,5];
const [E,F,G,H] = [A,B,C,D].map(p=>add(p,Z));
const faces = [
  {id:'ABCD', vertices:[A,B,C,D], foot:C, name:'C', normal:'CC₁', length:5},
  {id:'ABB₁A₁', vertices:[A,B,F,E], foot:F, name:'B₁',normal:'B₁C₁',length:4},
  {id:'ADD₁A₁', vertices:[A,D,H,E], foot:H, name:'D₁',normal:'D₁C₁',length:6},
];
const ink='#183c4b', teal='#006c60', ochre='#cc551c';
const pts = xs=>xs.map(project).join(' ');
function line(path,stroke=ink,width=2.3,dash='',extra='') {
  return `<polyline points="${pts(path)}" fill="none" stroke="${stroke}" stroke-width="${width}" stroke-dasharray="${dash}" ${extra}/>`;
}
function drawing(index) {
 const {vertices,foot,name,id}=faces[index];
 const norm=add(G,mul(foot,-1)), u=unit(foot), v=unit(norm);
 const p=add(foot,mul(v,.48)),q=add(foot,mul(u,-.48));
 const right=[p,add(p,mul(u,-.48)),q];
 const rad=Math.atan2(Math.hypot(...norm),Math.hypot(...foot));
 const arc=t=>add(mul(u,2.03*Math.cos(t)),mul(v,2.03*Math.sin(t)));
 const curve=Array.from({length:21},(_,i)=>arc(rad*i/20));
 const [lx,ly]=project(mul(arc(rad/2),1.42));
 const labels=[[A,'A',-27,20],[B,'B',-7,30],[C,'C',14,15],[D,'D',-30,-6],[E,'A₁',-33,-4],[F,'B₁',7,24],[G,'C₁',12,-3],[H,'D₁',-16,-15]];
 return `<svg class="feature-art" role="img" aria-label="Прямоугольный параллелепипед. AB = 6, BC = 4, CC₁ = 5. Диагональ AC₁, плоскость ${id}. Проекция диагонали — A${name}. Прямой угол с перпендикуляром отмечен в точке ${name}." viewBox="0 0 568 398" fill="none" stroke-linejoin="round" stroke-linecap="round">
   <defs>
     <pattern id="hatch" width="6.2" height="6.2" patternUnits="userSpaceOnUse" patternTransform="rotate(32)">
       <path d="M0 0V8" stroke="#107767" stroke-width="1" opacity=".32"/>
     </pattern>
     <linearGradient id="glass" x1="0" y1="0" x2=".8" y2="1" gradientUnits="objectBoundingBox">
       <stop stop-color="#99dbbf" stop-opacity=".4"/><stop offset="1" stop-color="#2fb19d" stop-opacity=".59"/>
     </linearGradient>
   </defs>
   <polygon points="${pts([A,B,C,D])}" fill="#d5e5e0" opacity=".52" transform="translate(5 13)"/>
   <polygon points="${pts([E,F,G,H])}" fill="#fffcf1" fill-opacity=".92"/>
   <polygon points="${pts([A,B,F,E])}" fill="#fffef7" fill-opacity=".72"/>
   <polygon points="${pts([B,C,G,F])}" fill="#c2dada" fill-opacity=".47"/>
   <g class="changing">
     <polygon points="${pts(vertices)}" fill="url(#glass)"/>
     <polygon points="${pts(vertices)}" fill="url(#hatch)"/>
     <polygon points="${pts([A,foot,G])}" fill="#f3b668" fill-opacity=".2"/>
   </g>
   ${line([A,D,C],ink,1.75,'6 7')}${line([D,H],ink,1.75,'6 7')}
   ${line([A,B,C,G,H,E,A],ink,2.65)}${line([E,F,G],ink,2.45)}${line([B,F],ink,2.45)}
   ${line([foot,G],ink,3.1)}
   ${line([A,foot],teal,4,'10 6')}
   ${line(right,ink,2.1)}
   <polygon points="${pts([A,...curve])}" fill="#ffa34c" fill-opacity=".33"/>
   ${line(curve,ochre,2.9)}${line([A,G],ochre,4.4)}
   <g font-size="23" font-weight="600" font-family="lora,Georgia,serif" fill="${ink}" font-style="italic">
   ${labels.map(([vertex,text,dx,dy])=>{
     const [x,y]=project(vertex);
     const color=vertex===A||vertex===G?ochre:vertex===foot?teal:ink;
     return `<circle cx="${x}" cy="${y}" r="${color===ink?3.6:5.6}" fill="${color}"/><text x="${x+dx}" y="${y+dy}">${text}</text>`;
   }).join('')}
   <text fill="#a4360a" x="${lx-6}" y="${ly+7}" font-size="26" stroke="#fffcf1" paint-order="stroke" stroke-width="4">α</text>
   </g>
   <g font-size="24" fill="#33596a" font-family="caveat, cursive" font-weight="600">
     <text x="188" y="361" transform="rotate(12 188 356)">6</text>
     <text x="394" y="332" transform="rotate(-12 394 332)">4</text>
     <text x="482" y="183">5</text>
   </g>
 </svg>`;
}
export function mountCover(root) {
 root.innerHTML=`<div class="figure"><div class="hero-drawing"></div>
   <div class="scribble" aria-hidden="true">Смени грань
     <svg viewBox="0 0 63 64" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 4C50 19 56 43 7 56m9-12L6 57l16 1"/></svg>
   </div></div>
   <div class="faces" role="group" aria-label="Выбери грань">${faces.map(f=>`<button aria-pressed="false">${f.id}</button>`).join('')}</div>
   <div class="projection" role="status"></div>`;
 const buttons=[...root.querySelectorAll('button')];
 function show(i){
   const face=faces[i];
   buttons.forEach((b,j)=>b.setAttribute('aria-pressed',j===i));
   root.querySelector('.hero-drawing').innerHTML=drawing(i);
   root.querySelector('.projection').innerHTML=`<span>Проекция <b>A${face.name}</b></span><span>Угол <b>∠C₁A${face.name}</b></span>`;
 }
 buttons.forEach((button,i)=>button.addEventListener('click',()=>show(i)));
 show(0);
}
const ox=65+111*53/206, oy=16+60*53/206;
// The small box uses the same 6 × 4 × 5 dimensions. Project ∠ACC₁ in its own view.
const alongCA=1.2/Math.hypot(6,4),upCC=26*1.2/5;
const mini=[
  `<path d="M37 64 104 83 163 52 96 33Z" fill="#6ac6ae" fill-opacity=".52"/>
   <path d="M37 64 96 33 163 52M96 33V7" stroke-dasharray="4 4"/>
   <path d="M37 64 104 83 163 52V26L96 7 37 38ZM37 38l67 19 59-31m-59 31v26"/>
   <path d="m37 64 126-12" stroke="#007969" stroke-dasharray="5 4"/>
   <path d="M${163-126*alongCA} ${52+12*alongCA}v-${upCC}L163 ${52-upCC}" stroke-width="1.6"/>
   <path d="M37 64 163 26" stroke="#c7531b" stroke-width="3"/>`,
  `<path d="M23 76 65 16 ${ox} ${oy}Z" fill="#e99b56" fill-opacity=".5"/><path d="m118 16 58 60L${ox} ${oy}Z" fill="#e99b56" fill-opacity=".5"/>
   <path d="M23 76 65 16H118L176 76Z M23 76 118 16M65 16 176 76"/><circle cx="${ox}" cy="${oy}" r="3" fill="currentColor"/>`,
  `<path d="M20 74H175l-6-4m6 4-6 4M47 84V6l-4 6m4-6 4 6" stroke-width="1.25"/>
   <path d="M43 9 Q103 120 163 9" stroke="#575c99" stroke-width="2.8"/>
   <path d="M25 38H179" stroke="#c5511b" stroke-width="2.5"/><g fill="#c5511b" stroke="white"><circle cx="61.54" cy="38" r="4"/><circle cx="144.46" cy="38" r="4"/></g>`,
  [2,5,9].map((v,j)=>`<g transform="translate(${40+j*39} ${18-Math.abs(j-1)*1}) rotate(${j*14-14} 19 30)">
      <rect width="40" height="58" y="3" rx="6" fill="#dcc9ac" stroke="none"/><rect height="58" width="40" rx="6" fill="${['#fffaf1','#fac27d','#fffaf1'][j]}"/><text x="20" y="38" font-family="lora,serif" text-anchor="middle" stroke="none" font-size="27" fill="currentColor">${v}</text></g>`).join('')
];
export function miniature(i){
 return `<svg class="mini" aria-hidden="true" viewBox="0 0 200 90" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round" stroke-width="1.95">${mini[i]}</svg>`;
}
