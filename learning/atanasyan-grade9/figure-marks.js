/* Reviewed perpendicular rays, in model point IDs. The underlying course bank
   and its construction coordinates are shared with the original textbook. */
(function (global) {
  'use strict';
  const nextTwo = ['step-2', 'case-2', 'step-3', 'case-3'];
  const beforeContrast = ['neutral', 'step-1', 'case-1', 'step-2', 'case-2'];
  const footOnTangent = [['C', 'C₁', 'D₁'], ['D', 'D₁', 'C₁']];
  const corner = (a, b, c, d) => [[d, a, b], [a, b, c], [b, c, d], [c, d, a]];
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
           {views: ['step-3', 'case-3'], angles: [...corner('A1', 'A3', 'A5', 'A7'), ['A1', 'O', 'A3']]}]
  };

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
      if (!rules) continue;
      const model = lesson.visualization.model;
      for (const [viewName, view] of Object.entries(model.views)) {
        const ids = new Map([...view.points, ...view.segments.flat()].map(id => [id.split('__v')[0], id]));
        if (card === 'main-1120-part-1' || card === 'main-1120-part-3') showAltitudeExtension(model, view, ids);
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
