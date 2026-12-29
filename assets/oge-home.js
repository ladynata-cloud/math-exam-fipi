/* A small, isolated 3D exhibit. No trainer state, storage or network writes. */
(() => {
  'use strict';
  const host = document.querySelector('.model-exhibit');
  const canvas = document.getElementById('oge-model-canvas');
  const stage = document.getElementById('model-stage');
  if (!host || !canvas || !window.THREE) return;
  const topics=window.OGE_HOME_TOPICS;
  if(!Array.isArray(topics)||topics.length!==25)return;
  const T = window.THREE;
  // Keep the very same meshes on machines without WebGL. Sorting by average
  // triangle depth hid parts of thin details (windows, hubcaps, floor plans).
  // Sample at twice CSS resolution and retain the nearest surface per sample.
  function softwareRenderer() {
    const ctx=canvas.getContext('2d');
    if(!ctx)return null;
    const layer=document.createElement('canvas'),surface=layer.getContext('2d');
    if(!surface)return null;
    const matrix=new T.Matrix4(),normalMatrix=new T.Matrix3();
    const light=new T.Vector3(-.4,.7,1).normalize();
    const point=new T.Vector3(),normal=new T.Vector3(),color=new T.Color();
    let w=0,h=0,ratio=1,pixels,depth;
    // Reuse projected coordinates (x, y, inverse camera distance, illumination).
    let vertices=new Float64Array(0);

    function triangle(a,b,c,doubleSided){
      const ax=vertices[a],ay=vertices[a+1];
      const bx=vertices[b]-ax,by=vertices[b+1]-ay;
      const cx=vertices[c]-ax,cy=vertices[c+1]-ay;
      const area=bx*cy-by*cx;
      if((area>=0&&!doubleSided)||Math.abs(area)<1e-8)return;
      const x0=Math.max(0,Math.ceil(ax+Math.min(0,bx,cx)));
      const x1=Math.min(w-1,Math.floor(ax+Math.max(0,bx,cx)));
      const y0=Math.max(0,Math.ceil(ay+Math.min(0,by,cy)));
      const y1=Math.min(h-1,Math.floor(ay+Math.max(0,by,cy)));
      const az=vertices[a+2],bz=vertices[b+2]-az,cz=vertices[c+2]-az;
      const ai=vertices[a+3],bi=vertices[b+3]-ai,ci=vertices[c+3]-ai;
      // Barycentric weights advance by a constant step on each scanline.
      const du=cy/area,dv=-by/area;
      const data=pixels.data;
      for(let y=y0;y<=y1;y++){
        let u=((x0-ax)*cy-(y-ay)*cx)/area;
        let v=((y-ay)*bx-(x0-ax)*by)/area;
        for(let x=x0,i=y*w+x0;x<=x1;x++,i++,u+=du,v+=dv){
          if(u<0||v<0||u+v>1)continue;
          const z=az+bz*u+cz*v;
          if(z<=depth[i])continue;
          depth[i]=z;
          const shade=255*(.57+.47*Math.max(0,(area>0?-1:1)*(ai+bi*u+ci*v)));
          data[i*4]=color.r*shade+6;
          data[i*4+1]=color.g*shade+9;
          data[i*4+2]=color.b*shade+14;
          data[i*4+3]=255;
        }
      }
    }

    return {
      setPixelRatio(value){ratio=value;},
      setSize(width,height){
        const scale=Math.min(2,Math.sqrt(1400000/(width*height)));
        if(w===Math.round(width*scale)&&h===Math.round(height*scale))return;
        canvas.width=Math.round(width*ratio);canvas.height=Math.round(height*ratio);
        layer.width=w=Math.round(width*scale);layer.height=h=Math.round(height*scale);
        pixels=surface.createImageData(w,h);depth=new Float32Array(w*h);
      },
      render(world,view){
        world.updateMatrixWorld(true);view.updateMatrixWorld(true);
        ctx.clearRect(0,0,canvas.width,canvas.height);
        pixels.data.fill(0);depth.fill(0);
        world.traverseVisible(object=>{
          if(!object.isMesh&&!object.isLine)return;
          const {position,normal:normals}=object.geometry.attributes;
          const indices=object.geometry.index,mat=object.material;
          color.copy(mat.color).convertLinearToSRGB();
          matrix.multiplyMatrices(view.matrixWorldInverse,object.matrixWorld);
          if(object.isLine){
            ctx.beginPath();ctx.lineWidth=ratio;
            for(let i=0;i<position.count;i++){
              point.fromBufferAttribute(position,i).applyMatrix4(matrix).applyMatrix4(view.projectionMatrix);
              ctx.lineTo((point.x+1)*canvas.width/2,(1-point.y)*canvas.height/2);
            }
            if(object.isLineLoop)ctx.closePath();
            ctx.strokeStyle=color.getStyle();ctx.globalAlpha=mat.opacity;ctx.stroke();
            return;
          }
          normalMatrix.getNormalMatrix(matrix);
          if(vertices.length<position.count*4)vertices=new Float64Array(position.count*4);
          for(let i=0;i<position.count;i++){
            point.fromBufferAttribute(position,i).applyMatrix4(matrix);
            vertices[i*4+2]=-1/point.z;
            point.applyMatrix4(view.projectionMatrix);
            vertices[i*4]=(point.x+1)*w/2-.5;
            vertices[i*4+1]=(1-point.y)*h/2-.5;
            normal.fromBufferAttribute(normals,i).applyMatrix3(normalMatrix).normalize();
            vertices[i*4+3]=normal.dot(light)+(object.userData.belts?.[i]||0);
          }
          const twoSided=mat.side===T.DoubleSide;
          if(indices){
            for(let i=0;i<indices.count;i+=3)triangle(indices.getX(i)*4,indices.getX(i+1)*4,indices.getX(i+2)*4,twoSided);
          }else{
            for(let i=0;i<position.count*4;i+=12)triangle(i,i+4,i+8,twoSided);
          }
        });
        surface.putImageData(pixels,0,0);
        ctx.globalAlpha=1;
        ctx.drawImage(layer,0,0,canvas.width,canvas.height);
      }
    };
  }
  let renderer, software=false;
  try { renderer = new T.WebGLRenderer({canvas, alpha:true, antialias:true, powerPreference:'low-power'}); }
  catch (_) { renderer=softwareRenderer();software=true; }
  if(!renderer)return; // The inline SVG and real course links remain usable.
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputEncoding = T.sRGBEncoding;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = .78;
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(35, 1, .1, 70);
  camera.position.set(0, 0, 11.8);
  camera.lookAt(0, 0, 0);
  scene.add(new T.HemisphereLight(0xfff3e3, 0x6494c2, .68));
  const key = new T.DirectionalLight(0xffddae, 1.65); key.position.set(-5, 7, 6); scene.add(key);
  const fill = new T.DirectionalLight(0x7fb4ff, .58); fill.position.set(3, -2, 4); scene.add(fill);
  const rim = new T.DirectionalLight(0x64f3e6, 2.1); rim.position.set(5, 4, -4); scene.add(rim);
  const material = (color, options={}) => {
    const mat=new T.MeshStandardMaterial({color, roughness:.42, metalness:.08, ...options});
    mat.color.convertSRGBToLinear();
    return mat;
  };
  const rubber=material(0x18283b), tread=material(0x3a5672), silver=material(0xdcebf9,{metalness:.45,roughness:.29});
  const cream=material(0xffe4b9), green=material(0x2dd5b0), terra=material(0xff9e3e), ink=material(0x193754);
  const brass=material(0xffba53,{roughness:.32,metalness:.38});
  const glow=(color,emissiveIntensity=.24)=>material(color,{emissive:new T.Color(color).convertSRGBToLinear(),emissiveIntensity});
  const v = (x,y,z=0) => new T.Vector3(x,y,z);
  function mesh(group, geometry, mat, x=0,y=0,z=0) { const m=new T.Mesh(geometry,mat);m.position.set(x,y,z);group.add(m);return m; }
  function box(g,w,h,d,mat,x=0,y=0,z=0){return mesh(g,new T.BoxGeometry(w,h,d),mat,x,y,z);}
  function rod(g,a,b,r,mat) {const d=b.clone().sub(a);const m=mesh(g,new T.CylinderGeometry(r,r,d.length(),10),mat);m.position.copy(a).add(b).multiplyScalar(.5);m.quaternion.setFromUnitVectors(v(0,1,0),d.normalize());return m;}
  function tube(g,points,r,mat,closed=false) { return mesh(g,new T.TubeGeometry(new T.CatmullRomCurve3(points,closed),Math.max(32,points.length*2),r,8,closed),mat); }
  const models = {};
  // The tread, molded sidewalls and two faces of the wheel use separate finishes.
  const tire=models.tires=new T.Group();
  const sidewall=material(0x2f4156,{roughness:.68,metalness:.02});
  const treadBlock=material(0x455f77,{roughness:.78,metalness:0});
  const alloy=material(0xe0eefb,{roughness:.31,metalness:.46});
  const brake=material(0x22314c,{roughness:.58,metalness:.22});
  const profile=[
    [.6,-.25],[.72,-.32],[.91,-.365],[1.07,-.345],[1.17,-.28],
    [1.23,-.18],[1.255,-.07],[1.255,.07],[1.23,.18],[1.17,.28],
    [1.07,.345],[.91,.365],[.72,.32],[.6,.25],[.6,-.25]
  ];
  mesh(tire,new T.LatheGeometry(profile.map(([r,z])=>new T.Vector2(r,z)),software?36:64).rotateX(Math.PI/2),sidewall);
  const wheelFace=new T.Group();
  mesh(wheelFace,new T.TorusGeometry(.618,.043,8,software?32:64),alloy);
  mesh(wheelFace,new T.TorusGeometry(.553,.018,6,software?24:48),brass,0,0,.013);
  mesh(wheelFace,new T.CylinderGeometry(.54,.54,.034,40).rotateX(Math.PI/2),brake,0,0,-.068);
  const spokeOutline=new T.Shape([
    new T.Vector2(.12,-.049),new T.Vector2(.34,-.048),new T.Vector2(.615,.027),
    new T.Vector2(.615,.101),new T.Vector2(.34,.036),new T.Vector2(.12,.047)
  ]);
  const spoke=new T.ExtrudeGeometry(spokeOutline,{depth:.054,bevelEnabled:false}).translate(0,0,-.027);
  const lug=new T.CylinderGeometry(.026,.03,.024,8).rotateX(Math.PI/2);
  for(let i=0;i<5;i++){
    const angle=i*Math.PI*2/5;
    mesh(wheelFace,spoke,alloy).rotation.z=angle;
    mesh(wheelFace,lug,brass,.13*Math.cos(angle),.13*Math.sin(angle),.063);
  }
  mesh(wheelFace,new T.CylinderGeometry(.179,.205,.065,32).rotateX(Math.PI/2),alloy,0,0,.021);
  mesh(wheelFace,new T.CylinderGeometry(.083,.083,.029,24).rotateX(Math.PI/2),brass,0,0,.062);
  for(const side of [-1,1]){
    const face=wheelFace.clone(true);
    face.position.z=side*.286;
    face.rotation.y=side<0?Math.PI:0;
    tire.add(face);
    mesh(tire,new T.TorusGeometry(.775,.012,5,software?32:56),brass,0,0,side*.341);
    mesh(tire,new T.TorusGeometry(.988,.011,5,software?32:56),treadBlock,0,0,side*.357);
  }
  const lugBlock=new T.BoxGeometry(.14,.05,.20);
  for(let i=0;i<38;i++){
    for(const side of [-1,1]){
      const angle=(i+side*.17)*Math.PI*2/38;
      const block=mesh(tire,lugBlock,treadBlock,1.233*Math.cos(angle),1.233*Math.sin(angle),side*.147);
      block.rotation.set(0,side*.43,angle-Math.PI/2,'ZXY');
    }
  }
  // Cutaway apartment on a rectangular plan: walls, openings and furniture.
  const apartment=models.apartment=new T.Group();
  const oak=material(0x98502b), plaster=material(0xe9dfc5), windowGlass=material(0x50bcdf);
  const linen=material(0xfff1d9), terracotta=material(0xe0673f), upholstery=material(0x116b77);
  box(apartment,2.96,.16,2.4,ink,0,-.42,0);
  for(const [x,z,color] of [[-.70,-.55,0xd6b68a],[.70,-.55,0xd6c8ad],[-.70,.55,0x92b8b0],[.70,.55,0xe0be92]]){
    box(apartment,1.30,.075,1.02,material(color),x,-.305,z);
  }
  for(const z of [-1.135,1.135])box(apartment,2.86,.065,.045,oak,0,-.32,z);
  for(const x of [-1.405,1.405])box(apartment,.045,.065,2.23,oak,x,-.32,0);
  // Low cutaway walls leave doors, windows and furniture in view.
  box(apartment,2.85,.38,.085,plaster,0,-.08,-1.12);
  for(const x of [-1.4,1.4])box(apartment,.085,.30,2.25,plaster,x,-.12,0);
  box(apartment,2.8,.12,.085,plaster,0,-.21,1.12);
  for(const z of [-.72,.72])box(apartment,.075,.32,.78,plaster,0,-.11,z);
  for(const x of [-.99,.99])box(apartment,.82,.32,.075,plaster,x,-.11,0);
  for(const x of [-.78,.78]){
    box(apartment,.52,.16,.09,windowGlass,x,.018,-1.068);
    box(apartment,.54,.028,.12,linen,x,-.073,-1.067);
    box(apartment,.026,.16,.095,linen,x,.018,-1.06);
  }
  // Bedroom, kitchen, bath and living room remain distinct at overview scale.
  box(apartment,.61,.15,.75,oak,-.84,-.19,-.58);
  box(apartment,.58,.09,.71,linen,-.84,-.083,-.58);
  box(apartment,.58,.06,.45,terracotta,-.84,-.012,-.47);
  for(const x of [-.98,-.70])box(apartment,.21,.065,.16,cream,x,-.015,-.83);
  box(apartment,.58,.13,.25,oak,.87,-.2,-.89);
  box(apartment,.60,.045,.27,linen,.87,-.11,-.89);
  box(apartment,.18,.012,.13,brake,.93,-.081,-.89);
  box(apartment,.22,.36,.28,plaster,.36,-.085,-.89);
  box(apartment,.51,.15,.65,linen,-1.02,-.19,.54);
  box(apartment,.40,.013,.54,windowGlass,-1.02,-.107,.54);
  box(apartment,.23,.11,.24,linen,-.47,-.20,.40);
  box(apartment,.73,.16,.34,upholstery,.83,-.18,.86);
  box(apartment,.73,.17,.095,upholstery,.83,-.052,.99);
  for(const x of [.66,1])box(apartment,.29,.053,.22,green,x,-.071,.82);
  box(apartment,.68,.015,.41,terracotta,.79,-.26,.44);
  box(apartment,.36,.12,.22,oak,.79,-.195,.45);
  box(apartment,.41,.043,.26,linen,.79,-.12,.45);
  // A brass reveal, runner, bedside lamps and a breakfast table give scale to the plan.
  for(const z of [-1.195,1.195])box(apartment,2.96,.04,.024,brass,0,-.4,z);
  for(const x of [-1.475,1.475])box(apartment,.024,.04,2.4,brass,x,-.4,0);
  box(apartment,.29,.015,.86,upholstery,-.345,-.26,-.55);
  box(apartment,.16,.15,.16,oak,-1.23,-.19,-.82);
  mesh(apartment,new T.CylinderGeometry(.057,.077,.085,12),brass,-1.23,-.07,-.82);
  box(apartment,.4,.16,.31,oak,.85,-.19,-.36);
  box(apartment,.46,.04,.34,linen,.85,-.1,-.36);
  for(const x of [.48,1.22])box(apartment,.19,.1,.21,terracotta,x,-.21,-.36);
  // Two exact quadratic curves, with the coefficient sign visible in the caption.
  const graphs=models.graphs=new T.Group();
  const graphFrame=material(0x75acc4), graphPaper=material(0x13344d), gridLine=material(0x41768d);
  const axisMat=glow(0xbbdeec), graphMint=glow(0x40f3c6), graphAmber=glow(0xffb04a);
  for(const [offset,sign,mat] of [[-.89,1,graphMint],[.89,-1,graphAmber]]) {
    const g=new T.Group();g.position.x=offset;graphs.add(g);
    mesh(g,new T.BoxGeometry(1.65,1.94,.082),graphFrame,0,0,-.10);
    mesh(g,new T.BoxGeometry(1.57,1.86,.032),graphPaper,0,0,-.058);
    for(const coordinate of [-.78,-.52,-.26,.26,.52,.78]){
      box(g,1.44,.012,.008,gridLine,0,coordinate,-.032);
    }
    for(const coordinate of [-.52,-.26,.26,.52]){
      box(g,.012,1.68,.008,gridLine,coordinate,0,-.032);
    }
    rod(g,v(-.72,0,-.017),v(.7,0,-.017),.018,axisMat);
    rod(g,v(0,-.84,-.017),v(0,.82,-.017),.018,axisMat);
    const arrow=new T.ConeGeometry(.037,.092,10);
    mesh(g,arrow,axisMat,.72,0,-.017).rotation.z=-Math.PI/2;
    mesh(g,arrow,axisMat,0,.84,-.017);
    const points=[];
    for(let i=0;i<=40;i++){
      const x=-.68+i*1.36/40;
      points.push(v(x,sign*(2.8*x*x-.48),.038));
    }
    tube(g,points,.05,mat);
    mesh(g,new T.SphereGeometry(.068,12,8),linen,0,-sign*.48,.054).name='probe'+sign;
  }
  // An equilateral triangle inscribed in a circle: exact circumradius 1.
  const geometry=models.geometry=new T.Group();
  mesh(geometry,new T.TorusGeometry(1,.035,10,72),green);
  const points=[v(0,1),v(-Math.sqrt(3)/2,-.5),v(Math.sqrt(3)/2,-.5)];
  points.forEach((p,i)=>{rod(geometry,p,points[(i+1)%3],.045,cream);mesh(geometry,new T.SphereGeometry(.08,16,10),terra,p.x,p.y,0);});
  rod(geometry,v(0,1),v(0,-.5),.015,green);
  rod(geometry,v(0,-.36),v(.14,-.36),.012,green);rod(geometry,v(.14,-.36),v(.14,-.5),.012,green);
  // A stove from practical tasks: firebox, stone basket and chimney.
  const stove=models.stove=new T.Group();
  box(stove,1.1,1.35,.85,ink,0,-.2,0);
  box(stove,.74,.72,.04,terra,0,-.23,.445);
  box(stove,.56,.53,.05,rubber,0,-.23,.48);
  box(stove,.47,.085,.053,tread,0,-.735,.44);
  for(let i=-2;i<=2;i++)box(stove,.027,.06,.01,ink,.083*i,-.735,.47);
  for(const x of [-.125,.036])rod(stove,v(x-.07,-.407,.54),v(x+.07,-.407,.54),.041,oak);
  const flame=mesh(stove,new T.IcosahedronGeometry(.1,1),glow(0xff7b2e,.72),-.04,-.27,.515);
  flame.name='ember';
  mesh(stove,new T.IcosahedronGeometry(.055,1),glow(0xffcb5f,.8),-.04,-.324,.575);
  rod(stove,v(.22,-.28,.53),v(.22,-.03,.53),.035,silver);
  box(stove,1.22,.16,.96,silver,0,.51,0);
  for(let i=0;i<7;i++)mesh(stove,new T.IcosahedronGeometry(.18,0),i%2?silver:tread,(i%3-1)*.32,.68,Math.floor(i/3)*.25-.25);
  mesh(stove,new T.CylinderGeometry(.15,.15,.9,16),silver,0,1.06,-.25);
  for(const y of [.89,1.46])mesh(stove,new T.CylinderGeometry(.17,.17,.055,16),tread,0,y,-.25);
  mesh(stove,new T.CylinderGeometry(.123,.123,.01,16),rubber,0,1.51,-.25);
  for(const x of [-.39,.39])for(const z of [-.28,.28])box(stove,.12,.25,.12,tread,x,-.96,z);
  // A fenced rectangular plot, gabled house, path and tree.
  const plot=models.plot=new T.Group();
  mesh(plot,new T.BoxGeometry(2.4,.12,1.9),green,0,-.5,0);
  mesh(plot,new T.BoxGeometry(.95,.85,.8),cream,-.35,-.03,-.25);
  const roofShape=new T.Shape();roofShape.moveTo(-.6,0);roofShape.lineTo(0,.45);roofShape.lineTo(.6,0);roofShape.closePath();
  const roof=new T.ExtrudeGeometry(roofShape,{depth:1,bevelEnabled:false});
  mesh(plot,roof,terra,-.35,.395,-.75);
  box(plot,.12,.41,.13,terracotta,-.05,.695,-.55);
  box(plot,.21,.44,.03,ink,-.35,-.2,.165);
  for(const x of [-.65,-.05]){
    box(plot,.21,.22,.04,windowGlass,x,.04,.17);
    box(plot,.025,.22,.012,cream,x,.04,.195);
    box(plot,.25,.025,.08,linen,x,-.07,.19);
  }
  box(plot,.1,.08,.028,brass,-.29,-.2,.19);
  box(plot,.025,.21,.26,windowGlass,.125,.08,-.23);
  box(plot,.3,.02,.65,cream,-.35,-.425,.58);
  for(const x of [-1.13,1.13])rod(plot,v(x,-.25,-.88),v(x,-.25,.88),.028,cream);
  for(const z of [-.88,.88])rod(plot,v(-1.13,-.25,z),v(1.13,-.25,z),.028,cream);
  for(const x of [-1.13,0,1.13])for(const z of [-.88,.88])rod(plot,v(x,-.44,z),v(x,-.12,z),.03,cream);
  rod(plot,v(.73,-.44,-.48),v(.73,.4,-.48),.055,terra);
  const foliage=material(0x19906b),sprout=material(0x77be67);
  mesh(plot,new T.IcosahedronGeometry(.35,1),foliage,.73,.49,-.48);
  mesh(plot,new T.IcosahedronGeometry(.22,1),sprout,.89,.56,-.36);
  mesh(plot,new T.IcosahedronGeometry(.23,1),foliage,.57,.42,-.24);
  for(let i=0;i<3;i++)box(plot,.47,.044,.09,oak,.6,-.409,.29+i*.17);
  // Successive A-series sheets: every smaller sheet has half the area.
  const paper=models.paper=new T.Group();
  const sheetMats=[cream,green,material(0xe8ba80)];
  for(let i=0;i<3;i++){
    const scale=Math.pow(Math.SQRT1_2,i),sheet=new T.Group();
    sheet.position.set([-1.15,.12,1.05][i],0,0);paper.add(sheet);
    box(sheet,1.2*scale,.055,1.2*Math.SQRT2*scale,sheetMats[i]);
  }
  // Rounded ivory die with flush, dark pips. Opposite counts sum to seven.
  const dice=models.dice=new T.Group();
  const dieHalf=.675, bevel=.105, core=dieHalf-bevel;
  const dieBody=new T.BoxGeometry(2,2,2,12,12,12);
  const diePositions=dieBody.attributes.position,dieNormals=dieBody.attributes.normal;
  const point=v(0,0),inner=v(0,0),normal=v(0,0);
  // Reserve three samples on each side for the rounded part of each edge.
  const dieCoordinate=coordinate=>Math.abs(coordinate)<=.5
    ?coordinate*2*core
    :Math.sign(coordinate)*(core+(Math.abs(coordinate)-.5)*2*bevel);
  for(let i=0;i<diePositions.count;i++){
    point.fromBufferAttribute(diePositions,i).set(dieCoordinate(point.x),dieCoordinate(point.y),dieCoordinate(point.z));
    inner.copy(point).clampScalar(-core,core);
    normal.subVectors(point,inner).normalize();
    point.copy(inner).addScaledVector(normal,bevel);
    diePositions.setXYZ(i,point.x,point.y,point.z);
    dieNormals.setXYZ(i,normal.x,normal.y,normal.z);
  }
  mesh(dice,dieBody,material(0xf0dfbf,{roughness:.36}));
  const pipGeometry=new T.CircleGeometry(.1,20);
  const pipMat=material(0x102745,{roughness:.52,metalness:0});
  const patterns={1:[[0,0]],2:[[-1,1],[1,-1]],3:[[-1,1],[0,0],[1,-1]],4:[[-1,1],[1,1],[-1,-1],[1,-1]],5:[[-1,1],[1,1],[0,0],[-1,-1],[1,-1]],6:[[-1,1],[1,1],[-1,0],[1,0],[-1,-1],[1,-1]]};
  const pipDepth=dieHalf+.003;
  for(const [count,axis,sign] of [[1,'z',1],[6,'z',-1],[2,'y',1],[5,'y',-1],[3,'x',1],[4,'x',-1]]){
    const normal=axis==='z'?v(0,0,sign):axis==='y'?v(0,sign,0):v(sign,0,0);
    for(const [a,b] of patterns[count]){
      const u=a*.31,w=b*.31,d=sign*pipDepth;
      const pos=axis==='z'?[u,w,d]:axis==='y'?[u,d,w]:[d,u,w];
      const pip=mesh(dice,pipGeometry,count===1?terracotta:pipMat,...pos);
      pip.quaternion.setFromUnitVectors(v(0,0,1),normal);
    }
  }
  // Small, reusable course models. These are illustrations, not problem conditions.
  const blue=glow(0x69cafa), pale=material(0xd6e2c3);
  const dot=(g,x,y,z=0,mat=graphAmber,r=.075)=>mesh(g,new T.SphereGeometry(r,10,6),mat,x,y,z);
  const group=id=>(models[id]=new T.Group());
  const panel=material(0x245c78,{side:T.DoubleSide});
  function polygon(g,points,mat=graphMint){
    const face=new T.Shape(points.map(p=>new T.Vector2(p.x,p.y)));
    mesh(g,new T.ShapeGeometry(face),panel,0,0,-.022);
    points.forEach((p,i)=>{
      rod(g,p,points[(i+1)%points.length],.039,mat);
      dot(g,p.x,p.y,0,cream,.06);
    });
  }
  function rightAngle(g,a,corner,b,mat=graphAmber){
    const u=a.clone().sub(corner).setLength(.2),w=b.clone().sub(corner).setLength(.2);
    const joint=corner.clone().add(u).add(w);
    rod(g,corner.clone().add(u),joint,.017,mat);
    rod(g,corner.clone().add(w),joint,.017,mat);
  }
  function axes(g){
    box(g,2.56,2.4,.064,graphFrame,0,0,-.18);
    box(g,2.49,2.33,.04,graphPaper,0,0,-.13);
    for(const i of [-1,-.5,.5,1]){
      box(g,.012,2.2,.01,gridLine,i,0,-.09);
      box(g,2.4,.012,.01,gridLine,0,i,-.09);
    }
    rod(g,v(-1.2,0,-.06),v(1.13,0,-.06),.019,axisMat);
    rod(g,v(0,-1.1,-.06),v(0,1.03,-.06),.019,axisMat);
    const tip=new T.ConeGeometry(.052,.116,10);
    mesh(g,tip,axisMat,1.15,0,-.06).rotation.z=-Math.PI/2;
    mesh(g,tip,axisMat,0,1.05,-.06);
  }
  function curve(g,f,min=-1,max=1,mat=graphMint){const pts=[];for(let i=0;i<=32;i++){const x=min+(max-min)*i/32;pts.push(v(x,f(x),.02));}tube(g,pts,.04,mat);}
  function lattice(g){for(let i=-2;i<=2;i++){rod(g,v(i*.5,-1,-.08),v(i*.5,1,-.08),.014,axisMat);rod(g,v(-1,i*.5,-.08),v(1,i*.5,-.08),.014,axisMat);}}
  const fraction=group('fraction');
  for(let i=0;i<6;i++){const a=i*Math.PI/3;mesh(fraction,new T.CylinderGeometry(1,1,.16,8,1,false,a+.035,Math.PI/3-.07),i<4?green:cream).rotation.x=Math.PI/2;}
  const decimal=group('decimal');for(let x=0;x<5;x++)for(let y=0;y<2;y++)box(decimal,.35,.35,.12,x+y*5<7?green:cream,(x-2)*.4,(y-.5)*.4);
  for(const id of ['numberline','comparison','interval']){
    const g=group(id);rod(g,v(-1.25,0),v(1.25,0),.025,axisMat);
    mesh(g,new T.ConeGeometry(.064,.14,10),axisMat,1.28,0,0).rotation.z=-Math.PI/2;
    for(let i=-3;i<=3;i++)rod(g,v(i*.36,-.09),v(i*.36,.09),.016,axisMat);
    if(id==='interval'){
      rod(g,v(-.72,.18),v(.646,.18),.044,green);
      dot(g,-.72,.18);
      mesh(g,new T.TorusGeometry(.075,.022,6,24),terra,.72,.18,0);
    }
    else{dot(g,-.72,0);dot(g,.72,0,0,graphMint);if(id==='comparison'){rod(g,v(.15,.35),v(-.2,.55),.035,graphAmber);rod(g,v(-.2,.55),v(.15,.75),.035,graphAmber);}}
  }
  const powers=group('powers');for(let x=0;x<2;x++)for(let y=0;y<2;y++)for(let z=0;z<2;z++)box(powers,.49,.49,.49,(x+y+z)%2?cream:green,(x-.5)*.56,(y-.5)*.56,(z-.5)*.56);
  const root=group('root');[v(-1,-.1),v(-.7,-.45),v(-.35,.65),v(1,.65)].forEach((p,i,a)=>{if(i<a.length-1)rod(root,p,a[i+1],.065,green);});box(root,.53,.53,.14,cream,.35,.05,0);
  const balance=group('balance');
  box(balance,1.1,.15,.5,cream,0,-.8);rod(balance,v(0,-.73),v(0,.6),.055,brass);rod(balance,v(-1,.5),v(1,.5),.045,brass);
  dot(balance,0,.5,.035,cream,.102);
  for(const x of [-.8,.8]){
    for(const dx of [-.26,.26])rod(balance,v(x,.5),v(x+dx,-.2),.014,silver);
    box(balance,.6,.07,.5,green,x,-.25);
  }
  box(balance,.28,.28,.28,terra,-.8,-.07);dot(balance,.8,-.05,0,blue,.16);
  const roots=group('roots');axes(roots);curve(roots,x=>x*x-.5);dot(roots,-Math.SQRT1_2,0);dot(roots,Math.SQRT1_2,0);
  const balls=group('balls');box(balls,1.8,.12,1.1,cream,0,-.55);for(let i=0;i<6;i++)dot(balls,(i%3-1)*.52,-.25,Math.floor(i/3)*.5-.25,i<2?terra:green,.23);
  const linegraph=group('linegraph');axes(linegraph);rod(linegraph,v(-.9,-.8),v(.9,1),.05,graphMint);
  const hyperbola=group('hyperbola');axes(hyperbola);curve(hyperbola,x=>.35/x,.32,1.1,graphAmber);curve(hyperbola,x=>.35/x,-1.1,-.32,graphAmber);
  const absolute=group('absolute');axes(absolute);rod(absolute,v(-1,.8),v(0,-.6),.05,graphMint);rod(absolute,v(0,-.6),v(1,.8),.05,graphMint);
  for(const g of [linegraph,hyperbola,absolute])dot(g,0,0,.05,cream).name='probe';
  const area=group('area');
  polygon(area,[v(-1,-.65),v(1,-.65),v(1,.65),v(-1,.65)]);
  rightAngle(area,v(1,-.65),v(-1,-.65),v(-1,.65));
  rod(area,v(-1,-.85),v(1,-.85),.025,graphAmber);rod(area,v(1.2,-.65),v(1.2,.65),.025,blue);
  const car=group('car');
  box(car,1.8,.42,.7,green,0,-.1);box(car,.96,.4,.66,cream,-.12,.28);
  box(car,1.86,.08,.74,silver,0,-.24);
  for(const side of [-1,1]){
    box(car,.02,.27,.54,ink,-.12+side*.48,.26);
    for(const x of [-.34,.1])box(car,.37,.27,.02,ink,x,.26,.33*side);
    for(const x of [-.6,.6]){
      mesh(car,new T.CylinderGeometry(.23,.23,.12,18),rubber,x,-.32,side*.38).rotation.x=Math.PI/2;
      mesh(car,new T.CylinderGeometry(.13,.13,.02,18),silver,x,-.32,side*.45).rotation.x=Math.PI/2;
      mesh(car,new T.CylinderGeometry(.058,.058,.02,12),tread,x,-.32,side*.46).rotation.x=Math.PI/2;
    }
    box(car,.15,.033,.035,brass,-.45,.043,.35*side);
    box(car,.06,.12,.15,graphAmber,.9,0,.2*side);
    box(car,.06,.12,.15,terracotta,-.9,0,.2*side);
  }
  for(const [id,heights] of [['arithmetic',[.35,.6,.85,1.1]],['geometric',[.16,.32,.64,1.28]]]){const g=group(id);heights.forEach((h,i)=>box(g,.35,h,.45,i%2?terra:green,(i-1.5)*.47,h/2-.65));}
  const righttriangle=group('righttriangle');polygon(righttriangle,[v(-.8,-.65),v(.8,-.65),v(-.8,.95)]);
  rightAngle(righttriangle,v(.8,-.65),v(-.8,-.65),v(-.8,.95));
  const isosceles=group('isosceles');polygon(isosceles,[v(-.9,-.6),v(.9,-.6),v(0,.95)]);rod(isosceles,v(0,.95),v(0,-.6),.02,graphAmber);
  rightAngle(isosceles,v(0,.95),v(0,-.6),v(.9,-.6));
  for(const side of [-1,1])rod(isosceles,v(.36*side,.125),v(.54*side,.225),.021,cream);
  const chordLeft=v(-.8,-.6),chordRight=v(.8,-.6);
  for(const id of ['chord','tangent','cyclic','construction']){
    const g=group(id);mesh(g,new T.TorusGeometry(1,.033,8,software?36:64),graphMint);
    if(id==='tangent'){
      rod(g,v(1,-1.25),v(1,1.25),.035,graphAmber);rod(g,v(0,0),v(1,0),.025,blue);
      dot(g,1,0);dot(g,0,0,0,cream,.052);
      rightAngle(g,v(0,0),v(1,0),v(1,1.25),cream);
    }
    else if(id==='chord'){
      const a=chordLeft,b=chordRight,c=v(0,1);
      const face=new T.BufferGeometry().setFromPoints([a,b,c]);
      face.computeVertexNormals();
      face.boundingSphere=new T.Sphere(v(0,0),1);
      mesh(g,face,panel,0,0,-.018).name='triangle';
      rod(g,a,c,.035,cream).name='left';
      rod(g,b,c,.035,cream).name='right';
      rod(g,a,b,.044,graphAmber);
      for(const p of [a,b])dot(g,p.x,p.y,.02,graphAmber,.068);
      dot(g,0,1,.02,graphAmber,.072).name='vertex';
    }
    else if(id==='cyclic'){
      const corners=[v(-.8,.6),v(.6,.8),v(.8,-.6),v(-.6,-.8)];
      polygon(g,corners,graphAmber);
      rightAngle(g,corners[3],corners[0],corners[1],cream);
    }
    else{
      polygon(g,[v(0,1),chordLeft,chordRight],cream);
      rod(g,v(0,1),v(0,-.6),.025,graphAmber);rod(g,v(-1,0),v(1,0),.02,blue);
      rightAngle(g,v(0,1),v(0,-.6),chordRight);
      rightAngle(g,v(0,1),v(0,0),v(1,0),blue);
    }
  }
  for(const [id,pts] of [['trapezoid',[v(-1,-.6),v(1,-.6),v(.55,.6),v(-.55,.6)]],['parallelogram',[v(-1,-.6),v(.55,-.6),v(1,.6),v(-.55,.6)]],['square',[v(-.75,-.75),v(.75,-.75),v(.75,.75),v(-.75,.75)]]]){
    const g=group(id);polygon(g,pts,graphAmber);
    if(id==='square')rightAngle(g,pts[1],pts[0],pts[3],graphMint);
  }
  const gridtriangle=group('gridtriangle');lattice(gridtriangle);polygon(gridtriangle,[v(-1,-1),v(1,-1),v(.5,1)],graphAmber);
  gridtriangle.children.find(m=>m.material===panel).position.z=-.11;
  const gridlength=group('gridlength');lattice(gridlength);rod(gridlength,v(-1,-.5),v(1,1),.05,green);dot(gridlength,-1,-.5);dot(gridlength,1,1);
  const parallel=group('parallel');for(const y of [-.45,.45])rod(parallel,v(-1.1,y),v(1.1,y),.04,green);rod(parallel,v(-.65,-1),v(.65,1),.04,terra);
  const congruence=group('congruence');for(const x of [-.65,.65]){polygon(congruence,[v(x-.4,-.6),v(x+.4,-.6),v(x,.7)],x<0?graphMint:graphAmber);rod(congruence,v(x-.12,-.52),v(x+.12,-.68),.02,cream);}
  // Open measuring vessels keep the actual liquid levels visible, even in Canvas 2D.
  function vessel(g,x,y,r,h,level,mat){
    for(const end of [y,y+h])mesh(g,new T.TorusGeometry(r,.023,5,24),axisMat,x,end).rotation.x=Math.PI/2;
    for(const side of [-1,1])rod(g,v(x+side*r,y),v(x+side*r,y+h),.018,axisMat);
    for(let i=1;i<5;i++)box(g,i%2?.09:.16,.018,.016,cream,x,y+i*h/5,r);
    mesh(g,new T.CylinderGeometry(r-.03,r-.03,level,24),mat,x,y+level/2);
  }
  const work=group('work');vessel(work,0,-.6,.75,.8,.35,blue);
  rod(work,v(.55,.2),v(.55,1),.07,silver);rod(work,v(.55,1),v(0,1),.07,silver);
  rod(work,v(0,1),v(0,.86),.07,silver);dot(work,0,.65,0,blue,.08).name='drop';
  const mixture=group('mixture');for(const [x,h,mat] of [[-.55,.4,green],[.55,.7,terra]])vessel(mixture,x,-.45,.35,.9,h,mat);
  const tariff=group('tariff');
  box(tariff,.88,1.59,.17,ink);
  box(tariff,.75,1.15,.03,graphPaper,0,.04,.1);
  for(let i=0;i<3;i++){
    box(tariff,.15,.2+i*.2,.04,[blue,graphMint,graphAmber][i],(i-1)*.218,-.25+i*.1,.13);
  }
  box(tariff,.24,.028,.04,silver,0,.701,.09);
  box(tariff,.67,.021,.025,gridLine,0,-.38,.124);
  box(tariff,.23,.072,.025,gridLine,-.21,.474,.124);
  mesh(tariff,new T.CylinderGeometry(.073,.073,.03,20),tread,0,-.664,.09).rotation.x=Math.PI/2;
  // Same square lattice as the road-planning story. The two highway legs
  // meet at a right angle; the diagonal represents the shorter dirt road.
  const roads=group('roads');
  box(roads,2.46,.1,1.86,pale,0,-.1);
  const grass=material(0x78aa8f);
  for(let i=-4;i<=4;i++)box(roads,.009,.012,1.8,grass,i*.3,-.046);
  for(let i=-3;i<=3;i++)box(roads,2.4,.012,.009,grass,0,-.046,i*.3);
  const a=v(-.9,0,-.6),b=v(-.9,0,.6),c=v(.9,0,.6);
  rod(roads,a,b,.036,ink);rod(roads,b,c,.036,ink);rod(roads,a,c,.025,oak);
  rightAngle(roads,a,b,c,ink);
  for(const p of [a,b,c]){
    box(roads,.23,.15,.21,cream,p.x,.075,p.z);
    const top=mesh(roads,roof,terracotta,p.x,.15,p.z-.124);
    top.scale.set(.23,.26,.248);
    box(roads,.055,.106,.02,ink,p.x,.053,p.z+.107);
  }
  for(const [x,z] of [[.14,-.52],[.52,-.43],[.74,-.58]]){
    box(roads,.035,.16,.035,oak,x,.034,z);
    mesh(roads,new T.ConeGeometry(.147,.38,8),foliage,x,.265,z);
  }
  // The overview uses a lighter wheel; detailed inspection keeps the full tire.
  const lightTire=new T.Group();mesh(lightTire,new T.TorusGeometry(.94,.32,8,24),rubber);mesh(lightTire,new T.TorusGeometry(.62,.055,6,20),silver);for(let i=0;i<6;i++){const a=i*Math.PI/3;rod(lightTire,v(0,0),v(.6*Math.cos(a),.6*Math.sin(a)),.045,silver);}
  // Batch fixed parts by finish, e.g. all tread blocks in a single draw call.
  // Named parts remain independently animated.
  function batch(group){
    const batches=new Map();
    for(const part of group.children){
      if(part.isGroup)batch(part);
      if(!part.isMesh||part.name)continue;
      if(!batches.has(part.material))batches.set(part.material,[]);
      batches.get(part.material).push(part);
    }
    for(const [finish,parts] of batches){
      if(parts.length<2)continue;
      const vertices=[],normals=[],indices=[];
      for(const part of parts){
        part.updateMatrix();
        const geometry=part.geometry.clone().applyMatrix4(part.matrix);
        const offset=vertices.length/3;
        vertices.push(...geometry.attributes.position.array);
        normals.push(...geometry.attributes.normal.array);
        const count=geometry.index?geometry.index.count:geometry.attributes.position.count;
        for(let i=0;i<count;i++)indices.push(offset+(geometry.index?geometry.index.getX(i):i));
        group.remove(part);
      }
      const combined=new T.BufferGeometry();
      combined.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
      combined.setAttribute('normal',new T.Float32BufferAttribute(normals,3));
      combined.setIndex(indices);
      mesh(group,combined,finish);
    }
  }
  const radii={};
  for(const [id,g] of Object.entries(models)){
    batch(g);
    g.updateMatrixWorld(true);let radius=0;
    g.traverse(m=>{if(!m.isMesh)return;const p=m.geometry.attributes.position;for(let i=0;i<p.count;i++)radius=Math.max(radius,new T.Vector3().fromBufferAttribute(p,i).applyMatrix4(m.matrixWorld).length());});
    radii[id]=radius;
  }
  const system=new T.Group(),sun=new T.Group();scene.add(system);system.add(sun);sun.name='oge-center';
  const tau=2*Math.PI;
  function texture(w,h,pixel){
    const bytes=new Uint8Array(w*h*4);
    for(let y=0;y<h;y++)for(let x=0;x<w;x++)bytes.set(pixel((x+.5)/w,(y+.5)/h),(y*w+x)*4);
    const map=new T.DataTexture(bytes,w,h,T.RGBAFormat);
    map.encoding=T.sRGBEncoding;map.wrapS=T.RepeatWrapping;
    map.magFilter=map.minFilter=T.LinearFilter;map.needsUpdate=true;
    return map;
  }
  // Periodic eddies keep the belts continuous at the seam of the rotating globe.
  function atmosphere(u,v){
    const a=u*tau;
    const latitude=v+.009*Math.sin(4*a+v*23)+.004*Math.sin(11*a+v*65)+.002*Math.sin(25*a+v*36);
    const bands=.25*Math.sin(19*latitude)+.14*Math.sin(71*latitude)+.06*Math.sin(148*latitude)+.03*Math.sin(263*latitude);
    const gold=Math.min(1,.59+bands+.35*Math.exp(-Math.pow((v-.48)*13,2)));
    return [195+60*gold,78+156*gold,26+146*gold,255];
  }
  const cloudCover=software?material(0xffc671):material(0xffffff,{map:texture(256,128,atmosphere),roughness:.69,metalness:0});
  const planet=mesh(sun,new T.SphereGeometry(.58,software?28:64,software?42:36),cloudCover);
  if(software){
    // Use the same periodic bands as the texture, sampled once per vertex.
    const {uv}=planet.geometry.attributes,belts=new Float32Array(uv.count);
    for(let i=0;i<uv.count;i++)belts[i]=(atmosphere(uv.getX(i),uv.getY(i))[1]-191)/190;
    planet.userData.belts=belts;
  }
  const rings=new T.Group();sun.add(rings);
  for(const [inside,outside,color] of [[.74,.775,0xf4c881],[.79,.86,0xffe8bb],[.87,.89,0xc88e49],[.93,.99,0xffd794],[1.035,1.047,0xc6fafc]]){
    const ring=material(color,{side:T.DoubleSide,roughness:.77,metalness:0,emissive:new T.Color(color).convertSRGBToLinear(),emissiveIntensity:.37});
    mesh(rings,new T.RingGeometry(inside,outside,software?42:96),ring);
  }
  // Two sparse fields of light move and twinkle on the main, pausable scene clock.
  const stars=[];
  if(!software){
    const flare=texture(32,32,(u,v)=>{
      const x=Math.abs(2*u-1),y=Math.abs(2*v-1);
      const glow=Math.exp(-(x*x+y*y)*48)+.8*Math.exp(-x*y*100)*(1-Math.max(x,y));
      return [255,255,255,Math.min(255,glow*255)];
    });
    for(const [count,size,color] of [[96,5,0xb4efff],[19,10,0xffdf9a]]){
      const positions=[];
      for(let i=0;i<count;i++)positions.push(v(2*((i*.618+size*.09)%1)-1,Math.sin(i*925+size)*.84));
      const mat=new T.PointsMaterial({map:flare,color,size,sizeAttenuation:false,transparent:true,depthWrite:false,toneMapped:false,blending:T.AdditiveBlending});
      mat.color.convertSRGBToLinear();
      const field=new T.Points(new T.BufferGeometry().setFromPoints(positions),mat);
      field.position.z=-3;scene.add(field);stars.push(field);
    }
  }
  const orbitColors=[0x75eadc,0xffc367,0x94ceff,0xd4b3ff,0xff9c80];
  const pathPoints=[];
  for(let i=0;i<160;i++)pathPoints.push(v(Math.cos(i*tau/160),Math.sin(i*tau/160)));
  const pathGeometry=new T.BufferGeometry().setFromPoints(pathPoints);
  const trailGeometry=new T.BufferGeometry().setFromPoints(pathPoints.slice(-24).concat(pathPoints[0]));
  const shades=[];
  for(let i=0;i<=24;i++){const intensity=(i/24)**3;shades.push(intensity,intensity,intensity);}
  trailGeometry.setAttribute('color',new T.Float32BufferAttribute(shades,3));
  // In the 25-orbit view, each orbital band has room for all its satellites.
  // Slightly different inclinations keep 25 independent planes, with no edge-on paths.
  const bands=[[1,3],[4,7],[8,12],[13,18],[19,25]].map(([first,last])=>({
    first,last,slots:topics.slice(first-1,last).reduce((count,t)=>count+t.types.length,0),next:0
  }));
  const orbits=topics.map((topic,index)=>{
    const g=new T.Group();g.name='orbit-'+topic.number;system.add(g);
    const bandIndex=bands.findIndex(b=>topic.number<=b.last);
    const band=bands[bandIndex];
    const radius=1.72+bandIndex*1.14+(topic.number-(band.last+band.first)/2)*.042;
    const tilt=new T.Euler(.21+.08*Math.cos(index*tau/25),.08*Math.sin(index*tau/25),0);
    const selectedTilt=new T.Euler(.35+.18*Math.sin(index),.2*Math.cos(index*1.7),0);
    const track=new T.Group();g.add(track);
    const color=orbitColors[Math.floor(index/5)];
    const pathMat=new T.LineBasicMaterial({color,transparent:true,depthWrite:false,toneMapped:false});
    pathMat.color.convertSRGBToLinear();
    const path=new T.LineLoop(pathGeometry,pathMat);path.name='orbit-path';track.add(path);
    const satellites=topic.types.map((type,j)=>{
      const node=new T.Group();node.name='satellite-'+topic.number+'-'+j;node.userData={orbit:topic.number,type:j};g.add(node);
      const body=models[type.model].clone(true);node.add(body);
      const light=type.model==='tires'?lightTire.clone(true):null;if(light)node.add(light);
      const parts={};body.traverse(m=>{if(m.name)parts[m.name]=m;});
      const trailMat=new T.LineBasicMaterial({color,vertexColors:true,transparent:true,depthWrite:false,toneMapped:false,blending:T.AdditiveBlending});
      trailMat.color.convertSRGBToLinear();
      const trail=new T.Line(trailGeometry,trailMat);track.add(trail);
      const phase=band.next++*tau/band.slots+bandIndex*.618;
      return {node,body,light,trail,parts,phase,radius:radii[type.model],type};
    });
    return {topic,g,path,track,tilt,selectedTilt,satellites,radius,speed:.145-bandIndex*.018};
  });
  const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
  let motionLimited=reduced.matches;
  let paused=motionLimited,visible=true,lost=false,frame=0,last=0,painted=0,time=0,selected=0,selectedType=-1,drag=null,dragAngle=0,intro=true;
  // A readable first encounter; the complete 25-orbit map remains one click away.
  const featured=[{number:2,type:0},{number:1,type:0},{number:11,type:1},{number:16,type:0},{number:10,type:0}];
  const featurePicker=document.querySelector('.feature-picker'),numbers=document.querySelector('.orbit-numbers');
  const pause=document.getElementById('model-pause'),picker=document.querySelector('.orbit-picker'),tabs=document.querySelector('.model-tabs'),label=document.querySelector('.orbit-label');
  const flat=new T.Euler(),introTilt=new T.Euler(.19,-.04,0);
  const upward=v(0,1),arm=v(0,0),vertex=v(0,1);
  // In the inscribed-angle model only the vertex moves. Endpoints and chord are fixed.
  function moveChord(parts){
    const a=.73*Math.sin(time*.48+.4);
    vertex.set(Math.sin(a),Math.cos(a),0);
    parts.vertex.position.copy(vertex);
    const positions=parts.triangle.geometry.attributes.position;
    positions.setXYZ(2,vertex.x,vertex.y,0);positions.needsUpdate=true;
    function resizeArm(rod,start){
      arm.subVectors(vertex,start);
      rod.position.copy(start).addScaledVector(arm,.5);
      rod.scale.y=arm.length()/rod.geometry.parameters.height;
      rod.quaternion.setFromUnitVectors(upward,arm.normalize());
    }
    resizeArm(parts.left,chordLeft);resizeArm(parts.right,chordRight);
  }
  function orient(sat,solo){
    const {body,type,parts}=sat;
    const sway=Math.sin(time*.28);
    let x=.13,y=-.16+.17*sway,z=-.035;
    switch(type.model){
      case 'tires': x=.15;y=-.59+.34*sway;z=-time*.33;break;
      case 'dice': x=.51+.18*Math.sin(time*.4);y=-.64+time*.29;z=-.08;break;
      case 'apartment': x=.88+.07*sway;y=-.44+.32*Math.sin(time*.19);z=0;break;
      case 'plot':case 'roads':case 'paper': x=.87;y=-.32+.27*sway;z=0;break;
      case 'powers':case 'car': x=.32;y=-.53+time*.2;break;
      case 'stove':
        parts.ember.scale.y=1.54+.17*Math.sin(time*4)+.1*Math.sin(time*7);
        x=.34;y=-.51+.19*sway;break;
      case 'tangent':z=.43*Math.sin(time*.36);break;
      case 'work':
        parts.drop.position.y=.79-1.04*((time*.83+.42)%1)**2;
        x=.32;y=.14+.23*sway;break;
      case 'mixture':case 'balls': x=.38;y=-.23+.25*sway;break;
      case 'graphs':{
        const u=.66*Math.sin(time*.77);
        for(const sign of [-1,1])parts['probe'+sign].position.set(u,sign*(2.8*u*u-.48),.066);
        x=.11;y=.15*sway;break;
      }
      case 'linegraph':{
        const u=.9*Math.sin(time*.77);
        parts.probe.position.set(u,u+.1,.05);break;
      }
      case 'absolute':{
        const u=Math.sin(time*.77);
        parts.probe.position.set(u,1.4*Math.abs(u)-.6,.05);break;
      }
      case 'hyperbola':{
        const u=.71+.39*Math.sin(time*.77);
        parts.probe.position.set(u,.35/u,.05);break;
      }
      case 'chord': moveChord(parts);break;
    }
    body.rotation.set(x,y+(solo?dragAngle:0),z);
  }
  const hint=host.querySelector?.('.exhibit-top span')?.lastChild;
  const defaultHint=hint?.textContent;
  let restingHint=defaultHint,preview=null,entered=-1;
  function pose(){
    const overview=!selected,solo=selectedType>=0,showcase=intro&&!selected,all=overview&&!showcase;
    const stretch=Math.min(1.45,Math.max(1,camera.aspect));
    const progress=paused||motionLimited?1:Math.min(1,(time-entered)/.38);
    const arrival=1-.16*(1-progress)**3;
    sun.visible=!solo;sun.scale.setScalar(showcase?1.35:all?1.15:1.08);
    planet.rotation.set(.20,time*.15,.2,'ZXY');
    rings.rotation.set(1.23+.046*Math.sin(time*.22),0,.25+.04*Math.sin(time*.11),'ZXY');
    stars.forEach((field,i)=>{
      field.material.opacity=(all ? .29 : .61)+.18*Math.sin(time*(.95+i*.38)+i*2);
      field.rotation.z=.025*Math.sin(time*.095+i);
    });
    system.rotation.set(0,solo?0:.3*Math.sin(dragAngle),0);
    for(const orbit of orbits){
      const number=orbit.topic.number;
      const featureIndex=featured.findIndex(f=>f.number===number),feature=featured[featureIndex];
      orbit.g.visible=showcase?!!feature:overview||number===selected;
      if(!orbit.g.visible)continue;
      orbit.g.rotation.copy(solo?flat:showcase?introTilt:all?orbit.tilt:orbit.selectedTilt);
      const radius=solo?0:showcase?2.68:all?orbit.radius:2.66;
      orbit.track.visible=!solo;
      orbit.track.scale.set(radius*stretch,radius,1);
      orbit.path.visible=!showcase||featureIndex===0;
      orbit.path.material.opacity=showcase?.51:all?(preview?.number===number ? .96 : preview ? .07 : .18):.65;
      orbit.satellites.forEach((sat,j)=>{
        sat.node.visible=showcase?j===feature.type:!solo||j===selectedType;
        sat.trail.visible=!software&&sat.node.visible&&(!all||preview?.number===number);
        if(!sat.node.visible)return;
        const phase=showcase ? .28+featureIndex*tau/featured.length+time*.067:all?sat.phase+time*orbit.speed:.34+j*tau/orbit.satellites.length+time*.14;
        const angle=phase+dragAngle*.65;
        sat.trail.rotation.z=angle;
        sat.node.position.set(radius*stretch*Math.cos(angle),radius*Math.sin(angle),0);
        sat.node.quaternion.copy(orbit.g.quaternion).invert();
        const focused=preview?.number===number&&(preview.type==null||preview.type===j);
        const size=solo?1.8:showcase?1.025:all?(focused ? .68 : .48):1;
        const emphasis=focused&&!all?1.065:1;
        sat.body.scale.setScalar(size*emphasis*arrival/sat.radius);
        orient(sat,solo);
        sat.body.visible=!all||!sat.light;
        if(sat.light){
          sat.light.visible=all;
          sat.light.scale.copy(sat.body.scale);
          sat.light.rotation.copy(sat.body.rotation);
        }
      });
    }
  }
  function render(){if(lost)return;pose();renderer.render(scene,camera);}
  function animate(now){
    frame=0;
    if(paused||!visible||document.hidden||lost)return;
    time+=last?Math.min((now-last)/1000,.1):0;
    last=now;
    if(now-painted>=(software?48:15)){
      render();
      painted=now;
      if(preview?.onCanvas&&!drag){
        const current=targetAt(hoverPoint);
        if(current?.number!==preview.number||current?.type!==preview.type)previewModel(null,false);
      }
    }
    frame=requestAnimationFrame(animate);
  }
  function schedule(){cancelAnimationFrame(frame);frame=0;last=0;if(!paused&&visible&&!document.hidden&&!lost)frame=requestAnimationFrame(animate);}
  function pauseLabel(){pause.textContent=paused?'Вращать':'Пауза';pause.setAttribute('aria-pressed',String(paused));host.dataset.motion=paused?'paused':'running';}
  let width=0,height=0;
  function resize(){
    const w=stage.clientWidth,h=stage.clientHeight;
    if(!w||!h)return;
    if(width!==w||height!==h){
      renderer.setSize(w,h,false);
      width=w;height=h;
    }
    camera.aspect=w/h;
    const vertical=Math.PI*35/360,narrow=Math.min(vertical,Math.atan(Math.tan(vertical)*camera.aspect));
    const radius=selectedType>=0?1.95:selected?3.85:intro?3.8:7.1;
    camera.position.z=radius/Math.sin(narrow)*1.04;camera.updateProjectionMatrix();
    stage.style.setProperty?.('--aura',Math.round(Math.min(w,h)*(intro ? .34 : selected ? .28 : .18))+'px');
    for(const field of stars){
      const extent=Math.tan(vertical)*(camera.position.z-field.position.z);
      field.scale.set(extent*camera.aspect,extent,1);
    }
    render();
  }
  function caption(){
    const orbit=selected?orbits[selected-1]:null,type=selectedType>=0?orbit.topic.types[selectedType]:null;
    const title=orbit?'№'+selected+' · '+orbit.topic.title:intro?'Математика, которую можно рассмотреть':'25 заданий — 25 орбит';
    const description=type?type.label+(type.description?' · '+type.description:'')+(selected<=5?' · Пример сюжета общего блока №1–5.':''):orbit?(selected<=5?'Сюжеты блока №1–5 меняются в вариантах. Выберите модель.':orbit.topic.types.map(t=>t.label).join(' · ')):intro?'Выберите модель. Рассмотрите её и откройте задание по этой теме.':'Это карта курса: выберите номер, чтобы увидеть его модели крупно.';
    document.getElementById('model-number').textContent=title;document.getElementById('model-description').textContent=description;
    document.getElementById('model-link').href=type?type.href:orbit?orbit.topic.href:'/trainers/oge-course/';
    // The full caption may be below the fold on a phone.
    restingHint=type?' №'+selected+' · '+type.label:orbit?' '+title:intro?defaultHint:' ОГЭ · 25 орбит';
    if(hint)hint.textContent=restingHint;
    canvas.setAttribute('aria-label',title+'. '+description);label.textContent=selected?'№'+selected:'ОГЭ';label.hidden=selectedType>=0;
    host.dataset.selection=selected?String(selected):'all';host.dataset.detail=selectedType>=0?'model':selected?'orbit':intro?'intro':'all';
    featurePicker.hidden=!intro||!!selected;numbers.hidden=intro&&!selected;
  }
  function chooseType(index){
    selectedType=index;dragAngle=0;
    previewModel(null,false);
    entered=paused?-1:time;
    tabs.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.type)===index)));
    caption();resize();
  }
  function chooseOrbit(number){
    intro=number==='intro';selected=intro?0:number;selectedType=-1;dragAngle=0;number=selected;
    previewModel(null,false);
    entered=paused?-1:time;
    picker.querySelectorAll('[data-orbit]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.orbit===(number?String(number):intro?'intro':'all'))));
    tabs.replaceChildren();tabs.hidden=!number;
    if(number){
      const items=[{label:'Вся орбита'},...orbits[number-1].topic.types];
      items.forEach((item,j)=>{
        const b=document.createElement('button');b.type='button';b.textContent=item.label;b.dataset.type=String(j-1);
        b.setAttribute('aria-pressed',String(j===0));b.addEventListener('click',()=>chooseType(j-1));
        if(j)bindPreview(b,{number,type:j-1});
        tabs.append(b);
      });
    }
    caption();resize();
  }
  function previewModel(target,repaint=true){
    if(preview?.number===target?.number&&preview?.type===target?.type)return;
    preview?.button?.removeAttribute?.('data-preview');
    preview=target;
    if(target){
      const topic=orbits[target.number-1].topic;
      if(hint)hint.textContent=' №'+target.number+' · '+(topic.types[target.type]?.label||topic.title);
      target.button?.setAttribute('data-preview','');
    }else if(hint)hint.textContent=restingHint;
    stage.toggleAttribute('data-target',!!target?.onCanvas);
    if(paused&&repaint)render();
  }
  const controls=new Map();
  function bindPreview(button,target){
    // Only permanent controls are retained; the tabs are rebuilt on each switch.
    if(!button.dataset.type)controls.set(button,target);
    const show=()=>{if(selectedType<0&&(!selected||selected===target.number))previewModel({...target,button});};
    const clear=()=>{if(preview?.button===button)previewModel(null);};
    button.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')show();});
    button.addEventListener('pointerleave',clear);
    button.addEventListener('focus',()=>{if(button.matches(':focus-visible'))show();});
    button.addEventListener('blur',clear);
  }
  picker.querySelectorAll('[data-orbit]').forEach(b=>{
    const number=b.dataset.orbit==='intro'?'intro':b.dataset.orbit==='all'?0:Number(b.dataset.orbit);
    if(Number.isInteger(number)&&number>0)bindPreview(b,{number});
    b.addEventListener('click',()=>chooseOrbit(number));
  });
  featurePicker.querySelectorAll('[data-feature]').forEach((b,i)=>{
    bindPreview(b,featured[i]);
    b.addEventListener('click',()=>{chooseOrbit(featured[i].number);chooseType(featured[i].type);});
  });
  pause.addEventListener('click',()=>{paused=!paused;pauseLabel();schedule();});
  // Read the media query only on startup and change. Polling .matches during
  // a frame can consume the change before Chromium delivers its event.
  function motionChange(){
    motionLimited=reduced.matches;
    paused=motionLimited;
    pauseLabel();schedule();
  }
  if(reduced.addEventListener)reduced.addEventListener('change',motionChange);
  else reduced.addListener?.(motionChange);
  document.addEventListener('visibilitychange',schedule);
  if('IntersectionObserver' in window)new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;schedule();},{threshold:0}).observe(stage);
  if('ResizeObserver' in window)new ResizeObserver(resize).observe(stage);else window.addEventListener('resize',resize);
  const center=v(0,0),hoverPoint={clientX:0,clientY:0};
  // A projected hit area gives the thin curves and empty centres of the
  // rings the same pointer affordance as solid models. Prefer the nearest.
  function targetAt(e){
    if(lost||selectedType>=0)return null;
    const rect=canvas.getBoundingClientRect();
    if(!rect.width||!rect.height)return null;
    let closest=null,distance=Infinity;
    for(const orbit of orbits){
      if(!orbit.g.visible)continue;
      for(const sat of orbit.satellites){
        if(!sat.node.visible)continue;
        center.setFromMatrixPosition(sat.node.matrixWorld).applyMatrix4(camera.matrixWorldInverse);
        const radius=rect.height/2*camera.projectionMatrix.elements[5]*sat.body.scale.x*sat.radius/(-center.z);
        center.applyMatrix4(camera.projectionMatrix);
        const x=rect.left+(center.x+1)*rect.width/2,y=rect.top+(1-center.y)*rect.height/2;
        const d=Math.hypot(x-e.clientX,y-e.clientY);
        const padding=e.pointerType==='touch'?18:10;
        if(d>Math.max(padding,radius+2)||d>=distance)continue;
        distance=d;
        closest={number:orbit.topic.number,type:sat.node.userData.type};
      }
    }
    return closest;
  }
  function previewAt(e){
    hoverPoint.clientX=e.clientX;hoverPoint.clientY=e.clientY;
    const target=targetAt(e);
    if(!target){previewModel(null);return;}
    const button=selected?tabs.querySelector('[data-type="'+target.type+'"]'):
      [...controls].find(([,control])=>control.number===target.number&&control.type===(intro?target.type:undefined))?.[0];
    previewModel({...target,button,onCanvas:true});
  }
  stage.addEventListener('pointerdown',e=>{
    if(e.button!==0||lost||drag)return;
    drag={x:e.clientX,y:e.clientY,angle:dragAngle,id:e.pointerId,target:targetAt(e)};
    stage.setPointerCapture(e.pointerId);
  });
  stage.addEventListener('pointermove',e=>{
    if(!drag){
      if(e.pointerType==='mouse'&&selectedType<0)previewAt(e);
      return;
    }
    if(drag.id!==e.pointerId)return;
    if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<6&&!drag.moved)return;
    drag.moved=true;
    previewModel(null,false);
    dragAngle=drag.angle+(e.clientX-drag.x)*.009;
    render();
  });
  stage.addEventListener('pointerleave',()=>{if(preview?.onCanvas)previewModel(null);});
  stage.addEventListener('pointerup',e=>{
    if(!drag||drag.id!==e.pointerId)return;
    const target=drag.target;
    if(target&&!drag.moved&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<6){
      const direct=intro||!!selected;
      if(!selected)chooseOrbit(target.number);
      if(direct)chooseType(target.type);
    }
    drag=null;
  });
  ['pointercancel','lostpointercapture'].forEach(event=>stage.addEventListener(event,()=>{drag=null;}));
  const fallback=document.querySelector('.model-fallback');
  function availability(ready){canvas.hidden=!ready;fallback.toggleAttribute('hidden',ready);pause.hidden=!ready;picker.hidden=!ready;featurePicker.hidden=!ready||!intro||!!selected;tabs.hidden=!ready||!selected;document.getElementById('model-hint').hidden=!ready;label.hidden=!ready||selectedType>=0;host.dataset.renderer=ready?(software?'canvas':'webgl'):'fallback';}
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();lost=true;cancelAnimationFrame(frame);availability(false);});
  canvas.addEventListener('webglcontextrestored',()=>{lost=false;availability(true);resize();schedule();});
  window.addEventListener('pagehide',()=>{cancelAnimationFrame(frame);frame=0;});window.addEventListener('pageshow',()=>{resize();schedule();});
  availability(true);chooseOrbit('intro');pauseLabel();schedule();
})();
