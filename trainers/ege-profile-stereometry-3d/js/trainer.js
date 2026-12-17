/* ============================================================
   Тренажёр «Стереометрия · Задание 3 ЕГЭ (профиль)»
   Движок страницы trainer.html (чистый JS + Three.js).
   Данные и генераторы фигур — в js/data.js
   ============================================================ */
(function () {
"use strict";

const $ = id => document.getElementById(id);
const topicOf = p => p.topic || "Параллелепипед";

/* ---------- список задач (фильтр по теме из URL) ---------- */
const urlp = new URLSearchParams(location.search);

/* Строгий разбор всего ввода вместо parseFloat из исторического банка. */
function parseAns(v) {
  const s = String(v).trim().replace(/−/g, "-").replace(/,/g, ".");
  const m = s.match(/^([+-]?(?:\d+(?:\.\d*)?|\.\d+))(?:\s*\/\s*([+-]?(?:\d+(?:\.\d*)?|\.\d+)))?$/);
  if (!m) return NaN;
  const d = m[2] === undefined ? 1 : Number(m[2]);
  return Number.isFinite(d) && d !== 0 ? Number(m[1]) / d : NaN;
}
/* ---------- прогресс (localStorage) ---------- */
const LS = "stereo3.status";
/* прочитать прогресс; не объект — мусор, отбрасываем; хранилище недоступно —
   работаем с тем, что в памяти (fallback) */
const readStatus = fallback => {
  let raw;
  try { raw = localStorage.getItem(LS); } catch (e) { return fallback; }
  let s = null;
  try { s = JSON.parse(raw); } catch (e) { s = null; }
  return s && typeof s === "object" && !Array.isArray(s) ? s : {};
};
let status = readStatus({});
const recOf = id => { const r = status[id]; return r && typeof r === "object" && !Array.isArray(r) ? r : {}; };
const cnt = v => (typeof v === "number" && isFinite(v) && v >= 0 ? v : 0);
/* записать одну задачу: перед записью прогресс перечитывается — другая вкладка
   или опубликованная линейка (ключ общий) могли его обновить */
const saveRec = (id, make) => {
  status = readStatus(status);
  status[id] = make(recOf(id));
  try { localStorage.setItem(LS, JSON.stringify(status)); } catch (e) {}
};

const requested = urlp.get("id");
const target = PROBLEMS.find(p => p.id === requested);
const review = urlp.get("review") === "1";
const topicFilter = urlp.get("topic") || (target && !review ? topicOf(target) : null);
const LIST = PROBLEMS.filter(p => (!topicFilter || topicOf(p) === topicFilter) &&
  (!review || (topicOf(p) !== "Развёртки" && recOf(p.id).st === "fail")));
if (!LIST.length || (requested && !LIST.includes(target))) {
  const note = review && !LIST.length ? "Пока нет задач № 3 для повторения." :
    requested ? "В этой подборке нет такой задачи." : "Тема не найдена.";
  document.body.innerHTML = '<main class="hub">' + note + ' <a href="index.html">К выбору темы</a></main>';
  return;
}
document.title = (topicFilter ? topicFilter + " · " : "") + "Стереометрия · Задание 3 ЕГЭ";
$("topicName").textContent = topicFilter || "Все темы";

/* ---------- состояние ---------- */
let idx = 0;
const lastKey = "stereo3.last." + (topicFilter || "all");
/* позиция — только целое число в пределах темы; дробь, минус, текст — мусор:
   молча начинаем с первой задачи */
try {
  const raw = review ? null : localStorage.getItem(lastKey);
  if (typeof raw === "string" && /^\s*\d+\s*$/.test(raw)) {
    const v = Number(raw);
    if (Number.isSafeInteger(v) && v < LIST.length) idx = v;
  }
} catch (e) {}

if (target) idx = LIST.indexOf(target);
if (review) $("topicName").textContent = "Повторение без помощи";
let lengthsOpen = false;
let selected = [];      // [{key,label,user}]
let pending = null;
let constructOn = false;
let autoRot = false;
let courseHelpUsed = false;
document.addEventListener('profile-course-help-requested',()=>{courseHelpUsed=true;});

const prob = () => LIST[idx];

const revealed = () => lengthsOpen;
/* ============================================================
   THREE.JS
   ============================================================ */
const T = {};
function initThree() {
  const mount = $("viewport");
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true }); }
  catch (error) {
    mount.parentNode.classList.add("model-unavailable");
    mount.textContent = "3D-чертёж недоступен. В полном курсе можно открыть текстовые данные с рисунка.";
    return;
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  mount.appendChild(renderer.domElement);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
  const sph = { r: 12, th: -0.65, ph: 1.18 };

  scene.add(new THREE.AmbientLight(0xffffff, 0.85));
  const dl = new THREE.DirectionalLight(0xffffff, 0.5); dl.position.set(4, 8, 6); scene.add(dl);

  const grid = new THREE.GridHelper(15, 15, COL.grid, COL.grid);
  grid.material.transparent = true; grid.material.opacity = 0.55;
  scene.add(grid);

  const group = new THREE.Group(); scene.add(group);

  Object.assign(T, { renderer, scene, camera, sph, group, grid,
    segMap: {}, vertMap: {}, badges: new THREE.Group(), constructGroup: null,
    anims: [], solidMats: [], clock: new THREE.Clock(), pendingMesh: null });
  scene.add(T.badges);

  const setCam = () => {
    camera.position.setFromSphericalCoords(sph.r, sph.ph, sph.th);
    camera.lookAt(0, 0, 0);
  };
  setCam();
  T.setCam = setCam;

  /* вид «домой» (стартовый и кнопка ⌂): прежний ракурс, а расстояние такое,
     чтобы сцена целиком — тела и подписи — была в кадре при любом аспекте
     холста. Сфера радиуса R вокруг центра обзора (0,0,0) (T.sceneR —
     buildScene) видна вся, если r ≥ R / sin(половины меньшего из углов
     обзора: вертикального fov и горизонтального по аспекту). Не ближе
     прежних 12: на широком экране вид прежний, отодвигается только то,
     что не помещалось. */
  const HOME = { r: 12, th: -0.65, ph: 1.18 };
  const fitDistance = R => {
    const v = camera.fov * Math.PI / 360;
    const h = Math.atan(Math.tan(v) * camera.aspect);
    const fit = R > 0 ? R / Math.sin(Math.min(v, h)) : 0;
    return isFinite(fit) ? Math.max(HOME.r, fit) : HOME.r;
  };
  T.goHome = () => {
    sph.r = T.homeR = fitDistance(T.sceneR || 0); sph.th = HOME.th; sph.ph = HOME.ph;
    T.atHome = true;   /* пока ученик не повернул и не приблизил — при смене размера холста вид подстраивается */
    setCam();
  };
  const zoomTo = r => { sph.r = Math.min(Math.max(32, T.homeR || 0), Math.max(4, r)); T.atHome = false; setCam(); };

  const resize = () => {
    const w = mount.clientWidth, h = mount.clientHeight;
    if (!(w > 0 && h > 0)) return;
    renderer.setSize(w, h); camera.aspect = w / h; camera.updateProjectionMatrix();
    if (T.atHome) T.goHome();
  };
  resize();
  new ResizeObserver(resize).observe(mount);

  /* управление */
  let drag = false, moved = 0, lx = 0, ly = 0, pinch = null;
  const el = renderer.domElement;
  el.style.touchAction = "none";
  el.addEventListener("pointerdown", e => { drag = true; moved = 0; lx = e.clientX; ly = e.clientY; });
  window.addEventListener("pointermove", e => {
    if (!drag) return;
    const dx = e.clientX - lx, dy = e.clientY - ly; moved += Math.abs(dx) + Math.abs(dy);
    lx = e.clientX; ly = e.clientY;
    sph.th -= dx * 0.0065;
    sph.ph = Math.min(Math.PI - 0.15, Math.max(0.15, sph.ph - dy * 0.0065));
    T.atHome = false;
    setCam();
  });
  window.addEventListener("pointerup", e => { if (drag && moved < 6) pick(e); drag = false; });
  el.addEventListener("wheel", e => { e.preventDefault(); zoomTo(sph.r * (1 + e.deltaY * 0.001)); }, { passive: false });
  el.addEventListener("touchstart", e => { if (e.touches.length === 2) { const [a, b] = e.touches; pinch = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY); } }, { passive: true });
  el.addEventListener("touchmove", e => { if (e.touches.length === 2 && pinch) { const [a, b] = e.touches; const d = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY); if (d > 0) { zoomTo(sph.r * pinch / d); pinch = d; } e.preventDefault(); } }, { passive: false });

  const ray = new THREE.Raycaster();
  function pick(e) {
    const rect = el.getBoundingClientRect();
    const m = new THREE.Vector2(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1);
    ray.setFromCamera(m, camera);
    const objs = [];
    Object.values(T.vertMap).forEach(v => { if (v.mesh.visible && v.mesh.parent?.visible !== false) objs.push(v.mesh); });
    Object.values(T.segMap).forEach(s => { if (s.mesh.visible && s.mesh.parent?.visible !== false) objs.push(s.mesh); });
    const hit = ray.intersectObjects(objs, false)[0];
    if (!hit) { setPending(null); return; }
    const ud = hit.object.userData;
    if (ud.vertex) onVertexClick(ud.vertex);
    else if (ud.seg) onSegClick(ud.seg);
  }

  (function loop() {
    const dt = T.clock.getDelta(), now = T.clock.elapsedTime;
    if (autoRot) { sph.th += dt * 0.35; T.atHome = false; setCam(); }
    T.anims = T.anims.filter(a => {
      const p = Math.min(1, Math.max(0, (now - a.start) / a.dur));
      a.step(p);
      return (now - a.start) / a.dur < 1;
    });
    T.solidMats.forEach(mm => { mm.opacity = mm.userData.base + 0.06 * Math.sin(now * 2.2); });
    if (T.pendingMesh) { const s = 1 + 0.25 * Math.sin(now * 6); T.pendingMesh.scale.setScalar(s); }
    T.visibility?.update();
    renderer.render(scene, camera);
    requestAnimationFrame(loop);
  })();
}

