(function (root) {
  'use strict';
  // Some readers execute a downloaded script after parsing the document.
  // Recover the embedded entry by its own marker, never by the file name.
  const source = '/ege-profil/rehearsal/entry.js';
  const script = document.currentScript || (root.MathExamTrainerOffline &&
    document.querySelector('script[data-inline-source="' + source + '"]'));
  if (!script) return;
  const base = script.src;
  // A downloaded file can be renamed. Only our inlined START entry opts in.
  const embedded = !base && root.MathExamTrainerOffline &&
    script.dataset?.inlineSource === source;
  const path = embedded ? '/ege-profil/start/' : location.pathname.replace(/index\.html$/, '');
  const main = path === '/ege-profil/';
  const first = path === '/ege-profil/start/';
  const second = path === '/ege-profil/part-two/';
  const params = new URLSearchParams(location.search);
  if (typeof root.HTMLDialogElement?.prototype.showModal !== 'function' ||
      root.self !== root.top || params.get('groupLesson') === '1' ||
      (!embedded && (!/^https?:$/.test(location.protocol) || root.MathExamTrainerOffline)) ||
      ['board','room','mirror','print'].some(k => params.has(k))) return;

  // Numbers here are display numbers, never legacy storage keys.
  const groups = {
    1:'1 angle similar circle', 2:'2 dot', 3:'3 section projection', 4:'4 5', 5:'5 4 random',
    6:'6 linear quadratic exponential rational radical domain', 7:'7 powers trig', 8:'8 integral', 9:'9 period', 10:'10 period',
    11:'11 8', 12:'12 8 integral', 13:'13 factor trig sum domain 6',
    14:'14 projection section space dot 3', 15:'15 interval log nested rad domain',
    16:'16 deposit period', 17:'17 similar circle angle 1', 18:'18 param rationalParam radicalParam graphParam domain',
    19:'19 bound', random:'random 4 5', opt:'opt 12 9'
  };
  const course = {
    'atanasyan-10-11/':'projection 14 section space', 'atanasyan-10-11/lesson.html':'projection 14 section space',
    'space-methods/':'space dot projection 14',
    'lesson/':'1 2 trig dot 13', 'circle/':'trig 13 factor', 'trigonometry/':'trig factor sum 13',
    'planimetry-oral/':'17 similar circle angle 1', 'review.html':'1 2 3 4 5 6 7 8 9 10 11 12 13 14 15 16 17 18 19',
    'stereo/':'3 projection section', 'stereo/trainer.html':'3 section projection',
    'planimetry-t1.html':groups[1], 'planimetry-yashchenko-t1.html':groups[1],
    'pryamougolny-treugolnik-trenazher.html':'1 trig angle', 'vectors-t2.html':groups[2],
    'vectors-yashchenko-t2.html':groups[2], 'probability-t45.html':'4 5 random',
    'derivative-t8.html':'8 integral 12', 'applied-t910.html':'9 10 period',
    'functions-t1112.html':'11 12 8', 'model-period.html':'period 9 16',
    'trigonometry.html':'trig 13 factor sum', 'trig-sum-to-product.html':'sum trig factor',
    'stereo-t14.html':groups[14], 'planimetry-t17.html':groups[17],
    'inequalities.html':groups[15], 'interval-method.html':'interval 15 domain',
    'racionalizaciya-18.html':'rad log 15', 'racionalizaciya-68.html':'rad 15 log',
    'finance.html':groups[16], 'numbers-t19.html':groups[19], 'parameters-t18.html':groups[18],
    'expert.html':'13 14 15 16 17 18 19', 'parameters-18/':'param 18 rationalParam radicalParam graphParam domain',
    'parameters-18/intro.html':'param 18', 'parameters-18/linear.html':'param 18',
    'parameters-18/school.html':groups[18], 'parameters-18/workshop.html':groups[18], 'parameters-18/graphic.html':'graphParam 18 param',
    'parameters-18/fractional.html':'rationalParam domain param', 'parameters-18/quadratic.html':groups[18],
    'parameters-18/irrational.html':'radicalParam domain 18',
    '/trainers/ege-methods.html':'bound 19',
    '/trainers/ege-profile/log-inequalities/':'log nested rad domain 15',
    '/trainers/ege-profile/log-inequalities/lesson.html':'rad log domain 15',
    '/trainers/ege-profile/log-inequalities/nested.html':'nested log domain',
    '/trainers/ege-profile/inequalities/':groups[15],
    '/trainers/ege-profile/inequalities/lesson.html':'interval 15 log rad domain radical',
    '/trainers/ege-profile/yashchenko-lines-1-2.html':'1 2 angle dot similar'
  };
  const atlas = {
    'random-variables':groups.random, modeling:groups.opt, domain:'domain 6 13',
    'interval-signs':'interval 15 log', transformations:'7 factor trig sum',
    'space-drawing':'projection section 14', 'plane-constructions':'similar circle 17',
    'written-solution':'13 14 15 16 17 18 19', 'coordinate-method':'space dot 2',
    'function-atlas':'11 8 12 integral', 'parameter-methods':groups[18]
  };
  const lessons = {
    'geo-angles':'angle', 'geo-circle':'circle', 'geo-similarity':'similar', 'vec-dot':'dot',
    'vec-basics-dot':'dot', 'calc-integral':'integral', 'finance-lesson-02-deposits':'deposit',
    'eq-rational':'rational','eq-linear':'linear','eq-root':'radical','eq-quadratic':'quadratic',
    'algebra-exponential':'exponential','expr-powers':'powers','algebra-double-angle':'trig','algebra-cosine':'trig',
    'p14-radical-check':'radical','p14-exponential-substitution':'exponential',
    'p14-trig-factors':'factor', 'p14-log-domain':'domain',
    'p14-rational-hole':'domain', 'p2-15-projection':'projection', 'p2-15-line-plane':'projection',
    'p2-15-section-volume':'section', 'p2-15-coordinate-angle':'space', 'p2-18-similarity':'similar',
    'p2-18-cyclic':'circle', 'p16-repeated-root':'interval', 'p16-fixed-log':'log',
    'p16-variable-base':'rad', 'p16-cancelled-hole':'15', 'param-linear':'param',
    'param-modules':'graphParam', 'param-hole':'rationalParam', 'numbers-extremum':'bound'
  };
  const priority = (ids, key) => [...new Set([key, ...(ids || '').split(' ')].filter(Boolean))];
  const own = (obj, key) => Object.prototype.hasOwnProperty.call(obj, key) ? obj[key] : undefined;
  // Lesson-specific exercises belong to the relevant lesson, not the general
  // catalogue. Prefer the actual condition even after a detour or a reload.
  const extensions = {
    'geo-angles':'plSum plEqual plExterior plRatio plBisect plParallel',
    'geo-similarity':'plSide plInside plPerimeter plArea plAreaSide plSplit',
    'geo-quadrilaterals':'plRectangle plHeight plRhombus plMidline plParallelogram plTrapezoid',
    'geo-circle':'plInscribed plCentral plDiameter plTangent plMajor plTangents',
    'vec-basics-reading':'arName arZero',
    'vec-basics-equality':'arCompare arCopy arParallel',
    'vec-basics-triangle':'arWalk arMove arReturn',
    'vec-basics-parallelogram':'arDiagonal',
    'vec-basics-difference':'arOpposite arDifference',
    'vec-basics-scale':'arStretch arReverse arCollapse',
    'vec-basics-coordinates':'arGridX arGridY arPointY arPointX',
    'vec-basics-length':'arStraight arLength',
    'vec-basics-dot':'arRight arDot',
    'stereo-cube':'soCubeVolume soCubeEdge soCubeVolumeScale soCubeArea soCubeAreaScale soCubeNew',
    'stereo-prism':'soPrismVolume soPrismHeight soPrismBase soPrismSide',
    'stereo-pyramid':'soPyramidVolume soPyramidHeight soPyramidCompare soPyramidBase',
    'stereo-cylinder':'soCylinderVolume soCylinderSide soCylinderArea soCylinderDiameter soCylinderHeight soCylinderRadius',
    'stereo-cone':'soConeVolume soConeHeight soConeSide soConeSlant soConeArea',
    'stereo-sphere':'soSphereArea soSphereVolume soSphereRadius soSphereDiameter soSphereScale',
    'stereo-compound':'soCut soTube soJoin',
    'prob-complement':'evRest evOther',
    'prob-range':'evRange',
    'prob-independent':'evBoth evAny evOrder',
    'eq-linear':'syLinear',
    'eq-rational':'syDenominator',
    'eq-quadratic':'syLarger sySmaller',
    'eq-root':'syRoot syZeroRoot',
    'expr-powers':'syPowers',
    'expr-fractions':'syCancel',
    'expr-logarithms':'syLogSum syLogDiff syLogRatio',
    'trig-angle':'trAngle',
    'trig-coordinates':'trSin trCos',
    'trig-special':'trSinTable trCosTable',
    'trig-tangent':'trTangent',
    'algebra-cosine':'trCosSign',
    'algebra-double-angle':'trDouble',
    'calc-tangent':'anSlope',
    'calc-value':'anQuadratic anCubic anReciprocal',
    'calc-special':'anExp anLog anRoot',
    'calc-integral':'anArea anSplit anPrimitive',
    'fn-line':'anLine',
    'fn-parabola':'anParabola',
    'fn-explog':'anBaseExp anBaseLog',
    'vec-coordinates':'vShift vEnd vStart vMove',
    'vec-length':'vLength vDistance vMissing vStretch',
    'vec-operations':'vSum vDiff vScale vLinear vEquation vNormDiff',
    'vec-dot':'vDot vPerp vAngle vSelf vCos',
    'applied-formula':'aHeat aPower aPressure',
    'applied-formula-limit':'aBrake aDecay aVoltage',
    'applied-motion':'aMotion',
    'applied-work':'aJoint aProduction aMissing',
    'applied-mixture':'aMix aDilute aCompare',
    'calc-extreme':'eVertex eEnds eOutside eCubic eLog eExp eTrig',
    'geo-right':'gHyp gLeg gSin gCos gTan gPerimeter',
    'geo-area':'gArea gAltitude gParallelogram gHeight gShare',
    'stereo-box':'sVolume sSurface sDiagonal sHeight',
    'prob-count':'pCount', 'prob-exact':'pExact', 'prob-conditional':'pDraw pTotal pGiven',
    'algebra-exponential':'lPower', 'algebra-logarithmic':'lLog',
    'expr-roots':'rAbs rProduct rRatio',
    'calc-graph':'dSlope', 'calc-sign':'dLocal dInterval', 'fn-hyperbola':'fShift'
  };
  const byCondition = {
    'geo-angles-sum':'plSum', 'geo-angles-isosceles':'plEqual',
    'geo-angles-exterior':'plExterior', 'geo-angles-ratio':'plRatio',
    'geo-angles-bisector':'plBisect', 'geo-angles-parallel':'plParallel',
    'geo-similarity-side':'plSide', 'geo-similarity-parallel':'plInside',
    'geo-similarity-perimeter':'plPerimeter', 'geo-similarity-area':'plArea',
    'geo-similarity-from-area':'plAreaSide', 'geo-similarity-split':'plSplit',
    'geo-quad-rectangle':'plRectangle', 'geo-quad-trapezoid':'plHeight',
    'geo-quad-rhombus':'plRhombus', 'geo-quad-midline':'plMidline',
    'geo-quad-parallelogram-diagonal':'plParallelogram', 'geo-quad-trapezoid-area':'plTrapezoid',
    'geo-circle-inscribed':'plInscribed', 'geo-circle-central':'plCentral',
    'geo-circle-diameter':'plDiameter', 'geo-circle-tangent':'plTangent',
    'geo-circle-major-arc':'plMajor', 'geo-circle-two-tangents':'plTangents',
    'vec-basics-read-ab':'arName', 'vec-basics-read-dc':'arName',
    'vec-basics-zero-aa':'arZero', 'vec-basics-read-km':'arName',
    'vec-basics-read-np':'arName', 'vec-basics-zero-kk':'arZero',
    'vec-basics-equal-horizontal':'arCompare', 'vec-basics-copy-diagonal':'arCopy',
    'vec-basics-parallel-opposite':'arParallel', 'vec-basics-parallel-unequal':'arCompare',
    'vec-basics-not-parallel':'arParallel', 'vec-basics-copy-down-left':'arCopy',
    'vec-basics-triangle-connected':'arWalk', 'vec-basics-triangle-transfer':'arMove',
    'vec-basics-triangle-return':'arReturn', 'vec-basics-triangle-left':'arWalk',
    'vec-basics-triangle-transfer-up':'arMove', 'vec-basics-triangle-inline':'arWalk',
    'vec-basics-opposite-horizontal':'arOpposite', 'vec-basics-difference-perpendicular':'arDifference',
    'vec-basics-difference-collinear':'arDifference', 'vec-basics-opposite-diagonal':'arOpposite',
    'vec-basics-difference-slanted':'arDifference', 'vec-basics-difference-left':'arDifference',
    'vec-basics-scale-two-right':'arStretch', 'vec-basics-scale-minus-two-up':'arReverse',
    'vec-basics-scale-zero':'arCollapse', 'vec-basics-scale-two-diagonal':'arStretch',
    'vec-basics-scale-minus-three':'arReverse', 'vec-basics-scale-three-up':'arStretch',
    'vec-basics-coordinates-right':'arGridX', 'vec-basics-coordinates-down':'arGridY',
    'vec-basics-coordinates-from-points':'arPointY', 'vec-basics-coordinates-left':'arGridX',
    'vec-basics-coordinates-zero':'arPointY', 'vec-basics-coordinates-negative':'arPointX',
    'vec-basics-length-horizontal':'arStraight', 'vec-basics-length-vertical':'arStraight',
    'vec-basics-length-diagonal':'arLength', 'vec-basics-length-left-up':'arLength',
    'vec-basics-length-down':'arStraight', 'vec-basics-length-left-down':'arLength',
    'vec-basics-dot-right-angle':'arRight', 'vec-basics-dot-small':'arDot',
    'vec-basics-dot-opposite':'arDot', 'vec-basics-dot-right-angle-left':'arRight',
    'vec-basics-dot-mixed-sign':'arDot', 'vec-basics-dot-diagonal-right-angle':'arDot',
    'stereo-cube-volume':'soCubeVolume', 'stereo-cube-edge':'soCubeEdge',
    'stereo-cube-volume-scale':'soCubeVolumeScale', 'stereo-cube-surface':'soCubeArea',
    'stereo-cube-area-scale':'soCubeAreaScale', 'stereo-cube-volume-new':'soCubeNew',
    'stereo-prism-volume':'soPrismVolume', 'stereo-prism-height':'soPrismHeight',
    'stereo-prism-area':'soPrismBase', 'stereo-prism-volume-new':'soPrismVolume',
    'stereo-prism-height-new':'soPrismHeight', 'stereo-prism-lateral':'soPrismSide',
    'stereo-pyramid-volume':'soPyramidVolume', 'stereo-pyramid-height':'soPyramidHeight',
    'stereo-pyramid-prism':'soPyramidCompare', 'stereo-pyramid-volume-new':'soPyramidVolume',
    'stereo-pyramid-height-new':'soPyramidHeight', 'stereo-pyramid-base-area':'soPyramidBase',
    'stereo-cylinder-volume':'soCylinderVolume', 'stereo-cylinder-lateral':'soCylinderSide',
    'stereo-cylinder-surface':'soCylinderArea', 'stereo-cylinder-diameter':'soCylinderDiameter',
    'stereo-cylinder-height':'soCylinderHeight', 'stereo-cylinder-radius':'soCylinderRadius',
    'stereo-cone-volume':'soConeVolume', 'stereo-cone-height':'soConeHeight',
    'stereo-cone-lateral':'soConeSide', 'stereo-cone-volume-new':'soConeVolume',
    'stereo-cone-slant':'soConeSlant', 'stereo-cone-surface':'soConeArea',
    'stereo-sphere-area':'soSphereArea', 'stereo-sphere-volume':'soSphereVolume',
    'stereo-sphere-radius':'soSphereRadius', 'stereo-sphere-diameter':'soSphereDiameter',
    'stereo-sphere-volume-new':'soSphereVolume', 'stereo-sphere-scale':'soSphereScale',
    'stereo-compound-cut-box':'soCut', 'stereo-compound-tube':'soTube',
    'stereo-compound-cone-cylinder':'soJoin', 'stereo-compound-cut-new':'soCut',
    'stereo-compound-tube-new':'soTube', 'stereo-compound-sum-new':'soJoin',
    'prob-complement-count-1':'evRest', 'prob-complement-chance-2':'evOther',
    'prob-complement-count-3':'evRest', 'prob-complement-count-4':'evRest',
    'prob-complement-chance-5':'evOther', 'prob-complement-count-6':'evRest',
    'prob-both-1':'evBoth', 'prob-atleast-2':'evAny',
    'prob-sequence-3':'evOrder', 'prob-both-4':'evBoth',
    'prob-atleast-5':'evAny', 'prob-sequence-6':'evOrder',
    'eq-quadratic-1':'syLarger', 'eq-quadratic-2':'sySmaller',
    'eq-quadratic-3':'syLarger', 'eq-quadratic-4':'sySmaller',
    'eq-quadratic-5':'syLarger', 'eq-quadratic-6':'sySmaller',
    'eq-root-1':'syRoot', 'eq-root-2':'syRoot',
    'eq-root-3':'syRoot', 'eq-root-4':'syRoot',
    'eq-root-5':'syRoot', 'eq-root-6':'syZeroRoot',
    'expr-logarithms-1':'syLogSum', 'expr-logarithms-2':'syLogDiff',
    'expr-logarithms-3':'syLogRatio', 'expr-logarithms-4':'syLogSum',
    'expr-logarithms-5':'syLogDiff', 'expr-logarithms-6':'syLogRatio',
    'trig-coordinates-1':'trSin', 'trig-coordinates-2':'trCos',
    'trig-coordinates-3':'trSin', 'trig-coordinates-4':'trCos',
    'trig-coordinates-5':'trSin', 'trig-coordinates-6':'trCos',
    'trig-special-1':'trSinTable', 'trig-special-2':'trCosTable',
    'trig-special-3':'trSinTable', 'trig-special-4':'trSinTable',
    'trig-special-5':'trCosTable', 'trig-special-6':'trCosTable',
    'calc-value-1':'anQuadratic', 'calc-value-2':'anCubic',
    'calc-value-3':'anReciprocal', 'calc-value-4':'anQuadratic',
    'calc-value-5':'anCubic', 'calc-value-6':'anReciprocal',
    'calc-special-1':'anExp', 'calc-special-2':'anLog',
    'calc-special-3':'anRoot', 'calc-special-4':'anExp',
    'calc-special-5':'anLog', 'calc-special-6':'anRoot',
    'calc-integral-1':'anArea', 'calc-integral-2':'anSplit',
    'calc-integral-3':'anPrimitive', 'calc-integral-4':'anArea',
    'calc-integral-5':'anSplit', 'calc-integral-6':'anPrimitive',
    'fn-explog-1':'anBaseExp', 'fn-explog-2':'anBaseLog',
    'fn-explog-3':'anBaseExp', 'fn-explog-4':'anBaseLog',
    'fn-explog-5':'anBaseExp', 'fn-explog-6':'anBaseLog',
    'vec-operations-sum':'vSum', 'vec-operations-difference':'vDiff',
    'vec-operations-scale':'vScale', 'vec-operations-combination':'vLinear',
    'vec-operations-equation':'vEquation', 'vec-dot-self':'vSelf',
    'calc-extreme-1':'eVertex', 'calc-extreme-2':'eEnds','calc-extreme-3':'eCubic',
    'calc-extreme-4':'eEnds', 'calc-extreme-5':'eOutside','calc-extreme-6':'eCubic',
    'geo-right-hypotenuse':'gHyp','geo-right-leg':'gLeg','geo-right-perimeter':'gPerimeter',
    'geo-right-tangent':'gTan','geo-right-sine':'gSin','geo-right-cosine':'gCos',
    'geo-area-triangle':'gArea','geo-area-exterior-height':'gArea',
    'geo-area-two-heights':'gHeight','geo-area-common-height':'gShare',
    'expr-roots-1':'rProduct','expr-roots-4':'rProduct','expr-roots-2':'rRatio',
    'expr-roots-5':'rRatio','expr-roots-3':'rAbs','expr-roots-6':'rAbs'
  };
  const byKind = {
    'displacement-coordinate':'vShift','endpoint-coordinate':'vEnd','startpoint-coordinate':'vStart',
    'translated-coordinate':'vMove','vector-length':'vLength','point-distance':'vDistance',
    'coordinate-from-length':'vMissing','scaled-length':'vStretch','difference-length':'vNormDiff',
    'perpendicular-x':'vPerp','dot-angle':'vAngle','cosine-from-dot':'vCos',dot:'vDot',
    heat:'aHeat',power:'aPower',pressure:'aPressure',braking:'aBrake',decay:'aDecay',
    'voltage-limit':'aVoltage',motion:'aMotion','joint-work':'aJoint',production:'aProduction',
    'missing-worker':'aMissing',mixture:'aMix',dilution:'aDilute','two-mixtures':'aCompare',
    'triangle-height':'gAltitude','parallelogram-area':'gParallelogram',
    'box-volume':'sVolume','box-surface':'sSurface','box-height':'sHeight',
    'box-diagonal':'sDiagonal',classical:'pCount',bernoulli:'pExact',
    'derivative-touch':'dInterval',afterdraw:'pDraw',full:'pTotal',
    'graph-negative-count':'dSlope','hyperbola-value':'fShift','derivative-sign':'dLocal',
    conditional:'pGiven',exponential:'lPower',logarithmic:'lLog'
  };
  function contextual(page,id,mode,regular) {
    if (!first) return regular;
    const choices = page==='fipi' ? Object.entries(extensions)
      .filter(([lesson]) => root.ProfileExamMap.forLesson(lesson)?.number===Number(mode))
      .flatMap(([,list]) => list.split(' ')) : (own(extensions,id)||'').split(' ').filter(Boolean);
    if (!choices.length) return regular;
    const task = page==='practice' && root.ProfileState?.currentTask?.(id,mode);
    const focus = task && (own(byCondition,task.id) || own(byKind,task.kind));
    const firstChoice = choices.includes(focus) ? focus : page==='lesson' || (task && choices.length===1) ? choices[0] : regular[0];
    return [...new Set([firstChoice,...choices,...regular])];
  }
  function selection() {
    const [page, id, n] = location.hash.replace(/^#\/?/, '').split('/');
    const map = root.ProfileExamMap;
    if (main) return all;
    if (first || second) {
      if (!map) return [];
      const lesson = page === 'task' ? root.ProfilePartTwoApp?.byTask.get(id)?.lesson?.id : id;
      let item;
      if (page === 'fipi' && id === String(map.YEAR)) item = map.get(n);
      else if (page === 'topic') item = map.topic(id);
      else if (page === 'work19') item = map.get(19);
      else if (page === 'exam' || page === 'calm') item = second ? map.fromLegacyPartTwo(id) :
        map.fromLegacyStart(id) || (id === '15' ? map.get(14) : null);
      else if (['practice','repair','example','lesson','task'].includes(page)) {
        item = map.forLesson(lesson) || (lesson?.startsWith('h12-') ? map.get(16) : null);
      }
      const k = item?.number ?? ({'random-variables':'random',optimization:'opt','calculus-legacy':'8'})[item?.id];
      const focus = item?.id === 'integral' ? 'integral' : own(lessons, lesson) || (lesson?.startsWith('trig-') ? 'trig' : null);
      return k ? contextual(page,lesson,n,priority(groups[k],focus)) : [];
    }
    const name = path.replace(/^\/ege-profil\/(?:trainers\/)?/, '');
    if (name === 'azbuka-metodov/') return priority(own(atlas,page) || 'domain interval 7 projection similar space 11 18 random opt');
    if (name.startsWith('visual-steps/')) {
      const current = document.querySelector('#subjects [aria-pressed=true]')?.dataset.sub;
      return priority(groups[/^1[3-9]$/.test(page) ? page : current || 13]);
    }
    const list = own(course,name);
    if (!list) return [];
    const family = root.MathExamGuidedLesson?.family;
    const topic = document.querySelector('.view.active[data-view]')?.dataset.view || page;
    const key = own({'fixed-log':'log','variable-log':'rad',radical:'radical',repeated:'interval'},family)
      || own({m8:'rad',m7:'log'},topic) || own({formulas:'9', text:'10', basic:'4', compound:'5',
      graphs:'11', extrema:'12', values:'trig', equations:'13'}, params.get('topic'));
    return priority(list, list.split(' ').includes(key) ? key : null);
  }

  const requests = new Map();
  function load(name) {
    if (embedded) {
      const present = name === 'practice' ? root.ProfilePractice?.prepare :
        banks[name]?.split(' ').every(key => typeof root.ProfileRehearsals?.[key] === 'function');
      return present ? Promise.resolve() : Promise.reject(new Error('Missing local practice module: ' + name));
    }
    if (!requests.has(name)) requests.set(name, new Promise((resolve,reject) => {
      const s = document.createElement('script');
      s.src = new URL(name + '.js', base).href;
      s.onload = resolve;
      s.onerror = () => { requests.delete(name); reject(new Error(name)); };
      document.head.append(s);
    }));
    return requests.get(name);
  }
  const banks = {
    'plane-transfer':'plSum plEqual plExterior plRatio plBisect plParallel plSide plInside plPerimeter plArea plAreaSide plSplit plRectangle plHeight plRhombus plMidline plParallelogram plTrapezoid plInscribed plCentral plDiameter plTangent plMajor plTangents',
    'arrow-transfer':'arName arZero arCompare arParallel arCopy arOpposite arStretch arReverse arCollapse arWalk arMove arReturn arDiagonal arDifference arGridX arGridY arPointX arPointY arStraight arLength arRight arDot',
    'solid-transfer':'soCubeVolume soCubeEdge soCubeVolumeScale soCubeAreaScale soCubeNew soSphereScale soCubeArea soPrismVolume soPrismSide soPrismHeight soPrismBase soPyramidVolume soPyramidHeight soPyramidCompare soPyramidBase soCylinderVolume soCylinderDiameter soConeVolume soCylinderHeight soCylinderRadius soCylinderSide soCylinderArea soConeSide soConeArea soConeHeight soConeSlant soSphereArea soSphereDiameter soSphereVolume soSphereRadius soCut soTube soJoin',
    'event-transfer':'evRest evOther evRange evBoth evAny evOrder',
    'symbol-transfer':'syLinear syDenominator syLarger sySmaller syRoot syZeroRoot syPowers syCancel syLogSum syLogDiff syLogRatio',
    'trig-transfer':'trAngle trSin trCos trSinTable trCosTable trTangent trCosSign trDouble',
    'analysis-transfer':'anSlope anLine anQuadratic anCubic anReciprocal anLog anRoot anExp anArea anSplit anPrimitive anParabola anBaseExp anBaseLog',
    'vector-transfer':'vShift vEnd vStart vMove vLength vDistance vMissing vStretch vSum vDiff vScale vLinear vEquation vNormDiff vPerp vAngle vSelf vCos vDot',
    'algebra-transfer':'lPower lLog',
    'applied-transfer':'aHeat aPower aPressure aBrake aDecay aVoltage aMotion aJoint aProduction aMissing aMix aDilute aCompare',
    'extrema-transfer':'eVertex eEnds eCubic eOutside eLog eExp eTrig',
    'triangle-transfer':'gHyp gLeg gCos gSin gTan gPerimeter',
    'first-transfer':'gArea gAltitude gParallelogram gHeight gShare sDiagonal rAbs rProduct rRatio',
    'box-transfer':'sVolume sSurface sHeight',
    'graph-transfer':'dSlope fShift dLocal dInterval',
    'chance-transfer':'pCount pExact pGiven pDraw pTotal',
    equations:'linear quadratic radical exponential powers rational',
    parameters:'rationalParam radicalParam graphParam',
    core:'4 5 6 7 8 9 10 11 12 16 random opt period integral deposit',
    geometry:'1 2 3 14 17 section space circle similar angle dot projection',
    deep:'13 15 18 19 trig sum rad log nested interval bound param domain factor'
  };
  const bankFor = key => Object.keys(banks).find(name => banks[name].split(' ').includes(key));
  const last = 'mathexam.profile.rehearsal.last';
  function firstNumber(ids) {
    return first && /^(?:[1-9]|1[0-2])$/.test(ids[0]) &&
      location.hash.replace(/^#\/?/,'') === 'fipi/'+root.ProfileExamMap?.YEAR+'/'+ids[0];
  }
  function preferred(ids) {
    // Only the generic first-part number button may reopen unfinished work.
    // Lesson, feedback and explicit skill links keep their own targets.
    if (firstNumber(ids)) {
      try {
        const saved = localStorage.getItem(last);
        if (ids.includes(saved) && bankFor(saved)?.endsWith('-transfer')) {
          const s = JSON.parse(localStorage.getItem('mathexam.profile.rehearsal.v1.'+saved));
          if (s?.result === '' && Number.isSafeInteger(s.round) && s.round >= 0 &&
              typeof s.draft === 'string' && s.draft.length <= 60 &&
              ((s.stage === 'try' && (s.draft.trim() || s.mistake === true || s.round > 0)) ||
               (s.help === true && (s.stage === 'steps' || s.stage === 'method')))) return saved;
        }
      } catch {} // No writable storage or an unreadable draft. Keep the usual entry.
    }
    if (main) {
      if (ids.includes(params.get('practice'))) return params.get('practice');
      try {
        const saved = localStorage.getItem(last);
        if (ids.includes(saved)) return saved;
      } catch {}
    }
    return ids[0];
  }
  function button(host, before, {error=false,hub=false,book=null}={}) {
    const ids = selection();
    if (!ids.length || !host || host.querySelector('[data-rehearse]') || document.body.dataset.profileBoard) return;
    const el = document.createElement('button');
    el.type = 'button';
    el.dataset.rehearse = book || ids[0];
    el.setAttribute('aria-haspopup','dialog');
    el.style.cssText = 'box-sizing:border-box;max-width:100%;min-height:44px;background:#075e56;color:white;border:1px solid #075e56;border-radius:12px;padding:8px 14px;cursor:pointer;font:650 15px/1.35 system-ui;white-space:normal;text-transform:none;letter-spacing:normal';
    if (first) el.style.fontSize = '16px';
    const finished = first && !!host.closest('.result-panel');
    const inTask = !finished && ((second && location.hash.startsWith('#task/')) || (first && location.hash.startsWith('#practice/')));
    const trainer = path.startsWith('/ege-profil/trainers/') && document.querySelector('script[src*="course-links.js"]');
    el.textContent = book ? titles[book] : hub ? 'Решить задачу' : error ? 'Другой пример · ' + titles[ids[0]] : 'Попробовать на примере';
    const targeted = first && bankFor(ids[0])?.endsWith('-transfer');
    if (targeted && finished) el.textContent = 'Ещё пример · ' + titles[ids[0]];
    if ((inTask && before) || trainer) {
      el.textContent += ' · с помощью';
      el.title = 'В текущей задаче будет отмечена помощь';
    }
    const note = document.createElement('span');
    note.setAttribute('role','status');
    note.style.cssText='color:#82361a;font:500 14px/1.4 system-ui';
    let select;
    if (hub) {
      select = document.createElement('select');
      select.setAttribute('aria-label','Выберите навык');
      select.style.cssText = 'min-width:0;max-width:100%;width:320px;padding:9px;border-radius:10px;border:1px solid #648c85;min-height:44px;font:500 16px system-ui;color:#123e39;background:white';
      fill(select, ids, preferred(ids));
      host.append(select);
    }
    host.append(el, note);
    el.addEventListener('click', async () => {
      if (el.getAttribute('aria-busy') === 'true') return;
      const candidates = selection();
      let key = book || select?.value || preferred(candidates);
      let resumeFailed = false;
      const target = location.href;
      const label = el.textContent;
      el.setAttribute('aria-busy','true');
      el.textContent = 'Открываем…';
      note.textContent = '';
      let open;
      try {
        await Promise.all([load('practice'), load(bankFor(key)).catch(error => {
          // A failed automatic resume must leave the number itself available.
          if (book || select || !firstNumber(candidates) || key === candidates[0]) throw error;
          key = candidates[0];
          resumeFailed = true;
          return load(bankFor(key));
        })]);
        if (!el.isConnected || target !== location.href) return;
        open = await root.ProfilePractice.prepare(base, el);
        if (!el.isConnected || target !== location.href) return;
        await before?.();
        if (!el.isConnected || target !== location.href) return;
        if (trainer) document.dispatchEvent(new CustomEvent('profile-course-help-requested',
          {detail:{path:location.pathname,lessonId:key}}));
        const available = selection();
        if (!book && !select && firstNumber(available) && key !== available[0] &&
            (preferred(available) !== key || !root.ProfilePractice.canResume?.(key))) {
          key = available[0];
          resumeFailed = true;
          await load(bankFor(key));
          if (!el.isConnected || target !== location.href) return;
        }
        open({ids:available, key, fill, last, fromHub:main, guardSwitch:firstNumber(available), resumeFailed,
          complement: error && key === 'evAny' && el.closest('#feedback')?.dataset.rehearsalStep === 'complement',
          change: async next => {
            await load(bankFor(next));
            if (select) select.value = next;
          }
        });
        open = null;
      } catch {
        note.textContent = 'Не удалось открыть задачу. Повторите попытку.';
      } finally {
        open?.discard();
        el.removeAttribute('aria-busy');
        el.textContent = label;
      }
    });
    return el;
  }

  const titles = {
    1:'Прямоугольный треугольник', 2:'Координаты вектора', 3:'Объём конуса',
    4:'Простая вероятность', 5:'Ровно одно попадание', 6:'Уравнение с логарифмом',
    7:'Действия с корнями', 8:'Касательная и производная', 9:'Прикладная формула',
    10:'Текстовая задача', 11:'График функции', 12:'Экстремум функции',
    13:'Отбор корней', 14:'Двугранный угол', 15:'Неравенство', 16:'Кредит',
    17:'Биссектриса', 18:'Параметр', 19:'Свойства чисел',
    random:'Случайные величины', opt:'Оптимизация', period:'Число периодов',
    integral:'Первообразная', deposit:'Вклад', section:'Сечение', space:'Координаты в пространстве',
    circle:'Окружность', similar:'Подобие · Мерзляк', angle:'Углы · Атанасян 7–9', dot:'Скалярное произведение', projection:'Проекция',
    trig:'Тригонометрия', sum:'Сумма в произведение', rad:'Рационализация', log:'Логарифмическое неравенство',
    nested:'Вложенный логарифм', interval:'Метод интервалов', bound:'Оценка плюс пример',
    param:'Параметр с нуля', rationalParam:'Параметр и выколотая точка',
    radicalParam:'Параметр под корнем', graphParam:'Параметр на графике',
    domain:'Область допустимых значений', factor:'Разложение на множители',
    linear:'Линейное уравнение', quadratic:'Квадратное уравнение', radical:'Уравнение с корнем',
    exponential:'Показательное уравнение', powers:'Свойства степеней', rational:'Дробно-рациональное уравнение'
  };
  const all = Object.keys(titles);
  Object.assign(titles,{
    plSum:'Третий угол', plEqual:'Углы при основании',
    plExterior:'Внешний угол', plRatio:'Углы в отношении',
    plBisect:'Биссектриса', plParallel:'Параллельные прямые',
    plSide:'Сходственные стороны', plInside:'Отрезок внутри треугольника',
    plPerimeter:'Подобие и периметры', plArea:'Подобие и площади',
    plAreaSide:'Сторона по площадям', plSplit:'Часть стороны',
    plRectangle:'Диагональ прямоугольника', plHeight:'Высота трапеции',
    plRhombus:'Сторона ромба', plMidline:'Средняя линия',
    plParallelogram:'Площадь параллелограмма', plTrapezoid:'Площадь трапеции',
    plInscribed:'Вписанный угол', plCentral:'Центральный угол',
    plDiameter:'Треугольник на диаметре', plTangent:'Длина касательной',
    plMajor:'Большая дуга', plTangents:'Две касательные',
    arName:'Как назвать стрелку', arZero:'Нулевой вектор',
    arCompare:'Равенство и длины стрелок', arParallel:'Параллельность и направление',
    arCopy:'Равный вектор от новой точки', arOpposite:'Противоположный вектор',
    arStretch:'Увеличение длины вектора', arReverse:'Отрицательный множитель',
    arCollapse:'Умножение вектора на нуль', arWalk:'Два шага подряд',
    arMove:'Перенос второго слагаемого', arReturn:'Сумма двух сдвигов',
    arDiagonal:'Диагональ суммы', arDifference:'Разность при общем начале',
    arGridX:'Первая координата по клеткам', arGridY:'Вторая координата по клеткам',
    arPointX:'Первая координата по двум точкам', arPointY:'Вторая координата по двум точкам',
    arStraight:'Длина стрелки вдоль сетки', arLength:'Длина наклонной стрелки',
    arRight:'Скалярное произведение и угол', arDot:'Произведение по двум парам координат',
    soCubeVolume:'Объём куба', soCubeEdge:'Ребро по объёму куба',
    soCubeVolumeScale:'Масштаб объёма куба', soCubeAreaScale:'Масштаб площади куба',
    soCubeNew:'Новый объём куба', soSphereScale:'Масштаб объёма шара',
    soCubeArea:'Поверхность куба', soPrismVolume:'Объём треугольной призмы',
    soPrismSide:'Боковая поверхность призмы', soPrismHeight:'Высота призмы',
    soPrismBase:'Основание призмы по объёму', soPyramidVolume:'Объём пирамиды',
    soPyramidHeight:'Высота пирамиды', soPyramidCompare:'Призма и пирамида',
    soPyramidBase:'Основание пирамиды по объёму', soCylinderVolume:'Объём цилиндра',
    soCylinderDiameter:'Объём цилиндра по диаметру', soConeVolume:'Объём конуса',
    soCylinderHeight:'Высота цилиндра', soCylinderRadius:'Радиус цилиндра',
    soCylinderSide:'Боковая поверхность цилиндра', soCylinderArea:'Полная поверхность цилиндра',
    soConeSide:'Боковая поверхность конуса', soConeArea:'Полная поверхность конуса',
    soConeHeight:'Высота по образующей', soConeSlant:'Образующая по высоте',
    soSphereArea:'Площадь сферы по радиусу', soSphereDiameter:'Площадь сферы по диаметру',
    soSphereVolume:'Объём шара', soSphereRadius:'Радиус по площади сферы',
    soCut:'Вырезанный куб', soTube:'Объём материала трубы',
    soJoin:'Цилиндр с конусом',
    evRest:'Сколько осталось?', evOther:'Противоположное событие',
    evRange:'Между двумя границами', evBoth:'Два независимых успеха',
    evAny:'Хотя бы один успех', evOrder:'Заданный порядок событий',
    syLinear:'Икс в обеих частях', syDenominator:'Ограничение на знаменатель',
    syLarger:'Больший из двух корней', sySmaller:'Меньший из двух корней',
    syRoot:'Корень и граница ОДЗ', syZeroRoot:'Когда квадратный корень равен нулю',
    syPowers:'Произведение и частное степеней', syCancel:'Сокращение дроби и ОДЗ',
    syLogSum:'Сумма логарифмов', syLogDiff:'Разность логарифмов',
    syLogRatio:'Частное логарифмов',
    trAngle:'Градусы и доли π', trSin:'Синус по точке',
    trCos:'Косинус по точке', trSinTable:'Табличный синус и знак',
    trCosTable:'Табличный косинус и знак', trTangent:'Тангенс по координатам',
    trCosSign:'Косинус по синусу и четверти', trDouble:'Синус двойного угла',
    anSlope:'Наклон касательной', anLine:'Прямая по двум точкам',
    anQuadratic:'Производная квадратного трёхчлена', anCubic:'Производная кубического многочлена',
    anReciprocal:'Производная частного с постоянным числителем', anLog:'Производная натурального логарифма',
    anRoot:'Производная квадратного корня', anExp:'Производная экспоненты',
    anArea:'Площадь под прямой', anSplit:'Площадь по обе стороны оси',
    anPrimitive:'Первообразная по известному значению', anParabola:'Парабола по вершине и точке',
    anBaseExp:'Основание показательной функции', anBaseLog:'Основание логарифма по точке',
    vShift:'Направление и сдвиг',vEnd:'Координата конца',vStart:'Координата начала',vMove:'Равные векторы',
    vLength:'Длина вектора',vDistance:'Расстояние между точками',vMissing:'Координата по длине',
    vStretch:'Длина после умножения',vSum:'Сумма векторов',vDiff:'Разность векторов',
    vScale:'Умножение на число',vLinear:'Линейная комбинация',vEquation:'Векторное уравнение',
    vNormDiff:'Длина разности',vPerp:'Перпендикулярность',vAngle:'Произведение по углу',
    vSelf:'Скалярный квадрат',vCos:'Косинус угла',vDot:'Произведение по координатам',
    lPower:'Дробь и показатель степени',lLog:'Логарифм и знак при x',
    aHeat:'Количество теплоты',aPower:'Мощность по напряжению',aPressure:'Давление в килопаскалях',
    aBrake:'Время при торможении',aDecay:'Время по логарифму',aVoltage:'Ограничение мощности',
    aMotion:'Скорость и разность времён',aJoint:'Время совместной работы',aProduction:'Производительность по времени',
    aMissing:'Работа одного участника',aMix:'Масса слабого раствора',aDilute:'Масса добавленной воды',aCompare:'Два способа изменить смесь',
    eVertex:'Значение в вершине',eEnds:'Сравнить концы отрезка',eCubic:'Кубическая функция на отрезке',
    eOutside:'Вершина вне отрезка',eLog:'Логарифм и область определения',eExp:'Произведение с экспонентой',eTrig:'Синус на отрезке',
    gHyp:'Гипотенуза',gLeg:'Неизвестный катет',gCos:'Гипотенуза по косинусу',gTan:'Катет по соседнему катету',gSin:'Катет по синусу',
    gPerimeter:'Периметр треугольника',gArea:'Площадь и внешняя высота',gHeight:'Вторая высота',gShare:'Общая высота',
    gAltitude:'Высота по площади',gParallelogram:'Площадь параллелограмма',
    sVolume:'Объём параллелепипеда',sSurface:'Площадь поверхности',sHeight:'Высота по объёму',
    sDiagonal:'Диагональ коробки',pCount:'Подсчёт исходов',pExact:'Точное число успехов',
    dInterval:'Касание и экстремумы',pDraw:'Без возвращения',pTotal:'Полная вероятность',
    rAbs:'Корень из квадрата',rProduct:'Произведение корней',rRatio:'Частное корней',
    dSlope:'Где производная отрицательна',fShift:'Гипербола со сдвигом',dLocal:'Локальный экстремум',pGiven:'Вероятность при условии'
  });
  function fill(select, ids, value) {
    for (const id of ids) {
      const title = (/^\d+$/.test(id) ? '№' + id + ' · ' : '') + titles[id];
      select.add(new Option(title, id, false, value === id));
    }
  }
  function attach(host,before) {
    if (main || path === '/ege-profil/trigonometry/') return;
    const trigger = button(host,before);
    if (!trigger) return;
    // The local extrema in this graph exercise are interior points. Keep
    // this reading instruction beside the drawing, outside the shared bank.
    if (first && trigger.dataset.rehearse==='dLocal' && location.hash.startsWith('#practice/calc-sign/')) {
      const panel=host.closest('.focused-practice');
      const condition=panel?.querySelector('.task-condition');
      if (condition && !panel.querySelector('[data-local-extrema]')) {
        const note=document.createElement('p');
        note.dataset.localExtrema='';
        note.className='small';
        note.textContent='Здесь ищем точку локального экстремума внутри отрезка. Концы отрезка не рассматриваем.';
        condition.after(note);
      }
    }
    // On the result screen the next full task can use another method.
    // Keep the focused exercise beside it and explain the two choices.
    const handoff = host.closest('.result-panel')?.querySelector('.result-handoff');
    if (first && handoff && bankFor(trigger.dataset.rehearse)?.endsWith('-transfer')) {
      const line = document.createElement('p');
      line.className = 'small';
      line.textContent = 'Чтобы ещё раз проверить этот способ, решите короткий пример. Результат сохранится отдельно.';
      handoff.prepend(line,host);
    }
    host.style.minWidth = '0';
    host.style.flexShrink = '1';
    host.style.flexWrap = 'wrap';
    host.style.gap = '6px';
    if (first || second) watchError(before);
  }
  // Only for the original final questions. The same number at an earlier
  // step can mean something else entirely (e.g. the scalar product itself).
  const vectorErrors = {
    'vec-coordinates-end':[-15,'Ты вычел сдвиг из координаты начала. Чтобы попасть из A в B, прибавь первую координату AB к −6.'],
    'vec-coordinates-start':[4,'Ты продолжил движение от B. Нужна точка старта, поэтому от ординаты −2 отними вертикальный сдвиг 6.'],
    'vec-coordinates-equal':[-4,'Это вертикальный сдвиг AB. Примени такой же сдвиг к ординате точки C.'],
    'vec-length-unknown':[144,'Это квадрат x. Из двух возможных знаков корня выбери тот, который задан условием x > 0.'],
    'vec-operations-sum':[3,'Ты сложил вторые координаты. Для первой возьми у векторов −3 и 8.'],
    'vec-operations-difference':[-15,'Получилась сумма вторых координат. Вычти из −6 число −9 вместе с его знаком.'],
    'vec-operations-scale':[-14,'Координата −7 и множитель −2 оба отрицательны. Проверь знак произведения.'],
    'vec-operations-combination':[-2,'Проверь знак перед 3b. Из удвоенной ординаты −4 нужно вычесть утроенную ординату 2.'],
    'vec-operations-equation':[6,'Проверь порядок вычитания. Какое число надо прибавить к 7, чтобы получить 1?'],
    'vec-dot-positive':[-7,'Второе произведение имеет два отрицательных множителя. Определи его знак, затем сложи с первым.'],
    'vec-dot-negative':[14,'Проверь знак произведения первых координат. У первого вектора это 3, у второго −4.'],
    'vec-dot-perpendicular':[0,'Нулю равно скалярное произведение. Какой член должен компенсировать произведение 2 и −15?'],
    'vec-dot-angle':[48,'Ты перемножил длины. Осталось учесть угол между векторами через косинус 60°.'],
    'vec-dot-self':[10,'Это длина вектора. При умножении вектора на себя нужен квадрат длины.'],
    'vec-dot-cosine':[0.5,'Угол тупой, потому что скалярное произведение отрицательно. Проверь знак частного −10 и произведения длин.']
  };
  function diagnoseVector(box) {
    const [page,lesson,mode]=location.hash.slice(1).split('/');
    if (!first || page!=='practice' || !['plan','independent'].includes(mode)) return;
    const current=root.ProfileState?.currentTask?.(lesson,mode);
    const rule=current && own(vectorErrors,current.id);
    const input=document.getElementById('answer');
    if (rule && input && root.ProfileCheck?.number(input.value)===rule[0])
      box.textContent='Пока не сходится. '+rule[1];
  }
  function watchError(before) {
    const box = document.getElementById('feedback');
    if (!box || box.dataset.hasRehearsal) return;
    box.dataset.hasRehearsal = 'true';
    const show = () => {
      if (box.isConnected && box.matches('.bad,.error') && !box.hidden && !box.querySelector('[data-rehearse]')) {
        const row = document.createElement('div');
        row.style.marginTop = '8px';
        if (button(row,before,{error:true})) {
          diagnoseVector(box);
          box.append(row);
        }
      }
    };
    new MutationObserver(show).observe(box,{childList:true, attributes:true,attributeFilter:['class']});
    show();
  }
  root.ProfileRehearsal = {attach,selection};
  function boot() {
    if (document.body.dataset.profileBoard) return;
    if (main) {
      const clock = document.getElementById('profile-clock');
      if (!clock) return;
      const hub = document.createElement('section');
      hub.id = 'practice';
      hub.style.cssText = 'margin:14px auto;padding:16px;border:1px solid #bed8cc;border-radius:18px;background:#f1faf6;color:#123d39;display:flex;align-items:center;gap:12px;flex-wrap:wrap';
      const text = document.createElement('div');
      text.style.cssText = 'flex:1 1 240px;min-width:0;font:500 15px/1.5 system-ui';
      text.innerHTML = '<strong style="font-size:19px">Один навык за раз</strong><br>Реши сам или разбери по шагам. Затем проверь себя на новых данных.';
      hub.append(text);
      clock.before(hub);
      const start = button(hub,null,{hub:true});
      const books = document.createElement('details');
      books.style.cssText = 'flex-basis:100%;font:550 15px/1.5 system-ui;color:#16473f';
      const summary = document.createElement('summary');
      summary.textContent = 'Геометрия · занятия и учебники';
      summary.style.cursor = 'pointer';
      books.append(summary);
      for (const [skill,href,label] of [
        ['angle','/geometry-course/textbook/','Атанасян 7–9'],
        ['similar','/geometry-merzlyak/study/','Мерзляк'],
        ['section','/stereo-course/sections/','Сечения с нуля'],
        ['projection','/ege-profil/atanasyan-10-11/voice/','Атанасян 10–11 вслух']
      ]) {
        const row = document.createElement('div');
        row.style.cssText = 'display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-top:8px';
        button(row,null,{book:skill});
        const link = document.createElement('a');
        link.textContent = 'К урокам · ' + label;
        link.href = href;
        link.style.cssText = 'display:inline-flex;align-items:center;min-height:44px;color:#075e56';
        row.append(link);
        books.append(row);
      }
      hub.append(books);
      if (all.includes(params.get('practice'))) start.click();
      return;
    }
    if (first || second) {
      // The written finance component has no legacy skill map.
      if (second) {
        const container = document.getElementById('main');
        const finance = () => {
          if ((selection()[0] !== '16' && location.hash !== '#work19') ||
              container.querySelector('.profile-skill-entry,[data-rehearse]')) return;
          const h = container.querySelector('h1');
          if (!h) return;
          const app = root.ProfilePartTwoApp;
          const [view,id] = location.hash.slice(1).split('/');
          if (view === 'task' && !app?.byTask.has(id)) return;
          const before = view === 'task' ? async () => {
            await app.store.patch(id,r => { if (!r.completed) r.helped = true; });
            await app.store.flush();
          } : null;
          const host = document.createElement('div');
          h.after(host);
          button(host,before);
          watchError(before);
        };
        if (container) {
          new MutationObserver(finance).observe(container,{childList:true});
          finance();
        }
      }
      return;
    }
    // Courses without a legacy map opt in explicitly. Keep the launcher
    // outside the DOM subtree replaced on each exercise.
    let anchor = document.querySelector('[data-practice-anchor]');
    const dedicated = {
      '/ege-profil/trigonometry/':'#main', '/ege-profil/space-methods/':'#content',
      '/ege-profil/azbuka-metodov/':'#alphabet-main', '/ege-profil/review.html':'#probe2027',
      '/trainers/ege-methods.html':'#main'
    };
    if (own(dedicated,path)) {
      anchor = document.createElement('div');
      const target = document.querySelector(dedicated[path]);
      if (path === '/ege-profil/azbuka-metodov/') target?.after(anchor);
      else target?.before(anchor);
    }
    if (anchor) {
      anchor.style.cssText = 'max-width:1120px;margin:8px auto;padding:0 12px;text-align:left';
      const refresh = () => { anchor.replaceChildren(); button(anchor); };
      refresh();
      root.addEventListener('hashchange',refresh);
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded',boot,{once:true});
  else boot();
})(globalThis);
