// A short, ungraded preview. The full lessons own answers and saved work.
(() => {
  'use strict';

  function gate(scene) {
    const gate = scene.querySelector('[data-gate]');
    const gap = scene.querySelector('[data-gap]');
    const path = scene.querySelector('[data-route]');
    const point = scene.querySelector('[data-point]');
    const distance = scene.querySelector('[data-distance]');
    // One unit is 16 SVG pixels. Heights 6 and 9, distance along the fence 20.
    return (_, position) => {
      // During playback measure in tenths. All settled positions are half steps.
      const offset = Math.round(position * 10) / 10;
      const x = 100 + 16 * position;
      const label = 'HM = ' + String(offset).replace('.', ',');
      if (distance.textContent !== label) distance.textContent = label;
      gap.setAttribute('x', x - 20);
      gate.setAttribute('transform', 'translate(' + x + ' 201)');
      path.setAttribute('d', 'M100 105L' + x + ' 201 420 57');
      point.setAttribute('cx', x);
      const length = Math.hypot(position, 6) + Math.hypot(20 - position, 9);
      return 'AM + MB ' + (Number.isInteger(length) ? '= ' + length : '≈ ' + length.toFixed(2).replace('.', ','));
    };
  }

  function digits(scene) {
    // Each aperture shows the outgoing and incoming numeral on the same reel.
    const reels = Array.from(scene.querySelectorAll('[data-middle]'), digit => {
      const old = digit.nextElementSibling || digit.cloneNode();
      old.removeAttribute('data-middle');
      old.setAttribute('aria-hidden', 'true');
      old.setAttribute('y', 94);
      digit.after(old);
      return {digit, old};
    });
    return tens => {
      for (const {digit, old} of reels) {
        const previous = Number(digit.textContent);
        if (previous === tens) continue;
        old.textContent = previous;
        digit.textContent = tens;
        if (scene.motion.matches || !digit.animate) continue;
        const dy = Math.sign(tens - previous) * 72;
        old.setAttribute('y', 22 - dy);
        for (const node of [old, digit]) {
          node.getAnimations().forEach(a => a.cancel());
          node.animate([{transform:'translateY(' + dy + 'px)'}, {transform:'translateY(0)'}],
            {duration:145, easing:'cubic-bezier(.3,0,.22,1)'});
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
    const triangle = scene.querySelector('[data-projection]');
    const square = scene.querySelector('[data-square]');
    let previousDegrees;
    return (degrees, position) => {
      const angle = position * Math.PI / 180;
      const x = 89 * Math.cos(angle), y = -89 * Math.sin(angle);
      hands[0].setAttribute('transform', 'rotate(' + -position + ')');
      hands[1].setAttribute('transform', 'rotate(' + (position - 180) + ')');
      if (degrees !== previousDegrees) {
        angles[0].textContent = degrees + '°';
        angles[1].textContent = (180 - degrees) + '°';
        previousDegrees = degrees;
      }
      // The chord shrinks to a point at the top of the circle.
      const size = Math.min(9, x, -y);
      triangle.setAttribute('d', 'M0 0L' + -x + ' ' + y + 'H' + x + 'Z');
      line.setAttribute('d', 'M' + -x + ' ' + y + 'H' + x);
      square.setAttribute('d', size < 1 ? '' : 'M0 ' + (y + size) + 'h' + size + 'v-' + size);
      return 'sin ' + degrees + '° = sin ' + (180 - degrees) + '°';
    };
  }

  const models = {gate, digits, sine};
  // The base course replaces the map on hash changes. Dispose the old observer
  // and animation even if a new instance of the map replaces the previous one.
  class Experiment extends HTMLElement {
    connectedCallback() {
      const range = this.querySelector('input');
      const button = this.querySelector('button');
      const reading = this.querySelector('.sample-reading');
      this.motion = window.matchMedia('(prefers-reduced-motion: reduce)');
      const draw = models[this.dataset.model](this);
      const distance = this.querySelector('[data-distance]');
      let lastValue, lastText;
      const update = (position = range.valueAsNumber) => {
        const text = draw(range.valueAsNumber, position);
        if (lastText === text && lastValue === range.value) return;
        lastText = text;
        reading.textContent = text;
        if (lastValue !== range.value) {
          lastValue = range.value;
          range.style.setProperty('--value', (100 * range.valueAsNumber / Number(range.max)) + '%');
        }
        const value = distance ? distance.textContent : range.value;
        range.setAttribute('aria-valuetext', value + '. ' + text);
      };
      update();
      this.querySelector('.sample-controls').hidden = false;

      let frame, start, from, to;
      let automatic = !this.motion.matches;
      const stop = () => {
        automatic = false;
        if (!frame) return;
        cancelAnimationFrame(frame);
        frame = null;
        button.removeAttribute('data-playing');
        button.textContent = 'Показать';
        this.querySelectorAll('[data-middle], [data-middle] + text').forEach(node =>
          node.getAnimations?.().forEach(a => a.cancel()));
        update();
      };
      const tick = time => {
        if (start === undefined) start = time;
        const t = Math.min(1, (time - start) / 4800);
        // Ease into both examples and hold the far one briefly for comparison.
        const phase = Math.min(1, Math.min(t, 1 - t) / .43);
        const progress = this.motion.matches ? Math.round(phase) : (1 - Math.cos(Math.PI * phase)) / 2;
        const position = from + (to - from) * progress;
        // Keep the native slider steps. Interpolate the geometry between ticks
        // while playing, and always settle on the exact selected step on stop.
        range.value = position;
        update(position);
        if (t === 1) stop();
        else frame = requestAnimationFrame(tick);
      };
      const play = () => {
        automatic = false;
        from = range.valueAsNumber;
        const max = Number(range.max);
        to = Math.round(max * (from > max / 2 ? .2 : .86));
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
      if (window.IntersectionObserver) {
        this.observer = new IntersectionObserver(entries => {
          const entry = entries[entries.length - 1];
          if (frame && !entry.isIntersecting) stop();
          else if (automatic && entry.intersectionRatio >= .55 && !document.hidden) play();
        }, {threshold:[0, .55]});
        this.observer.observe(this);
      }
    }

    disconnectedCallback() {
      this.observer?.disconnect();
      this.stop();
      this.motion.removeEventListener?.('change', this.stop);
      document.removeEventListener('visibilitychange', this.stop);
    }
  }
  customElements.define('exam-experiment', Experiment);
})();