/* ============================================================
   СЦЕНА ЗАДАЧИ
   ============================================================ */
function buildScene(p) {
  T.visibility?.dispose();
  T.group.clear(); T.badges.clear();
  T.segMap = {}; T.vertMap = {}; T.anims = []; T.solidMats = []; T.constructGroup = null; T.pendingMesh = null;

  const { gen:sourceGen, s, toW, groundY, firstBox } = sceneData(p);
  const normalized=StereoThreeVisibility.normalizeBodies(sourceGen),gen=normalized.bodies;
  T.displayName = name => normalized.displayNames[name] || name;
  // Legacy 676923 labels describe the active cone (OP=3, SP=SQ=6),
  // while its later reference sphere reused O/P. Keep those references on
  // the cone; problem-bank bytes and visible mathematical letters stay intact.
  if (p.id === "676923" && normalized.maps[0]?.O !== "O") {
    const names=normalized.maps[0],remap=rows=>(rows||[]).map(row=>row.map((v,i)=>i<2?(names[v]||v):v));
    const c=p.construct;
    p={...p,labels:remap(p.labels),construct:c?{...c,segments:remap(c.segments),fills:(c.fills||[]).map(row=>row.map(n=>names[n]||n))}:c};
  }
  T.visibility = StereoThreeVisibility.create(THREE, T.camera);
  let visibilityBody = null;
  T.unitPts = {}; const V = {};
  for (const g of gen) for (const [nm, pt] of Object.entries(g.pts)) { T.unitPts[nm] = pt; V[nm] = toW(pt); }
  T.V = V;
  // Source generators use both z-up (legacy) and y-up coordinates. Ownership
  // is tested in the same world frame as the rendered lines and surfaces.
  const visibilityBodies=gen.map(g=>({...g,pts:Object.fromEntries(Object.entries(g.pts).map(([n,p])=>[n,toW(p).toArray()])),
    surfaces:g.surfaces.map(sf=>({...sf,c:toW(sf.c).toArray(),r:sf.r*s,h:sf.h*s}))}));
  const registerStroke = (rec, radius) => {
    if (!rec) return;
    const owners = visibilityBody == null ? gen.map((g, i) => ({g, i})).filter(({g,i}) =>
      (g.ghost ? StereoThreeVisibility.bodyContains(visibilityBodies[i],rec.A.toArray()) && StereoThreeVisibility.bodyContains(visibilityBodies[i],rec.B.toArray()) :
      g.pts[rec.p1] && g.pts[rec.p2] && toW(g.pts[rec.p1]).distanceTo(rec.A) < 1e-7 && toW(g.pts[rec.p2]).distanceTo(rec.B) < 1e-7)).map(({i}) => i) : [visibilityBody];
    if (!owners.length) T.visibility.segment(rec, {radius});
    for (const body of owners) T.visibility.segment(rec, {body, radius});
  };
  T.scaleFn = (n1, n2) => {
    const a = T.unitPts[n1], b = T.unitPts[n2];
    return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  };
  T.grid.position.y = groundY - 0.7;

  const rad = 0.03;
  const addSeg = (p1, p2, { color = COL.edge, r = rad, parent = T.group, kind = "edge", given = null } = {}) => {
    const k = segKey(p1, p2);
    if (T.segMap[k]) { registerStroke(T.segMap[k], r); return T.segMap[k]; }
    const A = V[p1], B = V[p2];
    const dir = B.clone().sub(A), len = dir.length();
    if (len < 1e-6) return null;
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 1, 10), new THREE.MeshBasicMaterial({ color }));
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
    mesh.scale.set(1, len, 1);
    mesh.position.copy(A).addScaledVector(dir, 0.5);
    mesh.userData.seg = k;
    parent.add(mesh);
    const rec = { mesh, mat: mesh.material, base: color, p1, p2, kind, given, A, B, len, anon: T.displayName(p1).startsWith("_") };
    registerStroke(rec, r);
    T.segMap[k] = rec;
    return rec;
  };
  T.addSeg = addSeg;

  const addPoly = (names, { color = COL.face, opacity = 0.07, parent = T.group, occluder = false } = {}) => {
    const pts = names.map(n => V[n]);
    const g = new THREE.BufferGeometry();
    const arr = [];
    for (let i = 1; i < pts.length - 1; i++) arr.push(pts[0], pts[i], pts[i + 1]);
    g.setFromPoints(arr); g.computeVertexNormals();
    const m = new THREE.MeshBasicMaterial({ color, transparent: true, opacity, side: THREE.DoubleSide, depthWrite: false });
    const mesh = new THREE.Mesh(g, m); parent.add(mesh);
    if (occluder) T.visibility.surface(mesh, {body:visibilityBody, context:!!gen[visibilityBody]?.ghost});
    return m;
  };

  const addVertex = (name, { color = COL.vertex, parent = T.group } = {}) => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.085, 14, 14), new THREE.MeshBasicMaterial({ color }));
    m.position.copy(V[name]); m.userData.vertex = name;
    parent.add(m);
    const lbl = makeSprite(SUB(T.displayName(name)), { fontPx: 46 });
    const off = V[name].clone().setY(0).normalize().multiplyScalar(0.4);
    off.y = V[name].y >= 0 ? 0.28 : -0.28;
    lbl.position.copy(V[name]).add(off);
    parent.add(lbl);
    T.vertMap[name] = { mesh: m, lbl };
  };
  T.addVertex = addVertex;

  for (const [body, g] of gen.entries()) {
    visibilityBody = body;
    const ghost = g.ghost;
    for (const f of g.faces) addPoly(f, { opacity: ghost ? 0.04 : 0.07, occluder:true });
    for (const [p1, p2] of g.edges)
      addSeg(p1, p2, { color: ghost ? COL.ghost : COL.edge, r: ghost ? rad * 0.75 : rad, kind: ghost ? "ghost" : "edge" });
    for (const c of g.circles) {
      const ccol = c.col === "amber" ? COL.construct : c.col === "water" ? COL.water : ghost ? COL.ghost : COL.edge;
      const mesh = new THREE.Mesh(new THREE.TorusGeometry(c.r * s, 0.022, 8, 72), new THREE.MeshBasicMaterial({ color: ccol }));
      mesh.position.copy(toW(c.c));
      if (c.plane === "h") mesh.rotation.x = Math.PI / 2;
      T.group.add(mesh);
      T.visibility.circle(mesh, {body, radius:.022});
      if (!g.faces.length && !g.surfaces.some(sf => ["cyl","cone","sphere"].includes(sf.type)))
        gen.forEach((other, i) => { if (other.ghost && StereoThreeVisibility.bodyContains(visibilityBodies[i],toW(c.c).toArray(),{...c,r:c.r*s})) T.visibility.circle(mesh, {body:i, radius:.022}); });
    }
    for (const sf of g.surfaces) {
      let mesh = null;
      if (sf.type === "cyl")
        mesh = new THREE.Mesh(new THREE.CylinderGeometry(sf.r * s, sf.r * s, sf.h * s, 48, 1, true),
          new THREE.MeshBasicMaterial({ color: COL.face, transparent: true, opacity: ghost ? 0.07 : 0.11, side: THREE.DoubleSide, depthWrite: false }));
      else if (sf.type === "cone")
        mesh = new THREE.Mesh(new THREE.CylinderGeometry(sf.flip ? sf.r * s : 0, sf.flip ? 0 : sf.r * s, sf.h * s, 48, 1, true, sf.ts || 0, sf.tl || Math.PI * 2),
          new THREE.MeshBasicMaterial({ color: COL.face, transparent: true, opacity: ghost ? 0.07 : 0.12, side: THREE.DoubleSide, depthWrite: false }));
      else if (sf.type === "waterCone")
        mesh = new THREE.Mesh(new THREE.CylinderGeometry(sf.r * s, 0.001, sf.h * s, 48),
          new THREE.MeshBasicMaterial({ color: COL.water, transparent: true, opacity: 0.3, depthWrite: false }));
      else if (sf.type === "sphere")
        mesh = new THREE.Mesh(new THREE.SphereGeometry(sf.r * s, 36, 24),
          new THREE.MeshBasicMaterial({ color: COL.face, transparent: true, opacity: ghost ? 0.08 : 0.13, depthWrite: false }));
      else if (sf.type === "water")
        mesh = new THREE.Mesh(new THREE.CylinderGeometry(sf.r * s, sf.r * s, sf.h * s, 48),
          new THREE.MeshBasicMaterial({ color: COL.water, transparent: true, opacity: 0.28, depthWrite: false }));
      else if (sf.type === "disc") {
        mesh = new THREE.Mesh(new THREE.CircleGeometry(sf.r * s, 48, sf.ts || 0, sf.tl || Math.PI * 2),
          new THREE.MeshBasicMaterial({ color: COL.fill, transparent: true, opacity: 0.3, side: THREE.DoubleSide, depthWrite: false }));
        mesh.rotation.x = Math.PI / 2;
      }
      if (mesh) {
        mesh.position.copy(toW(sf.c)); T.group.add(mesh);
        if (["cyl", "cone", "sphere"].includes(sf.type)) {
          T.visibility.surface(mesh, {body, context:ghost});
          const caps = sf.type === "cyl" ? (g.surfaces.some(x => x.type === "water") ? "bottom" : "both") : sf.flip ? "none" : "bottom";
          T.visibility.caps(mesh, {body, context:ghost, caps});
        }
      }
    }
    if (!g.anonymous && !g.hideLabels)
      for (const nm of Object.keys(g.pts)) addVertex(nm);
    for (const cl of (g.coordLabels || [])) {
      if (!cl.t) continue;
      const sp = makeSprite(cl.t, { fontPx: 42, color: PAL.blue, bg: "rgba(255,255,255,0.92)", pad: 9, italicSerif: false });
      const mid = toW([(cl.p[0] + cl.q[0]) / 2, (cl.p[1] + cl.q[1]) / 2, (cl.p[2] + cl.q[2]) / 2]);
      sp.position.copy(mid).add(mid.clone().setY(0).normalize().multiplyScalar(0.32));
      sp.position.y += 0.05;
      T.group.add(sp);
    }
  }

  visibilityBody = null;

  /* подписи данных */
  T.givenMap = {};
  for (const [p1, p2, txt] of (p.labels || [])) {
    const k = segKey(p1, p2);
    T.givenMap[k] = txt;
    const sp = makeSprite(txt, { fontPx: 44, color: txt === "?" ? PAL.amber : PAL.blue, bg: "rgba(255,255,255,0.92)", pad: 10, italicSerif: false });
    const mid = V[p1].clone().add(V[p2]).multiplyScalar(0.5);
    sp.position.copy(mid).add(mid.clone().normalize().multiplyScalar(0.34));
    T.group.add(sp);
  }
  for (const gf of (p.givenFaces || [])) {
    addPoly(gf.face, { opacity: 0.28 });
    const pts = gf.face.map(n => V[n]);
    const ctr = pts.reduce((sum, q) => sum.add(q), new THREE.Vector3()).multiplyScalar(1 / pts.length);
    const sp = makeSprite(gf.text, { fontPx: 42, color: PAL.blue, bg: "rgba(255,255,255,0.9)", pad: 10, italicSerif: false });
    sp.position.copy(ctr); T.group.add(sp);
  }

  /* построение */
  if (p.construct) {
    const cg = new THREE.Group(); cg.visible = false; T.group.add(cg); T.constructGroup = cg;
    const cst = p.construct;
    const resolvePt = spec => {
      if (Array.isArray(spec) && spec[0] === "mid") {
        const a = T.unitPts[spec[1]], b = T.unitPts[spec[2]];
        return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
      }
      const fb = firstBox || { a: 1, b: 1, c: 1 };
      return [spec[0] * fb.a, spec[1] * fb.b, spec[2] * fb.c];
    };
    const extraNames = Object.keys(cst.points || {});
    for (const nm of extraNames) {
      const u = resolvePt(cst.points[nm]);
      T.unitPts[nm] = u; V[nm] = toW(u);
    }
    T.constructBuild = () => {
      cg.visible = true;
      if (cg.children.length) return;
      const now = T.clock.elapsedTime; let delay = 0.05;
      for (const nm of extraNames) addVertex(nm, { color: COL.construct, parent: cg });
      const segs = [...(cst.segments || [])];
      const ringEdges = [];
      const rings = [...(cst.fills || []), ...(cst.solid || [])];
      for (const ring of rings)
        for (let i = 0; i < ring.length; i++) {
          const p1 = ring[i], p2 = ring[(i + 1) % ring.length];
          const k = segKey(p1, p2);
          if (!T.segMap[k] && !segs.some(sg => segKey(sg[0], sg[1]) === k) && !ringEdges.some(e2 => segKey(e2[0], e2[1]) === k))
            ringEdges.push([p1, p2]);
        }
      for (const sg of [...segs, ...ringEdges]) {
        const [p1, p2, given] = sg;
        const rec = addSeg(p1, p2, { color: COL.construct, r: rad * 1.15, parent: cg, kind: "construct", given: given || null });
        if (!rec) continue;
        if (rec.kind !== "construct") {
          // 676923 reuses the cone generator SP: its declared 6 belongs to
          // that existing line as well as to the newly constructed SQ.
          if (p.id === "676923" && given) {
            rec.given=given;
            const sp=makeSprite(given,{fontPx:44,color:PAL.amber,bg:"rgba(255,255,255,0.92)",pad:10,italicSerif:false});
            const mid=rec.A.clone().add(rec.B).multiplyScalar(.5);sp.position.copy(mid).add(mid.clone().normalize().multiplyScalar(.34));cg.add(sp);
          }
          continue;
        }
        const { mesh, A, B, len } = rec;
        const dir = B.clone().sub(A);
        mesh.scale.y = 0.0001;
        const st = now + delay;
        T.anims.push({ start: st, dur: 0.55, step: pr => { mesh.scale.y = Math.max(0.0001, pr * len); mesh.position.copy(A).addScaledVector(dir, pr * 0.5); } });
        if (given) {
          const sp = makeSprite(given, { fontPx: 44, color: PAL.amber, bg: "rgba(255,255,255,0.92)", pad: 10, italicSerif: false });
          const mid = A.clone().add(B).multiplyScalar(0.5);
          sp.position.copy(mid).add(mid.clone().normalize().multiplyScalar(0.34));
          sp.material.opacity = 0;
          cg.add(sp);
          T.anims.push({ start: st + 0.3, dur: 0.4, step: pr => { sp.material.opacity = pr; } });
        }
        delay += 0.28;
      }
      const fadePoly = (ring, baseOp) => {
        const m = addPoly(ring, { color: COL.fill, opacity: 0, parent: cg });
        m.userData.base = baseOp;
        T.anims.push({ start: now + delay, dur: 0.6, step: pr => { m.opacity = pr * baseOp; } });
        return m;
      };
      for (const f of (cst.fills || [])) fadePoly(f, 0.30);
      for (const f of (cst.solid || [])) T.solidMats.push(fadePoly(f, 0.26));
    };
    T.constructHide = () => { cg.visible = false; T.solidMats.length = 0; };
  } else { T.constructBuild = null; T.constructHide = null; }

  /* радиус сцены вокруг центра обзора (0,0,0) — по всем вершинам геометрий
     (рёбра, грани, окружности, поверхности) и углам подписей; по нему
     T.goHome подбирает расстояние камеры */
  T.group.updateMatrixWorld(true);
  let R = 0;
  const v3 = new THREE.Vector3();
  T.group.traverse(o => {
    if (o.isSprite) { R = Math.max(R, o.getWorldPosition(v3).length() + Math.hypot(o.scale.x, o.scale.y) / 2); return; }
    const pos = o.geometry && o.geometry.attributes && o.geometry.attributes.position;
    if (!pos) return;
    for (let i = 0; i < pos.count; i++) R = Math.max(R, v3.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld).length());
  });
  T.sceneR = isFinite(R) ? R : 0;
  T.goHome();
}

