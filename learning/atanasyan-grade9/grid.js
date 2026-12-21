/* Grade 9: grid lines belong behind the drawing, outside the label solver. */
(() => {
  const renderer = window.PlanarViewer;
  if (!renderer) return;
  const svgNS = 'http://www.w3.org/2000/svg';
  const steps = 6; // Native controls go from 100% to 250% in 25% steps.

  function separateGrid(model) {
    const paths = new Map(), views = {...model.views};
    const points = {...model.points}, labelOnly = new Set(model.labelOnly);
    const path = ([[a,b],[x,y]]) => 'M'+a+' '+(-b)+'L'+x+' '+(-y);
    const grid = (model.grid || []).map(path).join(' ');
    for (const [id, view] of Object.entries(views)) {
      let d = grid;
      const dashSegments = (view.dashSegments || []).filter(pair => {
        if (!pair.every(name => /^_g[xy]-?\d/.test(name))) return true;
        d += ' '+path(pair.map(key => model.points[key]));
        return false;
      });
      if (view.dashSegments && dashSegments.length !== view.dashSegments.length) {
        views[id] = {...view, dashSegments};
      }
      // A joined name such as O=B=D can be wider than the space between
      // adjacent coordinates. Anchor the dot separately from the annotation.
      const aliases = (view.points || []).filter(key =>
        /^O=.+?=/.test(model.labels?.[key]) && !model.labelOnly?.includes(key));
      if (aliases.length) {
        const dots = aliases.map(key => {
          const dot = '_origin_' + key;
          points[dot] = points[key];
          labelOnly.add(key);
          return dot;
        });
        views[id] = {...views[id], points: [...view.points, ...dots]};
      }
      if (d) paths.set(id, d);
    }
    return {drawing: {...model, views, points, labelOnly: [...labelOnly]}, paths};
  }

  window.GradeNineViewer = {
    ...renderer,
    mount(root, model, options = {}) {
      const {drawing, paths} = separateGrid(model);
      const saved = options.savedCamera;
      let automatic = saved?.autoZoom ?? !(saved?.zoom > 1);
      let adjusting = false, prevWidth = 0, prevView = '', title;
      const session = renderer.mount(root, drawing, {
        ...options,
        onChange() {
          if (adjusting) return;
          update();
          options.onChange?.(state());
        }
      });
      const svg = root.querySelector('svg.planar-svg');
      if (!svg) return session;
      const viewport = svg.parentElement;
      const toolbar = root.querySelector('.planar-tools');
      const less = toolbar?.querySelector('[aria-label="Уменьшить чертёж"]');
      const more = toolbar?.querySelector('[aria-label="Увеличить чертёж"]');
      const grid = root.ownerDocument.createElementNS(svgNS, 'path');
      grid.setAttribute('pointer-events', 'none');
      grid.setAttribute('aria-hidden', 'true');
      grid.setAttribute('stroke', '#b6c8c0');
      grid.setAttribute('stroke-width', '.21');
      const state = () => ({...session.getState(), autoZoom: automatic});

      // Using the viewer controls keeps its range, displayed percentage and
      // stored camera consistent. A manual zoom or reset always takes priority.
      function manual(event) {
        if (!adjusting && [less, more, toolbar.firstElementChild].includes(event.target)) automatic = false;
      }
      function fit() {
        if (!less || !more) return;
        for (let i = 0; i < steps && !less.disabled; i++) less.click();
        let count = Infinity, best = 1;
        for (let i = 0; i <= steps; i++) {
          const unresolved = svg.querySelectorAll('[data-label-placement="unresolved"]');
          if (unresolved.length < count) {
            count = unresolved.length;
            best = session.getState().zoom;
          }
          // Further zoom cannot help once the native font reaches its minimum.
          if (!count || more.disabled || Number(unresolved[0].getAttribute('font-size')) <= 3.3) break;
          more.click();
        }
        for (let i = 0; i < steps && session.getState().zoom > best; i++) less.click();
        viewport.scrollLeft = (viewport.scrollWidth - viewport.clientWidth) / 2;
        viewport.scrollTop = (viewport.scrollHeight - viewport.clientHeight) / 2;
      }
      function update() {
        if (adjusting || title === svg.querySelector('title')) return;
        const id = svg.dataset.view, width = viewport.clientWidth;
        adjusting = true;
        try {
          if (automatic && width && (id !== prevView || width !== prevWidth)) fit();
          prevWidth = width;
          prevView = id;
          title = svg.querySelector('title');
          if (paths.has(id)) {
            grid.setAttribute('d', paths.get(id));
            svg.prepend(grid);
          }
        } finally { adjusting = false; }
      }
      toolbar?.addEventListener('click', manual, true);
      // The renderer also redraws on resize and fullscreen changes.
      const observer = new MutationObserver(update);
      observer.observe(svg, { childList: true });
      update();
      return {...session, getState: state, destroy() {
        observer.disconnect();
        toolbar?.removeEventListener('click', manual, true);
        session.destroy();
      }};
    }
  };
})();
