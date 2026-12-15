(function(root){
  'use strict';
  const {sqrt,cos,sin,PI}=Math;
  const ring=(n,r=1)=>Array.from({length:n},(_,i)=>[r*cos(i*2*PI/n),r*sin(i*2*PI/n),0]);
  const rect=(x,y)=>[[0,0,0],[x,0,0],[x,y,0],[0,y,0]];
  const at=(p,q,t=.5)=>p.map((v,i)=>v+t*(q[i]-v));
  const parts=s=>s?s.split(' '):[];
  const chains=s=>s?s.split(',').map(parts):[];
  function shape(base,height,apex='S'){
    const points={},edges=[],faces=[],names=[];
    const prism=typeof height==='number';
    const cylinder=base.length>12;
    base.forEach((p,i)=>{
      const a=cylinder?'_v'+i+'_':String.fromCharCode(65+i);
      points[a]=p; names.push(a);
      if(prism)points[a+'1']=[p[0],p[1],height];
    });
    if(!prism)points[apex]=height;
    faces.push(names.slice().reverse());
    if(prism)faces.push(names.map(a=>a+'1'));
    names.forEach((a,i)=>{
      const b=names[(i+1)%names.length];
      edges.push([a,b],[a,prism?a+'1':apex]);
      if(prism)edges.push([a+'1',b+'1']);
      faces.push(prism?[a,b,b+'1',a+'1']:[a,b,apex]);
    });
    return {points,edges,faces,views:{},smooth:cylinder};
  }
  function model(id){
    const m=id.match(/^source-ege-14-(\d+)$/);
    const n=+(m?.[1]||0);
    let s;
    if(n>=1&&n<=3)s=shape(rect(1,1),1);
    if(n===4)s=shape(rect(12,8),5);
    if(n===5)s=shape([[0,0,0],[4,0,0],[4,5,0]],12);
    if(n>=6&&n<=9)s=shape(ring(3,(n===9?2:1)/sqrt(3)),1);
    if(n===10)s=shape([[-8,0,0],[0,-6,0],[8,0,0]],24);
    if(n===11)s=shape(rect(5,sqrt(33)),sqrt(3));
    if(n===12||n===13)s=shape(ring(6),1);
    if(n===14)s=shape(ring(3,1/sqrt(3)),[0,0,sqrt(2/3)],'D');
    if(n===15)s=shape(ring(3,4),[0,0,20]);
    if(n===16)s=shape([[-12,0,0],[0,-5,0],[12,0,0]],[0,-5,20],'D');
    if(n===17)s=shape([[0,0,0],[4*sqrt(5),-2*sqrt(5),0],[4*sqrt(5),2*sqrt(5),0]],[0,0,2*sqrt(5)],'D');
    if(n===18)s=shape([[0,-6,sqrt(28)],[6,0,0],[-6,0,0]],[0,6,sqrt(28)],'D');
    if(n===19)s=shape(rect(1,1),[.5,.5,Math.SQRT1_2]);
    if(n===20||n===21)s=shape(ring(6),[0,0,sqrt(3)]);
    if(n===22){
      // Exact chord endpoints are vertices of the cylindrical mesh.
      const angles=ring(32).concat([[8,6],[8,-6],[6,8],[6,-8],[-6,8],[-6,-8]])
        .map(([x,y])=>Math.atan2(y,x)).sort((a,b)=>a-b);
      s=shape(angles.map(a=>[10*cos(a),10*sin(a),0]),28);
    }
    if(/^pog-ex-1-(1|6|11|12)$/.test(id))s=shape([[0,0,0],[4,0,0],[2,4,0]],[1,1,4],'D');
    if(!s)return null;
    const p=s.points;
    const mid=(k,a,b,t)=>{p[k]=at(p[a],p[b],t);};
    const view=(label,lines='',polygon='',marks='')=>({label,segments:chains(lines),polygon:parts(polygon),rightAngles:chains(marks)});
    const v=s.views;
    v.neutral=view('Поверни фигуру и найди точки из условия.');
    if(!n){
      v.neutral=view('Четыре точки не лежат в одной плоскости.','A B,C D');
      v.work=id.endsWith('-12')?view('Каждая грань задаёт одну из плоскостей.','','A B C'):
        view('Сравни положение противоположных рёбер.','A C,B D');
    }
    switch(n){
      case 1:
        v.neutral=view('Диагональ и грань куба.','A C1','B C C1 B1');
        v.work=view('Проекция диагонали на грань.','A C1,B C1','A B C1','A B C1');
        break;
      case 2:
        v.neutral=view('Ребро и плоскость через три вершины.','A A1','B C1 D');
        v.work=view('Два направления в плоскости.','B D,B C1,A A1','B C1 D');
        break;
      case 3:
        v.neutral=view('Найди оба сечения.','A1 B1,B1 C,C D,D A1','A B1 C1 D');
        v.work=view('Теперь выделено второе сечение.','A B1,B1 C1,C1 D,D A','A1 B1 C D');
        break;
      case 4:
        mid('K','C1','D1');mid('H','C','D');
        Object.assign(p,{_P:[4/3,8,0],_Q:[0,47/8,5],_R:[47/6,0,5]});
        v.neutral=view('Плоскость проходит через B перпендикулярно AK.','A K','B _P _Q _R');
        v.work=view('KH ∥ AA₁. Искомый угол равен ∠AKH.','A K,A H,H K','A H K','A H K');
        break;
      case 5:
        mid('M','A','A1');
        v.neutral=view('Длина BC выбрана для рисунка.','M B,M C','M B C','A B C');
        v.work=view('Линейный угол в боковой грани.','B M','M A B','A B C,C B M,M A B');
        break;
      case 6:
        v.neutral=view('Две диагонали соседних боковых граней.','A B1,B C1');
        v.work=view('Сравни диагонали с их проекциями.','A B1,B C1,A B,B C','A B C','A B B1,B C C1');
        break;
      case 7:
        v.neutral=view('Ребро и диагональ грани.','A B,A1 C');
        v.work=view('Проекция диагонали на основание.','A B,A C,A1 C','A A1 C','A1 A C');
        break;
      case 8:
        mid('M','A','B');mid('M1','A1','B1');
        v.neutral=view('Сечение через верхнее ребро и нижнюю вершину.','','C A1 B1');
        v.work=view('Перпендикулярное сечение через две середины.','C M,C M1,M M1','C M M1','C M A,C M1 A1,C M M1');
        break;
      case 9:
        mid('M','B','C');
        v.neutral=view('Сечение и основание призмы.','','A1 B C');
        v.work=view('Перпендикуляры к ребру BC.','A M,A1 M','A A1 M','A M B,A1 M B,M A A1');
        break;
      case 10:
        mid('M','A','C');mid('P','B','B1');
        v.neutral=view('P — середина бокового ребра.','','A C P');
        v.work=view('Сечение через высоту основания.','B M,P M','B M P','B M C,P M C,M B P');
        break;
      case 11:
        mid('O','A','C');mid('O1','A1','C1');mid('M','C','D');
        Object.assign(p,{_P:[0,20.5/sqrt(33),0],_Q:[0,23.5/sqrt(33),sqrt(3)],_R:[1.9,sqrt(33),sqrt(3)]});
        v.neutral=view('M — середина CD. Выделена плоскость через M, перпендикулярная B₁D.','A1 C1,B D,B1 D','M _P _Q _R');
        v.neutral.points=['M'];
        v.work=view('OO₁ соединяет центры оснований. DC ∥ AB, поэтому угол между нормалями равен ∠CDB₁.','A1 C1,B D,O O1,B1 D,D C,C B1','D C B1','O1 O B,O O1 C1,D C B1');
        break;
      case 12:
        mid('O','A','D');mid('M','B','F');mid('M1','B1','F1');
        v.neutral=view('Три вершины задают плоскость.','','D B1 F1');
        v.work=view('Середины двух параллельных хорд.','B F,B1 F1,D M,D M1,M M1','D M M1','D M B,D M1 B1,D M M1');
        v.work.points=['O'];break;
      case 13:
        mid('H','E','A1',.75);
        v.neutral=view('Найди точку A и плоскость DEA₁.','','D E A1');
        v.work=view('Высота к гипотенузе EA₁.','A E,E A1,A H','A E A1','A E D,A H E,E A A1');
        break;
      case 14:
        mid('E','B','D');p.O=[0,0,0];mid('H','O','B');
        v.neutral=view('Медиана боковой грани.','A E','A B C');
        v.work=view('Высота точки E и её проекция H.','A E,E H,A H,D O','A E H','A H E');
        break;
      case 15:
        p.O=[0,0,0];mid('M','B','C');
        v.neutral=view('Медиана основания и высота пирамиды.','A M,S O','A B C','S O A,A M B');
        v.work=view('Прямоугольный треугольник с боковым ребром.','A M,S O','S A O','S O A,A M B');
        break;
      case 16:
        mid('M','A','C');
        v.neutral=view('Ребро DB перпендикулярно основанию.','D B','D A C','D B A');
        v.work=view('Линейный угол при середине AC.','B M,D M','D M B','D B M,B M C,D M C');
        break;
      case 17:
        mid('K','A','B');mid('L','A','C');mid('N','A','D');mid('M','B','C');mid('H','D','M',.2);
        v.neutral=view('Плоскость через середины трёх рёбер.','','K L N','D A B');
        mid('T','A','H');
        v.work=view('AH — высота к DM. Середина T отрезка AH лежит в плоскости KLN, поэтому ищем длину AT.','A M,D M,A H','K L N','A H D,A M C,M A D');
        v.work.points=['T'];
        break;
      case 18:
        mid('M','B','C');mid('N','A','D');
        v.neutral=view('Противоположные рёбра.','D A,B C');
        v.work=view('Два конца общего перпендикуляра.','A M,M D,M N','A D M','M N D,N M B');
        break;
      case 19:
        mid('M','A','D');mid('O','A','C');
        v.neutral=view('Ребро и плоскость грани.','A B','S A D');
        v.work=view('MO параллельна ребру AB.','M O,S M,S O','S M O','M O S,S M A,O M A');
        break;
      case 20:
        v.neutral=view('Боковое ребро и диагональ основания.','S B,A E');
        mid('M','B','D');
        v.work=view('AE ∥ BD. Высота SM делит BD пополам.','B D,A E,S B,S M','S B D','S M D');
        break;
      case 21:
        mid('M','A','F');mid('O','A','D');
        v.neutral=view('Диагональ и грань пирамиды.','A C','S A F');
        v.work=view('В сечении MO параллельна AC.','M O,S M,S O,A C','S M O','M O S,S M A,O M A,C A F');
        break;
      case 22:
        Object.assign(p,{O:[0,0,0],O1:[0,0,28],A:[8,-6,0],B:[8,6,0],M:[8,0,0],C:[6,-8,28],D:[6,8,28],N:[6,0,28],E:[-6,-8,28],F:[-6,8,28],K:[-6,0,28]});
        s.labelNames=['O','O1'];
        v.neutral=view('Параллельные хорды в основаниях.','A B,C D,O O1');
        v.work=view('Хорды по одну сторону оси. OMNO₁ лежит во вспомогательной осевой плоскости.','A B,C D,M N,O M,O1 N,O O1','O M N O1','O M A,O1 N C');
        v.other=view('Хорды по разные стороны оси.','A B,E F,M K,O M,O1 K,O O1','','O M A,O1 K E');
        break;
    }
    return s;
  }
  function mount(parent,c){
    if(!root.TaskSceneViewer)return;
    const scene=model(c.id);
    if(!scene)return;
    const {element:el,action}=root.BookReader;
    const box=el('div',undefined,'br-scene task-scene'), canvas=el('div'), controls=el('div',undefined,'br-modes');
    box.append(canvas,controls);parent.append(box);
    const viewer=root.TaskSceneViewer.mount(canvas,scene,{lessonId:c.id,compactPreview:true,savedCamera:{yaw:c.model==='prism'?.23:-.83,pitch:.47}});
    const buttons=Object.entries(scene.views).map(([key])=>{
      const b=action(({neutral:'Условие',work:'Построение',other:'Второй случай'})[key],()=>select(key));
      controls.append(b);return [key,b];
    });
    function select(key){
      viewer.setView(key);
      for(const [name,b] of buttons)b.setAttribute('aria-pressed',String(name===key));
    }
    return {destroy:viewer.destroy,step(count){
      for(const [name,b] of buttons)b.hidden=name!=='neutral'&&!count;
      controls.hidden=!count;
      select(count?'work':'neutral');
    }};
  }
  const api={model,mount};
  root.BookScenes=api;
  if(typeof module!=='undefined')module.exports=api;
})(typeof window==='undefined'?globalThis:window);