/* ============================================================
   ВЫБОР ЛИНИЙ / ОТРЕЗКИ ПО ДВУМ ТОЧКАМ
   ============================================================ */
const segLabel = rec => rec.anon ? "отрезок" : SUB(T.displayName(rec.p1)) + SUB(T.displayName(rec.p2));

function onSegClick(key) {
  if (selected.some(x => x.key === key)) selected = selected.filter(x => x.key !== key);
  else {
    const rec = T.segMap[key];
    selected.push({ key, label: segLabel(rec), user: rec.kind === "user" });
  }
  setPending(null);
  paintSelection();
}
function onVertexClick(name) {
  if (!pending) { setPending(name); return; }
  if (pending === name) { setPending(null); return; }
  const key = segKey(pending, name);
  if (!T.segMap[key]) T.addSeg(pending, name, { color: COL.user, r: 0.034, kind: "user" });
  if (!selected.some(x => x.key === key)) {
    const rec = T.segMap[key];
    selected.push({ key, label: segLabel(rec), user: rec.kind === "user" });
  }
  setPending(null);
  paintSelection();
}
function setPending(name) {
  pending = name;
  if (T.pendingMesh) { T.pendingMesh.scale.setScalar(1); T.pendingMesh.material.color.setHex(COL.vertex); T.pendingMesh = null; }
  if (name && T.vertMap[name]) {
    T.pendingMesh = T.vertMap[name].mesh;
    T.pendingMesh.material.color.setHex(COL.select);
  }
  const hintEl = $("pendingHint");
  if (name) { hintEl.style.display = "block"; hintEl.innerHTML = "Точка <b>" + SUB(T.displayName(name)) + "</b> выбрана — кликните вторую точку, чтобы построить отрезок"; }
  else hintEl.style.display = "none";
}

