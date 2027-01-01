import {fmt, labels} from './ru.mjs';

const svg = (description, content) => `<svg viewBox="0 0 320 136" aria-label="${description}" role="img" xmlns="http://www.w3.org/2000/svg">
  <g stroke="#125c51" stroke-width="2" fill="none" stroke-linejoin="round">${content}</g></svg>`;
const text = (x,y,s) => `<text x="${x}" y="${y}" stroke="none" fill="#163d37" text-anchor="middle" font-size="14" font-weight="600">${s}</text>`;
const dot = (x,y) => `<circle cx="${x}" cy="${y}" r="4" stroke-width="1.5" fill="#ffcc78"/>`;
const path = (d, attrs='') => `<path d="${d}" ${attrs}/>`;

export function diagram(t, title, reveal) {
  if (t.key==='chart') {
    const columns = t.a.map((a,i) => {
      const b=t.b[i], x=35+62*i;
      return `<rect x="${x-20}" y="${109-a*9}" width="19" height="${a*9}" fill="#126158"/>
        <rect x="${x+2}" y="${109-b*9}" width="19" height="${b*9}" fill="#ffd089"/>`+
        text(x-10,103-a*9,a)+text(x+11,103-b*9,b)+text(x,128,i+1);
    }).join('');
    return svg(labels.chart+'. '+labels.groupA+' — '+t.a.join(', ')+'. '+labels.groupB+' — '+t.b.join(', '),
      columns+path('M6 110H314')) + `<div class="drill-legend"><b>${labels.groupA}</b><b>${labels.groupB}</b></div>`;
  }
  if (t.key==='hexagon'||t.key==='prism') {
    const ends=Array.from({length:6},(_,i)=>[160+62*Math.cos(i*Math.PI/3),68+62*Math.sin(i*Math.PI/3)]);
    return svg(title,path('M'+ends.join('L')+'Z','fill="#d6ece7"')+
      (reveal?ends.map(([x,y])=>path(`M160 68L${x} ${y}`)).join(''):'')+
      (t.key==='hexagon'?path('M98 68H222','stroke="#b85e1e" stroke-dasharray="5 4"'):'')+
      ends.map(([x,y])=>dot(x,y)).join('')+text(210,32,t.side));
  }
  if (t.key==='rhombus') {
    const x=160-54*t.b/t.a, y=320-x;
    return svg(title,(reveal?path(`M${x} 14H${y}V122H${x}Z`,'stroke-dasharray="5 4" stroke="#ae6d21"'):'')+
      path(`M160 14L${y} 68 160 122 ${x} 68Z`,'fill="#d6ece7"')+
      path(`M${x} 68H${y}M160 14V122M160 60h8v8`)+text(x-20,72,t.a)+text(160,135,t.b)+
      path(`M${x-10} 14V122M${x-14} 14h8M${x-14} 122h8M${x} 130H145M175 130H${y}M${x} 126v8M${y} 126v8`,'stroke-width="1.3"'));
  }
  if (t.key==='tangent') {
    const x=123+53*t.answer/t.r;
    return svg(title,'<circle cx="123" cy="71" r="53" fill="#d6ece7"/>'+
      path(`M123 71V18H${x}ZM123 27h9V18`)+dot(123,71)+dot(x,18)+dot(123,18)+
      text(105,85,'O')+text(x+15,23,'A')+text(107,15,'T')+text(110,50,t.r)+text(239,82,'AO = '+t.d));
  }
  if (t.key==='quadrant' && reveal) {
    const x=160+51*Math.cos(t.angle*Math.PI/180), y=68-51*Math.sin(t.angle*Math.PI/180);
    return svg(title,'<circle cx="160" cy="68" r="51" fill="#d6ece7"/>'+path('M76 68H244M160 4V132')+
      path(`M160 68L${x} ${y}V68`,'stroke="#ae631d"')+
      path(`M${x} ${68+Math.sign(y-68)*6}h${Math.sign(160-x)*6}V68`)+dot(x,y)+text(235,58,'x')+text(173,13,'y'));
  }
  return '';
}

// Time starts when the front reaches the platform. Both lengths have the same scale.
export function train(t, seconds) {
  const v=t.speed/3.6, unit=290/(t.platform+2*t.pole*v), length=t.pole*v*unit;
  const start=15+length, end=start+t.platform*unit, tail=15+seconds*v*unit;
  return svg(labels.train,`<rect x="${start}" y="81" width="${end-start}" height="34" rx="4" fill="#ffd089"/>
    <rect x="${tail}" y="37" width="${length}" height="30" rx="6" fill="#125c51"/>`+
    path(`M15 73H305M${start} 24V125M${end} 24V125`,'stroke-dasharray="4 3"')+
    text((start+end)/2,103,fmt(t.platform)+' м')+text(160,18,labels.seconds(seconds)));
}
