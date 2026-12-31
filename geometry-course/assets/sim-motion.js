/* The pointer chooses among the same exact constructions as the range controls.
   No intermediate coordinates enter the model or the journal. */
window.SimMotion=function (figure,n,model,params,change){
  'use strict';
  const handles={
    69:{M:'fraction',N:'fraction',C:'apex'},
    71:{H:'split',C:'split'},
    72:{D:'length'},
    73:{C:'shadow'},
    74:{B:'scale',C:'scale'}
  }[n];
  const hint={
    69:'Потяни M по стороне или сдвинь C.',
    71:'Потяни H вдоль гипотенузы.',
    72:'Потяни D по биссектрисе.',
    73:'Потяни конец тени C.',
    74:'Потяни C вдоль основания.'
  }[n];
  const reduce=()=>window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const svg=()=>figure.querySelector('svg');
  const mark=(root,key)=>root.querySelector('circle[data-point="'+key+'"]');
  const xy=circle=>[Number(circle.getAttribute('cx')),Number(circle.getAttribute('cy'))];
  let drag=null;
  function drawn(active){
    if(!active||!handles)return;
    const graphic=svg();
    const size=Number(graphic.getAttribute('viewBox').split(' ')[2]);
    const box=Math.max(figure.clientWidth,260);
    for(const key of Object.keys(handles)){
      const dot=mark(graphic,key);
      if(!dot)continue;
      const [x,y]=xy(dot);
      const circle=document.createElementNS('http://www.w3.org/2000/svg','circle');
      for(const [k,v] of Object.entries({cx:x,cy:y,r:11,'aria-hidden':'true',class:'sm-ring'}))circle.setAttribute(k,v);
      graphic.append(circle);
      const hit=circle.cloneNode();
      hit.setAttribute('class','sm-handle');
      hit.setAttribute('r',Math.max(18,Math.ceil(23*size/box)));
      hit.dataset.drag=key;
      graphic.append(hit);
    }
  }
  function coords(e){
    return new DOMPoint(e.clientX,e.clientY).matrixTransform(svg().getScreenCTM().inverse());
  }
  if(handles){
    figure.onpointerdown=e=>{
      const name=e.target.dataset.drag;
      if(!name||drag||e.button!==0)return;
      e.preventDefault();
      const key=handles[name],control=model.controls.find(c=>c.key===key);
      const box=document.createElement('div');
      const positions=control.values.map((_,i)=>{
        box.innerHTML=model.render({...params,[key]:i}).svg;
        return xy(mark(box,name));
      });
      const current=coords(e), [x,y]=positions[params[key]];
      drag={key,positions,id:e.pointerId,dx:current.x-x,dy:current.y-y};
      figure.setPointerCapture(e.pointerId);
    };
    figure.onpointermove=e=>{
      if(!drag||drag.id!==e.pointerId)return;
      const {x,y}=coords(e);
      const distances=drag.positions.map(([a,b])=>Math.hypot(a-x+drag.dx,b-y+drag.dy));
      const i=distances.indexOf(Math.min(...distances));
      if(i!==params[drag.key])change(drag.key,i);
    };
    figure.onlostpointercapture=()=>{drag=null;};
    figure.onpointercancel=()=>{drag=null;};
  }
  function animate(previous){
    if(!figure.animate||reduce())return;
    const current=svg();
    if(n===64&&params.turn<2&&previous.turn<2&&params.turn!==previous.turn&&previous.scale===params.scale){
      const copy=current.querySelector('[data-copy-triangle]');
      const pivot='326px 135px';
      copy.style.transformOrigin=pivot;
      copy.querySelectorAll('text').forEach(t=>t.animate([{opacity:0},{opacity:0,offset:.74},{opacity:1}],{duration:750}));
      copy.animate([{transform:'rotate('+(params.turn?'-':'')+'180deg)'},{transform:'rotate(0deg)'}],{duration:750,easing:'ease-in-out'});
    }else if(n===65&&params.cut){
      const tiles=[...current.querySelectorAll('polygon')];
      if(params.factor)tiles.shift();
      tiles.pop();
      tiles.forEach((p,i)=>p.animate([{opacity:0},{opacity:1}],{duration:280,delay:i*55,fill:'backwards'}));
    }else if(n===67&&params.show===1){
      const arc=current.querySelector('[data-sweep]');
      if(arc){
        const d=arc.getTotalLength();
        arc.animate([{strokeDasharray:d,strokeDashoffset:d},{strokeDasharray:d,strokeDashoffset:0}],{duration:500});
        current.querySelectorAll('[data-second]').forEach(g=>g.animate([{opacity:0},{opacity:1}],{duration:250,delay:460,fill:'backwards'}));
      }
    }else if(n===63&&params.change){
      current.querySelectorAll('[data-extension]').forEach(g=>{
        g.style.transformOrigin='73px 0';
        g.animate([{transform:'scaleX('+g.dataset.extension+')'},{transform:'scaleX(1)'}],{duration:550,easing:'ease-out'});
      });
    }else{
      current.animate([{opacity:.68},{opacity:1}],{duration:220,easing:'ease-out'});
    }
  }
  return {hint,drawn,animate};
};