function displayLen(key, rec) {
  if (T.givenMap?.[key] && T.givenMap[key] !== "?") return T.givenMap[key];
  if (rec.given && rec.given !== "?") return rec.given;
  if (!revealed()) return "?";
  return fmtLen(T.scaleFn(rec.p1, rec.p2));
}

function paintSelection() {
  if (!T.renderer) return;
  const selKeys = new Set(selected.map(x => x.key));
  for (const [k, rec] of Object.entries(T.segMap))
    rec.mat.color.setHex(selKeys.has(k) ? COL.select : rec.base);
  T.badges.clear();
  for (const s2 of selected) {
    const rec = T.segMap[s2.key]; if (!rec) continue;
    const sp = makeSprite(s2.label + " = " + displayLen(s2.key, rec), { fontPx: 42, color: PAL.rose, bg: "rgba(255,255,255,0.94)", pad: 12, italicSerif: false });
    const mid = rec.A.clone().add(rec.B).multiplyScalar(0.5);
    sp.position.copy(mid); sp.position.y += 0.34;
    T.badges.add(sp);
  }
  /* панель измерений */
  const box = $("measures"), list = $("measureList");
  if (!selected.length) { box.style.display = "none"; return; }
  box.style.display = "block";
  list.innerHTML = "";
  for (const s2 of selected) {
    const rec = T.segMap[s2.key];
    const row = document.createElement("div");
    row.className = "measure-row";
    const val = rec ? displayLen(s2.key, rec) : "?";
    row.innerHTML = "<span>" + s2.label + ' = <b class="rose">' + val + "</b></span>";
    const del = document.createElement("button");
    del.className = "measure-del"; del.textContent = "✕";
    del.onclick = () => {
      selected = selected.filter(x => x.key !== s2.key);
      if (rec && rec.kind === "user") { T.visibility.remove(rec.mesh); rec.mesh.parent?.remove(rec.mesh); delete T.segMap[s2.key]; }
      paintSelection();
    };
    row.appendChild(del);
    list.appendChild(row);
  }
  $("measureNote").style.display = revealed() ? "none" : "block";
}

