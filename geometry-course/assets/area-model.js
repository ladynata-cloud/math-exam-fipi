/* One coordinate unit is one centimetre. Parts move rigidly. Only the two
   end positions are dissections. During a move the copy passes over the paper. */
(function (root) {
  'use strict';
  const para='area-parallelogram', tri='area-triangle', trap='area-trapezoid';
  const fmt=n=>String(Math.round(n*1000)/1000).replace('.',',');
  const midpoint=(p,q)=>p.map((x,i)=>(x+q[i])/2);
  function turn(p,o,t) {
    if(t===1)return p.map((x,i)=>2*o[i]-x);
    const x=p[0]-o[0],y=p[1]-o[1],s=Math.sin(Math.PI*t),c=Math.cos(Math.PI*t);
    return [o[0]+x*c-y*s,o[1]+x*s+y*c];
  }
  function model(id,v,t) {
    const a=id===trap?v.a:6,b=id===trap?v.b:6,h=id===tri?4:v.height;
    const A=[0,0],B=id===trap?[1,h]:[a,0],C=[id===tri?v.x:id===para?a+v.shift:b+1,h];
    const D=id===tri?[v.x-a,h]:id===trap?[a,0]:[v.shift,h];
    if(id===para){
      const left=v.shift>=0, H=[left?D[0]:C[0],0],K=[H[0]+(left?a:-a),0];
      const piece=left?[A,H,D]:[B,H,C];
      const fixed=left?[H,B,C,D]:[A,H,C,D];
      const moving=piece.map(([x,y])=>[x+t*(left?a:-a),y+Math.sin(Math.PI*t)*1.25]);
      return {id,a,h,A,B,C,D,H,K,left,outline:[A,B,C,D],piece,fixed,moving,area:a*h};
    }
    const outline=id===tri?[A,B,C]:[A,B,C,D], pivot=midpoint(C,id===tri?A:D);
    const moving=outline.map(p=>turn(p,pivot,t));
    const H=[id===tri?C[0]:B[0],0];
    return {id,a,b,h,A,B,C,D,H,pivot,outline,fixed:outline,piece:outline,moving,
      area:(id===tri?a:a+b)*h/2};
  }

  function svg(id,v,t,options={}) {
    const m=model(id,v,t),{a,b,h,A,B,C,D,H,K}=m;
    const proof=options.proof, final=t===1, play=t>0&&t<1, rect=id===para&&v.shift===0;
    const bounds=[...m.outline,H,...(t?m.moving:[]),...(proof&&K?[K]:[])];
    // Leave room for exterior feet and labels, even on a 320 px screen.
    const min=i=>Math.min(...bounds.map(p=>p[i])),max=i=>Math.max(...bounds.map(p=>p[i]));
    // Keep an identical scale for every tilt. A turn may need extra room
    // for the copy, but moving C along its parallel alone never zooms the grid.
    const span=proof?0:id===para?10:id===tri?9:0;
    const k=Math.min(344/Math.max(span,max(0)-min(0)),170/(max(1)-min(1)),49);
    const x0=220-k*(max(0)+min(0))/2,y0=133+k*(max(1)+min(1))/2;
    const pos=p=>[x0+p[0]*k,y0-p[1]*k], xy=p=>pos(p).join(',');
    const line=(p,q,stroke,attrs='')=>'<path d="M'+xy(p)+' L'+xy(q)+'" stroke="'+stroke+'" fill="none" '+attrs+'/>';
    const poly=(ps,fill,stroke='#e2fff7')=>'<polygon points="'+ps.map(xy).join(' ')+'" fill="'+fill+'" stroke="'+stroke+'" stroke-linejoin="round"/>';
    const dash='stroke-dasharray="6 5"',gold='#ffdc85',teal='#62d7c3',orange='#ffa36d',muted='#83afa9';
    const prefix=options.prefix||'area';
    const right=(p,dx,dy,color='#102f3d',size=11)=>{
      const [x,y]=pos(p),r=Math.min(size,k*h*.32);
      return '<path data-right-angle="" d="M'+x+' '+(y+dy*r)+'h'+(dx*r)+'v'+(-dy*r)+'" fill="none" stroke="'+color+'" stroke-width="2.2" />';
    };
    const alt=(p,q,dir=1,top=false)=>{
      let s=line(p,q,'#102f3d','stroke-width="2.6" '+dash);
      if(p[0]<0||p[0]>a) s+=line([p[0]<0?0:a,0],p,gold,dash);
      s+=right(p,dir,-1);
      if(top) s+=right(q,dir,1);
      return s;
    };
    const label=(p,name,dx,dy)=>{
      const [x,y]=pos(p);
      return '<text x="'+(x+dx)+'" y="'+(y+dy)+'" text-anchor="middle" fill="#fffdf3" stroke="#102f3d" stroke-width="4" paint-order="stroke">'+name+'</text>';
    };
    const defs='<defs><pattern id="'+prefix+'Grid" width="'+k+'" height="'+k+'" x="'+x0+'" y="'+y0+'" patternUnits="userSpaceOnUse"><circle cx="1.8" cy="1.8" r="1.4" fill="#769996" opacity=".6"/></pattern>'+
      '<pattern id="'+prefix+'Hatch" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(32)"><rect width="9" height="9" fill="#ffdf91"/><path d="M1 0V9" stroke="#b37c34" opacity=".53"/></pattern></defs>';
    const hatch='url(#'+prefix+'Hatch)';
    let g='<rect width="440" height="272" fill="url(#'+prefix+'Grid)"/>';
    for(const y of [0,h])g+='<path d="M10 '+pos([0,y])[1]+'h420" stroke="'+muted+'" stroke-dasharray="4 6" stroke-width="1.5"/>';
    const marks=[];
    // The full-size marks stay outside the fill. If H is close to an endpoint,
    // a leader keeps the label off the neighbouring letter.
    function foot(p,others){
      const d=others.find(q=>Math.abs(p[0]-q[0])*k<25);
      if(!d){marks.push(label(p,'H',0,30));return;}
      if(p[0]===d[0])return;
      const dx=p[0]<d[0]?-24:24;
      const [x,y]=pos(p);
      marks.push('<path d="M'+x+' '+y+'l'+dx+' 10" stroke="'+gold+'" stroke-width="1.4"/>',label(p,'H',dx,30));
    }
    const bottom=(p,n)=>marks.push(label(p,n,0,30)), top=(p,n)=>marks.push(label(p,n,0,-12));
    if(id===para) {
      const left=m.left,source=left?A:B,other=left?B:A,base=left?D:C;
      g+=poly(m.fixed,teal);
      if(!rect){
        if(t>0)g+=poly(m.piece,'none',muted).replace('<polygon','<polygon '+dash);
        g+=poly(m.moving,hatch,gold);
      }
      if(final||proof) {
        g+=line(other,K,gold,final?'':dash);
        g+=line(K,left?C:D,final?'#102f3d':gold,final?'':dash);
        if(!rect)bottom(K,'K');
      }
      g+=alt(H,base,left?1:-1,true);
      if(final||rect||proof){
        const color=final||rect?'#102f3d':gold;
        g+=right(K,left?-1:1,-1,color)+right(left?C:D,left?-1:1,1,color);
      }
      top(D,'D');top(C,'C');
      if(!final||rect||proof)bottom(source,left?'A':'B');
      if(!final||rect||proof)bottom(other,left?'B':'A');
      if(!rect)foot(H,[A,B]);
    }else{
      g+=poly(m.outline,teal);
      if(t>0)g+=poly(m.moving,hatch,gold);
      const triangle=id===tri;
      if(triangle){
        const external=H[0]<0||H[0]>a;
        if(external)g+=line(H,[H[0]<0?0:a,0],gold,dash);
        const dir=H[0]>=a?-1:1;
        g+=line(C,H,'#162f3b','stroke-width="4.3" '+dash);
        g+=line(C,H,gold,'stroke-width="2" '+dash);
        g+=right(H,dir,-1,external?'#ffdc85':'#102f3d');
        if(final){
          g+=right(C,-1,1,H[0]>a?gold:'#102f3d');
          if(H[0]===a)g+=right(A,1,-1)+right(D,1,1);
        }
        if(final)top(D,'D');
        if(t)g+=line(A,C,'#133f46');
        bottom(B,'B');foot(H,[A,B]);
      }else{
        if(t||options.diagonal){
          g+=poly([A,B,C],orange,orange)+line(A,C,'#153e40');
        }
        g+=alt(H,B,1,true);
        if(C[0]===a)g+=right(C,-1,1)+right(D,-1,-1);
        if(final){
          bottom([a+b,0],'E');top([a+b+1,h],'F');
          g+=line(C,D,'#133f46');
        }
        top(B,'B');bottom(D,'D');foot(H,[A,D]);
      }
      bottom(A,'A');top(C,'C');
      if(t>0){
        const [x,y]=pos(m.pivot);
        g+='<circle cx="'+x+'" cy="'+y+'" r="5" fill="#fff" stroke="#102f3d"/>';
      }
    }
    const description=id===tri?'Треугольник ABC, AB = 6, высота из C равна 4'+(H[0]<0||H[0]>a?', её основание на продолжении AB':''):
      id===trap?'AD = '+fmt(a)+', BC = '+fmt(b)+', высота BH = '+fmt(h):
      'Параллелограмм ABCD, AB = 6, высота '+fmt(h)+', сдвиг '+fmt(v.shift);
    return '<svg class="research-svg" role="img" aria-label="'+description+(play?'. Перемещение':final?id===para?'. Получен прямоугольник':'. Получен параллелограмм':'')+'" viewBox="0 0 440 272">'+defs+
      '<g stroke-width="2.4" stroke-linecap="round">'+g+'</g><g font-family="Georgia,serif" font-size="24" font-style="italic">'+marks.join('')+'</g></svg>';
  }
  const api={para,tri,trap,model,svg,fmt};
  root.AreaModel=api;
  if(typeof module!=='undefined')module.exports=api;
})(typeof window==='undefined'?globalThis:window);
