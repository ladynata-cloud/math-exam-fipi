// A short, ungraded preview. The full lessons own answers and saved work.
(() => {
  'use strict';
  function gate(scene) {
    const gate = scene.querySelector('[data-gate]');
    const path = scene.querySelector('[data-route]');
    const point = scene.querySelector('[data-point]');
    const distance = scene.querySelector('[data-distance]');
    // One unit is 16 SVG pixels. Heights 6 and 9, distance along the fence 20.
    return offset => {
      const x = 100 + 16 * offset;
      distance.textContent = 'HM = ' + String(offset).replace('.', ',');
      gate.setAttribute('transform', 'translate(' + x + ' 201)');
      path.setAttribute('d', 'M100 105L' + x + ' 201 420 57');
      point.setAttribute('cx', x);
      const length = Math.hypot(offset, 6) + Math.hypot(20 - offset, 9);
      return 'AM + MB ' + (Number.isInteger(length) ? '= ' + length : '≈ ' + length.toFixed(2).replace('.', ','));
    };
  }

  function digits(scene) {
    const middle = scene.querySelectorAll('[data-middle]');
    return tens => {
      for (const digit of middle) {
        digit.textContent = tens;
        if (!scene.motion.matches) {
          digit.animate?.([{transform:'translateY(-7px)',opacity:.45}, {transform:'translateY(0)',opacity:1}], {duration:125});
        }
      }
      const n = 401 + tens * 10, reverse = 104 + tens * 10;
      return n + ' − ' + reverse + ' = ' + (n - reverse);
    };
  }

  function sine(scene) {
    const hands = scene.querySelectorAll('[data-hand]');
    const angles = scene.querySelectorAll('[data-angle]');
    const line = scene.querySelector('[data-height]');
    const square = scene.querySelector('[data-square]');
    return degrees => {
      const angle = degrees * Math.PI / 180;
      const x = 89 * Math.cos(angle), y = -89 * Math.sin(angle);
      [degrees, 180 - degrees].forEach((value, i) => {
        hands[i].setAttribute('transform', 'rotate(' + -value + ')');
        angles[i].textContent = value + '°';
      });
      // Keep the right-angle mark inside the construction; the chord vanishes at 90°.
      const size = Math.min(9, x, -y);
      line.setAttribute('d', 'M' + -x + ' ' + y + 'H' + x);
      square.setAttribute('d', size < 1 ? '' : 'M0 ' + (y + size) + 'h' + size + 'v-' + size);
      return 'sin ' + degrees + '° = sin ' + (180 - degrees) + '°';
    };
  }

  const models = {gate, digits, sine};
  // The base course replaces its map on each hash change. Dispose the old
  // animation with the element, including when a new map replaces another.
  class Experiment extends HTMLElement {
    connectedCallback() {
      const range = this.querySelector('input');
      const button = this.querySelector('button');
      const reading = this.querySelector('.sample-reading');
      this.motion = window.matchMedia('(prefers-reduced-motion: reduce)');
      const draw = models[this.dataset.model](this);
      const update = () => {
        const text = draw(range.valueAsNumber);
        reading.textContent = text;
        range.setAttribute('aria-valuetext', range.value.replace('.', ',') + '. ' + text);
      };
      update();
      this.querySelector('.sample-controls').hidden = false;

      let frame, start, from, to;
      const stop = () => {
        this.observer?.disconnect();
        if (frame) cancelAnimationFrame(frame);
        frame = null;
        button.removeAttribute('data-playing');
        button.textContent = 'Показать';
      };
      const tick = time => {
        if (start === undefined) start = time;
        const t = Math.min(1, (time - start) / 4200);
        const previous = range.value;
        // Move to a contrasting example and back. The native slider rounds to its own step.
        range.value = from + (to - from) * (1 - Math.cos(2 * Math.PI * t)) / 2;
        if (range.value !== previous) update();
        if (t === 1) stop();
        else frame = requestAnimationFrame(tick);
      };
      const play = () => {
        from = range.valueAsNumber;
        const max = Number(range.max);
        to = Math.round(max * (from > max / 2 ? .18 : .86));
        start = undefined;
        button.dataset.playing = '';
        button.textContent = 'Стоп';
        frame = requestAnimationFrame(tick);
      };
      button.onclick = () => frame ? stop() : play();
      range.onpointerdown = range.onfocus = stop;
      range.oninput = () => { stop(); update(); };
      this.stop = stop;
      this.motion.addEventListener?.('change', stop);
      document.addEventListener('visibilitychange', stop);
      if (!this.motion.matches && window.IntersectionObserver) {
        this.observer = new IntersectionObserver(([entry]) => {
          if (entry.intersectionRatio >= .55) {
            this.observer.disconnect();
            if (!frame && !this.motion.matches && !document.hidden) play();
          }
        }, {threshold:.55});
        this.observer.observe(this);
      }
    }

    disconnectedCallback() {
      this.stop();
      this.motion.removeEventListener?.('change', this.stop);
      document.removeEventListener('visibilitychange', this.stop);
    }
  }
  customElements.define('exam-experiment', Experiment);
})();