/* ============================================================
   ПАНЕЛЬ ЗАДАЧИ
   ============================================================ */
const stColor = st => st === "ok" ? PAL.green : st === "fail" ? PAL.red : "#C9CBD4";

function renderNav() {
  const grid = $("navBody");
  grid.innerHTML = "";
  const topics = topicFilter ? [topicFilter] : TOPICS.filter(tp => LIST.some(p => topicOf(p) === tp));
  for (const tp of topics) {
    if (!topicFilter) {
      const h = document.createElement("div");
      h.className = "nav-topic"; h.textContent = tp;
      grid.appendChild(h);
    }
    const row = document.createElement("div");
    row.className = "nav-grid";
    LIST.forEach((p, i) => {
      if (topicOf(p) !== tp) return;
      const b = document.createElement("button");
      b.className = "nav-dot";
      b.textContent = i + 1;
      const st = status[p.id]?.st;
      b.style.background = stColor(st);
      if (st) b.style.color = "#fff";
      const label = st === "ok" ? "решено" : st === "fail" ? "повторить" : "без попыток";
      b.setAttribute("aria-description", "№ " + p.id + " · " + label);
      if (i === idx) {
        b.style.border = "2px solid " + PAL.ink;
        b.setAttribute("aria-current", "true");
      }
      b.onclick = () => { idx = i; $("navPanel").style.display = "none"; $("navToggle").setAttribute("aria-expanded","false"); showProblem(true); };
      row.appendChild(b);
    });
    grid.appendChild(row);
  }
  const solved = LIST.filter(p => status[p.id]?.st === "ok").length;
  $("score").textContent = solved + " / " + LIST.length;
  $("score").setAttribute("aria-label", "Решено " + solved + " из " + LIST.length);
  $("navToggleText").textContent = "Задача " + (idx + 1) + " из " + LIST.length + " · " + topicOf(prob()) + (prob().group ? " · " + prob().group : "");
}

