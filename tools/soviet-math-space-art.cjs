'use strict';
// Draw each cross-section in its own plane. Dual views use independent scales.
// Rebuild each stage so the large dialog, printed sheet and lesson share the same rays.
const ink='#1c414d',accent='#087564',red='#a03720',muted='#547084',wash='#def3eb',mist='#edf2fa';
function gallery(){
const out={};

const round=x=>Number(x.toFixed(4));
const xy=p=>p.map(round).join(' ');
function diagram(id,description,render){
  out[id]=[1,2,3].map(step=>{
    const nodes=[];
    const path=(p,color=ink,width=2.3,fill='none',close=false,dash='')=>{
      nodes.push('<path d="M '+p.map(xy).join(' L ')+(close?' Z':'')+'" fill="'+fill+'" stroke="'+color+'" stroke-width="'+width+'" stroke-linecap="round" stroke-linejoin="round"'+(dash?' stroke-dasharray="'+dash+'"':'')+'/>');
    };
    const line=(a,b,color,width)=>path([a,b],color,width);
    const tri=(a,b,c,fill=mist)=>path([a,b,c],ink,2.25,fill,true);
    const poly=(ps,fill='none')=>path(ps,ink,2.3,fill,true);
    const circle=(p,r,color=ink,fill='none',w=2.2)=>nodes.push('<circle cx="'+round(p[0])+'" cy="'+round(p[1])+'" r="'+round(r)+'" fill="'+fill+'" stroke="'+color+'" stroke-width="'+w+'"/>');
    const text=(x,y,s,color=ink,size=16)=>nodes.push('<text x="'+round(x)+'" y="'+round(y)+'" font-size="'+size+'" text-anchor="middle" fill="'+color+'" font-family="DejaVu Sans,sans-serif">'+s+'</text>');
    const point=(p,label,dx,dy,color=ink)=>{
      circle(p,2.5,color,color,1);
      text(p[0]+dx,p[1]+dy,label,color);
    };
    function square(a,v,b,size=10){
      const unit=p=>{
        const x=p[0]-v[0],y=p[1]-v[1],d=Math.hypot(x,y);
        if(d<=size*1.25)throw Error('Short ray '+id);
        return [size*x/d,size*y/d];
      };
      const u=unit(a),w=unit(b);
      if(Math.abs(u[0]*w[0]+u[1]*w[1])>1e-6)throw Error('Not perpendicular '+id);
      path([[v[0]+u[0],v[1]+u[1]],[v[0]+u[0]+w[0],v[1]+u[1]+w[1]],[v[0]+w[0],v[1]+w[1]]],red,1.9);
    }
    function box(points){
      points.forEach((v,i)=>square(points[(i+3)%4],v,points[(i+1)%4],9));
    }
    render({step,line,path,tri,poly,point,square,box,text,circle});
    return '<svg xmlns="http://www.w3.org/2000/svg" role="img" aria-label="'+description[step-1]+'" viewBox="0 0 420 230">'+nodes.join('')+'</svg>';
  });
}
return {diagram,out,ink,accent,red,muted,wash,mist};
}
module.exports=gallery;
