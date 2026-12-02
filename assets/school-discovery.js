/* Compare a half strip with two quarters of the same whole. */
(function () {
  'use strict';

  function initialize() {
    const root = document.getElementById('school-discovery');
    if (!root) return;
    const stage = root.querySelector('[data-strip-stage]');
    const target = root.querySelector('#strip1'), source = root.querySelector('#strip2');
    const result = root.querySelector('#equals'), toggle = root.querySelector('#toggle-strips');
    if (!stage || !target || !source || !result || !toggle) return;

    let fraction = 0, offset = 0, gesture = null, ignorePointerClick = false;
    let aligned = false;

    // The strip's own translation moves its bounding box. Remove the rendered
    // displacement to recover the same original baseline after zoom or resize.
    function travel() {
      const transform = getComputedStyle(source).transform;
      const renderedOffset = transform === 'none' ? 0 : new DOMMatrixReadOnly(transform).m42;
      return target.getBoundingClientRect().top - (source.getBoundingClientRect().top - renderedOffset);
    }
    function place(value, distance = travel()) {
      fraction = Math.max(0, Math.min(1, value));
      offset = fraction * distance;
      source.style.setProperty('--strip-offset', offset + 'px');
    }
    function message(text) {
      if (result.textContent !== text) result.textContent = text;
    }
    function releaseAlignment() {
      if (!aligned) return;
      aligned = false;
      toggle.textContent = 'Наложить полоски';
      stage.classList.remove('is-aligned');
      source.querySelectorAll('.segment').forEach(segment => segment.classList.remove('overlap'));
      message('');
    }
    function align() {
      place(1);
      aligned = true;
      stage.classList.add('is-aligned');
      source.querySelectorAll('.segment').forEach(segment => segment.classList.add('overlap'));
      toggle.textContent = 'Развести полоски';
      message('Вы совместили полоски: две четверти равны одной половине.');
    }
    function resetDemo() {
      gesture = null;
      ignorePointerClick = aligned = false;
      toggle.textContent = 'Наложить полоски';
      stage.classList.remove('is-aligned', 'is-dragging');
      source.querySelectorAll('.segment').forEach(segment => segment.classList.remove('overlap'));
      place(0);
      message('');
    }

    source.addEventListener('pointerdown', event => {
      if (!event.isPrimary || event.button !== 0) return;
      ignorePointerClick = false;
      gesture = {id:event.pointerId, startX:event.clientX, startY:event.clientY, from:offset, distance:travel(), dragged:false};
      source.setPointerCapture(event.pointerId);
    });
    source.addEventListener('pointermove', event => {
      if (!gesture || gesture.id !== event.pointerId || !gesture.distance) return;
      const dy = event.clientY - gesture.startY;
      if (!gesture.dragged && Math.hypot(event.clientX - gesture.startX, dy) < 5) return;
      gesture.dragged = true;
      stage.classList.add('is-dragging');
      releaseAlignment();
      place((gesture.from + dy) / gesture.distance, gesture.distance);
    });
    source.addEventListener('pointerup', event => {
      if (!gesture || gesture.id !== event.pointerId) return;
      const finished = gesture;
      gesture = null;
      stage.classList.remove('is-dragging');
      if (!finished.dragged) return; // A tap or ordinary click uses the native button action below.
      ignorePointerClick = true;
      const box = target.getBoundingClientRect();
      const tolerance = Math.max(6, Math.min(14, box.height / 3));
      const miss = Math.abs(finished.from + event.clientY - finished.startY - finished.distance);
      if (miss <= tolerance && event.clientX >= box.left - tolerance && event.clientX <= box.right + tolerance) {
        align();
      } else if (fraction === 1) {
        place(0); // An overshoot outside the target must not look like an accepted match.
      }
    });
    function cancelGesture(event) {
      if (!gesture || gesture.id !== event.pointerId) return;
      const old = gesture;
      gesture = null;
      stage.classList.remove('is-dragging');
      if (old.dragged) { ignorePointerClick = true; place(0); }
    }
    source.addEventListener('pointercancel', cancelGesture);
    source.addEventListener('lostpointercapture', cancelGesture);
    source.addEventListener('click', event => {
      if (event.detail && ignorePointerClick) { ignorePointerClick = false; return; }
      align();
    });
    source.addEventListener('keydown', event => {
      if (!['ArrowUp', 'ArrowDown'].includes(event.key)) return;
      event.preventDefault();
      const next = fraction + (event.key === 'ArrowUp' ? 0.25 : -0.25);
      if (next >= 1) align();
      else { releaseAlignment(); place(next); }
    });
    toggle.addEventListener('click', () => {
      if (aligned) resetDemo();
      else align();
    });
    if (typeof ResizeObserver === 'function') new ResizeObserver(() => { if (!gesture) place(fraction); }).observe(stage);
    const instructions = root.querySelector('#strip-instructions');
    if (instructions) instructions.textContent = 'Передвиньте две четверти на половину.';
    const staticAnswer = root.querySelector('.static-answer');
    if (staticAnswer) staticAnswer.hidden = true;
    source.disabled = false;
    const actions = root.querySelector('.demo-actions');
    if (actions) actions.hidden = false;
    resetDemo();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initialize, {once:true});
  else initialize();
})();