function showProblem(moveFocus = false) {
  lengthsOpen = false;
  courseHelpUsed = false;
  const p = prob();
  try {
    if (!review) localStorage.setItem(lastKey, idx);
    localStorage.setItem("stereo3.resume", p.id);
  } catch (e) {}
  // Адрес с номером всегда указывает на видимое условие, в том числе после «Далее».
  if (requested) {
    const url = new URL(location.href);
    if (review) url.searchParams.delete("id");
    else url.searchParams.set("id", p.id);
    try { history.replaceState(null, "", url); } catch (e) {}
  }
  selected = []; setPending(null); constructOn = false; autoRot = false;
  $("btnRotate").classList.remove("on");
  if (T.renderer) buildScene(p);
  $("btnRotate").setAttribute("aria-pressed", "false");
  $("btnConstruct").setAttribute("aria-pressed", "false");
  $("btnHint").setAttribute("aria-expanded", "false");
  $("btnSolution").setAttribute("aria-expanded", "false");

  $("probMeta").innerHTML = topicOf(p) + " · № " + p.id +
    ' · <a href="https://math-ege.sdamgia.ru/problem?id=' + p.id + '" target="_blank" rel="noreferrer">открыть на Решу ЕГЭ</a>';
  $("probCond").textContent = p.cond;
  $("answer").value = "";
  $("feedback").style.display = "none";
  $("hintBox").style.display = "none";
  $("solBox").style.display = "none";
  $("measures").style.display = "none";
  $("btnConstruct").style.display = T.renderer && p.construct ? "inline-block" : "none";
  $("btnConstruct").classList.remove("on");
  $("btnConstruct").textContent = "✦ Показать построение";
  $("btnPrev").disabled = idx === 0;
  $("btnNext").disabled = idx === LIST.length - 1;
  $("btnHint").textContent = "Подсказка";
  $("btnSolution").textContent = "Решение";
  $("revisit").hidden = true;
  $("restart").hidden = true;
  $("extended").href = "../../ege-profil/trainers/stereo/trainer.html?id=" + encodeURIComponent(p.id);

  renderNav();
  if (moveFocus) {
    const card = $("probCond").parentElement;
    card.focus({preventScroll: true});
    card.scrollIntoView({block: "nearest"});
  }
}

