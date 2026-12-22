/* Reviewed perpendicular rays, in model point IDs. The underlying course bank
   and its construction coordinates are shared with the original textbook. */
(function (global) {
  'use strict';
  const nextTwo = ['step-2', 'case-2', 'step-3', 'case-3'];
  const beforeContrast = ['neutral', 'step-1', 'case-1', 'step-2', 'case-2'];
  const footOnTangent = [['C', 'C₁', 'D₁'], ['D', 'D₁', 'C₁']];
  const corner = (a, b, c, d) => [[d, a, b], [a, b, c], [b, c, d], [c, d, a]];
  const first = ['neutral','step-1','case-1'], second = ['step-2','case-2'], last = ['step-3','case-3'];
  const rectangle = corner('A','B','C','D'), squareK = corner('K','L','P','Q');
  const squareO = corner('O','B','C','D'), squarePrime = corner('A′','B′','C′','D′');
  const twoRectangles = [...squareO,...squarePrime], pairA = [['B','O','D'],['B′','A′','D′']];
  const quarter = [['A','O','B']], squareWithRadii = [...rectangle,...quarter];
  const altitude = [['O','H','C']], legs = [['B','O','C']], contact = [['C','L','T']];
  const homotheticFeet = [['O','A','B'],['O','A′','B′']];
  const tile = [['m0p0','O','m0p2'],['m0p0','m1p2','m0p2'],['O','A′','m2p2'],
    ['O','m0p2','m2p2'],['A′','m4p1','m4p2'],['A′','m2p2','m4p2']];
  // Each triple names a point on a ray, the vertex, then the other ray.
  const reviewed = {
    'main-933-part-1': [{angles: corner('A', 'B', 'C', 'D')}],
    'main-983-part-1': [{angles: footOnTangent}],
    'main-984-part-1': [{angles: footOnTangent}],
    'main-986-part-1': [{angles: [['B', 'H', 'A']]}],
    'main-987-part-1': [{angles: [['B', 'H', 'D'], ['C', 'K', 'A']]}],
    'main-996-part-1': [{angles: [['B', 'A', 'D'], ['A', 'B', 'C'], ['C', 'H', 'D']]}],
    'main-997-part-1': [{views: beforeContrast, angles: [['P', 'H', 'D'], ['P', 'K', 'C'], ['P', 'S', 'B']]}],
    'theory-94-part-1': [{views: beforeContrast, angles: [['I', 'O', 'J'], ['O', 'H', 'P']]}],
    'main-1004-part-1': [{angles: [['X', 'O', 'Y']]}],
    'selfcheck-chapter-11-4-part-1': [{angles: [['X', 'O', 'Y']]},
      {views: ['step-2', 'case-2'], angles: [['A', 'H', 'X'], ['A', 'K', 'Y']]},
      {views: ['step-3', 'case-3'], angles: [['B', 'H', 'X'], ['B', 'K', 'Y']]}],
    'selfcheck-chapter-11-5-part-1': [{angles: [['X', 'O', 'Y']]}],
    'selfcheck-chapter-11-14-part-1': [{angles: corner('O', 'B', 'C', 'D')}],
    'main-1075-part-1': [{views: ['neutral', 'step-1', 'case-1'], angles: [['A', 'O', 'B']]}],
    'main-1074-part-1': [{angles: corner('O', 'B', 'C', 'D')}],
    'main-1090-part-1': [{angles: [['_line0a', 'K', 'B']]},
           {views: nextTwo, angles: [['_line1a', 'L', 'B'], ['_line2a', 'M', 'C']]}],
    'main-1093-part-1': [{angles: [['C', 'H', 'B']]}],
    'main-1108-part-1': [{views: nextTwo, angles: [['K', 'B', 'P']]}],
    'main-1112-part-1': [{angles: corner('O', 'B', 'C', 'D')},
      {views: ['step-3', 'case-3'], angles: [['O', 'K', 'B']]}],
    'main-1120-part-1': [{angles: [['C', 'H', 'B']]}],
    'main-1120-part-3': [{angles: [['C', 'H', 'B']]}],
    'main-1127-part-1': [{angles: [['C', 'O', 'A']]}],
    'main-1131-part-1': [{views: ['neutral','step-1','case-1','step-3','case-3'], angles: [['B','D','C']]}],
    'main-1131-part-2': [{views: ['neutral','step-1','case-1','step-3','case-3'], angles: [['B','D','C']]}],
    'main-1131-part-3': [{views: ['neutral','step-1','case-1','step-3','case-3'], angles: [['B','D','C']]},
      {views: ['step-2','case-2'], angles: [['X','P','Y']]}],
    'main-1131-part-4': [{views: ['neutral','step-1','case-1','step-3','case-3'], angles: [['B','D','C']]}],
    'main-1141-part-1': [{angles: [['A','O','B']]}],
    'main-1142-part-1': [{angles: [['P','H','X'], ['P','K','Y']]}],
    'main-1144-part-1': [{views: beforeContrast, angles: [['A','G','B']]}],
    'main-1145-part-1': [{views: ['step-2','case-2'], angles: [['A','O','B']]}],
    'main-1116-part-1': [{angles: [['A', 'O', 'B']]}],
    'theory-111-part-1': [{views: ['step-2', 'case-2'], angles: [['X', 'P', 'Y']]}],
    'selfcheck-chapter-12-15-part-1': [{views: beforeContrast, angles: [['X', 'P', 'Y']]}],
    'selfcheck-chapter-12-19-part-1': [{views: beforeContrast, angles: [['X', 'P', 'Y']]}],
    'main-1157-part-1': [{views: ['step-2', 'case-2'], angles: [['X', 'P', 'Y']]}],
    'main-1158-part-1': [{angles: [['B', 'A', 'C']]}],
    'main-1165-part-1': [{views: beforeContrast, angles: [['O', 'T', 'B']]}],
    'main-1174-part-1': [{angles: [['O', 'H', 'A'], ['O', 'K', 'D']]}],
    'main-1188-part-1': [{views: ['step-2', 'case-2'], angles: corner('A3', 'A4', 'A7', 'A8')},
           {views: ['step-3', 'case-3'], angles: [...corner('A1', 'A3', 'A5', 'A7'), ['A1', 'O', 'A3']]}],
    // XIII. Tangency, radii, altitudes and the right angles in square constructions.
    'theory-115-part-1': [{angles: [['O','H','A']]},
      {views: beforeContrast, angles: [['O','K','C']]},
      {views: last, angles: [['O','K','B'],...corner('A','B','D','_poly3')]}],
    'theory-116-part-1': [{views: first, angles: squareWithRadii}],
    'theory-117-part-1': [{views: nextTwo, angles: [['O','H','A']]},
      {views: last, angles: corner('A','B','_old2','_old3')}],
    'theory-118-part-1': [{views: last, angles: [['B','O','D']]}],
    'main-1193-part-1': [{angles: altitude}],
    'main-1193-part-2': [{angles: legs}],
    'main-1193-part-3': [{angles: altitude}],
    'main-1193-part-4': [{angles: rectangle}],
    'main-1194-part-1': [{angles: [...rectangle,['H','O','K']]}],
    'main-1194-part-2': [{angles: legs}],
    'main-1194-part-3': [{angles: legs}],
    'main-1198-part-2': [{views: last, angles: quarter}],
    'main-1198-part-4': [{views: beforeContrast, angles: quarter}],
    'main-1200-part-1': [{views: last, angles: quarter}],
    'main-1203-part-1': [{views: last, angles: quarter}],
    'main-1203-part-3': [{views: beforeContrast, angles: quarter}],
    'main-1203-part-12': [{views: beforeContrast, angles: quarter}],
    'main-1204-part-2': [{views: last, angles: quarter}],
    'main-1204-part-3': [{views: second, angles: quarter}],
    'main-1204-part-5': [{views: last, angles: quarter}],
    'main-1207-part-1': [{angles: rectangle}],
    'main-1207-part-2': [{angles: legs}],
    'main-1207-part-3': [{angles: altitude}],
    'main-1208-part-1': [{angles: contact}],
    'main-1208-part-2': [{angles: [...contact,...legs]}],
    'main-1208-part-3': [{angles: contact}],
    'main-1208-part-4': [{angles: [['C','K','T'],['B','L','T'],['D','M','T']]}],
    'main-1214-part-1': [{angles: rectangle}, {views: nextTwo, angles: quarter}],
    'main-1219-part-1': [{angles: rectangle}],
    'main-1221-part-4': [{views: last, angles: corner('A','B','_poly2','V')}],
    'main-1222-part-1': [{angles: corner('A','B','D','E')}],
    'main-1224-part-1': [{views: nextTwo, angles: corner('K','L','M','N')}],
    'main-1224-part-2': [{views: nextTwo, angles: corner('K','L','M','N')}],
    'main-1228-part-1': [{angles: corner('A₁','A₂','A₃','A₄')}],
    'main-1232-part-1': [{views: last, angles: rectangle}],
    'main-1234-part-1': [{angles: [['C','D','H']]}],
    'main-1239-part-1': [{angles: quarter}, {views: nextTwo, angles: [['A','Q','B']]},
      {views: last, angles: [['_touch3','P','A'],['B','_vertex2','_touch2'],['_touch2','_vertex3','_touch3']]}],
    'selfcheck-chapter-13-1-part-1': [{views: first, angles: squareO}],
    'selfcheck-chapter-13-4-part-1': [{angles: [['A','H','O'],['C','K','O']]}],
    'selfcheck-chapter-13-5-part-1': [{views: last, angles: squareWithRadii}],
    'selfcheck-chapter-13-6-part-1': [{views: last, angles: squareWithRadii}],
    'selfcheck-chapter-13-7-part-1': [{views: second, angles: squareWithRadii}],
    'selfcheck-chapter-13-8-part-1': [{views: second, angles: [['B','O','D']]}],
    'selfcheck-chapter-13-12-part-1': [{views: first, angles: quarter}],
    'selfcheck-chapter-13-13-part-1': [{views: last, angles: quarter}],
    // XIV. A reflected point and its image lie on the perpendicular to the axis.
    'main-1240-part-1': [{angles: [['A','_axisA','L'],['B','_axisB','K']]}],
    'main-1240-part-2': [{angles: [['B','_axisB','K']]}],
    'main-1264-part-1': [{views: last, angles: [...legs,['B′','O','C′']]}],
    'main-1266-part-1': [{angles: rectangle},{views: nextTwo, angles: quarter}],
    'main-1270-part-2': [{views: first, angles: [['A','O','A′']]},
      {views: last, angles: [['B','O','B′']]}],
    'main-1271-part-1': [{views: last, angles: rectangle}],
    'main-1271-part-2': [{angles: rectangle}],
    'main-1271-part-3': [{views: beforeContrast, angles: [['_line0a','O','_line1a']]},
      {views: last, angles: rectangle}],
    'main-1273-part-3': [{views: first, angles: corner('A','B','v2','v3')}],
    'main-1274-part-1': [{angles: legs}],
    'main-1279-part-1': [{angles: tile}],
    'main-1281-part-1': [{angles: squareK}, {views: beforeContrast, angles: quarter},
      {views: last, angles: [['K','O','L']]}],
    'main-1284-part-1': [{angles: [...squareK,['P','F','O']]}],
    'main-1285-part-1': [{angles: [...squareK,['P','F','O']]}],
    'main-1290-part-1': [{angles: [...corner('O','K','L','B'), ...corner('D','P','Q','C')]}],
    'main-1291-part-1': [{angles: [...rectangle, ['O','C₁','C'],['O','D₁','D']]},
      {views: nextTwo, angles: [['K','_foot','A']]}],
    'main-1293-part-1': [{views: nextTwo, angles: [['A','O','B'],['_line2a','B','O']]}],
    'theory-126-part-1': [{views: beforeContrast, angles: [['A','O','A′']]}],
    'theory-127-part-1': [{views: second, angles: rectangle}],
    'theory-129-part-1': [{views: first, angles: [...corner('A','O','D','H'),...corner('B','O','E','F')]}],
    'selfcheck-chapter-14-18-part-1': [{views: second, angles: [['A','O','A′']]}],
    'selfcheck-chapter-14-19-part-1': [{views: second, angles: quarter}],
    'selfcheck-chapter-14-20-part-1': [{angles: squareO},{views: second, angles: squarePrime}],
    'selfcheck-chapter-14-21-part-1': [{views: second, angles: rectangle}],
    'selfcheck-chapter-14-23-part-1': [{views: first, angles: tile}],
    // XV. Mark the image only once the right angle has been established.
    'main-1297-part-1': [{angles: twoRectangles}],
    'main-1298-part-2': [{views: nextTwo, angles: squareO}],
    'main-1299-part-1': [{angles: pairA}],
    'main-1299-part-2': [{angles: [['B','O','D']]}, {views: nextTwo, angles: [['B′','A′','D′']]}],
    'main-1299-part-3': [{angles: pairA}],
    'main-1300-part-1': [{angles: [['C','D','O'],['C′','D′','E′']]}],
    'main-1301-part-1': [{angles: twoRectangles}],
    'main-1301-part-2': [{angles: [...legs,['B′','A′','C′']]}],
    'main-1302-part-1': [{angles: [['B','C','D'],['B′','C′','D′']]}],
    'main-1303-part-3': [{angles: twoRectangles}],
    'main-1303-part-4': [{angles: twoRectangles}],
    'main-1307-part-1': [{angles: squareO},{views: nextTwo, angles: squarePrime}],
    'main-1307-part-2': [{angles: twoRectangles}],
    'main-1311-part-1': [{angles: homotheticFeet}],
    'main-1311-part-2': [{angles: homotheticFeet}],
    'main-1311-part-3': [{angles: homotheticFeet}],
    'main-1311-part-4': [{angles: homotheticFeet}]
  };

  // The models share a unit scale across construction steps. Use the same
  // horizontal limits in every step, preserving all lengths and directions.
  const horizontalBounds = {
    'main-1144-part-1': [18,82],
    'main-1173-part-2': [16,84],
    'main-1173-part-4': [4,94],
    'main-1173-part-5': [4,96],
    'main-1177-part-1': [8,90],
    'main-1177-part-2': [13,87],
    'main-1177-part-3': [4,94],
    'main-1177-part-4': [9,91],
    'main-1177-part-5': [18,82],
    'main-1183-part-2': [5,95],
    'main-1183-part-3': [5,95],
    'main-1184-part-1': [24,76],
    'main-1185-part-1': [20,80],
    'main-1186-part-1': [21,79],
    'main-1187-part-1': [9,91],
    'main-1187-part-2': [9,91],
    'main-1188-part-1': [4,94],
    'main-1191-part-1': [4,94],
    'main-1191-part-2': [5,95],
    'main-1191-part-3': [5,95],
    'main-1192-part-1': [4,94],
    'main-1193-part-1': [4,94],
    'main-1193-part-3': [5,95],
    'main-1193-part-5': [5,95],
    'main-1194-part-2': [5,95],
    'main-1194-part-3': [5,95],
    'main-1195-part-1': [5,95],
    'main-1196-part-1': [5,95],
    'main-1207-part-3': [5,95],
    'main-1208-part-2': [5,95],
    'main-1211-part-1': [18,82],
    'main-1213-part-1': [5,95],
    'main-1215-part-1': [24,76],
    'main-1216-part-1': [4,94],
    'main-1221-part-1': [4,96],
    'main-1221-part-2': [4,94],
    'main-1222-part-1': [13,87],
    'main-1223-part-1': [20,80],
    'main-1226-part-1': [12,86],
    'main-1226-part-2': [12,86],
    'main-1226-part-3': [12,86],
    'main-1227-part-1': [4,94],
    'main-1231-part-1': [5,95],
    'main-1235-part-1': [12,88],
    'main-1240-part-2': [15,85],
    'main-1251-part-1': [13,87],
    'main-1252-part-1': [13,87],
    'main-1253-part-2': [5,95],
    'main-1259-part-1': [9,91],
    'main-1259-part-2': [9,91],
    'main-1266-part-1': [5,95],
    'main-1267-part-1': [5,95],
    'main-1268-part-1': [9,91],
    'main-1271-part-3': [13,87],
    'main-1272-part-1': [24,76],
    'main-1273-part-1': [23,77],
    'main-1273-part-2': [24,76],
    'main-1273-part-3': [13,87],
    'main-1280-part-1': [9,91],
    'main-1280-part-2': [16,84],
    'main-1285-part-1': [5,95],
    'main-1286-part-1': [21,79],
    'main-1289-part-1': [11,89],
    'main-1290-part-1': [15,85],
    'main-1291-part-1': [18,82],
    'main-1292-part-1': [23,77],
    'main-1373-part-1': [5,95],
    'main-1431-part-1': [5,95],
    'selfcheck-chapter-13-9-part-1': [5,95],
    'selfcheck-chapter-14-15-part-1': [5,95],
    'selfcheck-chapter-14-21-part-1': [24,76],
    'selfcheck-chapter-14-24-part-1': [16,84],
    'theory-116-part-1': [5,95],
    'theory-123-part-1': [9,91],
    'theory-127-part-1': [2,98],
    'theory-128-part-1': [9,91]
  };

  function fitLabels(card, model) {
    const limits = horizontalBounds[card];
    if (limits) model.bounds = [limits[0],0,limits[1],70];
    if (card === 'main-1144-part-1') {
      // Move the centroid label clear of both arrowheads in the two smaller
      // triangles. The full-size triangle in the second step has ample room.
      const offsets = {A:[-2.2,-1], B:[2.2,-1], K:[-3.4,.5], H:[3.4,.5], G:[0,6.1]};
      for (const i of [0,1,3,4,6]) {
        for (const [key,offset] of Object.entries(offsets)) model.labelOffsets[key+'__v'+i] = offset;
      }
    }
    if (card === 'main-1230-part-2') {
      // The tangent point is very close to B. Label them on opposite sides.
      for (const i of [0,1,2,4,5]) {
        model.labelOffsets['H__v'+i] = [-2.8,4.2];
        model.labelOffsets['B__v'+i] = [2.8,4.2];
      }
    }
    if (card === 'main-1235-part-1') {
      // Keep the separate unit bar UW below the tangency labels F and G.
      const offsets = {O:[-1.4,2.5], U:[-1,0], W:[1,0], H:[.5,-4.1], F:[-.2,-4.1], I:[0,6.1], G:[1,-3.7]};
      for (const i of [3,6]) {
        for (const key of ['U','W']) model.points[key+'__v'+i][1] = 11.5;
        for (const [key,offset] of Object.entries(offsets)) model.labelOffsets[key+'__v'+i] = offset;
      }
    }
    if (card === 'main-1357-part-1') model.labelOffsets = {...model.labelOffsets, G: [-3.4,-5.3]};
  }

  function showAltitudeExtension(model, view, ids) {
    const [origin, end, foot] = ['O','B','H'].map(name => ids.get(name));
    if (!foot) return;
    const [a,b,h] = [origin,end,foot].map(id => model.points[id]);
    // Draw only the missing piece from an exterior foot to the nearer endpoint.
    const outside = (h[0]-a[0])*(h[0]-b[0]) + (h[1]-a[1])*(h[1]-b[1]) > 1e-7;
    if (!outside) return;
    const distance = point => Math.hypot(point[0]-h[0],point[1]-h[1]);
    const nearest = distance(a) < distance(b) ? origin : end;
    const extensions = view.dashSegments || (view.dashSegments = []);
    if (!extensions.some(([x,y]) => x === foot && y === nearest)) extensions.push([foot,nearest]);
  }

  // An invisible vertex anchors the mark at an existing intersection. Never
  // infer a theorem from the appearance of an arbitrary pair of segments.
  function anchors(card, model, view, ids) {
    const p = key => model.points[ids.get(key)];
    function add(key, a, b, t) {
      const id = key + ids.get(a).slice(a.length);
      ids.set(key,id);
      model.points[id] = p(a).map((x,i) => x + (p(b)[i]-x)*t);
    }
    if (card === 'main-1240-part-1') add('_axisA','A','A′',.5);
    if (card.startsWith('main-1240-')) add('_axisB','B','B′',.5);
    if (card === 'main-1291-part-1') {
      // S (model O) projects to AB. Its altitude SK is proved in the solution.
      const [a,b,s] = ['A','B','O'].map(p);
      const dx = b[0]-a[0], dy = b[1]-a[1];
      add('_foot','A','B',((s[0]-a[0])*dx+(s[1]-a[1])*dy)/(dx*dx+dy*dy));
    }
    if (card.startsWith('main-1311-')) {
      // Positive ratios can leave an undrawn gap from T to the nearer foot.
      const distance = key => Math.hypot(p(key)[0]-p('O')[0], p(key)[1]-p('O')[1]);
      const near = distance('A') < distance('A′') ? 'A' : 'A′';
      if (distance('A') + distance('A′') > Math.hypot(p('A')[0]-p('A′')[0],p('A')[1]-p('A′')[1]) + 1e-6) {
        const extensions = view.dashSegments || (view.dashSegments = []);
        if (!extensions.some(([a,b]) => a === ids.get('O') && b === ids.get(near))) extensions.push([ids.get('O'), ids.get(near)]);
      }
    }
    if (card === 'main-1301-part-2') {
      // Both acute angles given as 30° in the statement are marked by arcs.
      view.angleArcs = [['O','B','C'],['A′','B′','C′']].map(([a,b,c]) =>
        ({from: ids.get(a), vertex: ids.get(b), to: ids.get(c), radius: 4}));
    }
  }

  function addReviewedMarks(lessons) {
    for (const lesson of lessons) {
      const card = lesson.id.replace(/^atanasyan-7-9-/, '');
      if (card === 'main-1120-part-2') {
        const model = lesson.visualization.model;
        // The exercise asks whether the given lengths make a right triangle.
        for (const key of ['neutral','step-1','case-1']) {
          const view = model.views[key];
          const origin = view.points.find(id => id.startsWith('O__v'));
          view.rightAngles = view.rightAngles.filter(mark => mark.vertex !== origin);
          model.labels[origin] = 'A';
        }
      }
      const rules = reviewed[card];
      fitLabels(card, lesson.visualization.model);
      if (!rules) continue;
      const model = lesson.visualization.model;
      for (const [viewName, view] of Object.entries(model.views)) {
        const ids = new Map([...view.points, ...view.segments.flat()].map(id => [id.split('__v')[0], id]));
        if (card === 'main-1120-part-1' || card === 'main-1120-part-3') showAltitudeExtension(model, view, ids);
        anchors(card, model, view, ids);
        for (const rule of rules) {
          if (rule.views && !rule.views.includes(viewName)) continue;
          for (const [first, center, last] of rule.angles) {
            const [a, vertex, b] = [ids.get(first), ids.get(center), ids.get(last)];
            if (!a || !vertex || !b) continue;
            const marks = view.rightAngles || (view.rightAngles = []);
            if (!marks.some(mark => mark.vertex === vertex && ((mark.a === a && mark.b === b) || (mark.a === b && mark.b === a)))) {
              marks.push({vertex, a, b, size: 2});
            }
          }
        }
      }
    }
  }

  if (typeof module === 'object' && module.exports) module.exports = addReviewedMarks;
  else global.addGrade9RightAngles = addReviewedMarks;
})(typeof window === 'undefined' ? globalThis : window);