function showFollowUp(done = false) {
  const p = prob();
  const solved = recOf(p.id).st === "ok";
  $("revisit").hidden = false;
  $("restart").hidden = !courseHelpUsed;
  $("workState").textContent =
    review && LIST.every(item => recOf(item.id).st === "ok") ? "Все задачи подборки решены. Можно вернуться к выбору темы." :
    courseHelpUsed ? (solved ? "Прежний результат сохранён. Сейчас вы решаете с помощью." :
      "Сейчас вы решаете с помощью. Для зачёта повторите задачу самостоятельно.") :
    done ? "Задача зачтена." : "Попробуйте ещё раз.";

}

function useHelp() {
  courseHelpUsed = true;
  saveRec(prob().id, prev => ({
    ...prev, st: prev.st === "ok" ? "ok" : "fail", usedHelp: true,
    topic: topicOf(prob()), updatedAt: Date.now()
  }));
  showFollowUp();
}

function wrongAnswer(p, value) {

  if (value <= 0) return "Искомая величина положительна. Проверьте знак и вычисления.";
  if (/синус|косинус/i.test(p.cond) && value > 1) return "Синус и косинус не превышают единицы. Проверьте, что гипотенуза стоит в знаменателе.";
  const question = p.cond.match(/(?:Найдите|Во сколько|На сколько|Чему рав)[^.!?]+[.!?]?$/i);
  return question ? "Сверьте, какая величина требуется. «" + question[0] + "»" :
    "Перечитайте вопрос и сверьте вычисления. Если нужно, откройте подсказку.";
}

function check() {
  const p = prob();
  const value = parseAns($("answer").value);
  const fb = $("feedback");
  fb.style.display = "block";
  if (!Number.isFinite(value)) {
    fb.className = "feedback bad";
    fb.textContent = "Введите число или дробь с ненулевым знаменателем. Единицы измерения писать не нужно.";
    return;
  }
  const expected = parseAns(p.ans);
  const ok = Math.abs(value - expected) <= 8 * Number.EPSILON * Math.max(1, Math.abs(expected));
  saveRec(p.id, prev => ({
    ...prev,
    st: ok && !courseHelpUsed ? "ok" : (prev.st === "ok" ? "ok" : "fail"),
    assisted: courseHelpUsed,
    usedHelp: courseHelpUsed || !!prev.usedHelp,
    revealed: ok || !!prev.revealed,
    attempts: cnt(prev.attempts) + 1,
    wrong: cnt(prev.wrong) + (ok ? 0 : 1),
    topic: topicOf(p),
    updatedAt: Date.now()
  }));
  fb.className = "feedback " + (ok ? "ok" : "bad");
  if (ok) {
    fb.textContent = courseHelpUsed ? "Верно с помощью. Повторите задачу с чистого листа." :
      "Верно! Ответ " + p.ans + ".";
  } else {
    fb.textContent = "Пока неверно. " + wrongAnswer(p, value);
  }
  renderNav();
  return ok;
}

function revealSolution() {
  const open = $("solBox").style.display !== "block";
  $("btnSolution").setAttribute("aria-expanded", String(open));
  $("btnSolution").textContent = open ? "Скрыть решение" : "Решение";
  if (!open) { $("solBox").style.display = "none"; return; }
  courseHelpUsed = true;
  lengthsOpen = true;
  const p = prob();
  saveRec(p.id, prev => ({
    ...prev,
    st: prev.st === "ok" ? "ok" : "fail",
    revealed: true, usedHelp: true,
    attempts: cnt(prev.attempts),
    wrong: cnt(prev.wrong),
    topic: topicOf(p),
    updatedAt: Date.now()
  }));
  showFollowUp();
  const box = $("solBox");
  box.style.display = "block";
  /* строки решения — разметка банка (<b>…</b>), ответ — текст */
  box.innerHTML = '<div class="sol-title">Решение</div>' +
    p.sol.map(l => '<div class="sol-line">' + l + "</div>").join("") +
    '<div class="sol-ans">Ответ: ' + p.ans + ".</div>";
  renderNav();
  paintSelection();
}

function submitAnswer() {
  const ok = check();
  if (ok === undefined) return;
  if (ok) {
    lengthsOpen = true;
    if (T.renderer) paintSelection();
  }
  if (ok || courseHelpUsed) showFollowUp(ok);
  else $("revisit").hidden = true;
}

/* ---------- события ---------- */
function bind() {
  $("btnCheck").onclick = submitAnswer;
  $("answer").addEventListener("keydown", e => { if (e.key === "Enter") submitAnswer(); });
  $("btnHint").onclick = () => {
    const b = $("hintBox");
    const open = b.style.display !== "block";
    b.style.display = open ? "block" : "none";
    $("btnHint").setAttribute("aria-expanded", String(open));
    $("btnHint").textContent = open ? "Скрыть подсказку" : "Подсказка";
    if (open) useHelp();
    const p = prob();
    b.textContent = p.id === "27079" ? "Два известных ребра задают прямоугольную грань. Найдите её площадь и возьмите искомое ребро за высоту. Используйте V = S · h." :
      p.id === "27173" ? "В осевом сечении ширина прямоугольника равна диаметру, а в развёртке — длине окружности. Сравните площади этих прямоугольников одинаковой высоты." : p.hint;
  };
  $("restart").onclick = () => showProblem(true);
  $("btnSolution").onclick = revealSolution;
  $("btnConstruct").onclick = () => {
    constructOn = !constructOn;
    const b = $("btnConstruct");
    b.classList.toggle("on", constructOn);
    b.setAttribute("aria-pressed", String(constructOn));
    b.textContent = constructOn ? "✦ Скрыть построение" : "✦ Показать построение";
    if (constructOn && T.constructBuild) T.constructBuild();
    else if (!constructOn && T.constructHide) T.constructHide();
  };
  $("btnPrev").onclick = () => { if (idx > 0) { idx--; showProblem(true); } };
  $("btnNext").onclick = () => { if (idx < LIST.length - 1) { idx++; showProblem(true); } };
  $("navToggle").onclick = () => {
    const p = $("navPanel");
    p.style.display = p.style.display === "block" ? "none" : "block";
    $("navToggle").setAttribute("aria-expanded", String(p.style.display === "block"));
  };
  $("btnRotate").onclick = () => { autoRot = !autoRot; $("btnRotate").classList.toggle("on", autoRot); $("btnRotate").setAttribute("aria-pressed", String(autoRot)); };
  $("btnHome").onclick = () => {
    autoRot = false;
    $("btnRotate").classList.remove("on");
    $("btnRotate").setAttribute("aria-pressed", "false");
    T.goHome?.();
  };
}

/* ---------- запуск ---------- */
initThree();
bind();
showProblem();
})();
